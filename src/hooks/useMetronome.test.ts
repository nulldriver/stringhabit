import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { guitarAudio } from '../engine/audio';
import { useMetronome } from './useMetronome';

vi.mock('../engine/audio', () => ({
  guitarAudio: {
    ensureClockContext: vi.fn(),
    scheduleMetronomeClick: vi.fn(),
    cancelScheduledClicks: vi.fn(),
  },
}));

describe('useMetronome', () => {
  let currentTime = 0;
  let rafCallbacks = new Map<number, FrameRequestCallback>();
  let nextRafId = 1;

  beforeEach(() => {
    vi.useFakeTimers();
    currentTime = 0;
    rafCallbacks = new Map();
    nextRafId = 1;

    vi.mocked(guitarAudio.ensureClockContext).mockImplementation(
      () => ({ currentTime }) as AudioContext,
    );
    vi.mocked(guitarAudio.scheduleMetronomeClick).mockClear();
    vi.mocked(guitarAudio.cancelScheduledClicks).mockClear();

    vi.stubGlobal('requestAnimationFrame', (cb: FrameRequestCallback) => {
      const id = nextRafId++;
      rafCallbacks.set(id, cb);
      return id;
    });
    vi.stubGlobal('cancelAnimationFrame', (id: number) => {
      rafCallbacks.delete(id);
    });
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  const flushRaf = () => {
    const callbacks = Array.from(rafCallbacks.values());
    rafCallbacks.clear();
    for (const cb of callbacks) {
      cb(currentTime * 1000);
    }
  };

  it('does not accumulate duplicate requestAnimationFrame loops when restartWithBpm runs inside onVisualTick', () => {
    let restarted = false;
    const onBpmChange = vi.fn();

    const { result } = renderHook(() =>
      useMetronome({
        bpm: 120,
        timeSignature: '4/4',
        subdivision: 1,
        accentBeat1: true,
        onBpmChange,
        onVisualTick: () => {
          if (!restarted) {
            restarted = true;
            result.current.restartWithBpm(176);
          }
        },
      }),
    );

    act(() => {
      result.current.start();
    });
    expect(rafCallbacks.size).toBe(1);

    // Advance past first scheduled click (+0.04s)
    act(() => {
      vi.advanceTimersByTime(30);
      currentTime = 0.05;
      flushRaf();
    });

    expect(restarted).toBe(true);
    expect(onBpmChange).toHaveBeenCalledWith(176);
    // Only the new session's RAF loop should remain scheduled
    expect(rafCallbacks.size).toBe(1);

    // Subsequent frames must continue with a single RAF loop
    act(() => {
      currentTime = 0.12;
      flushRaf();
    });
    expect(rafCallbacks.size).toBe(1);
  });

  it('updates BPM seamlessly via setBpm without scheduling an extra immediate click', () => {
    const onBpmChange = vi.fn();

    const { result } = renderHook(() =>
      useMetronome({
        bpm: 120, // 0.5s per beat
        timeSignature: '4/4',
        subdivision: 1,
        accentBeat1: true,
        onBpmChange,
      }),
    );

    act(() => {
      result.current.start();
    });
    act(() => {
      vi.advanceTimersByTime(30);
    });
    const scheduledBefore = vi.mocked(guitarAudio.scheduleMetronomeClick).mock.calls.length;
    expect(scheduledBefore).toBeGreaterThan(0);

    act(() => {
      result.current.setBpm(180);
    });
    expect(onBpmChange).toHaveBeenCalledWith(180);
    expect(vi.mocked(guitarAudio.scheduleMetronomeClick).mock.calls.length).toBe(scheduledBefore);
  });

  it('cancels pending scheduled clicks when stopping or restarting', () => {
    const { result } = renderHook(() =>
      useMetronome({
        bpm: 120,
        timeSignature: '4/4',
        subdivision: 1,
        accentBeat1: true,
        onBpmChange: vi.fn(),
      }),
    );

    act(() => {
      result.current.start();
    });
    const callsAfterStart = vi.mocked(guitarAudio.cancelScheduledClicks).mock.calls.length;

    act(() => {
      result.current.stop();
    });
    expect(vi.mocked(guitarAudio.cancelScheduledClicks).mock.calls.length).toBeGreaterThan(
      callsAfterStart,
    );
  });

  it('rebases the next beat interval on transitionBpmAt without firing an immediate click', () => {
    const onBpmChange = vi.fn();
    const { result } = renderHook(() =>
      useMetronome({
        bpm: 110,
        timeSignature: '4/4',
        subdivision: 1,
        accentBeat1: true,
        onBpmChange,
      }),
    );

    act(() => {
      result.current.start();
      vi.advanceTimersByTime(25);
    });
    const calls = vi.mocked(guitarAudio.scheduleMetronomeClick).mock.calls;
    expect(calls.length).toBeGreaterThan(0);
    const boundaryTime = calls[0][0] as number;

    vi.mocked(guitarAudio.scheduleMetronomeClick).mockClear();
    vi.mocked(guitarAudio.cancelScheduledClicks).mockClear();

    act(() => {
      result.current.transitionBpmAt(176, boundaryTime, 0);
      currentTime = boundaryTime + 0.005;
      vi.advanceTimersByTime(25);
    });

    // No immediate duplicate click right after the boundary
    expect(onBpmChange).toHaveBeenCalledWith(176);
    expect(guitarAudio.cancelScheduledClicks).toHaveBeenCalledWith(boundaryTime);
    expect(vi.mocked(guitarAudio.scheduleMetronomeClick).mock.calls).toHaveLength(0);

    // Once the lookahead window reaches boundaryTime + 60/176 (~341 ms), the next beat schedules accurately
    act(() => {
      currentTime = boundaryTime + 0.25;
      vi.advanceTimersByTime(25);
    });
    const nextCalls = vi.mocked(guitarAudio.scheduleMetronomeClick).mock.calls;
    expect(nextCalls.length).toBeGreaterThan(0);
    const expectedNextTime = boundaryTime + 60 / 176;
    expect(nextCalls[0][0] as number).toBeCloseTo(expectedNextTime, 3);
  });

  it('suppresses overdue visual ticks after a paused frame burst', () => {
    const onVisualTick = vi.fn();
    const { result } = renderHook(() =>
      useMetronome({
        bpm: 120,
        timeSignature: '4/4',
        subdivision: 1,
        accentBeat1: true,
        onBpmChange: vi.fn(),
        onVisualTick,
      }),
    );

    act(() => {
      result.current.start();
      vi.advanceTimersByTime(25);
    });

    // Jump clock forward by 1 second so queued clicks are overdue (> 0.15s)
    act(() => {
      currentTime = 1.05;
      flushRaf();
    });

    expect(onVisualTick).not.toHaveBeenCalled();
  });

  it('prunes queued old-tempo ticks in place when transitionBpmAt runs mid-frame', () => {
    const receivedTicks: number[] = [];
    let transitioned = false;

    const { result } = renderHook(() =>
      useMetronome({
        bpm: 240, // 0.25s per beat -> two ticks fit near the boundary
        timeSignature: '4/4',
        subdivision: 3, // ~83ms per step -> 2 steps queued inside 100ms lookahead
        accentBeat1: true,
        onBpmChange: vi.fn(),
        onVisualTick: (tick) => {
          receivedTicks.push(tick.stepInBar);
          if (!transitioned) {
            transitioned = true;
            result.current.transitionBpmAt(180, tick.time, tick.stepInBar);
          }
        },
      }),
    );

    act(() => {
      result.current.start();
      // Schedule first step (0.04s), then advance clock so second step (~0.123s) is also queued
      vi.advanceTimersByTime(25);
      currentTime = 0.04;
      vi.advanceTimersByTime(25);
    });
    expect(vi.mocked(guitarAudio.scheduleMetronomeClick).mock.calls.length).toBeGreaterThanOrEqual(
      2,
    );

    // Delayed frame makes both queued ticks due simultaneously (both <= 0.15s overdue)
    act(() => {
      currentTime = 0.14;
      flushRaf();
    });

    expect(transitioned).toBe(true);
    expect(receivedTicks).toEqual([0]);
  });

  it('preserves transitionBpmAt rebase when called from onScheduleTick and delivers tick 0 visually', () => {
    const onVisualTick = vi.fn();
    let ramped = false;
    let firstClickTime = 0;

    const { result } = renderHook(() =>
      useMetronome({
        bpm: 80, // 0.75s per beat
        timeSignature: '4/4',
        subdivision: 1,
        accentBeat1: true,
        onBpmChange: vi.fn(),
        onScheduleTick: (tick) => {
          if (!ramped) {
            ramped = true;
            firstClickTime = tick.time;
            result.current.transitionBpmAt(120, tick.time, tick.stepInBar);
          }
        },
        onVisualTick,
      }),
    );

    act(() => {
      result.current.start();
      vi.advanceTimersByTime(25);
    });

    expect(ramped).toBe(true);
    expect(vi.mocked(guitarAudio.scheduleMetronomeClick).mock.calls).toHaveLength(1);

    // Flush tick 0 visually when the audio clock reaches firstClickTime (within 150ms overdue window)
    act(() => {
      currentTime = firstClickTime + 0.01;
      flushRaf();
    });
    expect(onVisualTick).toHaveBeenCalledTimes(1);
    expect(onVisualTick.mock.calls[0][0].stepInBar).toBe(0);

    // Advance audio clock so the next beat at 120 BPM (firstClickTime + 0.5s) enters the 100ms lookahead
    act(() => {
      currentTime = firstClickTime + 0.45;
      vi.advanceTimersByTime(25);
    });

    // Next click must be scheduled at +0.5s (120 BPM), NOT +1.0s
    const clickCalls = vi.mocked(guitarAudio.scheduleMetronomeClick).mock.calls;
    expect(clickCalls).toHaveLength(2);
    expect(clickCalls[1][0] as number).toBeCloseTo(firstClickTime + 0.5, 3);
  });

  it('recovers from a long main-thread stall without scheduling a burst of overdue clicks', () => {
    const onScheduleTick = vi.fn();
    const { result } = renderHook(() =>
      useMetronome({
        bpm: 120, // 0.5s per beat
        timeSignature: '4/4',
        subdivision: 1,
        accentBeat1: true,
        onBpmChange: vi.fn(),
        onScheduleTick,
      }),
    );

    act(() => {
      result.current.start();
      // Simulate a 3-second stall before the scheduler interval runs
      currentTime = 3.0;
      vi.advanceTimersByTime(25);
    });

    const clickCalls = vi.mocked(guitarAudio.scheduleMetronomeClick).mock.calls;
    expect(clickCalls).toHaveLength(1);
    expect(onScheduleTick).toHaveBeenCalledTimes(1);
    expect(clickCalls[0][0] as number).toBeCloseTo(3.04, 3);
  });

  it('stops cleanly at scheduleStopAt boundary without clicking or flashing Beat 1', () => {
    const onVisualTick = vi.fn();
    let stopBoundary = -1;

    const { result } = renderHook(() =>
      useMetronome({
        bpm: 220,
        timeSignature: '4/4',
        subdivision: 3, // ~91ms/step so lookahead would normally schedule a 2nd step in the same loop
        accentBeat1: true,
        onBpmChange: vi.fn(),
        onScheduleTick: (tick) => {
          stopBoundary = tick.time;
          result.current.scheduleStopAt(tick.time);
        },
        onVisualTick,
      }),
    );

    act(() => {
      result.current.start();
      // Advance clock slightly so a 2nd triplet step falls inside the same 100ms lookahead pass
      currentTime = 0.04;
      vi.advanceTimersByTime(25);
    });

    expect(stopBoundary).toBeCloseTo(0.04, 3);
    expect(guitarAudio.cancelScheduledClicks).toHaveBeenCalledWith(stopBoundary - 0.001);
    // Metronome remains running until the audio clock reaches the boundary
    expect(result.current.isRunning).toBe(true);

    // No additional clicks scheduled even if time advances while waiting for the boundary frame
    act(() => {
      currentTime = stopBoundary + 0.2;
      vi.advanceTimersByTime(50);
    });
    expect(vi.mocked(guitarAudio.scheduleMetronomeClick).mock.calls).toHaveLength(1);

    // Boundary visual tick still delivers even if overdue (> 150ms), without updating activeBeatIndex
    act(() => {
      flushRaf();
    });
    expect(onVisualTick).toHaveBeenCalledTimes(1);
    expect(result.current.activeBeatIndex).toBe(-1);
    expect(result.current.isRunning).toBe(false);
  });
});
