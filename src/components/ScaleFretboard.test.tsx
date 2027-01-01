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
});
