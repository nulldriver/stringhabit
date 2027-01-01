import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppFooter } from './components/AppFooter';
import { ChordsView } from './components/ChordsView';
import { MetronomeView } from './components/MetronomeView';
import { NotesView } from './components/NotesView';
import { ScalesView } from './components/ScalesView';
import { SettingsModal } from './components/SettingsModal';
import { TopBar } from './components/TopBar';
import { TunerView } from './components/TunerView';
import {
  GUITAR_BUILD_PRESETS,
  type AppView,
  type ChordsSubMode,
  type NotesSubMode,
  type PracticeMode,
  type ScalesSubMode,
} from './data/presets';
import { guitarAudio } from './engine/audio';
import {
  buildProgressionChords,
  getChordAccidentalStyle,
  getChordVoicings,
  type ChordQualityId,
} from './engine/chords';
import {
  getFullNeckScaleNotes,
  getScaleLearnAccidentalStyle,
  getScalePositions,
  type ScaleTypeId,
} from './engine/scales';
import type { FretNote } from './engine/theory';
import { useChordPractice } from './hooks/useChordPractice';
import { useFreePractice } from './hooks/useFreePractice';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useLearnDrill } from './hooks/useLearnDrill';
import { useMetronome, type MetronomeTick } from './hooks/useMetronome';
import { usePersistentPrefs } from './hooks/usePersistentPrefs';
import { usePracticeRoutine } from './hooks/usePracticeRoutine';
import { useQuiz } from './hooks/useQuiz';
import { useRoutineLibrary } from './hooks/useRoutineLibrary';
import { useScalePreview } from './hooks/useScalePreview';
import { useTuner } from './hooks/useTuner';

export interface AppProps {
  readonly initialView?: AppView;
}

function parseHashView(fallback: AppView): AppView {
  const hash = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
  if (hash === 'practice') {
    return 'scales';
  }
  if (hash === 'learn' || hash === 'test') {
    return 'notes';
  }
  if (
    hash === 'notes' ||
    hash === 'scales' ||
    hash === 'chords' ||
    hash === 'tuner' ||
    hash === 'metronome'
  ) {
    return hash;
  }
  return fallback;
}

export const App: React.FC<AppProps> = ({ initialView = 'notes' }) => {
  const { prefs, updatePrefs } = usePersistentPrefs();
  const [activeView, setActiveView] = useState<AppView>(() => parseHashView(initialView));
  const [peekNotes, setPeekNotes] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(() => !prefs.hasSeenWelcome);
  const [settingsDefaultAbout, setSettingsDefaultAbout] = useState(() => !prefs.hasSeenWelcome);
  const [settingsSession, setSettingsSession] = useState(0);

  const [practiceAccentBeat1, setPracticeAccentBeat1] = useState(false);
  const [countInEnabled, setCountInEnabled] = useState(true);
  const [guideToneEnabled, setGuideToneEnabled] = useState(true);
  const [routinePeekNotes, setRoutinePeekNotes] = useState(false);
  const [routineEditorOpen, setRoutineEditorOpen] = useState(false);

  const [chordAccentBeat1, setChordAccentBeat1] = useState(true);
  const [chordCountInEnabled, setChordCountInEnabled] = useState(true);
  const [chordAutoStrumEnabled, setChordAutoStrumEnabled] = useState(true);
  const [chordVoicingIndex, setChordVoicingIndex] = useState(0);
  const [chordLearnStrumSeq, setChordLearnStrumSeq] = useState(0);
  const [chordModalOpen, setChordModalOpen] = useState(false);

  const [scalePositionIndex, setScalePositionIndex] = useState(0);

  const needleRef = useRef<HTMLDivElement | null>(null);
  const levelFillRef = useRef<HTMLDivElement | null>(null);
  const didSyncInitialHashRef = useRef(false);
  const routineTickRef = useRef<((tick: MetronomeTick) => void) | null>(null);
  const freePracticeTickRef = useRef<((tick: MetronomeTick) => void) | null>(null);
  const chordPracticeScheduleTickRef = useRef<((tick: MetronomeTick) => void) | null>(null);
  const chordPracticeVisualTickRef = useRef<((tick: MetronomeTick) => void) | null>(null);
  const scalesSubModeRef = useRef<ScalesSubMode>(prefs.scalesSubMode);
  const practiceModeRef = useRef<PracticeMode>(prefs.practiceMode);
  const chordsSubModeRef = useRef<ChordsSubMode>(prefs.chordsSubMode);
  const activeViewRef = useRef<AppView>(activeView);
  activeViewRef.current = activeView;
  scalesSubModeRef.current = prefs.scalesSubMode;
  practiceModeRef.current = prefs.practiceMode;
  chordsSubModeRef.current = prefs.chordsSubMode;

  const routineLibrary = useRoutineLibrary();

  const learn = useLearnDrill({
    selectedStrings: prefs.selectedStrings,
    noteFilter: prefs.noteFilter,
    flashDurationMs: prefs.flashDurationMs,
    recallMs: prefs.recallMs,
  });

  const quiz = useQuiz({
    selectedStrings: prefs.selectedStrings,
    noteFilter: prefs.noteFilter,
    accidentalStyle: prefs.accidentalStyle,
    quizType: prefs.quizType,
    active: activeView === 'notes' && prefs.notesSubMode === 'practice',
  });

  const tuner = useTuner({
    preset: prefs.tunerPreset,
    mode: prefs.tunerMode,
    accidentalStyle: prefs.accidentalStyle,
    needleRef,
    levelFillRef,
  });

  const handleBpmChange = useCallback(
    (metroBpm: number) => {
      updatePrefs({ metroBpm });
    },
    [updatePrefs],
  );

  const handleMetronomeScheduleTick = useCallback((tick: MetronomeTick) => {
    if (activeViewRef.current === 'chords' && chordsSubModeRef.current === 'practice') {
      chordPracticeScheduleTickRef.current?.(tick);
    }
  }, []);

  const handleMetronomeVisualTick = useCallback((tick: MetronomeTick) => {
    if (activeViewRef.current === 'scales' && scalesSubModeRef.current === 'practice') {
      if (practiceModeRef.current === 'free') {
        freePracticeTickRef.current?.(tick);
      } else {
        routineTickRef.current?.(tick);
      }
    } else if (activeViewRef.current === 'chords' && chordsSubModeRef.current === 'practice') {
      chordPracticeVisualTickRef.current?.(tick);
    }
  }, []);

  const metronome = useMetronome({
    bpm: prefs.metroBpm,
    timeSignature: prefs.metroTimeSig,
    subdivision: prefs.metroSubdiv,
    accentBeat1:
      activeView === 'scales'
        ? practiceAccentBeat1
        : activeView === 'chords'
          ? chordAccentBeat1
          : prefs.metroAccentBeat1,
    onBpmChange: handleBpmChange,
    onScheduleTick: handleMetronomeScheduleTick,
    onVisualTick: handleMetronomeVisualTick,
  });

  const scaleAccidentalStyle = useMemo(
    () => getScaleLearnAccidentalStyle(prefs.scalesRootPc, prefs.scalesType, prefs.accidentalStyle),
    [prefs.scalesRootPc, prefs.scalesType, prefs.accidentalStyle],
  );

  const scalePositions = useMemo(
    () => getScalePositions(prefs.scalesRootPc, prefs.scalesType, scaleAccidentalStyle),
    [prefs.scalesRootPc, prefs.scalesType, scaleAccidentalStyle],
  );

  const safeScalePositionIdx = Math.min(scalePositionIndex, Math.max(0, scalePositions.length - 1));
  const activeLearnScalePosition = scalePositions[safeScalePositionIdx] ?? null;

  const scaleFullNeckNotes = useMemo(
    () =>
      getFullNeckScaleNotes(
        prefs.scalesRootPc,
        prefs.scalesType,
        activeLearnScalePosition && activeLearnScalePosition.maxFret > 15 ? 17 : 15,
        scaleAccidentalStyle,
      ),
    [prefs.scalesRootPc, prefs.scalesType, activeLearnScalePosition, scaleAccidentalStyle],
  );

  const scalePreview = useScalePreview({
    notes: activeLearnScalePosition?.notes ?? [],
    speed: prefs.scalesPlaySpeed,
    ascDesc: prefs.scalesAscDesc,
  });

  const chordAccidentalStyle = useMemo(
    () => getChordAccidentalStyle(prefs.chordsRootPc, prefs.chordsQuality, prefs.accidentalStyle),
    [prefs.chordsRootPc, prefs.chordsQuality, prefs.accidentalStyle],
  );

  const chordVoicings = useMemo(
    () => getChordVoicings(prefs.chordsRootPc, prefs.chordsQuality, chordAccidentalStyle),
    [prefs.chordsRootPc, prefs.chordsQuality, chordAccidentalStyle],
  );

  const chordProgression = useMemo(
    () =>
      buildProgressionChords(
        prefs.chordsPracticePreset,
        prefs.chordsPracticeKeyPc,
        prefs.accidentalStyle,
        prefs.chordsCustomProgression,
      ),
    [
      prefs.chordsPracticePreset,
      prefs.chordsPracticeKeyPc,
      prefs.accidentalStyle,
      prefs.chordsCustomProgression,
    ],
  );

  const chordPractice = useChordPractice({
    chords: chordProgression,
    bpm: prefs.metroBpm,
    timeSignature: prefs.metroTimeSig,
    barsPerChord: prefs.chordsPracticeBarsPerChord,
    countInEnabled: chordCountInEnabled,
    autoStrumEnabled: chordAutoStrumEnabled,
    strumSpeed: prefs.chordsStrumSpeed,
    loopEnabled: prefs.chordsPracticeLoop,
    tempoRamp: prefs.chordsTempoRamp,
    onStartMetronome: metronome.start,
    onStopMetronome: metronome.stop,
    onScheduleStopAt: metronome.scheduleStopAt,
    onTransitionBpm: metronome.transitionBpmAt,
  });

  const practiceRoutine = usePracticeRoutine({
    routine: routineLibrary.activeRoutine,
    accidentalStyle: prefs.accidentalStyle,
    timeSignature: prefs.metroTimeSig,
    subdivision: prefs.metroSubdiv,
    countInEnabled,
    guideToneEnabled,
    onStartMetronome: metronome.start,
    onStopMetronome: metronome.stop,
    onRestartWithBpm: metronome.restartWithBpm,
    onTransitionBpm: metronome.transitionBpmAt,
    onSetBpm: metronome.setBpm,
  });

  const freePractice = useFreePractice({
    config: prefs.freePractice,
    bpm: prefs.metroBpm,
    accidentalStyle: prefs.accidentalStyle,
    timeSignature: prefs.metroTimeSig,
    subdivision: prefs.metroSubdiv,
    countInEnabled,
    guideToneEnabled,
    loopEnabled: prefs.freePracticeLoop,
    onStartMetronome: metronome.start,
    onStopMetronome: metronome.stop,
  });

  routineTickRef.current = practiceRoutine.handleMetronomeTick;
  freePracticeTickRef.current = freePractice.handleMetronomeTick;
  chordPracticeScheduleTickRef.current = chordPractice.handleScheduleTick;
  chordPracticeVisualTickRef.current = chordPractice.handleVisualTick;

  const scalesRunning = practiceRoutine.isActive || freePractice.isActive;
  const chordsRunning = chordPractice.isActive;

  const handleSelectScaleRoot = useCallback(
    (rootPc: number) => {
      const nextAcc = getScaleLearnAccidentalStyle(rootPc, prefs.scalesType, prefs.accidentalStyle);
      const nextPositions = getScalePositions(rootPc, prefs.scalesType, nextAcc);
      setScalePositionIndex(0);
      scalePreview.stop();
      updatePrefs({ scalesRootPc: rootPc });
      if (prefs.scalesAutoPlay && nextPositions[0]) {
        scalePreview.play(nextPositions[0].notes);
      }
    },
    [prefs.scalesType, prefs.accidentalStyle, prefs.scalesAutoPlay, scalePreview, updatePrefs],
  );

  const handleSelectScaleType = useCallback(
    (scaleType: ScaleTypeId) => {
      const nextAcc = getScaleLearnAccidentalStyle(
        prefs.scalesRootPc,
        scaleType,
        prefs.accidentalStyle,
      );
      const nextPositions = getScalePositions(prefs.scalesRootPc, scaleType, nextAcc);
      setScalePositionIndex(0);
      scalePreview.stop();
      updatePrefs({ scalesType: scaleType });
      if (prefs.scalesAutoPlay && nextPositions[0]) {
        scalePreview.play(nextPositions[0].notes);
      }
    },
    [prefs.scalesRootPc, prefs.accidentalStyle, prefs.scalesAutoPlay, scalePreview, updatePrefs],
  );

  const handleSelectScalePosition = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(scalePositions.length - 1, index));
      setScalePositionIndex(clamped);
      scalePreview.stop();
      if (prefs.scalesAutoPlay && scalePositions[clamped]) {
        scalePreview.play(scalePositions[clamped].notes);
      }
    },
    [scalePositions, prefs.scalesAutoPlay, scalePreview],
  );

  const handlePrevScalePosition = useCallback(() => {
    if (scalePositions.length <= 1) return;
    const prevIdx = (safeScalePositionIdx - 1 + scalePositions.length) % scalePositions.length;
    handleSelectScalePosition(prevIdx);
  }, [scalePositions.length, safeScalePositionIdx, handleSelectScalePosition]);

  const handleNextScalePosition = useCallback(() => {
    if (scalePositions.length <= 1) return;
    const nextIdx = (safeScalePositionIdx + 1) % scalePositions.length;
    handleSelectScalePosition(nextIdx);
  }, [scalePositions.length, safeScalePositionIdx, handleSelectScalePosition]);

  const handleChangeScalesSubMode = useCallback(
    (nextMode: ScalesSubMode) => {
      if (nextMode === prefs.scalesSubMode) return;
      if (nextMode !== 'learn') {
        scalePreview.stop();
      }
      if (nextMode !== 'practice') {
        if (practiceRoutine.isActive) {
          practiceRoutine.stop();
        }
        if (freePractice.isActive) {
          freePractice.stop();
        }
      }
      updatePrefs({ scalesSubMode: nextMode });
    },
    [prefs.scalesSubMode, scalePreview, practiceRoutine, freePractice, updatePrefs],
  );

  const safeChordVoicingIdx = Math.min(chordVoicingIndex, Math.max(0, chordVoicings.length - 1));
  const activeLearnChordVoicing = chordVoicings[safeChordVoicingIdx] ?? null;

  const strumVoicing = useCallback(
    (voicing: (typeof chordVoicings)[number] | undefined | null) => {
      if (!voicing) return;
      guitarAudio.strum(
        voicing.notes.map((n) => n.freq),
        { speed: prefs.chordsStrumSpeed },
      );
      setChordLearnStrumSeq((prev) => prev + 1);
    },
    [prefs.chordsStrumSpeed],
  );

  const handleStrumCurrentChord = useCallback(() => {
    strumVoicing(activeLearnChordVoicing);
  }, [activeLearnChordVoicing, strumVoicing]);

  const handleArpeggiateCurrentChord = useCallback(() => {
    if (!activeLearnChordVoicing) return;
    guitarAudio.arpeggiate(activeLearnChordVoicing.notes.map((n) => n.freq));
    setChordLearnStrumSeq((prev) => prev + 1);
  }, [activeLearnChordVoicing]);

  const handleSelectChordRoot = useCallback(
    (rootPc: number) => {
      const nextAcc = getChordAccidentalStyle(rootPc, prefs.chordsQuality, prefs.accidentalStyle);
      const nextVoicings = getChordVoicings(rootPc, prefs.chordsQuality, nextAcc);
      setChordVoicingIndex(0);
      updatePrefs({ chordsRootPc: rootPc });
      if (prefs.chordsAutoPlay && nextVoicings[0]) {
        strumVoicing(nextVoicings[0]);
      }
    },
    [prefs.chordsQuality, prefs.accidentalStyle, prefs.chordsAutoPlay, strumVoicing, updatePrefs],
  );

  const handleSelectChordQuality = useCallback(
    (quality: ChordQualityId) => {
      const nextAcc = getChordAccidentalStyle(prefs.chordsRootPc, quality, prefs.accidentalStyle);
      const nextVoicings = getChordVoicings(prefs.chordsRootPc, quality, nextAcc);
      setChordVoicingIndex(0);
      updatePrefs({ chordsQuality: quality });
      if (prefs.chordsAutoPlay && nextVoicings[0]) {
        strumVoicing(nextVoicings[0]);
      }
    },
    [prefs.chordsRootPc, prefs.accidentalStyle, prefs.chordsAutoPlay, strumVoicing, updatePrefs],
  );

  const handleSelectChordVoicing = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(chordVoicings.length - 1, index));
      setChordVoicingIndex(clamped);
      if (prefs.chordsAutoPlay && chordVoicings[clamped]) {
        strumVoicing(chordVoicings[clamped]);
      }
    },
    [chordVoicings, prefs.chordsAutoPlay, strumVoicing],
  );

  const handlePrevChordVoicing = useCallback(() => {
    if (chordVoicings.length <= 1) return;
    const prevIdx = (safeChordVoicingIdx - 1 + chordVoicings.length) % chordVoicings.length;
    handleSelectChordVoicing(prevIdx);
  }, [chordVoicings.length, safeChordVoicingIdx, handleSelectChordVoicing]);

  const handleNextChordVoicing = useCallback(() => {
    if (chordVoicings.length <= 1) return;
    const nextIdx = (safeChordVoicingIdx + 1) % chordVoicings.length;
    handleSelectChordVoicing(nextIdx);
  }, [chordVoicings.length, safeChordVoicingIdx, handleSelectChordVoicing]);

  const handleChangeChordsSubMode = useCallback(
    (nextMode: ChordsSubMode) => {
      if (nextMode === prefs.chordsSubMode) return;
      if (nextMode !== 'practice' && chordPractice.isActive) {
        chordPractice.stop();
      }
      updatePrefs({ chordsSubMode: nextMode });
    },
    [prefs.chordsSubMode, chordPractice, updatePrefs],
  );

  const handleChangePracticeMode = useCallback(
    (nextMode: PracticeMode) => {
      if (nextMode === prefs.practiceMode) return;
      if (nextMode !== 'routine' && practiceRoutine.isActive) {
        practiceRoutine.stop();
      }
      if (nextMode !== 'free' && freePractice.isActive) {
        freePractice.stop();
      }
      updatePrefs({ practiceMode: nextMode });
    },
    [prefs.practiceMode, practiceRoutine, freePractice, updatePrefs],
  );

  const stepFreePracticeTarget = useCallback(
    (delta: 1 | -1) => {
      const current = prefs.freePractice;
      if (current.category === 'spider') {
        const nextStart = Math.min(9, Math.max(1, current.startFret + delta));
        updatePrefs({ freePractice: { ...current, startFret: nextStart } });
      } else {
        const nextRoot = (((current.rootPc + delta) % 12) + 12) % 12;
        updatePrefs({ freePractice: { ...current, rootPc: nextRoot } });
      }
    },
    [prefs.freePractice, updatePrefs],
  );

  const handleChangeNotesSubMode = useCallback(
    (nextMode: NotesSubMode) => {
      if (nextMode === prefs.notesSubMode) return;
      if (nextMode !== 'learn' && learn.drill.isRunning) {
        learn.stop();
      }
      updatePrefs({ notesSubMode: nextMode });
    },
    [prefs.notesSubMode, learn, updatePrefs],
  );

  const handleSelectView = useCallback(
    (nextView: AppView) => {
      if (nextView !== 'notes' && learn.drill.isRunning) {
        learn.stop();
      }
      if (nextView !== 'tuner' && tuner.isListening) {
        tuner.stopMic();
      }
      if (nextView !== 'scales') {
        setRoutineEditorOpen(false);
        scalePreview.stop();
        if (practiceRoutine.isActive) {
          practiceRoutine.stop();
        }
        if (freePractice.isActive) {
          freePractice.stop();
        }
      }
      if (nextView !== 'chords') {
        setChordModalOpen(false);
        if (chordPractice.isActive) {
          chordPractice.stop();
        }
      }
      if (
        (nextView === 'scales' || nextView === 'chords') &&
        metronome.isRunning &&
        !scalesRunning &&
        !chordsRunning
      ) {
        metronome.stop();
      }
      setActiveView(nextView);
      const nextHash = `#/${nextView}`;
      if (window.location.hash !== nextHash) {
        window.history.replaceState(null, '', nextHash);
      }
    },
    [
      learn,
      tuner,
      scalePreview,
      practiceRoutine,
      freePractice,
      chordPractice,
      metronome,
      scalesRunning,
      chordsRunning,
    ],
  );

  // Sync browser back/forward hash navigation and canonicalize legacy hash URLs
  useEffect(() => {
    if (!didSyncInitialHashRef.current) {
      didSyncInitialHashRef.current = true;
      const rawHash = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
      if (rawHash === 'practice') {
        window.history.replaceState(null, '', '#/scales');
      } else if (rawHash === 'learn') {
        window.history.replaceState(null, '', '#/notes');
        handleChangeNotesSubMode('learn');
      } else if (rawHash === 'test') {
        window.history.replaceState(null, '', '#/notes');
        handleChangeNotesSubMode('practice');
      }
    }
    const onHashChange = () => {
      const rawHash = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
      if (rawHash === 'practice') {
        window.history.replaceState(null, '', '#/scales');
        handleSelectView('scales');
        return;
      }
      if (rawHash === 'learn') {
        window.history.replaceState(null, '', '#/notes');
        handleChangeNotesSubMode('learn');
        handleSelectView('notes');
        return;
      }
      if (rawHash === 'test') {
        window.history.replaceState(null, '', '#/notes');
        handleChangeNotesSubMode('practice');
        handleSelectView('notes');
        return;
      }
      handleSelectView(parseHashView('notes'));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [handleSelectView, handleChangeNotesSubMode]);

  const handleToggleString = useCallback(
    (stringNumber: number) => {
      const current = new Set(prefs.selectedStrings);
      if (current.has(stringNumber)) {
        if (current.size <= 1) return;
        current.delete(stringNumber);
      } else {
        current.add(stringNumber);
      }
      updatePrefs({ selectedStrings: Array.from(current) });
    },
    [prefs.selectedStrings, updatePrefs],
  );

  const handleSelectAllStrings = useCallback(() => {
    updatePrefs({ selectedStrings: [1, 2, 3, 4, 5, 6] });
  }, [updatePrefs]);

  const handleFretClick = useCallback(
    (note: FretNote) => {
      if (activeView === 'notes' && prefs.notesSubMode === 'practice') {
        quiz.submitFretAnswer(note.fret, note.stringNumber);
      } else {
        learn.inspectFret(note);
      }
    },
    [activeView, prefs.notesSubMode, learn, quiz],
  );

  const handleOpenSettings = useCallback(() => {
    setSettingsDefaultAbout(false);
    setSettingsSession((prev) => prev + 1);
    setSettingsOpen(true);
  }, []);

  const handleCloseSettings = useCallback(() => {
    setSettingsOpen(false);
    if (!prefs.hasSeenWelcome) {
      updatePrefs({ hasSeenWelcome: true });
    }
  }, [prefs.hasSeenWelcome, updatePrefs]);

  useKeyboardShortcuts({
    activeView,
    dialogOpen: settingsOpen || routineEditorOpen || chordModalOpen,
    testAnswered: Boolean(quiz.question?.answered),
    notesSubMode: prefs.notesSubMode,
    scalesSubMode: prefs.scalesSubMode,
    chordsSubMode: prefs.chordsSubMode,
    onToggleLearn: learn.toggleRun,
    onStepLearn: learn.stepNext,
    onNextQuiz: quiz.nextQuestion,
    onToggleTunerMic: tuner.toggleMic,
    onToggleMetronome: metronome.toggleRunning,
    onPlayScale: scalePreview.togglePlay,
    onPrevScalePosition: handlePrevScalePosition,
    onNextScalePosition: handleNextScalePosition,
    onToggleRoutine:
      prefs.practiceMode === 'free' ? freePractice.toggleRun : practiceRoutine.toggleRun,
    onNextRoutineStep:
      prefs.practiceMode === 'free' ? () => stepFreePracticeTarget(1) : practiceRoutine.nextSegment,
    onPrevRoutineStep:
      prefs.practiceMode === 'free'
        ? () => stepFreePracticeTarget(-1)
        : practiceRoutine.prevSegment,
    onStrumChord: handleStrumCurrentChord,
    onPrevChordVoicing: handlePrevChordVoicing,
    onNextChordVoicing: handleNextChordVoicing,
    onToggleChordPractice: chordPractice.toggleRun,
    onPrevPracticeChord: chordPractice.prevChord,
    onNextPracticeChord: chordPractice.nextChord,
  });

  return (
    <div className="mx-auto flex max-w-[1240px] flex-col gap-4 px-6 pt-5 pb-9">
      <TopBar
        activeView={activeView}
        soundEnabled={prefs.soundEnabled}
        scalesRunning={scalesRunning}
        chordsRunning={chordsRunning}
        metronomeRunning={metronome.isRunning}
        tunerListening={tuner.isListening}
        onSelectView={handleSelectView}
        onToggleSound={() => updatePrefs({ soundEnabled: !prefs.soundEnabled })}
        onOpenSettings={handleOpenSettings}
      />

      {activeView === 'notes' && (
        <main>
          <NotesView
            subMode={prefs.notesSubMode}
            selectedStrings={prefs.selectedStrings}
            noteFilter={prefs.noteFilter}
            accidentalStyle={prefs.accidentalStyle}
            fretboardWood={prefs.fretboardWood}
            fretboardInlay={prefs.fretboardInlay}
            showFretNumbers={prefs.showFretNumbers}
            peekNotes={peekNotes}
            learnDrill={learn.drill}
            flashDurationMs={prefs.flashDurationMs}
            recallMs={prefs.recallMs}
            quizType={prefs.quizType}
            quizQuestion={quiz.question}
            quizStats={quiz.stats}
            quizPluckedStringNumber={quiz.pluckedStringNumber}
            quizPluckSeq={quiz.pluckSeq}
            onChangeSubMode={handleChangeNotesSubMode}
            onToggleString={handleToggleString}
            onSelectAllStrings={handleSelectAllStrings}
            onTogglePeek={() => setPeekNotes((prev) => !prev)}
            onToggleShowFretNumbers={() => updatePrefs({ showFretNumbers: !prefs.showFretNumbers })}
            onFretClick={handleFretClick}
            onChangeNoteFilter={(noteFilter) => updatePrefs({ noteFilter })}
            onChangeAccidental={(accidentalStyle) => updatePrefs({ accidentalStyle })}
            onToggleLearnRun={learn.toggleRun}
            onStepLearnNext={learn.stepNext}
            onChangeFlashPace={(flashDurationMs) => updatePrefs({ flashDurationMs })}
            onChangeRecallDelay={(recallMs) => updatePrefs({ recallMs })}
            onChangeQuizType={(quizType) => updatePrefs({ quizType })}
            onResetStats={quiz.resetStats}
            onSubmitNote={quiz.submitNoteAnswer}
            onSubmitFret={(fret) => quiz.submitFretAnswer(fret)}
            onReplayTone={quiz.replayTone}
            onNextQuestion={quiz.nextQuestion}
          />
        </main>
      )}

      {activeView === 'chords' && (
        <main>
          <ChordsView
            subMode={prefs.chordsSubMode}
            rootPc={prefs.chordsRootPc}
            quality={prefs.chordsQuality}
            voicings={chordVoicings}
            selectedVoicingIndex={safeChordVoicingIdx}
            displayMode={prefs.chordsDisplayMode}
            strumSpeed={prefs.chordsStrumSpeed}
            autoPlay={prefs.chordsAutoPlay}
            accidentalStyle={prefs.accidentalStyle}
            fretboardWood={prefs.fretboardWood}
            fretboardInlay={prefs.fretboardInlay}
            showFretNumbers={prefs.showFretNumbers}
            learnStrumSeq={chordLearnStrumSeq}
            practicePreset={prefs.chordsPracticePreset}
            practiceKeyPc={prefs.chordsPracticeKeyPc}
            practiceBarsPerChord={prefs.chordsPracticeBarsPerChord}
            practiceChords={chordProgression}
            currentPracticeChord={chordPractice.currentChord}
            nextPracticeChord={chordPractice.nextChordItem}
            practiceState={chordPractice.state}
            totalBeatsPerChord={chordPractice.totalBeatsPerChord}
            customProgression={prefs.chordsCustomProgression}
            bpm={prefs.metroBpm}
            timeSignature={prefs.metroTimeSig}
            accentBeat1={chordAccentBeat1}
            countInEnabled={chordCountInEnabled}
            autoStrumEnabled={chordAutoStrumEnabled}
            loopEnabled={prefs.chordsPracticeLoop}
            tempoRamp={prefs.chordsTempoRamp}
            metronomeRunning={metronome.isRunning}
            activeBeatIndex={metronome.activeBeatIndex}
            onChangeSubMode={handleChangeChordsSubMode}
            onSelectRoot={handleSelectChordRoot}
            onSelectQuality={handleSelectChordQuality}
            onSelectVoicing={handleSelectChordVoicing}
            onPrevVoicing={handlePrevChordVoicing}
            onNextVoicing={handleNextChordVoicing}
            onChangeDisplayMode={(chordsDisplayMode) => updatePrefs({ chordsDisplayMode })}
            onChangeStrumSpeed={(chordsStrumSpeed) => updatePrefs({ chordsStrumSpeed })}
            onToggleAutoPlay={() => updatePrefs({ chordsAutoPlay: !prefs.chordsAutoPlay })}
            onStrum={handleStrumCurrentChord}
            onArpeggiate={handleArpeggiateCurrentChord}
            onToggleShowFretNumbers={() => updatePrefs({ showFretNumbers: !prefs.showFretNumbers })}
            onChangePracticePreset={(chordsPracticePreset) => updatePrefs({ chordsPracticePreset })}
            onChangePracticeKey={(chordsPracticeKeyPc) => updatePrefs({ chordsPracticeKeyPc })}
            onChangeBarsPerChord={(chordsPracticeBarsPerChord) =>
              updatePrefs({ chordsPracticeBarsPerChord })
            }
            onSaveCustomProgression={(chordsCustomProgression) =>
              updatePrefs({
                chordsCustomProgression,
                chordsPracticePreset: 'custom',
              })
            }
            onTogglePracticeRun={chordPractice.toggleRun}
            onRestartPractice={chordPractice.restart}
            onToggleLoop={() => updatePrefs({ chordsPracticeLoop: !prefs.chordsPracticeLoop })}
            onSelectPracticeChord={chordPractice.selectChord}
            onSetBpm={metronome.setBpm}
            onStepBpm={metronome.stepBpm}
            onTapTempo={metronome.tapTempo}
            onChangeTimeSig={(metroTimeSig) => updatePrefs({ metroTimeSig })}
            onToggleAccentBeat1={() => setChordAccentBeat1((prev) => !prev)}
            onToggleCountIn={() => setChordCountInEnabled((prev) => !prev)}
            onToggleAutoStrum={() => setChordAutoStrumEnabled((prev) => !prev)}
            onChangeTempoRamp={(chordsTempoRamp) => updatePrefs({ chordsTempoRamp })}
            onModalOpenChange={setChordModalOpen}
          />
        </main>
      )}

      {activeView === 'scales' && (
        <main>
          <ScalesView
            subMode={prefs.scalesSubMode}
            learnRootPc={prefs.scalesRootPc}
            learnScaleType={prefs.scalesType}
            learnPositions={scalePositions}
            selectedPositionIndex={safeScalePositionIdx}
            learnFullNeckNotes={scaleFullNeckNotes}
            displayMode={prefs.scalesDisplayMode}
            playSpeed={prefs.scalesPlaySpeed}
            autoPlay={prefs.scalesAutoPlay}
            ascDesc={prefs.scalesAscDesc}
            isPreviewPlaying={scalePreview.isPlaying}
            previewNote={scalePreview.activeNote}
            previewPluckedString={scalePreview.pluckedStringNumber}
            previewPluckSeq={scalePreview.pluckSeq}
            practiceMode={prefs.practiceMode}
            bpm={prefs.metroBpm}
            timeSignature={prefs.metroTimeSig}
            subdivision={prefs.metroSubdiv}
            accentBeat1={practiceAccentBeat1}
            countInEnabled={countInEnabled}
            guideToneEnabled={guideToneEnabled}
            accidentalStyle={prefs.accidentalStyle}
            fretboardWood={prefs.fretboardWood}
            fretboardInlay={prefs.fretboardInlay}
            showFretNumbers={prefs.showFretNumbers}
            isRunning={metronome.isRunning}
            activeBeatIndex={metronome.activeBeatIndex}
            freePracticeConfig={prefs.freePractice}
            freePracticeSegment={freePractice.segment}
            freePracticeState={freePractice.state}
            freePracticeLoop={prefs.freePracticeLoop}
            routines={routineLibrary.routines}
            activeRoutine={routineLibrary.activeRoutine}
            routineSegments={practiceRoutine.segments}
            currentRoutineSegment={practiceRoutine.currentSegment}
            routineState={practiceRoutine.state}
            routinePeekNotes={routinePeekNotes}
            onChangeSubMode={handleChangeScalesSubMode}
            onSelectLearnRoot={handleSelectScaleRoot}
            onSelectLearnScaleType={handleSelectScaleType}
            onSelectPosition={handleSelectScalePosition}
            onPrevPosition={handlePrevScalePosition}
            onNextPosition={handleNextScalePosition}
            onChangeDisplayMode={(scalesDisplayMode) => updatePrefs({ scalesDisplayMode })}
            onChangePlaySpeed={(scalesPlaySpeed) => updatePrefs({ scalesPlaySpeed })}
            onToggleAutoPlay={() => updatePrefs({ scalesAutoPlay: !prefs.scalesAutoPlay })}
            onToggleAscDesc={() => updatePrefs({ scalesAscDesc: !prefs.scalesAscDesc })}
            onTogglePlayScale={scalePreview.togglePlay}
            onChangePracticeMode={handleChangePracticeMode}
            onChangeFreePracticeConfig={(freePracticeConfig) =>
              updatePrefs({ freePractice: freePracticeConfig })
            }
            onToggleFreePracticeLoop={() =>
              updatePrefs({ freePracticeLoop: !prefs.freePracticeLoop })
            }
            onToggleFreePracticeRun={freePractice.toggleRun}
            onRestartFreePractice={freePractice.restart}
            onInspectFreePracticeFret={freePractice.inspectFret}
            onStopFreePractice={freePractice.stop}
            onSetBpm={metronome.setBpm}
            onStepBpm={metronome.stepBpm}
            onTapTempo={metronome.tapTempo}
            onChangeTimeSig={(metroTimeSig) => updatePrefs({ metroTimeSig })}
            onChangeSubdivision={(metroSubdiv) => updatePrefs({ metroSubdiv })}
            onToggleAccentBeat1={() => setPracticeAccentBeat1((prev) => !prev)}
            onToggleCountIn={() => setCountInEnabled((prev) => !prev)}
            onToggleGuideTone={() => setGuideToneEnabled((prev) => !prev)}
            onToggleRoutinePeek={() => setRoutinePeekNotes((prev) => !prev)}
            onToggleShowFretNumbers={() => updatePrefs({ showFretNumbers: !prefs.showFretNumbers })}
            onSelectRoutine={routineLibrary.selectRoutine}
            onCreateRoutine={(routine) => {
              routineLibrary.createRoutine(routine);
            }}
            onUpdateRoutine={(routine) => {
              const isEditingActive = routine.id === routineLibrary.activeRoutineId;
              if (isEditingActive && practiceRoutine.isActive) {
                practiceRoutine.stop();
              }
              const updated = routineLibrary.updateRoutine(routine);
              if (isEditingActive && updated) {
                const roundIdx = Math.min(
                  practiceRoutine.state.tempoRoundIndex,
                  Math.max(0, updated.tempoLevels.length - 1),
                );
                const nextBpm = updated.tempoLevels[roundIdx];
                if (nextBpm !== undefined) {
                  metronome.setBpm(nextBpm);
                }
              }
            }}
            onDuplicateRoutine={(id) => {
              routineLibrary.duplicateRoutine(id);
            }}
            onDeleteRoutine={routineLibrary.deleteRoutine}
            onRestoreDefaultRoutine={routineLibrary.restoreDefaultRoutine}
            onToggleRoutineRun={practiceRoutine.toggleRun}
            onRestartRoutine={practiceRoutine.restart}
            onPrevRoutineSegment={practiceRoutine.prevSegment}
            onNextRoutineSegment={practiceRoutine.nextSegment}
            onSelectRoutineSegment={practiceRoutine.selectSegment}
            onSelectRoutineTempoRound={practiceRoutine.selectTempoRound}
            onInspectRoutineFret={practiceRoutine.inspectFret}
            onRoutineEditorOpenChange={setRoutineEditorOpen}
          />
        </main>
      )}

      {activeView === 'tuner' && (
        <main>
          <TunerView
            preset={prefs.tunerPreset}
            mode={prefs.tunerMode}
            accidentalStyle={prefs.accidentalStyle}
            isListening={tuner.isListening}
            isStarting={tuner.isStarting}
            autoString={tuner.autoString}
            lockedIndex={tuner.lockedIndex}
            tunedKeys={tuner.tunedKeys}
            readout={tuner.readout}
            needleRef={needleRef}
            levelFillRef={levelFillRef}
            onChangePreset={(tunerPreset) => {
              tuner.resetLockForPreset();
              updatePrefs({ tunerPreset });
            }}
            onChangeMode={(tunerMode) => updatePrefs({ tunerMode })}
            onToggleMic={tuner.toggleMic}
            onEnableAutoString={tuner.enableAutoString}
            onSelectStringCard={tuner.selectStringTarget}
            onSelectChromaticCard={tuner.playChromaticReference}
          />
        </main>
      )}

      {activeView === 'metronome' && (
        <main>
          <MetronomeView
            bpm={prefs.metroBpm}
            timeSignature={prefs.metroTimeSig}
            subdivision={prefs.metroSubdiv}
            accentBeat1={prefs.metroAccentBeat1}
            isRunning={metronome.isRunning}
            activeBeatIndex={metronome.activeBeatIndex}
            onToggleRun={metronome.toggleRunning}
            onTapTempo={metronome.tapTempo}
            onSetBpm={metronome.setBpm}
            onStepBpm={metronome.stepBpm}
            onChangeTimeSig={(metroTimeSig) => updatePrefs({ metroTimeSig })}
            onChangeSubdivision={(metroSubdiv) => updatePrefs({ metroSubdiv })}
            onToggleAccentBeat1={() => updatePrefs({ metroAccentBeat1: !prefs.metroAccentBeat1 })}
          />
        </main>
      )}

      <AppFooter />

      <SettingsModal
        key={settingsSession}
        open={settingsOpen}
        fretboardWood={prefs.fretboardWood}
        fretboardInlay={prefs.fretboardInlay}
        fretboardPreset={prefs.fretboardPreset}
        defaultAboutOpen={settingsDefaultAbout}
        onChangeFretboardWood={(fretboardWood) => {
          const activePreset = GUITAR_BUILD_PRESETS.find((p) => p.id === prefs.fretboardPreset);
          const fretboardPreset =
            activePreset &&
            activePreset.wood === fretboardWood &&
            activePreset.inlay === prefs.fretboardInlay
              ? activePreset.id
              : null;
          updatePrefs({ fretboardWood, fretboardPreset });
        }}
        onChangeFretboardInlay={(fretboardInlay) => {
          const activePreset = GUITAR_BUILD_PRESETS.find((p) => p.id === prefs.fretboardPreset);
          const fretboardPreset =
            activePreset &&
            activePreset.wood === prefs.fretboardWood &&
            activePreset.inlay === fretboardInlay
              ? activePreset.id
              : null;
          updatePrefs({ fretboardInlay, fretboardPreset });
        }}
        onSelectBuild={(fretboardWood, fretboardInlay, presetId) =>
          updatePrefs({ fretboardWood, fretboardInlay, fretboardPreset: presetId ?? null })
        }
        onClose={handleCloseSettings}
      />
    </div>
  );
};

export default App;
