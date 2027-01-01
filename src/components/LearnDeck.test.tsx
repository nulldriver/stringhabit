import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getNoteAt } from '../engine/theory';
import { LearnDeck } from './LearnDeck';

describe('LearnDeck', () => {
  const baseDrill = {
    isRunning: false,
    phase: 'idle' as const,
    activeNote: null,
    round: 1,
    indexInRound: 0,
    totalInRound: 13,
    timerBarKey: 0,
    timerBarMs: 0,
    timerBarColor: 'amber' as const,
    pluckedStringNumber: null,
    pluckSeq: 0,
  };

  it('renders Flash Pace and Recall Delay controls above Transport and readout, and handles clicks', () => {
    const onToggleRun = vi.fn();
    const onStepNext = vi.fn();
    const onChangeFlashPace = vi.fn();
    const onChangeRecallDelay = vi.fn();

    render(
      <LearnDeck
        drill={baseDrill}
        accidentalStyle="sharp"
        flashDurationMs={1000}
        recallMs={2500}
        onToggleRun={onToggleRun}
        onStepNext={onStepNext}
        onChangeFlashPace={onChangeFlashPace}
        onChangeRecallDelay={onChangeRecallDelay}
      />,
    );

    const paceGroup = screen.getByRole('group', { name: 'Flash Pace' });
    const startBtn = screen.getByRole('button', { name: /Start Flash/i });
    expect(
      paceGroup.compareDocumentPosition(startBtn) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    fireEvent.click(within(paceGroup).getByRole('button', { name: '3s' }));
    expect(onChangeFlashPace).toHaveBeenCalledWith(3000);

    fireEvent.click(
      within(screen.getByRole('group', { name: 'Recall Delay' })).getByRole('button', {
        name: '4s',
      }),
    );
    expect(onChangeRecallDelay).toHaveBeenCalledWith(4000);

    fireEvent.click(startBtn);
    expect(onToggleRun).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Next Note/i }));
    expect(onStepNext).toHaveBeenCalledTimes(1);
  });

  it('applies active amber glow border while running and announces position and revealed answer atomically across mystery → revealed', () => {
    const activeNote = getNoteAt(6, 5);
    const { rerender } = render(
      <LearnDeck
        drill={{
          ...baseDrill,
          isRunning: true,
          phase: 'mystery',
          activeNote,
        }}
        accidentalStyle="sharp"
        flashDurationMs={1000}
        recallMs={2500}
        onToggleRun={vi.fn()}
        onStepNext={vi.fn()}
        onChangeFlashPace={vi.fn()}
        onChangeRecallDelay={vi.fn()}
      />,
    );

    const section = screen.getByLabelText('Notes Learn Deck');
    expect(section.className).toContain('border-amber/55');
    expect(screen.getByRole('button', { name: /Pause/i }).getAttribute('aria-pressed')).toBe(
      'true',
    );

    const status = screen.getByRole('status');
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(status.getAttribute('aria-atomic')).toBe('true');
    expect(status.textContent).toContain('6th String (Low E) · Fret 5');
    expect(status.textContent).toContain('Name the note before it reveals…');

    rerender(
      <LearnDeck
        drill={{
          ...baseDrill,
          isRunning: true,
          phase: 'revealed',
          activeNote,
        }}
        accidentalStyle="sharp"
        flashDurationMs={1000}
        recallMs={2500}
        onToggleRun={vi.fn()}
        onStepNext={vi.fn()}
        onChangeFlashPace={vi.fn()}
        onChangeRecallDelay={vi.fn()}
      />,
    );

    expect(status.textContent).toContain('6th String (Low E) · Fret 5');
    expect(status.textContent).toContain('Answer: A');
  });
});
