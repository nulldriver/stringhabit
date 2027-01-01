import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { APP_TABS } from '../data/presets';
import { TopBar, type TopBarProps } from './TopBar';

function renderTopBar(overrides: Partial<TopBarProps> = {}) {
  const props: TopBarProps = {
    activeView: 'notes',
    soundEnabled: true,
    scalesRunning: false,
    metronomeRunning: false,
    tunerListening: false,
    onSelectView: vi.fn(),
    onToggleSound: vi.fn(),
    onOpenSettings: vi.fn(),
    ...overrides,
  };
  return render(<TopBar {...props} />);
}

describe('TopBar mode lights', () => {
  it('defines five mode tabs with Notes first and unique dotClass values', () => {
    expect(APP_TABS.map((t) => t.id)).toEqual(['notes', 'scales', 'chords', 'tuner', 'metronome']);
    expect(new Set(APP_TABS.map((t) => t.dotClass)).size).toBe(APP_TABS.length);
  });

  it('renders distinct indicator light color classes for all five modes', () => {
    renderTopBar();

    const notesDot = screen.getByRole('tab', { name: 'Notes' }).querySelector('span');
    const scalesDot = screen.getByRole('tab', { name: 'Scales' }).querySelector('span');
    const chordsDot = screen.getByRole('tab', { name: 'Chords' }).querySelector('span');
    const tunerDot = screen.getByRole('tab', { name: 'Tuner' }).querySelector('span');
    const metronomeDot = screen.getByRole('tab', { name: 'Metronome' }).querySelector('span');

    expect(notesDot?.classList.contains('bg-amber')).toBe(true);
    expect(scalesDot?.classList.contains('bg-coral')).toBe(true);
    expect(chordsDot?.classList.contains('bg-teal')).toBe(true);
    expect(tunerDot?.classList.contains('bg-violet')).toBe(true);
    expect(metronomeDot?.classList.contains('bg-emerald')).toBe(true);

    const colorClasses = [notesDot, scalesDot, chordsDot, tunerDot, metronomeDot].map((dot) =>
      Array.from(dot?.classList ?? []).find((cls) => cls.startsWith('bg-')),
    );
    expect(new Set(colorClasses).size).toBe(5);
  });

  it('returns to Notes mode when clicking the brand logo button', () => {
    const onSelectView = vi.fn();
    renderTopBar({ activeView: 'scales', onSelectView });

    fireEvent.click(screen.getByTitle('Return to Notes mode'));
    expect(onSelectView).toHaveBeenCalledWith('notes');
  });

  it('renders a Settings gear icon button instead of "?" and calls onOpenSettings', () => {
    const onOpenSettings = vi.fn();
    renderTopBar({ onOpenSettings });

    const settingsBtn = screen.getByRole('button', { name: 'Open Settings' });
    expect(settingsBtn.querySelector('svg')).not.toBeNull();
    expect(settingsBtn.textContent).not.toContain('?');

    fireEvent.click(settingsBtn);
    expect(onOpenSettings).toHaveBeenCalledTimes(1);
  });

  it('renders an icon-only speaker button that shows a slash when muted', () => {
    const onToggleSound = vi.fn();
    const { unmount } = renderTopBar({ soundEnabled: true, onToggleSound });

    const soundOnBtn = screen.getByRole('button', { name: 'Sound On' });
    expect(soundOnBtn.getAttribute('aria-pressed')).toBe('true');
    expect(soundOnBtn.querySelector('svg')).not.toBeNull();
    expect(soundOnBtn.textContent).toBe('');
    expect(soundOnBtn.querySelector('line')).toBeNull();

    fireEvent.click(soundOnBtn);
    expect(onToggleSound).toHaveBeenCalledTimes(1);

    unmount();

    renderTopBar({ soundEnabled: false, onToggleSound });
    const mutedBtn = screen.getByRole('button', { name: 'Muted' });
    expect(mutedBtn.getAttribute('aria-pressed')).toBe('false');
    expect(mutedBtn.querySelector('svg')).not.toBeNull();
    expect(mutedBtn.textContent).toBe('');
    expect(mutedBtn.querySelector('line')).not.toBeNull();
  });
});
