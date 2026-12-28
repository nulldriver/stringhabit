import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { TIME_SIGNATURE_MAP, type SubdivisionValue, type TimeSignatureId } from '../data/presets';
import { guitarAudio } from '../engine/audio';
import {
  compileFreePracticeSegment,
  type FreePracticeConfig,
  type PatternNote,
} from '../engine/patterns';
import type { AccidentalStyle, FretNote } from '../engine/theory';
import type { MetronomeTick } from './useMetronome';
import type { RoutinePhase } from './usePracticeRoutine';

export interface FreePracticeState {
  readonly phase: RoutinePhase;
  readonly noteIndex: number;
  readonly loopCount: number;
  readonly countInBeat: number;
  readonly countInRemainingSteps: number;
  readonly activeNote: PatternNote | null;
  readonly inspectedNote: FretNote | null;
  readonly pluckedStringNumber: number | null;
  readonly pluckSeq: number;
}

interface UseFreePracticeParams {
  readonly config: FreePracticeConfig;
  readonly bpm: number;
  readonly accidentalStyle: AccidentalStyle;
  readonly timeSignature: TimeSignatureId;
  readonly subdivision: SubdivisionValue;
  readonly countInEnabled: boolean;
  readonly guideToneEnabled: boolean;
  readonly loopEnabled: boolean;
  readonly onStartMetronome: () => void;
  readonly onStopMetronome: () => void;
}

const INITIAL_STATE: FreePracticeState = {
  phase: 'idle',
  noteIndex: -1,
  loopCount: 1,
  countInBeat: 0,
  countInRemainingSteps: 0,
  activeNote: null,
  inspectedNote: null,
  pluckedStringNumber: null,
  pluckSeq: 0,
};

export function useFreePractice({
  config,
  bpm,
  accidentalStyle,
  timeSignature,
  subdivision,
  countInEnabled,
  guideToneEnabled,
  loopEnabled,
  onStartMetronome,
  onStopMetronome,
}: UseFreePracticeParams) {
  const segment = useMemo(
    () => compileFreePracticeSegment(config, accidentalStyle),
    [config, accidentalStyle],
  );

  const [state, setState] = useState<FreePracticeState>(INITIAL_STATE);
  const stateRef = useRef<FreePracticeState>(INITIAL_STATE);
  const segmentRef = useRef(segment);
  const bpmRef = useRef(bpm);
  const timeSigRef = useRef(timeSignature);
  const subdivRef = useRef(subdivision);
  const countInRef = useRef(countInEnabled);
  const guideToneRef = useRef(guideToneEnabled);
  const loopEnabledRef = useRef(loopEnabled);

  segmentRef.current = segment;
  bpmRef.current = bpm;
  timeSigRef.current = timeSignature;
  subdivRef.current = subdivision;
  countInRef.current = countInEnabled;
  guideToneRef.current = guideToneEnabled;
  loopEnabledRef.current = loopEnabled;

  const commit = useCallback((next: FreePracticeState) => {
    stateRef.current = next;
    setState(next);
  }, []);

  const maybePlayGuideTone = useCallback((note: PatternNote) => {
    if (!guideToneRef.current) return;
    const safeBpm = Math.max(40, bpmRef.current);
    const dur = Math.min(0.6, (60 / safeBpm / Math.max(1, subdivRef.current)) * 1.4);
    guitarAudio.pluck(note.freq, dur);
  }, []);

  const emitNote = useCallback(
    (
      prev: FreePracticeState,
      noteIndex: number,
      note: PatternNote,
      loopCount: number,
    ): FreePracticeState => {
      maybePlayGuideTone(note);
      return {
        phase: 'playing',
        noteIndex,
        loopCount,
        countInBeat: 0,
        countInRemainingSteps: 0,
        activeNote: note,
        inspectedNote: null,
        pluckedStringNumber: note.stringNumber,
        pluckSeq: prev.pluckSeq + 1,
      };
    },
    [maybePlayGuideTone],
  );

  const handleMetronomeTick = useCallback(
    (tick: MetronomeTick) => {
      const currentSeg = segmentRef.current;
      const prev = stateRef.current;

      if (currentSeg.sequence.length === 0 || prev.phase === 'idle' || prev.phase === 'completed') {
        return;
      }

      if (prev.phase === 'count-in') {
        if (prev.countInRemainingSteps > 0) {
          const nextRemaining = prev.countInRemainingSteps - 1;
          const nextCountBeat = !tick.isSubdivision ? prev.countInBeat + 1 : prev.countInBeat;
          commit({
            ...prev,
            countInRemainingSteps: nextRemaining,
            countInBeat: nextCountBeat,
          });
          return;
        }

        commit(emitNote(prev, 0, currentSeg.sequence[0], Math.max(1, prev.loopCount)));
        return;
      }

      // phase === 'playing'
      const nextNoteIdx = prev.noteIndex + 1;
      if (nextNoteIdx < currentSeg.sequence.length) {
        commit(
          emitNote(
            prev,
            nextNoteIdx,
            currentSeg.sequence[nextNoteIdx],
            Math.max(1, prev.loopCount),
          ),
        );
        return;
      }

      if (loopEnabledRef.current) {
        commit(emitNote(prev, 0, currentSeg.sequence[0], Math.max(1, prev.loopCount) + 1));
        return;
      }

      commit({
        ...prev,
        phase: 'completed',
        noteIndex: currentSeg.sequence.length - 1,
        countInBeat: 0,
        countInRemainingSteps: 0,
        activeNote: null,
      });
      onStopMetronome();
    },
    [commit, emitNote, onStopMetronome],
  );

  const start = useCallback(() => {
    const currentSeg = segmentRef.current;
    if (currentSeg.sequence.length === 0) return;

    const beatsPerBar = TIME_SIGNATURE_MAP[timeSigRef.current].beats;
    const totalCountSteps = beatsPerBar * subdivRef.current;

    commit({
      phase: countInRef.current ? 'count-in' : 'playing',
      noteIndex: -1,
      loopCount: 1,
      countInBeat: 0,
      countInRemainingSteps: countInRef.current ? totalCountSteps : 0,
      activeNote: null,
      inspectedNote: null,
      pluckedStringNumber: stateRef.current.pluckedStringNumber,
      pluckSeq: stateRef.current.pluckSeq,
    });

    onStartMetronome();
  }, [commit, onStartMetronome]);

  const stop = useCallback(() => {
    const prev = stateRef.current;
    if (prev.phase === 'idle') return;
    commit({
      ...prev,
      phase: prev.phase === 'completed' ? 'completed' : 'idle',
      noteIndex: -1,
      countInBeat: 0,
      countInRemainingSteps: 0,
      activeNote: null,
    });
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
    if (isActive) {
      start();
      return;
    }
    commit({
      ...INITIAL_STATE,
      pluckedStringNumber: prev.pluckedStringNumber,
      pluckSeq: prev.pluckSeq,
    });
  }, [commit, start]);

  const inspectFret = useCallback(
    (note: FretNote) => {
      const prev = stateRef.current;
      if (prev.phase === 'playing' || prev.phase === 'count-in') return;
      guitarAudio.pluck(note.freq, 1.3);
      commit({
        ...prev,
        inspectedNote: note,
        pluckedStringNumber: note.stringNumber,
        pluckSeq: prev.pluckSeq + 1,
      });
    },
    [commit],
  );

  // Smoothly reset sequence when pattern config changes
  const configKey = `${config.category}|${config.rootPc}|${config.fingerPattern.join(',')}|${config.startFret}|${config.direction}|${config.playbackOrder}|${config.sequencePattern}`;
  const prevConfigKeyRef = useRef(configKey);
  useEffect(() => {
    if (prevConfigKeyRef.current === configKey) return;
    prevConfigKeyRef.current = configKey;

    const prev = stateRef.current;
    const isActive = prev.phase === 'playing' || prev.phase === 'count-in';
    if (isActive) {
      const beatsPerBar = TIME_SIGNATURE_MAP[timeSigRef.current].beats;
      const totalCountSteps = beatsPerBar * subdivRef.current;
      commit({
        ...prev,
        phase: countInRef.current ? 'count-in' : 'playing',
        noteIndex: -1,
        loopCount: 1,
        countInBeat: 0,
        countInRemainingSteps: countInRef.current ? totalCountSteps : 0,
        activeNote: null,
        inspectedNote: null,
      });
      if (countInRef.current) {
        onStartMetronome();
      }
    } else {
      commit({
        ...INITIAL_STATE,
        pluckedStringNumber: prev.pluckedStringNumber,
        pluckSeq: prev.pluckSeq,
      });
    }
  }, [configKey, commit, onStartMetronome]);

  // Recalculate count-in steps when time signature or subdivision changes mid count-in
  const prevTimeSigRef = useRef(timeSignature);
  const prevSubdivRef = useRef(subdivision);
  useEffect(() => {
    if (prevTimeSigRef.current === timeSignature && prevSubdivRef.current === subdivision) {
      return;
    }
    prevTimeSigRef.current = timeSignature;
    prevSubdivRef.current = subdivision;

    const prev = stateRef.current;
    if (prev.phase === 'count-in') {
      commit({
        ...prev,
        countInBeat: 0,
        countInRemainingSteps: TIME_SIGNATURE_MAP[timeSignature].beats * subdivision,
      });
      onStartMetronome();
    }
  }, [timeSignature, subdivision, commit, onStartMetronome]);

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

  return {
    state,
    segment,
    isActive: state.phase === 'playing' || state.phase === 'count-in',
    start,
    stop,
    toggleRun,
    restart,
    inspectFret,
    handleMetronomeTick,
  };
}
