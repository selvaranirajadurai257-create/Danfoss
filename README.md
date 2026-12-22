# Danfoss Drive Monitoring

This is a single project containing the protected Raspberry Pi monitor, the React/Vite dashboard, the Node.js backend, shared Firebase contracts, and deployment documentation.

## Protected hardware monitor

`danfoss_monitor.py` is the existing hardware acquisition and Firebase upload program. It is intentionally kept at the project root and is not modified by the web application scaffolding.

## Approved Firebase paths

The web application must preserve these existing Realtime Database paths:

- `drivers/fc302_01/latest`
- `drivers/fc302_01/history`
- `drivers/fc302_01/faults`

The React dashboard, Firebase Authentication flow, bounded Firebase listeners, Express health/AI API, report exports, and PWA configuration are now implemented. Runtime dependency installation and production deployment still require the operator's network access, credentials, and explicit deployment approval.

## Local development

1. Copy `frontend/.env.example` to a local frontend environment file and configure the Firebase web app values.
2. Copy `backend/.env.example` to a local backend environment file and configure Firebase Admin ADC and Groq locally.
3. Install dependencies with `npm install` from this root.
4. Run the dashboard with `npm run dev:frontend` and the API with `npm run dev:backend`.

Never commit real environment files or credentials.
