import React, { useEffect, useRef, useState } from 'react';
import {
  BARS_PER_CHORD_OPTIONS,
  CHORDS_SUBMODE_OPTIONS,
  STRUM_SPEED_OPTIONS,
  TIME_SIGNATURES,
  type ChordDisplayMode,
  type ChordsSubMode,
  type FretboardInlayId,
  type FretboardWoodId,
  type StrumSpeed,
  type TimeSignatureId,
} from '../data/presets';
import {
  CAGED_CHIP_OPTIONS,
  CHORD_PROGRESSION_PRESETS,
  getPresetPreviewLabel,
  type CagedShapeId,
  type ChordProgressionPresetId,
  type ChordQualityId,
  type ChordVoicing,
  type CustomChordSlot,
  type ProgressionChord,
  type TempoRampConfig,
} from '../engine/chords';
import { PITCH_CLASSES, formatPitchClass, type AccidentalStyle } from '../engine/theory';
import type { ChordPracticeState } from '../hooks/useChordPractice';
import { ChordFretboard } from './ChordFretboard';
import { ChordsLearnPanel } from './ChordsLearnPanel';
import { ChordsPracticePanel } from './ChordsPracticePanel';
import { CustomProgressionModal } from './CustomProgressionModal';

export interface ChordsViewProps {
  readonly subMode: ChordsSubMode;
  readonly rootPc: number;
  readonly quality: ChordQualityId;
  readonly voicings: readonly ChordVoicing[];
  readonly selectedVoicingIndex: number;
  readonly displayMode: ChordDisplayMode;
  readonly strumSpeed: StrumSpeed;
  readonly autoPlay: boolean;
  readonly accidentalStyle: AccidentalStyle;
  readonly fretboardWood: FretboardWoodId;
  readonly fretboardInlay?: FretboardInlayId;
  readonly showFretNumbers: boolean;
  readonly learnStrumSeq: number;
  // Practice state
  readonly practicePreset: ChordProgressionPresetId;
  readonly practiceKeyPc: number;
  readonly practiceBarsPerChord: 1 | 2 | 4;
  readonly practiceChords: readonly ProgressionChord[];
  readonly currentPracticeChord: ProgressionChord | null;
  readonly nextPracticeChord: ProgressionChord | null;
  readonly practiceState: ChordPracticeState;
  readonly totalBeatsPerChord: number;
  readonly customProgression: readonly CustomChordSlot[];
  readonly bpm: number;
  readonly timeSignature: TimeSignatureId;
  readonly accentBeat1: boolean;
  readonly countInEnabled: boolean;
  readonly autoStrumEnabled: boolean;
  readonly loopEnabled: boolean;
  readonly tempoRamp: TempoRampConfig;
  readonly metronomeRunning: boolean;
  readonly activeBeatIndex: number;
  // Handlers
  readonly onChangeSubMode: (mode: ChordsSubMode) => void;
  readonly onSelectRoot: (rootPc: number) => void;
  readonly onSelectQuality: (quality: ChordQualityId) => void;
  readonly onSelectVoicing: (index: number) => void;
  readonly onPrevVoicing: () => void;
  readonly onNextVoicing: () => void;
  readonly onChangeDisplayMode: (mode: ChordDisplayMode) => void;
  readonly onChangeStrumSpeed: (speed: StrumSpeed) => void;
  readonly onToggleAutoPlay: () => void;
  readonly onStrum: () => void;
  readonly onArpeggiate: () => void;
  readonly onToggleShowFretNumbers: () => void;
  readonly onChangePracticePreset: (preset: ChordProgressionPresetId) => void;
  readonly onChangePracticeKey: (keyPc: number) => void;
  readonly onChangeBarsPerChord: (bars: 1 | 2 | 4) => void;
  readonly onSaveCustomProgression: (slots: CustomChordSlot[]) => void;
  readonly onTogglePracticeRun: () => void;
  readonly onRestartPractice: () => void;
  readonly onToggleLoop: () => void;
  readonly onSelectPracticeChord: (index: number) => void;
  readonly onSetBpm: (bpm: number) => void;
  readonly onStepBpm: (delta: number) => void;
  readonly onTapTempo: () => void;
  readonly onChangeTimeSig: (sig: TimeSignatureId) => void;
  readonly onToggleAccentBeat1: () => void;
  readonly onToggleCountIn: () => void;
  readonly onToggleAutoStrum: () => void;
  readonly onChangeTempoRamp: (next: TempoRampConfig) => void;
  readonly onModalOpenChange?: (open: boolean) => void;
}

export const ChordsView: React.FC<ChordsViewProps> = ({
  subMode,
  rootPc,
  quality,
  voicings,
  selectedVoicingIndex,
  displayMode,
  strumSpeed,
  autoPlay,
  accidentalStyle,
  fretboardWood,
  fretboardInlay,
  showFretNumbers,
  learnStrumSeq,
  practicePreset,
  practiceKeyPc,
  practiceBarsPerChord,
  practiceChords,
  currentPracticeChord,
  nextPracticeChord,
  practiceState,
  totalBeatsPerChord,
  customProgression,
  bpm,
  timeSignature,
  accentBeat1,
  countInEnabled,
  autoStrumEnabled,
  loopEnabled,
  tempoRamp,
  metronomeRunning,
  activeBeatIndex,
  onChangeSubMode,
  onSelectRoot,
  onSelectQuality,
  onSelectVoicing,
  onPrevVoicing,
  onNextVoicing,
  onChangeDisplayMode,
  onChangeStrumSpeed,
  onToggleAutoPlay,
  onStrum,
  onArpeggiate,
  onToggleShowFretNumbers,
  onChangePracticePreset,
  onChangePracticeKey,
  onChangeBarsPerChord,
  onSaveCustomProgression,
  onTogglePracticeRun,
  onRestartPractice,
  onToggleLoop,
  onSelectPracticeChord,
  onSetBpm,
  onStepBpm,
  onTapTempo,
  onChangeTimeSig,
  onToggleAccentBeat1,
  onToggleCountIn,
  onToggleAutoStrum,
  onChangeTempoRamp,
  onModalOpenChange,
}) => {
  const [peekAllVoicings, setPeekAllVoicings] = useState(false);
  const [previewNextShape, setPreviewNextShape] = useState(true);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [customModalOpen, setCustomModalOpen] = useState(false);
  const optionsRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!optionsOpen) return;
    const onMouseDown = (e: MouseEvent) => {
      if (optionsRef.current && !optionsRef.current.contains(e.target as Node)) {
        setOptionsOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOptionsOpen(false);
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [optionsOpen]);

  useEffect(() => {
    return () => {
      onModalOpenChange?.(false);
    };
  }, [onModalOpenChange]);

  const setCustomOpen = (open: boolean) => {
    setCustomModalOpen(open);
    onModalOpenChange?.(open);
  };

  const safeVoicingIdx = Math.min(selectedVoicingIndex, Math.max(0, voicings.length - 1));
  const activeLearnVoicing = voicings[safeVoicingIdx] ?? null;

  const findVoicingIndexByCaged = (shape: CagedShapeId): number =>
    voicings.findIndex((v) => v.cagedShape === shape);

  const speedLabel = STRUM_SPEED_OPTIONS.find((s) => s.value === strumSpeed)?.label ?? 'Medium';

  return (
    <div className="flex flex-col gap-3" aria-label="Chords Mode">
      {/* Hero: 6-String Chord Fretboard */}
      <ChordFretboard
        subMode={subMode}
        voicing={subMode === 'learn' ? activeLearnVoicing : (currentPracticeChord?.voicing ?? null)}
        allVoicings={voicings}
        nextVoicing={nextPracticeChord?.voicing ?? null}
        displayMode={displayMode}
        peekAllVoicings={peekAllVoicings}
        previewNextShape={previewNextShape}
        fretboardWood={fretboardWood}
        fretboardInlay={fretboardInlay}
        showFretNumbers={showFretNumbers}
        strumSeq={subMode === 'learn' ? learnStrumSeq : practiceState.strumSeq}
        onChangeDisplayMode={onChangeDisplayMode}
        onTogglePeekAllVoicings={() => setPeekAllVoicings((prev) => !prev)}
        onTogglePreviewNextShape={() => setPreviewNextShape((prev) => !prev)}
        onToggleShowFretNumbers={onToggleShowFretNumbers}
      />

      {/* Unified Single-Row Chords Toolbar */}
      <section
        className="bg-surface relative flex flex-wrap items-center justify-between gap-2.5 rounded-md border border-white/8 px-3.5 py-2 lg:flex-nowrap"
        aria-label="Chords Controls"
      >
        <div className="flex min-w-0 flex-wrap items-center gap-2.5 lg:flex-nowrap">
          {/* Sub-mode switch */}
          <div
            className="bg-recessed inline-flex shrink-0 gap-0.5 rounded-sm border border-white/8 p-[3px]"
            role="group"
            aria-label="Chords Sub-Mode"
          >
            {CHORDS_SUBMODE_OPTIONS.map((opt) => {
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
                Voicing {safeVoicingIdx + 1} of {voicings.length} ·{' '}
                <strong className="text-ink-primary font-semibold">
                  {activeLearnVoicing?.name ?? 'Open'}
                </strong>
              </span>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={voicings.length <= 1}
                  onClick={onPrevVoicing}
                  className="bg-elevated text-ink-primary hover:bg-hover rounded-[7px] border border-white/12 px-2 py-1 text-[0.74rem] font-semibold whitespace-nowrap"
                >
                  ← Prev
                </button>
                <button
                  type="button"
                  disabled={voicings.length <= 1}
                  onClick={onNextVoicing}
                  className="bg-elevated text-ink-primary hover:bg-hover rounded-[7px] border border-white/12 px-2 py-1 text-[0.74rem] font-semibold whitespace-nowrap"
                >
                  Next →
                </button>
              </div>

              <div
                className="flex flex-wrap items-center gap-1"
                role="group"
                aria-label="CAGED Shapes"
              >
                {CAGED_CHIP_OPTIONS.map((chip) => {
                  const matchIdx = findVoicingIndexByCaged(chip.id);
                  const isActive = matchIdx !== -1 && activeLearnVoicing?.cagedShape === chip.id;
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      disabled={matchIdx === -1}
                      aria-pressed={isActive}
                      onClick={() => {
                        if (matchIdx !== -1) onSelectVoicing(matchIdx);
                      }}
                      className={`rounded-[6px] border px-2 py-0.75 font-mono text-[0.72rem] font-bold transition-all ${
                        isActive
                          ? 'border-amber-bright bg-amber text-canvas'
                          : matchIdx === -1
                            ? 'bg-recessed text-ink-muted border-white/6 opacity-35'
                            : 'bg-elevated text-ink-secondary hover:text-ink-primary border-white/12'
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2 lg:flex-nowrap">
              <select
                value={practicePreset}
                aria-label="Chord Progression Preset"
                onChange={(e) => onChangePracticePreset(e.target.value as ChordProgressionPresetId)}
                className="bg-recessed text-ink-primary focus:border-amber max-w-[260px] min-w-0 cursor-pointer rounded-sm border border-white/12 px-2.5 py-1.25 text-[0.78rem] font-semibold outline-none hover:border-white/22"
              >
                {CHORD_PROGRESSION_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {getPresetPreviewLabel(
                      preset,
                      practiceKeyPc,
                      accidentalStyle,
                      customProgression,
                    )}
                  </option>
                ))}
              </select>

              {practicePreset !== 'custom' && (
                <select
                  value={practiceKeyPc}
                  aria-label="Progression Key"
                  onChange={(e) => onChangePracticeKey(Number(e.target.value))}
                  className="bg-recessed text-ink-primary focus:border-amber cursor-pointer rounded-sm border border-white/12 px-2 py-1.25 font-mono text-[0.76rem] font-bold outline-none hover:border-white/22"
                >
                  {PITCH_CLASSES.map((info) => (
                    <option key={info.pc} value={info.pc}>
                      Key: {formatPitchClass(info.pc, accidentalStyle)}
                    </option>
                  ))}
                </select>
              )}

              <div className="flex items-center gap-1.5">
                <span className="text-ink-muted text-[0.72rem] font-semibold whitespace-nowrap">
                  Bars / Chord
                </span>
                <div
                  className="bg-recessed inline-flex gap-0.5 rounded-sm border border-white/8 p-[3px]"
                  role="group"
                  aria-label="Bars Per Chord"
                >
                  {BARS_PER_CHORD_OPTIONS.map((bars) => {
                    const active = practiceBarsPerChord === bars;
                    return (
                      <button
                        key={bars}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onChangeBarsPerChord(bars)}
                        className={`rounded-[6px] px-2 py-0.75 font-mono text-[0.74rem] font-bold transition-all ${
                          active
                            ? 'bg-elevated text-ink-primary shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]'
                            : 'text-ink-secondary hover:text-ink-primary bg-transparent'
                        }`}
                      >
                        {bars}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Controls */}
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {subMode === 'learn' ? (
            <>
              <button
                type="button"
                onClick={onStrum}
                className="btn-amber-primary inline-flex items-center gap-1.5 rounded-[8px] px-3.5 py-1.5 text-[0.82rem] font-bold whitespace-nowrap"
              >
                <span aria-hidden="true">▶</span>
                <span>Strum</span>
                <kbd className="rounded-[5px] bg-black/18 px-1.5 py-0.5 font-mono text-[0.64rem] font-semibold">
                  Space
                </kbd>
              </button>

              <button
                type="button"
                onClick={onArpeggiate}
                className="bg-elevated text-ink-primary hover:bg-hover inline-flex items-center gap-1.5 rounded-[8px] border border-white/14 px-3 py-1.5 text-[0.78rem] font-semibold whitespace-nowrap"
              >
                Arpeggio
              </button>

              <div ref={optionsRef} className="lg:relative">
                <button
                  type="button"
                  aria-label="Audio Options"
                  aria-expanded={optionsOpen}
                  aria-haspopup="dialog"
                  onClick={() => setOptionsOpen((prev) => !prev)}
                  className="bg-elevated text-ink-secondary hover:text-ink-primary inline-flex items-center gap-1.5 rounded-[8px] border border-white/12 px-2.5 py-1.5 font-mono text-[0.74rem] font-semibold whitespace-nowrap"
                >
                  <span>Strum · {speedLabel}</span>
                  <span aria-hidden="true">▾</span>
                </button>

                {optionsOpen && (
                  <div
                    role="dialog"
                    aria-label="Chord Audio Options"
                    className="bg-surface/98 absolute right-0 bottom-[calc(100%+8px)] z-30 flex w-[230px] flex-col gap-3 rounded-md border border-white/14 p-3.5 shadow-[0_18px_44px_rgba(0,0,0,0.58)] backdrop-blur-md"
                  >
                    <div className="flex flex-col gap-1.5">
                      <span className="text-ink-muted text-[0.68rem] font-semibold tracking-[0.06em] uppercase">
                        Strum Speed
                      </span>
                      <div className="bg-recessed grid grid-cols-3 gap-0.5 rounded-sm border border-white/8 p-[3px]">
                        {STRUM_SPEED_OPTIONS.map((opt) => (
                          <button
                            key={opt.value}
                            type="button"
                            aria-pressed={strumSpeed === opt.value}
                            onClick={() => onChangeStrumSpeed(opt.value)}
                            className={`rounded-[6px] py-1 text-[0.74rem] font-semibold ${
                              strumSpeed === opt.value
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
                      Auto-Strum on Select
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setCustomOpen(true)}
                className="bg-elevated text-ink-primary hover:border-amber/55 hover:text-amber-bright rounded-[8px] border border-white/14 px-3 py-1.5 text-[0.76rem] font-semibold whitespace-nowrap transition-all"
              >
                + Custom Drill
              </button>

              <div ref={optionsRef} className="lg:relative">
                <button
                  type="button"
                  aria-label="Chord Practice Options"
                  aria-expanded={optionsOpen}
                  aria-haspopup="dialog"
                  onClick={() => setOptionsOpen((prev) => !prev)}
                  className="bg-elevated text-ink-secondary hover:text-ink-primary inline-flex items-center gap-1.5 rounded-[8px] border border-white/12 px-2.5 py-1.5 font-mono text-[0.74rem] font-semibold whitespace-nowrap"
                >
                  <span>
                    {timeSignature} · {autoStrumEnabled ? 'Auto-Strum' : 'Click Only'}
                  </span>
                  <span aria-hidden="true">▾</span>
                </button>

                {optionsOpen && (
                  <div
                    role="dialog"
                    aria-label="Chord Practice Options"
                    className="bg-surface/98 absolute right-0 bottom-[calc(100%+8px)] z-30 flex w-[260px] flex-col gap-3 rounded-md border border-white/14 p-3.5 shadow-[0_18px_44px_rgba(0,0,0,0.58)] backdrop-blur-md"
                  >
                    <div className="flex flex-col gap-1.5">
                      <span className="text-ink-muted text-[0.68rem] font-semibold tracking-[0.06em] uppercase">
                        Time Signature
                      </span>
                      <div className="bg-recessed grid grid-cols-4 gap-0.5 rounded-sm border border-white/8 p-[3px]">
                        {TIME_SIGNATURES.map((sig) => (
                          <button
                            key={sig.id}
                            type="button"
                            aria-pressed={timeSignature === sig.id}
                            onClick={() => onChangeTimeSig(sig.id)}
                            className={`rounded-[6px] py-1 font-mono text-[0.74rem] font-semibold ${
                              timeSignature === sig.id
                                ? 'bg-elevated text-ink-primary'
                                : 'text-ink-secondary hover:text-ink-primary'
                            }`}
                          >
                            {sig.id}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col gap-1.5 border-t border-white/8 pt-2.5">
                      <button
                        type="button"
                        aria-pressed={accentBeat1}
                        onClick={onToggleAccentBeat1}
                        className={`rounded-sm border px-3 py-1.5 text-left text-[0.78rem] font-semibold ${
                          accentBeat1
                            ? 'border-emerald/55 bg-emerald/15 text-emerald'
                            : 'bg-elevated text-ink-secondary hover:text-ink-primary border-white/8'
                        }`}
                      >
                        Accent Beat 1
                      </button>
                      <button
                        type="button"
                        aria-pressed={countInEnabled}
                        onClick={onToggleCountIn}
                        className={`rounded-sm border px-3 py-1.5 text-left text-[0.78rem] font-semibold ${
                          countInEnabled
                            ? 'border-cyan/55 bg-cyan/15 text-ink-primary'
                            : 'bg-elevated text-ink-secondary hover:text-ink-primary border-white/8'
                        }`}
                      >
                        Count-in (1 Bar)
                      </button>
                      <button
                        type="button"
                        aria-pressed={autoStrumEnabled}
                        onClick={onToggleAutoStrum}
                        className={`rounded-sm border px-3 py-1.5 text-left text-[0.78rem] font-semibold ${
                          autoStrumEnabled
                            ? 'border-amber/55 bg-amber/15 text-amber-bright'
                            : 'bg-elevated text-ink-secondary hover:text-ink-primary border-white/8'
                        }`}
                      >
                        Auto-Strum Guide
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
        <ChordsLearnPanel
          rootPc={rootPc}
          quality={quality}
          voicings={voicings}
          selectedVoicingIndex={safeVoicingIdx}
          displayMode={displayMode}
          accidentalStyle={accidentalStyle}
          onSelectRoot={onSelectRoot}
          onSelectQuality={onSelectQuality}
          onSelectVoicing={onSelectVoicing}
        />
      ) : (
        <ChordsPracticePanel
          chords={practiceChords}
          currentChord={currentPracticeChord}
          nextChord={nextPracticeChord}
          state={practiceState}
          totalBeatsPerChord={totalBeatsPerChord}
          bpm={bpm}
          timeSignature={timeSignature}
          accentBeat1={accentBeat1}
          metronomeRunning={metronomeRunning}
          activeBeatIndex={activeBeatIndex}
          loopEnabled={loopEnabled}
          tempoRamp={tempoRamp}
          displayMode={displayMode}
          onToggleRun={onTogglePracticeRun}
          onRestart={onRestartPractice}
          onToggleLoop={onToggleLoop}
          onSelectChord={onSelectPracticeChord}
          onOpenCustomModal={() => setCustomOpen(true)}
          onSetBpm={onSetBpm}
          onStepBpm={onStepBpm}
          onTapTempo={onTapTempo}
          onChangeTempoRamp={onChangeTempoRamp}
        />
      )}

      <CustomProgressionModal
        open={customModalOpen}
        slots={customProgression}
        accidentalStyle={accidentalStyle}
        onSave={(nextSlots) => {
          onSaveCustomProgression(nextSlots);
          setCustomOpen(false);
        }}
        onClose={() => setCustomOpen(false)}
      />
    </div>
  );
};

export default ChordsView;
