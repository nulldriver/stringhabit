import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { guitarAudio } from '../engine/audio';
import type { FreePracticeConfig } from '../engine/patterns';
import { getNoteAt } from '../engine/theory';
import { useFreePractice } from './useFreePractice';
import type { MetronomeTick } from './useMetronome';

vi.mock('../engine/audio', () => ({
  guitarAudio: {
    pluck: vi.fn(),
  },
}));

const BASE_CONFIG: FreePracticeConfig = {
  category: 'minor-pentatonic',
  rootPc: 9,
  fingerPattern: [1, 4, 2, 3],
  startFret: 1,
  direction: 'asc',
  playbackOrder: 'linear',
  sequencePattern: 'groups-of-3',
};

function makeTick(beatIndex: number, isSubdivision = false, beatsPerBar = 4): MetronomeTick {
  return {
    time: 1,
    beatIndex,
    isSubdivision,
    subIndex: isSubdivision ? 1 : 0,
    beatsPerBar,
    stepInBar: beatIndex,
  };
}

describe('useFreePractice', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('starts metronome with count-in without changing BPM and loops seamlessly', () => {
    const onStartMetronome = vi.fn();
    const onStopMetronome = vi.fn();

    const { result } = renderHook(() =>
      useFreePractice({
        config: BASE_CONFIG,
        bpm: 112,
        accidentalStyle: 'sharp',
        timeSignature: '4/4',
        subdivision: 1,
        countInEnabled: true,
        guideToneEnabled: false,
        loopEnabled: true,
        onStartMetronome,
        onStopMetronome,
      }),
    );

    expect(result.current.segment.sequence).toHaveLength(12);

    act(() => {
      result.current.start();
    });

    expect(onStartMetronome).toHaveBeenCalledTimes(1);
    expect(result.current.state.phase).toBe('count-in');
    expect(result.current.state.loopCount).toBe(1);

    for (let b = 0; b < 4; b++) {
      act(() => {
        result.current.handleMetronomeTick(makeTick(b));
      });
      expect(result.current.state.phase).toBe('count-in');
      expect(result.current.state.countInBeat).toBe(b + 1);
    }

    // Play all 12 notes of A Minor Pentatonic (asc)
    for (let i = 0; i < 12; i++) {
      act(() => {
        result.current.handleMetronomeTick(makeTick(i % 4));
      });
      expect(result.current.state.phase).toBe('playing');
      expect(result.current.state.noteIndex).toBe(i);
    }

    // Next tick wraps seamlessly into loop 2 without count-in
    act(() => {
      result.current.handleMetronomeTick(makeTick(0));
    });
    expect(result.current.state.phase).toBe('playing');
    expect(result.current.state.noteIndex).toBe(0);
    expect(result.current.state.loopCount).toBe(2);
    expect(onStopMetronome).not.toHaveBeenCalled();
  });

  it('completes and stops metronome when loopEnabled is false', () => {
    const onStopMetronome = vi.fn();

    const { result } = renderHook(() =>
      useFreePractice({
        config: BASE_CONFIG,
        bpm: 100,
        accidentalStyle: 'sharp',
        timeSignature: '4/4',
        subdivision: 1,
        countInEnabled: false,
        guideToneEnabled: true,
        loopEnabled: false,
        onStartMetronome: vi.fn(),
        onStopMetronome,
      }),
    );

    act(() => {
      result.current.start();
    });

    for (let i = 0; i < 12; i++) {
      act(() => {
        result.current.handleMetronomeTick(makeTick(i % 4));
      });
    }
    expect(guitarAudio.pluck).toHaveBeenCalledTimes(12);

    act(() => {
      result.current.handleMetronomeTick(makeTick(0));
    });
    expect(result.current.state.phase).toBe('completed');
    expect(onStopMetronome).toHaveBeenCalledTimes(1);
  });

  it('resets playback position smoothly when config changes mid-playback', () => {
    const onStartMetronome = vi.fn();
    const onStopMetronome = vi.fn();

    const { result, rerender } = renderHook(
      ({ config }) =>
        useFreePractice({
          config,
          bpm: 120,
          accidentalStyle: 'sharp',
          timeSignature: '4/4',
          subdivision: 1,
          countInEnabled: false,
          guideToneEnabled: false,
          loopEnabled: true,
          onStartMetronome,
          onStopMetronome,
        }),
      { initialProps: { config: BASE_CONFIG } },
    );

    act(() => {
      result.current.start();
      result.current.handleMetronomeTick(makeTick(0));
      result.current.handleMetronomeTick(makeTick(1));
    });
    expect(result.current.state.noteIndex).toBe(1);
    expect(onStartMetronome).toHaveBeenCalledTimes(1);

    rerender({ config: { ...BASE_CONFIG, rootPc: 7 } });
    expect(result.current.state.phase).toBe('playing');
    expect(result.current.state.noteIndex).toBe(-1);
    expect(result.current.state.loopCount).toBe(1);
    expect(onStartMetronome).toHaveBeenCalledTimes(1);
    expect(onStopMetronome).not.toHaveBeenCalled();

    // Next tick starts on G (6th string, fret 3)
    act(() => {
      result.current.handleMetronomeTick(makeTick(2));
    });
    expect(result.current.state.noteIndex).toBe(0);
    expect(result.current.state.activeNote?.fret).toBe(3);
  });

  it('restarts metronome on beat 1 when config changes mid-playback with count-in enabled', () => {
    const onStartMetronome = vi.fn();
    const onStopMetronome = vi.fn();

    const { result, rerender } = renderHook(
      ({ config }) =>
        useFreePractice({
          config,
          bpm: 120,
          accidentalStyle: 'sharp',
          timeSignature: '4/4',
          subdivision: 1,
          countInEnabled: true,
          guideToneEnabled: false,
          loopEnabled: true,
          onStartMetronome,
          onStopMetronome,
        }),
      { initialProps: { config: BASE_CONFIG } },
    );

    act(() => {
      result.current.start();
      for (let b = 0; b < 4; b++) {
        result.current.handleMetronomeTick(makeTick(b));
      }
      result.current.handleMetronomeTick(makeTick(0));
      result.current.handleMetronomeTick(makeTick(1));
    });
    expect(result.current.state.phase).toBe('playing');
    expect(result.current.state.noteIndex).toBe(1);
    expect(onStartMetronome).toHaveBeenCalledTimes(1);

    rerender({ config: { ...BASE_CONFIG, rootPc: 7 } });
    expect(result.current.state.phase).toBe('count-in');
    expect(result.current.state.noteIndex).toBe(-1);
    expect(result.current.state.countInBeat).toBe(0);
    expect(result.current.state.countInRemainingSteps).toBe(4);
    expect(result.current.state.loopCount).toBe(1);
    expect(onStartMetronome).toHaveBeenCalledTimes(2);
    expect(onStopMetronome).not.toHaveBeenCalled();

    for (let b = 0; b < 4; b++) {
      act(() => {
        result.current.handleMetronomeTick(makeTick(b));
      });
      expect(result.current.state.phase).toBe('count-in');
    }

    act(() => {
      result.current.handleMetronomeTick(makeTick(0));
    });
    expect(result.current.state.phase).toBe('playing');
    expect(result.current.state.noteIndex).toBe(0);
    expect(result.current.state.activeNote?.fret).toBe(3);
  });

  it('allows inspecting frets when idle and pauses when document becomes hidden', () => {
    const onStopMetronome = vi.fn();
    const note = getNoteAt(6, 5)!;

    const { result } = renderHook(() =>
      useFreePractice({
        config: BASE_CONFIG,
        bpm: 100,
        accidentalStyle: 'sharp',
        timeSignature: '4/4',
        subdivision: 1,
        countInEnabled: false,
        guideToneEnabled: false,
        loopEnabled: true,
        onStartMetronome: vi.fn(),
        onStopMetronome,
      }),
    );

    act(() => {
      result.current.inspectFret(note);
    });
    expect(guitarAudio.pluck).toHaveBeenCalledWith(note.freq, 1.3);
    expect(result.current.state.inspectedNote?.fret).toBe(5);
    expect(result.current.state.pluckSeq).toBe(1);

    act(() => {
      result.current.start();
    });
    expect(result.current.isActive).toBe(true);

    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    expect(result.current.state.phase).toBe('idle');
    expect(onStopMetronome).toHaveBeenCalledTimes(1);

    Object.defineProperty(document, 'hidden', { configurable: true, value: false });
  });

  it('recalculates count-in remaining steps when time signature or subdivision changes mid count-in', () => {
    const onStartMetronome = vi.fn();
    const { result, rerender } = renderHook(
      ({ timeSignature, subdivision }: { timeSignature: '4/4' | '3/4'; subdivision: 1 | 2 }) =>
        useFreePractice({
          config: BASE_CONFIG,
          bpm: 100,
          accidentalStyle: 'sharp',
          timeSignature,
          subdivision,
          countInEnabled: true,
          guideToneEnabled: false,
          loopEnabled: true,
          onStartMetronome,
          onStopMetronome: vi.fn(),
        }),
      { initialProps: { timeSignature: '4/4' as '4/4' | '3/4', subdivision: 1 as 1 | 2 } },
    );

    act(() => {
      result.current.start();
      result.current.handleMetronomeTick(makeTick(0, false, 4));
      result.current.handleMetronomeTick(makeTick(1, false, 4));
    });
    expect(onStartMetronome).toHaveBeenCalledTimes(1);
    expect(result.current.state.phase).toBe('count-in');
    expect(result.current.state.countInBeat).toBe(2);

    // Change to 3/4 eighth notes mid count-in -> 6 fresh count-in steps & metronome restart
    rerender({ timeSignature: '3/4', subdivision: 2 });
    expect(onStartMetronome).toHaveBeenCalledTimes(2);
    expect(result.current.state.phase).toBe('count-in');
    expect(result.current.state.countInBeat).toBe(0);
    expect(result.current.state.countInRemainingSteps).toBe(6);

    for (let step = 0; step < 6; step++) {
      act(() => {
        result.current.handleMetronomeTick(makeTick(Math.floor(step / 2), step % 2 !== 0, 3));
      });
      expect(result.current.state.phase).toBe('count-in');
    }

    act(() => {
      result.current.handleMetronomeTick(makeTick(0, false, 3));
    });
    expect(result.current.state.phase).toBe('playing');
    expect(result.current.state.noteIndex).toBe(0);
  });
});
