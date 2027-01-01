import { useCallback, useEffect, useRef, useState } from 'react';
import { TIME_SIGNATURE_MAP, type StrumSpeed, type TimeSignatureId } from '../data/presets';
import { guitarAudio } from '../engine/audio';
import type { ProgressionChord, TempoRampConfig } from '../engine/chords';
import type { MetronomeTick } from './useMetronome';

export type ChordPracticePhase = 'idle' | 'count-in' | 'playing' | 'completed';

export interface ChordPracticeState {
  readonly phase: ChordPracticePhase;
  readonly chordIndex: number;
  readonly barInChord: number;
  readonly beatInChord: number;
  readonly beatsRemainingInChord: number;
  readonly loopCount: number;
  readonly changesCount: number;
  readonly countInBeat: number;
  readonly strumSeq: number;
}

export interface UseChordPracticeParams {
  readonly chords: readonly ProgressionChord[];
  readonly bpm: number;
  readonly timeSignature: TimeSignatureId;
  readonly barsPerChord: 1 | 2 | 4;
  readonly countInEnabled: boolean;
  readonly autoStrumEnabled: boolean;
  readonly strumSpeed: StrumSpeed;
  readonly loopEnabled: boolean;
  readonly tempoRamp: TempoRampConfig;
  readonly onStartMetronome: () => void;
  readonly onStopMetronome: () => void;
  readonly onScheduleStopAt?: (boundaryTime: number) => void;
  readonly onTransitionBpm: (
    nextBpm: number,
    boundaryTime: number,
    boundaryStepInBar: number,
  ) => void;
}

function makeInitialState(beatsPerBar: number, barsPerChord: number): ChordPracticeState {
  return {
    phase: 'idle',
    chordIndex: 0,
    barInChord: 1,
    beatInChord: 0,
    beatsRemainingInChord: beatsPerBar * barsPerChord,
    loopCount: 1,
    changesCount: 0,
    countInBeat: 0,
    strumSeq: 0,
  };
}

export function useChordPractice({
  chords,
  bpm,
  timeSignature,
  barsPerChord,
  countInEnabled,
  autoStrumEnabled,
  strumSpeed,
  loopEnabled,
  tempoRamp,
  onStartMetronome,
  onStopMetronome,
  onScheduleStopAt,
  onTransitionBpm,
}: UseChordPracticeParams) {
  const beatsPerBar = TIME_SIGNATURE_MAP[timeSignature].beats;
  const totalBeatsPerChord = beatsPerBar * barsPerChord;
  const progressionKey = chords.map((c) => `${c.id}:${c.voicing.id}`).join('|');
  const timingKey = `${beatsPerBar}:${barsPerChord}`;

  const [state, setState] = useState<ChordPracticeState>(() =>
    makeInitialState(beatsPerBar, barsPerChord),
  );
  const displayStateRef = useRef<ChordPracticeState>(state);
  const scheduledStateRef = useRef<ChordPracticeState>(state);
  const sessionIdRef = useRef(0);
  const completionPendingRef = useRef(false);
  const pendingDisplayQueueRef = useRef<
    Array<{
      readonly sessionId: number;
      readonly time: number;
      readonly state: ChordPracticeState;
      readonly stopMetronome?: boolean;
    }>
  >([]);
  const latestProgressionKeyRef = useRef(progressionKey);
  const latestTimingKeyRef = useRef(timingKey);
  const prevProgressionKeyRef = useRef(progressionKey);
  const prevTimingKeyRef = useRef(timingKey);
  const chordsRef = useRef(chords);
  const bpmRef = useRef(bpm);
  const beatsPerBarRef = useRef(beatsPerBar);
  const barsPerChordRef = useRef(barsPerChord);
  const countInRef = useRef(countInEnabled);
  const autoStrumRef = useRef(autoStrumEnabled);
  const strumSpeedRef = useRef(strumSpeed);
  const loopEnabledRef = useRef(loopEnabled);
  const tempoRampRef = useRef(tempoRamp);
  const countInRemainingRef = useRef(0);

  chordsRef.current = chords;
  latestProgressionKeyRef.current = progressionKey;
  latestTimingKeyRef.current = timingKey;
  bpmRef.current = bpm;
  beatsPerBarRef.current = beatsPerBar;
  barsPerChordRef.current = barsPerChord;
  countInRef.current = countInEnabled;
  autoStrumRef.current = autoStrumEnabled;
  strumSpeedRef.current = strumSpeed;
  loopEnabledRef.current = loopEnabled;
  tempoRampRef.current = tempoRamp;

  const commitDisplay = useCallback((next: ChordPracticeState) => {
    displayStateRef.current = next;
    setState(next);
  }, []);

  const commitImmediate = useCallback(
    (next: ChordPracticeState) => {
      sessionIdRef.current += 1;
      completionPendingRef.current = false;
      pendingDisplayQueueRef.current = [];
      scheduledStateRef.current = next;
      commitDisplay(next);
    },
    [commitDisplay],
  );

  const scheduleState = useCallback(
    (time: number, next: ChordPracticeState, stopMetronome = false) => {
      if (!stopMetronome) {
        scheduledStateRef.current = next;
      }
      pendingDisplayQueueRef.current.push({
        sessionId: sessionIdRef.current,
        time,
        state: next,
        stopMetronome,
      });
    },
    [],
  );

  const triggerChordStrum = useCallback(
    (chord: ProgressionChord | undefined, accent = true, startTime?: number) => {
      if (!chord || !autoStrumRef.current) return;
      const freqs = chord.voicing.notes.map((n) => n.freq);
      const beatSec = 60 / Math.max(40, bpmRef.current);
      const duration = Math.min(2.6, Math.max(0.8, beatSec * beatsPerBarRef.current * 0.95));
      guitarAudio.strum(freqs, {
        speed: strumSpeedRef.current,
        duration,
        gainMultiplier: accent ? 1 : 0.72,
        startTime,
      });
    },
    [],
  );

  const handleScheduleTick = useCallback(
    (tick: MetronomeTick) => {
      if (
        tick.isSubdivision ||
        completionPendingRef.current ||
        prevProgressionKeyRef.current !== latestProgressionKeyRef.current ||
        prevTimingKeyRef.current !== latestTimingKeyRef.current
      ) {
        return;
      }

      const list = chordsRef.current;
      const prev = scheduledStateRef.current;
      if (list.length === 0 || prev.phase === 'idle' || prev.phase === 'completed') {
        return;
      }

      const bpb = beatsPerBarRef.current;
      const totalBeats = bpb * barsPerChordRef.current;

      if (prev.phase === 'count-in') {
        if (countInRemainingRef.current > 0) {
          countInRemainingRef.current -= 1;
          scheduleState(tick.time, {
            ...prev,
            countInBeat: prev.countInBeat + 1,
          });
          return;
        }

        const startChord = list[prev.chordIndex] ?? list[0];
        triggerChordStrum(startChord, true, tick.time);
        scheduleState(tick.time, {
          ...prev,
          phase: 'playing',
          barInChord: 1,
          beatInChord: 0,
          beatsRemainingInChord: totalBeats,
          countInBeat: 0,
          strumSeq: prev.strumSeq + 1,
        });
        return;
      }

      // phase === 'playing'
      const nextBeat = prev.beatInChord + 1;
      if (nextBeat < totalBeats) {
        const nextBar = Math.floor(nextBeat / bpb) + 1;
        const isNewBarDownbeat = nextBeat % bpb === 0;
        if (isNewBarDownbeat) {
          triggerChordStrum(list[prev.chordIndex], nextBeat === 0, tick.time);
        }
        scheduleState(tick.time, {
          ...prev,
          barInChord: nextBar,
          beatInChord: nextBeat,
          beatsRemainingInChord: totalBeats - nextBeat,
          strumSeq: isNewBarDownbeat ? prev.strumSeq + 1 : prev.strumSeq,
        });
        return;
      }

      // Transition to the next chord in the progression
      const nextIndex = prev.chordIndex + 1;
      if (nextIndex < list.length) {
        triggerChordStrum(list[nextIndex], true, tick.time);
        scheduleState(tick.time, {
          ...prev,
          chordIndex: nextIndex,
          barInChord: 1,
          beatInChord: 0,
          beatsRemainingInChord: totalBeats,
          changesCount: prev.changesCount + 1,
          strumSeq: prev.strumSeq + 1,
        });
        return;
      }

      // Completed a full loop of the progression
      if (loopEnabledRef.current) {
        const completedLoops = prev.loopCount;
        const ramp = tempoRampRef.current;
        if (
          ramp.enabled &&
          completedLoops % ramp.everyLoops === 0 &&
          bpmRef.current < ramp.targetBpm
        ) {
          const nextBpm = Math.min(ramp.targetBpm, bpmRef.current + ramp.stepBpm);
          bpmRef.current = nextBpm;
          onTransitionBpm(nextBpm, tick.time, tick.stepInBar);
        }

        triggerChordStrum(list[0], true, tick.time);
        scheduleState(tick.time, {
          ...prev,
          chordIndex: 0,
          barInChord: 1,
          beatInChord: 0,
          beatsRemainingInChord: totalBeats,
          loopCount: prev.loopCount + 1,
          changesCount: prev.changesCount + 1,
          strumSeq: prev.strumSeq + 1,
        });
        return;
      }

      completionPendingRef.current = true;
      const completedState: ChordPracticeState = {
        ...prev,
        phase: 'completed',
        barInChord: barsPerChordRef.current,
        beatInChord: totalBeats - 1,
        beatsRemainingInChord: 0,
        countInBeat: 0,
      };
      scheduleState(tick.time, completedState, true);
      onScheduleStopAt?.(tick.time);
    },
    [onScheduleStopAt, onTransitionBpm, scheduleState, triggerChordStrum],
  );

  const handleVisualTick = useCallback(
    (tick: MetronomeTick) => {
      if (
        scheduledStateRef.current.phase === 'idle' ||
        prevProgressionKeyRef.current !== latestProgressionKeyRef.current ||
        prevTimingKeyRef.current !== latestTimingKeyRef.current
      ) {
        return;
      }
      const queue = pendingDisplayQueueRef.current;
      let latest: (typeof queue)[number] | null = null;
      while (queue.length > 0 && queue[0].time <= tick.time + 0.0005) {
        const entry = queue.shift()!;
        if (entry.sessionId === sessionIdRef.current) {
          latest = entry;
        }
      }
      if (!latest) return;

      if (latest.stopMetronome) {
        completionPendingRef.current = false;
        scheduledStateRef.current = latest.state;
        commitDisplay(latest.state);
        onStopMetronome();
        return;
      }
      commitDisplay(latest.state);
    },
    [commitDisplay, onStopMetronome],
  );

  const start = useCallback(
    (startIndex?: number, resetStats = false) => {
      const list = chordsRef.current;
      if (list.length === 0) return;

      const scheduledPrev = scheduledStateRef.current;
      const displayPrev = displayStateRef.current;
      const shouldResetStats = resetStats || scheduledPrev.phase === 'completed';

      const idx =
        startIndex !== undefined
          ? Math.max(0, Math.min(list.length - 1, startIndex))
          : scheduledPrev.phase === 'completed'
            ? 0
            : Math.min(displayPrev.chordIndex, list.length - 1);

      const bpb = beatsPerBarRef.current;
      const totalBeats = bpb * barsPerChordRef.current;

      if (countInRef.current) {
        countInRemainingRef.current = bpb;
        commitImmediate({
          phase: 'count-in',
          chordIndex: idx,
          barInChord: 1,
          beatInChord: 0,
          beatsRemainingInChord: totalBeats,
          loopCount: shouldResetStats ? 1 : displayPrev.loopCount,
          changesCount: shouldResetStats ? 0 : displayPrev.changesCount,
          countInBeat: 0,
          strumSeq: displayPrev.strumSeq,
        });
      } else {
        countInRemainingRef.current = 0;
        // First tick will fire immediately on start() and trigger beat 0
        commitImmediate({
          phase: 'playing',
          chordIndex: idx,
          barInChord: 1,
          beatInChord: -1,
          beatsRemainingInChord: totalBeats,
          loopCount: shouldResetStats ? 1 : displayPrev.loopCount,
          changesCount: shouldResetStats ? 0 : displayPrev.changesCount,
          countInBeat: 0,
          strumSeq: displayPrev.strumSeq,
        });
      }

      onStartMetronome();
    },
    [commitImmediate, onStartMetronome],
  );

  const stop = useCallback(() => {
    const scheduledPrev = scheduledStateRef.current;
    if (scheduledPrev.phase === 'idle') return;
    const displayPrev = displayStateRef.current;
    countInRemainingRef.current = 0;
    commitImmediate({
      ...displayPrev,
      phase: scheduledPrev.phase === 'completed' ? 'completed' : 'idle',
      barInChord: 1,
      beatInChord: 0,
      beatsRemainingInChord: beatsPerBarRef.current * barsPerChordRef.current,
      countInBeat: 0,
    });
    guitarAudio.stopAll();
    onStopMetronome();
  }, [commitImmediate, onStopMetronome]);

  const toggleRun = useCallback(() => {
    const phase = scheduledStateRef.current.phase;
    if (phase === 'playing' || phase === 'count-in') {
      stop();
    } else {
      start();
    }
  }, [start, stop]);

  const restart = useCallback(() => {
    const scheduledPrev = scheduledStateRef.current;
    const displayPrev = displayStateRef.current;
    const isActive = scheduledPrev.phase === 'playing' || scheduledPrev.phase === 'count-in';
    const bpb = beatsPerBarRef.current;
    guitarAudio.stopAll();
    commitImmediate({
      ...makeInitialState(bpb, barsPerChordRef.current),
      strumSeq: displayPrev.strumSeq,
    });
    if (isActive) {
      start(0, true);
    }
  }, [commitImmediate, start]);

  const selectChord = useCallback(
    (index: number) => {
      const list = chordsRef.current;
      if (list.length === 0) return;
      const clamped = ((index % list.length) + list.length) % list.length;
      const totalBeats = beatsPerBarRef.current * barsPerChordRef.current;
      const scheduledPrev = scheduledStateRef.current;
      const displayPrev = displayStateRef.current;
      const isActive = scheduledPrev.phase === 'playing' || scheduledPrev.phase === 'count-in';

      if (isActive) {
        guitarAudio.stopAll();
        countInRemainingRef.current = 0;
        commitImmediate({
          ...displayPrev,
          phase: 'playing',
          chordIndex: clamped,
          barInChord: 1,
          beatInChord: -1,
          beatsRemainingInChord: totalBeats,
          countInBeat: 0,
        });
        onStartMetronome();
        return;
      }

      commitImmediate({
        ...displayPrev,
        chordIndex: clamped,
        barInChord: 1,
        beatInChord: 0,
        beatsRemainingInChord: totalBeats,
      });
    },
    [commitImmediate, onStartMetronome],
  );

  const nextChord = useCallback(() => {
    selectChord(displayStateRef.current.chordIndex + 1);
  }, [selectChord]);

  const prevChord = useCallback(() => {
    selectChord(displayStateRef.current.chordIndex - 1);
  }, [selectChord]);

  // Reset or restart cleanly when the progression changes
  useEffect(() => {
    const changed = prevProgressionKeyRef.current !== progressionKey;
    prevProgressionKeyRef.current = progressionKey;
    if (!changed) return;

    const prev = scheduledStateRef.current;
    if (chords.length === 0) return;

    if (prev.phase === 'playing' || prev.phase === 'count-in') {
      guitarAudio.stopAll();
      start(0, true);
      return;
    }

    commitImmediate({
      ...makeInitialState(beatsPerBarRef.current, barsPerChordRef.current),
      strumSeq: prev.strumSeq,
    });
  }, [progressionKey, chords.length, commitImmediate, start]);

  // Update timing counters and resync metronome when time signature or barsPerChord changes
  useEffect(() => {
    const changed = prevTimingKeyRef.current !== timingKey;
    prevTimingKeyRef.current = timingKey;
    if (!changed) return;

    const scheduledPrev = scheduledStateRef.current;
    const displayPrev = displayStateRef.current;
    if (scheduledPrev.phase === 'idle' || scheduledPrev.phase === 'completed') {
      commitImmediate({
        ...displayPrev,
        phase: scheduledPrev.phase,
        barInChord: 1,
        beatInChord: 0,
        beatsRemainingInChord: totalBeatsPerChord,
      });
      return;
    }

    guitarAudio.stopAll();
    const stayingInCountIn = scheduledPrev.phase === 'count-in' && countInRef.current;
    countInRemainingRef.current = stayingInCountIn ? beatsPerBar : 0;
    commitImmediate({
      ...displayPrev,
      phase: stayingInCountIn ? 'count-in' : 'playing',
      barInChord: 1,
      beatInChord: stayingInCountIn ? 0 : -1,
      beatsRemainingInChord: totalBeatsPerChord,
      countInBeat: 0,
    });
    onStartMetronome();
  }, [beatsPerBar, barsPerChord, timingKey, totalBeatsPerChord, commitImmediate, onStartMetronome]);

  // Pause safely when tab loses visibility
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) return;
      const phase = scheduledStateRef.current.phase;
      if (phase === 'playing' || phase === 'count-in') {
        stop();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [stop]);

  const safeIndex = chords.length > 0 ? Math.min(state.chordIndex, chords.length - 1) : 0;
  const currentChord = chords[safeIndex] ?? null;
  const hasNextChord = chords.length > 1 && (loopEnabled || safeIndex < chords.length - 1);
  const nextChordItem = hasNextChord ? chords[(safeIndex + 1) % chords.length] : null;

  return {
    state: {
      ...state,
      chordIndex: safeIndex,
    },
    totalBeatsPerChord,
    currentChord,
    nextChordItem,
    isActive: state.phase === 'playing' || state.phase === 'count-in',
    start,
    stop,
    toggleRun,
    restart,
    selectChord,
    nextChord,
    prevChord,
    handleScheduleTick,
    handleVisualTick,
  };
}
