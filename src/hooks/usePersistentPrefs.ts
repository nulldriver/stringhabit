import { useCallback, useEffect, useState } from 'react';
import { guitarAudio } from '../engine/audio';
import {
  DEFAULT_CUSTOM_PROGRESSION,
  DEFAULT_TEMPO_RAMP_CONFIG,
  isChordProgressionPresetId,
  isChordQualityId,
  sanitizeCustomProgression,
  sanitizeTempoRampConfig,
  type ChordProgressionPresetId,
  type ChordQualityId,
  type CustomChordSlot,
  type TempoRampConfig,
} from '../engine/chords';
import {
  DEFAULT_FREE_PRACTICE_CONFIG,
  sanitizeFreePracticeConfig,
  type FreePracticeConfig,
} from '../engine/patterns';
import { isScaleTypeId, type ScaleTypeId } from '../engine/scales';
import type { AccidentalStyle, NoteFilter, TunerMode } from '../engine/theory';
import {
  BPM_MAX,
  BPM_MIN,
  DEFAULT_FRETBOARD_INLAY,
  DEFAULT_FRETBOARD_WOOD,
  FLASH_PACE_PRESETS,
  GUITAR_BUILD_PRESETS,
  RECALL_DELAY_PRESETS,
  isFretboardInlayId,
  isFretboardWoodId,
  isGuitarBuildPresetId,
  type ChordDisplayMode,
  type ChordsSubMode,
  type FretboardInlayId,
  type FretboardWoodId,
  type NotesSubMode,
  type PracticeMode,
  type QuizType,
  type ScaleDisplayMode,
  type ScalePlaySpeed,
  type ScalesSubMode,
  type StrumSpeed,
  type SubdivisionValue,
  type TimeSignatureId,
  type TuningPresetId,
} from '../data/presets';

const STORAGE_KEY = 'stringhabit_prefs_v1';
const LEGACY_STORAGE_KEY = 'fretflow_prefs_v1';

export interface StringHabitPrefs {
  readonly selectedStrings: number[];
  readonly noteFilter: NoteFilter;
  readonly accidentalStyle: AccidentalStyle;
  readonly soundEnabled: boolean;
  readonly hasSeenWelcome: boolean;
  readonly flashDurationMs: number;
  readonly recallMs: number;
  readonly quizType: QuizType;
  readonly tunerPreset: TuningPresetId;
  readonly tunerMode: TunerMode;
  readonly metroBpm: number;
  readonly metroTimeSig: TimeSignatureId;
  readonly metroSubdiv: SubdivisionValue;
  readonly metroAccentBeat1: boolean;
  readonly fretboardWood: FretboardWoodId;
  readonly fretboardInlay: FretboardInlayId;
  readonly fretboardPreset: string | null;
  readonly showFretNumbers: boolean;
  readonly notesSubMode: NotesSubMode;
  readonly scalesSubMode: ScalesSubMode;
  readonly scalesRootPc: number;
  readonly scalesType: ScaleTypeId;
  readonly scalesDisplayMode: ScaleDisplayMode;
  readonly scalesPlaySpeed: ScalePlaySpeed;
  readonly scalesAutoPlay: boolean;
  readonly scalesAscDesc: boolean;
  readonly practiceMode: PracticeMode;
  readonly freePractice: FreePracticeConfig;
  readonly freePracticeLoop: boolean;
  readonly chordsSubMode: ChordsSubMode;
  readonly chordsRootPc: number;
  readonly chordsQuality: ChordQualityId;
  readonly chordsDisplayMode: ChordDisplayMode;
  readonly chordsStrumSpeed: StrumSpeed;
  readonly chordsAutoPlay: boolean;
  readonly chordsPracticePreset: ChordProgressionPresetId;
  readonly chordsPracticeKeyPc: number;
  readonly chordsPracticeBarsPerChord: 1 | 2 | 4;
  readonly chordsCustomProgression: CustomChordSlot[];
  readonly chordsPracticeLoop: boolean;
  readonly chordsTempoRamp: TempoRampConfig;
}

const DEFAULT_PREFS: StringHabitPrefs = {
  selectedStrings: [6],
  noteFilter: 'all',
  accidentalStyle: 'sharp',
  soundEnabled: true,
  hasSeenWelcome: false,
  flashDurationMs: 1000,
  recallMs: 2500,
  quizType: 'mixed',
  tunerPreset: 'standard',
  tunerMode: 'guitar',
  metroBpm: 100,
  metroTimeSig: '4/4',
  metroSubdiv: 1,
  metroAccentBeat1: true,
  fretboardWood: DEFAULT_FRETBOARD_WOOD,
  fretboardInlay: DEFAULT_FRETBOARD_INLAY,
  fretboardPreset: null,
  showFretNumbers: false,
  notesSubMode: 'learn',
  scalesSubMode: 'learn',
  scalesRootPc: 9,
  scalesType: 'minor-pentatonic',
  scalesDisplayMode: 'notes',
  scalesPlaySpeed: 'medium',
  scalesAutoPlay: false,
  scalesAscDesc: false,
  practiceMode: 'free',
  freePractice: DEFAULT_FREE_PRACTICE_CONFIG,
  freePracticeLoop: true,
  chordsSubMode: 'learn',
  chordsRootPc: 7,
  chordsQuality: 'major',
  chordsDisplayMode: 'fingers',
  chordsStrumSpeed: 'medium',
  chordsAutoPlay: true,
  chordsPracticePreset: 'pop-1-5-6-4',
  chordsPracticeKeyPc: 7,
  chordsPracticeBarsPerChord: 2,
  chordsCustomProgression: DEFAULT_CUSTOM_PROGRESSION,
  chordsPracticeLoop: true,
  chordsTempoRamp: DEFAULT_TEMPO_RAMP_CONFIG,
};

function normalizeFretboardInlay(value: unknown): FretboardInlayId {
  if (isFretboardInlayId(value)) return value;
  if (value === 'vintage-trapezoids' || value === 'sculpted-trapezoids') {
    return 'acrylic-trapezoids';
  }
  if (value === 'classic-blocks') return 'mop-blocks';
  if (value === 'split-blocks') return 'super-split-blocks';
  return DEFAULT_PREFS.fretboardInlay;
}

function snapToNearestMs(value: number, allowed: readonly number[]): number {
  let best = allowed[0];
  let bestDist = Math.abs(value - best);
  for (let i = 1; i < allowed.length; i++) {
    const dist = Math.abs(value - allowed[i]);
    if (dist < bestDist) {
      best = allowed[i];
      bestDist = dist;
    }
  }
  return best;
}

function loadPrefs(): StringHabitPrefs {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return DEFAULT_PREFS;
    const saved = JSON.parse(raw) as Record<string, unknown>;

    const selectedStrings = Array.isArray(saved.selectedStrings)
      ? saved.selectedStrings
          .map((n) => Number(n))
          .filter((n) => Number.isInteger(n) && n >= 1 && n <= 6)
      : DEFAULT_PREFS.selectedStrings;

    const noteFilter: NoteFilter =
      saved.noteFilter === 'naturals' ||
      saved.noteFilter === 'accidentals' ||
      saved.noteFilter === 'markers'
        ? saved.noteFilter
        : 'all';

    const accidentalStyle: AccidentalStyle = saved.accidentalStyle === 'flat' ? 'flat' : 'sharp';

    const flashAllowed = FLASH_PACE_PRESETS.map((p) => p.ms);
    const rawFlash =
      typeof saved.flashDurationMs === 'number'
        ? saved.flashDurationMs
        : DEFAULT_PREFS.flashDurationMs;
    const flashDurationMs = snapToNearestMs(rawFlash, flashAllowed);

    const recallAllowed = RECALL_DELAY_PRESETS.map((p) => p.ms);
    let recallMs = DEFAULT_PREFS.recallMs;
    if (saved.thinkFirst === false) {
      recallMs = 0;
    } else if (typeof saved.recallMs === 'number') {
      recallMs = snapToNearestMs(saved.recallMs, recallAllowed);
    } else if (typeof saved.mysteryDurationMs === 'number') {
      recallMs = snapToNearestMs(saved.mysteryDurationMs, recallAllowed);
    }

    const quizType: QuizType =
      saved.quizType === 'fret-to-note' || saved.quizType === 'note-to-fret'
        ? saved.quizType
        : 'mixed';

    const tunerPreset: TuningPresetId =
      saved.tunerPreset === 'dropd' ||
      saved.tunerPreset === 'halfdown' ||
      saved.tunerPreset === 'openg'
        ? saved.tunerPreset
        : 'standard';

    const tunerMode: TunerMode = saved.tunerMode === 'chromatic' ? 'chromatic' : 'guitar';

    const metroBpm =
      typeof saved.metroBpm === 'number' && Number.isFinite(saved.metroBpm)
        ? Math.min(BPM_MAX, Math.max(BPM_MIN, Math.round(saved.metroBpm)))
        : DEFAULT_PREFS.metroBpm;

    const metroTimeSig: TimeSignatureId =
      saved.metroTimeSig === '2/4' || saved.metroTimeSig === '3/4' || saved.metroTimeSig === '6/8'
        ? saved.metroTimeSig
        : '4/4';

    const metroSubdiv: SubdivisionValue =
      saved.metroSubdiv === 2 || saved.metroSubdiv === 3 ? saved.metroSubdiv : 1;

    const fretboardWood: FretboardWoodId = isFretboardWoodId(saved.fretboardWood)
      ? saved.fretboardWood
      : DEFAULT_PREFS.fretboardWood;

    const fretboardInlay: FretboardInlayId = normalizeFretboardInlay(saved.fretboardInlay);

    const matchedSavedPreset = isGuitarBuildPresetId(saved.fretboardPreset)
      ? GUITAR_BUILD_PRESETS.find((preset) => preset.id === saved.fretboardPreset)
      : undefined;
    const fretboardPreset =
      matchedSavedPreset &&
      matchedSavedPreset.wood === fretboardWood &&
      matchedSavedPreset.inlay === fretboardInlay
        ? matchedSavedPreset.id
        : null;

    const showFretNumbers =
      typeof saved.showFretNumbers === 'boolean' ? saved.showFretNumbers : false;

    const notesSubMode: NotesSubMode = saved.notesSubMode === 'practice' ? 'practice' : 'learn';
    const scalesSubMode: ScalesSubMode = saved.scalesSubMode === 'practice' ? 'practice' : 'learn';
    const scalesRootPc =
      typeof saved.scalesRootPc === 'number' && Number.isFinite(saved.scalesRootPc)
        ? ((Math.round(saved.scalesRootPc) % 12) + 12) % 12
        : DEFAULT_PREFS.scalesRootPc;
    const scalesType: ScaleTypeId = isScaleTypeId(saved.scalesType)
      ? saved.scalesType
      : DEFAULT_PREFS.scalesType;
    const scalesDisplayMode: ScaleDisplayMode =
      saved.scalesDisplayMode === 'intervals' || saved.scalesDisplayMode === 'fingers'
        ? saved.scalesDisplayMode
        : 'notes';
    const scalesPlaySpeed: ScalePlaySpeed =
      saved.scalesPlaySpeed === 'slow' || saved.scalesPlaySpeed === 'fast'
        ? saved.scalesPlaySpeed
        : 'medium';
    const scalesAutoPlay = typeof saved.scalesAutoPlay === 'boolean' ? saved.scalesAutoPlay : false;
    const scalesAscDesc = typeof saved.scalesAscDesc === 'boolean' ? saved.scalesAscDesc : false;

    const practiceMode: PracticeMode = saved.practiceMode === 'routine' ? 'routine' : 'free';
    const freePractice = sanitizeFreePracticeConfig(saved.freePractice);
    const freePracticeLoop =
      typeof saved.freePracticeLoop === 'boolean' ? saved.freePracticeLoop : true;

    const chordsSubMode: ChordsSubMode = saved.chordsSubMode === 'practice' ? 'practice' : 'learn';
    const chordsRootPc =
      typeof saved.chordsRootPc === 'number' && Number.isFinite(saved.chordsRootPc)
        ? ((Math.round(saved.chordsRootPc) % 12) + 12) % 12
        : DEFAULT_PREFS.chordsRootPc;
    const chordsQuality: ChordQualityId = isChordQualityId(saved.chordsQuality)
      ? saved.chordsQuality
      : DEFAULT_PREFS.chordsQuality;
    const chordsDisplayMode: ChordDisplayMode =
      saved.chordsDisplayMode === 'notes' || saved.chordsDisplayMode === 'intervals'
        ? saved.chordsDisplayMode
        : 'fingers';
    const chordsStrumSpeed: StrumSpeed =
      saved.chordsStrumSpeed === 'slow' || saved.chordsStrumSpeed === 'fast'
        ? saved.chordsStrumSpeed
        : 'medium';
    const chordsAutoPlay = typeof saved.chordsAutoPlay === 'boolean' ? saved.chordsAutoPlay : true;
    const chordsPracticePreset: ChordProgressionPresetId = isChordProgressionPresetId(
      saved.chordsPracticePreset,
    )
      ? saved.chordsPracticePreset
      : DEFAULT_PREFS.chordsPracticePreset;
    const chordsPracticeKeyPc =
      typeof saved.chordsPracticeKeyPc === 'number' && Number.isFinite(saved.chordsPracticeKeyPc)
        ? ((Math.round(saved.chordsPracticeKeyPc) % 12) + 12) % 12
        : DEFAULT_PREFS.chordsPracticeKeyPc;
    const chordsPracticeBarsPerChord: 1 | 2 | 4 =
      saved.chordsPracticeBarsPerChord === 1 || saved.chordsPracticeBarsPerChord === 4
        ? saved.chordsPracticeBarsPerChord
        : 2;
    const chordsCustomProgression = sanitizeCustomProgression(saved.chordsCustomProgression);
    const chordsPracticeLoop =
      typeof saved.chordsPracticeLoop === 'boolean' ? saved.chordsPracticeLoop : true;
    const chordsTempoRamp = sanitizeTempoRampConfig(saved.chordsTempoRamp);

    return {
      selectedStrings: selectedStrings.length > 0 ? selectedStrings : [6],
      noteFilter,
      accidentalStyle,
      soundEnabled: typeof saved.soundEnabled === 'boolean' ? saved.soundEnabled : true,
      hasSeenWelcome: Boolean(saved.hasSeenWelcome),
      flashDurationMs,
      recallMs,
      quizType,
      tunerPreset,
      tunerMode,
      metroBpm,
      metroTimeSig,
      metroSubdiv,
      metroAccentBeat1: typeof saved.metroAccentBeat1 === 'boolean' ? saved.metroAccentBeat1 : true,
      fretboardWood,
      fretboardInlay,
      fretboardPreset,
      showFretNumbers,
      notesSubMode,
      scalesSubMode,
      scalesRootPc,
      scalesType,
      scalesDisplayMode,
      scalesPlaySpeed,
      scalesAutoPlay,
      scalesAscDesc,
      practiceMode,
      freePractice,
      freePracticeLoop,
      chordsSubMode,
      chordsRootPc,
      chordsQuality,
      chordsDisplayMode,
      chordsStrumSpeed,
      chordsAutoPlay,
      chordsPracticePreset,
      chordsPracticeKeyPc,
      chordsPracticeBarsPerChord,
      chordsCustomProgression,
      chordsPracticeLoop,
      chordsTempoRamp,
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function usePersistentPrefs() {
  const [prefs, setPrefs] = useState<StringHabitPrefs>(() => loadPrefs());

  useEffect(() => {
    guitarAudio.setEnabled(prefs.soundEnabled);
  }, [prefs.soundEnabled]);

  useEffect(() => {
    try {
      const payload = {
        ...prefs,
        thinkFirst: prefs.recallMs > 0,
        mysteryDurationMs: prefs.recallMs > 0 ? prefs.recallMs : 2500,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota/privacy errors
    }
  }, [prefs]);

  const updatePrefs = useCallback((patch: Partial<StringHabitPrefs>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
  }, []);

  return { prefs, updatePrefs };
}
