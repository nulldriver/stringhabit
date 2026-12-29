import React, { useMemo, useRef, useState } from 'react';
import { FRET_NUMBERS, type FretboardWoodId } from '../data/presets';
import {
  INLAY_DOUBLE_FRETS,
  INLAY_SINGLE_FRETS,
  MARKER_FRETS,
  STRINGS,
  formatNote,
  formatPitchClass,
  getMatchingFretsOnString,
  getNoteAt,
  ordinal,
  type AccidentalStyle,
  type FretNote,
  type NoteFilter,
} from '../engine/theory';
import type { LearnPhase } from '../hooks/useLearnDrill';
import type { QuizQuestion } from '../hooks/useQuiz';

export interface FretboardStageProps {
  readonly mode: 'learn' | 'test';
  readonly selectedStrings: readonly number[];
  readonly noteFilter: NoteFilter;
  readonly accidentalStyle: AccidentalStyle;
  readonly fretboardWood: FretboardWoodId;
  readonly showFretNumbers: boolean;
  readonly peekNotes: boolean;
  readonly learnRunning: boolean;
  readonly learnPhase: LearnPhase;
  readonly learnActiveNote: FretNote | null;
  readonly quizQuestion: QuizQuestion | null;
  readonly pluckedStringNumber: number | null;
  readonly pluckSeq: number;
  readonly onToggleString: (stringNumber: number) => void;
  readonly onSelectAllStrings: () => void;
  readonly onTogglePeek: () => void;
  readonly onToggleShowFretNumbers: () => void;
  readonly onFretClick: (note: FretNote) => void;
}

interface PuckVisual {
  readonly variant: 'peek' | 'flash' | 'mystery' | 'quiz-target' | 'correct' | 'wrong';
  readonly label: string;
}

function passesFilter(note: FretNote, noteFilter: NoteFilter): boolean {
  if (noteFilter === 'naturals') return note.isNatural;
  if (noteFilter === 'accidentals') return !note.isNatural;
  if (noteFilter === 'markers') return MARKER_FRETS.has(note.fret);
  return true;
}

export const FretboardStage: React.FC<FretboardStageProps> = ({
  mode,
  selectedStrings,
  noteFilter,
  accidentalStyle,
  fretboardWood,
  showFretNumbers,
  peekNotes,
  learnRunning,
  learnPhase,
  learnActiveNote,
  quizQuestion,
  pluckedStringNumber,
  pluckSeq,
  onToggleString,
  onSelectAllStrings,
  onTogglePeek,
  onToggleShowFretNumbers,
  onFretClick,
}) => {
  const isLearn = mode === 'learn';
  const selectedSet = useMemo(() => new Set(selectedStrings), [selectedStrings]);
  const allSelected = selectedStrings.length === STRINGS.length;

  const [focusedCell, setFocusedCell] = useState<{ stringNumber: number; fret: number }>({
    stringNumber: 1,
    fret: 0,
  });
  const cellRefs = useRef<Map<string, HTMLDivElement | null>>(new Map());

  const testActiveString =
    !isLearn && quizQuestion && !quizQuestion.answered && quizQuestion.direction === 'note-to-fret'
      ? quizQuestion.note.stringNumber
      : null;
  const activeString = isLearn ? focusedCell.stringNumber : (testActiveString ?? 1);
  const activeFret = Math.min(focusedCell.fret, 12);

  // Compute puck map once per render update
  const puckMap = useMemo(() => {
    const map = new Map<string, PuckVisual>();

    // 1. Optional Peek Reference Layer (Learn mode only)
    if (isLearn && peekNotes) {
      for (const str of STRINGS) {
        if (!selectedSet.has(str.number)) continue;
        for (let fret = 0; fret <= 12; fret++) {
          const note = getNoteAt(str.number, fret);
          if (!note || !passesFilter(note, noteFilter)) continue;
          map.set(`${str.number}:${fret}`, {
            variant: 'peek',
            label: formatNote(note, accidentalStyle),
          });
        }
      }
    }

    // 2. Learn Mode Active Momentary Puck
    if (isLearn && learnActiveNote) {
      const key = `${learnActiveNote.stringNumber}:${learnActiveNote.fret}`;
      if (learnPhase === 'mystery') {
        map.set(key, { variant: 'mystery', label: '?' });
      } else if (learnPhase === 'revealed' || learnPhase === 'explore') {
        map.set(key, { variant: 'flash', label: formatNote(learnActiveNote, accidentalStyle) });
      }
    }

    // 3. Test Mode Active Quiz Pucks
    if (!isLearn && quizQuestion) {
      const q = quizQuestion;
      if (q.direction === 'fret-to-note') {
        const key = `${q.note.stringNumber}:${q.note.fret}`;
        if (!q.answered) {
          map.set(key, { variant: 'quiz-target', label: '?' });
        } else {
          map.set(key, { variant: 'correct', label: formatNote(q.note, accidentalStyle) });
          if (!q.wasCorrect && q.userGuess !== null) {
            const wrongFrets = getMatchingFretsOnString(q.note.stringNumber, q.userGuess);
            for (const wf of wrongFrets) {
              if (wf === q.note.fret) continue;
              map.set(`${q.note.stringNumber}:${wf}`, {
                variant: 'wrong',
                label: formatPitchClass(q.userGuess, accidentalStyle),
              });
            }
          }
        }
      } else if (q.answered) {
        for (const vf of q.validFrets) {
          map.set(`${q.note.stringNumber}:${vf}`, {
            variant: 'correct',
            label: formatNote(q.note, accidentalStyle),
          });
        }
        if (!q.wasCorrect && q.userGuess !== null) {
          const wrongNote = getNoteAt(q.note.stringNumber, q.userGuess);
          if (wrongNote) {
            map.set(`${q.note.stringNumber}:${q.userGuess}`, {
              variant: 'wrong',
              label: formatNote(wrongNote, accidentalStyle),
            });
          }
        }
      }
    }

    return map;
  }, [
    isLearn,
    peekNotes,
    selectedSet,
    noteFilter,
    accidentalStyle,
    learnActiveNote,
    learnPhase,
    quizQuestion,
  ]);

  const renderCell = (stringNumber: number, fret: number, isOpen: boolean) => {
    const note = getNoteAt(stringNumber, fret);
    if (!note) return null;

    const canExplore = isLearn && !learnRunning;
    const canGuessFret = testActiveString === stringNumber;
    const clickable = canExplore || canGuessFret;
    const puck = puckMap.get(`${stringNumber}:${fret}`);
    const isActiveCell = stringNumber === activeString && fret === activeFret;
    const cellRefKey = `${stringNumber}-${fret}`;

    return (
      <div
        key={cellRefKey}
        ref={(el) => {
          if (el) {
            cellRefs.current.set(cellRefKey, el);
          } else {
            cellRefs.current.delete(cellRefKey);
          }
        }}
        className={['fret-cell', isOpen && 'open-fret-target', clickable && 'clickable']
          .filter(Boolean)
          .join(' ')}
        role={clickable ? 'button' : undefined}
        tabIndex={clickable ? (isActiveCell ? 0 : -1) : undefined}
        aria-label={`${ordinal(stringNumber)} string, ${fret === 0 ? 'open' : `fret ${fret}`}`}
        onFocus={() => {
          if (clickable) setFocusedCell({ stringNumber, fret });
        }}
        onClick={() => {
          if (clickable) onFretClick(note);
        }}
        onKeyDown={(e) => {
          if (!clickable) return;
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onFretClick(note);
            return;
          }

          let nextString = stringNumber;
          let nextFret = fret;
          if (e.key === 'ArrowUp') {
            nextString = canExplore ? Math.max(1, stringNumber - 1) : stringNumber;
          } else if (e.key === 'ArrowDown') {
            nextString = canExplore ? Math.min(6, stringNumber + 1) : stringNumber;
          } else if (e.key === 'ArrowLeft') {
            nextFret = Math.max(0, fret - 1);
          } else if (e.key === 'ArrowRight') {
            nextFret = Math.min(12, fret + 1);
          } else if (e.key === 'Home') {
            nextFret = 0;
          } else if (e.key === 'End') {
            nextFret = 12;
          } else {
            return;
          }

          e.preventDefault();
          setFocusedCell({ stringNumber: nextString, fret: nextFret });
          cellRefs.current.get(`${nextString}-${nextFret}`)?.focus();
        }}
      >
        <div className={['note-puck', puck && 'visible', puck?.variant].filter(Boolean).join(' ')}>
          {puck ? puck.label : ''}
        </div>
      </div>
    );
  };

  return (
    <section
      className="bg-surface dark:bg-surface flex flex-col gap-2.5 rounded-lg border border-white/8 px-5 pt-3.5 pb-4 shadow-[0_12px_36px_rgba(0,0,0,0.28)] dark:border-white/8"
      aria-label="6-String Guitar Fretboard"
    >
      <div className="w-full overflow-x-auto">
        <div className="flex min-w-[720px] flex-col gap-2 select-none">
          {/* Fret Numbers Header */}
          {showFretNumbers && (
            <div className="fret-grid-template text-ink-muted dark:text-ink-muted items-center font-mono text-[0.75rem]">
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
                      : INLAY_SINGLE_FRETS.includes(fret)
                        ? 'text-ink-secondary dark:text-ink-secondary font-bold'
                        : 'font-medium'
                  }`}
                >
                  {fret}
                </div>
              ))}
            </div>
          )}

          {/* Guitar Neck */}
          <div className="fretboard-wood" data-wood={fretboardWood}>
            {/* Background Columns & Inlays */}
            <div
              className="fret-columns-layer fret-grid-template pointer-events-none absolute inset-0"
              aria-hidden="true"
            >
              <div className="open-zone-bg" />
              <div className="nut-bar" />
              {FRET_NUMBERS.map((fret) => (
                <div key={fret} className="fret-space-bg">
                  {INLAY_SINGLE_FRETS.includes(fret) && <span className="inlay-dot single" />}
                  {INLAY_DOUBLE_FRETS.includes(fret) && (
                    <>
                      <span className="inlay-dot double-top" />
                      <span className="inlay-dot double-bottom" />
                    </>
                  )}
                </div>
              ))}
            </div>

            {/* Strings & Interactive Fret Cells */}
            <div className="relative z-[2] flex flex-col">
              {STRINGS.map((str) => {
                const isFocused =
                  !isLearn && quizQuestion
                    ? quizQuestion.note.stringNumber === str.number
                    : selectedSet.has(str.number);
                const isBadgeActive = selectedSet.has(str.number);
                const isPlucked = pluckedStringNumber === str.number && pluckSeq > 0;

                return (
                  <div
                    key={str.id}
                    className={[
                      'string-row',
                      'fret-grid-template',
                      isFocused ? 'focused' : 'dimmed',
                      isPlucked && 'plucked',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                  >
                    <div
                      key={isPlucked ? `${str.id}-wire-${pluckSeq}` : `${str.id}-wire`}
                      className={['string-wire', str.wound && 'wound'].filter(Boolean).join(' ')}
                      style={{ '--string-thickness': `${str.thickness}px` } as React.CSSProperties}
                    />

                    <div className="relative z-[3] flex h-full items-center justify-between pr-1.5 pl-2.5">
                      <button
                        type="button"
                        aria-pressed={isBadgeActive}
                        title={`Toggle string ${str.number} (${str.label})`}
                        onClick={() => onToggleString(str.number)}
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-[6px] border font-mono text-[0.72rem] font-bold transition-all ${
                          isBadgeActive
                            ? 'border-amber-bright bg-amber text-canvas dark:border-amber-bright dark:bg-amber dark:text-canvas'
                            : 'bg-elevated text-ink-secondary hover:text-ink-primary dark:bg-elevated dark:text-ink-secondary dark:hover:text-ink-primary border-white/14 hover:border-white/28 dark:border-white/14'
                        }`}
                      >
                        {str.number}
                      </button>
                      {renderCell(str.number, 0, true)}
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

      {/* Bottom Bar: Controls (left) & Mode Legend (right) */}
      <div className="text-ink-muted dark:text-ink-muted flex flex-wrap items-center justify-between gap-2 text-[0.74rem]">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={allSelected}
            onClick={onSelectAllStrings}
            title="Select all 6 strings"
            className={`inline-flex items-center gap-1.5 rounded-sm border px-[11px] py-[5px] text-[0.78rem] font-semibold whitespace-nowrap transition-all ${
              allSelected
                ? 'border-amber/55 bg-amber/15 text-amber-bright dark:border-amber/55 dark:bg-amber/15 dark:text-amber-bright'
                : 'bg-elevated text-ink-secondary hover:text-ink-primary dark:bg-elevated dark:text-ink-secondary dark:hover:text-ink-primary border-white/8 hover:border-white/16 dark:border-white/8'
            }`}
          >
            All 6
          </button>

          {isLearn && (
            <button
              type="button"
              aria-pressed={peekNotes}
              onClick={onTogglePeek}
              title="Show all filtered notes on the neck"
              className={`inline-flex items-center gap-1.5 rounded-sm border px-[11px] py-[5px] text-[0.78rem] font-semibold transition-all ${
                peekNotes
                  ? 'border-cyan/50 bg-cyan/13 text-ink-primary dark:border-cyan/50 dark:bg-cyan/13 dark:text-ink-primary'
                  : 'bg-elevated text-ink-secondary hover:text-ink-primary dark:bg-elevated dark:text-ink-secondary dark:hover:text-ink-primary border-white/8 hover:border-white/16 dark:border-white/8'
              }`}
            >
              <svg
                viewBox="0 0 20 20"
                fill="none"
                className="h-[15px] w-[15px] shrink-0"
                aria-hidden="true"
              >
                <path
                  d="M2.2 10C3.8 6.3 6.7 4.5 10 4.5C13.3 4.5 16.2 6.3 17.8 10C16.2 13.7 13.3 15.5 10 15.5C6.7 15.5 3.8 13.7 2.2 10Z"
                  stroke="currentColor"
                  strokeWidth="1.6"
                />
                <circle cx="10" cy="10" r="2.6" stroke="currentColor" strokeWidth="1.6" />
              </svg>
              <span>{peekNotes ? 'Peeking Notes' : 'Peek Notes'}</span>
            </button>
          )}

          <button
            type="button"
            aria-pressed={showFretNumbers}
            onClick={onToggleShowFretNumbers}
            title={
              showFretNumbers
                ? 'Hide fret numbers above the fretboard'
                : 'Show fret numbers above the fretboard'
            }
            className={`inline-flex items-center gap-1.5 rounded-sm border px-[11px] py-[5px] text-[0.78rem] font-semibold transition-all ${
              showFretNumbers
                ? 'border-cyan/50 bg-cyan/13 text-ink-primary dark:border-cyan/50 dark:bg-cyan/13 dark:text-ink-primary'
                : 'bg-elevated text-ink-secondary hover:text-ink-primary dark:bg-elevated dark:text-ink-secondary dark:hover:text-ink-primary border-white/8 hover:border-white/16 dark:border-white/8'
            }`}
          >
            <svg
              viewBox="0 0 20 20"
              fill="none"
              className="h-[15px] w-[15px] shrink-0"
              aria-hidden="true"
            >
              <path
                d="M7.5 3.5L6 16.5M14 3.5L12.5 16.5M3.5 7.5H16.5M3 12.5H16"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </svg>
            <span>Show Fret Numbers</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3.5">
          {isLearn ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="bg-amber inline-block h-2.5 w-2.5 rounded-full shadow-[0_0_6px_rgba(245,158,11,0.5)]" />
                Active note
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="border-cyan bg-cyan/25 inline-block h-2.5 w-2.5 rounded-full border" />
                Recall (?)
              </span>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="border-cyan bg-cyan/25 inline-block h-2.5 w-2.5 rounded-full border" />
                Target (?)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="bg-emerald inline-block h-2.5 w-2.5 rounded-full shadow-[0_0_6px_rgba(16,185,129,0.5)]" />
                Correct
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="bg-coral inline-block h-2.5 w-2.5 rounded-full shadow-[0_0_6px_rgba(244,63,94,0.5)]" />
                Wrong
              </span>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export default FretboardStage;
