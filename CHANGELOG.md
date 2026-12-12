# Changelog

All notable feature changes to this project will be documented in this file.

## Changed

- 2026-12-12: Refactored event listing with validated optional pagination and sorting, centralized event errors, and database constraints.
- 2026-12-12: Updated the repository agent rules in `AGENTS.md` to require changelog entries for feature additions, deletions, and updates.
- 2026-12-12: Enforced uppercase `USER`/`ADMIN` roles and documented the default role and Supabase-managed JWT signing in backend authentication.

## Added

- 2026-12-12: Added the ticket booking API with quantity validation, price calculation, booking storage, and available-seat updates.
- 2026-12-12: Added Supabase-backed Admin event management and upcoming event search/filtering in the backend.
- 2026-12-12: Added Supabase-backed user registration/login, JWT authentication, and User/Admin authorization routes in the backend.