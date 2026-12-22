# Backend

This workspace will contain the Express API, Firebase Admin integration, and Groq maintenance assistant.

The backend keeps Groq credentials and Firebase Admin credentials server-side. It provides `/health` and authenticated `POST /api/maintenance/analyze` endpoints with CORS, Helmet, request validation, rate limiting, and safe error responses.

Firebase Admin uses Application Default Credentials. Configure `GOOGLE_APPLICATION_CREDENTIALS` in the server environment; never place service-account JSON in the frontend or repository.
