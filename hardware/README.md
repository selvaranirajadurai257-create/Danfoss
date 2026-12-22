# Raspberry Pi hardware deployment

The existing `danfoss_monitor.py` remains at the project root and is not modified by the web application.

The documented Linux deployment location is:

```text
/opt/danfoss-drive-monitoring
```

The monitor should run with `/opt/danfoss-drive-monitoring` as its working directory because the existing Python code uses the relative SQLite filename `danfoss_data.db`.

Required runtime environment variables remain the variables already supported by the protected monitor:

- `DRIVE_PORT`
- `FIREBASE_DATABASE_URL`
- optional `SPEED_SCALE`
- Google Application Default Credentials, commonly supplied through `GOOGLE_APPLICATION_CREDENTIALS`

Service-account credentials must be stored outside the project checkout with restrictive file permissions.
