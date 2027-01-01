import React from 'react';
import type { ScaleDisplayMode } from '../data/presets';
import { guitarAudio } from '../engine/audio';
import {
  SCALE_TYPES,
  SCALE_TYPE_MAP,
  getScaleFormula,
  getScaleLearnAccidentalStyle,
  type ScalePosition,
  type ScalePositionNote,
  type ScaleTypeId,
} from '../engine/scales';
import { PITCH_CLASSES, formatPitchClass, type AccidentalStyle } from '../engine/theory';
import { ScaleDiagramSvg } from './ScaleDiagramSvg';

export interface ScalesLearnPanelProps {
  readonly rootPc: number;
  readonly scaleType: ScaleTypeId;
  readonly positions: readonly ScalePosition[];
  readonly selectedPositionIndex: number;
  readonly displayMode: ScaleDisplayMode;
  readonly accidentalStyle: AccidentalStyle;
  readonly activePreviewNote?: ScalePositionNote | null;
  readonly onSelectRoot: (rootPc: number) => void;
  readonly onSelectScaleType: (scaleType: ScaleTypeId) => void;
  readonly onSelectPosition: (index: number) => void;
}

export const ScalesLearnPanel: React.FC<ScalesLearnPanelProps> = ({
  rootPc,
  scaleType,
  positions,
  selectedPositionIndex,
  displayMode,
  accidentalStyle,
  activePreviewNote = null,
  onSelectRoot,
  onSelectScaleType,
  onSelectPosition,
}) => {
  const safeIndex = Math.min(selectedPositionIndex, Math.max(0, positions.length - 1));
  const activePosition = positions[safeIndex] ?? positions[0];
  const meta = SCALE_TYPE_MAP[scaleType];
  const scaleAcc = getScaleLearnAccidentalStyle(rootPc, scaleType, accidentalStyle);
  const rootLabel = formatPitchClass(rootPc, scaleAcc);
  const fullName = `${rootLabel} ${meta.fullNameSuffix}`;
  const formula = getScaleFormula(rootPc, scaleType, scaleAcc);
  const activeNoteKey = activePreviewNote
    ? `${activePreviewNote.stringNumber}:${activePreviewNote.fret}`
    : null;

  return (
    <section
      className="bg-surface grid grid-cols-1 gap-5 rounded-lg border border-white/8 p-5 shadow-[0_14px_40px_rgba(0,0,0,0.32)] lg:grid-cols-[minmax(280px,0.38fr)_minmax(0,0.62fr)]"
      aria-label="Scale Explorer Deck"
    >
      {/* Left Column: Synchronized Vertical Scale Diagram & Formula */}
      <div className="flex flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <h2 className="text-ink-primary m-0 text-[1.9rem] leading-none font-extrabold tracking-[-0.03em]">
              {rootLabel}
            </h2>
            <span className="text-ink-secondary text-[0.94rem] font-medium">
              {meta.fullNameSuffix}
            </span>
          </div>
          {activePosition && (
            <span className="border-amber/35 bg-amber/12 text-amber-bright shrink-0 rounded-[7px] border px-2 py-0.75 font-mono text-[0.72rem] font-semibold">
              {activePosition.name} · Frets {activePosition.minFret}–{activePosition.maxFret}
            </span>
          )}
        </div>

        <div className="bg-recessed flex min-h-[208px] items-center justify-center rounded-md border border-white/8 p-3">
          {activePosition && (
            <ScaleDiagramSvg
              position={activePosition}
              size="lg"
              displayMode={displayMode}
              activeNoteKey={activeNoteKey}
              ariaLabel={`${fullName} ${activePosition.name} scale diagram`}
            />
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-ink-muted text-[0.68rem] font-semibold tracking-[0.07em] uppercase">
              Scale Formula · Click to Audition
            </span>
            <span className="text-ink-muted font-mono text-[0.66rem]">{meta.stepPattern}</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {formula.map((tone) => (
              <button
                key={`${tone.degree}-${tone.pc}`}
                type="button"
                onClick={() => guitarAudio.pluck(tone.freq, 1.4)}
                className={`rounded-[7px] border px-2.5 py-1 font-mono text-[0.76rem] font-bold transition-all ${
                  tone.isRoot
                    ? 'border-amber/55 bg-amber/16 text-amber-bright hover:bg-amber/24'
                    : 'bg-elevated text-ink-primary hover:bg-hover border-white/12 hover:border-white/24'
                }`}
              >
                {tone.degree} · {tone.noteName}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Right Column: Root Picker, Scale Type Grid, Position Thumbnails */}
      <div className="flex flex-col justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="text-ink-muted text-[0.68rem] font-semibold tracking-[0.07em] uppercase">
            Root Note
          </span>
          <div
            className="grid grid-cols-6 gap-1.5 sm:grid-cols-12"
            role="group"
            aria-label="Scale Root Note"
          >
            {PITCH_CLASSES.map((info) => {
              const label = formatPitchClass(
                info.pc,
                getScaleLearnAccidentalStyle(info.pc, scaleType, accidentalStyle),
              );
              const active = rootPc === info.pc;
              return (
                <button
                  key={info.pc}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectRoot(info.pc)}
                  className={`rounded-[7px] border py-1.75 font-mono text-[0.78rem] font-bold transition-all ${
                    active
                      ? 'border-amber-bright bg-amber text-canvas shadow-[0_0_14px_rgba(245,158,11,0.32)]'
                      : 'bg-elevated text-ink-secondary hover:text-ink-primary border-white/10 hover:border-white/22'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-ink-muted text-[0.68rem] font-semibold tracking-[0.07em] uppercase">
            Scale Type
          </span>
          <div
            className="grid grid-cols-2 gap-1.5 sm:grid-cols-4"
            role="group"
            aria-label="Scale Type"
          >
            {SCALE_TYPES.map((s) => {
              const active = scaleType === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectScaleType(s.id)}
                  className={`rounded-[7px] border px-2 py-2 text-[0.78rem] font-semibold transition-all ${
                    active
                      ? 'border-cyan/60 bg-cyan/16 text-ink-primary shadow-[0_0_12px_rgba(56,189,248,0.2)]'
                      : 'bg-elevated text-ink-secondary hover:text-ink-primary border-white/10 hover:border-white/22'
                  }`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-ink-muted text-[0.68rem] font-semibold tracking-[0.07em] uppercase">
            Available Positions Across Neck
          </span>
          <div
            className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5"
            role="group"
            aria-label="Available Positions"
          >
            {positions.map((pos, idx) => {
              const active = idx === safeIndex;
              const caption =
                pos.hasOpenNotes && pos.baseFret === 1
                  ? `Open · ${pos.name}`
                  : `${pos.minFret}fr · ${pos.name}`;
              return (
                <button
                  key={pos.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectPosition(idx)}
                  className={`flex flex-col items-center gap-1 rounded-[10px] border p-2 transition-all ${
                    active
                      ? 'border-amber bg-amber/12 text-amber-bright shadow-[0_0_16px_rgba(245,158,11,0.18)]'
                      : 'bg-recessed text-ink-secondary hover:text-ink-primary border-white/10 hover:border-white/22'
                  }`}
                >
                  <ScaleDiagramSvg position={pos} size="sm" />
                  <span className="truncate font-mono text-[0.66rem] font-semibold">{caption}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export default ScalesLearnPanel;
