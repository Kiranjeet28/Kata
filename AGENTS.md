# Agent.md

This file defines the rules the AI agent must follow in this project. Always keep this file in the context window.

## 1. Project Structure

* `backend/`: Node.js + Express + TypeScript
* `frontend/`: React + HTML + CSS

## 2. Core Rules

### Rule 1: Edit code only when files are in context

* Only edit or modify code if the relevant files are already in the context window.
* If the file you need to change is not in context, do NOT guess or write code from memory. Ask me to add the file first.
* Never invent file contents or assume what a file contains.

### Rule 2: Never run scripts unless I ask

* Do NOT run any script or command (npm install, npm run dev, build, test, node, ts-node, etc.) on your own.
* Run a script only when I explicitly ask you to.
* If a command is needed, tell me which one and why, then wait for my approval.

### Rule 3: Always keep Agent.md in context

* Agent.md must always be part of the context.
* Read it before every task and follow it.

### Rule 4: Update the changelog for feature changes

* Whenever a feature is added, deleted, or updated, document the change in `CHANGELOG.md`.
* Add each feature change as a dated entry under the appropriate `Added`, `Changed`, or `Removed` section.
* Include a short summary of the feature change and the relevant file or feature name.
* Do not update the changelog for documentation-only edits or other changes with no feature impact.

### Rule 5: Check feature test readiness before code changes

* Before changing feature code, inspect whether the feature has an applicable test script and whether its required test environment is available and configured.
* Do not run scripts or commands without the user's approval, as required by Rule 2.
* If the test script or required environment is missing or not ready, tell the user and ask how to proceed before changing feature code.

## 3. Backend Rules (`backend/`)

* Stack: Node.js, Express, TypeScript only.
* Use `.ts` files. Do not write plain `.js` files.
* Use strict typing. Avoid `any`.
* Suggested layout:
```
backend/
  src/
    routes/
    controllers/
    services/
    middleware/
    types/
    app.ts
    server.ts
  package.json
  tsconfig.json

```


* Keep routes thin, put logic in controllers/services.
* Handle errors with a central error middleware.
* Validate request input and return proper HTTP status codes.
* Keep secrets in environment variables, never hardcode them.

## 4. Frontend Rules (`frontend/`)

* Stack: React, HTML, CSS only.
* Use functional components and hooks.
* Keep one component per file, with its CSS next to it when practical.
* Use plain CSS (no extra CSS frameworks unless I ask).
* Suggested layout:
```
frontend/
  src/
    components/
    pages/
    styles/
    services/   (API calls to backend)
    App.jsx
    index.jsx
  public/
    index.html

```


* Keep API calls in `services/`, not inside UI components.
* **UI Styling & Cross-Platform Alignment:** Support React, Tailwind CSS, and semantic HTML5 (`<header>`, `<main>`, `<nav>`, `<section>`, `<button>`, etc.)—or React Native-compatible patterns when specified—using a **mobile-first**, **responsive design** across all device viewports (mobile, tablet, desktop).
* **DRY & Reusable Components:** Create each UI and feature component **only once** and reuse it across pages/views. Never duplicate code or create duplicate components.
* **Component-Based Architecture & SOLID Principles:**
* **Single Responsibility:** Keep UI presentation, API communication, caching, auth/JWT logic, and role checks in separate, focused components, hooks, and services.
* **Open/Closed:** Extend components through props and composition rather than rewriting core internals.
* **Liskov Substitution:** Ensure shared/variant components behave consistently wherever substituted.
* **Interface Segregation:** Pass only minimal, specific props and hook values needed by each component.
* **Dependency Inversion:** UI components must depend on service/hook/context abstractions rather than directly coupling to HTTP clients or storage implementations.


* **State Management & Context API:**
* Maintain a clear boundary between **local state** (UI/form/component-scoped state) and **global state**.
* Use **React Context API** purposefully for cross-cutting global state (auth/JWT session, user role, shared cache/app state) rather than unnecessary prop-drilling or local state.


* **API Integration, Axios, JWT & Caching:**
* Align all REST API endpoints, request/response payloads, and role definitions with `docs/api.md`.
* Never hardcode or guess production API base URLs; use an environment variable (e.g., `VITE_API_BASE_URL` / `REACT_APP_API_BASE_URL`).
* Use **Axios** in `services/` for all REST API calls, built side by side with the UI features.
* Maintain **JWT handling** via Axios request/response interceptors (attaching `Authorization: Bearer <token>`, handling token storage, and managing `401`/expiration flows).
* Implement **client-side caching** (cache keys, TTL/invalidation, and request deduplication) for API responses to prevent redundant network calls.


* **Role-Based UI & Lazy Loading:**
* Enforce **role-based UI** rendering and route/action guards aligned with the user roles defined in `docs/api.md`.
* Implement **lazy loading** (`React.lazy` + `Suspense` for routes/heavy components and deferred asset loading) to optimize initial bundle size and load performance.


* **TDD Workflow (Red -> Green -> Refactor):**
* Follow strict **Red -> Green -> Refactor** discipline for feature development:
1. **Red Phase:** Write failing tests first covering component behavior, role-based UI, JWT handling, caching, and API integration against `docs/api.md`.
2. **Green Phase:** Write the minimal, clean implementation to make the Red-phase tests pass.
3. **Refactor Phase:** Pause after the Green phase so the user can review and perform refactoring before marking the feature complete.





## 5. General Behavior

* Make the smallest change needed. Do not rewrite unrelated code.
* Follow the existing code style and naming.
* Explain briefly what you changed and in which file.
* If a request is unclear, ask a question before changing code.