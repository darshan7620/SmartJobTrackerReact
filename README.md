# Smart Job Tracker (Frontend-Only)

Smart Job Tracker is a frontend-only job portal built with **React + Vite + JavaScript**.

All application data (users, sessions, jobs, applications, and demo seed data) is stored in the browser using **localStorage**. No Java, Maven, Spring Boot, MySQL, or Ollama installation is required.

## Features

- Candidate registration and login (localStorage-based auth)
- HR login (seeded demo HR account)
- Role-based route protection (Candidate / HR)
- Session persistence and logout
- Public job browsing, search, filters, sorting, and pagination
- Job details and candidate apply flow
- Duplicate application prevention and application withdrawal
- Candidate applications tracking
- HR job management (create, edit, delete, view applicants)
- HR applicant status updates (with transition rules)
- Candidate and HR dashboards (counts, status breakdowns, recent activity)
- Local deterministic AI Job Matcher (no backend/model download)
- One-time seeded demo data (~60 additional realistic jobs) with non-destructive initialization

## Demo Accounts

- **HR:** `hrmanager` / `Hr@12345`
- **Candidate:** `janec` / `Candidate@123`

## Tech Stack

- React 19
- Vite 8
- React Router
- Browser localStorage (versioned keys)
- Node built-in test runner for service/storage tests

## Setup

1. Install Node.js (Node 20+ recommended; Node 24 works in this project).
2. Install frontend dependencies (uses the existing `frontend/package-lock.json`):

```bash
cd frontend
npm ci
```

## Run (one command)

From the project root:

```bash
npm run dev:all
```

App URL:

- `http://localhost:5173`

## Other Commands

From project root:

```bash
npm run test    # runs Node-based service/storage/auth/AI tests
npm run lint    # runs frontend oxlint
npm run build   # builds frontend (Vite)
```

You can also run frontend scripts directly inside `frontend/`.

## Local Data / Persistence

- Data is stored in browser localStorage under versioned `sjt:v1:*` keys.
- Demo data is seeded only when storage is empty/missing.
- Existing user-created data is preserved (no destructive reset).
- The extra ~60 demo jobs are added once using a separate seed marker and are not recreated after intentional deletions.

## Notes

- This is a frontend-only demo app. localStorage auth is not production-grade security.
- The AI matcher is deterministic and runs locally in the browser (no external AI service).
