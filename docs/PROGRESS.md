# Aplay — Progress

Last updated: 2026-12-12

## Milestones

| # | Milestone | Status | Done on | Notes |
|---|---|---|---|---|
| M0 | Foundations | Done | 2026-12-01 | FastAPI + SQLAlchemy 2 + PostgreSQL 17 with an Alembic migration (enums, check constraints, unique posting link); add, list, filter and change the status of jobs, with readable error messages; Next.js 16 app with the add form and job list. 14 API tests against a real PostgreSQL database; 7 Vitest tests; 4 Playwright tests (desktop and phone). CI for both. Checked in the browser with the real API: add a job, change status, reload. |
| M1 | AI extraction and fit | In progress | | Edit and delete jobs in the API (2026-12-05): `PUT /api/jobs/{id}` uses the same validation as adding and keeps the status and applied date; `DELETE /api/jobs/{id}`. 6 new API tests (20 in all). Edit and delete in the web app (2026-12-10): Edit opens the job in the form with Save and Cancel, Delete asks to confirm in place; 1 new Vitest test, 1 new Playwright test on desktop and phone; checked in the browser against the real API. Skills list API (2026-12-12): `GET/PUT /api/skills` saves the whole list, unique ignoring case (checked by the database too); 6 new API tests (26 in all). Fit check API (2026-12-12): `GET /api/jobs/{id}/fit` gives matches and gaps, merging true synonyms only (Postgres = PostgreSQL, but React Native ≠ React); 13 new tests (39 in all). Skills and fit in the web app (2026-12-12): a skills panel and a Check fit button per job; 3 new Vitest tests (11 in all) and 1 new Playwright test on desktop and phone; checked against the real API. Still to do: paste a posting → Claude API extracts fields → review → save. |
| M2 | Insights | Pending | | |
| M3 | Release | Pending | | |

## Decisions log

- 2026-12-01 — Built as the developer's own tracker for the current job search, replacing the Markdown table. It shows Python/FastAPI, PostgreSQL, Next.js/TypeScript, testing and (in M1) AI integration.
- 2026-12-01 — Pay is stored as whole pesos per month; job posts rarely mention centavos.
- 2026-12-01 — The posting link is unique, so re-pasting the same job is caught (409 with a clear message).
- 2026-12-01 — Next.js forwards `/api/*` to FastAPI (rewrites), so the browser talks to one origin and the API needs no CORS.
- 2026-12-01 — API tests run against a real PostgreSQL database built by the Alembic migrations; Playwright tests mock the API so they're fast and don't need a database.
- 2026-12-01 — The API runs on port 8010 locally (8000 is used by another local project).

## Known issues / limitations

- No AI extraction yet (M1). Jobs are added by hand.
- No sign-in: meant to run locally for one person until v2.
