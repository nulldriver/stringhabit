import { describe, expect, it } from 'vitest';
import {
  CHORD_QUALITIES,
  CHORD_QUALITY_MAP,
  buildProgressionChords,
  formatChordFullName,
  formatChordSymbol,
  getChordFormula,
  getChordVoicings,
} from './chords';

describe('chords theory engine', () => {
  it('returns valid voicings containing only chord tones for all 120 (root, quality) chords', () => {
    for (let rootPc = 0; rootPc < 12; rootPc++) {
      for (const quality of CHORD_QUALITIES) {
        const voicings = getChordVoicings(rootPc, quality.id);
        expect(voicings.length).toBeGreaterThanOrEqual(1);

        const allowedPcs = new Set(quality.intervals.map((semi) => (rootPc + semi) % 12));

        for (const v of voicings) {
          expect(v.frets).toHaveLength(6);
          expect(v.fingers).toHaveLength(6);
          expect(v.notes.length).toBeGreaterThanOrEqual(2);

          for (const note of v.notes) {
            expect(
              allowedPcs.has(note.pc),
              `${formatChordFullName(rootPc, quality.id)} (${v.name}) had invalid note pc=${note.pc} on string ${note.stringNumber} fret ${note.fret}`,
            ).toBe(true);
          }

          if (v.barre) {
            expect(v.barre.fromString).toBeGreaterThanOrEqual(v.barre.toString);
            expect(v.barre.fret).toBeGreaterThanOrEqual(1);
          }
        }
      }
    }
  });

  it('matches canonical Open G Major and Open D Major shapes and fingers', () => {
    const gOpen = getChordVoicings(7, 'major')[0];
    expect(gOpen.isOpen).toBe(true);
    expect(gOpen.frets).toEqual([3, 2, 0, 0, 0, 3]);
    expect(gOpen.fingers).toEqual([2, 1, null, null, null, 3]);

    const dOpen = getChordVoicings(2, 'major')[0];
    expect(dOpen.isOpen).toBe(true);
    expect(dOpen.frets).toEqual([null, null, 0, 2, 3, 2]);
    expect(dOpen.fingers).toEqual([null, null, null, 1, 3, 2]);
  });

  it('formats chord symbols, full names, and formulas accurately', () => {
    expect(formatChordSymbol(7, 'major')).toBe('G');
    expect(formatChordSymbol(4, 'minor')).toBe('Em');
    expect(formatChordSymbol(0, 'maj7')).toBe('Cmaj7');
    expect(formatChordSymbol(10, '7')).toBe('B♭7');
    expect(formatChordSymbol(9, '5')).toBe('A5');
    expect(formatChordFullName(0, 'maj7')).toBe('C Major 7');

    const formula = getChordFormula(0, 'maj7');
    expect(formula.map((t) => `${t.degree}:${t.noteName}`)).toEqual(['R:C', '3:E', '5:G', '7:B']);
    expect(CHORD_QUALITY_MAP.major.intervals).toEqual([0, 4, 7]);
  });

  it('transposes built-in progressions and builds custom progressions', () => {
    const popG = buildProgressionChords('pop-1-5-6-4', 7, 'sharp', []);
    expect(popG.map((c) => c.symbol)).toEqual(['G', 'D', 'Em', 'C']);
    expect(popG.map((c) => c.roman)).toEqual(['I', 'V', 'vi', 'IV']);

    const jazzC = buildProgressionChords('jazz-2-5-1', 0, 'sharp', []);
    expect(jazzC.map((c) => c.symbol)).toEqual(['Dm7', 'G7', 'Cmaj7']);

    const custom = buildProgressionChords('custom', 0, 'sharp', [
      { id: 'c1', rootPc: 9, quality: 'minor', voicingIndex: 0 },
      { id: 'c2', rootPc: 5, quality: 'major', voicingIndex: 0 },
    ]);
    expect(custom.map((c) => c.symbol)).toEqual(['Am', 'F']);
  });
});
