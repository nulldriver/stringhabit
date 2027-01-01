import React from 'react';
import {
  BPM_MAX,
  BPM_MIN,
  BPM_STEPPERS,
  TIME_SIGNATURE_MAP,
  type ChordDisplayMode,
  type TimeSignatureId,
} from '../data/presets';
import type { ProgressionChord, TempoRampConfig } from '../engine/chords';
import { getTempoMarking } from '../engine/theory';
import type { ChordPracticeState } from '../hooks/useChordPractice';
import { ChordDiagramSvg } from './ChordDiagramSvg';

export interface ChordsPracticePanelProps {
  readonly chords: readonly ProgressionChord[];
  readonly currentChord: ProgressionChord | null;
  readonly nextChord: ProgressionChord | null;
  readonly state: ChordPracticeState;
  readonly totalBeatsPerChord: number;
  readonly bpm: number;
  readonly timeSignature: TimeSignatureId;
  readonly accentBeat1: boolean;
  readonly metronomeRunning: boolean;
  readonly activeBeatIndex: number;
  readonly loopEnabled: boolean;
  readonly tempoRamp: TempoRampConfig;
  readonly displayMode: ChordDisplayMode;
  readonly onToggleRun: () => void;
  readonly onRestart: () => void;
  readonly onToggleLoop: () => void;
  readonly onSelectChord: (index: number) => void;
  readonly onOpenCustomModal: () => void;
  readonly onSetBpm: (bpm: number) => void;
  readonly onStepBpm: (delta: number) => void;
  readonly onTapTempo: () => void;
  readonly onChangeTempoRamp: (next: TempoRampConfig) => void;
}

export const ChordsPracticePanel: React.FC<ChordsPracticePanelProps> = ({
  chords,
  currentChord,
  nextChord,
  state,
  totalBeatsPerChord,
  bpm,
  timeSignature,
  accentBeat1,
  metronomeRunning,
  activeBeatIndex,
  loopEnabled,
  tempoRamp,
  displayMode,
  onToggleRun,
  onRestart,
  onToggleLoop,
  onSelectChord,
  onOpenCustomModal,
  onSetBpm,
  onStepBpm,
  onTapTempo,
  onChangeTempoRamp,
}) => {
  const beats = TIME_SIGNATURE_MAP[timeSignature].beats;
  const beatIndexes = Array.from({ length: beats }, (_, i) => i);
  const isRunning = state.phase === 'playing' || state.phase === 'count-in';
  const tempoMarking = getTempoMarking(bpm);
  const safeDisplayMode: ChordDisplayMode = displayMode === 'notes' ? 'notes' : 'fingers';

  const progressPct =
    state.phase === 'playing' && totalBeatsPerChord > 0 && state.beatInChord >= 0
      ? Math.min(100, ((state.beatInChord + 1) / totalBeatsPerChord) * 100)
      : state.phase === 'completed'
        ? 100
        : 0;

  const hasNextChord = chords.length > 1 && (loopEnabled || state.chordIndex < chords.length - 1);
  const nextIndex = hasNextChord ? (state.chordIndex + 1) % chords.length : -1;
  const statusText =
    state.phase === 'count-in'
      ? `Count-in · Beat ${state.countInBeat || 1} of ${beats}. Get ready for ${currentChord?.fullName ?? 'chord'}.`
      : state.phase === 'playing' && currentChord
        ? nextChord
          ? `Playing ${currentChord.fullName}. Next chord ${nextChord.fullName} in ${state.beatsRemainingInChord} beats.`
          : `Playing final chord ${currentChord.fullName}. ${state.beatsRemainingInChord} beats remaining.`
        : state.phase === 'completed'
          ? 'Progression complete.'
          : '';

  return (
    <section
      className={`bg-surface flex flex-col gap-3.5 rounded-lg border px-4 py-3.5 shadow-[0_14px_40px_rgba(0,0,0,0.32)] transition-all ${
        isRunning
          ? 'border-emerald/50 shadow-[0_14px_40px_rgba(0,0,0,0.32),0_0_30px_rgba(16,185,129,0.12)]'
          : 'border-white/8'
      }`}
      aria-label="Chord Practice Deck"
    >
      <div role="status" aria-live="polite" className="sr-only">
        {statusText}
      </div>

      {/* Band 1: Live Chord Stage & Beat Indicator Pads */}
      <div className="grid grid-cols-1 items-stretch gap-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto]">
        {/* Current Chord Card */}
        <div
          className={`bg-recessed flex flex-col justify-between gap-2.5 rounded-md border p-3.5 transition-all ${
            state.phase === 'playing'
              ? 'border-amber/65 shadow-[0_0_24px_rgba(245,158,11,0.14)]'
              : state.phase === 'count-in'
                ? 'border-cyan/60 shadow-[0_0_20px_rgba(56,189,248,0.14)]'
                : 'border-amber/40'
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              <span className="text-amber-bright font-mono text-[0.68rem] font-bold tracking-[0.06em] uppercase">
                {state.phase === 'count-in'
                  ? `Count-in · Beat ${state.countInBeat || 1} / ${beats}`
                  : state.phase === 'completed'
                    ? 'Completed'
                    : `Now Playing · Bar ${state.barInChord} of ${Math.max(1, Math.round(totalBeatsPerChord / beats))}`}
              </span>
              <div className="text-ink-primary text-[2rem] leading-none font-extrabold tracking-[-0.03em]">
                {currentChord?.symbol ?? '—'}
              </div>
              <div className="text-ink-secondary truncate text-[0.78rem] font-medium">
                {currentChord ? `${currentChord.fullName} · ${currentChord.voicing.name}` : '—'}
              </div>
            </div>

            {currentChord && (
              <ChordDiagramSvg
                voicing={currentChord.voicing}
                size="md"
                accent="amber"
                displayMode={safeDisplayMode}
                ariaLabel={`Current chord ${currentChord.fullName}`}
              />
            )}
          </div>

          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/8" aria-hidden="true">
            <div
              className={`h-full rounded-full transition-all duration-150 ${
                state.phase === 'count-in' ? 'bg-cyan' : 'bg-amber'
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Transition Arrow */}
        <div
          className="text-ink-muted hidden items-center justify-center text-[1.1rem] font-bold lg:flex"
          aria-hidden="true"
        >
          →
        </div>

        {/* Next Up Look-Ahead Card */}
        <div className="bg-recessed border-cyan/30 flex flex-col justify-between gap-2.5 rounded-md border p-3.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              <span className="text-cyan font-mono text-[0.68rem] font-bold tracking-[0.06em] uppercase">
                {!nextChord
                  ? 'End of Progression'
                  : state.phase === 'playing'
                    ? `Next in ${state.beatsRemainingInChord} ${state.beatsRemainingInChord === 1 ? 'beat' : 'beats'}`
                    : 'Up Next'}
              </span>
              <div className="text-ink-primary text-[2rem] leading-none font-extrabold tracking-[-0.03em]">
                {nextChord ? nextChord.symbol : 'Finish'}
              </div>
              <div className="text-ink-secondary truncate text-[0.78rem] font-medium">
                {nextChord
                  ? `${nextChord.fullName} · ${nextChord.voicing.name}`
                  : state.phase === 'completed'
                    ? 'Progression complete'
                    : 'Stops after this chord'}
              </div>
            </div>

            {nextChord && (
              <ChordDiagramSvg
                voicing={nextChord.voicing}
                size="md"
                accent="cyan"
                displayMode={safeDisplayMode}
                ariaLabel={`Next chord ${nextChord.fullName}`}
              />
            )}
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="border-cyan/45 bg-cyan/14 text-cyan rounded-full border px-2 py-0.5 text-[0.68rem] font-bold">
              {nextChord ? 'Prepare' : 'Done'}
            </span>
            <span className="text-ink-muted font-mono text-[0.7rem]">
              {nextChord ? 'Up next' : 'Loop off'}
            </span>
          </div>
        </div>

        {/* Beat Pulse Pads */}
        <div className="bg-recessed flex flex-col justify-between gap-2.5 rounded-md border border-white/8 p-3.5">
          <div className="flex items-center justify-between gap-4">
            <span className="text-ink-muted text-[0.68rem] font-semibold tracking-[0.07em] uppercase">
              Beat Pulse
            </span>
            <span className="text-ink-secondary font-mono text-[0.72rem] font-semibold whitespace-nowrap">
              Loop {state.loopCount} · {state.changesCount} changes
            </span>
          </div>

          <div
            className="grid gap-1.5"
            style={{ gridTemplateColumns: `repeat(${beats}, minmax(44px, 1fr))` }}
            aria-label="Chord Practice Beat Indicator"
          >
            {beatIndexes.map((idx) => {
              const active = metronomeRunning && activeBeatIndex === idx;
              const isAccent = idx === 0 && accentBeat1;
              return (
                <div
                  key={idx}
                  className={`flex h-16 min-w-[44px] flex-col items-center justify-center gap-0.5 rounded-[9px] border font-mono transition-all duration-75 ${
                    active && isAccent
                      ? 'border-amber-bright from-amber/28 to-amber/10 text-amber-bright bg-gradient-to-br shadow-[0_0_16px_rgba(245,158,11,0.3)]'
                      : active
                        ? 'border-emerald from-emerald/28 to-emerald/10 text-ink-primary bg-gradient-to-br shadow-[0_0_14px_rgba(16,185,129,0.28)]'
                        : 'bg-elevated text-ink-muted border-white/8'
                  }`}
                >
                  <span className="text-[1rem] leading-none font-extrabold">{idx + 1}</span>
                  <span className="text-[0.58rem] font-semibold tracking-[0.05em] uppercase">
                    {isAccent ? 'Accent' : 'Beat'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Band 2: Interactive Progression Timeline */}
      <div
        className="flex flex-wrap items-center gap-2"
        role="group"
        aria-label="Progression Timeline"
      >
        {chords.map((item, idx) => {
          const isCurrent = idx === state.chordIndex;
          const isNext = nextIndex !== -1 && idx === nextIndex && !isCurrent;
          const title = item.roman ? `${item.roman} · ${item.symbol}` : item.symbol;
          const voicingLabel =
            item.voicing.isOpen && item.voicing.baseFret === 1
              ? 'Open'
              : `${item.voicing.baseFret}fr · ${item.voicing.name}`;

          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={isCurrent}
              onClick={() => onSelectChord(idx)}
              className={`flex min-w-[120px] flex-1 flex-col gap-0.5 rounded-[9px] border px-3 py-2 text-left transition-all ${
                isCurrent
                  ? 'border-amber bg-amber/12 text-ink-primary shadow-[0_0_14px_rgba(245,158,11,0.16)]'
                  : isNext
                    ? 'border-cyan/45 bg-cyan/8 text-ink-primary hover:border-cyan/65'
                    : 'bg-recessed text-ink-secondary hover:text-ink-primary border-white/10 hover:border-white/22'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[0.84rem] font-bold">{title}</span>
                {isCurrent && (
                  <span className="bg-amber/22 text-amber-bright rounded-full px-1.5 py-0.25 text-[0.62rem] font-bold">
                    Active
                  </span>
                )}
                {isNext && (
                  <span className="bg-cyan/20 text-cyan rounded-full px-1.5 py-0.25 text-[0.62rem] font-bold">
                    Next
                  </span>
                )}
              </div>
              <span className="text-ink-muted font-mono text-[0.68rem]">{voicingLabel}</span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onOpenCustomModal}
          className="bg-recessed text-ink-secondary hover:border-amber/55 hover:text-amber-bright flex h-[54px] items-center justify-center rounded-[9px] border border-dashed border-white/20 px-4 text-[0.78rem] font-semibold whitespace-nowrap transition-all"
        >
          + Add
        </button>
      </div>

      {/* Band 3: Transport & Live BPM / Tempo Ramp Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-3">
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
            <span>{isRunning ? 'Stop' : state.phase === 'completed' ? 'Play Again' : 'Start'}</span>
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
            className="bg-elevated text-ink-primary hover:bg-hover rounded-[8px] border border-white/14 px-3 py-2 text-[0.78rem] font-semibold"
          >
            Restart
          </button>

          <button
            type="button"
            aria-pressed={loopEnabled}
            onClick={onToggleLoop}
            className={`inline-flex items-center gap-1 rounded-[8px] border px-3 py-2 text-[0.78rem] font-semibold whitespace-nowrap transition-all ${
              loopEnabled
                ? 'border-amber/55 bg-amber/15 text-amber-bright'
                : 'bg-elevated text-ink-secondary hover:text-ink-primary border-white/12'
            }`}
          >
            <span aria-hidden="true">↻</span>
            <span>{loopEnabled ? 'Loop On' : 'Loop Off'}</span>
          </button>
        </div>

        {/* Live BPM & Tempo Ramp */}
        <div className="bg-recessed flex flex-1 flex-wrap items-center justify-between gap-2.5 rounded-md border border-white/8 px-3 py-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-baseline gap-1.5">
              <span className="text-ink-primary font-mono text-[1.2rem] leading-none font-extrabold tabular-nums">
                {bpm}
              </span>
              <span className="text-ink-muted font-mono text-[0.68rem] font-bold">BPM</span>
              <span className="text-ink-secondary text-[0.72rem] font-medium">{tempoMarking}</span>
            </div>

            <div
              className="flex items-center gap-1"
              role="group"
              aria-label="Fine adjust chord BPM"
            >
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

          <input
            type="range"
            min={BPM_MIN}
            max={BPM_MAX}
            value={bpm}
            aria-label="Chord practice BPM slider"
            onChange={(e) => onSetBpm(Number(e.target.value))}
            className="bpm-slider h-1.5 min-w-[90px] flex-1 cursor-pointer"
          />

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              aria-pressed={tempoRamp.enabled}
              onClick={() => onChangeTempoRamp({ ...tempoRamp, enabled: !tempoRamp.enabled })}
              className={`inline-flex items-center gap-1.5 rounded-[7px] border px-2.5 py-1 font-mono text-[0.7rem] font-semibold whitespace-nowrap transition-all ${
                tempoRamp.enabled
                  ? 'border-amber/55 bg-amber/16 text-amber-bright'
                  : 'bg-elevated text-ink-secondary hover:text-ink-primary border-white/12'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${tempoRamp.enabled ? 'bg-amber-bright' : 'bg-ink-muted'}`}
              />
              <span>
                Tempo Ramp: +{tempoRamp.stepBpm} BPM / {tempoRamp.everyLoops} loops →{' '}
                {tempoRamp.targetBpm}
              </span>
            </button>

            {tempoRamp.enabled && (
              <div className="flex items-center gap-1 font-mono text-[0.68rem]">
                <select
                  aria-label="Ramp BPM step"
                  value={tempoRamp.stepBpm}
                  onChange={(e) =>
                    onChangeTempoRamp({ ...tempoRamp, stepBpm: Number(e.target.value) })
                  }
                  className="bg-elevated text-ink-primary rounded-[5px] border border-white/12 px-1 py-0.5 outline-none"
                >
                  {[2, 4, 5, 8, 10].map((val) => (
                    <option key={val} value={val}>
                      +{val}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Ramp target BPM"
                  value={tempoRamp.targetBpm}
                  onChange={(e) =>
                    onChangeTempoRamp({ ...tempoRamp, targetBpm: Number(e.target.value) })
                  }
                  className="bg-elevated text-ink-primary rounded-[5px] border border-white/12 px-1 py-0.5 outline-none"
                >
                  {[90, 100, 110, 120, 140, 160, 180, 200].map((val) => (
                    <option key={val} value={val}>
                      → {val}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default ChordsPracticePanel;
