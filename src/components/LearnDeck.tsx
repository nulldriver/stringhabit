import React from 'react';
import { FLASH_PACE_PRESETS, RECALL_DELAY_PRESETS } from '../data/presets';
import { formatNote, ordinal, type AccidentalStyle } from '../engine/theory';
import type { LearnDrillState } from '../hooks/useLearnDrill';

export interface LearnDeckProps {
  readonly drill: LearnDrillState;
  readonly accidentalStyle: AccidentalStyle;
  readonly flashDurationMs: number;
  readonly recallMs: number;
  readonly onToggleRun: () => void;
  readonly onStepNext: () => void;
  readonly onChangeFlashPace: (ms: number) => void;
  readonly onChangeRecallDelay: (ms: number) => void;
}

export const LearnDeck: React.FC<LearnDeckProps> = ({
  drill,
  accidentalStyle,
  flashDurationMs,
  recallMs,
  onToggleRun,
  onStepNext,
  onChangeFlashPace,
  onChangeRecallDelay,
}) => {
  const { activeNote, phase, isRunning, totalInRound } = drill;
  const activePace =
    FLASH_PACE_PRESETS.find((p) => p.ms === flashDurationMs) ?? FLASH_PACE_PRESETS[3];
  const activeRecall =
    RECALL_DELAY_PRESETS.find((p) => p.ms === recallMs) ?? RECALL_DELAY_PRESETS[2];

  let badgeLabel = '—';
  let badgeClass =
    'border-white/12 bg-elevated text-ink-muted dark:border-white/12 dark:bg-elevated dark:text-ink-muted';
  let posTitle = 'Ready to practice';
  let posSub = 'Press Start Flash or Space to drill notes on your selected string(s).';

  if (activeNote) {
    const fretText = activeNote.fret === 0 ? 'Open' : `Fret ${activeNote.fret}`;
    const strDisplay = activeNote.stringLabel.replace(/^\d+(st|nd|rd|th) · /, '');
    posTitle = `${ordinal(activeNote.stringNumber)} String (${strDisplay}) · ${fretText}`;

    const noteLabel = formatNote(activeNote, accidentalStyle);
    if (phase === 'mystery') {
      badgeLabel = '?';
      badgeClass =
        'border-cyan bg-cyan/18 text-ink-primary dark:border-cyan dark:bg-cyan/18 dark:text-ink-primary';
      posSub = 'Name the note before it reveals…';
    } else if (phase === 'explore') {
      badgeLabel = noteLabel;
      badgeClass =
        'border-amber bg-amber/20 text-amber-bright dark:border-amber dark:bg-amber/20 dark:text-amber-bright';
      posSub = `Inspected note: ${noteLabel}`;
    } else {
      badgeLabel = noteLabel;
      badgeClass =
        'border-amber bg-amber/20 text-amber-bright dark:border-amber dark:bg-amber/20 dark:text-amber-bright';
      posSub = recallMs > 0 ? `Answer: ${noteLabel}` : `Note: ${noteLabel}`;
    }
  }

  return (
    <section
      className={`bg-surface dark:bg-surface flex flex-col gap-3 rounded-lg border px-4 py-3.5 shadow-[0_14px_40px_rgba(0,0,0,0.32)] transition-all ${
        isRunning
          ? 'border-amber/55 shadow-[0_14px_40px_rgba(0,0,0,0.32),0_0_32px_rgba(245,158,11,0.12)]'
          : 'border-white/8 dark:border-white/8'
      }`}
      aria-label="Notes Learn Deck"
    >
      {/* Band 1: Flash Pace & Recall Delay Pills */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Flash Pace">
          <span className="text-ink-muted mr-0.5 text-[0.72rem] font-semibold">Flash Pace</span>
          {FLASH_PACE_PRESETS.map((preset) => {
            const active = preset.ms === flashDurationMs;
            return (
              <button
                key={preset.ms}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeFlashPace(preset.ms)}
                className={`rounded-[6px] border px-2 py-0.75 text-[0.74rem] font-semibold transition-all ${
                  active
                    ? 'border-amber/60 bg-amber/18 text-amber-bright dark:border-amber/60 dark:bg-amber/18 dark:text-amber-bright'
                    : 'bg-recessed text-ink-secondary hover:text-ink-primary dark:bg-recessed dark:text-ink-secondary dark:hover:text-ink-primary border-white/10'
                }`}
              >
                {preset.shortLabel}
              </button>
            );
          })}
          <span className="text-amber-bright ml-1 font-mono text-[0.72rem] font-semibold">
            {activePace.readout}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Recall Delay">
          <span className="text-ink-muted mr-0.5 text-[0.72rem] font-semibold">
            Recall (‘?’ First)
          </span>
          {RECALL_DELAY_PRESETS.map((preset) => {
            const active = preset.ms === recallMs;
            return (
              <button
                key={preset.ms}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeRecallDelay(preset.ms)}
                className={`rounded-[6px] border px-2 py-0.75 text-[0.74rem] font-semibold transition-all ${
                  active
                    ? 'border-cyan/60 bg-cyan/18 text-ink-primary dark:border-cyan/60 dark:bg-cyan/18 dark:text-ink-primary'
                    : 'bg-recessed text-ink-secondary hover:text-ink-primary dark:bg-recessed dark:text-ink-secondary dark:hover:text-ink-primary border-white/10'
                }`}
              >
                {preset.shortLabel}
              </button>
            );
          })}
          <span className="text-cyan ml-1 font-mono text-[0.72rem] font-semibold">
            {activeRecall.readout}
          </span>
        </div>
      </div>

      {/* Band 2: Transport | Compact Active Drill Readout */}
      <div className="grid grid-cols-1 items-center gap-3 border-t border-white/8 pt-3 lg:grid-cols-[auto_minmax(280px,1fr)]">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-pressed={isRunning}
            disabled={totalInRound === 0}
            onClick={onToggleRun}
            className={`inline-flex items-center gap-1.75 rounded-[9px] px-4 py-2 text-[0.86rem] font-bold transition-all ${
              isRunning ? 'btn-running-stop' : 'btn-amber-primary'
            }`}
          >
            <span aria-hidden="true">{isRunning ? '■' : '▶'}</span>
            <span>{isRunning ? 'Pause' : 'Start Flash'}</span>
            <kbd
              className={`rounded-[5px] px-1.5 py-0.5 font-mono text-[0.65rem] font-semibold ${
                isRunning ? 'bg-white/12' : 'bg-black/18'
              }`}
            >
              Space
            </kbd>
          </button>

          <button
            type="button"
            disabled={totalInRound === 0}
            onClick={onStepNext}
            className="bg-elevated text-ink-primary hover:bg-hover dark:bg-elevated dark:text-ink-primary dark:hover:bg-hover inline-flex items-center gap-1 rounded-[8px] border border-white/14 px-3 py-2 text-[0.78rem] font-semibold transition-all hover:border-white/28 dark:border-white/14"
          >
            Next Note →
          </button>
        </div>

        <div className="bg-recessed dark:bg-recessed flex items-center gap-2.5 rounded-md border border-white/8 px-3 py-2 dark:border-white/8">
          <div
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-[10px] border font-mono text-[1.05rem] font-extrabold transition-all ${badgeClass}`}
          >
            {badgeLabel}
          </div>

          <div className="min-w-0 flex-1">
            <div role="status" aria-live="polite" aria-atomic="true">
              <div className="text-ink-primary dark:text-ink-primary truncate text-[0.86rem] font-bold">
                {posTitle}
              </div>
              <div className="text-ink-secondary dark:text-ink-secondary truncate text-[0.73rem]">
                {posSub}
              </div>
            </div>
            <div
              className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/8 dark:bg-white/8"
              aria-hidden="true"
            >
              {drill.timerBarMs > 0 && (
                <div
                  key={drill.timerBarKey}
                  className={`flash-timer-drain h-full rounded-full ${
                    drill.timerBarColor === 'cyan'
                      ? 'from-cyan to-ink-primary bg-gradient-to-r'
                      : 'from-amber to-amber-bright bg-gradient-to-r'
                  }`}
                  style={{ animationDuration: `${drill.timerBarMs}ms` }}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default LearnDeck;
