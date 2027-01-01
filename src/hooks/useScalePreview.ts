import { useCallback, useEffect, useRef, useState } from 'react';
import type { ScalePlaySpeed } from '../data/presets';
import { guitarAudio } from '../engine/audio';
import type { ScalePositionNote } from '../engine/scales';

const STEP_DURATION_MS: Readonly<Record<ScalePlaySpeed, number>> = {
  slow: 360,
  medium: 220,
  fast: 135,
};

interface UseScalePreviewParams {
  readonly notes: readonly ScalePositionNote[];
  readonly speed: ScalePlaySpeed;
  readonly ascDesc?: boolean;
}

export function useScalePreview({ notes, speed, ascDesc = false }: UseScalePreviewParams) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [activeNote, setActiveNote] = useState<ScalePositionNote | null>(null);
  const [pluckedStringNumber, setPluckedStringNumber] = useState<number | null>(null);
  const [pluckSeq, setPluckSeq] = useState(0);

  const notesRef = useRef(notes);
  const speedRef = useRef(speed);
  const ascDescRef = useRef(ascDesc);
  const isPlayingRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  notesRef.current = notes;
  speedRef.current = speed;
  ascDescRef.current = ascDesc;

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const stop = useCallback(() => {
    clearTimers();
    isPlayingRef.current = false;
    setIsPlaying(false);
    setActiveNote(null);
  }, [clearTimers]);

  const runSequence = useCallback(
    (sequence: readonly ScalePositionNote[]) => {
      clearTimers();
      if (sequence.length === 0) {
        isPlayingRef.current = false;
        setIsPlaying(false);
        setActiveNote(null);
        return;
      }

      const stepMs = STEP_DURATION_MS[speedRef.current];
      const noteDurationSec = Math.max(0.32, (stepMs / 1000) * 1.45);
      isPlayingRef.current = true;
      setIsPlaying(true);

      const triggerNote = (note: ScalePositionNote) => {
        guitarAudio.pluck(note.freq, noteDurationSec);
        setActiveNote(note);
        setPluckedStringNumber(note.stringNumber);
        setPluckSeq((prev) => prev + 1);
      };

      triggerNote(sequence[0]);

      for (let i = 1; i < sequence.length; i++) {
        const note = sequence[i];
        const timerId = window.setTimeout(() => {
          triggerNote(note);
        }, i * stepMs);
        timersRef.current.push(timerId);
      }

      const doneTimer = window.setTimeout(() => {
        timersRef.current = [];
        isPlayingRef.current = false;
        setIsPlaying(false);
        setActiveNote(null);
      }, sequence.length * stepMs);
      timersRef.current.push(doneTimer);
    },
    [clearTimers],
  );

  const playAscending = useCallback(
    (overrideNotes?: readonly ScalePositionNote[]) => {
      const target = overrideNotes ?? notesRef.current;
      runSequence(target);
    },
    [runSequence],
  );

  const playAscDesc = useCallback(
    (overrideNotes?: readonly ScalePositionNote[]) => {
      const target = overrideNotes ?? notesRef.current;
      if (target.length <= 1) {
        runSequence(target);
        return;
      }
      runSequence([...target, ...target.slice(0, -1).reverse()]);
    },
    [runSequence],
  );

  const play = useCallback(
    (overrideNotes?: readonly ScalePositionNote[]) => {
      if (ascDescRef.current) {
        playAscDesc(overrideNotes);
      } else {
        playAscending(overrideNotes);
      }
    },
    [playAscDesc, playAscending],
  );

  const togglePlay = useCallback(() => {
    if (isPlayingRef.current) {
      stop();
    } else {
      play();
    }
  }, [play, stop]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && isPlayingRef.current) {
        stop();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      clearTimers();
    };
  }, [clearTimers, stop]);

  return {
    isPlaying,
    activeNote,
    pluckedStringNumber,
    pluckSeq,
    play,
    playAscending,
    playAscDesc,
    togglePlay,
    stop,
  };
}
