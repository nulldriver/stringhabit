import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_MORNING_ROUTINE, compileRoutineSegments } from '../engine/patterns';
import { RoutineFretboard, type RoutineFretboardProps } from './RoutineFretboard';

const segments = compileRoutineSegments(DEFAULT_MORNING_ROUTINE);
const cIonianSegment = segments[segments.length - 1]; // Frets 8-13

function renderBoard(overrides: Partial<RoutineFretboardProps> = {}) {
  const props: RoutineFretboardProps = {
    segment: cIonianSegment,
    phase: 'idle',
    activeNote: null,
    inspectedNote: null,
    accidentalStyle: 'sharp',
    showFretNumbers: false,
    peekNotes: false,
    pluckedStringNumber: null,
    pluckSeq: 0,
    onTogglePeek: vi.fn(),
    onToggleShowFretNumbers: vi.fn(),
    onFretClick: vi.fn(),
    ...overrides,
  };
  return render(<RoutineFretboard {...props} />);
}

describe('RoutineFretboard', () => {
  it('renders frets 0–15 by default and auto-expands to 17 when segment exceeds fret 15', () => {
    const view = renderBoard();
    expect(screen.getByLabelText('1st string, fret 15')).toBeTruthy();
    expect(screen.queryByLabelText('1st string, fret 17')).toBeNull();
    expect(screen.queryByText('15')).toBeNull();
    view.unmount();

    const viewShown = renderBoard({ showFretNumbers: true });
    expect(screen.getByText('15')).toBeTruthy();
    expect(screen.queryByText('17')).toBeNull();
    viewShown.unmount();

    const highSegment = { ...cIonianSegment, maxFret: 17 };
    renderBoard({ segment: highSegment, showFretNumbers: true });
    expect(screen.getByLabelText('1st string, fret 17')).toBeTruthy();
    expect(screen.getByText('17')).toBeTruthy();
  });

  it('shows guide dots when Peek Notes is off and reveals note names when Peek Notes is on', () => {
    const off = renderBoard({ peekNotes: false });
    expect(off.container.querySelectorAll('.routine-guide-dot').length).toBeGreaterThan(0);
    expect(off.container.querySelectorAll('.note-puck.peek')).toHaveLength(0);

    const peekBtn = screen.getByRole('button', { name: 'Peek Notes' });
    expect(peekBtn.getAttribute('aria-pressed')).toBe('false');
    off.unmount();

    const on = renderBoard({ peekNotes: true });
    const peekingBtn = screen.getByRole('button', { name: 'Peeking Notes' });
    expect(peekingBtn.getAttribute('aria-pressed')).toBe('true');
    const cRootPuck = on.getByLabelText('6th string, fret 8').querySelector('.note-puck');
    expect(cRootPuck?.textContent).toBe('C');
    expect(cRootPuck?.classList.contains('peek')).toBe(true);
    expect(cRootPuck?.classList.contains('routine-root')).toBe(true);
    expect(cRootPuck?.className).not.toContain('note-puckvisible');
  });

  it('highlights the active beat note with proper separate classes and triggers pluck animation', () => {
    const activeNote = cIonianSegment.sequence[0]; // C on 6th string, fret 8 (root)
    const { container } = renderBoard({
      phase: 'playing',
      activeNote,
      pluckedStringNumber: activeNote.stringNumber,
      pluckSeq: 2,
    });

    const puck = screen.getByLabelText('6th string, fret 8').querySelector('.note-puck');
    expect(puck?.classList.contains('note-puck')).toBe(true);
    expect(puck?.classList.contains('visible')).toBe(true);
    expect(puck?.classList.contains('routine-active')).toBe(true);
    expect(puck?.classList.contains('routine-root')).toBe(true);
    expect(puck?.textContent).toBe('C');

    const rows = container.querySelectorAll('.string-row');
    expect(rows[5].classList.contains('focused')).toBe(true);
    expect(rows[5].classList.contains('plucked')).toBe(true);
    expect(rows[5].className).not.toContain('string-rowfocused');

    const woundWires = container.querySelectorAll('.string-wire.wound');
    expect(woundWires).toHaveLength(3);
  });

  it('invokes onTogglePeek when clicking Peek Notes button', () => {
    const onTogglePeek = vi.fn();
    renderBoard({ onTogglePeek });
    fireEvent.click(screen.getByRole('button', { name: 'Peek Notes' }));
    expect(onTogglePeek).toHaveBeenCalledTimes(1);
  });

  it('applies the selected fretboard wood and inlay styles via data attributes', () => {
    const { container, unmount } = renderBoard();
    expect(container.querySelector('.fretboard-wood')?.getAttribute('data-wood')).toBe('rosewood');
    expect(container.querySelector('.fretboard-wood')?.getAttribute('data-inlay')).toBe('dots');
    unmount();

    const maple = renderBoard({ fretboardWood: 'maple', fretboardInlay: 'mop-blocks' });
    expect(maple.container.querySelector('.fretboard-wood')?.getAttribute('data-wood')).toBe(
      'maple',
    );
    expect(maple.container.querySelector('.fretboard-wood')?.getAttribute('data-inlay')).toBe(
      'mop-blocks',
    );
    expect(maple.container.querySelectorAll('.inlay-mop-block')).toHaveLength(7); // 1, 3, 5, 7, 9, 12, 15
    expect(maple.container.querySelectorAll('.inlay-dot')).toHaveLength(0);
    maple.unmount();

    const traps = renderBoard({ fretboardInlay: 'acrylic-trapezoids' });
    expect(traps.container.querySelectorAll('.inlay-acrylic-trapezoid')).toHaveLength(6); // 3, 5, 7, 9, 12, 15
    expect(traps.container.querySelectorAll('.fret-space-bg')[0].querySelector('svg')).toBeNull();
    traps.unmount();

    const split = renderBoard({ fretboardInlay: 'super-split-blocks' });
    expect(split.container.querySelectorAll('.inlay-super-split-block')).toHaveLength(7);
    expect(split.container.querySelectorAll('.inlay-super-split-3')).toHaveLength(4); // 1, 5, 9, 15
    expect(split.container.querySelectorAll('.inlay-super-split-2')).toHaveLength(3); // 3, 7, 12
  });

  it('keeps the fret cell mounted and focused while re-keying only the string wire on pluck', () => {
    const { container, rerender, getByLabelText } = render(
      <RoutineFretboard
        segment={cIonianSegment}
        phase="idle"
        activeNote={null}
        inspectedNote={null}
        accidentalStyle="sharp"
        showFretNumbers={false}
        peekNotes={false}
        pluckedStringNumber={null}
        pluckSeq={0}
        onTogglePeek={vi.fn()}
        onToggleShowFretNumbers={vi.fn()}
        onFretClick={vi.fn()}
      />,
    );

    const cellBefore = getByLabelText('6th string, fret 8');
    cellBefore.focus();
    expect(document.activeElement).toBe(cellBefore);
    const wireBefore = container.querySelectorAll('.string-wire')[5];

    rerender(
      <RoutineFretboard
        segment={cIonianSegment}
        phase="idle"
        activeNote={null}
        inspectedNote={null}
        accidentalStyle="sharp"
        showFretNumbers={false}
        peekNotes={false}
        pluckedStringNumber={6}
        pluckSeq={1}
        onTogglePeek={vi.fn()}
        onToggleShowFretNumbers={vi.fn()}
        onFretClick={vi.fn()}
      />,
    );

    const cellAfter = getByLabelText('6th string, fret 8');
    const wireAfter = container.querySelectorAll('.string-wire')[5];
    expect(cellAfter).toBe(cellBefore);
    expect(document.activeElement).toBe(cellBefore);
    expect(wireAfter).not.toBe(wireBefore);
  });

  it('omits the pattern and fret-range pill badges from the fretboard header', () => {
    renderBoard();
    expect(screen.queryByText(cIonianSegment.keyLabel)).toBeNull();
    expect(screen.queryByText(/^Frets?\s+\d+/)).toBeNull();
    expect(screen.getByRole('button', { name: 'Peek Notes' })).toBeTruthy();
  });

  it('removes helper text and places Peek Notes before the legend in the bottom bar', () => {
    renderBoard();
    expect(screen.queryByText(/Click any fret to hear its pitch/)).toBeNull();
    expect(screen.queryByText(/Notes highlight in beat with the metronome/)).toBeNull();

    const peekBtn = screen.getByRole('button', { name: 'Peek Notes' });
    const legendItem = screen.getByText('Root note');
    expect(
      peekBtn.compareDocumentPosition(legendItem) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('shows a Sequenced badge when playbackOrder is sequenced and hides it for linear', () => {
    const linearView = renderBoard({
      segment: { ...cIonianSegment, playbackOrder: 'linear' },
    });
    expect(screen.queryByText(/Sequenced ·/)).toBeNull();
    linearView.unmount();

    renderBoard({
      segment: {
        ...cIonianSegment,
        playbackOrder: 'sequenced',
        sequencePattern: 'thirds',
      },
    });
    expect(screen.getByText('Sequenced · Thirds')).toBeTruthy();
  });

  it('uses roving tabindex with arrow, Home, End navigation and Enter/Space activation', () => {
    const onFretClick = vi.fn();
    const { container } = renderBoard({ onFretClick });

    const cells = Array.from(container.querySelectorAll('.fret-cell[role="button"]'));
    expect(cells.length).toBeGreaterThan(1);
    const tabZeroCells = cells.filter((c) => c.getAttribute('tabindex') === '0');
    const tabNegCells = cells.filter((c) => c.getAttribute('tabindex') === '-1');
    expect(tabZeroCells).toHaveLength(1);
    expect(tabNegCells).toHaveLength(cells.length - 1);

    const startCell = screen.getByLabelText('1st string, open');
    expect(tabZeroCells[0]).toBe(startCell);
    startCell.focus();

    const rightNotCanceled = fireEvent.keyDown(startCell, { key: 'ArrowRight' });
    expect(rightNotCanceled).toBe(false);
    const s1f1 = screen.getByLabelText('1st string, fret 1');
    expect(document.activeElement).toBe(s1f1);
    expect(s1f1.getAttribute('tabindex')).toBe('0');
    expect(startCell.getAttribute('tabindex')).toBe('-1');

    const downNotCanceled = fireEvent.keyDown(s1f1, { key: 'ArrowDown' });
    expect(downNotCanceled).toBe(false);
    const s2f1 = screen.getByLabelText('2nd string, fret 1');
    expect(document.activeElement).toBe(s2f1);
    expect(s2f1.getAttribute('tabindex')).toBe('0');

    const leftNotCanceled = fireEvent.keyDown(s2f1, { key: 'ArrowLeft' });
    expect(leftNotCanceled).toBe(false);
    const s2f0 = screen.getByLabelText('2nd string, open');
    expect(document.activeElement).toBe(s2f0);

    const upNotCanceled = fireEvent.keyDown(s2f0, { key: 'ArrowUp' });
    expect(upNotCanceled).toBe(false);
    expect(document.activeElement).toBe(startCell);

    const endNotCanceled = fireEvent.keyDown(startCell, { key: 'End' });
    expect(endNotCanceled).toBe(false);
    const s1f15 = screen.getByLabelText('1st string, fret 15');
    expect(document.activeElement).toBe(s1f15);

    const homeNotCanceled = fireEvent.keyDown(s1f15, { key: 'Home' });
    expect(homeNotCanceled).toBe(false);
    expect(document.activeElement).toBe(startCell);

    fireEvent.keyDown(startCell, { key: 'Enter' });
    expect(onFretClick).toHaveBeenCalledTimes(1);
    expect(onFretClick.mock.calls[0][0]).toMatchObject({ stringNumber: 1, fret: 0 });

    fireEvent.keyDown(startCell, { key: ' ' });
    expect(onFretClick).toHaveBeenCalledTimes(2);
    expect(onFretClick.mock.calls[1][0]).toMatchObject({ stringNumber: 1, fret: 0 });
  });

  it('places Show Fret Numbers after Peek Notes and before the legend, toggling via callback', () => {
    const onToggleShowFretNumbers = vi.fn();
    const view = renderBoard({ showFretNumbers: false, onToggleShowFretNumbers });

    const peekBtn = screen.getByRole('button', { name: 'Peek Notes' });
    const showBtn = screen.getByRole('button', { name: 'Show Fret Numbers' });
    const legendItem = screen.getByText('Root note');

    expect(showBtn.getAttribute('aria-pressed')).toBe('false');
    expect(
      peekBtn.compareDocumentPosition(showBtn) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      showBtn.compareDocumentPosition(legendItem) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    fireEvent.click(showBtn);
    expect(onToggleShowFretNumbers).toHaveBeenCalledTimes(1);
    view.unmount();

    renderBoard({ showFretNumbers: true, onToggleShowFretNumbers });
    expect(
      screen.getByRole('button', { name: 'Show Fret Numbers' }).getAttribute('aria-pressed'),
    ).toBe('true');
  });

  it('hides fret numbers by default while preserving inlays and cells, and shows them when enabled', () => {
    const hidden = renderBoard({ showFretNumbers: false });
    expect(screen.queryByText('0')).toBeNull();
    expect(screen.queryByText('1')).toBeNull();
    expect(screen.queryByText('15')).toBeNull();
    expect(hidden.container.querySelectorAll('.inlay-dot').length).toBeGreaterThan(0);
    expect(screen.getByLabelText('6th string, fret 8')).toBeTruthy();
    hidden.unmount();

    renderBoard({ showFretNumbers: true });
    expect(screen.getByText('0')).toBeTruthy();
    expect(screen.getByText('1')).toBeTruthy();
    expect(screen.getByText('15')).toBeTruthy();
  });
});
