import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { guitarAudio } from '../engine/audio';
import {
  DEFAULT_FREE_PRACTICE_CONFIG,
  DEFAULT_MORNING_ROUTINE,
  compileFreePracticeSegment,
  compileRoutineSegments,
} from '../engine/patterns';
import { getFullNeckScaleNotes, getScalePositions } from '../engine/scales';
import { ScalesView, type ScalesViewProps } from './ScalesView';

function renderScalesView(overrides: Partial<ScalesViewProps> = {}) {
  const learnRootPc = overrides.learnRootPc ?? 9;
  const learnScaleType = overrides.learnScaleType ?? 'minor-pentatonic';
  const freePracticeConfig = overrides.freePracticeConfig ?? DEFAULT_FREE_PRACTICE_CONFIG;

  const props: ScalesViewProps = {
    subMode: 'learn',
    learnRootPc,
    learnScaleType,
    learnPositions: getScalePositions(learnRootPc, learnScaleType),
    selectedPositionIndex: 0,
    learnFullNeckNotes: getFullNeckScaleNotes(learnRootPc, learnScaleType, 15),
    displayMode: 'notes',
    playSpeed: 'medium',
    autoPlay: false,
    ascDesc: false,
    isPreviewPlaying: false,
    previewNote: null,
    previewPluckedString: null,
    previewPluckSeq: 0,
    practiceMode: 'free',
    bpm: 120,
    timeSignature: '4/4',
    subdivision: 1,
    accentBeat1: true,
    countInEnabled: true,
    guideToneEnabled: false,
    accidentalStyle: 'sharp',
    fretboardWood: 'rosewood',
    showFretNumbers: false,
    isRunning: false,
    activeBeatIndex: -1,
    freePracticeConfig,
    freePracticeSegment: compileFreePracticeSegment(freePracticeConfig),
    freePracticeState: {
      phase: 'idle',
      noteIndex: -1,
      loopCount: 1,
      countInBeat: 0,
      countInRemainingSteps: 0,
      activeNote: null,
      inspectedNote: null,
      pluckedStringNumber: null,
      pluckSeq: 0,
    },
    freePracticeLoop: true,
    routines: [DEFAULT_MORNING_ROUTINE],
    activeRoutine: DEFAULT_MORNING_ROUTINE,
    routineSegments: compileRoutineSegments(DEFAULT_MORNING_ROUTINE),
    currentRoutineSegment: compileRoutineSegments(DEFAULT_MORNING_ROUTINE)[0],
    routineState: {
      phase: 'idle',
      tempoRoundIndex: 0,
      segmentIndex: 0,
      noteIndex: -1,
      countInBeat: 0,
      countInRemainingSteps: 0,
      activeNote: null,
      inspectedNote: null,
      pluckedStringNumber: null,
      pluckSeq: 0,
    },
    routinePeekNotes: false,
    onChangeSubMode: vi.fn(),
    onSelectLearnRoot: vi.fn(),
    onSelectLearnScaleType: vi.fn(),
    onSelectPosition: vi.fn(),
    onPrevPosition: vi.fn(),
    onNextPosition: vi.fn(),
    onChangeDisplayMode: vi.fn(),
    onChangePlaySpeed: vi.fn(),
    onToggleAutoPlay: vi.fn(),
    onToggleAscDesc: vi.fn(),
    onTogglePlayScale: vi.fn(),
    onChangePracticeMode: vi.fn(),
    onChangeFreePracticeConfig: vi.fn(),
    onToggleFreePracticeLoop: vi.fn(),
    onToggleFreePracticeRun: vi.fn(),
    onRestartFreePractice: vi.fn(),
    onInspectFreePracticeFret: vi.fn(),
    onStopFreePractice: vi.fn(),
    onSetBpm: vi.fn(),
    onStepBpm: vi.fn(),
    onTapTempo: vi.fn(),
    onChangeTimeSig: vi.fn(),
    onChangeSubdivision: vi.fn(),
    onToggleAccentBeat1: vi.fn(),
    onToggleCountIn: vi.fn(),
    onToggleGuideTone: vi.fn(),
    onToggleRoutinePeek: vi.fn(),
    onToggleShowFretNumbers: vi.fn(),
    onSelectRoutine: vi.fn(),
    onCreateRoutine: vi.fn(),
    onUpdateRoutine: vi.fn(),
    onDuplicateRoutine: vi.fn(),
    onDeleteRoutine: vi.fn(),
    onRestoreDefaultRoutine: vi.fn(),
    onToggleRoutineRun: vi.fn(),
    onRestartRoutine: vi.fn(),
    onPrevRoutineSegment: vi.fn(),
    onNextRoutineSegment: vi.fn(),
    onSelectRoutineSegment: vi.fn(),
    onSelectRoutineTempoRound: vi.fn(),
    onInspectRoutineFret: vi.fn(),
    onRoutineEditorOpenChange: vi.fn(),
    ...overrides,
  };
  return { ...render(<ScalesView {...props} />), props };
}

describe('ScalesView', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(guitarAudio, 'pluck').mockImplementation(() => {});
    HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
      this.open = false;
    };
  });

  it('renders Learn explorer with fretboard, diagram, formula audition, and controls', () => {
    const { props } = renderScalesView({ subMode: 'learn' });

    expect(screen.getByLabelText('Scale Explorer Fretboard')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'A' })).toBeTruthy();
    expect(screen.getByText('R · A')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'R · A' }));
    expect(guitarAudio.pluck).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Play.*Space/ }));
    expect(props.onTogglePlayScale).toHaveBeenCalledTimes(1);

    const ascDescBtn = screen.getByRole('button', { name: 'Asc & Desc' });
    expect(ascDescBtn.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(ascDescBtn);
    expect(props.onToggleAscDesc).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Blues' }));
    expect(props.onSelectLearnScaleType).toHaveBeenCalledWith('blues');

    fireEvent.click(screen.getByRole('button', { name: 'Pos 3' }));
    expect(props.onSelectPosition).toHaveBeenCalledWith(2);

    fireEvent.click(screen.getByRole('button', { name: 'Intervals' }));
    expect(props.onChangeDisplayMode).toHaveBeenCalledWith('intervals');

    fireEvent.click(screen.getByRole('button', { name: 'Show Full Neck' }));
    expect(
      screen.getByRole('button', { name: 'Show Full Neck' }).getAttribute('aria-pressed'),
    ).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: 'Scale Audio Options' }));
    const audioDialog = screen.getByRole('dialog', { name: 'Scale Audio Options' });
    fireEvent.click(within(audioDialog).getByRole('button', { name: 'Fast' }));
    expect(props.onChangePlaySpeed).toHaveBeenCalledWith('fast');
    fireEvent.click(within(audioDialog).getByRole('button', { name: 'Auto-Play on Select' }));
    expect(props.onToggleAutoPlay).toHaveBeenCalledTimes(1);

    const subModeGroup = screen.getByRole('group', { name: 'Scales Sub-Mode' });
    fireEvent.click(within(subModeGroup).getByRole('button', { name: 'Practice' }));
    expect(props.onChangeSubMode).toHaveBeenCalledWith('practice');
  });

  it('switches between Free and Routines via the toolbar Mode control in Practice sub-mode', () => {
    const onChangePracticeMode = vi.fn();
    const { rerender, props } = renderScalesView({
      subMode: 'practice',
      practiceMode: 'free',
      onChangePracticeMode,
    });

    const modeGroup = screen.getByRole('group', { name: 'Practice Mode' });
    expect(
      within(modeGroup).getByRole('button', { name: 'Free' }).getAttribute('aria-pressed'),
    ).toBe('true');
    expect(screen.getByLabelText('Free Practice Player')).toBeTruthy();
    const freeFretboard = screen.getByLabelText('Free Practice Fretboard');
    const toolbar = screen.getByLabelText('Scales Controls');
    const freeControls = screen.getByLabelText('Free Practice Playback Controls');
    expect(
      freeFretboard.compareDocumentPosition(toolbar) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      toolbar.compareDocumentPosition(freeControls) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    fireEvent.click(within(modeGroup).getByRole('button', { name: 'Routines' }));
    expect(onChangePracticeMode).toHaveBeenCalledWith('routine');

    rerender(<ScalesView {...props} subMode="practice" practiceMode="routine" />);
    expect(screen.getByLabelText('Practice Routine Player')).toBeTruthy();
    expect(screen.getByLabelText('Select Routine')).toBeTruthy();

    const fretboard = screen.getByLabelText('Practice Routine Fretboard');
    const routineToolbar = screen.getByLabelText('Scales Controls');
    const controls = screen.getByLabelText('Routine Playback Controls');
    expect(
      fretboard.compareDocumentPosition(routineToolbar) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      routineToolbar.compareDocumentPosition(controls) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('updates pattern type (preserving direction), direction, and scale playback order from the Practice toolbar', () => {
    const onChangeFreePracticeConfig = vi.fn();
    const { rerender, props } = renderScalesView({
      subMode: 'practice',
      onChangeFreePracticeConfig,
    });

    fireEvent.change(screen.getByLabelText('Scale Playback Order'), {
      target: { value: 'thirds' },
    });
    expect(onChangeFreePracticeConfig).toHaveBeenLastCalledWith({
      ...DEFAULT_FREE_PRACTICE_CONFIG,
      playbackOrder: 'sequenced',
      sequencePattern: 'thirds',
    });

    fireEvent.change(screen.getByLabelText('Pattern Type'), { target: { value: 'spider' } });
    expect(onChangeFreePracticeConfig).toHaveBeenLastCalledWith({
      ...DEFAULT_FREE_PRACTICE_CONFIG,
      category: 'spider',
    });

    const dirGroup = screen.getByRole('group', { name: 'Pattern Direction' });
    fireEvent.click(within(dirGroup).getByRole('button', { name: 'Descend' }));
    expect(onChangeFreePracticeConfig).toHaveBeenLastCalledWith({
      ...DEFAULT_FREE_PRACTICE_CONFIG,
      direction: 'desc',
    });

    rerender(
      <ScalesView
        {...props}
        subMode="practice"
        freePracticeConfig={{ ...DEFAULT_FREE_PRACTICE_CONFIG, category: 'spider' }}
      />,
    );
    expect(screen.queryByLabelText('Scale Playback Order')).toBeNull();
  });

  it('opens the Practice Options popover, updates settings, and closes on Escape', () => {
    const onChangeTimeSig = vi.fn();
    const onChangeSubdivision = vi.fn();
    const onToggleAccentBeat1 = vi.fn();
    const onToggleCountIn = vi.fn();
    const onToggleGuideTone = vi.fn();

    renderScalesView({
      subMode: 'practice',
      onChangeTimeSig,
      onChangeSubdivision,
      onToggleAccentBeat1,
      onToggleCountIn,
      onToggleGuideTone,
    });

    const trigger = screen.getByRole('button', { name: 'Practice Options' });
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('dialog', { name: 'Practice Options' })).toBeNull();

    fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');

    const popover = screen.getByRole('dialog', { name: 'Practice Options' });
    const timeSigBtn = within(popover).getByRole('button', { name: '3/4' });
    timeSigBtn.focus();
    fireEvent.click(timeSigBtn);
    expect(onChangeTimeSig).toHaveBeenCalledWith('3/4');

    fireEvent.click(within(popover).getByRole('button', { name: 'Triplet' }));
    expect(onChangeSubdivision).toHaveBeenCalledWith(3);

    fireEvent.click(within(popover).getByRole('button', { name: 'Accent Beat 1' }));
    expect(onToggleAccentBeat1).toHaveBeenCalledTimes(1);

    fireEvent.click(within(popover).getByRole('button', { name: 'Count-in (1 Bar)' }));
    expect(onToggleCountIn).toHaveBeenCalledTimes(1);

    const guideToneBtn = within(popover).getByRole('button', { name: 'Guide Tone' });
    guideToneBtn.focus();
    fireEvent.click(guideToneBtn);
    expect(onToggleGuideTone).toHaveBeenCalledTimes(1);

    expect(popover.className).toContain('bottom-[calc(100%+8px)]');
    expect(popover.className).toContain('max-w-full');
    expect(popover.className).toContain('lg:max-w-[calc(100vw-3rem)]');
    expect(trigger.parentElement?.classList.contains('lg:relative')).toBe(true);
    expect(trigger.parentElement?.classList.contains('relative')).toBe(false);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('dialog', { name: 'Practice Options' })).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('opens the Practice Options popover downward when no routines remain and allows toolbar wrapping', () => {
    renderScalesView({
      subMode: 'practice',
      practiceMode: 'routine',
      routines: [],
      activeRoutine: null,
      routineSegments: [],
      currentRoutineSegment: null,
    });

    const toolbar = screen.getByLabelText('Scales Controls');
    expect(toolbar.classList.contains('flex-wrap')).toBe(true);
    expect(toolbar.classList.contains('lg:flex-nowrap')).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: 'Practice Options' }));
    const popover = screen.getByRole('dialog', { name: 'Practice Options' });
    expect(popover.className).toContain('top-[calc(100%+8px)]');
    expect(popover.className).not.toContain('bottom-[calc(100%+8px)]');
  });

  it('opens routine selector and actions in Routines mode toolbar', () => {
    const onDuplicateRoutine = vi.fn();
    const onDeleteRoutine = vi.fn();
    const confirmSpy = vi.spyOn(window, 'confirm').mockReturnValue(true);

    renderScalesView({
      subMode: 'practice',
      practiceMode: 'routine',
      onDuplicateRoutine,
      onDeleteRoutine,
    });

    expect(screen.getByLabelText('Select Routine')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Copy' }));
    expect(onDuplicateRoutine).toHaveBeenCalledWith(DEFAULT_MORNING_ROUTINE.id);

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(confirmSpy).toHaveBeenCalled();
    expect(onDeleteRoutine).toHaveBeenCalledWith(DEFAULT_MORNING_ROUTINE.id);

    confirmSpy.mockRestore();
  });

  it('opens the Create Practice Routine modal pre-populated from Free Practice and creates it', () => {
    const onStopFreePractice = vi.fn();
    const onCreateRoutine = vi.fn();
    const onUpdateRoutine = vi.fn();
    const onChangePracticeMode = vi.fn();

    renderScalesView({
      subMode: 'practice',
      practiceMode: 'free',
      bpm: 132,
      freePracticeConfig: {
        category: 'major-3nps',
        rootPc: 0,
        fingerPattern: [1, 4, 2, 3],
        startFret: 1,
        direction: 'asc-desc',
        playbackOrder: 'linear',
        sequencePattern: 'groups-of-3',
      },
      onStopFreePractice,
      onCreateRoutine,
      onUpdateRoutine,
      onChangePracticeMode,
    });

    fireEvent.click(screen.getByRole('button', { name: 'Save as Routine…' }));
    expect(onStopFreePractice).toHaveBeenCalledTimes(1);

    expect(screen.getByRole('heading', { name: 'New Practice Routine' })).toBeTruthy();
    const nameInput = screen.getByPlaceholderText('e.g. Morning Warmup') as HTMLInputElement;
    expect(nameInput.value).toBe('C Major (Ionian) 3NPS');

    fireEvent.click(screen.getByRole('button', { name: 'Save Routine' }));
    expect(onUpdateRoutine).not.toHaveBeenCalled();
    expect(onCreateRoutine).toHaveBeenCalledTimes(1);
    expect(onCreateRoutine.mock.calls[0][0].name).toBe('C Major (Ionian) 3NPS');
    expect(onCreateRoutine.mock.calls[0][0].tempoLevels).toEqual([132]);
    expect(onChangePracticeMode).toHaveBeenCalledWith('routine');
  });

  it('invokes onToggleShowFretNumbers when clicking Show Fret Numbers on the Scales fretboard', () => {
    const onToggleShowFretNumbers = vi.fn();
    renderScalesView({ subMode: 'practice', onToggleShowFretNumbers });

    const showBtn = screen.getByRole('button', { name: 'Show Fret Numbers' });
    expect(showBtn.getAttribute('aria-pressed')).toBe('false');
    fireEvent.click(showBtn);
    expect(onToggleShowFretNumbers).toHaveBeenCalledTimes(1);
  });
});
