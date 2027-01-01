import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { guitarAudio } from '../engine/audio';
import { DEFAULT_CUSTOM_PROGRESSION, DEFAULT_TEMPO_RAMP_CONFIG } from '../engine/chords';
import { DEFAULT_FREE_PRACTICE_CONFIG } from '../engine/patterns';
import { usePersistentPrefs } from './usePersistentPrefs';

vi.mock('../engine/audio', () => ({
  guitarAudio: {
    setEnabled: vi.fn(),
  },
}));

const STORAGE_KEY = 'stringhabit_prefs_v1';
const LEGACY_STORAGE_KEY = 'fretflow_prefs_v1';

describe('usePersistentPrefs', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it('loads default preferences when storage is empty and syncs audio enabled state', () => {
    const { result } = renderHook(() => usePersistentPrefs());

    expect(result.current.prefs).toEqual({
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
      fretboardWood: 'rosewood',
      fretboardInlay: 'dots',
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
    });
    expect(guitarAudio.setEnabled).toHaveBeenCalledWith(true);
  });

  it('updates preferences, persists them to localStorage, and notifies guitarAudio', () => {
    const { result } = renderHook(() => usePersistentPrefs());

    act(() => {
      result.current.updatePrefs({
        selectedStrings: [6, 5],
        accidentalStyle: 'flat',
        soundEnabled: false,
        metroBpm: 132,
        fretboardWood: 'maple',
        fretboardInlay: 'super-split-blocks',
        fretboardPreset: null,
        showFretNumbers: true,
        notesSubMode: 'practice',
        scalesSubMode: 'practice',
        scalesRootPc: 7,
        scalesType: 'blues',
        scalesDisplayMode: 'intervals',
        scalesPlaySpeed: 'fast',
        scalesAutoPlay: true,
        scalesAscDesc: true,
        practiceMode: 'routine',
        freePracticeLoop: false,
        freePractice: {
          category: 'spider',
          rootPc: 0,
          fingerPattern: [1, 3, 2, 4],
          startFret: 3,
          direction: 'asc',
          playbackOrder: 'linear',
          sequencePattern: 'groups-of-3',
        },
      });
    });

    expect(result.current.prefs.selectedStrings).toEqual([6, 5]);
    expect(result.current.prefs.accidentalStyle).toBe('flat');
    expect(result.current.prefs.soundEnabled).toBe(false);
    expect(result.current.prefs.metroBpm).toBe(132);
    expect(result.current.prefs.fretboardWood).toBe('maple');
    expect(result.current.prefs.fretboardInlay).toBe('super-split-blocks');
    expect(result.current.prefs.showFretNumbers).toBe(true);
    expect(result.current.prefs.notesSubMode).toBe('practice');
    expect(result.current.prefs.scalesSubMode).toBe('practice');
    expect(result.current.prefs.scalesRootPc).toBe(7);
    expect(result.current.prefs.scalesType).toBe('blues');
    expect(result.current.prefs.scalesDisplayMode).toBe('intervals');
    expect(result.current.prefs.scalesPlaySpeed).toBe('fast');
    expect(result.current.prefs.scalesAutoPlay).toBe(true);
    expect(result.current.prefs.scalesAscDesc).toBe(true);
    expect(result.current.prefs.practiceMode).toBe('routine');
    expect(result.current.prefs.freePracticeLoop).toBe(false);
    expect(result.current.prefs.freePractice.category).toBe('spider');
    expect(result.current.prefs.freePractice.fingerPattern).toEqual([1, 3, 2, 4]);
    expect(guitarAudio.setEnabled).toHaveBeenLastCalledWith(false);

    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!) as Record<string, unknown>;
    expect(saved.selectedStrings).toEqual([6, 5]);
    expect(saved.accidentalStyle).toBe('flat');
    expect(saved.soundEnabled).toBe(false);
    expect(saved.metroBpm).toBe(132);
    expect(saved.fretboardWood).toBe('maple');
    expect(saved.fretboardInlay).toBe('super-split-blocks');
    expect(saved.showFretNumbers).toBe(true);
    expect(saved.notesSubMode).toBe('practice');
    expect(saved.practiceMode).toBe('routine');
    expect(saved.freePracticeLoop).toBe(false);
    expect((saved.freePractice as { startFret: number }).startFret).toBe(3);
  });

  it('sanitizes invalid, out-of-range, and legacy preference values', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        selectedStrings: [0, 9],
        metroBpm: 999,
        thinkFirst: false,
        noteFilter: 'invalid',
        quizType: 'unknown',
        fretboardWood: 'plastic',
        fretboardInlay: 'stars',
        showFretNumbers: 'yes',
        notesSubMode: 'bogus',
        scalesSubMode: 'bogus',
        scalesRootPc: 14,
        scalesType: 'bogus',
        scalesDisplayMode: 'bogus',
        scalesPlaySpeed: 'turbo',
        scalesAutoPlay: 'yes',
        scalesAscDesc: 'yes',
        practiceMode: 'bogus',
        freePracticeLoop: 'yes',
        freePractice: { category: 'nope', startFret: 99, direction: 'sideways' },
      }),
    );

    const { result } = renderHook(() => usePersistentPrefs());
    expect(result.current.prefs.selectedStrings).toEqual([6]);
    expect(result.current.prefs.metroBpm).toBe(220);
    expect(result.current.prefs.recallMs).toBe(0);
    expect(result.current.prefs.noteFilter).toBe('all');
    expect(result.current.prefs.quizType).toBe('mixed');
    expect(result.current.prefs.fretboardWood).toBe('rosewood');
    expect(result.current.prefs.fretboardInlay).toBe('dots');
    expect(result.current.prefs.showFretNumbers).toBe(false);
    expect(result.current.prefs.notesSubMode).toBe('learn');
    expect(result.current.prefs.scalesSubMode).toBe('learn');
    expect(result.current.prefs.scalesRootPc).toBe(2);
    expect(result.current.prefs.scalesType).toBe('minor-pentatonic');
    expect(result.current.prefs.scalesDisplayMode).toBe('notes');
    expect(result.current.prefs.scalesPlaySpeed).toBe('medium');
    expect(result.current.prefs.scalesAutoPlay).toBe(false);
    expect(result.current.prefs.scalesAscDesc).toBe(false);
    expect(result.current.prefs.practiceMode).toBe('free');
    expect(result.current.prefs.freePracticeLoop).toBe(true);
    expect(result.current.prefs.freePractice.category).toBe('minor-pentatonic');
    expect(result.current.prefs.freePractice.startFret).toBe(9);
    expect(result.current.prefs.freePractice.direction).toBe('asc-desc');
  });

  it('falls back to defaults when stored JSON is malformed', () => {
    localStorage.setItem(STORAGE_KEY, '{not valid json');

    const { result } = renderHook(() => usePersistentPrefs());
    expect(result.current.prefs.selectedStrings).toEqual([6]);
    expect(result.current.prefs.metroBpm).toBe(100);
    expect(result.current.prefs.recallMs).toBe(2500);
  });

  it('persists valid matching fretboardPreset and clears invalid or mismatched presets', () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        fretboardWood: 'rosewood',
        fretboardInlay: 'dots',
        fretboardPreset: 'fender-strat-rosewood',
      }),
    );
    const valid = renderHook(() => usePersistentPrefs());
    expect(valid.result.current.prefs.fretboardPreset).toBe('fender-strat-rosewood');
    valid.unmount();

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        fretboardWood: 'ebony',
        fretboardInlay: 'dots',
        fretboardPreset: 'fender-strat-rosewood',
      }),
    );
    const mismatched = renderHook(() => usePersistentPrefs());
    expect(mismatched.result.current.prefs.fretboardPreset).toBeNull();
    mismatched.unmount();

    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        fretboardWood: 'rosewood',
        fretboardInlay: 'dots',
        fretboardPreset: 'does-not-exist',
      }),
    );
    const unknown = renderHook(() => usePersistentPrefs());
    expect(unknown.result.current.prefs.fretboardPreset).toBeNull();
  });

  it('migrates legacy inlay IDs to the consolidated inlay set', () => {
    const migrations = [
      ['vintage-trapezoids', 'acrylic-trapezoids'],
      ['sculpted-trapezoids', 'acrylic-trapezoids'],
      ['classic-blocks', 'mop-blocks'],
      ['split-blocks', 'super-split-blocks'],
    ] as const;

    for (const [legacyId, expectedId] of migrations) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ fretboardInlay: legacyId }));
      const { result, unmount } = renderHook(() => usePersistentPrefs());
      expect(result.current.prefs.fretboardInlay).toBe(expectedId);
      unmount();
    }
  });

  it('migrates preferences saved under the legacy fretflow_prefs_v1 key', () => {
    localStorage.setItem(
      LEGACY_STORAGE_KEY,
      JSON.stringify({
        selectedStrings: [5, 4],
        accidentalStyle: 'flat',
        metroBpm: 140,
      }),
    );

    const { result } = renderHook(() => usePersistentPrefs());
    expect(result.current.prefs.selectedStrings).toEqual([5, 4]);
    expect(result.current.prefs.accidentalStyle).toBe('flat');
    expect(result.current.prefs.metroBpm).toBe(140);

    const migrated = JSON.parse(localStorage.getItem(STORAGE_KEY)!) as Record<string, unknown>;
    expect(migrated.selectedStrings).toEqual([5, 4]);
    expect(migrated.accidentalStyle).toBe('flat');
    expect(migrated.metroBpm).toBe(140);
  });
});
