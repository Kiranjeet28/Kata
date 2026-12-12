# Frontend testing

Run the commands from `frontend/`.

| Command | What it checks |
| --- | --- |
| `npm test` | Vitest unit, component, and integration tests |
| `npm run test:watch` | Vitest while editing |
| `npm run test:types` | TypeScript for Vitest helpers, suites, and Playwright specs |
| `npm run test:coverage` | V8 coverage with enforced minimums |
| `npm run test:e2e` | Chromium browser journeys, responsive layouts, keyboard behavior, and axe checks |
| `npm run lint` | ESLint for app and test source |
| `npm run build` | TypeScript and the production Vite build |

After installing packages on a new machine, run `npx playwright install chromium` to install the browser. Playwright reuses a running frontend on port 5173 in local development or starts Vite on that port. The browser tests intercept API requests and require no backend credentials. On Windows, if the bundled browser cannot launch and Chrome is installed, set `KATA_PLAYWRIGHT_CHANNEL=chrome` before running the browser suite.

## Where tests belong

| Suite | Location | Standards |
| --- | --- | --- |
| Unit | `tests/unit/` | Test helpers and configuration with representative inputs and boundary cases. Use deterministic clocks for TTL and expiry. For cache tests, check requests, deduplication, invalidation, and recovery after failure. |
| Component | `tests/components/` | Render the shared primitive directly. Locate it by role, label, or accessible name. Use `user-event` for interaction and `jest-dom` for disabled, busy, invalid, focus, and announcement states. Test public behavior across variants and messages. |
| Integration | `tests/integration/` | Render `App` for navigation and layout structure. Use `renderWithProviders` for components that need session or booking state and `renderHookWithProviders` for Context hooks. Exercise the real Axios client through MSW when checking bearer headers, API errors, role guards, and state updates. |
| Browser | `e2e/*.pw.ts` | Exercise public browsing, sign-in, session restoration, booking and cancellation, role restrictions, and error recovery. Verify viewport behavior and dialog focus in the browser. Use axe alongside keyboard checks. Review screen-reader announcements and visual behavior manually for high-impact changes. |

Vitest inherits the app Vite config, including resolver settings and plugins. Import Vitest APIs explicitly. File-level DOM directives in older tests are supported, and jsdom is now the default. The app uses relative source imports, so the test setup follows the same convention.

## API fixtures

`fixtures.ts` creates users, test JWTs, events, and bookings. `mocks/handlers.ts` covers the authentication, event, booking, and hold routes described in `docs/API.md`. Each test gets fresh handler state. The auth mocks use fixture tokens and never access an identity provider. For an exceptional response, use `server.use(...)` in a Vitest case or pass `overrides` to the browser API fixture. Keep endpoint responses and status codes aligned with the API document. A request without a fixture fails rather than reaching a live API.

Use `renderApp` for the real route, provider, and layout tree. Provider-only helpers keep tests that exercise a single component or hook focused. The stylesheet and responsive behavior are verified in Playwright.

The older tests that inspect Axios adapter options can keep their adapter mocks. New integration and browser flows should use the shared MSW fixtures.

## Coverage

Coverage measures production code in `src/`, excluding type-only modules and the browser entry point. The minimums are 85% for statements, 75% for branches, and 90% for lines and functions. Text summaries are printed during the run. HTML and LCOV reports are written to `node_modules/.cache/kata-coverage`.
