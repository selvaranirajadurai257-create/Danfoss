# Production deployment preparation

This repository is a single npm workspace. The React/Vite frontend is deployed as static files to Vercel, while the Express backend runs as a separate Node.js web service on Render. The Raspberry Pi hardware monitor remains a separate operational process and continues to upload to the existing Firebase paths.

No deployment, Firebase rule deployment, Firebase data mutation, DNS change, or account change is performed by this guide.

## 1. Prerequisites

- A Git repository containing this project root.
- Node.js 22.x locally and on the backend runtime.
- A Firebase web app configuration for the frontend.
- Firebase Email/Password Authentication enabled manually in the Firebase console.
- A Firebase service-account credential supplied to the backend through the hosting provider's secret-file mechanism or supported ADC configuration. Do not commit the JSON file.
- A Groq API key supplied only as a Render environment variable.

The existing `danfoss_monitor.py`, SQLite files, Firebase records, and Firebase database schema are not part of the web deployment artifact.

## 2. Environment variables

### Vercel frontend

Create these variables in the Vercel project for the Production environment. They are injected at build time and are intentionally prefixed with `VITE_` because Firebase browser configuration is public client configuration. Do not put backend secrets here.

| Variable | Required value |
| --- | --- |
| `VITE_FIREBASE_API_KEY` | Firebase web-app API key |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase web-app auth domain |
| `VITE_FIREBASE_DATABASE_URL` | Existing Realtime Database URL |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project ID |
| `VITE_FIREBASE_STORAGE_BUCKET` | Firebase web-app storage bucket |
| `VITE_FIREBASE_MESSAGING_SENDER_ID` | Firebase web-app sender ID |
| `VITE_FIREBASE_APP_ID` | Firebase web-app ID |
| `VITE_BACKEND_URL` | Final HTTPS Render backend URL, with no trailing `/` |
| `VITE_DATA_MODE` | `hardware` for production live data; `simulated` only for an explicitly isolated demonstration |

Use `frontend/.env.example` as the variable-name template. Never commit `frontend/.env`.

### Render backend

Create these variables in the Render service. `render.yaml` declares the values that must be entered manually, but it never contains their values.

| Variable | Required value |
| --- | --- |
| `NODE_ENV` | `production` |
| `FRONTEND_ORIGIN` | Exact HTTPS Vercel origin, for example `https://your-project.vercel.app` |
| `FIREBASE_DATABASE_URL` | The existing Realtime Database URL |
| `GOOGLE_APPLICATION_CREDENTIALS` | Runtime path to the uploaded Render secret file, or another supported ADC configuration |
| `GROQ_API_KEY` | Groq API key entered only in Render's secret environment settings |
| `GROQ_MODEL` | Approved Groq model identifier; the example uses `llama-3.3-70b-versatile` |
| `AI_REQUEST_TIMEOUT_MS` | `30000` unless an operational change is approved |
| `AI_RATE_LIMIT_PER_MINUTE` | `20` unless an operational change is approved |
| `LOG_LEVEL` | `info` |

Render supplies the listening `PORT` for a web service. The backend already falls back to `3001` for local development.

The Firebase service-account JSON must be uploaded as a protected secret file outside the repository checkout. Set `GOOGLE_APPLICATION_CREDENTIALS` to that runtime path. Do not paste the JSON into source, `render.yaml`, an environment example, build logs, or the browser bundle.

## 3. Vercel project settings

1. Sign in to Vercel and choose Add New > Project.
2. Connect the Git provider repository containing this project.
3. Keep the Root Directory at the repository root because the build uses the npm workspace lockfile and root scripts.
4. Add the frontend environment variables listed above to the Production environment.
5. Review the generated settings. Do not click Deploy until the Firebase domain and Render URL are ready.

The committed `vercel.json` sets:

- Install Command: `npm ci`
- Build Command: `npm run build:frontend`
- Output Directory: `frontend/dist`
- Framework: Vite
- SPA fallback: all application routes resolve to `index.html`

Set the frontend environment variables before the first build. After changing any `VITE_*` value, rebuild because Vite embeds these values into the static bundle.

When deployment is approved, start the deployment from the Vercel dashboard or the connected Git branch. After it completes, open the assigned HTTPS URL, test direct navigation to dashboard views, verify the PWA manifest and service worker, and check the browser console for errors.

## 4. Render project settings

1. Sign in to Render and choose New > Web Service.
2. Connect the same Git provider repository.
3. Use the repository root as the service Root Directory. This is the backend's deployment root for this monorepo; using `backend` alone would bypass the root workspace lockfile and scripts.
4. Enter the backend environment variables listed above.
5. Upload the Firebase service-account JSON as a protected Render secret file and set `GOOGLE_APPLICATION_CREDENTIALS` to its runtime path.
6. Review the settings. Do not create the service until the credentials and CORS origin have been approved.

The committed `render.yaml` records the intended settings:

- Build Command: `npm ci`
- Start Command: `npm run start:backend`
- Health Check Path: `/health`
- Runtime: Node.js

Enter the secret values in Render rather than committing them. Confirm that the service listens on Render's `PORT`, the health endpoint returns a 2xx response, and `FRONTEND_ORIGIN` exactly matches the Vercel origin.

When deployment is approved, create or manually deploy the Render service. After it starts, request `https://<render-service>.onrender.com/health`, confirm HTTP 200, and inspect logs for startup errors without copying credentials into the logs. Only then set the final Vercel `VITE_BACKEND_URL` and rebuild the frontend.

## 5. Firebase console checklist

Perform these manually in the existing Firebase project; this project does not automate them:

1. Confirm the existing Realtime Database URL.
2. Confirm Email/Password Authentication is enabled if that is the selected sign-in method.
3. Add the final Vercel domain to Authentication > Settings > Authorized domains.
4. Review the existing database rules and approve any rule deployment separately. The application expects authenticated reads and browser writes to remain denied.
5. Do not rename, migrate, clear, or rewrite any existing records.

The application continues to use exactly these paths:

- `drivers/fc302_01/latest`
- `drivers/fc302_01/history`
- `drivers/fc302_01/faults`

The Raspberry Pi Admin SDK upload path and the browser listener paths remain unchanged.

## 6. Runtime and PWA verification

Run locally from the repository root before creating an external deployment:

```powershell
npm ci
npm run build:frontend
npm test
npm run start:backend
```

Check `http://127.0.0.1:3001/health` in a separate terminal. The production build must contain the manifest, 192x192 and 512x512 icons, and service worker. Firebase and backend responses must not be added to the service worker runtime cache.

For a production smoke test, verify:

- The Vercel page renders and a direct navigation to each dashboard route works.
- Sign-in succeeds with a real authorized Firebase user.
- Hardware mode shows only Firebase data, with a clear loading, stale, missing, or offline state when data is unavailable.
- Simulated mode is selected only deliberately and is never used to mask a production Firebase outage.
- The health page reports browser, Firebase, listener, and backend status.
- The AI maintenance request reaches the Render origin only after authenticated sign-in and does not expose the Groq key.
- Browser developer tools show no secret service-account or Groq values in source, network responses, or storage.

## 7. Rollback and operational boundaries

Use the hosting provider's prior successful deployment to roll back application code. Do not roll back by altering Firebase records. Keep the Pi monitor and its SQLite database under the Raspberry Pi deployment procedure in `docs/deployment-pi.md`; never replace the Pi script with the web deployment artifact.

## 8. Deployment status

This repository contains preparation configuration only. Vercel, Render, Firebase, DNS, authentication settings, database rules, and production records are not changed by committing these files.

The direct `firebase-admin@14.7.0` package declares Node.js `>=22`, and the deployment runtime is pinned to Node 22. However, the current lockfile also contains hoisted transitive `@firebase/*` packages selected by that admin dependency that declare Node.js `>=24.12.0`; `npm install` therefore reports engine warnings on Node 22. The backend admin version was intentionally not changed. Resolve this warning with an explicitly approved dependency strategy before production deployment; do not conceal it with `npm audit fix --force` or an unreviewed dependency override.
