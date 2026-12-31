import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  FRETBOARD_INLAY_OPTIONS,
  FRETBOARD_WOOD_OPTIONS,
  GUITAR_BUILD_PRESETS,
  QUICK_GUIDE_ITEMS,
} from '../data/presets';
import { SettingsModal, type SettingsModalProps } from './SettingsModal';

function renderModal(overrides: Partial<SettingsModalProps> = {}) {
  const props: SettingsModalProps = {
    open: true,
    fretboardWood: 'rosewood',
    fretboardInlay: 'dots',
    onChangeFretboardWood: vi.fn(),
    onChangeFretboardInlay: vi.fn(),
    onSelectBuild: vi.fn(),
    onClose: vi.fn(),
    ...overrides,
  };
  return { ...render(<SettingsModal {...props} />), props };
}

describe('SettingsModal', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
      this.open = false;
    };
  });

  it('renders Settings dialog with Fretboard and About StringHabit tabs', () => {
    renderModal();

    expect(screen.getByRole('dialog', { name: 'Settings' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Settings' })).toBeTruthy();

    const fretboardTab = screen.getByRole('tab', { name: 'Fretboard' });
    const aboutTab = screen.getByRole('tab', { name: 'About StringHabit' });
    expect(fretboardTab.getAttribute('aria-selected')).toBe('true');
    expect(aboutTab.getAttribute('aria-selected')).toBe('false');
  });

  it('switches between Fretboard and About StringHabit tabs and honors defaultAboutOpen', () => {
    const view = renderModal({ defaultAboutOpen: true });

    const fretboardTab = screen.getByRole('tab', { name: 'Fretboard' });
    const aboutTab = screen.getByRole('tab', { name: 'About StringHabit' });
    expect(aboutTab.getAttribute('aria-selected')).toBe('true');
    expect(fretboardTab.getAttribute('aria-selected')).toBe('false');
    expect(screen.getByText(/Master guitar fretboard note locations/)).toBeTruthy();
    for (const item of QUICK_GUIDE_ITEMS) {
      expect(screen.getByText(`${item.title}:`)).toBeTruthy();
    }

    fireEvent.click(fretboardTab);
    expect(fretboardTab.getAttribute('aria-selected')).toBe('true');
    expect(aboutTab.getAttribute('aria-selected')).toBe('false');
    expect(screen.getByRole('group', { name: 'Fretboard Wood' })).toBeTruthy();
    view.unmount();

    renderModal({ defaultAboutOpen: false });
    expect(screen.getByRole('tab', { name: 'Fretboard' }).getAttribute('aria-selected')).toBe(
      'true',
    );
  });

  it('renders the true-to-scale Frets 1 to 12 live preview with nut, fret numbers, and alternating Super Split Blocks', () => {
    const dotsView = renderModal({ fretboardWood: 'rosewood', fretboardInlay: 'dots' });
    const preview = screen.getByLabelText('Frets 1 to 12 Preview');
    expect(within(preview).getByText('Rosewood · Dots')).toBeTruthy();
    expect(preview.querySelector('.settings-mini-nut')).not.toBeNull();
    for (let fret = 1; fret <= 12; fret++) {
      expect(within(preview).getByText(String(fret))).toBeTruthy();
    }
    expect(preview.querySelectorAll('.inlay-dot')).toHaveLength(6); // 3, 5, 7, 9, and double at 12
    dotsView.unmount();

    renderModal({ fretboardWood: 'ebony', fretboardInlay: 'super-split-blocks' });
    const splitPreview = screen.getByLabelText('Frets 1 to 12 Preview');
    expect(within(splitPreview).getByText('Ebony · Super Split Blocks')).toBeTruthy();
    expect(splitPreview.querySelectorAll('.inlay-super-split-block')).toHaveLength(6); // 1, 3, 5, 7, 9, 12
    expect(splitPreview.querySelectorAll('.inlay-super-split-3')).toHaveLength(3); // 1, 5, 9
    expect(splitPreview.querySelectorAll('.inlay-super-split-2')).toHaveLength(3); // 3, 7, 12
  });

  it('renders all 12 Guitar Presets, supports brand filtering, and disambiguates identical wood/inlay pairings', () => {
    const onSelectBuild = vi.fn();
    renderModal({
      fretboardWood: 'rosewood',
      fretboardInlay: 'dots',
      onSelectBuild,
    });

    const presetGroup = screen.getByRole('group', { name: 'Guitar Presets' });
    expect(within(presetGroup).getAllByRole('button')).toHaveLength(GUITAR_BUILD_PRESETS.length);
    expect(within(presetGroup).getAllByRole('button')).toHaveLength(12);

    const filterGroup = screen.getByRole('group', { name: 'Filter Guitar Presets' });
    fireEvent.click(within(filterGroup).getByRole('button', { name: 'Gibson' }));
    expect(within(presetGroup).getAllByRole('button')).toHaveLength(7);

    fireEvent.click(within(filterGroup).getByRole('button', { name: 'Fender' }));
    expect(within(presetGroup).getAllByRole('button')).toHaveLength(2);

    const stratRosewoodBtn = within(presetGroup).getByRole('button', {
      name: /Fender Stratocaster \(Rosewood\)/,
    });
    fireEvent.click(stratRosewoodBtn);
    expect(stratRosewoodBtn.getAttribute('aria-pressed')).toBe('true');
    expect(onSelectBuild).toHaveBeenCalledWith('rosewood', 'dots', 'fender-strat-rosewood');

    fireEvent.click(within(filterGroup).getByRole('button', { name: 'More' }));
    expect(within(presetGroup).getAllByRole('button')).toHaveLength(3);

    fireEvent.click(within(filterGroup).getByRole('button', { name: 'All' }));
    expect(within(presetGroup).getAllByRole('button')).toHaveLength(12);

    fireEvent.click(within(presetGroup).getByRole('button', { name: /Les Paul Supreme/ }));
    expect(onSelectBuild).toHaveBeenCalledWith('ebony', 'super-split-blocks', 'les-paul-supreme');
  });

  it('highlights the passed fretboardPreset prop even when another preset shares the same wood and inlay', () => {
    renderModal({
      fretboardWood: 'rosewood',
      fretboardInlay: 'dots',
      fretboardPreset: 'fender-strat-rosewood',
    });

    const presetGroup = screen.getByRole('group', { name: 'Guitar Presets' });
    expect(
      within(presetGroup)
        .getByRole('button', { name: /Fender Stratocaster \(Rosewood\)/ })
        .getAttribute('aria-pressed'),
    ).toBe('true');
    expect(
      within(presetGroup)
        .getByRole('button', { name: /Les Paul Junior/ })
        .getAttribute('aria-pressed'),
    ).toBe('false');
    expect(screen.getByText('Fender Stratocaster (Rosewood) · Rosewood · White Dots')).toBeTruthy();
  });

  it('supports roving tabIndex and Arrow/Home/End keyboard navigation between tabs', () => {
    renderModal({ defaultAboutOpen: false });

    const fretboardTab = screen.getByRole('tab', { name: 'Fretboard' });
    const aboutTab = screen.getByRole('tab', { name: 'About StringHabit' });

    expect(fretboardTab.getAttribute('tabindex')).toBe('0');
    expect(aboutTab.getAttribute('tabindex')).toBe('-1');

    fretboardTab.focus();
    fireEvent.keyDown(fretboardTab, { key: 'ArrowRight' });
    expect(aboutTab.getAttribute('aria-selected')).toBe('true');
    expect(aboutTab.getAttribute('tabindex')).toBe('0');
    expect(fretboardTab.getAttribute('tabindex')).toBe('-1');
    expect(document.activeElement).toBe(aboutTab);

    fireEvent.keyDown(aboutTab, { key: 'ArrowLeft' });
    expect(fretboardTab.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(fretboardTab);

    fireEvent.keyDown(fretboardTab, { key: 'End' });
    expect(aboutTab.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(aboutTab);

    fireEvent.keyDown(aboutTab, { key: 'Home' });
    expect(fretboardTab.getAttribute('aria-selected')).toBe('true');
    expect(document.activeElement).toBe(fretboardTab);
  });

  it('uses a viewport-constrained scrollable body so controls and Done remain reachable', () => {
    renderModal();

    const dialog = screen.getByRole('dialog', { name: 'Settings' });
    expect(dialog.className).toContain('max-h-[calc(100dvh-2rem)]');
    const scrollableBody = dialog.querySelector('.overflow-y-auto.flex-1');
    expect(scrollableBody).not.toBeNull();
    expect(dialog.querySelector('footer')?.className).toContain('shrink-0');
  });

  it('shows Custom status in footer when wood and inlay pairing does not match a preset', () => {
    renderModal({ fretboardWood: 'maple', fretboardInlay: 'sharkfins' });
    expect(screen.getByText('Custom · Maple · Sharkfins')).toBeTruthy();
  });

  it('renders all 5 wood options, marks the active one, and emits changes', () => {
    const onChangeFretboardWood = vi.fn();
    renderModal({ fretboardWood: 'roasted-maple', onChangeFretboardWood });

    const group = screen.getByRole('group', { name: 'Fretboard Wood' });
    const buttons = within(group).getAllByRole('button');
    expect(buttons).toHaveLength(FRETBOARD_WOOD_OPTIONS.length);
    expect(buttons).toHaveLength(5);

    for (const option of FRETBOARD_WOOD_OPTIONS) {
      const btn = within(group).getByRole('button', { name: option.label });
      expect(btn.getAttribute('aria-pressed')).toBe(
        option.id === 'roasted-maple' ? 'true' : 'false',
      );
    }

    fireEvent.click(within(group).getByRole('button', { name: 'Maple' }));
    expect(onChangeFretboardWood).toHaveBeenCalledWith('maple');

    fireEvent.click(within(group).getByRole('button', { name: 'Ebony' }));
    expect(onChangeFretboardWood).toHaveBeenCalledWith('ebony');
  });

  it('renders all 9 Position Inlays options, marks the active one, and emits changes', () => {
    const onChangeFretboardInlay = vi.fn();
    renderModal({ fretboardInlay: 'split-parallelograms', onChangeFretboardInlay });

    const group = screen.getByRole('group', { name: 'Position Inlays' });
    const buttons = within(group).getAllByRole('button');
    expect(buttons).toHaveLength(FRETBOARD_INLAY_OPTIONS.length);
    expect(buttons).toHaveLength(9);

    for (const option of FRETBOARD_INLAY_OPTIONS) {
      const btn = within(group).getByRole('button', { name: option.label });
      expect(btn.getAttribute('aria-pressed')).toBe(
        option.id === 'split-parallelograms' ? 'true' : 'false',
      );
    }

    fireEvent.click(within(group).getByRole('button', { name: 'Sharkfins' }));
    expect(onChangeFretboardInlay).toHaveBeenCalledWith('sharkfins');

    fireEvent.click(within(group).getByRole('button', { name: 'Crowns' }));
    expect(onChangeFretboardInlay).toHaveBeenCalledWith('crowns');
  });

  it('calls onClose when clicking Done or Close Settings', () => {
    const onClose = vi.fn();
    renderModal({ onClose });

    fireEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(onClose).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Close Settings' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});
