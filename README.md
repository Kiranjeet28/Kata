# Event Ticket Booking System

A React single-page app for browsing upcoming events, reserving tickets, and managing bookings. Visitors can browse and filter the catalog. Signed-in users can search, book tickets, and cancel eligible reservations. Admins can create, edit, and delete events and add seats.

**[Open the live demo on Vercel](https://kata-cyan.vercel.app/)**

[Public GitHub repository](https://github.com/Kiranjeet28/Kata) · [API reference](docs/API.md) · [Test report](docs/TEST-REPORT.md) · [Submission checklist](docs/SUBMISSION.md)

Start from the demo homepage and use the app navigation. The current deployment returns 404 on a direct visit to `/bookings` or a refresh of `/login`. The screenshots below show the newer local build.

## Live demo access for reviewers

### Admin review

1. Open the live demo from the link above and choose **Log in** from the app menu.
2. Sign in as `kiranjeetkour144@gmail.com` with the password `iamjeet8eeeew3333`.
3. Open **Manage Events** to review the Admin dashboard and the 30 events labeled **Demo**.

### New user registration

1. Choose **Register** from the app menu and submit your email address and password.
2. Open the inbox for the address you registered. If you used Gmail, check your Gmail inbox and Spam folder for the Supabase confirmation email. Follow its confirmation link.
3. Return to the live demo and choose **Log in**. Use the same email address and password.

With the built-in email provider, Supabase Auth sends up to **two auth emails per hour across the project**. Signup confirmations and other auth emails, such as password resets, share this quota. Confirmed accounts can continue to sign in with their password when the email quota is exhausted. If registration reports an email rate limit, wait for the quota to reset before trying again. See the [Supabase Auth rate limits](https://supabase.com/docs/guides/auth/rate-limits).

## Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | React 19, TypeScript, Vite, semantic HTML5, CSS, Tailwind CSS 4, and Radix Slot |
| Client architecture | React Context, History API routing, lazy-loaded pages, and Axios |
| Frontend testing | Vitest, jsdom, React Testing Library, MSW, V8 coverage, Playwright, and axe |
| Backend and data | Node.js, Express 5, TypeScript, Zod, Supabase Auth, PostgreSQL, Jest, and Supertest |

## Local setup

Use **Node.js 24 LTS** and npm. Create a development Supabase project and apply [the database schema](backend/db/schema.sql) through its SQL Editor. The schema creates the event, booking, and ticket-hold data model and the database functions used by the API.

Install each package from the repository root.

```sh
npm --prefix backend ci
npm --prefix frontend ci
```

Create `backend/.env` and enter the development project's URL and publishable or anon key. [Authentication setup](docs/AUTHENTICATION.md) explains email confirmation and assigning an Admin account.

```dotenv
SUPABASE_URL=
SUPABASE_ANON_KEY=
CORS_ORIGINS=http://localhost:5173
PORT=3000
```

| Backend variable | Purpose |
| --- | --- |
| `SUPABASE_URL` | Required URL of your Supabase project. |
| `SUPABASE_ANON_KEY` | Required Supabase publishable or legacy anon key. |
| `CORS_ORIGINS` | Comma-separated frontend origins allowed to access the API. Include the exact scheme, host, and port used by your browser. |
| `PORT` | Express listening port. Defaults to `3000`. |

The frontend works locally with the default Vite proxy. For an override, create `frontend/.env` using the configuration below.

| Frontend variable | Purpose |
| --- | --- |
| `VITE_API_BASE_URL` | Browser-visible API base. Defaults to `/api`. For a separately hosted API, enter its HTTPS origin or URL ending in `/api`. The client appends `/api` when needed. |
| `KATA_API_PROXY_TARGET` | Vite development proxy target for `/api`. Defaults to `http://localhost:3000`. Set this if the backend uses another port and the browser is using the relative API base. |
| `KATA_PLAYWRIGHT_CHANNEL` | Optional shell variable for Playwright. Set it to `chrome` to run against an installed Google Chrome when needed. |

Keep passwords, tokens, and private keys out of frontend environment files. Vite exposes `VITE_API_BASE_URL` to the browser.

Run these in separate terminals from the repository root.

```sh
npm --prefix backend run dev
```

```sh
npm --prefix frontend run dev
```

Open the URL printed by Vite, usually [http://localhost:5173](http://localhost:5173). Register an account and complete email confirmation if the Supabase project requires it. To populate a new database, assign Admin to a development account using the authentication setup, sign in again, and add upcoming events from **Manage Events**.

To build and preview the frontend, run `npm --prefix frontend run build` and `npm --prefix frontend run preview`. The static output is `frontend/dist/`. The development proxy is configured on the Vite dev server. For preview or hosting, set `VITE_API_BASE_URL` before building and add the preview or deployment origin to backend CORS, or route `/api` to the backend from the same origin. Configure a fallback to `index.html` for frontend routes on the static host.

## Frontend architecture

`main.tsx` mounts `App.tsx`. The app composes an error boundary, an auth provider, a shared layout, and a session-scoped event and booking provider. The route registry declares which pages are public, signed-in, or Admin-only. Pages load lazily through React Suspense, and the router checks access before rendering protected pages. The backend independently enforces authorization.

Page components coordinate workflows through Context and services. Reusable UI components handle forms, dialogs, tables, and feedback. Input and view state live in the relevant components. The auth context restores the session and resolves the user role from the API. The event and booking provider shares resource state across pages.

### Folder structure

```text
backend/
  db/            PostgreSQL schema and booking functions
  src/           Express routes, controllers, services, validation, and configuration
  tests/         Jest unit and Supertest API integration suites
frontend/
  public/        Static files served by Vite
  src/
    assets/      Bundled images and other assets
    components/ Shared layout, feature components, and UI primitives
    config/     App routes, endpoint paths, and client defaults
    context/    Auth session, shared event and booking state, and hooks
    pages/      Catalog, authentication, bookings, and admin screens
    routes/     Route registry, navigation, and access guards
    services/   Axios client, session and cache helpers, and API methods
    styles/     Catalog styling and theme
    types/      API models
    utils/      Formatting, filters, errors, and permissions
  tests/         Vitest suites, fixtures, MSW handlers, and render helpers
  e2e/           Playwright specs, API fixtures, and configuration
docs/            API, authentication, screenshots, test report, and submission review
prompts/         AI chat history and existing prompt files
```

## API integration

| Flow | Endpoints and behavior |
| --- | --- |
| Authentication | `POST /api/auth/register`, `POST /api/auth/login`, and `GET /api/auth/user` create an account, sign in, and restore the current user. |
| Catalog | `GET /api/events` supplies the public list. The public UI filters its loaded events. The signed-in search uses `GET /api/events/search`. |
| Bookings | `POST /api/events/:id/book` books tickets directly. The API also supports direct creation at `POST /api/bookings` and temporary holds under `/api/bookings/holds`. |
| Booking history | `GET /api/bookings/me` lists the current user's bookings. `POST /api/bookings/:id/cancel` cancels an eligible booking. |
| Admin | `GET /api/auth/admin` verifies access. `POST /api/events`, `PUT /api/events/:id`, `DELETE /api/events/:id`, and `POST /api/events/:id/add-seats` manage the catalog. |

The Axios request interceptor attaches the JWT as `Authorization: Bearer <token>` for requests that require a session. The client stores the token in browser local storage, clears expired sessions, and clears the active session on a matching authenticated `401`. Service methods validate response shapes and normalize errors. Event queries cache results for 60 seconds and booking history for 30 seconds. The cache deduplicates in-flight reads, invalidates affected queries after writes, and clears session-specific data when the session changes. See the [API reference](docs/API.md) for payloads and status codes.

## Tests

Run frontend commands from `frontend/`.

| Command | Coverage |
| --- | --- |
| `npm test` | Vitest unit, component, and integration tests |
| `npm run test:watch` | Vitest watch mode |
| `npm run test:types` | TypeScript checks for test code |
| `npm run test:coverage` | V8 coverage and configured thresholds |
| `npx playwright install chromium` | Installs the browser for Playwright on a new machine |
| `npm run test:e2e` | Browser journeys, responsive layout, keyboard interaction, and accessibility checks |
| `npm run lint` and `npm run build` | ESLint and the production build |

Vitest and Playwright use API fixtures. Browser tests launch Vite on port 5173 or reuse a local server on that port. In `backend/`, run `npm test -- --runInBand` for the Jest suite, including the API integration cases. See [frontend testing](frontend/tests/README.md) for fixture and coverage details and the [test report](docs/TEST-REPORT.md) for recorded results and final verification fields.

## Screenshots

| Upcoming events | Keyword filtering |
| --- | --- |
| ![Upcoming event catalog with theatre and concert cards](docs/screenshots/catalog.jpg) | ![Expanded catalog filters with a keyword applied](docs/screenshots/catalog-filter.jpg) |

| Sign-in | Registration |
| --- | --- |
| ![Event Ticket Booking System sign-in form](docs/screenshots/sign-in.jpg) | ![Event Ticket Booking System registration form](docs/screenshots/registration.jpg) |

## My AI Usage

The project records show assistance from the following tools.

| Tool | How it was used |
| --- | --- |
| ChatGPT and OpenAI Codex | Frontend planning, React UI and API integration, test setup and test cases, debugging, and the README and submission review. |
| GitHub Copilot | Backend implementation and tests for authentication, event management, booking, ticket holds, and validation. |
| Gemini | Backend prompt preparation, database diagram work, frontend development guidelines, and UI assistance. |
| Claude | Project agent guidelines and backend deployment packaging. |

**My reflection on how AI affected my workflow, what I verified manually, and where I revised AI output**

<!-- Add your own reflection here. -->

See [`prompts/`](prompts/) for the saved material. The [submission checklist](docs/SUBMISSION.md) tracks the remaining export and co-authorship verification.
