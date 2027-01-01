import React from 'react';
import {
  ACCIDENTAL_OPTIONS,
  NOTES_SUBMODE_OPTIONS,
  NOTE_FILTER_OPTIONS,
  QUIZ_TYPE_OPTIONS,
  type NotesSubMode,
  type QuizType,
} from '../data/presets';
import type { AccidentalStyle, NoteFilter } from '../engine/theory';
import type { QuizStats } from '../hooks/useQuiz';

export interface FilterToolbarProps {
  readonly subMode: NotesSubMode;
  readonly noteFilter: NoteFilter;
  readonly accidentalStyle: AccidentalStyle;
  readonly onChangeSubMode: (mode: NotesSubMode) => void;
  readonly onChangeNoteFilter: (filter: NoteFilter) => void;
  readonly onChangeAccidental: (style: AccidentalStyle) => void;
  readonly learnRound?: number;
  readonly learnIndexInRound?: number;
  readonly learnTotalInRound?: number;
  readonly quizType?: QuizType;
  readonly quizStats?: QuizStats;
  readonly onChangeQuizType?: (qtype: QuizType) => void;
  readonly onResetStats?: () => void;
}

export const FilterToolbar: React.FC<FilterToolbarProps> = ({
  subMode,
  noteFilter,
  accidentalStyle,
  onChangeSubMode,
  onChangeNoteFilter,
  onChangeAccidental,
  learnRound = 1,
  learnIndexInRound = 0,
  learnTotalInRound = 0,
  quizType,
  quizStats,
  onChangeQuizType,
  onResetStats,
}) => {
  const accuracyText =
    quizStats && quizStats.total > 0
      ? `${Math.round((quizStats.score / quizStats.total) * 100)}%`
      : '—';

  return (
    <section
      className="bg-surface dark:bg-surface relative flex flex-wrap items-center justify-between gap-2.5 rounded-md border border-white/8 px-3.5 py-2 dark:border-white/8"
      aria-label="Notes Controls"
    >
      <div className="flex min-w-0 flex-wrap items-center gap-2.5">
        <div
          className="bg-recessed inline-flex shrink-0 gap-0.5 rounded-sm border border-white/8 p-[3px]"
          role="group"
          aria-label="Notes Sub-Mode"
        >
          {NOTES_SUBMODE_OPTIONS.map((opt) => {
            const active = subMode === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeSubMode(opt.value)}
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

        {subMode === 'practice' && quizType && onChangeQuizType && (
          <>
            <div
              className="bg-recessed dark:bg-recessed inline-flex shrink-0 gap-0.5 rounded-sm border border-white/8 p-[3px] dark:border-white/8"
              role="group"
              aria-label="Quiz Prompt Type"
            >
              {QUIZ_TYPE_OPTIONS.map((opt) => {
                const active = quizType === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onChangeQuizType(opt.value)}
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
            <span className="hidden h-5 w-px shrink-0 bg-white/10 xl:block" aria-hidden="true" />
          </>
        )}

        <div
          className="bg-recessed dark:bg-recessed inline-flex shrink-0 gap-0.5 rounded-sm border border-white/8 p-[3px] dark:border-white/8"
          role="group"
          aria-label="Note Set"
        >
          {NOTE_FILTER_OPTIONS.map((opt) => {
            const active = noteFilter === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeNoteFilter(opt.value)}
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

        <span className="hidden h-5 w-px shrink-0 bg-white/10 xl:block" aria-hidden="true" />

        <div
          className="bg-recessed dark:bg-recessed inline-flex shrink-0 gap-0.5 rounded-sm border border-white/8 p-[3px] dark:border-white/8"
          role="group"
          aria-label="Accidental Style"
        >
          {ACCIDENTAL_OPTIONS.map((opt) => {
            const active = accidentalStyle === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeAccidental(opt.value)}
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
      </div>

      <div className="flex max-w-full min-w-0 flex-wrap items-center gap-2">
        {subMode === 'learn' ? (
          <span className="bg-recessed text-ink-secondary dark:bg-recessed dark:text-ink-secondary rounded-sm border border-white/8 px-2.5 py-1 font-mono text-[0.74rem] font-semibold whitespace-nowrap dark:border-white/8">
            Round {learnRound} · {learnIndexInRound} / {learnTotalInRound}
          </span>
        ) : (
          quizStats && (
            <>
              <div className="bg-recessed dark:bg-recessed flex items-baseline gap-1.5 rounded-sm border border-white/8 px-2.5 py-1 whitespace-nowrap dark:border-white/8">
                <span className="text-ink-muted dark:text-ink-muted text-[0.68rem] font-semibold tracking-[0.05em] uppercase">
                  Score
                </span>
                <span className="text-ink-primary dark:text-ink-primary font-mono text-[0.8rem] font-bold">
                  {quizStats.score} / {quizStats.total}
                </span>
              </div>
              <div className="bg-recessed dark:bg-recessed flex items-baseline gap-1.5 rounded-sm border border-white/8 px-2.5 py-1 whitespace-nowrap dark:border-white/8">
                <span className="text-ink-muted dark:text-ink-muted text-[0.68rem] font-semibold tracking-[0.05em] uppercase">
                  Accuracy
                </span>
                <span className="text-ink-primary dark:text-ink-primary font-mono text-[0.8rem] font-bold">
                  {accuracyText}
                </span>
              </div>
              <div className="bg-recessed dark:bg-recessed flex items-baseline gap-1.5 rounded-sm border border-white/8 px-2.5 py-1 whitespace-nowrap dark:border-white/8">
                <span className="text-ink-muted dark:text-ink-muted text-[0.68rem] font-semibold tracking-[0.05em] uppercase">
                  Streak
                </span>
                <span className="text-ink-primary dark:text-ink-primary font-mono text-[0.8rem] font-bold">
                  {quizStats.streak}
                </span>
              </div>
              {onResetStats && (
                <button
                  type="button"
                  onClick={onResetStats}
                  className="bg-elevated text-ink-secondary hover:text-ink-primary dark:bg-elevated dark:text-ink-secondary dark:hover:text-ink-primary rounded-sm border border-white/12 px-2.5 py-1 text-[0.75rem] font-semibold whitespace-nowrap transition-colors hover:border-white/22 dark:border-white/12"
                >
                  Reset
                </button>
              )}
            </>
          )
        )}
      </div>
    </section>
  );
};

export default FilterToolbar;
