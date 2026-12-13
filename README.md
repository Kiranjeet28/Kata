# Event Ticket Booking System

Install dependencies in `backend` and `frontend` with `npm install`. Configure Supabase using `backend/.env.example`, then apply [the database schema](backend/db/schema.sql) to the development database. Run `npm run dev` in each directory and open the Vite URL. The dev proxy sends `/api` requests to `http://localhost:3000`. Set `VITE_API_BASE_URL` in `frontend/.env` when the frontend should use a different API origin.

The login form can quick-fill sample accounts. Create a dedicated User and Admin in the development Supabase project, then set `VITE_DEMO_USER_EMAIL`, `VITE_DEMO_USER_PASSWORD`, `VITE_DEMO_ADMIN_EMAIL`, and `VITE_DEMO_ADMIN_PASSWORD` in `frontend/.env`. Use the [authentication setup](docs/AUTHENTICATION.md) to assign the demo Admin role. Vite exposes these values to the browser, so use disposable demo credentials. Sign in as the admin to add catalog events from Manage Events.
