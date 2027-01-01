import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_CUSTOM_PROGRESSION,
  DEFAULT_TEMPO_RAMP_CONFIG,
  buildProgressionChords,
  getChordVoicings,
} from '../engine/chords';
import { guitarAudio } from '../engine/audio';
import { ChordsView, type ChordsViewProps } from './ChordsView';

function makeProps(overrides: Partial<ChordsViewProps> = {}): ChordsViewProps {
  const rootPc = overrides.rootPc ?? 7;
  const quality = overrides.quality ?? 'major';
  const voicings = overrides.voicings ?? getChordVoicings(rootPc, quality);
  const practiceChords =
    overrides.practiceChords ??
    buildProgressionChords('pop-1-5-6-4', 7, 'sharp', DEFAULT_CUSTOM_PROGRESSION);

  return {
    subMode: 'learn',
    rootPc,
    quality,
    voicings,
    selectedVoicingIndex: 0,
    displayMode: 'fingers',
    strumSpeed: 'medium',
    autoPlay: true,
    accidentalStyle: 'sharp',
    fretboardWood: 'rosewood',
    fretboardInlay: 'dots',
    showFretNumbers: false,
    learnStrumSeq: 0,
    practicePreset: 'pop-1-5-6-4',
    practiceKeyPc: 7,
    practiceBarsPerChord: 2,
    practiceChords,
    currentPracticeChord: practiceChords[0],
    nextPracticeChord: practiceChords[1],
    practiceState: {
      phase: 'idle',
      chordIndex: 0,
      barInChord: 1,
      beatInChord: 0,
      beatsRemainingInChord: 8,
      loopCount: 1,
      changesCount: 0,
      countInBeat: 0,
      strumSeq: 0,
    },
    totalBeatsPerChord: 8,
    customProgression: DEFAULT_CUSTOM_PROGRESSION,
    bpm: 84,
    timeSignature: '4/4',
    accentBeat1: true,
    countInEnabled: true,
    autoStrumEnabled: true,
    loopEnabled: true,
    tempoRamp: DEFAULT_TEMPO_RAMP_CONFIG,
    metronomeRunning: false,
    activeBeatIndex: -1,
    onChangeSubMode: vi.fn(),
    onSelectRoot: vi.fn(),
    onSelectQuality: vi.fn(),
    onSelectVoicing: vi.fn(),
    onPrevVoicing: vi.fn(),
    onNextVoicing: vi.fn(),
    onChangeDisplayMode: vi.fn(),
    onChangeStrumSpeed: vi.fn(),
    onToggleAutoPlay: vi.fn(),
    onStrum: vi.fn(),
    onArpeggiate: vi.fn(),
    onToggleShowFretNumbers: vi.fn(),
    onChangePracticePreset: vi.fn(),
    onChangePracticeKey: vi.fn(),
    onChangeBarsPerChord: vi.fn(),
    onSaveCustomProgression: vi.fn(),
    onTogglePracticeRun: vi.fn(),
    onRestartPractice: vi.fn(),
    onToggleLoop: vi.fn(),
    onSelectPracticeChord: vi.fn(),
    onSetBpm: vi.fn(),
    onStepBpm: vi.fn(),
    onTapTempo: vi.fn(),
    onChangeTimeSig: vi.fn(),
    onToggleAccentBeat1: vi.fn(),
    onToggleCountIn: vi.fn(),
    onToggleAutoStrum: vi.fn(),
    onChangeTempoRamp: vi.fn(),
    ...overrides,
  };
}

describe('ChordsView', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(guitarAudio, 'pluck').mockImplementation(() => {});
    vi.spyOn(guitarAudio, 'strum').mockImplementation(() => {});
    HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
      this.open = false;
    };
  });

  it('renders Learn explorer with fretboard, diagram, formula audition, and controls', () => {
    const props = makeProps();
    render(<ChordsView {...props} />);

    expect(screen.getByLabelText('Chord Explorer Fretboard')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'G' })).toBeTruthy();
    expect(screen.getByText('G Major')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Strum.*Space/ }));
    expect(props.onStrum).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Arpeggio' }));
    expect(props.onArpeggiate).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'R · G' }));
    expect(guitarAudio.pluck).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Minor' }));
    expect(props.onSelectQuality).toHaveBeenCalledWith('minor');

    fireEvent.click(screen.getByRole('button', { name: 'Notes' }));
    expect(props.onChangeDisplayMode).toHaveBeenCalledWith('notes');

    fireEvent.click(screen.getByRole('button', { name: 'Peek All Voicings' }));
    expect(
      screen.getByRole('button', { name: 'Peek All Voicings' }).getAttribute('aria-pressed'),
    ).toBe('true');
  });

  it('renders Practice deck with Now Playing / Next Up diagrams, timeline, and Tempo Ramp', () => {
    const props = makeProps({ subMode: 'practice' });
    render(<ChordsView {...props} />);

    expect(screen.getByLabelText('Chord Practice Fretboard')).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Current chord G Major' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Next chord D Major' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /vi · Em/ }));
    expect(props.onSelectPracticeChord).toHaveBeenCalledWith(2);

    fireEvent.click(screen.getByRole('button', { name: /Tempo Ramp:/ }));
    expect(props.onChangeTempoRamp).toHaveBeenCalledWith({
      ...DEFAULT_TEMPO_RAMP_CONFIG,
      enabled: true,
    });

    fireEvent.click(screen.getByRole('button', { name: '+ Custom Drill' }));
    const dialog = screen.getByRole('dialog', { name: 'Custom Chord Drill' });
    fireEvent.click(within(dialog).getByRole('button', { name: 'Am ↔ F' }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Use Drill' }));
    expect(props.onSaveCustomProgression).toHaveBeenCalledTimes(1);
  });

  it('shows End of Progression and hides Next badge on final chord when loop is off', () => {
    const practiceChords = buildProgressionChords(
      'two-chord-switch',
      7,
      'sharp',
      DEFAULT_CUSTOM_PROGRESSION,
    );
    const props = makeProps({
      subMode: 'practice',
      loopEnabled: false,
      practiceChords,
      currentPracticeChord: practiceChords[1],
      nextPracticeChord: null,
      practiceState: {
        phase: 'playing',
        chordIndex: 1,
        barInChord: 1,
        beatInChord: 0,
        beatsRemainingInChord: 8,
        loopCount: 1,
        changesCount: 1,
        countInBeat: 0,
        strumSeq: 1,
      },
    });
    render(<ChordsView {...props} />);

    expect(screen.getByText('End of Progression')).toBeTruthy();
    expect(screen.getByText('Finish')).toBeTruthy();
    expect(screen.getByText('Done')).toBeTruthy();
    expect(screen.queryByRole('img', { name: /^Next chord/ })).toBeNull();
    expect(screen.queryByText('Next')).toBeNull();
  });
});
