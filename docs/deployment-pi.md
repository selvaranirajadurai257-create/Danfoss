# Raspberry Pi deployment

The project should be deployed to:

```text
/opt/danfoss-drive-monitoring
```

The systemd unit in `hardware/systemd/danfoss-monitor.service` uses that Linux path and starts the unchanged root-level `danfoss_monitor.py`.

The environment file is documented at:

```text
/etc/danfoss-drive-monitoring/monitor.env
```

That file must contain only secured runtime configuration and must not be committed to the project.
