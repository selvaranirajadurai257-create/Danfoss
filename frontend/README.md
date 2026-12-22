# Frontend

This workspace will contain the React/Vite industrial dashboard and installable PWA.

The dashboard includes authenticated Firebase sign-in, live `latest` listeners, bounded history/fault queries, health states, trend charts, CSV/print-to-PDF reports, advisory AI requests, and responsive industrial views.

Firebase and backend responses are not added to Workbox runtime caches. The application shows an explicit offline, stale, unavailable, or no-data state rather than fabricate sensor readings.
