import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { guitarAudio } from '../engine/audio';
import { getFullNeckScaleNotes, getScalePositions } from '../engine/scales';
import { ScaleFretboard, type ScaleFretboardProps } from './ScaleFretboard';

const aMinPentPos1 = getScalePositions(9, 'minor-pentatonic')[0];
const aMinPentFullNeck = getFullNeckScaleNotes(9, 'minor-pentatonic', 15);

function renderBoard(overrides: Partial<ScaleFretboardProps> = {}) {
  const props: ScaleFretboardProps = {
    position: aMinPentPos1,
    fullNeckNotes: aMinPentFullNeck,
    displayMode: 'notes',
    showFullNeck: false,
    showFretNumbers: false,
    onChangeDisplayMode: vi.fn(),
    onToggleShowFullNeck: vi.fn(),
    onToggleShowFretNumbers: vi.fn(),
    ...overrides,
  };
  return { ...render(<ScaleFretboard {...props} />), props };
}

describe('ScaleFretboard', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(guitarAudio, 'pluck').mockImplementation(() => {});
  });

  it('renders active scale position pucks and switches display mode labels', () => {
    const notesView = renderBoard({ displayMode: 'notes' });
    const rootPuck = screen.getByLabelText(/6th string, fret 5/).querySelector('.note-puck');
    expect(rootPuck?.classList.contains('chord-root')).toBe(true);
    expect(rootPuck?.textContent).toBe('A');
    notesView.unmount();

    const intervalView = renderBoard({ displayMode: 'intervals' });
    expect(
      screen.getByLabelText(/6th string, fret 5/).querySelector('.note-puck')?.textContent,
    ).toBe('R');
    expect(
      screen.getByLabelText(/6th string, fret 8/).querySelector('.note-puck')?.textContent,
    ).toBe('♭3');
    intervalView.unmount();

    renderBoard({ displayMode: 'fingers' });
    expect(
      screen.getByLabelText(/6th string, fret 5/).querySelector('.note-puck')?.textContent,
    ).toBe('1');
    expect(
      screen.getByLabelText(/6th string, fret 8/).querySelector('.note-puck')?.textContent,
    ).toBe('4');
  });

  it('shows ghost dots outside the current position when Show Full Neck is enabled', () => {
    const off = renderBoard({ showFullNeck: false });
    expect(off.container.querySelectorAll('.chord-voicing-ghost')).toHaveLength(0);
    off.unmount();

    const on = renderBoard({ showFullNeck: true });
    expect(on.container.querySelectorAll('.chord-voicing-ghost').length).toBeGreaterThan(0);
  });

  it('highlights the active preview note during playback and auto-expands to fret 17', () => {
    const previewNote = aMinPentPos1.notes[1]; // C on 6th string, fret 8
    const highPos = { ...aMinPentPos1, maxFret: 16 };
    renderBoard({
      position: highPos,
      previewNote,
      pluckedStringNumber: previewNote.stringNumber,
      pluckSeq: 1,
      showFretNumbers: true,
    });

    expect(screen.getByText('17')).toBeTruthy();
    const puck = screen.getByLabelText(/6th string, fret 8/).querySelector('.note-puck');
    expect(puck?.classList.contains('routine-active')).toBe(true);
  });

  it('supports roving tabindex navigation and stops Space propagation when plucking a fret', () => {
    const windowKeySpy = vi.fn();
    window.addEventListener('keydown', windowKeySpy);

    renderBoard();
    const startCell = screen.getByLabelText(/1st string, open/);
    startCell.focus();
    fireEvent.keyDown(startCell, { key: 'ArrowRight' });
    expect(document.activeElement).toBe(screen.getByLabelText('1st string, fret 1'));

    fireEvent.keyDown(document.activeElement!, { key: ' ' });
    expect(guitarAudio.pluck).toHaveBeenCalledTimes(1);
    expect(windowKeySpy).not.toHaveBeenCalled();

    window.removeEventListener('keydown', windowKeySpy);
  });

  it('restarts pluck animation only on the most recently sounded string', () => {
    const { container, rerender } = render(
      <ScaleFretboard
        position={aMinPentPos1}
        fullNeckNotes={aMinPentFullNeck}
        displayMode="notes"
        showFullNeck={false}
        showFretNumbers={false}
        pluckedStringNumber={null}
        pluckSeq={0}
        onChangeDisplayMode={vi.fn()}
        onToggleShowFullNeck={vi.fn()}
        onToggleShowFretNumbers={vi.fn()}
      />,
    );

    // Manually pluck string 6 (index 5 in top-to-bottom order)
    fireEvent.click(screen.getByLabelText(/6th string, fret 5/));
    let rows = container.querySelectorAll('.string-row');
    expect(rows[5].classList.contains('plucked')).toBe(true);
    expect(rows[4].classList.contains('plucked')).toBe(false);
    const wire6Before = rows[5].querySelector('.string-wire');

    // Preview playback sounds string 5 -> only string 5 should animate; string 6 must not remount
    rerender(
      <ScaleFretboard
        position={aMinPentPos1}
        fullNeckNotes={aMinPentFullNeck}
        displayMode="notes"
        showFullNeck={false}
        showFretNumbers={false}
        pluckedStringNumber={5}
        pluckSeq={1}
        onChangeDisplayMode={vi.fn()}
        onToggleShowFullNeck={vi.fn()}
        onToggleShowFretNumbers={vi.fn()}
      />,
    );
    rows = container.querySelectorAll('.string-row');
    expect(rows[4].classList.contains('plucked')).toBe(true);
    expect(rows[5].classList.contains('plucked')).toBe(false);
    expect(rows[5].querySelector('.string-wire')).toBe(wire6Before);
    const wire5Before = rows[4].querySelector('.string-wire');

    // Manual pluck on string 6 again -> only string 6 animates; string 5 must not remount
    fireEvent.click(screen.getByLabelText(/6th string, fret 5/));
    rows = container.querySelectorAll('.string-row');
    expect(rows[5].classList.contains('plucked')).toBe(true);
    expect(rows[4].classList.contains('plucked')).toBe(false);
    expect(rows[4].querySelector('.string-wire')).toBe(wire5Before);
  });

  it('styles open root strings with both chord-open and chord-root classes', () => {
    const eMinPentPos1 = getScalePositions(4, 'minor-pentatonic')[0];

    renderBoard({
      position: eMinPentPos1,
      fullNeckNotes: getFullNeckScaleNotes(4, 'minor-pentatonic', 15),
      displayMode: 'fingers',
    });

    const lowEOpenPuck = screen.getByLabelText(/6th string, open/).querySelector('.note-puck');
    expect(lowEOpenPuck?.classList.contains('chord-open')).toBe(true);
    expect(lowEOpenPuck?.classList.contains('chord-root')).toBe(true);

    const highEOpenPuck = screen.getByLabelText(/1st string, open/).querySelector('.note-puck');
    expect(highEOpenPuck?.classList.contains('chord-open')).toBe(true);
    expect(highEOpenPuck?.classList.contains('chord-root')).toBe(true);

    const aOpenPuck = screen.getByLabelText(/5th string, open/).querySelector('.note-puck');
    expect(aOpenPuck?.classList.contains('chord-open')).toBe(true);
    expect(aOpenPuck?.classList.contains('chord-root')).toBe(false);

    const dFret2Puck = screen.getByLabelText(/4th string, fret 2/).querySelector('.note-puck');
    expect(dFret2Puck?.classList.contains('chord-root')).toBe(true);
    expect(dFret2Puck?.classList.contains('chord-open')).toBe(false);

    const lowEFret3Puck = screen.getByLabelText(/6th string, fret 3/).querySelector('.note-puck');
    expect(lowEFret3Puck?.classList.contains('chord-tone')).toBe(true);
    expect(lowEFret3Puck?.classList.contains('chord-open')).toBe(false);
    expect(lowEFret3Puck?.classList.contains('chord-root')).toBe(false);
  });
});
