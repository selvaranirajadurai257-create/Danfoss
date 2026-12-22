# Security model

- Firebase client reads require an authenticated user.
- Browser/client writes are denied by Realtime Database rules.
- Firebase Admin SDK access used by the Raspberry Pi is not restricted by client rules and can continue uploading existing records.
- Groq API credentials remain in the backend environment only.
- Service-account credentials remain outside the project checkout.
- Environment files containing real values are never committed.
- The PWA will precache only the application shell and will not runtime-cache Firebase or backend responses.
- Production deployments use HTTPS, restricted CORS, request validation, and rate limiting.
