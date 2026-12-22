import os
import time
import math
import json
import uuid
import sqlite3
import struct
import threading
from concurrent.futures import ThreadPoolExecutor

import serial
import minimalmodbus
from smbus2 import SMBus
import firebase_admin
from firebase_admin import db


# ---------------- CONFIGURATION ----------------

PORT = os.getenv("DRIVE_PORT", "/dev/ttyACM0")
SLAVE_ID = 1
BAUDRATE = 9600

I2C_BUS = 1
ADXL = 0x53
MLX = 0x5A

INTERVAL = 2.0
SAMPLE_RATE = 100
SAMPLES = 100

DATABASE = "danfoss_data.db"
CLOUD_PATH = "drivers/fc302_01"

SPEED_SCALE = os.getenv("SPEED_SCALE")

firebase_admin.initialize_app(options={
    "databaseURL": os.environ["FIREBASE_DATABASE_URL"],
    "httpTimeout": 10
})

# name, zero-based address, register count,
# signed, conversion factor

PARAMETERS = [
    ("frequency_hz", 16129, 1, False, 0.1),
    ("voltage_v", 16119, 1, False, 0.1),
    ("current_a", 16139, 2, True, 0.01),
    ("power_kw", 16099, 2, True, 0.01),
    ("torque_nm", 16159, 1, True, 0.1),
    ("speed_raw", 16169, 2, True, 1),
    ("motor_thermal_pct", 16179, 1, False, 1),
    ("dc_link_v", 16299, 1, False, 1),
    ("heatsink_c", 16339, 1, False, 1),
    ("inverter_thermal_pct", 16349, 1, False, 1),
    ("control_card_c", 16389, 1, False, 1),
    ("status_word", 16029, 1, False, 1),
    ("alarm_word", 16899, 2, False, 1),
    ("warning_word", 16919, 2, False, 1),
    ("operating_hours", 14999, 2, False, 1),
    ("running_hours", 15009, 2, False, 1),
    ("energy_kwh", 15019, 2, False, 1)
]


# ---------------- DRIVE READING ----------------

def read_drive():
    result = {}
    errors = {}

    try:
        drive = minimalmodbus.Instrument(PORT, SLAVE_ID)
        drive.mode = minimalmodbus.MODE_RTU
        drive.serial.baudrate = BAUDRATE
        drive.serial.bytesize = 8
        drive.serial.parity = serial.PARITY_EVEN
        drive.serial.stopbits = 1
        drive.serial.timeout = 0.25
        drive.clear_buffers_before_each_transaction = True

    except Exception as e:
        return {}, {"connection": str(e)}

    try:
        for name, address, count, signed, scale in PARAMETERS:
            try:
                registers = drive.read_registers(
                    address,
                    count,
                    functioncode=3
                )

                # Danfoss 32-bit values: high word first.
                raw = 0
                for register in registers:
                    raw = (raw << 16) | register

                bits = count * 16
                if signed and raw & (1 << (bits - 1)):
                    raw -= 1 << bits

                result[name] = (
                    int(raw) if scale == 1
                    else round(raw * scale, 4)
                )

            except Exception as e:
                errors[name] = str(e)

        if SPEED_SCALE and "speed_raw" in result:
            result["speed_rpm"] = round(
                result["speed_raw"] * float(SPEED_SCALE), 2
            )

    finally:
        drive.serial.close()

    return result, errors


# ---------------- GY-906 TEMPERATURE ----------------

def mlx_temperature(bus, register):
    bus.pec = 1

    try:
        raw = bus.read_word_data(MLX, register)
    finally:
        bus.pec = 0

    if raw & 0x8000:
        raise ValueError("MLX90614 temperature error flag")

    return round(raw * 0.02 - 273.15, 2)


def read_temperature(bus):
    ambient = mlx_temperature(bus, 0x06)
    surface = mlx_temperature(bus, 0x07)

    return {
        "ambient_c": ambient,
        "motor_surface_c": surface,
        "temperature_rise_c": round(surface - ambient, 2)
    }


# ---------------- ADXL345 VIBRATION ----------------

def init_adxl(bus):
    if bus.read_byte_data(ADXL, 0x00) != 0xE5:
        raise OSError("ADXL345 not detected")

    # Full-resolution mode, +/-4g.
    bus.write_byte_data(ADXL, 0x2D, 0x00)
    bus.write_byte_data(ADXL, 0x31, 0x09)
    bus.write_byte_data(ADXL, 0x2C, 0x0A)
    bus.write_byte_data(ADXL, 0x2D, 0x08)

    time.sleep(0.05)


def read_acceleration(bus):
    data = bus.read_i2c_block_data(ADXL, 0x32, 6)

    x, y, z = struct.unpack("<hhh", bytes(data))

    return (
        x * 0.0039,
        y * 0.0039,
        z * 0.0039
    )


def read_vibration(bus):
    init_adxl(bus)

    samples = []
    start = time.monotonic()

    for i in range(SAMPLES):
        samples.append(read_acceleration(bus))

        target = start + (i + 1) / SAMPLE_RATE
        time.sleep(max(0, target - time.monotonic()))

    duration = time.monotonic() - start

    means = [
        sum(s[axis] for s in samples) / len(samples)
        for axis in range(3)
    ]

    # Remove average acceleration, including static gravity.
    dynamic = [
        tuple(s[i] - means[i] for i in range(3))
        for s in samples
    ]

    rms = [
        math.sqrt(
            sum(s[i] ** 2 for s in dynamic) / len(dynamic)
        )
        for i in range(3)
    ]

    total_rms = math.sqrt(sum(v ** 2 for v in rms))

    peak = max(
        math.sqrt(x*x + y*y + z*z)
        for x, y, z in dynamic
    )

    return {
        "x_g": round(samples[-1][0], 4),
        "y_g": round(samples[-1][1], 4),
        "z_g": round(samples[-1][2], 4),
        "x_rms_g": round(rms[0], 4),
        "y_rms_g": round(rms[1], 4),
        "z_rms_g": round(rms[2], 4),
        "total_rms_g": round(total_rms, 4),
        "peak_g": round(peak, 4),
        "sample_count": len(samples),
        "sample_rate_hz": round(len(samples) / duration, 2),
        "window_seconds": round(duration, 3)
    }


def read_sensors():
    temperature = {}
    vibration = {}
    errors = {}

    try:
        with SMBus(I2C_BUS) as bus:
            try:
                temperature = read_temperature(bus)
            except Exception as e:
                errors["temperature"] = str(e)

            try:
                vibration = read_vibration(bus)
            except Exception as e:
                errors["vibration"] = str(e)

    except Exception as e:
        errors["i2c_bus"] = str(e)

    return temperature, vibration, errors


# ---------------- LOCAL DATABASE ----------------

def init_database():
    with sqlite3.connect(DATABASE) as conn:
        conn.execute("PRAGMA journal_mode=WAL")

        conn.execute("""
            CREATE TABLE IF NOT EXISTS readings (
                id TEXT PRIMARY KEY,
                timestamp_ms INTEGER,
                payload TEXT NOT NULL,
                uploaded INTEGER DEFAULT 0
            )
        """)


def save_local(record_id, record):
    with sqlite3.connect(DATABASE, timeout=10) as conn:
        conn.execute("""
            INSERT INTO readings
                (id, timestamp_ms, payload)
            VALUES (?, ?, ?)
        """, (
            record_id,
            record["timestamp_ms"],
            json.dumps(record, allow_nan=False)
        ))


# ---------------- FIREBASE BACKGROUND UPLOAD ----------------

stop_upload = threading.Event()


def cloud_worker():
    root = db.reference(CLOUD_PATH)

    while not stop_upload.is_set():
        try:
            with sqlite3.connect(DATABASE, timeout=10) as conn:
                rows = conn.execute("""
                    SELECT id, payload
                    FROM readings
                    WHERE uploaded = 0
                    ORDER BY timestamp_ms, id
                    LIMIT 30
                """).fetchall()

            if not rows:
                stop_upload.wait(1)
                continue

            # Upload oldest records first.
            # Stable record IDs prevent duplicate history
            # entries if an upload has to be retried.
            updates = {}

            for record_id, payload in rows:
                record = json.loads(payload)

                updates[f"history/{record_id}"] = record

                if "fault_event" in record:
                    updates[f"faults/{record_id}"] = {
                        "timestamp_ms": record["timestamp_ms"],
                        **record["fault_event"]
                    }

            updates["latest"] = json.loads(rows[-1][1])

            root.update(updates)

            with sqlite3.connect(DATABASE, timeout=10) as conn:
                conn.executemany("""
                    UPDATE readings SET uploaded = 1
                    WHERE id = ?
                """, [(row[0],) for row in rows])

            print("Firebase uploaded:", len(rows), flush=True)

        except Exception as e:
            print("Cloud unavailable:", e, flush=True)
            stop_upload.wait(5)


# ---------------- MAIN ACQUISITION LOOP ----------------

def main():
    init_database()

    uploader = threading.Thread(
        target=cloud_worker,
        daemon=True
    )
    uploader.start()

    last_alarm = None

    print("Danfoss integrated monitoring started")

    try:
        with ThreadPoolExecutor(max_workers=2) as pool:
            while True:
                started = time.monotonic()
                start_ms = int(time.time() * 1000)

                drive_future = pool.submit(read_drive)
                sensor_future = pool.submit(read_sensors)

                drive, drive_errors = drive_future.result()
                temp, vibration, sensor_errors = (
                    sensor_future.result()
                )

                record = {
                    "device_id": "fc302_01",
                    "timestamp_ms": int(time.time() * 1000),
                    "acquisition_start_ms": start_ms,
                    "acquisition_duration_ms": round(
                        (time.monotonic() - started) * 1000
                    ),
                    "drive": drive,
                    "temperature": temp,
                    "vibration": vibration,
                    "quality": {
                        "drive_ok": bool(drive) and not drive_errors,
                        "temperature_ok": bool(temp),
                        "vibration_ok": bool(vibration),
                        "speed_scale_verified": bool(SPEED_SCALE),
                        "drive_errors": drive_errors,
                        "sensor_errors": sensor_errors
                    }
                }

                # Record changes in alarm/warning status.
                alarm = drive.get("alarm_word")
                warning = drive.get("warning_word")

                if alarm is not None and warning is not None:
                    current_alarm = (alarm, warning)

                    changed = current_alarm != last_alarm
                    initial_normal = (
                        last_alarm is None
                        and current_alarm == (0, 0)
                    )

                    if changed and not initial_normal:
                        record["fault_event"] = {
                            "alarm_word": alarm,
                            "warning_word": warning,
                            "state": (
                                "ALARM" if alarm
                                else "WARNING" if warning
                                else "CLEARED"
                            )
                        }

                    last_alarm = current_alarm

                record_id = (
                    str(record["timestamp_ms"])
                    + "-"
                    + uuid.uuid4().hex[:8]
                )

                save_local(record_id, record)

                print(json.dumps(record, indent=2), flush=True)

                delay = INTERVAL - (
                    time.monotonic() - started
                )

                time.sleep(max(0, delay))

    except KeyboardInterrupt:
        print("Monitoring stopped")

    finally:
        stop_upload.set()
        uploader.join(timeout=12)


if __name__ == "__main__":
    main()