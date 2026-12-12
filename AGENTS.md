# Agent.md

This file defines the rules the AI agent must follow in this project. Always keep this file in the context window.

## 1. Project Structure

- `backend/`: Node.js + Express + TypeScript
- `frontend/`: React + HTML + CSS

## 2. Core Rules

### Rule 1: Edit code only when files are in context
- Only edit or modify code if the relevant files are already in the context window.
- If the file you need to change is not in context, do NOT guess or write code from memory. Ask me to add the file first.
- Never invent file contents or assume what a file contains.

### Rule 2: Never run scripts unless I ask
- Do NOT run any script or command (npm install, npm run dev, build, test, node, ts-node, etc.) on your own.
- Run a script only when I explicitly ask you to.
- If a command is needed, tell me which one and why, then wait for my approval.

### Rule 3: Always keep Agent.md in context
- Agent.md must always be part of the context.
- Read it before every task and follow it.

### Rule 4: Update the changelog for feature changes
- Whenever a feature is added, deleted, or updated, document the change in `CHANGELOG.md`.
- Add each feature change as a dated entry under the appropriate `Added`, `Changed`, or `Removed` section.
- Include a short summary of the feature change and the relevant file or feature name.
- Do not update the changelog for documentation-only edits or other changes with no feature impact.

### Rule 5: Check feature test readiness before code changes
- Before changing feature code, inspect whether the feature has an applicable test script and whether its required test environment is available and configured.
- Do not run scripts or commands without the user's approval, as required by Rule 2.
- If the test script or required environment is missing or not ready, tell the user and ask how to proceed before changing feature code.

## 3. Backend Rules (`backend/`)

- Stack: Node.js, Express, TypeScript only.
- Use `.ts` files. Do not write plain `.js` files.
- Use strict typing. Avoid `any`.
- Suggested layout:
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
- Keep routes thin, put logic in controllers/services.
- Handle errors with a central error middleware.
- Validate request input and return proper HTTP status codes.
- Keep secrets in environment variables, never hardcode them.

## 4. Frontend Rules (`frontend/`)

- Stack: React, HTML, CSS only.
- Use functional components and hooks.
- Keep one component per file, with its CSS next to it when practical.
- Use plain CSS (no extra CSS frameworks unless I ask).
- Suggested layout:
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
- Keep API calls in `services/`, not inside UI components.

## 5. General Behavior

- Make the smallest change needed. Do not rewrite unrelated code.
- Follow the existing code style and naming.
- Explain briefly what you changed and in which file.
- If a request is unclear, ask a question before changing code.