# Lease Manager GUI: project execution guide

Read this before running or changing anything in this repo. It covers how the
project runs today and how work moves from idea to `main`.

## What this repo is

The web UI for creating and managing lease contracts for tenants.

- Frontend only: Create React App (React 18, react-router 6). UI text is in Spanish.
- The backend is a separate service, not in this repo. It must be running on
  `http://localhost:8080`. That address is set once in `src/config.js`
  (`API_URL`); to use another one, create `.env.local` with
  `REACT_APP_API_URL=http://host:port` and restart `npm start`.

## Commands

| Command     | What it does                                              |
|-------------|-----------------------------------------------------------|
| `npm start` | Starts the dev server on http://localhost:3000 with hot reload. |
| `npm test`  | Runs the unit tests (Jest + React Testing Library) in watch mode. Press `a` to run all, `q` to quit. No backend needed: tests mock `fetch`. |
| `npm run test:form` | Opens the "Crear contrato" form in a headless Chrome (Playwright), fills every field, checks the values and saves screenshots to `screenshots/`. Starts `npm start` itself if it is not running. No backend needed. First time only: `npx playwright install chromium`. |

First time on a machine, run `npm install` once before `npm start`.

`package.json` also lists `build` and `eject` from the CRA template. `build`
is not part of the workflow yet, and **never run `npm run eject`** (it cannot
be undone).

Tests live next to the code they test, named `*.test.js` (e.g.
`src/components/ViewContracts.test.js`). For a single non-watch run, as in CI:
`CI=true npm test` (Windows PowerShell: `$env:CI="true"; npm test`).

Browser tests (Playwright) live in `e2e/`, named `*.spec.js`; config in
`playwright.config.js`. Screenshots go to `screenshots/` and the HTML report to
`playwright-report/` (open with `npx playwright show-report`); both are
git-ignored.

## How to run the app

1. Start the backend so it answers on `http://localhost:8080`.
2. In this folder: `npm install` (first time only), then `npm start`.
3. Open http://localhost:3000. If lists are empty or saving fails, check the
   backend first.

## How work gets done

1. **Branch** from an up-to-date `main`. Name it with the next number and a
   short description, e.g. `00005-add-contract-download`.
2. **Change** only what the task needs. Keep UI text in Spanish.
3. **Run `npm test`** and make sure every test passes. Add or update tests
   for the logic you changed.
4. **Check it by hand** with `npm start`: walk through the screens you touched
   (create, list, detail, edit, terminate a contract as relevant).
5. **Open a pull request** into `main`. The description must say what changed
   and **how to test it** (the exact screens and steps).
6. **Review and merge**: steven pulls the branch, tests it in VS Code, and
   merges. Nothing is pushed straight to `main`.

## Rules for Claude

- Only start work when asked. Do not refactor or "improve" beyond the task.
- Never push to `main`, merge a PR, or run `npm run eject`.
- Every PR or summary ends with clear steps for testing the change.
- Backend calls build their URL from `API_URL` in `src/config.js`
  (e.g. ``fetch(`${API_URL}/details`)``); never hard-code the address again.
