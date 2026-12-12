'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import { JobFit } from '@/components/job-fit';
import { JobForm } from '@/components/job-form';
import { SkillsPanel } from '@/components/skills-panel';
import {
  api,
  ApiError,
  SETUP_LABELS,
  STATUS_LABELS,
  STATUSES,
  type Job,
  type Status,
} from '@/lib/api';
import { formatPay } from '@/lib/format';

export function JobBoard() {
  const [jobs, setJobs] = useState<Job[] | null>(null);
  const [filter, setFilter] = useState<Status | 'all'>('all');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editing, setEditing] = useState<Job | null>(null);
  const [confirmingDelete, setConfirmingDelete] = useState<number | null>(null);
  // Goes up when the skills are saved, so fit results from the old list disappear.
  const [skillsVersion, setSkillsVersion] = useState(0);
  const formPanel = useRef<HTMLElement>(null);

  function startEditing(job: Job) {
    setEditing(job);
    setConfirmingDelete(null);
    // Move focus to the form heading so keyboard and screen reader users land on it.
    requestAnimationFrame(() => {
      formPanel.current?.scrollIntoView?.({ block: 'start' });
      formPanel.current?.querySelector<HTMLElement>('h2')?.focus();
    });
  }

  async function deleteJob(job: Job) {
    try {
      await api.deleteJob(job.id);
      setJobs((list) => list?.filter((j) => j.id !== job.id) ?? null);
      if (editing?.id === job.id) setEditing(null);
      setNotice(`Deleted ${job.title} at ${job.company}.`);
      setError('');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't delete the job.");
    } finally {
      setConfirmingDelete(null);
    }
  }

  const load = useCallback(async () => {
    try {
      setJobs(await api.listJobs());
      setError('');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't load your jobs.");
      setJobs([]);
    }
  }, []);

  useEffect(() => {
    // Initial load from the API; state updates happen after the request resolves.
    void load(); // eslint-disable-line react-hooks/set-state-in-effect
  }, [load]);

  async function changeStatus(job: Job, status: Status) {
    try {
      const updated = await api.changeStatus(job.id, status);
      setJobs((list) => list?.map((j) => (j.id === updated.id ? updated : j)) ?? null);
      setNotice(`${job.title} at ${job.company}: ${STATUS_LABELS[status]}.`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't change the status.");
    }
  }

  const counts = Object.fromEntries(
    STATUSES.map((s) => [s, jobs?.filter((j) => j.status === s).length ?? 0]),
  ) as Record<Status, number>;
  const visible = jobs?.filter((j) => filter === 'all' || j.status === filter) ?? [];

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[360px_minmax(0,1fr)]">
      <div className="grid gap-6">
        <section ref={formPanel} className="rounded-xl border border-line bg-surface p-5">
          {editing ? (
            <JobForm
              key={editing.id}
              job={editing}
              onSubmit={(input) => api.updateJob(editing.id, input)}
              onSaved={(job) => {
                setJobs((list) => list?.map((j) => (j.id === job.id ? job : j)) ?? null);
                setEditing(null);
                setNotice(`Saved ${job.title} at ${job.company}.`);
              }}
              onCancel={() => setEditing(null)}
            />
          ) : (
            <JobForm
              onSubmit={api.createJob}
              onSaved={(job) => {
                setJobs((list) => [job, ...(list ?? [])]);
                setNotice(`Added ${job.title} at ${job.company}.`);
              }}
            />
          )}
        </section>
        <section className="rounded-xl border border-line bg-surface p-5">
          <SkillsPanel onSaved={() => setSkillsVersion((v) => v + 1)} />
        </section>
      </div>

      <section className="grid min-w-0 gap-4" aria-labelledby="jobs-title">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id="jobs-title" className="mr-2 text-lg font-semibold">
            Your jobs
          </h2>
          <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-1.5">
            {(['all', ...STATUSES] as const).map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={filter === s}
                onClick={() => setFilter(s)}
                className="rounded-full border border-line px-3 py-1 text-sm aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:font-semibold"
              >
                {s === 'all' ? `All ${jobs?.length ?? 0}` : `${STATUS_LABELS[s]} ${counts[s]}`}
              </button>
            ))}
          </div>
        </div>

        <p aria-live="polite" className="text-sm text-ok empty:hidden">
          {notice}
        </p>
        {error ? (
          <p role="alert" className="text-sm text-danger">
            {error}
          </p>
        ) : null}

        {jobs === null ? (
          <p className="text-muted">Loading your jobs…</p>
        ) : visible.length === 0 ? (
          <div className="rounded-xl border border-dashed border-line p-8 text-center">
            <p className="font-semibold">
              {jobs.length ? 'No jobs with this status.' : 'No jobs yet.'}
            </p>
            <p className="text-muted">
              {jobs.length ? 'Pick another filter.' : 'Add the first posting you want to apply to.'}
            </p>
          </div>
        ) : (
          <ul className="grid gap-3">
            {visible.map((job) => (
              <li key={job.id} className="grid gap-2 rounded-xl border border-line bg-surface p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-semibold">
                      {job.source_url ? (
                        <a
                          href={job.source_url}
                          target="_blank"
                          rel="noreferrer"
                          className="hover:underline"
                        >
                          {job.title}
                        </a>
                      ) : (
                        job.title
                      )}
                    </h3>
                    <p className="text-sm text-muted">
                      {job.company}
                      {job.location ? ` · ${job.location}` : ''} · {SETUP_LABELS[job.setup]} ·{' '}
                      {formatPay(job.pay_min, job.pay_max)}
                    </p>
                  </div>
                  <label className="flex items-center gap-2 text-sm">
                    <span className="sr-only">
                      Status for {job.title} at {job.company}
                    </span>
                    <select
                      value={job.status}
                      onChange={(e) => changeStatus(job, e.target.value as Status)}
                      className="rounded-lg border border-line bg-canvas px-2 py-1"
                    >
                      {STATUSES.map((s) => (
                        <option key={s} value={s}>
                          {STATUS_LABELS[s]}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
                {job.stack.length ? (
                  <ul className="flex flex-wrap gap-1.5" aria-label="Stack">
                    {job.stack.map((tech) => (
                      <li
                        key={tech}
                        className="rounded-md bg-accent-soft px-2 py-0.5 text-xs font-medium"
                      >
                        {tech}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {job.stack.length ? (
                  <JobFit key={`${skillsVersion}:${job.stack.join('|')}`} job={job} />
                ) : null}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-muted empty:hidden">
                    {job.applied_on ? `Applied on ${job.applied_on}` : ''}
                  </p>
                  {confirmingDelete === job.id ? (
                    <div
                      role="group"
                      aria-label={`Delete ${job.title} at ${job.company}?`}
                      className="flex items-center gap-2 text-sm"
                    >
                      <span>Delete this job?</span>
                      <button
                        type="button"
                        onClick={() => deleteJob(job)}
                        className="rounded-lg border border-danger px-3 py-1 font-semibold text-danger"
                      >
                        Delete
                      </button>
                      <button
                        type="button"
                        autoFocus
                        onClick={() => setConfirmingDelete(null)}
                        className="rounded-lg border border-line px-3 py-1"
                      >
                        Keep
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2 text-sm">
                      <button
                        type="button"
                        aria-label={`Edit ${job.title} at ${job.company}`}
                        onClick={() => startEditing(job)}
                        className="rounded-lg border border-line px-3 py-1"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${job.title} at ${job.company}`}
                        onClick={() => setConfirmingDelete(job.id)}
                        className="rounded-lg border border-line px-3 py-1 text-danger"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
