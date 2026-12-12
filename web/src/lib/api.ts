export const SETUPS = ['onsite', 'hybrid', 'remote', 'unknown'] as const;
export const STATUSES = ['todo', 'applied', 'interview', 'offer', 'rejected', 'skipped'] as const;

export type Setup = (typeof SETUPS)[number];
export type Status = (typeof STATUSES)[number];

export const SETUP_LABELS: Record<Setup, string> = {
  onsite: 'On-site',
  hybrid: 'Hybrid',
  remote: 'Remote',
  unknown: 'Not stated',
};

export const STATUS_LABELS: Record<Status, string> = {
  todo: 'To do',
  applied: 'Applied',
  interview: 'Interview',
  offer: 'Offer',
  rejected: 'Rejected',
  skipped: 'Skipped',
};

export interface Job {
  id: number;
  title: string;
  company: string;
  location: string | null;
  setup: Setup;
  pay_min: number | null;
  pay_max: number | null;
  stack: string[];
  source_url: string | null;
  status: Status;
  applied_on: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface JobInput {
  title: string;
  company: string;
  location: string | null;
  setup: Setup;
  pay_min: number | null;
  pay_max: number | null;
  stack: string[];
  source_url: string | null;
  notes: string | null;
}

/** How a job's stack compares with your skills. `total` is 0 when no stack is listed. */
export interface Fit {
  matches: string[];
  gaps: string[];
  total: number;
}

/** An error from the API, with one message overall and one per field (FR-10). */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly fieldErrors: Record<string, string> = {},
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    });
  } catch {
    throw new ApiError("Couldn't reach the Aplay API. Check that it's running.", 0);
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => ({}))) as {
      message?: string;
      errors?: Record<string, string>;
    };
    throw new ApiError(
      body.message ?? 'Something went wrong. Try again.',
      response.status,
      body.errors,
    );
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export const api = {
  listJobs: (status?: Status) =>
    request<Job[]>(status ? `/api/jobs?status=${status}` : '/api/jobs'),
  createJob: (input: JobInput) =>
    request<Job>('/api/jobs', { method: 'POST', body: JSON.stringify(input) }),
  /** Replaces the job's details; the status and applied date stay as they are. */
  updateJob: (id: number, input: JobInput) =>
    request<Job>(`/api/jobs/${id}`, { method: 'PUT', body: JSON.stringify(input) }),
  deleteJob: (id: number) => request<void>(`/api/jobs/${id}`, { method: 'DELETE' }),
  jobFit: (id: number) => request<Fit>(`/api/jobs/${id}/fit`),
  getSkills: () => request<{ names: string[] }>('/api/skills'),
  /** Replaces the whole list; returns it cleaned and sorted. */
  saveSkills: (names: string[]) =>
    request<{ names: string[] }>('/api/skills', { method: 'PUT', body: JSON.stringify({ names }) }),
  changeStatus: (id: number, status: Status) =>
    request<Job>(`/api/jobs/${id}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
};
