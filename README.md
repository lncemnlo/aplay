# Aplay

A job-application tracker for one job seeker. Add the jobs you're eyeing and move each one from *to do* to *applied* to *interview*. Next up: paste a posting and let AI fill in the role, pay and tech stack, then see how well it fits your skills.

> **Status: foundations done (M0).** Adding jobs by hand and tracking status work. AI extraction arrives in M1. See [docs/PROGRESS.md](docs/PROGRESS.md).

## What works now

- **Jobs:** title, company, location, setup (on-site, hybrid, remote), pay range in pesos per month ("30k" works), tech stack, posting link and notes.
- **Status pipeline:** to do → applied → interview → offer / rejected / skipped, with filters and counts. Moving a job to *applied* records the date.
- **Rules the API and database enforce:** required fields, a sensible pay range, no duplicate posting links, a cleaned-up stack (no duplicates or blanks), and readable error messages for every field.
- **Quality:** API tests against a real PostgreSQL database built from the migrations, component tests (Vitest), end-to-end tests on desktop and phone sizes (Playwright), and CI for both.

## Stack

| Part | Tech |
|---|---|
| API | Python 3.14, FastAPI, Pydantic v2 |
| Database | PostgreSQL 17, SQLAlchemy 2, Alembic |
| Front end | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4 |
| AI (M1) | Claude API |
| Tests | pytest, Vitest + Testing Library, Playwright |
| Tooling | uv, Ruff, ESLint, Prettier, GitHub Actions |

## Project structure

```
aplay/
├── api/      FastAPI app (src/aplay_api), Alembic migrations, pytest tests
├── web/      Next.js app (src/), unit tests next to the code, e2e/ Playwright tests
└── docs/     Spec and progress log
```

## Run it locally

Requirements: Python 3.14 with [uv](https://docs.astral.sh/uv/), PostgreSQL 17, Node.js 22+.

```bash
cd api
cp .env.example .env          # then fill in your PostgreSQL password
uv sync
uv run alembic upgrade head
uv run uvicorn aplay_api.main:app --port 8010

cd ../web
npm install
npm run dev                   # http://localhost:3000
```

## Tests

```bash
cd api && uv run pytest                       # needs APLAY_TEST_DATABASE_URL (a database the tests may wipe)
cd web && npm test && npm run test:e2e
```

## Docs

- [Specification](docs/SPEC.md)
- [Progress and decisions](docs/PROGRESS.md)
