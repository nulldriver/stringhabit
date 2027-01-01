import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getNoteAt } from '../engine/theory';
import type { QuizQuestion } from '../hooks/useQuiz';
import { FretboardStage, type FretboardStageProps } from './FretboardStage';

function renderStage(overrides: Partial<FretboardStageProps> = {}) {
  const props: FretboardStageProps = {
    mode: 'learn',
    selectedStrings: [6],
    noteFilter: 'all',
    accidentalStyle: 'sharp',
    fretboardWood: 'rosewood',
    showFretNumbers: false,
    peekNotes: false,
    learnRunning: false,
    learnPhase: 'idle',
    learnActiveNote: null,
    quizQuestion: null,
    pluckedStringNumber: null,
    pluckSeq: 0,
    onToggleString: vi.fn(),
    onSelectAllStrings: vi.fn(),
    onTogglePeek: vi.fn(),
    onToggleShowFretNumbers: vi.fn(),
    onFretClick: vi.fn(),
    ...overrides,
  };
  return render(<FretboardStage {...props} />);
}

describe('FretboardStage CSS classes', () => {
  it('assigns separate string-wire and wound classes to strings 4–6', () => {
    const { container } = renderStage();
    const wires = container.querySelectorAll('.string-wire');
    expect(wires).toHaveLength(6);

    // STRINGS order is high e (1) through low E (6)
    for (const idx of [0, 1, 2]) {
      expect(wires[idx].classList.contains('string-wire')).toBe(true);
      expect(wires[idx].classList.contains('wound')).toBe(false);
    }

    for (const idx of [3, 4, 5]) {
      expect(wires[idx].classList.contains('string-wire')).toBe(true);
      expect(wires[idx].classList.contains('wound')).toBe(true);
      expect(wires[idx].className).not.toContain('string-wirewound');
    }
  });

  it('assigns separate fret-cell, open-fret-target, and clickable classes', () => {
    const idle = renderStage({ learnRunning: false });
    const openCell = idle.getByLabelText('6th string, open');
    const fret5Cell = idle.getByLabelText('6th string, fret 5');

    expect(openCell.classList.contains('fret-cell')).toBe(true);
    expect(openCell.classList.contains('open-fret-target')).toBe(true);
    expect(openCell.classList.contains('clickable')).toBe(true);

    expect(fret5Cell.classList.contains('fret-cell')).toBe(true);
    expect(fret5Cell.classList.contains('open-fret-target')).toBe(false);
    expect(fret5Cell.classList.contains('clickable')).toBe(true);

    idle.unmount();

    const running = renderStage({ learnRunning: true });
    const openRunning = running.getByLabelText('6th string, open');
    const fret5Running = running.getByLabelText('6th string, fret 5');

    expect(openRunning.classList.contains('fret-cell')).toBe(true);
    expect(openRunning.classList.contains('open-fret-target')).toBe(true);
    expect(openRunning.classList.contains('clickable')).toBe(false);

    expect(fret5Running.classList.contains('fret-cell')).toBe(true);
    expect(fret5Running.classList.contains('open-fret-target')).toBe(false);
    expect(fret5Running.classList.contains('clickable')).toBe(false);
  });

  it('assigns separate note-puck, visible, and variant classes on active pucks', () => {
    const activeNote = getNoteAt(6, 5);
    expect(activeNote).not.toBeNull();

    const revealed = renderStage({
      learnActiveNote: activeNote,
      learnPhase: 'revealed',
    });
    const activePuck = revealed.getByLabelText('6th string, fret 5').querySelector('.note-puck');
    const inactivePuck = revealed.getByLabelText('6th string, fret 1').querySelector('.note-puck');

    expect(activePuck).not.toBeNull();
    expect(activePuck!.classList.contains('note-puck')).toBe(true);
    expect(activePuck!.classList.contains('visible')).toBe(true);
    expect(activePuck!.classList.contains('flash')).toBe(true);
    expect(activePuck!.textContent).toBe('A');

    expect(inactivePuck).not.toBeNull();
    expect(inactivePuck!.classList.contains('note-puck')).toBe(true);
    expect(inactivePuck!.classList.contains('visible')).toBe(false);

    revealed.unmount();

    const mystery = renderStage({
      learnActiveNote: activeNote,
      learnPhase: 'mystery',
    });
    const mysteryPuck = mystery.getByLabelText('6th string, fret 5').querySelector('.note-puck');
    expect(mysteryPuck).not.toBeNull();
    expect(mysteryPuck!.classList.contains('note-puck')).toBe(true);
    expect(mysteryPuck!.classList.contains('visible')).toBe(true);
    expect(mysteryPuck!.classList.contains('mystery')).toBe(true);
    expect(mysteryPuck!.textContent).toBe('?');
  });

  it('assigns separate string-row, focused/dimmed, and plucked classes', () => {
    const focusedPlucked = renderStage({
      selectedStrings: [6],
      pluckedStringNumber: 6,
      pluckSeq: 1,
    });
    const rows = focusedPlucked.container.querySelectorAll('.string-row');
    expect(rows).toHaveLength(6);

    expect(rows[5].classList.contains('string-row')).toBe(true);
    expect(rows[5].classList.contains('fret-grid-template')).toBe(true);
    expect(rows[5].classList.contains('focused')).toBe(true);
    expect(rows[5].classList.contains('plucked')).toBe(true);

    expect(rows[0].classList.contains('string-row')).toBe(true);
    expect(rows[0].classList.contains('fret-grid-template')).toBe(true);
    expect(rows[0].classList.contains('dimmed')).toBe(true);
    expect(rows[0].classList.contains('plucked')).toBe(false);

    const dimmedPlucked = renderStage({
      selectedStrings: [6],
      pluckedStringNumber: 1,
      pluckSeq: 1,
    });
    const dimmedRows = dimmedPlucked.container.querySelectorAll('.string-row');
    expect(dimmedRows[0].classList.contains('string-row')).toBe(true);
    expect(dimmedRows[0].classList.contains('fret-grid-template')).toBe(true);
    expect(dimmedRows[0].classList.contains('dimmed')).toBe(true);
    expect(dimmedRows[0].classList.contains('plucked')).toBe(true);
  });
});

describe('FretboardStage wood and inlay styling', () => {
  it('applies data-wood matching fretboardWood and omits the inline wood selector', () => {
    for (const wood of ['rosewood', 'maple', 'ebony'] as const) {
      const { container, queryByRole, unmount } = renderStage({ fretboardWood: wood });
      expect(container.querySelector('.fretboard-wood')?.getAttribute('data-wood')).toBe(wood);
      expect(queryByRole('group', { name: 'Fretboard Wood' })).toBeNull();
      unmount();
    }
  });

  it('renders all 9 inlay styles with proper fret placement', () => {
    const cases = [
      { inlay: 'dots' as const, selector: '.inlay-dot', count: 6, fret1HasInlay: false },
      {
        inlay: 'acrylic-trapezoids' as const,
        selector: '.inlay-acrylic-trapezoid',
        count: 5,
        fret1HasInlay: false,
      },
      {
        inlay: 'mop-blocks' as const,
        selector: '.inlay-mop-block',
        count: 6,
        fret1HasInlay: true,
      },
      {
        inlay: 'super-split-blocks' as const,
        selector: '.inlay-super-split-block',
        count: 6,
        fret1HasInlay: true,
      },
      {
        inlay: 'split-parallelograms' as const,
        selector: '.inlay-split-parallelogram',
        count: 5,
        fret1HasInlay: false,
      },
      {
        inlay: 'thumbnails' as const,
        selector: '.inlay-thumbnail',
        count: 5,
        fret1HasInlay: false,
      },
      {
        inlay: 'sharkfins' as const,
        selector: '.inlay-sharkfin',
        count: 5,
        fret1HasInlay: false,
      },
      {
        inlay: 'crowns' as const,
        selector: '.inlay-crown',
        count: 5,
        fret1HasInlay: false,
      },
      {
        inlay: 'offset-dots' as const,
        selector: '.inlay-dot',
        count: 6,
        fret1HasInlay: false,
      },
    ];

    for (const { inlay, selector, count, fret1HasInlay } of cases) {
      const { container, unmount } = renderStage({ fretboardInlay: inlay });
      expect(container.querySelector('.fretboard-wood')?.getAttribute('data-inlay')).toBe(inlay);
      expect(container.querySelectorAll(selector)).toHaveLength(count);
      const fretSpaces = container.querySelectorAll('.fret-space-bg');
      expect(Boolean(fretSpaces[0].querySelector(selector))).toBe(fret1HasInlay);
      if (inlay === 'super-split-blocks') {
        expect(container.querySelectorAll('.inlay-super-split-3')).toHaveLength(3); // 1, 5, 9
        expect(container.querySelectorAll('.inlay-super-split-2')).toHaveLength(3); // 3, 7, 12
      }
      unmount();
    }
  });
});

describe('FretboardStage chrome, bottom bar, and fret numbers visibility', () => {
  it('omits the Focusing badge and stage helper text', () => {
    renderStage({ mode: 'learn', selectedStrings: [6] });
    expect(screen.queryByText(/Focusing:/)).toBeNull();
    expect(screen.queryByText(/Click string numbers/)).toBeNull();
    expect(screen.queryByText(/Identify the prompted note/)).toBeNull();
  });

  it('collapses the fret numbers header row completely when hidden and renders All 6, Peek Notes, Show Fret Numbers, and legend in order in Learn mode', () => {
    const onTogglePeek = vi.fn();
    const onToggleShowFretNumbers = vi.fn();
    const hidden = renderStage({
      mode: 'learn',
      showFretNumbers: false,
      onTogglePeek,
      onToggleShowFretNumbers,
    });

    expect(screen.queryByText('0')).toBeNull();
    expect(screen.queryByText('7')).toBeNull();
    expect(screen.queryByText('12')).toBeNull();

    const all6Btn = hidden.getByRole('button', { name: 'All 6' });
    const peekBtn = hidden.getByRole('button', { name: 'Peek Notes' });
    const showBtn = hidden.getByRole('button', { name: 'Show Fret Numbers' });
    const legendItem = hidden.getByText('Active note');

    expect(
      all6Btn.compareDocumentPosition(peekBtn) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      peekBtn.compareDocumentPosition(showBtn) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      showBtn.compareDocumentPosition(legendItem) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    fireEvent.click(peekBtn);
    expect(onTogglePeek).toHaveBeenCalledTimes(1);
    fireEvent.click(showBtn);
    expect(onToggleShowFretNumbers).toHaveBeenCalledTimes(1);

    for (const n of ['1', '2', '3', '4', '5', '6']) {
      expect(hidden.getByRole('button', { name: n })).toBeTruthy();
    }
    hidden.unmount();

    const shown = renderStage({ mode: 'learn', showFretNumbers: true });
    expect(screen.getByText('0')).toBeTruthy();
    expect(screen.getByText('12')).toBeTruthy();
    expect(shown.getByRole('button', { name: 'All 6' })).toBeTruthy();
  });

  it('hides Peek Notes in Practice mode while keeping All 6, Show Fret Numbers, and the Practice legend', () => {
    renderStage({ mode: 'practice', showFretNumbers: false });

    expect(screen.queryByRole('button', { name: /Peek Notes/i })).toBeNull();

    const all6Btn = screen.getByRole('button', { name: 'All 6' });
    const showBtn = screen.getByRole('button', { name: 'Show Fret Numbers' });
    const targetLegend = screen.getByText('Target (?)');
    const correctLegend = screen.getByText('Correct');
    const wrongLegend = screen.getByText('Wrong');

    expect(
      all6Btn.compareDocumentPosition(showBtn) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      showBtn.compareDocumentPosition(targetLegend) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(correctLegend).toBeTruthy();
    expect(wrongLegend).toBeTruthy();
  });
});

describe('FretboardStage focus preservation and roving tabindex', () => {
  it('keeps the fret cell mounted and focused while re-keying only the string wire on pluck', () => {
    const props: FretboardStageProps = {
      mode: 'learn',
      selectedStrings: [6],
      noteFilter: 'all',
      accidentalStyle: 'sharp',
      fretboardWood: 'rosewood',
      showFretNumbers: false,
      peekNotes: false,
      learnRunning: false,
      learnPhase: 'idle',
      learnActiveNote: null,
      quizQuestion: null,
      pluckedStringNumber: null,
      pluckSeq: 0,
      onToggleString: vi.fn(),
      onSelectAllStrings: vi.fn(),
      onTogglePeek: vi.fn(),
      onToggleShowFretNumbers: vi.fn(),
      onFretClick: vi.fn(),
    };

    const { container, rerender, getByLabelText } = render(<FretboardStage {...props} />);
    const cellBefore = getByLabelText('6th string, fret 5');
    cellBefore.focus();
    expect(document.activeElement).toBe(cellBefore);
    const wireBefore = container.querySelectorAll('.string-wire')[5];

    rerender(<FretboardStage {...props} pluckedStringNumber={6} pluckSeq={1} />);

    const cellAfter = getByLabelText('6th string, fret 5');
    const wireAfter = container.querySelectorAll('.string-wire')[5];
    expect(cellAfter).toBe(cellBefore);
    expect(document.activeElement).toBe(cellBefore);
    expect(wireAfter).not.toBe(wireBefore);
  });

  it('uses roving tabindex with arrow, Home, End navigation and Enter/Space activation in Learn mode', () => {
    const onFretClick = vi.fn();
    const { container } = renderStage({ mode: 'learn', onFretClick });

    const cells = Array.from(container.querySelectorAll('.fret-cell[role="button"]'));
    const tabZeroCells = cells.filter((c) => c.getAttribute('tabindex') === '0');
    const tabNegCells = cells.filter((c) => c.getAttribute('tabindex') === '-1');
    expect(tabZeroCells).toHaveLength(1);
    expect(tabNegCells).toHaveLength(cells.length - 1);

    const startCell = screen.getByLabelText('1st string, open');
    expect(tabZeroCells[0]).toBe(startCell);
    startCell.focus();

    expect(fireEvent.keyDown(startCell, { key: 'ArrowRight' })).toBe(false);
    const s1f1 = screen.getByLabelText('1st string, fret 1');
    expect(document.activeElement).toBe(s1f1);
    expect(s1f1.getAttribute('tabindex')).toBe('0');
    expect(startCell.getAttribute('tabindex')).toBe('-1');

    expect(fireEvent.keyDown(s1f1, { key: 'ArrowDown' })).toBe(false);
    const s2f1 = screen.getByLabelText('2nd string, fret 1');
    expect(document.activeElement).toBe(s2f1);

    expect(fireEvent.keyDown(s2f1, { key: 'ArrowLeft' })).toBe(false);
    const s2f0 = screen.getByLabelText('2nd string, open');
    expect(document.activeElement).toBe(s2f0);

    expect(fireEvent.keyDown(s2f0, { key: 'ArrowUp' })).toBe(false);
    expect(document.activeElement).toBe(startCell);

    expect(fireEvent.keyDown(startCell, { key: 'End' })).toBe(false);
    const s1f12 = screen.getByLabelText('1st string, fret 12');
    expect(document.activeElement).toBe(s1f12);

    expect(fireEvent.keyDown(s1f12, { key: 'Home' })).toBe(false);
    expect(document.activeElement).toBe(startCell);

    fireEvent.keyDown(startCell, { key: 'Enter' });
    expect(onFretClick).toHaveBeenCalledTimes(1);
    expect(onFretClick.mock.calls[0][0]).toMatchObject({ stringNumber: 1, fret: 0 });

    fireEvent.keyDown(startCell, { key: ' ' });
    expect(onFretClick).toHaveBeenCalledTimes(2);
  });

  it('places tabIndex=0 on the active quiz string in Test note-to-fret mode and restricts arrow movement to that string', () => {
    const targetNote = getNoteAt(4, 7)!;
    const quizQuestion: QuizQuestion = {
      note: targetNote,
      direction: 'note-to-fret',
      validFrets: [7],
      answered: false,
      wasCorrect: false,
      userGuess: null,
      feedbackMessage: null,
    };
    const onFretClick = vi.fn();
    const { container } = renderStage({ mode: 'practice', quizQuestion, onFretClick });

    const cells = Array.from(container.querySelectorAll('.fret-cell[role="button"]'));
    expect(cells).toHaveLength(13); // 0..12 on 4th string only
    const tabZeroCells = cells.filter((c) => c.getAttribute('tabindex') === '0');
    expect(tabZeroCells).toHaveLength(1);
    expect(tabZeroCells[0]).toBe(screen.getByLabelText('4th string, open'));

    const s4f0 = tabZeroCells[0] as HTMLElement;
    s4f0.focus();
    fireEvent.keyDown(s4f0, { key: 'ArrowUp' });
    expect(document.activeElement).toBe(s4f0);
    fireEvent.keyDown(s4f0, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(s4f0);

    fireEvent.keyDown(s4f0, { key: 'End' });
    const s4f12 = screen.getByLabelText('4th string, fret 12');
    expect(document.activeElement).toBe(s4f12);

    fireEvent.keyDown(s4f12, { key: 'Home' });
    expect(document.activeElement).toBe(s4f0);

    fireEvent.keyDown(s4f0, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(screen.getByLabelText('4th string, fret 1'));
  });
});
