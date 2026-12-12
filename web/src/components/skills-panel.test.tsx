import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { api, ApiError } from '@/lib/api';

import { SkillsPanel } from './skills-panel';

afterEach(() => vi.restoreAllMocks());

const field = () => screen.getByLabelText('What you know, separated by commas');

describe('SkillsPanel', () => {
  it('loads the saved list, saves changes and shows the cleaned result', async () => {
    vi.spyOn(api, 'getSkills').mockResolvedValue({ names: ['React'] });
    const save = vi.spyOn(api, 'saveSkills').mockResolvedValue({ names: ['FastAPI', 'React'] });
    const onSaved = vi.fn();
    const user = userEvent.setup();
    render(<SkillsPanel onSaved={onSaved} />);
    await vi.waitFor(() => expect(field()).toHaveValue('React'));

    await user.type(field(), ', FastAPI');
    await user.click(screen.getByRole('button', { name: 'Save skills' }));

    expect(save).toHaveBeenCalledWith(['React', ' FastAPI']);
    expect(await screen.findByText('Saved 2 skills.')).toBeInTheDocument();
    expect(field()).toHaveValue('FastAPI, React');
    expect(onSaved).toHaveBeenCalledOnce();
  });

  it("keeps the text and shows the API's message when saving fails", async () => {
    vi.spyOn(api, 'getSkills').mockResolvedValue({ names: [] });
    vi.spyOn(api, 'saveSkills').mockRejectedValue(new ApiError('Keep it to 100', 422));
    const onSaved = vi.fn();
    const user = userEvent.setup();
    render(<SkillsPanel onSaved={onSaved} />);
    await vi.waitFor(() => expect(field()).toBeEnabled());

    await user.type(field(), 'Go');
    await user.click(screen.getByRole('button', { name: 'Save skills' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Keep it to 100');
    expect(field()).toHaveValue('Go');
    expect(onSaved).not.toHaveBeenCalled();
  });

  it("can't overwrite a list that didn't load", async () => {
    vi.spyOn(api, 'getSkills').mockRejectedValue(new ApiError('down', 0));
    render(<SkillsPanel onSaved={vi.fn()} />);

    expect(await screen.findByRole('alert')).toHaveTextContent("Your skills didn't load.");
    expect(screen.queryByRole('button', { name: 'Save skills' })).not.toBeInTheDocument();
  });
});
