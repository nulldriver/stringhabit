import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FilterToolbar } from './FilterToolbar';

describe('FilterToolbar', () => {
  it('renders Notes Sub-Mode, Note Set, Accidental Style, and round badge in Learn sub-mode', () => {
    const onChangeSubMode = vi.fn();
    const onChangeNoteFilter = vi.fn();
    const onChangeAccidental = vi.fn();

    render(
      <FilterToolbar
        subMode="learn"
        noteFilter="all"
        accidentalStyle="sharp"
        learnRound={2}
        learnIndexInRound={5}
        learnTotalInRound={13}
        onChangeSubMode={onChangeSubMode}
        onChangeNoteFilter={onChangeNoteFilter}
        onChangeAccidental={onChangeAccidental}
      />,
    );

    expect(screen.getByLabelText('Notes Controls')).toBeTruthy();
    const subModeGroup = screen.getByRole('group', { name: 'Notes Sub-Mode' });
    expect(
      within(subModeGroup).getByRole('button', { name: 'Learn' }).getAttribute('aria-pressed'),
    ).toBe('true');
    fireEvent.click(within(subModeGroup).getByRole('button', { name: 'Practice' }));
    expect(onChangeSubMode).toHaveBeenCalledWith('practice');

    expect(screen.queryByRole('group', { name: 'Quiz Prompt Type' })).toBeNull();
    expect(screen.getByText('Round 2 · 5 / 13')).toBeTruthy();

    fireEvent.click(
      within(screen.getByRole('group', { name: 'Note Set' })).getByRole('button', {
        name: 'Naturals',
      }),
    );
    expect(onChangeNoteFilter).toHaveBeenCalledWith('naturals');

    fireEvent.click(
      within(screen.getByRole('group', { name: 'Accidental Style' })).getByRole('button', {
        name: '♭',
      }),
    );
    expect(onChangeAccidental).toHaveBeenCalledWith('flat');
  });

  it('consolidates Sub-Mode switch, Prompt switch, stats, and Reset in Practice sub-mode', () => {
    const onChangeSubMode = vi.fn();
    const onChangeQuizType = vi.fn();
    const onResetStats = vi.fn();

    render(
      <FilterToolbar
        subMode="practice"
        noteFilter="all"
        accidentalStyle="sharp"
        quizType="mixed"
        quizStats={{ score: 4, total: 5, streak: 3, bestStreak: 4 }}
        onChangeSubMode={onChangeSubMode}
        onChangeNoteFilter={vi.fn()}
        onChangeAccidental={vi.fn()}
        onChangeQuizType={onChangeQuizType}
        onResetStats={onResetStats}
      />,
    );

    const toolbar = screen.getByLabelText('Notes Controls');
    expect(toolbar.classList.contains('flex-wrap')).toBe(true);
    expect(toolbar.classList.contains('lg:flex-nowrap')).toBe(false);

    const subModeGroup = screen.getByRole('group', { name: 'Notes Sub-Mode' });
    expect(
      within(subModeGroup).getByRole('button', { name: 'Practice' }).getAttribute('aria-pressed'),
    ).toBe('true');
    fireEvent.click(within(subModeGroup).getByRole('button', { name: 'Learn' }));
    expect(onChangeSubMode).toHaveBeenCalledWith('learn');

    const statsContainer = screen.getByText('Score').parentElement!.parentElement!;
    expect(statsContainer.classList.contains('shrink-0')).toBe(false);
    expect(statsContainer.classList.contains('min-w-0')).toBe(true);
    expect(statsContainer.classList.contains('max-w-full')).toBe(true);
    expect(statsContainer.classList.contains('flex-wrap')).toBe(true);

    expect(screen.getByText('4 / 5')).toBeTruthy();
    expect(screen.getByText('80%')).toBeTruthy();
    expect(screen.getByText('3')).toBeTruthy();

    const promptGroup = screen.getByRole('group', { name: 'Quiz Prompt Type' });
    expect(
      within(promptGroup).getByRole('button', { name: 'Mixed' }).getAttribute('aria-pressed'),
    ).toBe('true');
    fireEvent.click(within(promptGroup).getByRole('button', { name: 'Fret → Note' }));
    expect(onChangeQuizType).toHaveBeenCalledWith('fret-to-note');

    fireEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(onResetStats).toHaveBeenCalledTimes(1);
  });
});
