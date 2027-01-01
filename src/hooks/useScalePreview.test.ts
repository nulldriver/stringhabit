import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { guitarAudio } from '../engine/audio';
import { getScalePositions } from '../engine/scales';
import { useScalePreview } from './useScalePreview';

vi.mock('../engine/audio', () => ({
  guitarAudio: {
    pluck: vi.fn(),
  },
}));

const sampleNotes = getScalePositions(9, 'minor-pentatonic')[0].notes; // 12 notes

describe('useScalePreview', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('plays notes ascending at the configured speed and clears state when finished', () => {
    const { result } = renderHook(() => useScalePreview({ notes: sampleNotes, speed: 'medium' }));

    act(() => {
      result.current.playAscending();
    });

    expect(result.current.isPlaying).toBe(true);
    expect(result.current.activeNote?.midi).toBe(sampleNotes[0].midi);
    expect(guitarAudio.pluck).toHaveBeenCalledTimes(1);

    act(() => {
      vi.advanceTimersByTime(220);
    });
    expect(result.current.activeNote?.midi).toBe(sampleNotes[1].midi);
    expect(guitarAudio.pluck).toHaveBeenCalledTimes(2);

    act(() => {
      vi.advanceTimersByTime(220 * (sampleNotes.length - 1));
    });
    expect(result.current.isPlaying).toBe(false);
    expect(result.current.activeNote).toBeNull();
    expect(guitarAudio.pluck).toHaveBeenCalledTimes(sampleNotes.length);
  });

  it('plays ascending then descending without repeating the top turnaround note', () => {
    const shortNotes = sampleNotes.slice(0, 3);
    const { result } = renderHook(() => useScalePreview({ notes: shortNotes, speed: 'fast' }));

    act(() => {
      result.current.playAscDesc();
    });
    expect(result.current.activeNote?.midi).toBe(shortNotes[0].midi);

    const playedMidis: number[] = [shortNotes[0].midi];
    for (let i = 0; i < 4; i++) {
      act(() => {
        vi.advanceTimersByTime(135);
      });
      if (result.current.activeNote) {
        playedMidis.push(result.current.activeNote.midi);
      }
    }

    expect(playedMidis).toEqual([
      shortNotes[0].midi,
      shortNotes[1].midi,
      shortNotes[2].midi,
      shortNotes[1].midi,
      shortNotes[0].midi,
    ]);

    act(() => {
      vi.advanceTimersByTime(135);
    });
    expect(result.current.isPlaying).toBe(false);
    expect(guitarAudio.pluck).toHaveBeenCalledTimes(5);
  });

  it('stops playback and cancels scheduled notes on toggle or unmount', () => {
    const { result, unmount } = renderHook(() =>
      useScalePreview({ notes: sampleNotes, speed: 'slow' }),
    );

    act(() => {
      result.current.togglePlay();
    });
    expect(result.current.isPlaying).toBe(true);
    expect(guitarAudio.pluck).toHaveBeenCalledTimes(1);

    act(() => {
      result.current.togglePlay();
    });
    expect(result.current.isPlaying).toBe(false);
    expect(result.current.activeNote).toBeNull();

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(guitarAudio.pluck).toHaveBeenCalledTimes(1);

    act(() => {
      result.current.playAscending();
    });
    expect(guitarAudio.pluck).toHaveBeenCalledTimes(2);
    unmount();

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(guitarAudio.pluck).toHaveBeenCalledTimes(2);
  });

  it('uses ascDesc flag when calling togglePlay or play', () => {
    const shortNotes = sampleNotes.slice(0, 3);
    const { result, rerender } = renderHook(
      ({ ascDesc }) => useScalePreview({ notes: shortNotes, speed: 'fast', ascDesc }),
      { initialProps: { ascDesc: false } },
    );

    act(() => {
      result.current.togglePlay();
      vi.advanceTimersByTime(1000);
    });
    expect(guitarAudio.pluck).toHaveBeenCalledTimes(3);

    vi.clearAllMocks();
    rerender({ ascDesc: true });

    act(() => {
      result.current.togglePlay();
      vi.advanceTimersByTime(1000);
    });
    expect(guitarAudio.pluck).toHaveBeenCalledTimes(5);
  });
});
