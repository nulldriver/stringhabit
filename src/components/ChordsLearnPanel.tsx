import React from 'react';
import type { ChordDisplayMode } from '../data/presets';
import { guitarAudio } from '../engine/audio';
import {
  CHORD_QUALITIES,
  formatChordFullName,
  formatChordSymbol,
  getChordAccidentalStyle,
  getChordFormula,
  type ChordQualityId,
  type ChordVoicing,
} from '../engine/chords';
import { PITCH_CLASSES, formatPitchClass, type AccidentalStyle } from '../engine/theory';
import { ChordDiagramSvg } from './ChordDiagramSvg';

export interface ChordsLearnPanelProps {
  readonly rootPc: number;
  readonly quality: ChordQualityId;
  readonly voicings: readonly ChordVoicing[];
  readonly selectedVoicingIndex: number;
  readonly displayMode: ChordDisplayMode;
  readonly accidentalStyle: AccidentalStyle;
  readonly onSelectRoot: (rootPc: number) => void;
  readonly onSelectQuality: (quality: ChordQualityId) => void;
  readonly onSelectVoicing: (index: number) => void;
}

export const ChordsLearnPanel: React.FC<ChordsLearnPanelProps> = ({
  rootPc,
  quality,
  voicings,
  selectedVoicingIndex,
  displayMode,
  accidentalStyle,
  onSelectRoot,
  onSelectQuality,
  onSelectVoicing,
}) => {
  const safeIndex = Math.min(selectedVoicingIndex, Math.max(0, voicings.length - 1));
  const activeVoicing = voicings[safeIndex] ?? voicings[0];
  const chordAcc = getChordAccidentalStyle(rootPc, quality, accidentalStyle);
  const symbol = formatChordSymbol(rootPc, quality, chordAcc);
  const fullName = formatChordFullName(rootPc, quality, chordAcc);
  const formula = getChordFormula(rootPc, quality, chordAcc);

  return (
    <section
      className="bg-surface grid grid-cols-1 gap-5 rounded-lg border border-white/8 p-5 shadow-[0_14px_40px_rgba(0,0,0,0.32)] lg:grid-cols-[minmax(280px,0.38fr)_minmax(0,0.62fr)]"
      aria-label="Chord Explorer Deck"
    >
      {/* Left Column: Synchronized Vertical Chord Diagram & Formula */}
      <div className="flex flex-col justify-between gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-baseline gap-2.5">
            <h2 className="text-ink-primary m-0 text-[1.9rem] leading-none font-extrabold tracking-[-0.03em]">
              {symbol}
            </h2>
            <span className="text-ink-secondary text-[0.94rem] font-medium">{fullName}</span>
          </div>
          {activeVoicing && (
            <span className="border-amber/35 bg-amber/12 text-amber-bright shrink-0 rounded-[7px] border px-2 py-0.75 font-mono text-[0.72rem] font-semibold">
              {activeVoicing.name} · Fret {activeVoicing.baseFret}
            </span>
          )}
        </div>

        <div className="bg-recessed flex min-h-[208px] items-center justify-center rounded-md border border-white/8 p-3">
          {activeVoicing && (
            <ChordDiagramSvg
              voicing={activeVoicing}
              size="lg"
              accent="amber"
              displayMode={displayMode}
              ariaLabel={`${fullName} ${activeVoicing.name} chord diagram`}
            />
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-ink-muted text-[0.68rem] font-semibold tracking-[0.07em] uppercase">
            Chord Formula · Click to Audition
          </span>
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

      {/* Right Column: Root Picker, Quality Grid, Voicing Thumbnails */}
      <div className="flex flex-col justify-between gap-4">
        <div className="flex flex-col gap-1.5">
          <span className="text-ink-muted text-[0.68rem] font-semibold tracking-[0.07em] uppercase">
            Root Note
          </span>
          <div
            className="grid grid-cols-6 gap-1.5 sm:grid-cols-12"
            role="group"
            aria-label="Chord Root Note"
          >
            {PITCH_CLASSES.map((info) => {
              const label = formatPitchClass(
                info.pc,
                getChordAccidentalStyle(info.pc, quality, accidentalStyle),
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
            Chord Quality
          </span>
          <div
            className="grid grid-cols-2 gap-1.5 sm:grid-cols-5"
            role="group"
            aria-label="Chord Quality"
          >
            {CHORD_QUALITIES.map((q) => {
              const active = quality === q.id;
              return (
                <button
                  key={q.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectQuality(q.id)}
                  className={`rounded-[7px] border px-2 py-2 text-[0.78rem] font-semibold transition-all ${
                    active
                      ? 'border-cyan/60 bg-cyan/16 text-ink-primary shadow-[0_0_12px_rgba(56,189,248,0.2)]'
                      : 'bg-elevated text-ink-secondary hover:text-ink-primary border-white/10 hover:border-white/22'
                  }`}
                >
                  {q.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <span className="text-ink-muted text-[0.68rem] font-semibold tracking-[0.07em] uppercase">
            Available Voicings Across Neck
          </span>
          <div
            className={`grid grid-cols-2 gap-2 sm:grid-cols-3 ${
              voicings.length >= 6 ? 'md:grid-cols-6' : 'md:grid-cols-5'
            }`}
            role="group"
            aria-label="Available Voicings"
          >
            {voicings.map((v, idx) => {
              const active = idx === safeIndex;
              const caption = v.isOpen && v.baseFret === 1 ? 'Open' : `${v.baseFret}fr · ${v.name}`;
              return (
                <button
                  key={v.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onSelectVoicing(idx)}
                  className={`flex flex-col items-center gap-1 rounded-[10px] border p-2 transition-all ${
                    active
                      ? 'border-amber bg-amber/12 text-amber-bright shadow-[0_0_16px_rgba(245,158,11,0.18)]'
                      : 'bg-recessed text-ink-secondary hover:text-ink-primary border-white/10 hover:border-white/22'
                  }`}
                >
                  <ChordDiagramSvg voicing={v} size="sm" accent={active ? 'amber' : 'amber'} />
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

export default ChordsLearnPanel;
