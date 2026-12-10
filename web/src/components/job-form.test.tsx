import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { ApiError, type Job, type JobInput } from '@/lib/api';

import { JobForm } from './job-form';

const saved: Job = {
  id: 1,
  title: 'Junior .NET Developer',
  company: 'SD Solutions',
  location: 'Pasig',
  setup: 'onsite',
  pay_min: 30000,
  pay_max: 40000,
  stack: ['C#', 'Angular'],
  source_url: null,
  status: 'todo',
  applied_on: null,
  notes: null,
  created_at: '2026-12-01T00:00:00Z',
  updated_at: '2026-12-01T00:00:00Z',
};

function setup(onSubmit = vi.fn<(input: JobInput) => Promise<Job>>().mockResolvedValue(saved)) {
  const onSaved = vi.fn();
  render(<JobForm onSubmit={onSubmit} onSaved={onSaved} />);
  return { user: userEvent.setup(), onSubmit, onSaved };
}

describe('JobForm', () => {
  it('sends a cleaned job and resets after saving', async () => {
    const { user, onSubmit, onSaved } = setup();

    await user.type(screen.getByLabelText('Job title'), 'Junior .NET Developer');
    await user.type(screen.getByLabelText('Company'), 'SD Solutions');
    await user.type(screen.getByLabelText('Location'), 'Pasig');
    await user.selectOptions(screen.getByLabelText('Setup'), 'onsite');
    await user.type(screen.getByLabelText('Pay from (₱/month)'), '30k');
    await user.type(screen.getByLabelText('Pay to (₱/month)'), '40,000');
    await user.type(screen.getByLabelText('Stack (comma-separated)'), 'C#, Angular, ');
    await user.click(screen.getByRole('button', { name: 'Add job' }));

    expect(onSubmit).toHaveBeenCalledWith({
      title: 'Junior .NET Developer',
      company: 'SD Solutions',
      location: 'Pasig',
      setup: 'onsite',
      pay_min: 30000,
      pay_max: 40000,
      stack: ['C#', 'Angular'],
      source_url: null,
      notes: null,
    });
    expect(onSaved).toHaveBeenCalledWith(saved);
    expect(screen.getByLabelText('Job title')).toHaveValue('');
  });

  it('checks required fields and pay before calling the API', async () => {
    const { user, onSubmit } = setup();

    await user.type(screen.getByLabelText('Pay from (₱/month)'), 'negotiable');
    await user.click(screen.getByRole('button', { name: 'Add job' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Enter the job title.')).toBeInTheDocument();
    expect(screen.getByText('Enter the company name.')).toBeInTheDocument();
    expect(screen.getByLabelText('Pay from (₱/month)')).toHaveAttribute('aria-invalid', 'true');
  });

  it('edits a job: starts with its details, saves without clearing, and can cancel', async () => {
    const onSubmit = vi
      .fn<(input: JobInput) => Promise<Job>>()
      .mockResolvedValue({ ...saved, title: 'Junior C# Developer' });
    const onSaved = vi.fn();
    const onCancel = vi.fn();
    render(<JobForm job={saved} onSubmit={onSubmit} onSaved={onSaved} onCancel={onCancel} />);
    const user = userEvent.setup();

    expect(screen.getByRole('heading', { name: 'Edit job' })).toBeInTheDocument();
    expect(screen.getByLabelText('Job title')).toHaveValue('Junior .NET Developer');
    expect(screen.getByLabelText('Pay from (₱/month)')).toHaveValue('30000');
    expect(screen.getByLabelText('Stack (comma-separated)')).toHaveValue('C#, Angular');

    await user.clear(screen.getByLabelText('Job title'));
    await user.type(screen.getByLabelText('Job title'), 'Junior C# Developer');
    await user.clear(screen.getByLabelText('Pay to (₱/month)'));
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(onSubmit).toHaveBeenCalledWith({
      title: 'Junior C# Developer',
      company: 'SD Solutions',
      location: 'Pasig',
      setup: 'onsite',
      pay_min: 30000,
      pay_max: null,
      stack: ['C#', 'Angular'],
      source_url: null,
      notes: null,
    });
    expect(onSaved).toHaveBeenCalledWith({ ...saved, title: 'Junior C# Developer' });
    expect(screen.getByLabelText('Job title')).toHaveValue('Junior C# Developer');

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalled();
  });

  it('shows the duplicate-link message under the link field', async () => {
    const onSubmit = vi
      .fn<(input: JobInput) => Promise<Job>>()
      .mockRejectedValue(new ApiError("You're already tracking a job with this link.", 409));
    const { user } = setup(onSubmit);

    await user.type(screen.getByLabelText('Job title'), 'Dev');
    await user.type(screen.getByLabelText('Company'), 'Acme');
    await user.type(screen.getByLabelText('Posting link'), 'https://ph.jobstreet.com/job/1');
    await user.click(screen.getByRole('button', { name: 'Add job' }));

    expect(
      await screen.findByText("You're already tracking a job with this link."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Posting link')).toHaveAttribute('aria-invalid', 'true');
  });
});
