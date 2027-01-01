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
    vi.spyOn(guitarAudio, 'stopAll').mockImplementation(() => {});
  });

  it('runs count-in, defers display updates to visual ticks, advances chords, and schedules auto-strum', () => {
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

    const driveTick = (tick: MetronomeTick) => {
      act(() => result.current.handleScheduleTick(tick));
      act(() => result.current.handleVisualTick(tick));
    };

    act(() => result.current.start());
    expect(result.current.state.phase).toBe('count-in');
    expect(onStartMetronome).toHaveBeenCalledTimes(1);

    // 4 count-in beats
    for (let i = 0; i < 4; i++) {
      driveTick(makeTick(i, i * 0.5));
    }
    expect(result.current.state.phase).toBe('count-in');

    // Subdivision tick should be ignored
    driveTick(makeTick(0, 2.0, true));
    expect(result.current.state.phase).toBe('count-in');

    // Schedule first playing beat WITHOUT firing visual tick yet:
    // audio is scheduled immediately, displayed state stays on count-in until visual tick!
    const beat0Tick = makeTick(0, 2.0);
    act(() => result.current.handleScheduleTick(beat0Tick));
    expect(guitarAudio.strum).toHaveBeenCalledTimes(1);
    expect(guitarAudio.strum).toHaveBeenLastCalledWith(
      expect.any(Array),
      expect.objectContaining({ startTime: 2.0 }),
    );
    expect(result.current.state.phase).toBe('count-in');

    // Once visual clock reaches tick.time, display advances to chord 0 (G)
    act(() => result.current.handleVisualTick(beat0Tick));
    expect(result.current.state.phase).toBe('playing');
    expect(result.current.state.chordIndex).toBe(0);
    expect(result.current.state.beatsRemainingInChord).toBe(4);

    // Beats 2, 3, 4 count down
    driveTick(makeTick(1, 2.5));
    expect(result.current.state.beatsRemainingInChord).toBe(3);
    driveTick(makeTick(2, 3.0));
    driveTick(makeTick(3, 3.5));
    expect(result.current.state.beatsRemainingInChord).toBe(1);

    // Next beat switches to chord 1 (D) — schedule runs ahead, display waits for visual tick
    const switchTick = makeTick(0, 4.0);
    act(() => result.current.handleScheduleTick(switchTick));
    expect(guitarAudio.strum).toHaveBeenCalledTimes(2);
    expect(guitarAudio.strum).toHaveBeenLastCalledWith(
      expect.any(Array),
      expect.objectContaining({ startTime: 4.0 }),
    );
    expect(result.current.state.chordIndex).toBe(0);

    act(() => result.current.handleVisualTick(switchTick));
    expect(result.current.state.chordIndex).toBe(1);
    expect(result.current.state.changesCount).toBe(1);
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

    const driveTick = (tick: MetronomeTick) => {
      act(() => result.current.handleScheduleTick(tick));
      act(() => result.current.handleVisualTick(tick));
    };

    act(() => result.current.start());

    // 4 beats on G, 4 beats on D, then wrap tick
    for (let i = 0; i < 8; i++) {
      driveTick(makeTick(i % 4, i * 0.5));
    }
    driveTick(makeTick(0, 4.0));

    expect(result.current.state.loopCount).toBe(2);
    expect(onTransitionBpm).toHaveBeenCalledWith(120, 4.0, 0);
  });

  it('defers non-looping completion until the final beat visual tick finishes', () => {
    const chords = buildProgressionChords('two-chord-switch', 7, 'sharp', []);
    const onStopMetronome = vi.fn();
    const onScheduleStopAt = vi.fn();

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
        onScheduleStopAt,
        onTransitionBpm: vi.fn(),
      }),
    );

    act(() => result.current.start());
    for (let i = 0; i < 8; i++) {
      const tick = makeTick(i % 4, i * 0.5);
      act(() => result.current.handleScheduleTick(tick));
      act(() => result.current.handleVisualTick(tick));
    }

    // Completion tick arrives from lookahead scheduler ahead of the audio boundary
    const endTick = makeTick(0, 4.0);
    act(() => result.current.handleScheduleTick(endTick));
    expect(onScheduleStopAt).toHaveBeenCalledWith(4.0);
    expect(result.current.state.phase).toBe('playing');
    expect(onStopMetronome).not.toHaveBeenCalled();

    // Display transitions to completed and metronome stops when the audio clock reaches endTick
    act(() => result.current.handleVisualTick(endTick));
    expect(result.current.state.phase).toBe('completed');
    expect(result.current.nextChordItem).toBeNull();
    expect(onStopMetronome).toHaveBeenCalledTimes(1);
  });

  it('discards canceled queued chord transitions on stop() or selectChord()', () => {
    const chords = buildProgressionChords('two-chord-switch', 7, 'sharp', []);

    const { result } = renderHook(() =>
      useChordPractice({
        chords,
        bpm: 120,
        timeSignature: '4/4',
        barsPerChord: 1,
        countInEnabled: false,
        autoStrumEnabled: false,
        strumSpeed: 'medium',
        loopEnabled: true,
        tempoRamp: { enabled: false, stepBpm: 4, everyLoops: 4, targetBpm: 120 },
        onStartMetronome: vi.fn(),
        onStopMetronome: vi.fn(),
        onTransitionBpm: vi.fn(),
      }),
    );

    act(() => result.current.start());
    for (let i = 0; i < 4; i++) {
      const tick = makeTick(i, i * 0.5);
      act(() => result.current.handleScheduleTick(tick));
      act(() => result.current.handleVisualTick(tick));
    }

    // Schedule transition to chord 1 ahead of its visual tick, then stop before it fires
    const switchTick = makeTick(0, 2.0);
    act(() => result.current.handleScheduleTick(switchTick));
    expect(result.current.state.chordIndex).toBe(0);

    act(() => result.current.stop());
    act(() => result.current.handleVisualTick(switchTick));
    expect(result.current.state.phase).toBe('idle');
    expect(result.current.state.chordIndex).toBe(0);

    // Same when selecting chord 0 while a transition to chord 1 is queued
    act(() => result.current.start(0));
    for (let i = 0; i < 4; i++) {
      const tick = makeTick(i, 4.0 + i * 0.5);
      act(() => result.current.handleScheduleTick(tick));
      act(() => result.current.handleVisualTick(tick));
    }
    const switchTick2 = makeTick(0, 6.0);
    act(() => result.current.handleScheduleTick(switchTick2));
    act(() => result.current.selectChord(0));
    act(() => result.current.handleVisualTick(switchTick2));
    expect(result.current.state.chordIndex).toBe(0);
  });

  it('stops audio and restarts metronome on selectChord, restart, barsPerChord change, or progression swap while active', () => {
    const chordsA = buildProgressionChords('two-chord-switch', 7, 'sharp', []);
    const chordsB = buildProgressionChords('pop-1-5-6-4', 0, 'sharp', []);
    const onStartMetronome = vi.fn();

    const { result, rerender } = renderHook(
      ({ chords, barsPerChord }) =>
        useChordPractice({
          chords,
          bpm: 90,
          timeSignature: '4/4',
          barsPerChord,
          countInEnabled: false,
          autoStrumEnabled: true,
          strumSpeed: 'medium',
          loopEnabled: true,
          tempoRamp: { enabled: false, stepBpm: 4, everyLoops: 4, targetBpm: 120 },
          onStartMetronome,
          onStopMetronome: vi.fn(),
          onTransitionBpm: vi.fn(),
        }),
      { initialProps: { chords: chordsA, barsPerChord: 1 as 1 | 2 | 4 } },
    );

    act(() => result.current.start());
    expect(onStartMetronome).toHaveBeenCalledTimes(1);

    // Select chord while active -> stopAll + beatInChord -1 + restart metronome
    act(() => result.current.selectChord(1));
    expect(guitarAudio.stopAll).toHaveBeenCalledTimes(1);
    expect(result.current.state.chordIndex).toBe(1);
    expect(result.current.state.beatInChord).toBe(-1);
    expect(onStartMetronome).toHaveBeenCalledTimes(2);

    // Restart while active -> stopAll + reset to chord 0 + restart metronome
    act(() => result.current.restart());
    expect(guitarAudio.stopAll).toHaveBeenCalledTimes(2);
    expect(result.current.state.chordIndex).toBe(0);
    expect(result.current.state.loopCount).toBe(1);
    expect(result.current.state.changesCount).toBe(0);
    expect(onStartMetronome).toHaveBeenCalledTimes(3);

    // Change barsPerChord while active -> stopAll + updated beatsRemaining + restart metronome
    rerender({ chords: chordsA, barsPerChord: 2 });
    expect(guitarAudio.stopAll).toHaveBeenCalledTimes(3);
    expect(result.current.state.beatsRemainingInChord).toBe(8);
    expect(onStartMetronome).toHaveBeenCalledTimes(4);

    // Change progression while active -> stopAll + restart at chord 0
    rerender({ chords: chordsB, barsPerChord: 2 });
    expect(guitarAudio.stopAll).toHaveBeenCalledTimes(4);
    expect(result.current.state.chordIndex).toBe(0);
    expect(onStartMetronome).toHaveBeenCalledTimes(5);

    // Stop calls guitarAudio.stopAll()
    act(() => result.current.stop());
    expect(guitarAudio.stopAll).toHaveBeenCalledTimes(5);
  });
});
