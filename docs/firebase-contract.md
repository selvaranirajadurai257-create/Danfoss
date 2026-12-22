# Firebase contract

The existing paths are immutable:

- `drivers/fc302_01/latest`
- `drivers/fc302_01/history`
- `drivers/fc302_01/faults`

The frontend will subscribe to `latest`, query bounded windows of `history`, and query recent `faults`. It must display missing or stale values as unavailable rather than substitute fabricated readings.

The browser is read-only. The existing Python Firebase Admin uploader remains responsible for writes.
