import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getNoteAt } from '../engine/theory';
import type { LearnDrillState } from '../hooks/useLearnDrill';
import type { QuizQuestion } from '../hooks/useQuiz';
import { NotesView, type NotesViewProps } from './NotesView';

const baseDrill: LearnDrillState = {
  isRunning: false,
  phase: 'idle',
  activeNote: null,
  round: 1,
  indexInRound: 2,
  totalInRound: 13,
  timerBarKey: 0,
  timerBarMs: 0,
  timerBarColor: 'amber',
  pluckedStringNumber: null,
  pluckSeq: 0,
};

const sampleQuestion: QuizQuestion = {
  note: getNoteAt(6, 5)!,
  direction: 'fret-to-note',
  validFrets: [5],
  answered: false,
  wasCorrect: false,
  userGuess: null,
  feedbackMessage: null,
};

function makeProps(overrides: Partial<NotesViewProps> = {}): NotesViewProps {
  return {
    subMode: 'learn',
    selectedStrings: [6],
    noteFilter: 'all',
    accidentalStyle: 'sharp',
    fretboardWood: 'rosewood',
    fretboardInlay: 'dots',
    showFretNumbers: false,
    peekNotes: false,
    learnDrill: baseDrill,
    flashDurationMs: 1000,
    recallMs: 2500,
    quizType: 'mixed',
    quizQuestion: sampleQuestion,
    quizStats: { score: 3, total: 4, streak: 2, bestStreak: 3 },
    quizPluckedStringNumber: null,
    quizPluckSeq: 0,
    onChangeSubMode: vi.fn(),
    onToggleString: vi.fn(),
    onSelectAllStrings: vi.fn(),
    onTogglePeek: vi.fn(),
    onToggleShowFretNumbers: vi.fn(),
    onFretClick: vi.fn(),
    onChangeNoteFilter: vi.fn(),
    onChangeAccidental: vi.fn(),
    onToggleLearnRun: vi.fn(),
    onStepLearnNext: vi.fn(),
    onChangeFlashPace: vi.fn(),
    onChangeRecallDelay: vi.fn(),
    onChangeQuizType: vi.fn(),
    onResetStats: vi.fn(),
    onSubmitNote: vi.fn(),
    onSubmitFret: vi.fn(),
    onReplayTone: vi.fn(),
    onNextQuestion: vi.fn(),
    ...overrides,
  };
}

describe('NotesView', () => {
  it('renders Fretboard → Notes Controls → Notes Learn Deck in learn sub-mode and switches to practice', () => {
    const props = makeProps({ subMode: 'learn' });
    render(<NotesView {...props} />);

    const board = screen.getByLabelText('6-String Guitar Fretboard');
    const toolbar = screen.getByLabelText('Notes Controls');
    const deck = screen.getByLabelText('Notes Learn Deck');

    expect(board.compareDocumentPosition(toolbar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(toolbar.compareDocumentPosition(deck) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    expect(screen.getByRole('button', { name: 'Peek Notes' })).toBeTruthy();
    expect(screen.getByText('Round 1 · 2 / 13')).toBeTruthy();
    expect(screen.queryByRole('group', { name: 'Quiz Prompt Type' })).toBeNull();

    const subModeGroup = screen.getByRole('group', { name: 'Notes Sub-Mode' });
    expect(
      within(subModeGroup).getByRole('button', { name: 'Learn' }).getAttribute('aria-pressed'),
    ).toBe('true');

    fireEvent.click(within(subModeGroup).getByRole('button', { name: 'Practice' }));
    expect(props.onChangeSubMode).toHaveBeenCalledWith('practice');
  });

  it('renders Fretboard → Notes Controls → Notes Practice Deck in practice sub-mode with Peek Notes hidden', () => {
    const props = makeProps({ subMode: 'practice' });
    render(<NotesView {...props} />);

    const board = screen.getByLabelText('6-String Guitar Fretboard');
    const toolbar = screen.getByLabelText('Notes Controls');
    const deck = screen.getByLabelText('Notes Practice Deck');

    expect(board.compareDocumentPosition(toolbar) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(toolbar.compareDocumentPosition(deck) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    expect(screen.queryByRole('button', { name: /Peek Notes/i })).toBeNull();
    expect(screen.getByRole('group', { name: 'Quiz Prompt Type' })).toBeTruthy();
    expect(screen.getByText('3 / 4')).toBeTruthy();
    expect(screen.getByText('75%')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Reset' })).toBeTruthy();
  });
});
