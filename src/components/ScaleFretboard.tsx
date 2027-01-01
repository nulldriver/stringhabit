import React, { useMemo, useRef, useState } from 'react';
import {
  DEFAULT_FRETBOARD_INLAY,
  DEFAULT_FRETBOARD_WOOD,
  SCALE_DISPLAY_OPTIONS,
  type FretboardInlayId,
  type FretboardWoodId,
  type ScaleDisplayMode,
} from '../data/presets';
import { guitarAudio } from '../engine/audio';
import type { FullNeckScaleNote, ScalePosition, ScalePositionNote } from '../engine/scales';
import { STRINGS, getNoteAt, ordinal, type FretNote } from '../engine/theory';
import { FretboardInlay } from './FretboardInlay';

export interface ScaleFretboardProps {
  readonly position: ScalePosition | null;
  readonly fullNeckNotes?: readonly FullNeckScaleNote[];
  readonly displayMode: ScaleDisplayMode;
  readonly showFullNeck: boolean;
  readonly fretboardWood?: FretboardWoodId;
  readonly fretboardInlay?: FretboardInlayId;
  readonly showFretNumbers: boolean;
  readonly previewNote?: ScalePositionNote | null;
  readonly pluckedStringNumber?: number | null;
  readonly pluckSeq?: number;
  readonly onChangeDisplayMode: (mode: ScaleDisplayMode) => void;
  readonly onToggleShowFullNeck: () => void;
  readonly onToggleShowFretNumbers: () => void;
}

const SINGLE_INLAY_FRETS = new Set([3, 5, 7, 9, 15, 17]);

function buildGridTemplate(maxFret: number): string {
  const weights: string[] = [];
  for (let fret = 1; fret <= maxFret; fret++) {
    weights.push(`${Math.max(0.72, 1.24 - (fret - 1) * 0.032).toFixed(3)}fr`);
  }
  return `80px 10px ${weights.join(' ')}`;
}

export const ScaleFretboard: React.FC<ScaleFretboardProps> = ({
  position,
  fullNeckNotes = [],
  displayMode,
  showFullNeck,
  fretboardWood = DEFAULT_FRETBOARD_WOOD,
  fretboardInlay = DEFAULT_FRETBOARD_INLAY,
  showFretNumbers,
  previewNote = null,
  pluckedStringNumber = null,
  pluckSeq = 0,
  onChangeDisplayMode,
  onToggleShowFullNeck,
  onToggleShowFretNumbers,
}) => {
  const maxFret = position && position.maxFret > 15 ? 17 : 15;
  const fretNumbers = useMemo(() => Array.from({ length: maxFret }, (_, i) => i + 1), [maxFret]);
  const gridTemplateColumns = useMemo(() => buildGridTemplate(maxFret), [maxFret]);

  const [pluckState, setPluckState] = useState<{
    readonly lastString: number | null;
    readonly counts: Readonly<Record<number, number>>;
    readonly seenPreviewSeq: number;
  }>({
    lastString: null,
    counts: {},
    seenPreviewSeq: pluckSeq,
  });
  if (pluckSeq > pluckState.seenPreviewSeq && pluckedStringNumber !== null) {
    setPluckState({
      lastString: pluckedStringNumber,
      counts: {
        ...pluckState.counts,
        [pluckedStringNumber]: (pluckState.counts[pluckedStringNumber] ?? 0) + 1,
      },
      seenPreviewSeq: pluckSeq,
    });
  } else if (pluckSeq < pluckState.seenPreviewSeq) {
    setPluckState((prev) => ({ ...prev, seenPreviewSeq: pluckSeq }));
  }
  const [focusedCell, setFocusedCell] = useState<{ stringNumber: number; fret: number }>({
    stringNumber: 1,
    fret: 0,
  });
  const cellRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const activeFret = Math.min(focusedCell.fret, maxFret);

  const activeNoteMap = useMemo(() => {
    const map = new Map<string, ScalePositionNote>();
    if (!position) return map;
    for (const note of position.notes) {
      map.set(`${note.stringNumber}:${note.fret}`, note);
    }
    return map;
  }, [position]);

  const activeStringsSet = useMemo(() => {
    const set = new Set<number>();
    if (!position) return set;
    for (const note of position.notes) {
      set.add(note.stringNumber);
    }
    return set;
  }, [position]);

  const fullNeckGhostMap = useMemo(() => {
    const map = new Map<string, FullNeckScaleNote>();
    if (!showFullNeck) return map;
    for (const note of fullNeckNotes) {
      if (note.fret > maxFret) continue;
      const key = `${note.stringNumber}:${note.fret}`;
      if (!activeNoteMap.has(key)) {
        map.set(key, note);
      }
    }
    return map;
  }, [showFullNeck, fullNeckNotes, maxFret, activeNoteMap]);

  const previewKey = previewNote ? `${previewNote.stringNumber}:${previewNote.fret}` : null;

  const getPuckLabel = (note: ScalePositionNote): string => {
    if (displayMode === 'intervals') return note.interval;
    if (displayMode === 'fingers')
      return note.fret === 0 ? '○' : note.finger ? String(note.finger) : note.label;
    return note.label;
  };

  const handleFretClick = (note: FretNote) => {
    guitarAudio.pluck(note.freq, 1.3);
    setFocusedCell({ stringNumber: note.stringNumber, fret: note.fret });
    setPluckState((prev) => ({
      lastString: note.stringNumber,
      counts: {
        ...prev.counts,
        [note.stringNumber]: (prev.counts[note.stringNumber] ?? 0) + 1,
      },
      seenPreviewSeq: pluckSeq,
    }));
  };

  const moveFocus = (stringNumber: number, fret: number) => {
    const nextString = Math.min(6, Math.max(1, stringNumber));
    const nextFret = Math.min(maxFret, Math.max(0, fret));
    setFocusedCell({ stringNumber: nextString, fret: nextFret });
    cellRefs.current.get(`${nextString}:${nextFret}`)?.focus();
  };

  const renderCell = (stringNumber: number, fret: number, isOpen: boolean) => {
    const note = getNoteAt(stringNumber, fret);
    if (!note) return null;

    const key = `${stringNumber}:${fret}`;
    const posNote = activeNoteMap.get(key);
    const ghostNote = fullNeckGhostMap.get(key);
    const isPreviewMatch = previewKey === key && previewNote !== null;
    const isFocused = focusedCell.stringNumber === stringNumber && activeFret === fret;

    const labelParts = [`${ordinal(stringNumber)} string`, fret === 0 ? 'open' : `fret ${fret}`];
    if (posNote) {
      labelParts.push(posNote.label, posNote.isRoot ? 'root' : `interval ${posNote.interval}`);
      if (posNote.finger) {
        labelParts.push(`finger ${posNote.finger}`);
      }
    } else if (ghostNote) {
      labelParts.push(
        ghostNote.label,
        ghostNote.isRoot ? 'root outside position' : 'scale tone outside position',
      );
    }

    let puckClasses: string[] = ['note-puck'];
    let puckText = '';

    if (isPreviewMatch && previewNote) {
      puckClasses = [
        'note-puck',
        'visible',
        'routine-active',
        previewNote.isRoot && 'routine-root',
      ].filter(Boolean) as string[];
      puckText = getPuckLabel(previewNote);
    } else if (posNote) {
      const puckVariants =
        fret === 0
          ? posNote.isRoot
            ? ['chord-open', 'chord-root']
            : ['chord-open']
          : [posNote.isRoot ? 'chord-root' : 'chord-tone'];
      puckClasses = ['note-puck', 'visible', ...puckVariants];
      puckText = getPuckLabel(posNote);
    }

    return (
      <div
        key={`${stringNumber}-${fret}`}
        ref={(el) => {
          if (el) {
            cellRefs.current.set(key, el);
          } else {
            cellRefs.current.delete(key);
          }
        }}
        className={['fret-cell', isOpen && 'open-fret-target', 'clickable']
          .filter(Boolean)
          .join(' ')}
        role="button"
        tabIndex={isFocused ? 0 : -1}
        aria-label={labelParts.join(', ')}
        onFocus={() => setFocusedCell({ stringNumber, fret })}
        onClick={() => handleFretClick(note)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            e.stopPropagation();
            handleFretClick(note);
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            e.stopPropagation();
            moveFocus(stringNumber - 1, fret);
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            e.stopPropagation();
            moveFocus(stringNumber + 1, fret);
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            e.stopPropagation();
            moveFocus(stringNumber, fret - 1);
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
            e.stopPropagation();
            moveFocus(stringNumber, fret + 1);
          } else if (e.key === 'Home') {
            e.preventDefault();
            e.stopPropagation();
            moveFocus(stringNumber, 0);
          } else if (e.key === 'End') {
            e.preventDefault();
            e.stopPropagation();
            moveFocus(stringNumber, maxFret);
          }
        }}
      >
        {!posNote && !isPreviewMatch && ghostNote && (
          <span
            className="chord-voicing-ghost"
            style={
              ghostNote.isRoot
                ? {
                    borderColor: 'rgba(251, 191, 36, 0.72)',
                    background: 'rgba(245, 158, 11, 0.16)',
                  }
                : undefined
            }
            aria-hidden="true"
          />
        )}
        <div className={puckClasses.join(' ')}>{puckText}</div>
      </div>
    );
  };

  return (
    <section
      className="bg-surface dark:bg-surface flex flex-col gap-2.5 rounded-lg border border-white/8 px-5 pt-3.5 pb-4 shadow-[0_12px_36px_rgba(0,0,0,0.28)] dark:border-white/8"
      aria-label="Scale Explorer Fretboard"
    >
      <div className="w-full overflow-x-auto">
        <div className="flex min-w-[780px] flex-col gap-2 select-none">
          {showFretNumbers && (
            <div
              className="text-ink-muted dark:text-ink-muted grid items-center font-mono text-[0.75rem]"
              style={{ gridTemplateColumns }}
            >
              <div className="flex items-center justify-end pr-4 pl-2">
                <span aria-hidden="true" className="text-[0.74rem]">
                  0
                </span>
              </div>
              <div />
              {fretNumbers.map((fret) => (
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
              style={{ gridTemplateColumns }}
              aria-hidden="true"
            >
              <div className="open-zone-bg" />
              <div className="nut-bar" />
              {fretNumbers.map((fret) => (
                <div key={fret} className="fret-space-bg">
                  <FretboardInlay fret={fret} inlay={fretboardInlay} />
                </div>
              ))}
            </div>

            <div className="relative z-[2] flex flex-col">
              {STRINGS.map((str) => {
                const isFocused = previewNote
                  ? previewNote.stringNumber === str.number
                  : activeStringsSet.has(str.number);
                const stringPluckCount = pluckState.counts[str.number] ?? 0;
                const isPlucked = pluckState.lastString === str.number && stringPluckCount > 0;
                const pluckKey = `${str.id}-wire-${stringPluckCount}`;

                return (
                  <div
                    key={str.id}
                    className={[
                      'string-row',
                      'grid',
                      isFocused ? 'focused' : 'dimmed',
                      isPlucked && 'plucked',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    style={{ gridTemplateColumns }}
                  >
                    <div
                      key={pluckKey}
                      className={['string-wire', str.wound && 'wound'].filter(Boolean).join(' ')}
                      style={{ '--string-thickness': `${str.thickness}px` } as React.CSSProperties}
                    />

                    <div className="relative z-[3] flex h-full items-center justify-between pr-1.5 pl-2.5">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-[6px] border font-mono text-[0.72rem] font-bold ${
                          isFocused
                            ? 'border-amber/50 bg-amber/15 text-amber-bright'
                            : 'bg-elevated text-ink-muted border-white/10 opacity-65'
                        }`}
                      >
                        {str.shortName}
                      </span>
                      {renderCell(str.number, 0, true)}
                    </div>

                    <div />

                    {fretNumbers.map((fret) => renderCell(str.number, fret, false))}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Utility Bar & Legend */}
      <div className="text-ink-muted dark:text-ink-muted flex flex-wrap items-center justify-between gap-2 text-[0.74rem]">
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="bg-recessed inline-flex gap-0.5 rounded-sm border border-white/8 p-[3px]"
            role="group"
            aria-label="Scale Display Mode"
          >
            {SCALE_DISPLAY_OPTIONS.map((opt) => {
              const active = displayMode === opt.value;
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

          <button
            type="button"
            aria-pressed={showFullNeck}
            onClick={onToggleShowFullNeck}
            className={`inline-flex items-center gap-1.5 rounded-sm border px-[11px] py-[5px] text-[0.76rem] font-semibold transition-all ${
              showFullNeck
                ? 'border-cyan/50 bg-cyan/13 text-ink-primary'
                : 'bg-elevated text-ink-secondary hover:text-ink-primary border-white/8 hover:border-white/16'
            }`}
          >
            Show Full Neck
          </button>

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
          <span className="inline-flex items-center gap-1.5">
            <span className="bg-amber inline-block h-2.5 w-2.5 rounded-full shadow-[0_0_6px_rgba(245,158,11,0.5)]" />
            Root
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="bg-ink-primary inline-block h-2.5 w-2.5 rounded-full" />
            Scale Tone
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="border-cyan/60 bg-cyan/15 inline-block h-2.5 w-2.5 rounded-full border" />
            Full Neck
          </span>
          <span className="text-emerald font-mono font-bold">○ Open</span>
        </div>
      </div>
    </section>
  );
};

export default ScaleFretboard;
