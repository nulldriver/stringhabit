import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { getChordVoicings } from '../engine/chords';
import { ChordFretboard } from './ChordFretboard';

describe('ChordFretboard', () => {
  it('renders all 6 string rows as CSS grids and places Open C Major notes without duplicate open markers', () => {
    const cOpen = getChordVoicings(0, 'major')[0];

    const { container, rerender } = render(
      <ChordFretboard
        subMode="learn"
        voicing={cOpen}
        displayMode="fingers"
        peekAllVoicings={false}
        previewNextShape={false}
        showFretNumbers={true}
        onChangeDisplayMode={vi.fn()}
        onTogglePeekAllVoicings={vi.fn()}
        onTogglePreviewNextShape={vi.fn()}
        onToggleShowFretNumbers={vi.fn()}
      />,
    );

    const rows = Array.from(container.querySelectorAll<HTMLElement>('.string-row'));
    expect(rows).toHaveLength(6);
    for (const row of rows) {
      expect(row.classList.contains('grid')).toBe(true);
      expect(row.style.gridTemplateColumns).toMatch(/^80px 10px /);
    }

    // Exact cell placement for Open C Major: [null, 3, 2, 0, 1, 0]
    expect(screen.getByRole('button', { name: '6th string, open' }).textContent).toBe('×');
    expect(screen.getByRole('button', { name: '5th string, fret 3' }).textContent).toBe('3');
    expect(screen.getByRole('button', { name: '4th string, fret 2' }).textContent).toBe('2');
    expect(screen.getByRole('button', { name: '3rd string, open' }).textContent).toBe('○');
    expect(screen.getByRole('button', { name: '2nd string, fret 1' }).textContent).toBe('1');
    expect(screen.getByRole('button', { name: '1st string, open' }).textContent).toBe('○');

    // No duplicate open markers next to string badges (legend has 1, G open has 1, High e open has 1)
    expect(container.querySelectorAll('.note-puck.chord-open')).toHaveLength(2);
    expect(container.querySelectorAll('.string-status-indicator.muted')).toHaveLength(1);
    expect(container.querySelectorAll('.note-puck.chord-root')).toHaveLength(2); // C on A3 and B1

    // Notes mode
    rerender(
      <ChordFretboard
        subMode="learn"
        voicing={cOpen}
        displayMode="notes"
        peekAllVoicings={false}
        previewNextShape={false}
        showFretNumbers={true}
        onChangeDisplayMode={vi.fn()}
        onTogglePeekAllVoicings={vi.fn()}
        onTogglePreviewNextShape={vi.fn()}
        onToggleShowFretNumbers={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: '5th string, fret 3' }).textContent).toBe('C');
    expect(screen.getByRole('button', { name: '4th string, fret 2' }).textContent).toBe('E');
    expect(screen.getByRole('button', { name: '3rd string, open' }).textContent).toBe('G');
    expect(screen.getByRole('button', { name: '2nd string, fret 1' }).textContent).toBe('C');
    expect(screen.getByRole('button', { name: '1st string, open' }).textContent).toBe('E');

    // Intervals mode
    rerender(
      <ChordFretboard
        subMode="learn"
        voicing={cOpen}
        displayMode="intervals"
        peekAllVoicings={false}
        previewNextShape={false}
        showFretNumbers={true}
        onChangeDisplayMode={vi.fn()}
        onTogglePeekAllVoicings={vi.fn()}
        onTogglePreviewNextShape={vi.fn()}
        onToggleShowFretNumbers={vi.fn()}
      />,
    );
    expect(screen.getByRole('button', { name: '5th string, fret 3' }).textContent).toBe('R');
    expect(screen.getByRole('button', { name: '4th string, fret 2' }).textContent).toBe('3');
    expect(screen.getByRole('button', { name: '3rd string, open' }).textContent).toBe('5');
    expect(screen.getByRole('button', { name: '2nd string, fret 1' }).textContent).toBe('R');
    expect(screen.getByRole('button', { name: '1st string, open' }).textContent).toBe('3');
  });
});
