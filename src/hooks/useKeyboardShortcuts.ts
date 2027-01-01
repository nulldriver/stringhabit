import { useEffect } from 'react';
import type { AppView, ChordsSubMode, NotesSubMode, ScalesSubMode } from '../data/presets';

interface UseKeyboardShortcutsParams {
  readonly activeView: AppView;
  readonly dialogOpen: boolean;
  readonly testAnswered: boolean;
  readonly notesSubMode?: NotesSubMode;
  readonly scalesSubMode?: ScalesSubMode;
  readonly chordsSubMode?: ChordsSubMode;
  readonly onToggleLearn: () => void;
  readonly onStepLearn: () => void;
  readonly onNextQuiz: () => void;
  readonly onToggleTunerMic: () => void;
  readonly onToggleMetronome: () => void;
  readonly onPlayScale?: () => void;
  readonly onPrevScalePosition?: () => void;
  readonly onNextScalePosition?: () => void;
  readonly onToggleRoutine?: () => void;
  readonly onNextRoutineStep?: () => void;
  readonly onPrevRoutineStep?: () => void;
  readonly onStrumChord?: () => void;
  readonly onPrevChordVoicing?: () => void;
  readonly onNextChordVoicing?: () => void;
  readonly onToggleChordPractice?: () => void;
  readonly onPrevPracticeChord?: () => void;
  readonly onNextPracticeChord?: () => void;
}

export function useKeyboardShortcuts({
  activeView,
  dialogOpen,
  testAnswered,
  notesSubMode = 'learn',
  scalesSubMode = 'learn',
  chordsSubMode = 'learn',
  onToggleLearn,
  onStepLearn,
  onNextQuiz,
  onToggleTunerMic,
  onToggleMetronome,
  onPlayScale,
  onPrevScalePosition,
  onNextScalePosition,
  onToggleRoutine,
  onNextRoutineStep,
  onPrevRoutineStep,
  onStrumChord,
  onPrevChordVoicing,
  onNextChordVoicing,
  onToggleChordPractice,
  onPrevPracticeChord,
  onNextPracticeChord,
}: UseKeyboardShortcutsParams): void {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (dialogOpen || e.defaultPrevented) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'KeyM' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat) {
        e.preventDefault();
        if (activeView === 'scales' && scalesSubMode === 'practice' && onToggleRoutine) {
          onToggleRoutine();
        } else if (
          activeView === 'chords' &&
          chordsSubMode === 'practice' &&
          onToggleChordPractice
        ) {
          onToggleChordPractice();
        } else {
          onToggleMetronome();
        }
        return;
      }

      if (e.code === 'KeyT' && !e.metaKey && !e.ctrlKey && !e.altKey && !e.repeat) {
        if (activeView === 'tuner') {
          e.preventDefault();
          onToggleTunerMic();
        }
        return;
      }

      const isButtonFocused =
        tag === 'BUTTON' || (target instanceof Element && target.getAttribute('role') === 'button');

      if (activeView === 'notes') {
        if (notesSubMode === 'learn') {
          if (e.code === 'Space' && !isButtonFocused) {
            e.preventDefault();
            if (!e.repeat) {
              onToggleLearn();
            }
          } else if (e.code === 'ArrowRight') {
            e.preventDefault();
            onStepLearn();
          }
        } else if (testAnswered) {
          if (
            (e.code === 'Space' && !isButtonFocused) ||
            e.code === 'Enter' ||
            e.code === 'ArrowRight'
          ) {
            e.preventDefault();
            onNextQuiz();
          }
        }
      } else if (activeView === 'scales') {
        if (scalesSubMode === 'learn') {
          if (e.code === 'Space' && !isButtonFocused && onPlayScale) {
            e.preventDefault();
            if (!e.repeat) {
              onPlayScale();
            }
          } else if (e.code === 'ArrowRight' && onNextScalePosition) {
            e.preventDefault();
            onNextScalePosition();
          } else if (e.code === 'ArrowLeft' && onPrevScalePosition) {
            e.preventDefault();
            onPrevScalePosition();
          }
        } else {
          if (e.code === 'Space' && !isButtonFocused && onToggleRoutine) {
            e.preventDefault();
            if (!e.repeat) {
              onToggleRoutine();
            }
          } else if (e.code === 'ArrowRight' && onNextRoutineStep) {
            e.preventDefault();
            onNextRoutineStep();
          } else if (e.code === 'ArrowLeft' && onPrevRoutineStep) {
            e.preventDefault();
            onPrevRoutineStep();
          }
        }
      } else if (activeView === 'chords') {
        if (chordsSubMode === 'learn') {
          if (e.code === 'Space' && !isButtonFocused && onStrumChord) {
            e.preventDefault();
            if (!e.repeat) {
              onStrumChord();
            }
          } else if (e.code === 'ArrowRight' && onNextChordVoicing) {
            e.preventDefault();
            onNextChordVoicing();
          } else if (e.code === 'ArrowLeft' && onPrevChordVoicing) {
            e.preventDefault();
            onPrevChordVoicing();
          }
        } else {
          if (e.code === 'Space' && !isButtonFocused && onToggleChordPractice) {
            e.preventDefault();
            if (!e.repeat) {
              onToggleChordPractice();
            }
          } else if (e.code === 'ArrowRight' && onNextPracticeChord) {
            e.preventDefault();
            onNextPracticeChord();
          } else if (e.code === 'ArrowLeft' && onPrevPracticeChord) {
            e.preventDefault();
            onPrevPracticeChord();
          }
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    activeView,
    dialogOpen,
    testAnswered,
    notesSubMode,
    scalesSubMode,
    chordsSubMode,
    onToggleLearn,
    onStepLearn,
    onNextQuiz,
    onToggleTunerMic,
    onToggleMetronome,
    onPlayScale,
    onPrevScalePosition,
    onNextScalePosition,
    onToggleRoutine,
    onNextRoutineStep,
    onPrevRoutineStep,
    onStrumChord,
    onPrevChordVoicing,
    onNextChordVoicing,
    onToggleChordPractice,
    onPrevPracticeChord,
    onNextPracticeChord,
  ]);
}
