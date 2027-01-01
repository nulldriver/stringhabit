import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getNoteAt } from '../engine/theory';
import type { QuizQuestion } from '../hooks/useQuiz';
import { TestDeck } from './TestDeck';

describe('TestDeck', () => {
  const note = getNoteAt(6, 5)!; // A on Low E

  const unansweredFretToNote: QuizQuestion = {
    note,
    direction: 'fret-to-note',
    validFrets: [5],
    answered: false,
    wasCorrect: false,
    userGuess: null,
    feedbackMessage: null,
  };

  it('renders prompt and answer pad without stats header or feedback banner when unanswered', () => {
    const onSubmitNote = vi.fn();
    const onReplayTone = vi.fn();
    const onNextQuestion = vi.fn();

    render(
      <TestDeck
        question={unansweredFretToNote}
        noteFilter="all"
        accidentalStyle="sharp"
        onSubmitNote={onSubmitNote}
        onSubmitFret={vi.fn()}
        onReplayTone={onReplayTone}
        onNextQuestion={onNextQuestion}
      />,
    );

    expect(screen.getByLabelText('Notes Practice Deck')).toBeTruthy();
    expect(screen.queryByText('Score')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    const heading = screen.getByRole('heading', { name: /What note is on the 6th String/ });
    expect(heading).toBeTruthy();

    const promptContainer = heading.parentElement!.parentElement!;
    expect(promptContainer.classList.contains('basis-full')).toBe(true);
    expect(promptContainer.classList.contains('sm:flex-1')).toBe(true);
    expect(promptContainer.classList.contains('flex-1')).toBe(false);

    const actionsContainer = screen.getByRole('button', { name: /Hear Pitch/ }).parentElement!;
    expect(actionsContainer.classList.contains('flex-wrap')).toBe(true);
    expect(actionsContainer.classList.contains('max-w-full')).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'A' }));
    expect(onSubmitNote).toHaveBeenCalledWith(9);

    fireEvent.click(screen.getByRole('button', { name: /Hear Pitch/ }));
    expect(onReplayTone).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Skip/ }));
    expect(onNextQuestion).toHaveBeenCalledTimes(1);
  });

  it('replaces Band 1 inline with emerald feedback and Next button when answered correctly', () => {
    const onNextQuestion = vi.fn();
    render(
      <TestDeck
        question={{
          ...unansweredFretToNote,
          answered: true,
          wasCorrect: true,
          userGuess: 9,
          feedbackMessage: 'Correct! 6th · Low E · Fret 5 is A.',
        }}
        noteFilter="all"
        accidentalStyle="sharp"
        onSubmitNote={vi.fn()}
        onSubmitFret={vi.fn()}
        onReplayTone={vi.fn()}
        onNextQuestion={onNextQuestion}
      />,
    );

    expect(screen.getByRole('status').textContent).toBe('Correct! 6th · Low E · Fret 5 is A.');
    expect(screen.queryByRole('heading', { name: /What note is on the 6th String/ })).toBeNull();

    const nextBtn = screen.getByRole('button', { name: /Next/ });
    fireEvent.click(nextBtn);
    expect(onNextQuestion).toHaveBeenCalledTimes(1);
  });

  it('renders coral feedback when answered incorrectly and supports fret answer pad', () => {
    const onSubmitFret = vi.fn();
    const { rerender } = render(
      <TestDeck
        question={{
          ...unansweredFretToNote,
          answered: true,
          wasCorrect: false,
          userGuess: 7,
          feedbackMessage: 'Not quite — you chose G.',
        }}
        noteFilter="all"
        accidentalStyle="sharp"
        onSubmitNote={vi.fn()}
        onSubmitFret={onSubmitFret}
        onReplayTone={vi.fn()}
        onNextQuestion={vi.fn()}
      />,
    );

    expect(screen.getByText('Not Quite')).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe('Not quite — you chose G.');

    rerender(
      <TestDeck
        question={{
          ...unansweredFretToNote,
          direction: 'note-to-fret',
        }}
        noteFilter="all"
        accidentalStyle="sharp"
        onSubmitNote={vi.fn()}
        onSubmitFret={onSubmitFret}
        onReplayTone={vi.fn()}
        onNextQuestion={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: '5' }));
    expect(onSubmitFret).toHaveBeenCalledWith(5);
  });

  it('aligns accidentals directly under their corresponding natural notes in sharp and flat modes', () => {
    const { rerender } = render(
      <TestDeck
        question={unansweredFretToNote}
        noteFilter="all"
        accidentalStyle="sharp"
        onSubmitNote={vi.fn()}
        onSubmitFret={vi.fn()}
        onReplayTone={vi.fn()}
        onNextQuestion={vi.fn()}
      />,
    );

    const grid = screen.getByRole('button', { name: 'C' }).parentElement!;
    expect(grid.classList.contains('grid-cols-7')).toBe(true);

    const readCells = () =>
      Array.from(grid.children).map((el) =>
        el.tagName === 'BUTTON'
          ? el.textContent
          : el.getAttribute('aria-hidden') === 'true'
            ? null
            : `unexpected:${el.tagName}`,
      );

    expect(readCells()).toEqual([
      'C',
      'D',
      'E',
      'F',
      'G',
      'A',
      'B',
      'C♯',
      'D♯',
      null,
      'F♯',
      'G♯',
      'A♯',
      null,
    ]);

    rerender(
      <TestDeck
        question={unansweredFretToNote}
        noteFilter="all"
        accidentalStyle="flat"
        onSubmitNote={vi.fn()}
        onSubmitFret={vi.fn()}
        onReplayTone={vi.fn()}
        onNextQuestion={vi.fn()}
      />,
    );

    expect(readCells()).toEqual([
      'C',
      'D',
      'E',
      'F',
      'G',
      'A',
      'B',
      null,
      'D♭',
      'E♭',
      null,
      'G♭',
      'A♭',
      'B♭',
    ]);
  });
});
