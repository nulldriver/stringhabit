import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { App } from './App';

function openNotesPractice() {
  const subModeGroup = screen.getByRole('group', { name: 'Notes Sub-Mode' });
  fireEvent.click(within(subModeGroup).getByRole('button', { name: 'Practice' }));
}

function openNotesLearn() {
  const subModeGroup = screen.getByRole('group', { name: 'Notes Sub-Mode' });
  fireEvent.click(within(subModeGroup).getByRole('button', { name: 'Learn' }));
}

function openScalesPractice() {
  const subModeGroup = screen.getByRole('group', { name: 'Scales Sub-Mode' });
  fireEvent.click(within(subModeGroup).getByRole('button', { name: 'Practice' }));
}

describe('App Scales Practice defaults', () => {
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

  it('defaults Accent Beat 1 off and Guide Tone on for Scales Practice', () => {
    render(<App initialView="scales" />);
    openScalesPractice();

    fireEvent.click(screen.getByRole('button', { name: 'Practice Options' }));
    const accentBtn = screen.getByRole('button', { name: 'Accent Beat 1' });
    const countInBtn = screen.getByRole('button', { name: 'Count-in (1 Bar)' });
    const guideToneBtn = screen.getByRole('button', { name: 'Guide Tone' });

    expect(accentBtn.getAttribute('aria-pressed')).toBe('false');
    expect(countInBtn.getAttribute('aria-pressed')).toBe('true');
    expect(guideToneBtn.getAttribute('aria-pressed')).toBe('true');
  });

  it('toggles Accent Beat 1 and Guide Tone independently from Metronome', () => {
    render(<App initialView="scales" />);
    openScalesPractice();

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

  it('keeps Metronome Accent Beat 1 on by default independently of Scales Practice', () => {
    render(<App initialView="scales" />);
    openScalesPractice();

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

describe('Fretboard-first layout and Show Fret Numbers across Notes, Scales, and Chords', () => {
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

  it('defaults to Notes as the first tab and orders Fretboard → Toolbar → Deck on Notes Learn and Practice', () => {
    render(<App />);

    const tabs = screen.getAllByRole('tab');
    expect(tabs[0].textContent).toBe('Notes');
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');

    const learnBoard = screen.getByLabelText('6-String Guitar Fretboard');
    const learnToolbar = screen.getByLabelText('Notes Controls');
    const learnDeck = screen.getByLabelText('Notes Learn Deck');

    expect(
      learnBoard.compareDocumentPosition(learnToolbar) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      learnToolbar.compareDocumentPosition(learnDeck) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    openNotesPractice();

    const practiceBoard = screen.getByLabelText('6-String Guitar Fretboard');
    const practiceToolbar = screen.getByLabelText('Notes Controls');
    const practiceDeck = screen.getByLabelText('Notes Practice Deck');

    expect(
      practiceBoard.compareDocumentPosition(practiceToolbar) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      practiceToolbar.compareDocumentPosition(practiceDeck) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();

    expect(screen.queryByRole('button', { name: /Peek Notes/i })).toBeNull();
    openNotesLearn();
    expect(screen.getByLabelText('Notes Learn Deck')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Peek Notes' })).toBeTruthy();
  });

  it('redirects legacy #/learn and #/test hashes to #/notes with the matching sub-mode', () => {
    window.location.hash = '#/learn';
    const learnMount = render(<App />);

    expect(window.location.hash).toBe('#/notes');
    expect(screen.getByRole('tab', { name: 'Notes' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByLabelText('Notes Learn Deck')).toBeTruthy();
    learnMount.unmount();

    window.location.hash = '#/test';
    render(<App />);

    expect(window.location.hash).toBe('#/notes');
    expect(screen.getByRole('tab', { name: 'Notes' }).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByLabelText('Notes Practice Deck')).toBeTruthy();
  });

  it('hides fret numbers by default, renders Show Fret Numbers next to Peek Notes in Scales Practice and Notes Learn, hides Peek Notes in Notes Practice, and persists', () => {
    render(<App initialView="scales" />);
    openScalesPractice();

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

    // Switch to Notes (Learn sub-mode): remains toggled on and fret numbers are visible
    fireEvent.click(screen.getByRole('tab', { name: 'Notes' }));
    const learnBoard = screen.getByLabelText('6-String Guitar Fretboard');
    const learnPeek = screen.getByRole('button', { name: 'Peek Notes' });
    const learnShow = screen.getByRole('button', {
      name: 'Show Fret Numbers',
    }) as HTMLButtonElement;
    expect(
      learnPeek.compareDocumentPosition(learnShow) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(learnShow.disabled).toBe(false);
    expect(learnShow.getAttribute('aria-pressed')).toBe('true');
    expect(learnBoard.querySelector('.fret-grid-template')?.textContent).toContain('12');

    // Switch to Notes Practice: Peek Notes is hidden, Show Fret Numbers stays enabled
    openNotesPractice();
    const notesPracticeBoard = screen.getByLabelText('6-String Guitar Fretboard');
    expect(screen.queryByRole('button', { name: /Peek Notes/i })).toBeNull();
    const practiceShowBtn = screen.getByRole('button', {
      name: 'Show Fret Numbers',
    }) as HTMLButtonElement;
    expect(practiceShowBtn.disabled).toBe(false);
    expect(practiceShowBtn.getAttribute('aria-pressed')).toBe('true');
    expect(notesPracticeBoard.querySelector('.fret-grid-template')?.textContent).toContain('12');

    // Toggling off in Notes Practice hides fret numbers again
    fireEvent.click(practiceShowBtn);
    expect(practiceShowBtn.getAttribute('aria-pressed')).toBe('false');
    expect(notesPracticeBoard.querySelector('.fret-grid-template')?.textContent).not.toContain(
      '12',
    );
    const savedAfter = JSON.parse(localStorage.getItem('stringhabit_prefs_v1')!) as {
      showFretNumbers: boolean;
    };
    expect(savedAfter.showFretNumbers).toBe(false);
  });

  it('applies Guitar Presets and custom inlays from Settings across Scales and Notes', () => {
    render(<App initialView="scales" />);
    openScalesPractice();

    fireEvent.click(screen.getByRole('button', { name: 'Open Settings' }));
    const dialog = screen.getByRole('dialog', { name: 'Settings' });

    fireEvent.click(within(dialog).getByRole('button', { name: /Les Paul Supreme/ }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Done' }));

    const practiceBoard = screen.getByLabelText('Free Practice Fretboard');
    expect(practiceBoard.querySelector('.fretboard-wood')?.getAttribute('data-wood')).toBe('ebony');
    expect(practiceBoard.querySelector('.fretboard-wood')?.getAttribute('data-inlay')).toBe(
      'super-split-blocks',
    );
    expect(practiceBoard.querySelectorAll('.inlay-super-split-block')).toHaveLength(7);

    fireEvent.click(screen.getByRole('button', { name: 'Open Settings' }));
    const dialogAgain = screen.getByRole('dialog', { name: 'Settings' });
    fireEvent.click(within(dialogAgain).getByRole('button', { name: 'Sharkfins' }));
    fireEvent.click(within(dialogAgain).getByRole('button', { name: 'Done' }));

    const saved = JSON.parse(localStorage.getItem('stringhabit_prefs_v1')!) as {
      fretboardWood: string;
      fretboardInlay: string;
    };
    expect(saved.fretboardWood).toBe('ebony');
    expect(saved.fretboardInlay).toBe('sharkfins');

    fireEvent.click(screen.getByRole('tab', { name: 'Notes' }));
    const learnBoard = screen.getByLabelText('6-String Guitar Fretboard');
    expect(learnBoard.querySelector('.fretboard-wood')?.getAttribute('data-inlay')).toBe(
      'sharkfins',
    );
    expect(learnBoard.querySelectorAll('.inlay-sharkfin')).toHaveLength(5);

    openNotesPractice();
    const notesPracticeBoard = screen.getByLabelText('6-String Guitar Fretboard');
    expect(notesPracticeBoard.querySelector('.fretboard-wood')?.getAttribute('data-inlay')).toBe(
      'sharkfins',
    );
    expect(notesPracticeBoard.querySelectorAll('.inlay-sharkfin')).toHaveLength(5);
  });

  it('preserves the chosen preset identity when reopening Settings', () => {
    render(<App initialView="scales" />);

    fireEvent.click(screen.getByRole('button', { name: 'Open Settings' }));
    const dialog = screen.getByRole('dialog', { name: 'Settings' });
    fireEvent.click(
      within(dialog).getByRole('button', { name: /Fender Stratocaster \(Rosewood\)/ }),
    );
    fireEvent.click(within(dialog).getByRole('button', { name: 'Done' }));

    fireEvent.click(screen.getByRole('button', { name: 'Open Settings' }));
    const reopened = screen.getByRole('dialog', { name: 'Settings' });
    expect(
      within(reopened)
        .getByRole('button', { name: /Fender Stratocaster \(Rosewood\)/ })
        .getAttribute('aria-pressed'),
    ).toBe('true');
    expect(
      within(reopened)
        .getByRole('button', { name: /Les Paul Junior/ })
        .getAttribute('aria-pressed'),
    ).toBe('false');
    expect(
      within(reopened).getByText('Fender Stratocaster (Rosewood) · Rosewood · White Dots'),
    ).toBeTruthy();
  });

  it('navigates to Scales tab, maps legacy #/practice hash to Scales, and switches between Learn and Practice', () => {
    window.location.hash = '#/practice';
    render(<App />);

    expect(window.location.hash).toBe('#/scales');
    expect(screen.getByRole('tab', { name: 'Scales' }).getAttribute('aria-selected')).toBe('true');
    const learnBoard = screen.getByLabelText('Scale Explorer Fretboard');
    expect(learnBoard).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Show Fret Numbers' }));
    expect(screen.getByText('15')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Open Settings' }));
    const dialog = screen.getByRole('dialog', { name: 'Settings' });
    fireEvent.click(within(dialog).getByRole('button', { name: /Les Paul Custom/ }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Done' }));

    expect(learnBoard.querySelector('.fretboard-wood')?.getAttribute('data-wood')).toBe('ebony');
    expect(learnBoard.querySelector('.fretboard-wood')?.getAttribute('data-inlay')).toBe(
      'mop-blocks',
    );

    openScalesPractice();
    expect(screen.getByLabelText('Free Practice Fretboard')).toBeTruthy();
    expect(screen.getByLabelText('Free Practice Player')).toBeTruthy();
  });

  it('navigates to Chords tab, switches between Learn and Practice, and shares fretboard settings', () => {
    render(<App initialView="chords" />);

    expect(screen.getByRole('tab', { name: 'Chords' }).getAttribute('aria-selected')).toBe('true');
    const learnBoard = screen.getByLabelText('Chord Explorer Fretboard');
    expect(learnBoard).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Show Fret Numbers' }));
    expect(screen.getByText('15')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Open Settings' }));
    const dialog = screen.getByRole('dialog', { name: 'Settings' });
    fireEvent.click(within(dialog).getByRole('button', { name: /Les Paul Custom/ }));
    fireEvent.click(within(dialog).getByRole('button', { name: 'Done' }));

    expect(learnBoard.querySelector('.fretboard-wood')?.getAttribute('data-wood')).toBe('ebony');
    expect(learnBoard.querySelector('.fretboard-wood')?.getAttribute('data-inlay')).toBe(
      'mop-blocks',
    );

    const subModeGroup = screen.getByRole('group', { name: 'Chords Sub-Mode' });
    fireEvent.click(within(subModeGroup).getByRole('button', { name: 'Practice' }));
    expect(screen.getByLabelText('Chord Practice Fretboard')).toBeTruthy();
    expect(screen.getByLabelText('Chord Practice Deck')).toBeTruthy();
  });
});
