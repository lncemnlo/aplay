'use client';

import { useState, type FormEvent } from 'react';

import { ApiError, SETUP_LABELS, SETUPS, type Job, type JobInput, type Setup } from '@/lib/api';
import { parsePesos, parseStack } from '@/lib/format';

type Props = {
  onSubmit: (input: JobInput) => Promise<Job>;
  onSaved: (job: Job) => void;
};

const EMPTY = {
  title: '',
  company: '',
  location: '',
  setup: 'unknown' as Setup,
  payMin: '',
  payMax: '',
  stack: '',
  sourceUrl: '',
  notes: '',
};

const inputClass =
  'w-full rounded-lg border border-line bg-canvas px-3 py-2 text-ink placeholder:text-muted focus:outline-2 focus:outline-accent aria-[invalid=true]:border-danger';

export function JobForm({ onSubmit, onSaved }: Props) {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (key: keyof typeof EMPTY) => (value: string) => {
    setValues((v) => ({ ...v, [key]: value }));
    setErrors((e) => {
      const apiKey =
        { payMin: 'pay_min', payMax: 'pay_max', sourceUrl: 'source_url' }[key as string] ?? key;
      if (!e[apiKey]) return e;
      const rest = { ...e };
      delete rest[apiKey];
      return rest;
    });
  };

  async function submit(event: FormEvent) {
    event.preventDefault();
    setFormError('');
    const payMin = parsePesos(values.payMin);
    const payMax = parsePesos(values.payMax);
    const local: Record<string, string> = {};
    if (!values.title.trim()) local.title = 'Enter the job title.';
    if (!values.company.trim()) local.company = 'Enter the company name.';
    if (Number.isNaN(payMin)) local.pay_min = 'Enter pesos per month, like 30000 or 30k.';
    if (Number.isNaN(payMax)) local.pay_max = 'Enter pesos per month, like 45000 or 45k.';
    if (Object.keys(local).length) {
      setErrors(local);
      return;
    }

    setSaving(true);
    try {
      const job = await onSubmit({
        title: values.title,
        company: values.company,
        location: values.location || null,
        setup: values.setup,
        pay_min: payMin,
        pay_max: payMax,
        stack: parseStack(values.stack),
        source_url: values.sourceUrl.trim() || null,
        notes: values.notes || null,
      });
      setValues(EMPTY);
      setErrors({});
      onSaved(job);
    } catch (e) {
      if (e instanceof ApiError) {
        if (e.status === 409) setErrors({ source_url: e.message });
        else if (Object.keys(e.fieldErrors).length) setErrors(e.fieldErrors);
        else setFormError(e.message);
        if (e.fieldErrors.form) setFormError(e.fieldErrors.form);
      } else {
        setFormError('Something went wrong. Try again.');
      }
    } finally {
      setSaving(false);
    }
  }

  const field = (
    id: string,
    label: string,
    key: keyof typeof EMPTY,
    errorKey: string,
    props: Record<string, string> = {},
  ) => (
    <div className="grid gap-1">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        className={inputClass}
        value={values[key]}
        onChange={(e) => set(key)(e.target.value)}
        aria-invalid={Boolean(errors[errorKey])}
        aria-describedby={errors[errorKey] ? `${id}-error` : undefined}
        {...props}
      />
      {errors[errorKey] ? (
        <p id={`${id}-error`} className="text-sm text-danger">
          {errors[errorKey]}
        </p>
      ) : null}
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="grid gap-4" aria-labelledby="add-job-title">
      <h2 id="add-job-title" className="text-lg font-semibold">
        Add a job
      </h2>
      {field('title', 'Job title', 'title', 'title', {
        placeholder: 'Junior Full-Stack Developer',
      })}
      {field('company', 'Company', 'company', 'company', { placeholder: 'Proseso Consulting' })}
      <div className="grid grid-cols-2 gap-3">
        {field('location', 'Location', 'location', 'location', { placeholder: 'Makati' })}
        <div className="grid gap-1">
          <label htmlFor="setup" className="text-sm font-semibold">
            Setup
          </label>
          <select
            id="setup"
            className={inputClass}
            value={values.setup}
            onChange={(e) => set('setup')(e.target.value)}
          >
            {SETUPS.map((s) => (
              <option key={s} value={s}>
                {SETUP_LABELS[s]}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {field('pay-min', 'Pay from (₱/month)', 'payMin', 'pay_min', {
          placeholder: '30k',
          inputMode: 'numeric',
        })}
        {field('pay-max', 'Pay to (₱/month)', 'payMax', 'pay_max', {
          placeholder: '45k',
          inputMode: 'numeric',
        })}
      </div>
      {field('stack', 'Stack (comma-separated)', 'stack', 'stack', {
        placeholder: 'TypeScript, React, FastAPI',
      })}
      {field('source-url', 'Posting link', 'sourceUrl', 'source_url', {
        placeholder: 'https://…',
        type: 'url',
      })}
      <div className="grid gap-1">
        <label htmlFor="notes" className="text-sm font-semibold">
          Notes <span className="font-normal text-muted">(optional)</span>
        </label>
        <textarea
          id="notes"
          rows={2}
          className={inputClass}
          value={values.notes}
          onChange={(e) => set('notes')(e.target.value)}
        />
      </div>
      {formError ? (
        <p role="alert" className="text-sm text-danger">
          {formError}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={saving}
        className="rounded-lg bg-accent px-4 py-2.5 font-semibold text-on-accent disabled:opacity-60"
      >
        {saving ? 'Saving…' : 'Add job'}
      </button>
    </form>
  );
}
