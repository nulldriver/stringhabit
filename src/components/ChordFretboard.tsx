import React, { useMemo, useState } from 'react';
import {
  CHORD_DISPLAY_OPTIONS,
  DEFAULT_FRETBOARD_INLAY,
  DEFAULT_FRETBOARD_WOOD,
  type ChordDisplayMode,
  type ChordsSubMode,
  type FretboardInlayId,
  type FretboardWoodId,
} from '../data/presets';
import { guitarAudio } from '../engine/audio';
import type { ChordVoicing, ChordVoicingNote } from '../engine/chords';
import { STRINGS, getNoteAt, ordinal, type FretNote } from '../engine/theory';
import { FretboardInlay } from './FretboardInlay';

export interface ChordFretboardProps {
  readonly subMode: ChordsSubMode;
  readonly voicing: ChordVoicing | null;
  readonly allVoicings?: readonly ChordVoicing[];
  readonly nextVoicing?: ChordVoicing | null;
  readonly displayMode: ChordDisplayMode;
  readonly peekAllVoicings: boolean;
  readonly previewNextShape: boolean;
  readonly fretboardWood?: FretboardWoodId;
  readonly fretboardInlay?: FretboardInlayId;
  readonly showFretNumbers: boolean;
  readonly strumSeq?: number;
  readonly onChangeDisplayMode: (mode: ChordDisplayMode) => void;
  readonly onTogglePeekAllVoicings: () => void;
  readonly onTogglePreviewNextShape: () => void;
  readonly onToggleShowFretNumbers: () => void;
}

const MAX_FRET = 15;
const FRET_NUMBERS = Array.from({ length: MAX_FRET }, (_, i) => i + 1);
const SINGLE_INLAY_FRETS = new Set([3, 5, 7, 9, 15]);

const GRID_TEMPLATE = (() => {
  const weights: string[] = [];
  for (let fret = 1; fret <= MAX_FRET; fret++) {
    weights.push(`${Math.max(0.72, 1.24 - (fret - 1) * 0.032).toFixed(3)}fr`);
  }
  return `80px 10px ${weights.join(' ')}`;
})();

export const ChordFretboard: React.FC<ChordFretboardProps> = ({
  subMode,
  voicing,
  allVoicings = [],
  nextVoicing = null,
  displayMode,
  peekAllVoicings,
  previewNextShape,
  fretboardWood = DEFAULT_FRETBOARD_WOOD,
  fretboardInlay = DEFAULT_FRETBOARD_INLAY,
  showFretNumbers,
  strumSeq = 0,
  onChangeDisplayMode,
  onTogglePeekAllVoicings,
  onTogglePreviewNextShape,
  onToggleShowFretNumbers,
}) => {
  const [pluckedState, setPluckedState] = useState<{ stringNumber: number | null; seq: number }>({
    stringNumber: null,
    seq: 0,
  });

  const activeNoteMap = useMemo(() => {
    const map = new Map<string, ChordVoicingNote>();
    if (!voicing) return map;
    for (const note of voicing.notes) {
      map.set(`${note.stringNumber}:${note.fret}`, note);
    }
    return map;
  }, [voicing]);

  const alternateGhostSet = useMemo(() => {
    const set = new Set<string>();
    if (subMode !== 'learn' || !peekAllVoicings) return set;
    for (const alt of allVoicings) {
      if (voicing && alt.id === voicing.id) continue;
      for (const note of alt.notes) {
        if (note.fret > 0 && note.fret <= MAX_FRET) {
          const key = `${note.stringNumber}:${note.fret}`;
          if (!activeNoteMap.has(key)) set.add(key);
        }
      }
    }
    return set;
  }, [subMode, peekAllVoicings, allVoicings, voicing, activeNoteMap]);

  const nextShapeGhostMap = useMemo(() => {
    const map = new Map<string, ChordVoicingNote>();
    if (subMode !== 'practice' || !previewNextShape || !nextVoicing) return map;
    if (voicing && nextVoicing.id === voicing.id) return map;
    for (const note of nextVoicing.notes) {
      if (note.fret <= MAX_FRET) {
        map.set(`${note.stringNumber}:${note.fret}`, note);
      }
    }
    return map;
  }, [subMode, previewNextShape, nextVoicing, voicing]);

  const displayOptions =
    subMode === 'practice'
      ? CHORD_DISPLAY_OPTIONS.filter((opt) => opt.value !== 'intervals')
      : CHORD_DISPLAY_OPTIONS;

  const getPuckLabel = (note: ChordVoicingNote): string => {
    if (displayMode === 'notes') return note.label;
    if (displayMode === 'intervals') return note.interval;
    return note.fret === 0 ? '○' : note.finger ? String(note.finger) : note.label;
  };

  const handleFretClick = (note: FretNote) => {
    guitarAudio.pluck(note.freq, 1.3);
    setPluckedState((prev) => ({ stringNumber: note.stringNumber, seq: prev.seq + 1 }));
  };

  const renderCell = (
    stringNumber: number,
    fret: number,
    isOpen: boolean,
    isMutedString = false,
    stringLabel?: string,
  ) => {
    const note = getNoteAt(stringNumber, fret);
    if (!note) return null;

    const key = `${stringNumber}:${fret}`;
    const activeNote = activeNoteMap.get(key);
    const nextGhost = nextShapeGhostMap.get(key);
    const showAltGhost = alternateGhostSet.has(key);

    const puckVariant = activeNote
      ? activeNote.isRoot
        ? 'chord-root'
        : fret === 0
          ? 'chord-open'
          : 'chord-tone'
      : '';
    const puckClasses = activeNote ? ['note-puck', 'visible', puckVariant] : ['note-puck'];

    return (
      <div
        key={`${stringNumber}-${fret}`}
        className={['fret-cell', isOpen && 'open-fret-target', 'clickable']
          .filter(Boolean)
          .join(' ')}
        role="button"
        tabIndex={-1}
        aria-label={`${ordinal(stringNumber)} string, ${fret === 0 ? 'open' : `fret ${fret}`}`}
        onClick={() => handleFretClick(note)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            handleFretClick(note);
          }
        }}
      >
        {isOpen && isMutedString && !activeNote && (
          <span
            className="string-status-indicator muted pointer-events-none absolute"
            aria-label={stringLabel ? `${stringLabel} muted` : undefined}
          >
            ×
          </span>
        )}
        {!activeNote && showAltGhost && <span className="chord-voicing-ghost" aria-hidden="true" />}
        {!activeNote && nextGhost && (
          <span className="chord-ghost-ring" aria-hidden="true">
            {nextGhost.fret === 0
              ? '○'
              : displayMode === 'notes'
                ? nextGhost.label
                : (nextGhost.finger ?? '')}
          </span>
        )}
        <div className={puckClasses.join(' ')}>{activeNote ? getPuckLabel(activeNote) : ''}</div>
      </div>
    );
  };

  return (
    <section
      className="bg-surface dark:bg-surface flex flex-col gap-2.5 rounded-lg border border-white/8 px-5 pt-3.5 pb-4 shadow-[0_12px_36px_rgba(0,0,0,0.28)] dark:border-white/8"
      aria-label={subMode === 'learn' ? 'Chord Explorer Fretboard' : 'Chord Practice Fretboard'}
    >
      <div className="w-full overflow-x-auto">
        <div className="flex min-w-[780px] flex-col gap-2 select-none">
          {showFretNumbers && (
            <div
              className="text-ink-muted dark:text-ink-muted grid items-center font-mono text-[0.75rem]"
              style={{ gridTemplateColumns: GRID_TEMPLATE }}
            >
              <div className="flex items-center justify-end pr-4 pl-2">
                <span aria-hidden="true" className="text-[0.74rem]">
                  0
                </span>
              </div>
              <div />
              {FRET_NUMBERS.map((fret) => (
                <div
                  key={fret}
                  className={`text-center ${
                    fret === 12
                      ? 'text-amber-bright dark:text-amber-bright font-bold'
                      : SINGLE_INLAY_FRETS.has(fret)
                        ? 'text-ink-secondary dark:text-ink-secondary font-bold'
                        : 'font-medium'
                  }`}
                >
                  {fret}
                </div>
              ))}
            </div>
          )}

          <div className="fretboard-wood" data-wood={fretboardWood} data-inlay={fretboardInlay}>
            <div
              className="pointer-events-none absolute inset-0 grid"
              style={{ gridTemplateColumns: GRID_TEMPLATE }}
              aria-hidden="true"
            >
              <div className="open-zone-bg" />
              <div className="nut-bar" />
              {FRET_NUMBERS.map((fret) => (
                <div key={fret} className="fret-space-bg">
                  <FretboardInlay fret={fret} inlay={fretboardInlay} />
                </div>
              ))}
            </div>

            <div className="relative z-[2] flex flex-col">
              {STRINGS.map((str) => {
                const fretValue = voicing?.frets[6 - str.number] ?? null;
                const isMuted = fretValue === null;
                const isPlucked =
                  (pluckedState.stringNumber === str.number && pluckedState.seq > 0) ||
                  (!isMuted && strumSeq > 0);
                const pluckKey = `${str.id}-wire-${pluckedState.seq}-${strumSeq}`;

                return (
                  <div
                    key={str.id}
                    className={[
                      'string-row',
                      'grid',
                      isMuted ? 'dimmed' : 'focused',
                      isPlucked && 'plucked',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    style={{ gridTemplateColumns: GRID_TEMPLATE }}
                  >
                    <div
                      key={pluckKey}
                      className={['string-wire', str.wound && 'wound'].filter(Boolean).join(' ')}
                      style={{ '--string-thickness': `${str.thickness}px` } as React.CSSProperties}
                    />

                    <div className="relative z-[3] flex h-full items-center justify-between pr-1.5 pl-2.5">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-[6px] border font-mono text-[0.72rem] font-bold ${
                          isMuted
                            ? 'bg-elevated text-ink-muted border-white/10 opacity-65'
                            : 'border-amber/50 bg-amber/15 text-amber-bright'
                        }`}
                      >
                        {str.shortName}
                      </span>
                      {renderCell(str.number, 0, true, isMuted, str.label)}
                    </div>

                    <div />

                    {FRET_NUMBERS.map((fret) => renderCell(str.number, fret, false))}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Utility Bar & Mode Legend */}
      <div className="text-ink-muted dark:text-ink-muted flex flex-wrap items-center justify-between gap-2 text-[0.74rem]">
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="bg-recessed inline-flex gap-0.5 rounded-sm border border-white/8 p-[3px]"
            role="group"
            aria-label="Chord Display Mode"
          >
            {displayOptions.map((opt) => {
              const active =
                displayMode === opt.value ||
                (subMode === 'practice' && displayMode === 'intervals' && opt.value === 'fingers');
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onChangeDisplayMode(opt.value)}
                  className={`rounded-[6px] px-2.5 py-0.75 text-[0.74rem] font-semibold whitespace-nowrap transition-all ${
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

          {subMode === 'learn' ? (
            <button
              type="button"
              aria-pressed={peekAllVoicings}
              onClick={onTogglePeekAllVoicings}
              className={`inline-flex items-center gap-1.5 rounded-sm border px-[11px] py-[5px] text-[0.76rem] font-semibold transition-all ${
                peekAllVoicings
                  ? 'border-cyan/50 bg-cyan/13 text-ink-primary'
                  : 'bg-elevated text-ink-secondary hover:text-ink-primary border-white/8 hover:border-white/16'
              }`}
            >
              Peek All Voicings
            </button>
          ) : (
            <button
              type="button"
              aria-pressed={previewNextShape}
              onClick={onTogglePreviewNextShape}
              className={`inline-flex items-center gap-1.5 rounded-sm border px-[11px] py-[5px] text-[0.76rem] font-semibold transition-all ${
                previewNextShape
                  ? 'border-cyan/50 bg-cyan/13 text-ink-primary'
                  : 'bg-elevated text-ink-secondary hover:text-ink-primary border-white/8 hover:border-white/16'
              }`}
            >
              Preview Next Shape
            </button>
          )}

          <button
            type="button"
            aria-pressed={showFretNumbers}
            onClick={onToggleShowFretNumbers}
            className={`inline-flex items-center gap-1.5 rounded-sm border px-[11px] py-[5px] text-[0.76rem] font-semibold transition-all ${
              showFretNumbers
                ? 'border-cyan/50 bg-cyan/13 text-ink-primary'
                : 'bg-elevated text-ink-secondary hover:text-ink-primary border-white/8 hover:border-white/16'
            }`}
          >
            Show Fret Numbers
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3.5">
          {subMode === 'learn' ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="bg-amber inline-block h-2.5 w-2.5 rounded-full shadow-[0_0_6px_rgba(245,158,11,0.5)]" />
                Root
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="bg-ink-primary inline-block h-2.5 w-2.5 rounded-full" />
                Chord Tone
              </span>
              <span className="text-emerald font-mono font-bold">○ Open</span>
              <span className="text-ink-muted font-mono font-bold">× Muted</span>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="bg-amber inline-block h-2.5 w-2.5 rounded-full shadow-[0_0_6px_rgba(245,158,11,0.5)]" />
                Active Root
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="bg-ink-primary inline-block h-2.5 w-2.5 rounded-full" />
                Active Tone
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="border-cyan bg-cyan/18 inline-block h-2.5 w-2.5 rounded-full border border-dashed" />
                Next Shape Ghost
              </span>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export default ChordFretboard;
