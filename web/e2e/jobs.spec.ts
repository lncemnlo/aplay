import { expect, test, type Page } from '@playwright/test';

type Job = Record<string, unknown> & { id: number; status: string };

/** A small in-memory stand-in for the FastAPI jobs API. */
async function mockApi(page: Page, initial: Job[] = []) {
  const jobs = [...initial];
  await page.route('**/api/jobs**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() === 'GET') {
      return route.fulfill({ json: jobs });
    }
    if (request.method() === 'POST') {
      const body = request.postDataJSON();
      const job = {
        ...body,
        id: jobs.length + 1,
        status: 'todo',
        applied_on: null,
        created_at: '',
        updated_at: '',
      };
      jobs.unshift(job);
      return route.fulfill({ status: 201, json: job });
    }
    if (request.method() === 'PUT') {
      const id = Number(url.pathname.split('/')[3]);
      const job = jobs.find((j) => j.id === id)!;
      Object.assign(job, request.postDataJSON());
      return route.fulfill({ json: job });
    }
    if (request.method() === 'DELETE') {
      const id = Number(url.pathname.split('/')[3]);
      jobs.splice(
        jobs.findIndex((j) => j.id === id),
        1,
      );
      return route.fulfill({ status: 204 });
    }
    if (request.method() === 'PATCH') {
      const id = Number(url.pathname.split('/')[3]);
      const job = jobs.find((j) => j.id === id)!;
      job.status = request.postDataJSON().status;
      job.applied_on = job.status === 'applied' ? '2026-12-01' : job.applied_on;
      return route.fulfill({ json: job });
    }
    return route.fallback();
  });
}

test('adds a job and moves it to applied', async ({ page }) => {
  await mockApi(page);
  await page.goto('/');
  await expect(page.getByText('No jobs yet.')).toBeVisible();

  await page.getByLabel('Job title').fill('Junior Full-Stack Developer');
  await page.getByLabel('Company').fill('Proseso Consulting');
  await page.getByLabel('Setup').selectOption('hybrid');
  await page.getByLabel('Pay from (₱/month)').fill('30k');
  await page.getByLabel('Pay to (₱/month)').fill('45k');
  await page.getByLabel('Stack (comma-separated)').fill('TypeScript, React, FastAPI');
  await page.getByRole('button', { name: 'Add job' }).click();

  const card = page
    .getByRole('listitem')
    .filter({ has: page.getByRole('heading', { name: 'Junior Full-Stack Developer' }) });
  await expect(card).toContainText('Proseso Consulting · Hybrid · ₱30,000–45,000');
  await expect(card.getByRole('list', { name: 'Stack', exact: true })).toContainText('FastAPI');

  await card.getByLabel(/Status for/).selectOption('applied');
  await expect(card).toContainText('Applied on 2026-12-01');
  await page.getByRole('button', { name: /^Applied 1$/ }).click();
  await expect(card).toBeVisible();
  await page.getByRole('button', { name: /^To do 0$/ }).click();
  await expect(page.getByText('No jobs with this status.')).toBeVisible();
});

test('edits a job, keeps its status, then deletes it after confirming', async ({ page }) => {
  await mockApi(page, [
    {
      id: 1,
      title: 'Junior .NET Developer',
      company: 'SD Solutions',
      location: 'Pasig',
      setup: 'onsite',
      pay_min: 30000,
      pay_max: 40000,
      stack: ['C#'],
      source_url: null,
      notes: null,
      status: 'applied',
      applied_on: '2026-12-01',
      created_at: '',
      updated_at: '',
    },
  ]);
  await page.goto('/');

  await page.getByRole('button', { name: 'Edit Junior .NET Developer at SD Solutions' }).click();
  await expect(page.getByRole('heading', { name: 'Edit job' })).toBeFocused();
  await page.getByLabel('Job title').fill('Junior C# Developer');
  await page.getByLabel('Setup').selectOption('hybrid');
  await page.getByRole('button', { name: 'Save changes' }).click();

  const card = page
    .getByRole('listitem')
    .filter({ has: page.getByRole('heading', { name: 'Junior C# Developer' }) });
  await expect(card).toContainText('SD Solutions · Pasig · Hybrid');
  await expect(card).toContainText('Applied on 2026-12-01');
  await expect(page.getByText('Saved Junior C# Developer at SD Solutions.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Add a job' })).toBeVisible();

  await card.getByRole('button', { name: /^Delete/ }).click();
  await card.getByRole('button', { name: 'Keep' }).click();
  await expect(card).toBeVisible();

  await card.getByRole('button', { name: /^Delete/ }).click();
  await card.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(page.getByText('Deleted Junior C# Developer at SD Solutions.')).toBeVisible();
  await expect(page.getByText('No jobs yet.')).toBeVisible();
});

test('explains when the API is down', async ({ page }) => {
  await page.route('**/api/jobs**', (route) => route.abort());
  await page.goto('/');
  await expect(page.getByText("Couldn't reach the Aplay API")).toBeVisible();
});
