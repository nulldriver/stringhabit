import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { DEFAULT_FREE_PRACTICE_CONFIG, type FreePracticeConfig } from '../engine/patterns';
import { FreePracticePanel, type FreePracticePanelProps } from './FreePracticePanel';

function renderPanel(overrides: Partial<FreePracticePanelProps> = {}) {
  const config: FreePracticeConfig = overrides.config ?? DEFAULT_FREE_PRACTICE_CONFIG;
  const props: FreePracticePanelProps = {
    config,
    state: {
      phase: 'idle',
      noteIndex: -1,
      loopCount: 1,
      countInBeat: 0,
      countInRemainingSteps: 0,
      activeNote: null,
      inspectedNote: null,
      pluckedStringNumber: null,
      pluckSeq: 0,
    },
    bpm: 100,
    timeSignature: '4/4',
    accentBeat1: true,
    metronomeRunning: false,
    activeBeatIndex: -1,
    accidentalStyle: 'sharp',
    loopEnabled: true,
    onChangeConfig: vi.fn(),
    onToggleLoop: vi.fn(),
    onToggleRun: vi.fn(),
    onRestart: vi.fn(),
    onSetBpm: vi.fn(),
    onStepBpm: vi.fn(),
    onTapTempo: vi.fn(),
    ...overrides,
  };
  return { ...render(<FreePracticePanel {...props} />), props };
}

describe('FreePracticePanel', () => {
  it('allows selecting a different root key in scale mode', () => {
    const onChangeConfig = vi.fn();
    renderPanel({ onChangeConfig });

    const keyGroup = screen.getByRole('group', { name: 'Root Key' });
    fireEvent.click(within(keyGroup).getByRole('button', { name: 'G' }));
    expect(onChangeConfig).toHaveBeenLastCalledWith({
      ...DEFAULT_FREE_PRACTICE_CONFIG,
      rootPc: 7,
    });
  });

  it('renders spider presets, finger dropdowns, and start fret selector in spider mode', () => {
    const onChangeConfig = vi.fn();
    const spiderConfig: FreePracticeConfig = {
      category: 'spider',
      rootPc: 9,
      fingerPattern: [1, 4, 2, 3],
      startFret: 1,
      direction: 'asc',
      playbackOrder: 'linear',
      sequencePattern: 'groups-of-3',
    };
    renderPanel({ config: spiderConfig, onChangeConfig });

    fireEvent.click(screen.getByRole('button', { name: '1-3-2-4' }));
    expect(onChangeConfig).toHaveBeenLastCalledWith({
      ...spiderConfig,
      fingerPattern: [1, 3, 2, 4],
    });

    fireEvent.change(screen.getByLabelText('Spider finger 2'), { target: { value: '2' } });
    expect(onChangeConfig).toHaveBeenLastCalledWith({
      ...spiderConfig,
      fingerPattern: [1, 2, 2, 3],
    });

    fireEvent.change(screen.getByLabelText('Start fret'), { target: { value: '5' } });
    expect(onChangeConfig).toHaveBeenLastCalledWith({
      ...spiderConfig,
      startFret: 5,
    });
  });

  it('handles Loop toggle, BPM slider, steppers, presets, and Tap Tempo', () => {
    const onToggleLoop = vi.fn();
    const onSetBpm = vi.fn();
    const onStepBpm = vi.fn();
    const onTapTempo = vi.fn();

    renderPanel({ onToggleLoop, onSetBpm, onStepBpm, onTapTempo });

    const loopBtn = screen.getByRole('button', { name: /Loop On/ });
    expect(loopBtn.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(loopBtn);
    expect(onToggleLoop).toHaveBeenCalledTimes(1);

    fireEvent.change(screen.getByLabelText('Free practice BPM slider'), {
      target: { value: '140' },
    });
    expect(onSetBpm).toHaveBeenCalledWith(140);

    fireEvent.click(screen.getByRole('button', { name: '+5' }));
    expect(onStepBpm).toHaveBeenCalledWith(5);

    fireEvent.click(screen.getByRole('button', { name: '144' }));
    expect(onSetBpm).toHaveBeenCalledWith(144);

    fireEvent.click(screen.getByRole('button', { name: 'Tap Tempo' }));
    expect(onTapTempo).toHaveBeenCalledTimes(1);
  });

  it('allows the BPM slider and tempo presets row to wrap on narrow viewports', () => {
    renderPanel();
    const slider = screen.getByLabelText('Free practice BPM slider');
    const row = slider.parentElement!;
    expect(row.classList.contains('flex-wrap')).toBe(true);
    const presetsContainer = screen.getByRole('button', { name: '60' }).parentElement!;
    expect(presetsContainer.classList.contains('flex-wrap')).toBe(true);
  });
});
