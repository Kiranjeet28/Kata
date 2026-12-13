# Test report

Run date **December 13, 2026 (IST)** · **Windows, Node.js 24.21.0**

## Fresh automated results

Application revision tested is `91618d407e17c5bd28cbd85019d6ffc2dba6a2e0`. The frontend coverage result below is from the original test suite. Backend lint passed after the ESLint configuration was added.

| Check | Command | Result |
| --- | --- | --- |
| Backend Jest | `npm test -- --runInBand` | **Passed.** 4 suites, 57 tests. The API integration tests mock Supabase. |
| Frontend Vitest and coverage | `npm run test:coverage -- --maxWorkers=2` | **147 tests passed** across 12 files. The coverage gate failed because function coverage was **88.37%**, below the **90%** threshold. Statements were **88.27%**, branches **84.32%**, and lines **90.55%**. |
| Frontend Playwright | `npm run test:e2e -- --workers=2` with `KATA_PLAYWRIGHT_CHANNEL=msedge` | **Passed.** 16 tests in 39.9 seconds. Includes sign-in, booking, reload, cancellation, User/Admin route access, responsive layouts, keyboard behavior, and axe checks. The browser tests use API fixtures. |
| Frontend test types | `npm run test:types` | **Passed.** |
| Frontend ESLint | `npm run lint` | **Passed.** |
| Frontend production build | `npm run build` | **Passed.** |
| Backend build | `npm run build` | **Passed.** |
| Backend ESLint | `npm run lint` | **Passed.** The backend uses the TypeScript parser and recommended ESLint rules. |

## Previous automated evidence

The earlier artifacts below lack a commit identifier. The fresh results above are the current verification record.

| Check | Artifact time (IST) | Observed result |
| --- | --- | --- |
| Frontend Vitest | Dec 13, 08:50 | `vitest run --maxWorkers=2 --reporter=dot` reported **12 files and 147 tests passed** in 78.08 seconds. |
| Frontend Playwright | Dec 13, 08:49 | Last-run status was **passed** with an empty failed-tests list. This artifact omits the executed test count and selection. |
| Earlier frontend Playwright | Dec 13 | A saved development run of `npm run test:e2e -- --workers=2` reported **16 tests passed** in 53.8 seconds using Edge. |
| Earlier frontend coverage | Dec 13, 05:48 | **89.92% statements, 84.75% branches, 90.72% functions, 93.10% lines**. The configured thresholds are 85%, 75%, 90%, and 90%, respectively. |

The source artifacts were `frontend/node_modules/.cache/kata-architecture-tests.log`, `frontend/node_modules/.cache/kata-playwright/.last-run.json`, and `frontend/node_modules/.cache/kata-coverage/index.html`.

## Browser smoke check

The local and deployed checks below were performed on December 13.

| Check | Result |
| --- | --- |
| Load the local homepage | Passed. The catalog displayed two upcoming events with seat availability and formatted prices. |
| Open the filters and enter a keyword | Passed. Searching for `Kata QA` reduced the catalog from two results to one. |
| Follow **Log in to book** and open registration | Passed. Both forms rendered with email and password inputs. |
| Visit `/bookings` and `/admin/events` while signed out | Passed. Both routes redirected to `/login`. |
| Load the Vercel homepage and open sign-in from the navigation | Passed. The public catalog returned two events and the login form rendered. The deployed UI was older than the tested local revision. |
| Open `/bookings` directly or refresh `/login` on Vercel | The existing deployment returned `404 NOT_FOUND` before the client router ran. A rewrite has been added in `frontend/vercel.json` and needs verification after deployment. |
| Sign in and book or cancel as a User | Passed with Playwright API fixtures. Live Supabase check pending. |
| Restrict Admin routes and test event management | User access restrictions, Admin navigation, and opening and dismissing the deletion dialog passed with Playwright API fixtures. Jest also exercised Admin-only event changes. Live Supabase check pending. |
| Inspect the catalog on mobile, tablet, and desktop | Passed responsive overflow checks with Playwright API fixtures. |

[Browse the application screenshots](../README.md#screenshots).

