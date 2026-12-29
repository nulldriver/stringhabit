import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FilterToolbar } from './FilterToolbar';

describe('FilterToolbar', () => {
  it('renders Note Set, Accidental Style, and round badge in Learn mode', () => {
    const onChangeNoteFilter = vi.fn();
    const onChangeAccidental = vi.fn();

    render(
      <FilterToolbar
        mode="learn"
        noteFilter="all"
        accidentalStyle="sharp"
        learnRound={2}
        learnIndexInRound={5}
        learnTotalInRound={13}
        onChangeNoteFilter={onChangeNoteFilter}
        onChangeAccidental={onChangeAccidental}
      />,
    );

    expect(screen.getByLabelText('Learn Controls')).toBeTruthy();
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

  it('consolidates Prompt switch, stats, and Reset in Test mode', () => {
    const onChangeQuizType = vi.fn();
    const onResetStats = vi.fn();

    render(
      <FilterToolbar
        mode="test"
        noteFilter="all"
        accidentalStyle="sharp"
        quizType="mixed"
        quizStats={{ score: 4, total: 5, streak: 3, bestStreak: 4 }}
        onChangeNoteFilter={vi.fn()}
        onChangeAccidental={vi.fn()}
        onChangeQuizType={onChangeQuizType}
        onResetStats={onResetStats}
      />,
    );

    expect(screen.getByLabelText('Test Controls')).toBeTruthy();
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
