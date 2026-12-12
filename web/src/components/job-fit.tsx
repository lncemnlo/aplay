'use client';

import { useState } from 'react';

import { api, ApiError, type Fit, type Job } from '@/lib/api';

/** "Check fit" for one job: what you match and what's missing. */
export function JobFit({ job }: { job: Job }) {
  const [fit, setFit] = useState<Fit | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');

  async function check() {
    setChecking(true);
    setError('');
    try {
      setFit(await api.jobFit(job.id));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't check the fit.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="grid gap-1 text-sm" aria-live="polite">
      {fit ? (
        <>
          <p className="font-semibold">
            You match {fit.matches.length} of {fit.total}
          </p>
          {fit.matches.length ? (
            <p className="text-ok">You have: {fit.matches.join(', ')}</p>
          ) : null}
          {fit.gaps.length ? <p className="text-muted">To learn: {fit.gaps.join(', ')}</p> : null}
        </>
      ) : (
        <button
          type="button"
          aria-label={`Check fit for ${job.title} at ${job.company}`}
          onClick={check}
          disabled={checking}
          className="justify-self-start rounded-lg border border-line px-3 py-1 disabled:opacity-60"
        >
          {checking ? 'Checking…' : 'Check fit'}
        </button>
      )}
      {error ? <p className="text-danger">{error}</p> : null}
    </div>
  );
}
