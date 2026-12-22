# Tests

The root test command runs the contract, simulation, export, frontend integration, and backend integration checks:

```text
npm test
```

The frontend and backend workspace tests run as:

```text
npm --workspace frontend test
npm --workspace backend test
```

The checks are intentionally read-only with respect to Firebase and hardware. They validate the existing Firebase paths, modular client imports, authentication gates, simulation isolation, export behavior, backend health/CORS responses, and PWA configuration. They do not fabricate live sensor data or write to Firebase.
