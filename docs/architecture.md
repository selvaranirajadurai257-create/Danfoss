# Architecture

The project is one workspace with three runtime responsibilities:

1. The Raspberry Pi runs the existing `danfoss_monitor.py` acquisition process.
2. Firebase Realtime Database stores the existing `drivers/fc302_01` records.
3. The React PWA reads authorized Firebase data while the Express backend handles private Groq analysis and server-side services.

The Python monitor remains the source of hardware readings. The browser never communicates with Modbus or I2C hardware.
