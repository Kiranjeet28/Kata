# Changelog

All notable feature changes to this project will be documented in this file.

## Added

- 2026-12-13: Added confirmed event deletion and a separate Add Seats workflow to Manage Events.

## Changed

- 2026-12-13: Configured Vercel to load the frontend on direct visits and refreshes of application routes (`frontend/vercel.json`).
- 2026-12-13: Reduced redundant catalog requests and card renders, deferred protected search controls, and replaced third-party event photos with compressed local images.
- 2026-12-13: Added pointer-responsive 3D event photos, tactile ticket controls, and ticket quantity steppers with live totals and reduced-motion support.
- 2026-12-13: Applied the shared INR currency format to event cards, Manage Events cards, ticket prices, and My Bookings totals (`frontend/src/utils/format.ts`).
- 2026-12-13: Redirected authenticated users from the login and registration routes to the events page.
- 2026-12-13: Reject supplied event codes, check the actual event start time after acquiring booking locks, and disable open booking dialogs at the cutoff.
- 2026-12-13: Made generated event codes read-only, added date-range validation and clearing to event search, and aligned booking cancellation with the current event start time.
- 2026-12-13: Expanded Manage Events to show event codes and seat availability and to edit event details through a form shared with event creation.
- 2026-12-13: Aligned the frontend API client and event forms with the backend contract, protected bearer headers, normalized API errors, and added tested admin and ticket-hold services.
- 2026-12-13: Added reusable application layout, navigation, form controls, feedback, and confirmation dialogs, with keyboard focus handling and recovery for missing pages and render errors.
- 2026-12-13: Added the frontend testing foundation with shared MSW fixtures, Testing Library setup, coverage thresholds, and Playwright journey and accessibility checks.
- 2026-12-13: Added a shared frontend design system, accessible booking dialogs and tables, mobile navigation, and lazy pages for the admin dashboard, event management, event creation, and booking oversight.
- 2026-12-13: Connected the Vite development server to the local API and handled malformed catalog responses without replacing the event screen with a render error.
- 2026-12-13: Added public event browsing, account registration and sign-in, protected event search and bookings, and admin event pricing. The frontend shares session and booking state, caches API reads, and displays API and rendering errors.
- 2026-12-12: Added safe server-side Supabase sign-in error code/status diagnostics and documented the email-confirmation login requirement.
- 2026-12-12: Made the booking status constraint setup re-runnable by removing both legacy and current constraint names before recreation.
- 2026-12-12: Added safe server-side Supabase sign-up error code/status diagnostics while keeping provider details out of the registration response.
- 2026-12-12: Made the `add_event_seats` database role check reject missing or non-admin role claims.
- 2026-12-12: Added safe event-code uniqueness conflict responses and transactional cancellation checks for ownership, event start, and repeat requests.
- 2026-12-12: Added generated unique event codes, supported event-category validation, and available-seat input/output in the event API and database schema.
- 2026-12-12: Refactored ticket booking to validate quantities server-side, derive prices from event records, support retry idempotency, and restore state safely through PostgreSQL transactions.
- 2026-12-12: Replaced pre-check-only seat allocation with atomic conditional SQL decrements to prevent concurrent overselling.
- 2026-12-12: Made ticket booking atomic and protected seat allocation with PostgreSQL row locking, database constraints, and booking RLS.
- 2026-12-12: Refactored event listing with validated optional pagination and sorting, centralized event errors, and database constraints.
- 2026-12-12: Updated the repository agent rules in `AGENTS.md` to require changelog entries for feature additions, deletions, and updates.
- 2026-12-12: Enforced uppercase `USER`/`ADMIN` roles and documented the default role and Supabase-managed JWT signing in backend authentication.

## Added

- 2026-12-12: Added the requested event search, event-seat, event-ticket, user-booking, and booking-cancellation API endpoint names.
- 2026-12-12: Added 10-minute temporary quantity holds with hold confirmation and cancellation for ticket booking.
- 2026-12-12: Added the ticket booking API with quantity validation, price calculation, booking storage, and available-seat updates.
- 2026-12-12: Added Supabase-backed Admin event management and upcoming event search/filtering in the backend.
- 2026-12-12: Added Supabase-backed user registration/login, JWT authentication, and User/Admin authorization routes in the backend.
