# Web deployment

The frontend and backend remain workspaces within the same project directory. The frontend is built as static assets for HTTPS hosting, while the backend runs as a separate Node.js process with private environment variables.

Before deployment:

1. Configure `frontend/.env` from `frontend/.env.example` with the Firebase web-app configuration and backend URL.
2. Configure `backend/.env` from `backend/.env.example` with `FIREBASE_DATABASE_URL`, `GOOGLE_APPLICATION_CREDENTIALS`, and `GROQ_API_KEY`.
3. Enable Firebase Email/Password Authentication in the Firebase console.
4. Review `config/firebase/database.rules.json` and explicitly approve deployment.
5. Install dependencies with `npm install` and run `npm run build:frontend`.

No production hosting, Firebase rule deployment, or external account changes have been performed by this task.
