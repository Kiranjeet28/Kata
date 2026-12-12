# User authentication

The backend uses Supabase Auth, backed by PostgreSQL, for password hashing and JWT issuance. Configure `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `backend/.env`.

- `POST /api/auth/register` accepts an email and a password of at least 8 characters.
- `POST /api/auth/login` accepts the same credentials and returns an `accessToken`.
- If email confirmation is enabled in Supabase, users must confirm their email before password login succeeds.
- `GET /api/auth/user` requires a valid `Authorization: Bearer <token>` header.
- `GET /api/auth/admin` requires a valid token and the `ADMIN` role.

New users default to the `USER` role. The API reads roles from Supabase `app_metadata`; assign `ADMIN` through a trusted Supabase admin workflow. Registration ignores client-supplied roles. Supabase manages JWT signing keys; this backend does not keep a local signing secret. Frontend logout is deferred until the frontend app is provided.
