import React from 'react';
import { ALL_FRET_NUMBERS } from '../data/presets';
import {
  PITCH_CLASSES,
  formatNote,
  formatPitchClass,
  ordinal,
  type AccidentalStyle,
  type NoteFilter,
} from '../engine/theory';
import type { QuizQuestion } from '../hooks/useQuiz';

export interface TestDeckProps {
  readonly question: QuizQuestion | null;
  readonly noteFilter: NoteFilter;
  readonly accidentalStyle: AccidentalStyle;
  readonly onSubmitNote: (pc: number) => void;
  readonly onSubmitFret: (fret: number) => void;
  readonly onReplayTone: () => void;
  readonly onNextQuestion: () => void;
}

export const TestDeck: React.FC<TestDeckProps> = ({
  question,
  noteFilter,
  accidentalStyle,
  onSubmitNote,
  onSubmitFret,
  onReplayTone,
  onNextQuestion,
}) => {
  const naturals = PITCH_CLASSES.filter((p) => p.isNatural);
  const accidentalOffset = accidentalStyle === 'flat' ? 11 : 1;
  const accidentalSlots = naturals.map((natural) => {
    const candidate = PITCH_CLASSES[(natural.pc + accidentalOffset) % 12];
    return candidate.isNatural ? null : candidate;
  });

  let badgeLabel = '?';
  let directionTag = 'Identify the Note';
  let heading = 'Select at least one string to begin.';
  let subHint = 'Click any string badge (1–6) on the fretboard above.';

  if (question) {
    const strDisplay = question.note.stringLabel.replace(/^\d+(st|nd|rd|th) · /, '');
    if (question.direction === 'fret-to-note') {
      badgeLabel = question.answered ? formatNote(question.note, accidentalStyle) : '?';
      directionTag = 'Identify the Note';
      heading = `What note is on the ${ordinal(question.note.stringNumber)} String (${strDisplay}) at ${
        question.note.fret === 0 ? 'Open' : `Fret ${question.note.fret}`
      }?`;
      subHint = 'Select the matching note below.';
    } else {
      const noteLabel = formatNote(question.note, accidentalStyle);
      badgeLabel = noteLabel;
      directionTag = 'Find the Fret';
      heading = `Where is ${noteLabel} on the ${ordinal(question.note.stringNumber)} String (${strDisplay})?`;
      subHint = 'Click the fret on the neck above or choose a fret number below.';
    }
  }

  const isAnswered = Boolean(question?.answered);
  const isCorrect = Boolean(question?.answered && question.wasCorrect);

  return (
    <section
      className="bg-surface dark:bg-surface flex flex-col gap-3 rounded-lg border border-white/8 px-4 py-3.5 shadow-[0_14px_40px_rgba(0,0,0,0.32)] transition-all dark:border-white/8"
      aria-label="Notes Practice Deck"
    >
      {/* Band 1: Compact Prompt / Inline Feedback Arena */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-md border px-3.5 py-2.5 transition-all ${
          isAnswered
            ? isCorrect
              ? 'border-emerald/45 bg-emerald/12 dark:border-emerald/45 dark:bg-emerald/12'
              : 'border-coral/45 bg-coral/12 dark:border-coral/45 dark:bg-coral/12'
            : 'bg-recessed dark:bg-recessed border-white/8 dark:border-white/8'
        }`}
      >
        <div className="flex min-w-0 basis-full items-center gap-3 sm:flex-1 sm:basis-0">
          <div
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-[10px] border font-mono text-[1.15rem] font-extrabold transition-all ${
              isAnswered
                ? isCorrect
                  ? 'border-emerald bg-emerald/20 text-emerald dark:border-emerald dark:text-emerald'
                  : 'border-coral bg-coral/20 text-coral dark:border-coral dark:text-coral'
                : 'border-cyan bg-cyan/18 text-ink-primary dark:border-cyan dark:bg-cyan/18 dark:text-ink-primary'
            }`}
          >
            {badgeLabel}
          </div>

          <div className="min-w-0 flex-1">
            <span
              className={`text-[0.68rem] font-bold tracking-[0.07em] uppercase ${
                isAnswered
                  ? isCorrect
                    ? 'text-emerald dark:text-emerald'
                    : 'text-coral dark:text-coral'
                  : 'text-cyan dark:text-cyan'
              }`}
            >
              {isAnswered ? (isCorrect ? 'Correct' : 'Not Quite') : directionTag}
            </span>

            {isAnswered && question?.feedbackMessage ? (
              <div
                role="status"
                aria-live="polite"
                className={`mt-0.5 text-[0.94rem] leading-snug font-bold ${
                  isCorrect ? 'text-emerald dark:text-emerald' : 'text-coral dark:text-coral'
                }`}
              >
                {question.feedbackMessage}
              </div>
            ) : (
              <h2 className="text-ink-primary dark:text-ink-primary m-0 mt-0.5 text-[0.96rem] leading-snug font-bold tracking-[-0.01em]">
                {heading}
              </h2>
            )}

            <p className="text-ink-secondary dark:text-ink-secondary m-0 mt-0.5 text-[0.75rem]">
              {isAnswered ? 'Press Enter or click Next to continue.' : subHint}
            </p>
          </div>
        </div>

        <div className="flex max-w-full flex-wrap items-center gap-1.5 sm:shrink-0">
          <button
            type="button"
            disabled={!question}
            onClick={onReplayTone}
            className="bg-elevated text-ink-primary hover:bg-hover dark:bg-elevated dark:text-ink-primary dark:hover:bg-hover rounded-[8px] border border-white/14 px-3 py-1.75 text-[0.78rem] font-semibold transition-all hover:border-white/28 dark:border-white/14"
          >
            ♪ Hear Pitch
          </button>

          {isAnswered ? (
            <button
              type="button"
              onClick={onNextQuestion}
              className="bg-elevated text-ink-primary hover:bg-hover dark:bg-elevated dark:text-ink-primary dark:hover:bg-hover inline-flex items-center gap-1.5 rounded-[8px] border border-white/22 px-3.5 py-1.75 text-[0.78rem] font-bold transition-all hover:border-white/36 dark:border-white/22"
            >
              <span>Next →</span>
              <kbd className="rounded-[5px] bg-white/10 px-1.5 py-0.5 font-mono text-[0.65rem] font-semibold">
                Enter
              </kbd>
            </button>
          ) : (
            <button
              type="button"
              disabled={!question}
              onClick={onNextQuestion}
              className="bg-elevated text-ink-secondary hover:text-ink-primary dark:bg-elevated dark:text-ink-secondary dark:hover:text-ink-primary rounded-[8px] border border-white/12 px-3 py-1.75 text-[0.78rem] font-semibold transition-colors hover:border-white/24 dark:border-white/12"
            >
              Skip →
            </button>
          )}
        </div>
      </div>

      {/* Band 2: Compact Answer Pad */}
      {question && (
        <div className="border-t border-white/8 pt-3 dark:border-white/8">
          {question.direction === 'fret-to-note' ? (
            <div className="grid w-full max-w-[470px] grid-cols-7 gap-1.5">
              {[...naturals, ...accidentalSlots].map((pitch, idx) => {
                if (!pitch) {
                  return <span key={`spacer-${idx}`} aria-hidden="true" />;
                }

                const disabledByFilter =
                  (noteFilter === 'naturals' && !pitch.isNatural) ||
                  (noteFilter === 'accidentals' && pitch.isNatural);
                const isCorrectChoice = question.answered && pitch.pc === question.note.pc;
                const isWrongChoice =
                  question.answered && !question.wasCorrect && pitch.pc === question.userGuess;

                return (
                  <button
                    key={pitch.pc}
                    type="button"
                    disabled={disabledByFilter || question.answered}
                    onClick={() => onSubmitNote(pitch.pc)}
                    className={`rounded-[8px] border px-1 py-2 text-[0.86rem] font-bold transition-all sm:px-3 ${
                      isCorrectChoice
                        ? 'border-emerald bg-emerald/22 text-ink-primary dark:border-emerald dark:bg-emerald/22'
                        : isWrongChoice
                          ? 'border-coral bg-coral/22 text-ink-primary dark:border-coral dark:bg-coral/22'
                          : pitch.isNatural
                            ? 'bg-elevated text-ink-primary hover:border-cyan hover:bg-hover dark:bg-elevated dark:text-ink-primary border-white/16 hover:-translate-y-px dark:border-white/16'
                            : 'bg-surface text-ink-secondary hover:border-cyan hover:bg-hover hover:text-ink-primary dark:bg-surface dark:text-ink-secondary border-white/11 hover:-translate-y-px dark:border-white/11'
                    }`}
                  >
                    {formatPitchClass(pitch.pc, accidentalStyle)}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {ALL_FRET_NUMBERS.map((fret) => {
                const isValidChoice = question.answered && question.validFrets.includes(fret);
                const isWrongChoice =
                  question.answered && !question.wasCorrect && fret === question.userGuess;

                return (
                  <button
                    key={fret}
                    type="button"
                    disabled={question.answered}
                    onClick={() => onSubmitFret(fret)}
                    className={`min-w-[58px] rounded-[8px] border px-2.5 py-2 text-[0.86rem] font-bold transition-all ${
                      isValidChoice
                        ? 'border-emerald bg-emerald/22 text-ink-primary dark:border-emerald dark:bg-emerald/22'
                        : isWrongChoice
                          ? 'border-coral bg-coral/22 text-ink-primary dark:border-coral dark:bg-coral/22'
                          : 'bg-elevated text-ink-primary hover:border-cyan hover:bg-hover dark:bg-elevated dark:text-ink-primary border-white/16 hover:-translate-y-px dark:border-white/16'
                    }`}
                  >
                    {fret === 0 ? 'Open (0)' : fret}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
};

export default TestDeck;
