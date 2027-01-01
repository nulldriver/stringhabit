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
  onTransitionBpm,
}: UseChordPracticeParams) {
  const beatsPerBar = TIME_SIGNATURE_MAP[timeSignature].beats;
  const totalBeatsPerChord = beatsPerBar * barsPerChord;

  const [state, setState] = useState<ChordPracticeState>(() =>
    makeInitialState(beatsPerBar, barsPerChord),
  );
  const stateRef = useRef<ChordPracticeState>(state);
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
  bpmRef.current = bpm;
  beatsPerBarRef.current = beatsPerBar;
  barsPerChordRef.current = barsPerChord;
  countInRef.current = countInEnabled;
  autoStrumRef.current = autoStrumEnabled;
  strumSpeedRef.current = strumSpeed;
  loopEnabledRef.current = loopEnabled;
  tempoRampRef.current = tempoRamp;

  const commit = useCallback((next: ChordPracticeState) => {
    stateRef.current = next;
    setState(next);
  }, []);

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

  const handleMetronomeTick = useCallback(
    (tick: MetronomeTick) => {
      if (tick.isSubdivision) return;

      const list = chordsRef.current;
      const prev = stateRef.current;
      if (list.length === 0 || prev.phase === 'idle' || prev.phase === 'completed') {
        return;
      }

      const bpb = beatsPerBarRef.current;
      const totalBeats = bpb * barsPerChordRef.current;

      if (prev.phase === 'count-in') {
        if (countInRemainingRef.current > 0) {
          countInRemainingRef.current -= 1;
          commit({
            ...prev,
            countInBeat: prev.countInBeat + 1,
          });
          return;
        }

        const startChord = list[prev.chordIndex] ?? list[0];
        triggerChordStrum(startChord, true, tick.time);
        commit({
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
        commit({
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
        commit({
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
          onTransitionBpm(nextBpm, tick.time, tick.stepInBar);
        }

        triggerChordStrum(list[0], true, tick.time);
        commit({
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

      commit({
        ...prev,
        phase: 'completed',
        barInChord: barsPerChordRef.current,
        beatInChord: totalBeats - 1,
        beatsRemainingInChord: 0,
        countInBeat: 0,
      });
      onStopMetronome();
    },
    [commit, onStopMetronome, onTransitionBpm, triggerChordStrum],
  );

  const start = useCallback(
    (startIndex?: number) => {
      const list = chordsRef.current;
      if (list.length === 0) return;

      const idx =
        startIndex !== undefined
          ? Math.max(0, Math.min(list.length - 1, startIndex))
          : stateRef.current.phase === 'completed'
            ? 0
            : Math.min(stateRef.current.chordIndex, list.length - 1);

      const bpb = beatsPerBarRef.current;
      const totalBeats = bpb * barsPerChordRef.current;

      if (countInRef.current) {
        countInRemainingRef.current = bpb;
        commit({
          phase: 'count-in',
          chordIndex: idx,
          barInChord: 1,
          beatInChord: 0,
          beatsRemainingInChord: totalBeats,
          loopCount: stateRef.current.phase === 'completed' ? 1 : stateRef.current.loopCount,
          changesCount: stateRef.current.phase === 'completed' ? 0 : stateRef.current.changesCount,
          countInBeat: 0,
          strumSeq: stateRef.current.strumSeq,
        });
      } else {
        countInRemainingRef.current = 0;
        // First tick will fire immediately on start() and trigger beat 0
        commit({
          phase: 'playing',
          chordIndex: idx,
          barInChord: 1,
          beatInChord: -1,
          beatsRemainingInChord: totalBeats,
          loopCount: stateRef.current.phase === 'completed' ? 1 : stateRef.current.loopCount,
          changesCount: stateRef.current.phase === 'completed' ? 0 : stateRef.current.changesCount,
          countInBeat: 0,
          strumSeq: stateRef.current.strumSeq,
        });
      }

      onStartMetronome();
    },
    [commit, onStartMetronome],
  );

  const stop = useCallback(() => {
    const prev = stateRef.current;
    if (prev.phase === 'idle') return;
    countInRemainingRef.current = 0;
    commit({
      ...prev,
      phase: prev.phase === 'completed' ? 'completed' : 'idle',
      barInChord: 1,
      beatInChord: 0,
      beatsRemainingInChord: beatsPerBarRef.current * barsPerChordRef.current,
      countInBeat: 0,
    });
    guitarAudio.stopAll();
    onStopMetronome();
  }, [commit, onStopMetronome]);

  const toggleRun = useCallback(() => {
    const phase = stateRef.current.phase;
    if (phase === 'playing' || phase === 'count-in') {
      stop();
    } else {
      start();
    }
  }, [start, stop]);

  const restart = useCallback(() => {
    const prev = stateRef.current;
    const isActive = prev.phase === 'playing' || prev.phase === 'count-in';
    const bpb = beatsPerBarRef.current;
    const totalBeats = bpb * barsPerChordRef.current;
    commit({
      ...makeInitialState(bpb, barsPerChordRef.current),
      strumSeq: prev.strumSeq,
    });
    if (isActive) {
      start(0);
    } else {
      commit({
        phase: 'idle',
        chordIndex: 0,
        barInChord: 1,
        beatInChord: 0,
        beatsRemainingInChord: totalBeats,
        loopCount: 1,
        changesCount: 0,
        countInBeat: 0,
        strumSeq: prev.strumSeq,
      });
    }
  }, [commit, start]);

  const selectChord = useCallback(
    (index: number) => {
      const list = chordsRef.current;
      if (list.length === 0) return;
      const clamped = ((index % list.length) + list.length) % list.length;
      const totalBeats = beatsPerBarRef.current * barsPerChordRef.current;
      const prev = stateRef.current;
      const isActive = prev.phase === 'playing' || prev.phase === 'count-in';

      if (isActive) {
        guitarAudio.stopAll();
        countInRemainingRef.current = 0;
        commit({
          ...prev,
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

      commit({
        ...prev,
        chordIndex: clamped,
        barInChord: 1,
        beatInChord: 0,
        beatsRemainingInChord: totalBeats,
      });
    },
    [commit, onStartMetronome],
  );

  const nextChord = useCallback(() => {
    selectChord(stateRef.current.chordIndex + 1);
  }, [selectChord]);

  const prevChord = useCallback(() => {
    selectChord(stateRef.current.chordIndex - 1);
  }, [selectChord]);

  const progressionKey = chords.map((c) => `${c.id}:${c.voicing.id}`).join('|');
  const prevProgressionKeyRef = useRef(progressionKey);
  const prevTimingKeyRef = useRef(`${beatsPerBar}:${barsPerChord}`);

  // Reset or restart cleanly when the progression changes
  useEffect(() => {
    const changed = prevProgressionKeyRef.current !== progressionKey;
    prevProgressionKeyRef.current = progressionKey;
    if (!changed) return;

    const prev = stateRef.current;
    if (chords.length === 0) return;

    if (prev.phase === 'playing' || prev.phase === 'count-in') {
      guitarAudio.stopAll();
      start(0);
      return;
    }

    commit({
      ...prev,
      chordIndex: 0,
      barInChord: 1,
      beatInChord: 0,
      beatsRemainingInChord: beatsPerBarRef.current * barsPerChordRef.current,
    });
  }, [progressionKey, chords.length, commit, start]);

  // Update timing counters and resync metronome when time signature or barsPerChord changes
  useEffect(() => {
    const timingKey = `${beatsPerBar}:${barsPerChord}`;
    const changed = prevTimingKeyRef.current !== timingKey;
    prevTimingKeyRef.current = timingKey;
    if (!changed) return;

    const prev = stateRef.current;
    if (prev.phase === 'idle' || prev.phase === 'completed') {
      commit({
        ...prev,
        barInChord: 1,
        beatInChord: 0,
        beatsRemainingInChord: totalBeatsPerChord,
      });
      return;
    }

    guitarAudio.stopAll();
    const stayingInCountIn = prev.phase === 'count-in' && countInRef.current;
    countInRemainingRef.current = stayingInCountIn ? beatsPerBar : 0;
    commit({
      ...prev,
      phase: stayingInCountIn ? 'count-in' : 'playing',
      barInChord: 1,
      beatInChord: stayingInCountIn ? 0 : -1,
      beatsRemainingInChord: totalBeatsPerChord,
      countInBeat: 0,
    });
    onStartMetronome();
  }, [beatsPerBar, barsPerChord, totalBeatsPerChord, commit, onStartMetronome]);

  // Pause safely when tab loses visibility
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (!document.hidden) return;
      const phase = stateRef.current.phase;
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
    handleMetronomeTick,
  };
}
