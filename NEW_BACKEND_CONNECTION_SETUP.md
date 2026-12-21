# Connect Frontend to the new school backend

1. Copy `.env.example` to `.env` in the frontend folder.
2. Set `VITE_API_URL` to the new backend origin, without a trailing slash and without `/api`. Example: `https://your-new-school-backend.onrender.com`.
3. Restart the Vite dev server or rebuild/redeploy the frontend after changing the environment variable.

The Axios and RTK Query clients append `/api` automatically. Direct `/api/...` calls continue to use the origin variable.
