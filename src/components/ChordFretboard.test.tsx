import { fireEvent, render, screen } from '@testing-library/react';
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

    // Exact cell placement and rich aria-labels for Open C Major: [null, 3, 2, 0, 1, 0]
    expect(screen.getByRole('button', { name: '6th string, open, muted' }).textContent).toBe('×');
    expect(
      screen.getByRole('button', { name: '5th string, fret 3, C, root, finger 3' }).textContent,
    ).toBe('3');
    expect(
      screen.getByRole('button', { name: '4th string, fret 2, E, interval 3, finger 2' })
        .textContent,
    ).toBe('2');
    expect(
      screen.getByRole('button', { name: '3rd string, open, G, interval 5' }).textContent,
    ).toBe('○');
    expect(
      screen.getByRole('button', { name: '2nd string, fret 1, C, root, finger 1' }).textContent,
    ).toBe('1');
    expect(
      screen.getByRole('button', { name: '1st string, open, E, interval 3' }).textContent,
    ).toBe('○');

    // No duplicate open markers next to string badges (G open has 1, High e open has 1)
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
    expect(
      screen.getByRole('button', { name: '5th string, fret 3, C, root, finger 3' }).textContent,
    ).toBe('C');
    expect(
      screen.getByRole('button', { name: '4th string, fret 2, E, interval 3, finger 2' })
        .textContent,
    ).toBe('E');
    expect(
      screen.getByRole('button', { name: '3rd string, open, G, interval 5' }).textContent,
    ).toBe('G');
    expect(
      screen.getByRole('button', { name: '2nd string, fret 1, C, root, finger 1' }).textContent,
    ).toBe('C');
    expect(
      screen.getByRole('button', { name: '1st string, open, E, interval 3' }).textContent,
    ).toBe('E');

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
    expect(
      screen.getByRole('button', { name: '5th string, fret 3, C, root, finger 3' }).textContent,
    ).toBe('R');
    expect(
      screen.getByRole('button', { name: '4th string, fret 2, E, interval 3, finger 2' })
        .textContent,
    ).toBe('3');
    expect(
      screen.getByRole('button', { name: '3rd string, open, G, interval 5' }).textContent,
    ).toBe('5');
    expect(
      screen.getByRole('button', { name: '2nd string, fret 1, C, root, finger 1' }).textContent,
    ).toBe('R');
    expect(
      screen.getByRole('button', { name: '1st string, open, E, interval 3' }).textContent,
    ).toBe('3');
  });

  it('falls back from intervals to fingers in practice mode and renders dual muted+open ghost markers', () => {
    const dOpen = getChordVoicings(2, 'major')[0]; // [null, null, 0, 2, 3, 2]
    const eOpen = getChordVoicings(4, 'major')[0]; // [0, 2, 2, 1, 0, 0]

    const { container } = render(
      <ChordFretboard
        subMode="practice"
        voicing={dOpen}
        nextVoicing={eOpen}
        displayMode="intervals"
        peekAllVoicings={false}
        previewNextShape={true}
        showFretNumbers={true}
        onChangeDisplayMode={vi.fn()}
        onTogglePeekAllVoicings={vi.fn()}
        onTogglePreviewNextShape={vi.fn()}
        onToggleShowFretNumbers={vi.fn()}
      />,
    );

    // Practice mode shows Fingers button as active instead of raw interval labels
    expect(screen.getByRole('button', { name: 'Fingers' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
    expect(screen.getByRole('button', { name: '4th string, open, D, root' }).textContent).toBe('○');
    expect(
      screen.getByRole('button', { name: '2nd string, fret 3, D, root, finger 3' }).textContent,
    ).toBe('3');

    // Low E (6th string) is muted in D and open in E -> dual markers side by side
    const lowEOpen = screen.getByRole('button', {
      name: '6th string, open, muted, next chord open',
    });
    expect(lowEOpen.querySelector('.chord-dual-open-markers')).not.toBeNull();
    expect(container.querySelectorAll('.string-status-indicator.muted.compact')).toHaveLength(1);
    expect(container.querySelectorAll('.chord-ghost-ring.compact')).toHaveLength(1);
  });

  it('supports roving tabindex arrow navigation without bubbling keyboard shortcuts', () => {
    const cOpen = getChordVoicings(0, 'major')[0];
    const parentKeyDown = vi.fn();

    render(
      <div onKeyDown={parentKeyDown}>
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
        />
      </div>,
    );

    const startCell = screen.getByRole('button', { name: '1st string, open, E, interval 3' });
    expect(startCell.tabIndex).toBe(0);
    startCell.focus();

    fireEvent.keyDown(startCell, { key: 'ArrowRight' });
    const fret1 = screen.getByRole('button', { name: '1st string, fret 1' });
    expect(document.activeElement).toBe(fret1);
    expect(fret1.tabIndex).toBe(0);
    expect(startCell.tabIndex).toBe(-1);

    fireEvent.keyDown(fret1, { key: 'ArrowDown' });
    const string2Fret1 = screen.getByRole('button', {
      name: '2nd string, fret 1, C, root, finger 1',
    });
    expect(document.activeElement).toBe(string2Fret1);

    fireEvent.keyDown(string2Fret1, { key: 'End' });
    const string2Fret15 = screen.getByRole('button', { name: '2nd string, fret 15' });
    expect(document.activeElement).toBe(string2Fret15);

    fireEvent.keyDown(string2Fret15, { key: 'Home' });
    const string2Open = screen.getByRole('button', { name: '2nd string, open' });
    expect(document.activeElement).toBe(string2Open);

    // Space/Arrow keys must stopPropagation so global shortcuts don't fire
    fireEvent.keyDown(string2Open, { key: ' ' });
    expect(parentKeyDown).not.toHaveBeenCalled();
  });

  it('styles open root strings with both chord-open and chord-root classes', () => {
    const eOpen = getChordVoicings(4, 'major')[0]; // [0, 2, 2, 1, 0, 0]

    render(
      <ChordFretboard
        subMode="learn"
        voicing={eOpen}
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

    const lowEOpenPuck = screen
      .getByRole('button', { name: '6th string, open, E, root' })
      .querySelector('.note-puck');
    expect(lowEOpenPuck?.classList.contains('chord-open')).toBe(true);
    expect(lowEOpenPuck?.classList.contains('chord-root')).toBe(true);

    const highEOpenPuck = screen
      .getByRole('button', { name: '1st string, open, E, root' })
      .querySelector('.note-puck');
    expect(highEOpenPuck?.classList.contains('chord-open')).toBe(true);
    expect(highEOpenPuck?.classList.contains('chord-root')).toBe(true);

    const bOpenPuck = screen
      .getByRole('button', { name: '2nd string, open, B, interval 5' })
      .querySelector('.note-puck');
    expect(bOpenPuck?.classList.contains('chord-open')).toBe(true);
    expect(bOpenPuck?.classList.contains('chord-root')).toBe(false);

    const dFret2Puck = screen
      .getByRole('button', { name: '4th string, fret 2, E, root, finger 3' })
      .querySelector('.note-puck');
    expect(dFret2Puck?.classList.contains('chord-root')).toBe(true);
    expect(dFret2Puck?.classList.contains('chord-open')).toBe(false);
  });
});
