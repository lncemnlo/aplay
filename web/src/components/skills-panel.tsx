'use client';

import { useEffect, useState, type FormEvent } from 'react';

import { api, ApiError } from '@/lib/api';

/** Your skills as one comma-separated list. The fit check compares jobs with it. */
export function SkillsPanel({ onSaved }: { onSaved: () => void }) {
  const [text, setText] = useState('');
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    api
      .getSkills()
      .then(({ names }) => {
        setText(names.join(', '));
        setState('ready');
      })
      .catch(() => setState('failed'));
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const { names } = await api.saveSkills(text.split(/[,\n]/));
      setText(names.join(', '));
      setNotice(names.length === 1 ? 'Saved 1 skill.' : `Saved ${names.length} skills.`);
      onSaved();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't save your skills.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="grid gap-3" aria-labelledby="skills-title">
      <h2 id="skills-title" className="text-lg font-semibold">
        Your skills
      </h2>
      {state === 'failed' ? (
        // No editing here: saving over a list that didn't load would wipe it.
        <p role="alert" className="text-sm text-danger">
          Your skills didn&apos;t load. Reload the page to try again.
        </p>
      ) : (
        <>
          <label htmlFor="skills" className="text-sm text-muted">
            What you know, separated by commas
          </label>
          <textarea
            id="skills"
            rows={3}
            value={text}
            disabled={state === 'loading'}
            onChange={(e) => {
              setText(e.target.value);
              setNotice('');
            }}
            placeholder="TypeScript, React, FastAPI, PostgreSQL"
            aria-describedby={error ? 'skills-error' : undefined}
            aria-invalid={Boolean(error)}
            className="w-full rounded-lg border border-line bg-canvas px-3 py-2"
          />
          {error ? (
            <p id="skills-error" role="alert" className="text-sm text-danger">
              {error}
            </p>
          ) : null}
          <p aria-live="polite" className="text-sm text-ok empty:hidden">
            {notice}
          </p>
          <button
            type="submit"
            disabled={saving || state === 'loading'}
            className="rounded-lg border border-line px-4 py-2 font-semibold disabled:opacity-60"
          >
            {saving ? 'Saving…' : 'Save skills'}
          </button>
        </>
      )}
    </form>
  );
}
