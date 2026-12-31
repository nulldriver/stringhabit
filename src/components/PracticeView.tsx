import React, { useEffect, useRef, useState } from 'react';
import {
  PRACTICE_MODE_OPTIONS,
  SUBDIVISION_OPTIONS,
  TIME_SIGNATURES,
  TIME_SIGNATURE_MAP,
  type FretboardInlayId,
  type FretboardWoodId,
  type PracticeMode,
  type SubdivisionValue,
  type TimeSignatureId,
} from '../data/presets';
import {
  PATTERN_CATEGORIES,
  PATTERN_DIRECTION_OPTIONS,
  createRoutineDraftFromFreePractice,
  type FreePracticeConfig,
  type PatternCategory,
  type PatternDirection,
  type PracticeRoutine,
  type RoutineSegment,
  type ScaleSequencePattern,
} from '../engine/patterns';
import type { AccidentalStyle, FretNote } from '../engine/theory';
import type { FreePracticeState } from '../hooks/useFreePractice';
import type { PracticeRoutineState } from '../hooks/usePracticeRoutine';
import { FreePracticePanel } from './FreePracticePanel';
import { PracticeRoutinePanel } from './PracticeRoutinePanel';
import { RoutineEditorModal } from './RoutineEditorModal';
import { RoutineFretboard } from './RoutineFretboard';

export interface PracticeViewProps {
  readonly practiceMode: PracticeMode;
  readonly bpm: number;
  readonly timeSignature: TimeSignatureId;
  readonly subdivision: SubdivisionValue;
  readonly accentBeat1: boolean;
  readonly countInEnabled: boolean;
  readonly guideToneEnabled: boolean;
  readonly accidentalStyle: AccidentalStyle;
  readonly fretboardWood: FretboardWoodId;
  readonly fretboardInlay?: FretboardInlayId;
  readonly showFretNumbers: boolean;
  readonly isRunning: boolean;
  readonly activeBeatIndex: number;
  readonly freePracticeConfig: FreePracticeConfig;
  readonly freePracticeSegment: RoutineSegment;
  readonly freePracticeState: FreePracticeState;
  readonly freePracticeLoop: boolean;
  readonly routines: readonly PracticeRoutine[];
  readonly activeRoutine: PracticeRoutine | null;
  readonly routineSegments: readonly RoutineSegment[];
  readonly currentRoutineSegment: RoutineSegment | null;
  readonly routineState: PracticeRoutineState;
  readonly routinePeekNotes: boolean;
  readonly onChangePracticeMode: (mode: PracticeMode) => void;
  readonly onChangeFreePracticeConfig: (config: FreePracticeConfig) => void;
  readonly onToggleFreePracticeLoop: () => void;
  readonly onToggleFreePracticeRun: () => void;
  readonly onRestartFreePractice: () => void;
  readonly onInspectFreePracticeFret: (note: FretNote) => void;
  readonly onStopFreePractice: () => void;
  readonly onSetBpm: (bpm: number) => void;
  readonly onStepBpm: (delta: number) => void;
  readonly onTapTempo: () => void;
  readonly onChangeTimeSig: (sig: TimeSignatureId) => void;
  readonly onChangeSubdivision: (subdiv: SubdivisionValue) => void;
  readonly onToggleAccentBeat1: () => void;
  readonly onToggleCountIn: () => void;
  readonly onToggleGuideTone: () => void;
  readonly onToggleRoutinePeek: () => void;
  readonly onToggleShowFretNumbers: () => void;
  readonly onSelectRoutine: (routineId: string) => void;
  readonly onCreateRoutine: (routine: Omit<PracticeRoutine, 'id' | 'isBuiltIn'>) => void;
  readonly onUpdateRoutine: (routine: PracticeRoutine) => void;
  readonly onDuplicateRoutine: (routineId: string) => void;
  readonly onDeleteRoutine: (routineId: string) => void;
  readonly onRestoreDefaultRoutine: () => void;
  readonly onToggleRoutineRun: () => void;
  readonly onRestartRoutine: () => void;
  readonly onPrevRoutineSegment: () => void;
  readonly onNextRoutineSegment: () => void;
  readonly onSelectRoutineSegment: (segmentIndex: number) => void;
  readonly onSelectRoutineTempoRound: (roundIndex: number) => void;
  readonly onInspectRoutineFret: (note: FretNote) => void;
  readonly onRoutineEditorOpenChange: (open: boolean) => void;
}

export const PracticeView: React.FC<PracticeViewProps> = ({
  practiceMode,
  bpm,
  timeSignature,
  subdivision,
  accentBeat1,
  countInEnabled,
  guideToneEnabled,
  accidentalStyle,
  fretboardWood,
  fretboardInlay,
  showFretNumbers,
  isRunning,
  activeBeatIndex,
  freePracticeConfig,
  freePracticeSegment,
  freePracticeState,
  freePracticeLoop,
  routines,
  activeRoutine,
  routineSegments,
  currentRoutineSegment,
  routineState,
  routinePeekNotes,
  onChangePracticeMode,
  onChangeFreePracticeConfig,
  onToggleFreePracticeLoop,
  onToggleFreePracticeRun,
  onRestartFreePractice,
  onInspectFreePracticeFret,
  onStopFreePractice,
  onSetBpm,
  onStepBpm,
  onTapTempo,
  onChangeTimeSig,
  onChangeSubdivision,
  onToggleAccentBeat1,
  onToggleCountIn,
  onToggleGuideTone,
  onToggleRoutinePeek,
  onToggleShowFretNumbers,
  onSelectRoutine,
  onCreateRoutine,
  onUpdateRoutine,
  onDuplicateRoutine,
  onDeleteRoutine,
  onRestoreDefaultRoutine,
  onToggleRoutineRun,
  onRestartRoutine,
  onPrevRoutineSegment,
  onNextRoutineSegment,
  onSelectRoutineSegment,
  onSelectRoutineTempoRound,
  onInspectRoutineFret,
  onRoutineEditorOpenChange,
}) => {
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorMode, setEditorMode] = useState<'create' | 'edit'>('create');
  const [editingRoutine, setEditingRoutine] = useState<PracticeRoutine | null>(null);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const optionsRef = useRef<HTMLDivElement | null>(null);
  const optionsButtonRef = useRef<HTMLButtonElement | null>(null);

  const beats = TIME_SIGNATURE_MAP[timeSignature].beats;
  const subdivLabel = SUBDIVISION_OPTIONS.find((opt) => opt.value === subdivision)?.label ?? 'Qtr';
  const showFretboard = practiceMode === 'free' || activeRoutine !== null;

  useEffect(() => {
    return () => {
      onRoutineEditorOpenChange(false);
    };
  }, [onRoutineEditorOpenChange]);

  useEffect(() => {
    if (!optionsOpen) return;
    const handleMouseDown = (e: MouseEvent) => {
      if (optionsRef.current && !optionsRef.current.contains(e.target as Node)) {
        setOptionsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        const shouldRestoreFocus = Boolean(
          optionsRef.current && optionsRef.current.contains(document.activeElement),
        );
        setOptionsOpen(false);
        if (shouldRestoreFocus) {
          optionsButtonRef.current?.focus();
        }
      }
    };
    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [optionsOpen]);

  const openNewRoutineEditor = () => {
    setOptionsOpen(false);
    setEditorMode('create');
    setEditingRoutine(null);
    setEditorOpen(true);
    onRoutineEditorOpenChange(true);
  };

  const openEditRoutineEditor = (routine: PracticeRoutine) => {
    setOptionsOpen(false);
    setEditorMode('edit');
    setEditingRoutine(routine);
    setEditorOpen(true);
    onRoutineEditorOpenChange(true);
  };

  const openSaveFromFreePractice = () => {
    setOptionsOpen(false);
    onStopFreePractice();
    setEditorMode('create');
    setEditingRoutine(createRoutineDraftFromFreePractice(freePracticeConfig, bpm));
    setEditorOpen(true);
    onRoutineEditorOpenChange(true);
  };

  const closeEditor = () => {
    setEditorOpen(false);
    setEditingRoutine(null);
    setEditorMode('create');
    onRoutineEditorOpenChange(false);
  };

  const handleSaveRoutine = (saved: PracticeRoutine) => {
    if (editorMode === 'edit') {
      onUpdateRoutine(saved);
    } else {
      onCreateRoutine({
        name: saved.name,
        description: saved.description,
        tempoLevels: saved.tempoLevels,
        steps: saved.steps,
      });
      if (practiceMode === 'free') {
        onChangePracticeMode('routine');
      }
    }
    closeEditor();
  };

  const handleSelectCategory = (nextCat: PatternCategory) => {
    if (nextCat === freePracticeConfig.category) return;
    onChangeFreePracticeConfig({
      ...freePracticeConfig,
      category: nextCat,
    });
  };

  return (
    <div className="flex flex-col gap-3" aria-label="Practice Mode">
      {/* Hero: Beat-Synced Fretboard at the Very Top */}
      {showFretboard && (
        <RoutineFretboard
          ariaLabel={
            practiceMode === 'free' ? 'Free Practice Fretboard' : 'Practice Routine Fretboard'
          }
          segment={practiceMode === 'free' ? freePracticeSegment : currentRoutineSegment}
          phase={practiceMode === 'free' ? freePracticeState.phase : routineState.phase}
          activeNote={
            practiceMode === 'free' ? freePracticeState.activeNote : routineState.activeNote
          }
          inspectedNote={
            practiceMode === 'free' ? freePracticeState.inspectedNote : routineState.inspectedNote
          }
          accidentalStyle={accidentalStyle}
          fretboardWood={fretboardWood}
          fretboardInlay={fretboardInlay}
          showFretNumbers={showFretNumbers}
          peekNotes={routinePeekNotes}
          pluckedStringNumber={
            practiceMode === 'free'
              ? freePracticeState.pluckedStringNumber
              : routineState.pluckedStringNumber
          }
          pluckSeq={practiceMode === 'free' ? freePracticeState.pluckSeq : routineState.pluckSeq}
          onTogglePeek={onToggleRoutinePeek}
          onToggleShowFretNumbers={onToggleShowFretNumbers}
          onFretClick={practiceMode === 'free' ? onInspectFreePracticeFret : onInspectRoutineFret}
        />
      )}

      {/* Unified Single-Row Practice Toolbar */}
      <section
        className="bg-surface dark:bg-surface relative flex flex-wrap items-center justify-between gap-2.5 rounded-md border border-white/8 px-3.5 py-2 lg:flex-nowrap dark:border-white/8"
        aria-label="Practice Controls"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2.5 lg:flex-nowrap">
          {/* Mode Switch */}
          <div
            className="bg-recessed dark:bg-recessed inline-flex shrink-0 gap-0.5 rounded-sm border border-white/8 p-[3px] dark:border-white/8"
            role="group"
            aria-label="Practice Mode"
          >
            {PRACTICE_MODE_OPTIONS.map((opt) => {
              const active = practiceMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangePracticeMode(opt.value)}
                  className={`rounded-[6px] px-2.5 py-1 text-[0.76rem] font-semibold whitespace-nowrap transition-all ${
                    active
                      ? 'bg-elevated text-ink-primary dark:bg-elevated dark:text-ink-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                      : 'text-ink-secondary hover:text-ink-primary dark:text-ink-secondary dark:hover:text-ink-primary bg-transparent'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <span className="hidden h-5 w-px shrink-0 bg-white/10 lg:block" aria-hidden="true" />

          {practiceMode === 'free' ? (
            <div className="flex min-w-0 flex-wrap items-center gap-2 lg:flex-nowrap">
              <select
                value={freePracticeConfig.category}
                aria-label="Pattern Type"
                onChange={(e) => handleSelectCategory(e.target.value as PatternCategory)}
                className="bg-recessed text-ink-primary focus:border-emerald w-full max-w-[230px] min-w-0 cursor-pointer rounded-sm border border-white/12 px-2.5 py-1.25 text-[0.78rem] font-semibold outline-none hover:border-white/20 sm:w-auto sm:min-w-[165px]"
              >
                {PATTERN_CATEGORIES.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>

              <div
                className="bg-recessed inline-flex shrink-0 gap-0.5 rounded-sm border border-white/8 p-[3px]"
                role="group"
                aria-label="Pattern Direction"
              >
                {PATTERN_DIRECTION_OPTIONS.map((opt) => {
                  const active = freePracticeConfig.direction === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        onChangeFreePracticeConfig({
                          ...freePracticeConfig,
                          direction: opt.value as PatternDirection,
                        })
                      }
                      className={`rounded-[6px] px-2 py-1 text-[0.74rem] font-semibold whitespace-nowrap transition-all ${
                        active
                          ? 'bg-elevated text-ink-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                          : 'text-ink-secondary hover:text-ink-primary bg-transparent'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              {freePracticeConfig.category !== 'spider' && (
                <select
                  value={
                    freePracticeConfig.playbackOrder === 'sequenced'
                      ? freePracticeConfig.sequencePattern
                      : 'linear'
                  }
                  aria-label="Scale Playback Order"
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === 'linear') {
                      onChangeFreePracticeConfig({
                        ...freePracticeConfig,
                        playbackOrder: 'linear',
                      });
                    } else {
                      onChangeFreePracticeConfig({
                        ...freePracticeConfig,
                        playbackOrder: 'sequenced',
                        sequencePattern: val as ScaleSequencePattern,
                      });
                    }
                  }}
                  className="bg-recessed text-ink-primary focus:border-cyan w-full max-w-[160px] min-w-0 cursor-pointer rounded-sm border border-white/12 px-2 py-1.25 text-[0.76rem] font-semibold outline-none hover:border-white/20 sm:w-auto"
                >
                  <option value="linear">Linear</option>
                  <option value="groups-of-3">Seq: 3s (1-2-3)</option>
                  <option value="groups-of-4">Seq: 4s (1-2-3-4)</option>
                  <option value="thirds">Seq: Thirds (1-3)</option>
                </select>
              )}
            </div>
          ) : routines.length > 0 && activeRoutine ? (
            <div className="flex min-w-0 flex-wrap items-center gap-1.5 lg:flex-nowrap">
              <select
                value={activeRoutine.id}
                aria-label="Select Routine"
                onChange={(e) => onSelectRoutine(e.target.value)}
                className="bg-recessed text-ink-primary focus:border-emerald w-full max-w-[260px] min-w-0 cursor-pointer rounded-sm border border-white/12 px-2.5 py-1.25 text-[0.78rem] font-semibold outline-none hover:border-white/20 sm:w-auto sm:min-w-[160px]"
              >
                {routines.map((routine) => (
                  <option key={routine.id} value={routine.id}>
                    {routine.name} ({routine.tempoLevels.join('→')})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={openNewRoutineEditor}
                className="bg-recessed text-ink-secondary hover:border-emerald/55 hover:text-emerald rounded-[7px] border border-dashed border-white/20 px-2.5 py-1 text-[0.74rem] font-semibold whitespace-nowrap transition-all"
              >
                + New
              </button>
              <button
                type="button"
                onClick={() => openEditRoutineEditor(activeRoutine)}
                className="bg-elevated text-ink-primary hover:bg-hover rounded-[7px] border border-white/12 px-2.5 py-1 text-[0.74rem] font-semibold whitespace-nowrap"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => onDuplicateRoutine(activeRoutine.id)}
                className="bg-elevated text-ink-secondary hover:text-ink-primary rounded-[7px] border border-white/12 px-2.5 py-1 text-[0.74rem] font-semibold whitespace-nowrap"
              >
                Copy
              </button>
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      `Delete "${activeRoutine.name}"? You can restore Morning Warmup anytime.`,
                    )
                  ) {
                    onDeleteRoutine(activeRoutine.id);
                  }
                }}
                className="bg-elevated text-coral/85 hover:text-coral rounded-[7px] border border-white/12 px-2.5 py-1 text-[0.74rem] font-semibold whitespace-nowrap"
              >
                Delete
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={openNewRoutineEditor}
              className="bg-recessed text-ink-secondary hover:border-emerald/55 hover:text-emerald rounded-[7px] border border-dashed border-white/20 px-2.5 py-1 text-[0.74rem] font-semibold whitespace-nowrap transition-all"
            >
              + New Routine
            </button>
          )}
        </div>

        {/* Right: Save as Routine + Options Popover */}
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {practiceMode === 'free' && (
            <button
              type="button"
              onClick={openSaveFromFreePractice}
              className="bg-recessed text-ink-secondary hover:border-emerald/55 hover:text-emerald rounded-sm border border-dashed border-white/20 px-2.5 py-1 text-[0.75rem] font-semibold whitespace-nowrap transition-all"
            >
              Save as Routine…
            </button>
          )}

          <div ref={optionsRef} className="lg:relative">
            <button
              ref={optionsButtonRef}
              type="button"
              aria-label="Practice Options"
              aria-expanded={optionsOpen}
              aria-haspopup="dialog"
              onClick={() => setOptionsOpen((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-sm border px-2.5 py-1 text-[0.76rem] font-semibold whitespace-nowrap transition-all ${
                optionsOpen
                  ? 'border-emerald/55 bg-emerald/15 text-emerald'
                  : 'bg-elevated text-ink-secondary hover:text-ink-primary border-white/12 hover:border-white/22'
              }`}
            >
              <span className="font-mono text-[0.74rem]">
                {timeSignature} · {subdivLabel}
              </span>
              {guideToneEnabled && (
                <span
                  className="bg-amber h-1.5 w-1.5 rounded-full shadow-[0_0_6px_rgba(245,158,11,0.7)]"
                  title="Guide Tone enabled"
                />
              )}
              <svg
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
                className={`h-3.5 w-3.5 transition-transform ${optionsOpen ? 'rotate-180' : ''}`}
              >
                <path
                  d="M4 6l4 4 4-4"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>

            {optionsOpen && (
              <div
                className={`bg-surface/98 absolute right-0 z-30 flex w-[280px] max-w-full flex-col gap-3.5 rounded-md border border-white/14 p-3.5 shadow-[0_18px_44px_rgba(0,0,0,0.58)] backdrop-blur-md lg:max-w-[calc(100vw-3rem)] ${
                  showFretboard ? 'bottom-[calc(100%+8px)]' : 'top-[calc(100%+8px)]'
                }`}
                role="dialog"
                aria-label="Practice Options"
              >
                <div className="flex flex-col gap-1.5">
                  <span className="text-ink-muted text-[0.7rem] font-semibold tracking-[0.04em] uppercase">
                    Time Signature
                  </span>
                  <div
                    className="bg-recessed grid grid-cols-4 gap-0.5 rounded-sm border border-white/8 p-[3px]"
                    role="group"
                    aria-label="Time Signature"
                  >
                    {TIME_SIGNATURES.map((sig) => {
                      const active = timeSignature === sig.id;
                      return (
                        <button
                          key={sig.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onChangeTimeSig(sig.id)}
                          className={`rounded-[6px] px-2 py-1 text-[0.76rem] font-semibold whitespace-nowrap transition-all ${
                            active
                              ? 'bg-elevated text-ink-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                              : 'text-ink-secondary hover:text-ink-primary bg-transparent'
                          }`}
                        >
                          {sig.id}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-ink-muted text-[0.7rem] font-semibold tracking-[0.04em] uppercase">
                    Subdivision
                  </span>
                  <div
                    className="bg-recessed grid grid-cols-3 gap-0.5 rounded-sm border border-white/8 p-[3px]"
                    role="group"
                    aria-label="Subdivision"
                  >
                    {SUBDIVISION_OPTIONS.map((opt) => {
                      const active = subdivision === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={active}
                          onClick={() => onChangeSubdivision(opt.value)}
                          className={`rounded-[6px] px-2 py-1 text-[0.76rem] font-semibold whitespace-nowrap transition-all ${
                            active
                              ? 'bg-elevated text-ink-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                              : 'text-ink-secondary hover:text-ink-primary bg-transparent'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 border-t border-white/8 pt-3">
                  <button
                    type="button"
                    aria-pressed={accentBeat1}
                    onClick={onToggleAccentBeat1}
                    className={`rounded-sm border px-3 py-1.5 text-left text-[0.78rem] font-semibold transition-all ${
                      accentBeat1
                        ? 'border-emerald/55 bg-emerald/15 text-emerald'
                        : 'bg-elevated text-ink-secondary hover:text-ink-primary border-white/8 hover:border-white/16'
                    }`}
                  >
                    Accent Beat 1
                  </button>
                  <button
                    type="button"
                    aria-pressed={countInEnabled}
                    onClick={onToggleCountIn}
                    className={`rounded-sm border px-3 py-1.5 text-left text-[0.78rem] font-semibold transition-all ${
                      countInEnabled
                        ? 'border-cyan/55 bg-cyan/15 text-ink-primary'
                        : 'bg-elevated text-ink-secondary hover:text-ink-primary border-white/8 hover:border-white/16'
                    }`}
                  >
                    Count-in (1 Bar)
                  </button>
                  <button
                    type="button"
                    aria-pressed={guideToneEnabled}
                    onClick={onToggleGuideTone}
                    className={`rounded-sm border px-3 py-1.5 text-left text-[0.78rem] font-semibold transition-all ${
                      guideToneEnabled
                        ? 'border-amber/55 bg-amber/15 text-amber-bright'
                        : 'bg-elevated text-ink-secondary hover:text-ink-primary border-white/8 hover:border-white/16'
                    }`}
                  >
                    Guide Tone
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {practiceMode === 'free' ? (
        <FreePracticePanel
          config={freePracticeConfig}
          state={freePracticeState}
          bpm={bpm}
          timeSignature={timeSignature}
          accentBeat1={accentBeat1}
          metronomeRunning={isRunning}
          activeBeatIndex={activeBeatIndex}
          accidentalStyle={accidentalStyle}
          loopEnabled={freePracticeLoop}
          onChangeConfig={onChangeFreePracticeConfig}
          onToggleLoop={onToggleFreePracticeLoop}
          onToggleRun={onToggleFreePracticeRun}
          onRestart={onRestartFreePractice}
          onSetBpm={onSetBpm}
          onStepBpm={onStepBpm}
          onTapTempo={onTapTempo}
        />
      ) : (
        <PracticeRoutinePanel
          activeRoutine={activeRoutine}
          segments={routineSegments}
          currentSegment={currentRoutineSegment}
          routineState={routineState}
          bpm={bpm}
          timeSignature={timeSignature}
          accentBeat1={accentBeat1}
          metronomeRunning={isRunning}
          activeBeatIndex={activeBeatIndex}
          subdivision={subdivision}
          countInEnabled={countInEnabled}
          onNewRoutine={openNewRoutineEditor}
          onRestoreDefault={onRestoreDefaultRoutine}
          onToggleRun={onToggleRoutineRun}
          onRestart={onRestartRoutine}
          onPrevSegment={onPrevRoutineSegment}
          onNextSegment={onNextRoutineSegment}
          onSelectSegment={onSelectRoutineSegment}
          onSelectTempoRound={onSelectRoutineTempoRound}
          onStepBpm={onStepBpm}
        />
      )}

      <RoutineEditorModal
        open={editorOpen}
        initialRoutine={editingRoutine}
        isEditingExisting={editorMode === 'edit'}
        accidentalStyle={accidentalStyle}
        subdivision={subdivision}
        beatsPerBar={beats}
        countInEnabled={countInEnabled}
        onSave={handleSaveRoutine}
        onClose={closeEditor}
      />
    </div>
  );
};

export default PracticeView;
