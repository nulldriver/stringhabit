import { describe, expect, it } from 'vitest';
import {
  SCALE_TYPES,
  formatScaleFullName,
  getFullNeckScaleNotes,
  getScaleFormula,
  getScaleLearnAccidentalStyle,
  getScalePositions,
  isScaleTypeId,
} from './scales';

describe('scales engine', () => {
  it('defines 8 scale types with valid ids, intervals, degrees, and step patterns', () => {
    expect(SCALE_TYPES).toHaveLength(8);
    expect(isScaleTypeId('minor-pentatonic')).toBe(true);
    expect(isScaleTypeId('blues')).toBe(true);
    expect(isScaleTypeId('harmonic-minor')).toBe(true);
    expect(isScaleTypeId('unknown-scale')).toBe(false);

    for (const meta of SCALE_TYPES) {
      expect(meta.intervals.length).toBe(meta.degreeLabels.length);
      expect(meta.intervals[0]).toBe(0);
      expect(meta.degreeLabels[0]).toBe('R');
      expect(meta.stepPattern.length).toBeGreaterThan(0);
    }
  });

  it('generates valid, strictly ascending 5-position shapes across all 8 scales and 12 roots', () => {
    for (const meta of SCALE_TYPES) {
      const allowedIntervals = new Set(meta.intervals);

      for (let rootPc = 0; rootPc < 12; rootPc++) {
        const positions = getScalePositions(rootPc, meta.id);
        expect(positions).toHaveLength(5);

        for (const pos of positions) {
          expect(pos.notes.length).toBeGreaterThan(0);
          expect(pos.minFret).toBeGreaterThanOrEqual(0);
          expect(pos.maxFret).toBeLessThanOrEqual(17);
          expect(pos.maxFret - pos.minFret).toBeLessThanOrEqual(5);
          expect(pos.baseFret).toBeGreaterThanOrEqual(1);

          for (let i = 0; i < pos.notes.length; i++) {
            const note = pos.notes[i];
            const interval = (note.pc - rootPc + 12) % 12;
            expect(allowedIntervals.has(interval)).toBe(true);
            expect(note.isRoot).toBe(note.pc === rootPc);
            expect(note.interval.length).toBeGreaterThan(0);
            if (note.fret === 0) {
              expect(note.finger).toBeNull();
            } else {
              expect(note.finger).toBeGreaterThanOrEqual(1);
              expect(note.finger).toBeLessThanOrEqual(4);
            }
            if (i > 0) {
              expect(note.midi).toBeGreaterThan(pos.notes[i - 1].midi);
            }
          }
        }
      }
    }
  });

  it('builds formulas and full names with appropriate accidental spelling', () => {
    expect(getScaleLearnAccidentalStyle(5, 'major')).toBe('flat');
    expect(getScaleLearnAccidentalStyle(0, 'mixolydian')).toBe('flat');
    expect(getScaleLearnAccidentalStyle(7, 'dorian')).toBe('flat');
    expect(getScaleLearnAccidentalStyle(9, 'minor-pentatonic')).toBe('sharp');
    expect(getScaleLearnAccidentalStyle(3, 'major', 'flat')).toBe('flat');

    expect(formatScaleFullName(9, 'minor-pentatonic')).toBe('A Minor Pentatonic');
    expect(formatScaleFullName(10, 'major')).toBe('B♭ Major (Ionian)');

    const bluesFormula = getScaleFormula(9, 'blues');
    expect(bluesFormula).toHaveLength(6);
    expect(bluesFormula.map((t) => t.degree)).toEqual(['R', '♭3', '4', '♭5', '5', '♭7']);
    expect(bluesFormula[0].isRoot).toBe(true);
    expect(bluesFormula[3].noteName).toBe('E♭');
    expect(bluesFormula[0].freq).toBeGreaterThan(0);

    // D Harmonic Minor requires both Bb and C# (not Db)
    const dHarmFormula = getScaleFormula(2, 'harmonic-minor');
    expect(dHarmFormula.map((t) => t.noteName)).toEqual(['D', 'E', 'F', 'G', 'A', 'B♭', 'C♯']);

    const dHarmPos1Labels = new Set(
      getScalePositions(2, 'harmonic-minor')[0].notes.map((n) => n.label),
    );
    expect(dHarmPos1Labels.has('B♭')).toBe(true);
    expect(dHarmPos1Labels.has('C♯')).toBe(true);
    expect(dHarmPos1Labels.has('D♭')).toBe(false);

    const dHarmNeckLabels = new Set(
      getFullNeckScaleNotes(2, 'harmonic-minor', 15).map((n) => n.label),
    );
    expect(dHarmNeckLabels.has('B♭')).toBe(true);
    expect(dHarmNeckLabels.has('C♯')).toBe(true);
    expect(dHarmNeckLabels.has('D♭')).toBe(false);

    // Double accidentals preserve the degree letter, matching spellChordTone
    const gSharpHarmFormula = getScaleFormula(8, 'harmonic-minor', 'sharp');
    expect(gSharpHarmFormula[6].noteName).toBe('F♯♯');
    const eFlatBluesFormula = getScaleFormula(3, 'blues', 'flat');
    expect(eFlatBluesFormula[3].noteName).toBe('B♭♭');
  });

  it('assigns strictly increasing finger numbers per string across all wide-span positions', () => {
    for (const meta of SCALE_TYPES) {
      for (let rootPc = 0; rootPc < 12; rootPc++) {
        for (const pos of getScalePositions(rootPc, meta.id)) {
          const byString = new Map<number, number[]>();
          for (const note of pos.notes) {
            if (note.finger === null) continue;
            const list = byString.get(note.stringNumber) ?? [];
            list.push(note.finger);
            byString.set(note.stringNumber, list);
          }
          for (const fingers of byString.values()) {
            for (let i = 1; i < fingers.length; i++) {
              expect(fingers[i]).toBeGreaterThan(fingers[i - 1]);
            }
          }
        }
      }
    }

    // Specific regression check: C Major Pos 2 low-E frets 10-12-13 should not duplicate pinky
    const cMajorPos2 = getScalePositions(0, 'major')[1];
    const lowEFingers = cMajorPos2.notes.filter((n) => n.stringNumber === 6).map((n) => n.finger);
    expect(lowEFingers).toEqual([1, 3, 4]);
  });

  it('returns full-neck scale notes containing only valid intervals', () => {
    const allowed = new Set([0, 3, 5, 7, 10]);
    const notes = getFullNeckScaleNotes(9, 'minor-pentatonic', 15);
    expect(notes.length).toBeGreaterThan(24);
    for (const note of notes) {
      expect(note.fret).toBeGreaterThanOrEqual(0);
      expect(note.fret).toBeLessThanOrEqual(15);
      expect(allowed.has((note.pc - 9 + 12) % 12)).toBe(true);
      expect(note.isRoot).toBe(note.pc === 9);
    }
  });
});
