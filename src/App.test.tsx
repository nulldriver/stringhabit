import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';

describe('App Practice defaults', () => {
  beforeEach(() => {
    localStorage.clear();
    window.location.hash = '';
    localStorage.setItem(
      'stringhabit_prefs_v1',
      JSON.stringify({ hasSeenWelcome: true, metroAccentBeat1: true }),
    );
    HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
      this.open = false;
    };
  });

  it('defaults Accent Beat 1 off and Guide Tone on for the Practice screen', () => {
    render(<App initialView="practice" />);

    fireEvent.click(screen.getByRole('button', { name: 'Practice Options' }));
    const accentBtn = screen.getByRole('button', { name: 'Accent Beat 1' });
    const countInBtn = screen.getByRole('button', { name: 'Count-in (1 Bar)' });
    const guideToneBtn = screen.getByRole('button', { name: 'Guide Tone' });

    expect(accentBtn.getAttribute('aria-pressed')).toBe('false');
    expect(countInBtn.getAttribute('aria-pressed')).toBe('true');
    expect(guideToneBtn.getAttribute('aria-pressed')).toBe('true');
  });

  it('toggles Accent Beat 1 and Guide Tone independently from Metronome', () => {
    render(<App initialView="practice" />);

    fireEvent.click(screen.getByRole('button', { name: 'Practice Options' }));
    const practiceAccentBtn = screen.getByRole('button', { name: 'Accent Beat 1' });
    const guideToneBtn = screen.getByRole('button', { name: 'Guide Tone' });

    fireEvent.click(practiceAccentBtn);
    fireEvent.click(guideToneBtn);

    expect(practiceAccentBtn.getAttribute('aria-pressed')).toBe('true');
    expect(guideToneBtn.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(screen.getByRole('tab', { name: 'Metronome' }));

    const metroAccentBtn = screen.getByRole('button', { name: 'Accent Beat 1' });
    expect(metroAccentBtn.getAttribute('aria-pressed')).toBe('true');
  });

  it('keeps Metronome Accent Beat 1 on by default independently of Practice', () => {
    render(<App initialView="practice" />);

    fireEvent.click(screen.getByRole('button', { name: 'Practice Options' }));
    expect(screen.getByRole('button', { name: 'Accent Beat 1' }).getAttribute('aria-pressed')).toBe(
      'false',
    );

    fireEvent.click(screen.getByRole('tab', { name: 'Metronome' }));

    expect(screen.getByRole('button', { name: 'Accent Beat 1' }).getAttribute('aria-pressed')).toBe(
      'true',
    );
  });
});

describe('Show Fret Numbers across Practice, Learn, and Test', () => {
  beforeEach(() => {
    localStorage.clear();
    window.location.hash = '';
    localStorage.setItem('stringhabit_prefs_v1', JSON.stringify({ hasSeenWelcome: true }));
    HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
      this.open = true;
    };
    HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
      this.open = false;
    };
  });

  it('hides fret numbers by default, renders Show Fret Numbers next to Peek Notes, toggles across views, stays enabled in Test, and persists', () => {
    const { container } = render(<App initialView="practice" />);

    const practicePeek = screen.getByRole('button', { name: 'Peek Notes' });
    const practiceShow = screen.getByRole('button', { name: 'Show Fret Numbers' });
    expect(
      practicePeek.compareDocumentPosition(practiceShow) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(practiceShow.getAttribute('aria-pressed')).toBe('false');
    expect(screen.queryByText('15')).toBeNull();

    fireEvent.click(practiceShow);
    expect(practiceShow.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText('15')).toBeTruthy();

    const saved = JSON.parse(localStorage.getItem('stringhabit_prefs_v1')!) as {
      showFretNumbers: boolean;
    };
    expect(saved.showFretNumbers).toBe(true);

    // Switch to Learn: remains toggled on and fret numbers are visible
    fireEvent.click(screen.getByRole('tab', { name: 'Learn' }));
    const learnPeek = screen.getByRole('button', { name: 'Peek Notes' });
    const learnShow = screen.getByRole('button', {
      name: 'Show Fret Numbers',
    }) as HTMLButtonElement;
    expect(
      learnPeek.compareDocumentPosition(learnShow) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(learnShow.disabled).toBe(false);
    expect(learnShow.getAttribute('aria-pressed')).toBe('true');
    const learnHeader = container.querySelector('.fret-grid-template');
    expect(learnHeader?.textContent).toContain('12');

    // Switch to Test: Peek Notes is disabled, Show Fret Numbers stays enabled
    fireEvent.click(screen.getByRole('tab', { name: 'Test' }));
    const testPeek = screen.getByRole('button', { name: 'Peek Notes' }) as HTMLButtonElement;
    const testShow = screen.getByRole('button', { name: 'Show Fret Numbers' }) as HTMLButtonElement;
    expect(testPeek.disabled).toBe(true);
    expect(testShow.disabled).toBe(false);
    expect(testShow.getAttribute('aria-pressed')).toBe('true');
    const testHeaderShown = container.querySelector('.fret-grid-template');
    expect(testHeaderShown?.textContent).toContain('12');

    // Toggling off in Test hides fret numbers again
    fireEvent.click(testShow);
    expect(testShow.getAttribute('aria-pressed')).toBe('false');
    const testHeaderHidden = container.querySelector('.fret-grid-template');
    expect(testHeaderHidden?.textContent).not.toContain('12');
    const savedAfter = JSON.parse(localStorage.getItem('stringhabit_prefs_v1')!) as {
      showFretNumbers: boolean;
    };
    expect(savedAfter.showFretNumbers).toBe(false);
  });
});
