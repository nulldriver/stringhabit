import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { guitarAudio } from '../engine/audio';
import { buildProgressionChords } from '../engine/chords';
import { useChordPractice } from './useChordPractice';
import type { MetronomeTick } from './useMetronome';

function makeTick(beatIndex: number, time = 0, isSubdivision = false): MetronomeTick {
  return {
    time,
    beatIndex,
    isSubdivision,
    subIndex: isSubdivision ? 1 : 0,
    beatsPerBar: 4,
    stepInBar: beatIndex,
  };
}

describe('useChordPractice', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(guitarAudio, 'strum').mockImplementation(() => {});
  });

  it('runs count-in, counts down beats, advances chords, and triggers auto-strum', () => {
    const chords = buildProgressionChords('two-chord-switch', 7, 'sharp', []);
    const onStartMetronome = vi.fn();
    const onStopMetronome = vi.fn();
    const onTransitionBpm = vi.fn();

    const { result } = renderHook(() =>
      useChordPractice({
        chords,
        bpm: 84,
        timeSignature: '4/4',
        barsPerChord: 1,
        countInEnabled: true,
        autoStrumEnabled: true,
        strumSpeed: 'medium',
        loopEnabled: true,
        tempoRamp: { enabled: false, stepBpm: 4, everyLoops: 2, targetBpm: 120 },
        onStartMetronome,
        onStopMetronome,
        onTransitionBpm,
      }),
    );

    act(() => result.current.start());
    expect(result.current.state.phase).toBe('count-in');
    expect(onStartMetronome).toHaveBeenCalledTimes(1);

    // 4 count-in beats
    for (let i = 0; i < 4; i++) {
      act(() => result.current.handleMetronomeTick(makeTick(i, i * 0.5)));
    }
    expect(result.current.state.phase).toBe('count-in');

    // Subdivision tick should be ignored
    act(() => result.current.handleMetronomeTick(makeTick(0, 2.0, true)));
    expect(result.current.state.phase).toBe('count-in');

    // First playing beat lands on chord 0 (G)
    act(() => result.current.handleMetronomeTick(makeTick(0, 2.0)));
    expect(result.current.state.phase).toBe('playing');
    expect(result.current.state.chordIndex).toBe(0);
    expect(result.current.state.beatsRemainingInChord).toBe(4);
    expect(guitarAudio.strum).toHaveBeenCalledTimes(1);

    // Beats 2, 3, 4 count down
    act(() => result.current.handleMetronomeTick(makeTick(1, 2.5)));
    expect(result.current.state.beatsRemainingInChord).toBe(3);
    act(() => result.current.handleMetronomeTick(makeTick(2, 3.0)));
    act(() => result.current.handleMetronomeTick(makeTick(3, 3.5)));
    expect(result.current.state.beatsRemainingInChord).toBe(1);

    // Next beat switches to chord 1 (D)
    act(() => result.current.handleMetronomeTick(makeTick(0, 4.0)));
    expect(result.current.state.chordIndex).toBe(1);
    expect(result.current.state.changesCount).toBe(1);
    expect(guitarAudio.strum).toHaveBeenCalledTimes(2);
  });

  it('ramps tempo after configured loop count up to target BPM', () => {
    const chords = buildProgressionChords('two-chord-switch', 7, 'sharp', []);
    const onTransitionBpm = vi.fn();

    const { result } = renderHook(() =>
      useChordPractice({
        chords,
        bpm: 118,
        timeSignature: '4/4',
        barsPerChord: 1,
        countInEnabled: false,
        autoStrumEnabled: false,
        strumSpeed: 'medium',
        loopEnabled: true,
        tempoRamp: { enabled: true, stepBpm: 4, everyLoops: 1, targetBpm: 120 },
        onStartMetronome: vi.fn(),
        onStopMetronome: vi.fn(),
        onTransitionBpm,
      }),
    );

    act(() => result.current.start());

    // 4 beats on G, 4 beats on D, then wrap tick
    for (let i = 0; i < 8; i++) {
      act(() => result.current.handleMetronomeTick(makeTick(i % 4, i * 0.5)));
    }
    act(() => result.current.handleMetronomeTick(makeTick(0, 4.0)));

    expect(result.current.state.loopCount).toBe(2);
    expect(onTransitionBpm).toHaveBeenCalledWith(120, 4.0, 0);
  });

  it('stops on completion when loopEnabled is false', () => {
    const chords = buildProgressionChords('two-chord-switch', 7, 'sharp', []);
    const onStopMetronome = vi.fn();

    const { result } = renderHook(() =>
      useChordPractice({
        chords,
        bpm: 100,
        timeSignature: '4/4',
        barsPerChord: 1,
        countInEnabled: false,
        autoStrumEnabled: false,
        strumSpeed: 'medium',
        loopEnabled: false,
        tempoRamp: { enabled: false, stepBpm: 4, everyLoops: 4, targetBpm: 120 },
        onStartMetronome: vi.fn(),
        onStopMetronome,
        onTransitionBpm: vi.fn(),
      }),
    );

    act(() => result.current.start());
    for (let i = 0; i < 9; i++) {
      act(() => result.current.handleMetronomeTick(makeTick(i % 4, i * 0.5)));
    }

    expect(result.current.state.phase).toBe('completed');
    expect(onStopMetronome).toHaveBeenCalledTimes(1);
  });
});
