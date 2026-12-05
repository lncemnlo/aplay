# Aplay — Specification

**Aplay** (Taglish for "apply") is a job-application tracker for one job seeker. Paste a job posting and Aplay pulls out the role, company, pay, setup and tech stack, shows how well it fits your skills, and keeps every application moving from *to do* to *applied* to *interview*.

Status: foundations (M0) in progress. See [PROGRESS.md](PROGRESS.md).

## 1. Problem

Job seekers in the Philippines apply on Indeed, JobStreet, LinkedIn and company sites at once. Postings are long and inconsistent (pay ranges, "hybrid", stacks buried in paragraphs). People lose track of where they applied, re-read the same postings, and can't see which skills keep coming up.

## 2. User

One person looking for work (first user: the developer, applying for junior developer roles). No sharing in v1.

## 3. Features

| # | Feature | Version |
|---|---|---|
| F1 | Add a job by hand: title, company, location, setup, pay range, stack, link, notes | v1 (M0) |
| F2 | Status pipeline: to do → applied → interview → offer / rejected / skipped | v1 (M0) |
| F3 | Job list with filter by status | v1 (M0) |
| F4 | **Paste a posting → AI extracts the fields**, shown for review before saving | v1 (M1) |
| F5 | **Fit check:** compare a job's stack with the user's skills list; show matches and gaps | v1 (M1) |
| F6 | Skills report: which technologies appear most across saved jobs | v1 (M2) |
| F7 | Follow-up reminders (no reply after N days) | v1 (M2) |
| F8 | Import from a Markdown table (the existing `job-applications.md`) | v1 (M2) |
| F9 | Sign-in and deploy | v2 |

## 4. Functional requirements

- **FR-01** Title and company are required, 1–120 characters each.
- **FR-02** Pay is stored as whole pesos per month. If both are given, minimum ≤ maximum. Both are optional ("not stated").
- **FR-03** Setup is one of `onsite`, `hybrid`, `remote`, `unknown`.
- **FR-04** Status is one of `todo`, `applied`, `interview`, `offer`, `rejected`, `skipped`. New jobs start as `todo`.
- **FR-05** Moving a job to `applied` records today's date as the applied date if none is set. Going back to `todo` clears it.
- **FR-06** A posting link is optional, but two jobs can't share the same link (no duplicates when re-pasting).
- **FR-07** Stack items are trimmed, de-duplicated ignoring case, and at most 30 per job.
- **FR-08** (M1) AI extraction never saves on its own: the user reviews and edits the extracted fields first. If the AI can't find a field, it's left empty rather than guessed.
- **FR-09** (M1) The posting text sent for extraction is not stored unless the user saves it in notes.
- **FR-10** Every API error returns a JSON body with a message a person can act on.

## 5. Non-functional requirements

| Area | Target |
|---|---|
| Privacy | The only data leaving the machine is posting text sent for AI extraction (M1). API keys come from environment variables, never the repo. |
| Cost | Extraction uses a small, fast model; one call per posting. |
| Testing | API tests against a real PostgreSQL database; component tests (Vitest); end-to-end tests (Playwright). AI extraction tested with recorded responses, so tests don't call the API. |

## 6. Tech stack

| Layer | Choice |
|---|---|
| API | Python 3.14, FastAPI, Pydantic v2 |
| Data | PostgreSQL 17, SQLAlchemy 2 (typed ORM), Alembic migrations |
| AI (M1) | Claude API with structured output |
| Front end | Next.js 16 (App Router), TypeScript, Tailwind CSS |
| Tests | pytest, Vitest + Testing Library, Playwright |
| Tooling | uv, Ruff, Prettier, GitHub Actions |

## 7. Data model

```
jobs   id, title, company, location, setup, pay_min, pay_max,
       stack (text[]), source_url (unique when set), status,
       applied_on (date), notes, created_at, updated_at
skills id, name (unique, case-insensitive)                     (M1)
```

## 8. API

| Method | Endpoint | Purpose | Milestone |
|---|---|---|---|
| GET | `/api/jobs?status=` | List jobs, newest first | M0 |
| POST | `/api/jobs` | Add a job | M0 |
| GET | `/api/jobs/{id}` | One job | M0 |
| PATCH | `/api/jobs/{id}/status` | Change status | M0 |
| PUT | `/api/jobs/{id}` | Edit a job (status and applied date stay as they are) | M1 |
| DELETE | `/api/jobs/{id}` | Delete a job | M1 |
| POST | `/api/extract` | Posting text → suggested fields | M1 |
| GET/PUT | `/api/skills` | Your skills list | M1 |
| GET | `/api/jobs/{id}/fit` | Matches and gaps | M1 |

## 9. Milestones

| # | Milestone | Scope |
|---|---|---|
| M0 | Foundations | Repo, spec, FastAPI + Next.js skeletons, jobs table and migration, add/list/status end to end, tests, CI |
| M1 | AI extraction and fit | Paste → extract → review → save; skills list; fit check |
| M2 | Insights | Skills report, follow-up reminders, Markdown import |
| M3 | Release | Polish, accessibility pass, deploy |
