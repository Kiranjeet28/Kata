# Event Ticket Booking System

Install dependencies in `backend` and `frontend` with `npm install`. Configure Supabase using `backend/.env.example`, then apply [the database schema](backend/db/schema.sql) to the development database. Run `npm run dev` in each directory and open the Vite URL. The dev proxy sends `/api` requests to `http://localhost:3000`. Set `VITE_API_BASE_URL` in `frontend/.env` when the frontend should use a different API origin.

Enter your account credentials in the login form. Use the [authentication setup](docs/AUTHENTICATION.md) to assign the Admin role, then sign in to add catalog events from Manage Events. Keep passwords and private keys out of frontend environment files. `VITE_API_BASE_URL` is public browser configuration.
