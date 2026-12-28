import React from 'react';
import {
  BPM_MAX,
  BPM_MIN,
  BPM_STEPPERS,
  TEMPO_PRESETS,
  TIME_SIGNATURE_MAP,
  type TimeSignatureId,
} from '../data/presets';
import {
  SPIDER_PRESETS,
  getScaleAccidentalStyle,
  normalizeFingerPattern,
  type FreePracticeConfig,
} from '../engine/patterns';
import {
  PITCH_CLASSES,
  formatPitchClass,
  getTempoMarking,
  ordinal,
  type AccidentalStyle,
} from '../engine/theory';
import type { FreePracticeState } from '../hooks/useFreePractice';

export interface FreePracticePanelProps {
  readonly config: FreePracticeConfig;
  readonly state: FreePracticeState;
  readonly bpm: number;
  readonly timeSignature: TimeSignatureId;
  readonly accentBeat1: boolean;
  readonly metronomeRunning: boolean;
  readonly activeBeatIndex: number;
  readonly accidentalStyle: AccidentalStyle;
  readonly loopEnabled: boolean;
  readonly onChangeConfig: (config: FreePracticeConfig) => void;
  readonly onToggleLoop: () => void;
  readonly onToggleRun: () => void;
  readonly onRestart: () => void;
  readonly onSetBpm: (bpm: number) => void;
  readonly onStepBpm: (delta: number) => void;
  readonly onTapTempo: () => void;
}

const START_FRET_OPTIONS: readonly number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9];

export const FreePracticePanel: React.FC<FreePracticePanelProps> = ({
  config,
  state,
  bpm,
  timeSignature,
  accentBeat1,
  metronomeRunning,
  activeBeatIndex,
  accidentalStyle,
  loopEnabled,
  onChangeConfig,
  onToggleLoop,
  onToggleRun,
  onRestart,
  onSetBpm,
  onStepBpm,
  onTapTempo,
}) => {
  const beats = TIME_SIGNATURE_MAP[timeSignature].beats;
  const beatIndexes = Array.from({ length: beats }, (_, i) => i);
  const isRunning = state.phase === 'playing' || state.phase === 'count-in';
  const isSpider = config.category === 'spider';
  const fingerPattern = normalizeFingerPattern(config.fingerPattern);
  const tempoMarking = getTempoMarking(bpm);
  const statusAnnouncement =
    state.phase === 'count-in'
      ? `Count-in, beat ${state.countInBeat || 1} of ${beats}.`
      : state.phase === 'playing' && state.activeNote
        ? `${ordinal(state.activeNote.stringNumber)} string, ${state.activeNote.fret === 0 ? 'open' : `fret ${state.activeNote.fret}`}, ${state.activeNote.label}.`
        : state.phase === 'playing'
          ? 'Playing.'
          : state.phase === 'completed'
            ? 'Pattern complete.'
            : '';

  return (
    <div className="flex flex-col gap-3" aria-label="Free Practice Player">
      {/* Compact Unified 2-Band Playback Deck */}
      <section
        className={`bg-surface dark:bg-surface flex flex-col gap-3 rounded-lg border px-4 py-3.5 shadow-[0_14px_40px_rgba(0,0,0,0.32)] transition-all ${
          isRunning
            ? 'border-emerald/55 shadow-[0_14px_40px_rgba(0,0,0,0.32),0_0_32px_rgba(16,185,129,0.12)]'
            : 'border-white/8'
        }`}
        aria-label="Free Practice Playback Controls"
      >
        <div role="status" aria-live="polite" className="sr-only">
          {statusAnnouncement}
        </div>
        {/* Band 1: Key / Spider Picker + Compact Beat Indicator Pads */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          {isSpider ? (
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex flex-wrap items-center gap-1">
                <span className="text-ink-muted mr-0.5 text-[0.72rem] font-semibold">Presets</span>
                {SPIDER_PRESETS.map((preset) => {
                  const active = preset.pattern.every((n, i) => fingerPattern[i] === n);
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        onChangeConfig({
                          ...config,
                          fingerPattern: [...preset.pattern],
                        })
                      }
                      className={`rounded-[6px] border px-2 py-0.75 font-mono text-[0.72rem] font-semibold transition-all ${
                        active
                          ? 'border-emerald/60 bg-emerald/16 text-emerald'
                          : 'bg-recessed text-ink-secondary hover:text-ink-primary border-white/10'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-1">
                <span className="text-ink-muted mr-0.5 text-[0.72rem] font-semibold">Fingers</span>
                {fingerPattern.map((f, fIdx) => (
                  <select
                    key={fIdx}
                    value={f}
                    aria-label={`Spider finger ${fIdx + 1}`}
                    onChange={(e) => {
                      const nextPat = normalizeFingerPattern(config.fingerPattern);
                      nextPat[fIdx] = Number(e.target.value);
                      onChangeConfig({
                        ...config,
                        fingerPattern: nextPat,
                      });
                    }}
                    className="bg-recessed text-ink-primary focus:border-emerald rounded-[6px] border border-white/12 px-1.5 py-0.75 font-mono text-[0.72rem] outline-none"
                  >
                    {[1, 2, 3, 4].map((num) => (
                      <option key={num} value={num}>
                        {num}
                      </option>
                    ))}
                  </select>
                ))}
              </div>

              <label className="flex items-center gap-1.5">
                <span className="text-ink-muted text-[0.72rem] font-semibold">Start Fret</span>
                <select
                  value={config.startFret}
                  aria-label="Start fret"
                  onChange={(e) =>
                    onChangeConfig({
                      ...config,
                      startFret: Number(e.target.value),
                    })
                  }
                  className="bg-recessed text-ink-primary focus:border-emerald rounded-[6px] border border-white/12 px-2 py-0.75 font-mono text-[0.72rem] outline-none"
                >
                  {START_FRET_OPTIONS.map((fret) => (
                    <option key={fret} value={fret}>
                      {fret}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-ink-muted mr-0.5 text-[0.72rem] font-semibold">Key</span>
              <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Root Key">
                {PITCH_CLASSES.map((info) => {
                  const acc = getScaleAccidentalStyle(config.category, info.pc, accidentalStyle);
                  const label = formatPitchClass(info.pc, acc);
                  const active = config.rootPc === info.pc;
                  return (
                    <button
                      key={info.pc}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        onChangeConfig({
                          ...config,
                          rootPc: info.pc,
                        })
                      }
                      className={`min-w-[32px] rounded-[6px] border px-1.5 py-0.75 font-mono text-[0.72rem] font-bold transition-all ${
                        active
                          ? 'border-amber/60 bg-amber/18 text-amber-bright'
                          : 'bg-recessed text-ink-secondary hover:text-ink-primary border-white/10'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Compact Beat Indicator Pads */}
          <div
            className="grid shrink-0 gap-1"
            style={{ gridTemplateColumns: `repeat(${beats}, minmax(32px, 1fr))` }}
            aria-label="Free Practice Beat Indicator"
          >
            {beatIndexes.map((idx) => {
              const active = metronomeRunning && activeBeatIndex === idx;
              const isAccent = active && idx === 0 && accentBeat1;
              return (
                <div
                  key={idx}
                  className={`flex h-8 min-w-[32px] items-center justify-center rounded-[7px] border font-mono text-[0.76rem] font-bold transition-all duration-75 ${
                    isAccent
                      ? 'border-amber-bright from-amber/28 to-amber/10 text-amber-bright bg-gradient-to-br shadow-[0_0_14px_rgba(245,158,11,0.28)]'
                      : active
                        ? 'border-emerald from-emerald/28 to-emerald/10 text-ink-primary bg-gradient-to-br shadow-[0_0_12px_rgba(16,185,129,0.26)]'
                        : 'bg-recessed text-ink-muted border-white/8'
                  }`}
                >
                  {idx + 1}
                </div>
              );
            })}
          </div>
        </div>

        {/* Band 2: Transport | Compact Live BPM Control */}
        <div className="grid grid-cols-1 items-center gap-3 border-t border-white/8 pt-3 lg:grid-cols-[auto_minmax(340px,1fr)]">
          {/* Transport */}
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-pressed={isRunning}
              onClick={onToggleRun}
              className={`inline-flex items-center gap-1.75 rounded-[9px] px-4 py-2 text-[0.86rem] font-bold transition-all ${
                isRunning ? 'btn-running-stop' : 'btn-emerald-primary'
              }`}
            >
              <span aria-hidden="true">{isRunning ? '■' : '▶'}</span>
              <span>
                {isRunning ? 'Stop' : state.phase === 'completed' ? 'Play Again' : 'Start'}
              </span>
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
              onClick={onRestart}
              className="bg-elevated text-ink-primary hover:bg-hover rounded-[8px] border border-white/14 px-2.5 py-2 text-[0.78rem] font-semibold"
            >
              Restart
            </button>

            <button
              type="button"
              aria-pressed={loopEnabled}
              onClick={onToggleLoop}
              className={`inline-flex items-center gap-1 rounded-[8px] border px-2.5 py-2 text-[0.78rem] font-semibold whitespace-nowrap transition-all ${
                loopEnabled
                  ? 'border-emerald/55 bg-emerald/15 text-emerald'
                  : 'bg-elevated text-ink-secondary hover:text-ink-primary border-white/12'
              }`}
            >
              <span aria-hidden="true">↻</span>
              <span>{loopEnabled ? 'Loop On' : 'Loop Off'}</span>
            </button>
          </div>

          {/* Compact Live BPM Control */}
          <div className="bg-recessed flex flex-col gap-1.5 rounded-md border border-white/8 px-3 py-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-baseline gap-1.5">
                <span className="text-ink-primary font-mono text-[1.25rem] leading-none font-extrabold">
                  {bpm}
                </span>
                <span className="text-emerald font-mono text-[0.68rem] font-bold">BPM</span>
                <span className="text-ink-muted text-[0.7rem] font-medium">{tempoMarking}</span>
              </div>

              <div className="flex items-center gap-1" role="group" aria-label="Fine adjust BPM">
                {BPM_STEPPERS.map((delta) => (
                  <button
                    key={delta}
                    type="button"
                    onClick={() => onStepBpm(delta)}
                    className="bg-elevated text-ink-secondary hover:border-emerald hover:text-emerald rounded-[5px] border border-white/10 px-1.75 py-0.5 font-mono text-[0.7rem] font-bold"
                  >
                    {delta > 0 ? `+${delta}` : `−${Math.abs(delta)}`}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={onTapTempo}
                  className="bg-elevated text-ink-primary hover:bg-hover ml-0.5 rounded-[5px] border border-white/14 px-2 py-0.5 text-[0.7rem] font-semibold whitespace-nowrap"
                >
                  Tap Tempo
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="range"
                min={BPM_MIN}
                max={BPM_MAX}
                value={bpm}
                aria-label="Free practice BPM slider"
                onChange={(e) => onSetBpm(Number(e.target.value))}
                className="bpm-slider h-1.5 min-w-[100px] flex-1 cursor-pointer"
              />
              <div className="flex flex-wrap items-center gap-1">
                {TEMPO_PRESETS.map((preset) => {
                  const active = bpm === preset.bpm;
                  return (
                    <button
                      key={preset.name}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSetBpm(preset.bpm)}
                      title={`${preset.name} (${preset.description})`}
                      className={`rounded-[5px] border px-1.5 py-0.5 font-mono text-[0.68rem] font-bold transition-all ${
                        active
                          ? 'border-emerald bg-emerald/18 text-emerald'
                          : 'bg-elevated text-ink-secondary hover:text-ink-primary border-white/10'
                      }`}
                    >
                      {preset.bpm}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default FreePracticePanel;
