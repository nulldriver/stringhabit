import React, { useEffect, useRef, useState } from 'react';
import {
  PRACTICE_MODE_OPTIONS,
  SCALES_SUBMODE_OPTIONS,
  SCALE_PLAY_SPEED_OPTIONS,
  SUBDIVISION_OPTIONS,
  TIME_SIGNATURES,
  TIME_SIGNATURE_MAP,
  type FretboardInlayId,
  type FretboardWoodId,
  type PracticeMode,
  type ScaleDisplayMode,
  type ScalePlaySpeed,
  type ScalesSubMode,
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
import type {
  FullNeckScaleNote,
  ScalePosition,
  ScalePositionNote,
  ScaleTypeId,
} from '../engine/scales';
import type { AccidentalStyle, FretNote } from '../engine/theory';
import type { FreePracticeState } from '../hooks/useFreePractice';
import type { PracticeRoutineState } from '../hooks/usePracticeRoutine';
import { FreePracticePanel } from './FreePracticePanel';
import { PracticeRoutinePanel } from './PracticeRoutinePanel';
import { RoutineEditorModal } from './RoutineEditorModal';
import { RoutineFretboard } from './RoutineFretboard';
import { ScaleFretboard } from './ScaleFretboard';
import { ScalesLearnPanel } from './ScalesLearnPanel';

export interface ScalesViewProps {
  readonly subMode: ScalesSubMode;
  // Learn props
  readonly learnRootPc: number;
  readonly learnScaleType: ScaleTypeId;
  readonly learnPositions: readonly ScalePosition[];
  readonly selectedPositionIndex: number;
  readonly learnFullNeckNotes: readonly FullNeckScaleNote[];
  readonly displayMode: ScaleDisplayMode;
  readonly playSpeed: ScalePlaySpeed;
  readonly autoPlay: boolean;
  readonly ascDesc: boolean;
  readonly isPreviewPlaying: boolean;
  readonly previewNote: ScalePositionNote | null;
  readonly previewPluckedString: number | null;
  readonly previewPluckSeq: number;
  // Practice props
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
  // Learn handlers
  readonly onChangeSubMode: (mode: ScalesSubMode) => void;
  readonly onSelectLearnRoot: (rootPc: number) => void;
  readonly onSelectLearnScaleType: (scaleType: ScaleTypeId) => void;
  readonly onSelectPosition: (index: number) => void;
  readonly onPrevPosition: () => void;
  readonly onNextPosition: () => void;
  readonly onChangeDisplayMode: (mode: ScaleDisplayMode) => void;
  readonly onChangePlaySpeed: (speed: ScalePlaySpeed) => void;
  readonly onToggleAutoPlay: () => void;
  readonly onToggleAscDesc: () => void;
  readonly onTogglePlayScale: () => void;
  // Practice handlers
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

export const ScalesView: React.FC<ScalesViewProps> = ({
  subMode,
  learnRootPc,
  learnScaleType,
  learnPositions,
  selectedPositionIndex,
  learnFullNeckNotes,
  displayMode,
  playSpeed,
  autoPlay,
  ascDesc,
  isPreviewPlaying,
  previewNote,
  previewPluckedString,
  previewPluckSeq,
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
  onChangeSubMode,
  onSelectLearnRoot,
  onSelectLearnScaleType,
  onSelectPosition,
  onPrevPosition,
  onNextPosition,
  onChangeDisplayMode,
  onChangePlaySpeed,
  onToggleAutoPlay,
  onToggleAscDesc,
  onTogglePlayScale,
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
  const [showFullNeck, setShowFullNeck] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorMode, setEditorMode] = useState<'create' | 'edit'>('create');
  const [editingRoutine, setEditingRoutine] = useState<PracticeRoutine | null>(null);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const optionsRef = useRef<HTMLDivElement | null>(null);
  const optionsButtonRef = useRef<HTMLButtonElement | null>(null);

  const beats = TIME_SIGNATURE_MAP[timeSignature].beats;
  const subdivLabel = SUBDIVISION_OPTIONS.find((opt) => opt.value === subdivision)?.label ?? 'Qtr';
  const speedLabel =
    SCALE_PLAY_SPEED_OPTIONS.find((opt) => opt.value === playSpeed)?.label ?? 'Medium';
  const showPracticeFretboard = practiceMode === 'free' || activeRoutine !== null;
  const safePosIdx = Math.min(selectedPositionIndex, Math.max(0, learnPositions.length - 1));
  const activeLearnPosition = learnPositions[safePosIdx] ?? null;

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
    <div className="flex flex-col gap-3" aria-label="Scales Mode">
      {/* Hero Fretboard */}
      {subMode === 'learn' ? (
        <ScaleFretboard
          position={activeLearnPosition}
          fullNeckNotes={learnFullNeckNotes}
          displayMode={displayMode}
          showFullNeck={showFullNeck}
          fretboardWood={fretboardWood}
          fretboardInlay={fretboardInlay}
          showFretNumbers={showFretNumbers}
          previewNote={previewNote}
          pluckedStringNumber={previewPluckedString}
          pluckSeq={previewPluckSeq}
          onChangeDisplayMode={onChangeDisplayMode}
          onToggleShowFullNeck={() => setShowFullNeck((prev) => !prev)}
          onToggleShowFretNumbers={onToggleShowFretNumbers}
        />
      ) : (
        showPracticeFretboard && (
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
        )
      )}

      {/* Unified Single-Row Scales Toolbar */}
      <section
        className="bg-surface dark:bg-surface relative flex flex-wrap items-center justify-between gap-2.5 rounded-md border border-white/8 px-3.5 py-2 lg:flex-nowrap dark:border-white/8"
        aria-label="Scales Controls"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2.5 lg:flex-nowrap">
          {/* Sub-mode switch matching Chords amber pill */}
          <div
            className="bg-recessed inline-flex shrink-0 gap-0.5 rounded-sm border border-white/8 p-[3px]"
            role="group"
            aria-label="Scales Sub-Mode"
          >
            {SCALES_SUBMODE_OPTIONS.map((opt) => {
              const active = subMode === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    setOptionsOpen(false);
                    onChangeSubMode(opt.value);
                  }}
                  className={`rounded-[6px] px-2.5 py-1 text-[0.76rem] font-semibold whitespace-nowrap transition-all ${
                    active
                      ? 'bg-amber text-canvas shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]'
                      : 'text-ink-secondary hover:text-ink-primary bg-transparent'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <span className="hidden h-5 w-px shrink-0 bg-white/10 lg:block" aria-hidden="true" />

          {subMode === 'learn' ? (
            <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap">
              <span className="text-ink-secondary font-mono text-[0.75rem] whitespace-nowrap">
                Pos {safePosIdx + 1} of {learnPositions.length}
                {activeLearnPosition && (
                  <>
                    {' '}
                    ·{' '}
                    <strong className="text-ink-primary font-semibold">
                      Frets {activeLearnPosition.minFret}–{activeLearnPosition.maxFret}
                    </strong>
                  </>
                )}
              </span>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={learnPositions.length <= 1}
                  onClick={onPrevPosition}
                  className="bg-elevated text-ink-primary hover:bg-hover rounded-[7px] border border-white/12 px-2 py-1 text-[0.74rem] font-semibold whitespace-nowrap"
                >
                  ← Prev
                </button>
                <button
                  type="button"
                  disabled={learnPositions.length <= 1}
                  onClick={onNextPosition}
                  className="bg-elevated text-ink-primary hover:bg-hover rounded-[7px] border border-white/12 px-2 py-1 text-[0.74rem] font-semibold whitespace-nowrap"
                >
                  Next →
                </button>
              </div>

              <div
                className="flex flex-wrap items-center gap-1"
                role="group"
                aria-label="Scale Positions"
              >
                {learnPositions.map((pos, idx) => {
                  const isActive = idx === safePosIdx;
                  return (
                    <button
                      key={pos.id}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => onSelectPosition(idx)}
                      className={`rounded-[6px] border px-2 py-0.75 font-mono text-[0.72rem] font-bold whitespace-nowrap transition-all ${
                        isActive
                          ? 'border-amber-bright bg-amber text-canvas'
                          : 'bg-elevated text-ink-secondary hover:text-ink-primary border-white/12'
                      }`}
                    >
                      {pos.name}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <>
              {/* Practice sub-mode secondary switch */}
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

              {practiceMode === 'free' ? (
                <div className="flex min-w-0 flex-wrap items-center gap-2 lg:flex-nowrap">
                  <select
                    value={freePracticeConfig.category}
                    aria-label="Pattern Type"
                    onChange={(e) => handleSelectCategory(e.target.value as PatternCategory)}
                    className="bg-recessed text-ink-primary focus:border-emerald w-full max-w-[205px] min-w-0 cursor-pointer rounded-sm border border-white/12 px-2 py-1.25 text-[0.76rem] font-semibold outline-none hover:border-white/20 sm:w-auto sm:min-w-[140px]"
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
                      className="bg-recessed text-ink-primary focus:border-cyan w-full max-w-[140px] min-w-0 cursor-pointer rounded-sm border border-white/12 px-2 py-1.25 text-[0.76rem] font-semibold outline-none hover:border-white/20 sm:w-auto"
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
                    className="bg-recessed text-ink-primary focus:border-emerald w-full max-w-[230px] min-w-0 cursor-pointer rounded-sm border border-white/12 px-2 py-1.25 text-[0.76rem] font-semibold outline-none hover:border-white/20 sm:w-auto sm:min-w-[145px]"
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
                    className="bg-elevated text-ink-primary hover:bg-hover rounded-[7px] border border-white/12 px-2 py-1 text-[0.74rem] font-semibold whitespace-nowrap"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => onDuplicateRoutine(activeRoutine.id)}
                    className="bg-elevated text-ink-secondary hover:text-ink-primary rounded-[7px] border border-white/12 px-2 py-1 text-[0.74rem] font-semibold whitespace-nowrap"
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
                    className="bg-elevated text-coral/85 hover:text-coral rounded-[7px] border border-white/12 px-2 py-1 text-[0.74rem] font-semibold whitespace-nowrap"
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
            </>
          )}
        </div>

        {/* Right Controls */}
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {subMode === 'learn' ? (
            <>
              <button
                type="button"
                aria-pressed={isPreviewPlaying}
                onClick={onTogglePlayScale}
                className={`inline-flex items-center gap-1.5 rounded-[8px] px-3.5 py-1.5 text-[0.82rem] font-bold whitespace-nowrap transition-all ${
                  isPreviewPlaying ? 'btn-running-stop' : 'btn-amber-primary'
                }`}
              >
                <span aria-hidden="true">{isPreviewPlaying ? '■' : '▶'}</span>
                <span>{isPreviewPlaying ? 'Stop' : 'Play'}</span>
                <kbd
                  className={`rounded-[5px] px-1.5 py-0.5 font-mono text-[0.64rem] font-semibold ${
                    isPreviewPlaying ? 'bg-white/12' : 'bg-black/18'
                  }`}
                >
                  Space
                </kbd>
              </button>

              <button
                type="button"
                aria-pressed={ascDesc}
                onClick={onToggleAscDesc}
                title="Play ascending and descending when Play is pressed"
                className={`inline-flex items-center gap-1.5 rounded-[8px] border px-3 py-1.5 text-[0.78rem] font-semibold whitespace-nowrap transition-all ${
                  ascDesc
                    ? 'border-amber/55 bg-amber/15 text-amber-bright'
                    : 'bg-elevated text-ink-secondary hover:text-ink-primary border-white/12'
                }`}
              >
                <span aria-hidden="true">⇅</span>
                <span>Asc & Desc</span>
              </button>

              <div ref={optionsRef} className="lg:relative">
                <button
                  ref={optionsButtonRef}
                  type="button"
                  aria-label="Scale Audio Options"
                  aria-expanded={optionsOpen}
                  aria-haspopup="dialog"
                  onClick={() => setOptionsOpen((prev) => !prev)}
                  className="bg-elevated text-ink-secondary hover:text-ink-primary inline-flex items-center gap-1.5 rounded-[8px] border border-white/12 px-2.5 py-1.5 font-mono text-[0.74rem] font-semibold whitespace-nowrap"
                >
                  <span>Speed · {speedLabel}</span>
                  <span aria-hidden="true">▾</span>
                </button>

                {optionsOpen && (
                  <div
                    role="dialog"
                    aria-label="Scale Audio Options"
                    className="bg-surface/98 absolute right-0 bottom-[calc(100%+8px)] z-30 flex w-[230px] flex-col gap-3 rounded-md border border-white/14 p-3.5 shadow-[0_18px_44px_rgba(0,0,0,0.58)] backdrop-blur-md"
                  >
                    <div className="flex flex-col gap-1.5">
                      <span className="text-ink-muted text-[0.68rem] font-semibold tracking-[0.06em] uppercase">
                        Playback Speed
                      </span>
                      <div className="bg-recessed grid grid-cols-3 gap-0.5 rounded-sm border border-white/8 p-[3px]">
                        {SCALE_PLAY_SPEED_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            aria-pressed={playSpeed === opt.value}
                            onClick={() => onChangePlaySpeed(opt.value)}
                            className={`rounded-[6px] py-1 text-[0.74rem] font-semibold ${
                              playSpeed === opt.value
                                ? 'bg-elevated text-amber-bright'
                                : 'text-ink-secondary hover:text-ink-primary'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      aria-pressed={autoPlay}
                      onClick={onToggleAutoPlay}
                      className={`rounded-sm border px-3 py-1.5 text-left text-[0.78rem] font-semibold transition-all ${
                        autoPlay
                          ? 'border-amber/55 bg-amber/15 text-amber-bright'
                          : 'bg-elevated text-ink-secondary hover:text-ink-primary border-white/8'
                      }`}
                    >
                      Auto-Play on Select
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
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
                      showPracticeFretboard ? 'bottom-[calc(100%+8px)]' : 'top-[calc(100%+8px)]'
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
            </>
          )}
        </div>
      </section>

      {subMode === 'learn' ? (
        <ScalesLearnPanel
          rootPc={learnRootPc}
          scaleType={learnScaleType}
          positions={learnPositions}
          selectedPositionIndex={safePosIdx}
          displayMode={displayMode}
          accidentalStyle={accidentalStyle}
          activePreviewNote={previewNote}
          onSelectRoot={onSelectLearnRoot}
          onSelectScaleType={onSelectLearnScaleType}
          onSelectPosition={onSelectPosition}
        />
      ) : practiceMode === 'free' ? (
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

export default ScalesView;
