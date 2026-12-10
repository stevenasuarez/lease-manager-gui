# Lease Manager GUI: project execution guide

Read this before running or changing anything in this repo. It covers how the
project runs today and how work moves from idea to `main`.

## What this repo is

The web UI for creating and managing lease contracts for tenants.

- Frontend only: Create React App (React 18, react-router 6). UI text is in Spanish.
- The backend is a separate service, not in this repo. It must be running on
  `http://localhost:8080` (see `"proxy"` in `package.json`).

## Commands

There is one command for running the project:

| Command     | What it does                                              |
|-------------|-----------------------------------------------------------|
| `npm start` | Starts the dev server on http://localhost:3000 with hot reload. |

First time on a machine, run `npm install` once before `npm start`.

`package.json` also lists `build`, `test` and `eject` from the CRA template.
They are not part of the workflow yet: there are no tests, and **never run
`npm run eject`** (it cannot be undone).

## How to run the app

1. Start the backend so it answers on `http://localhost:8080`.
2. In this folder: `npm install` (first time only), then `npm start`.
3. Open http://localhost:3000. If lists are empty or saving fails, check the
   backend first.

## How work gets done

1. **Branch** from an up-to-date `main`. Name it with the next number and a
   short description, e.g. `00005-add-contract-download`.
2. **Change** only what the task needs. Keep UI text in Spanish.
3. **Check it by hand** with `npm start`: walk through the screens you touched
   (create, list, detail, edit, terminate a contract as relevant).
4. **Open a pull request** into `main`. The description must say what changed
   and **how to test it** (the exact screens and steps).
5. **Review and merge**: steven pulls the branch, tests it in VS Code, and
   merges. Nothing is pushed straight to `main`.

## Rules for Claude

- Only start work when asked. Do not refactor or "improve" beyond the task.
- Never push to `main`, merge a PR, or run `npm run eject`.
- Every PR or summary ends with clear steps for testing the change.
- Backend URLs are hard-coded in components; if you add a new call, follow the
  same pattern unless asked to centralize them.
