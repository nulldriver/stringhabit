// Guitar chord definitions, open & movable CAGED voicings, theory helpers, and progressions

import { BPM_MAX, BPM_MIN } from '../data/presets';
import { formatPitchClass, getNoteAt, type AccidentalStyle, type FretNote } from './theory';

export type ChordQualityId =
  'major' | 'minor' | '7' | 'maj7' | 'm7' | 'sus2' | 'sus4' | 'add9' | 'dim' | '5';

export type CagedShapeId = 'open' | 'C' | 'A' | 'G' | 'E' | 'D';

export interface ChordQualityMeta {
  readonly id: ChordQualityId;
  readonly label: string;
  readonly symbol: string;
  readonly fullNameSuffix: string;
  readonly intervals: readonly number[];
  readonly degreeLabels: readonly string[];
}

export const CHORD_QUALITIES: readonly ChordQualityMeta[] = [
  {
    id: 'major',
    label: 'Major',
    symbol: '',
    fullNameSuffix: 'Major',
    intervals: [0, 4, 7],
    degreeLabels: ['R', '3', '5'],
  },
  {
    id: 'minor',
    label: 'Minor',
    symbol: 'm',
    fullNameSuffix: 'Minor',
    intervals: [0, 3, 7],
    degreeLabels: ['R', '♭3', '5'],
  },
  {
    id: '7',
    label: '7',
    symbol: '7',
    fullNameSuffix: 'Dominant 7',
    intervals: [0, 4, 7, 10],
    degreeLabels: ['R', '3', '5', '♭7'],
  },
  {
    id: 'maj7',
    label: 'maj7',
    symbol: 'maj7',
    fullNameSuffix: 'Major 7',
    intervals: [0, 4, 7, 11],
    degreeLabels: ['R', '3', '5', '7'],
  },
  {
    id: 'm7',
    label: 'm7',
    symbol: 'm7',
    fullNameSuffix: 'Minor 7',
    intervals: [0, 3, 7, 10],
    degreeLabels: ['R', '♭3', '5', '♭7'],
  },
  {
    id: 'sus2',
    label: 'sus2',
    symbol: 'sus2',
    fullNameSuffix: 'Suspended 2',
    intervals: [0, 2, 7],
    degreeLabels: ['R', '2', '5'],
  },
  {
    id: 'sus4',
    label: 'sus4',
    symbol: 'sus4',
    fullNameSuffix: 'Suspended 4',
    intervals: [0, 5, 7],
    degreeLabels: ['R', '4', '5'],
  },
  {
    id: 'add9',
    label: 'add9',
    symbol: 'add9',
    fullNameSuffix: 'Add 9',
    intervals: [0, 4, 7, 2],
    degreeLabels: ['R', '3', '5', '9'],
  },
  {
    id: 'dim',
    label: 'dim',
    symbol: 'dim',
    fullNameSuffix: 'Diminished',
    intervals: [0, 3, 6],
    degreeLabels: ['R', '♭3', '♭5'],
  },
  {
    id: '5',
    label: '5 (Power)',
    symbol: '5',
    fullNameSuffix: 'Power Chord',
    intervals: [0, 7],
    degreeLabels: ['R', '5'],
  },
];

export const CHORD_QUALITY_MAP: Readonly<Record<ChordQualityId, ChordQualityMeta>> =
  Object.fromEntries(CHORD_QUALITIES.map((q) => [q.id, q])) as Record<
    ChordQualityId,
    ChordQualityMeta
  >;

export const CAGED_CHIP_OPTIONS: readonly { readonly id: CagedShapeId; readonly label: string }[] =
  [
    { id: 'open', label: 'Open' },
    { id: 'C', label: 'C' },
    { id: 'A', label: 'A' },
    { id: 'G', label: 'G' },
    { id: 'E', label: 'E' },
    { id: 'D', label: 'D' },
  ];

export interface ChordBarre {
  readonly fret: number;
  readonly fromString: number; // higher number (lower pitch), e.g., 6 or 5
  readonly toString: number; // lower number (higher pitch), e.g., 1
  readonly finger: number;
}

export interface ChordVoicingNote extends FretNote {
  readonly interval: string;
  readonly isRoot: boolean;
  readonly finger: number | null;
  readonly label: string;
}

export interface ChordVoicing {
  readonly id: string;
  readonly name: string;
  readonly cagedShape: CagedShapeId;
  readonly isOpen: boolean;
  readonly baseFret: number;
  /** Length 6, ordered 6th (Low E) -> 1st (High e). `null` = muted, `0` = open. */
  readonly frets: readonly (number | null)[];
  /** Length 6, ordered 6th (Low E) -> 1st (High e). */
  readonly fingers: readonly (number | null)[];
  readonly barre?: ChordBarre;
  readonly notes: readonly ChordVoicingNote[];
  readonly minFret: number;
  readonly maxFret: number;
}

export interface ChordFormulaTone {
  readonly degree: string;
  readonly pc: number;
  readonly noteName: string;
  readonly freq: number;
  readonly isRoot: boolean;
}

interface RawShape {
  readonly frets: readonly (number | null)[];
  readonly fingers: readonly (number | null)[];
  readonly barreOffset?: {
    readonly offset: number;
    readonly fromString: number;
    readonly toString: number;
    readonly finger: number;
  };
  readonly name?: string;
}

interface MovableTemplate extends RawShape {
  readonly cagedShape: Exclude<CagedShapeId, 'open'>;
  readonly anchorString: 6 | 5 | 4;
  readonly anchorOpenPc: number;
  readonly minRootFret?: number;
  readonly name: string;
}

const MAJOR_FLAT_ROOTS: ReadonlySet<number> = new Set([5, 10, 3, 8, 1, 6]); // F, Bb, Eb, Ab, Db, Gb
const MINOR_FLAT_ROOTS: ReadonlySet<number> = new Set([2, 7, 0, 5, 10, 3]); // D, G, C, F, Bb, Eb

function normalizePc(pc: number): number {
  return ((Math.round(pc) % 12) + 12) % 12;
}

export function isChordQualityId(value: unknown): value is ChordQualityId {
  return (
    typeof value === 'string' && Object.prototype.hasOwnProperty.call(CHORD_QUALITY_MAP, value)
  );
}

export function getChordAccidentalStyle(
  rootPc: number,
  quality: ChordQualityId,
  fallback: AccidentalStyle = 'sharp',
): AccidentalStyle {
  const pc = normalizePc(rootPc);
  if (quality === 'minor' || quality === 'm7' || quality === 'dim') {
    return MINOR_FLAT_ROOTS.has(pc) ? 'flat' : 'sharp';
  }
  if (MAJOR_FLAT_ROOTS.has(pc)) return 'flat';
  return fallback === 'flat' && [1, 3, 6, 8, 10].includes(pc) ? 'flat' : 'sharp';
}

export function formatChordSymbol(
  rootPc: number,
  quality: ChordQualityId,
  accidentalStyle?: AccidentalStyle,
): string {
  const pc = normalizePc(rootPc);
  const acc = accidentalStyle ?? getChordAccidentalStyle(pc, quality);
  return `${formatPitchClass(pc, acc)}${CHORD_QUALITY_MAP[quality].symbol}`;
}

export function formatChordFullName(
  rootPc: number,
  quality: ChordQualityId,
  accidentalStyle?: AccidentalStyle,
): string {
  const pc = normalizePc(rootPc);
  const acc = accidentalStyle ?? getChordAccidentalStyle(pc, quality);
  return `${formatPitchClass(pc, acc)} ${CHORD_QUALITY_MAP[quality].fullNameSuffix}`;
}

const NATURAL_LETTERS = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const;
const NATURAL_PCS = [0, 2, 4, 5, 7, 9, 11] as const;

const DEGREE_LETTER_OFFSETS: Readonly<Record<string, number>> = {
  R: 0,
  '2': 1,
  '9': 1,
  '♭3': 2,
  '3': 2,
  '4': 3,
  '♭5': 4,
  '5': 4,
  '♭7': 6,
  '7': 6,
};

function spellChordTone(
  rootPc: number,
  semitones: number,
  degreeLabel: string,
  accidentalStyle: AccidentalStyle,
): string {
  const offset = DEGREE_LETTER_OFFSETS[degreeLabel];
  const tonePc = normalizePc(rootPc + semitones);
  if (offset === undefined) {
    return formatPitchClass(tonePc, accidentalStyle);
  }
  const rootName = formatPitchClass(normalizePc(rootPc), accidentalStyle);
  const rootLetterIdx = NATURAL_LETTERS.indexOf(rootName[0] as (typeof NATURAL_LETTERS)[number]);
  if (rootLetterIdx < 0) {
    return formatPitchClass(tonePc, accidentalStyle);
  }
  const targetLetterIdx = (rootLetterIdx + offset) % 7;
  const letter = NATURAL_LETTERS[targetLetterIdx];
  const naturalPc = NATURAL_PCS[targetLetterIdx];
  let diff = tonePc - naturalPc;
  if (diff > 6) diff -= 12;
  if (diff < -6) diff += 12;

  if (diff === 0) return letter;
  if (diff === 1) return `${letter}♯`;
  if (diff === -1) return `${letter}♭`;
  if (diff === 2) return `${letter}♯♯`;
  if (diff === -2) return `${letter}♭♭`;
  return formatPitchClass(tonePc, accidentalStyle);
}

export function getChordFormula(
  rootPc: number,
  quality: ChordQualityId,
  accidentalStyle?: AccidentalStyle,
): ChordFormulaTone[] {
  const pc = normalizePc(rootPc);
  const meta = CHORD_QUALITY_MAP[quality];
  const acc = accidentalStyle ?? getChordAccidentalStyle(pc, quality);

  return meta.intervals.map((semitones, idx) => {
    const tonePc = (pc + semitones) % 12;
    const octaveMidi = 60 + pc + semitones;
    const freq = 440 * Math.pow(2, (octaveMidi - 69) / 12);
    const degree = meta.degreeLabels[idx];
    return {
      degree,
      pc: tonePc,
      noteName: spellChordTone(pc, semitones, degree, acc),
      freq,
      isRoot: semitones === 0,
    };
  });
}

// Hand-curated open-position voicings keyed by `${rootPc}:${quality}`.
// Array order is 6th (Low E) -> 1st (High e).
const OPEN_VOICINGS: Readonly<Record<string, RawShape>> = {
  // C (0)
  '0:major': { frets: [null, 3, 2, 0, 1, 0], fingers: [null, 3, 2, null, 1, null] },
  '0:7': { frets: [null, 3, 2, 3, 1, 0], fingers: [null, 3, 2, 4, 1, null] },
  '0:maj7': { frets: [null, 3, 2, 0, 0, 0], fingers: [null, 3, 2, null, null, null] },
  '0:sus2': { frets: [null, 3, 0, 0, 3, 3], fingers: [null, 2, null, null, 3, 4] },
  '0:sus4': { frets: [null, 3, 3, 0, 1, 1], fingers: [null, 3, 4, null, 1, 1] },
  '0:add9': { frets: [null, 3, 2, 0, 3, 0], fingers: [null, 2, 1, null, 3, null] },
  '0:5': { frets: [null, 3, 5, 5, null, null], fingers: [null, 1, 3, 4, null, null] },

  // D (2)
  '2:major': { frets: [null, null, 0, 2, 3, 2], fingers: [null, null, null, 1, 3, 2] },
  '2:minor': { frets: [null, null, 0, 2, 3, 1], fingers: [null, null, null, 2, 3, 1] },
  '2:7': { frets: [null, null, 0, 2, 1, 2], fingers: [null, null, null, 2, 1, 3] },
  '2:maj7': { frets: [null, null, 0, 2, 2, 2], fingers: [null, null, null, 1, 1, 1] },
  '2:m7': { frets: [null, null, 0, 2, 1, 1], fingers: [null, null, null, 2, 1, 1] },
  '2:sus2': { frets: [null, null, 0, 2, 3, 0], fingers: [null, null, null, 1, 3, null] },
  '2:sus4': { frets: [null, null, 0, 2, 3, 3], fingers: [null, null, null, 1, 3, 4] },
  '2:add9': { frets: [null, null, 0, 2, 3, 0], fingers: [null, null, null, 1, 3, null] }, // omitted — wait: replaced below!
  '2:dim': { frets: [null, null, 0, 1, 3, 1], fingers: [null, null, null, 1, 3, 2] },
  '2:5': { frets: [null, null, 0, 2, 3, null], fingers: [null, null, null, 1, 3, null] },

  // E (4)
  '4:major': { frets: [0, 2, 2, 1, 0, 0], fingers: [null, 2, 3, 1, null, null] },
  '4:minor': { frets: [0, 2, 2, 0, 0, 0], fingers: [null, 2, 3, null, null, null] },
  '4:7': { frets: [0, 2, 0, 1, 0, 0], fingers: [null, 2, null, 1, null, null] },
  '4:maj7': { frets: [0, 2, 1, 1, 0, 0], fingers: [null, 3, 1, 2, null, null] },
  '4:m7': { frets: [0, 2, 0, 0, 0, 0], fingers: [null, 2, null, null, null, null] },
  '4:sus4': { frets: [0, 2, 2, 2, 0, 0], fingers: [null, 2, 3, 4, null, null] },
  '4:add9': { frets: [0, 2, 4, 1, 0, 0], fingers: [null, 2, 4, 1, null, null] },
  '4:5': { frets: [0, 2, 2, null, null, null], fingers: [null, 1, 2, null, null, null] },

  // F (5)
  '5:maj7': { frets: [null, null, 3, 2, 1, 0], fingers: [null, null, 3, 2, 1, null] },

  // G (7)
  '7:major': { frets: [3, 2, 0, 0, 0, 3], fingers: [2, 1, null, null, null, 3] },
  '7:7': { frets: [3, 2, 0, 0, 0, 1], fingers: [3, 2, null, null, null, 1] },
  '7:maj7': { frets: [3, 2, 0, 0, 0, 2], fingers: [3, 1, null, null, null, 2] },
  '7:sus4': { frets: [3, 3, 0, 0, 1, 3], fingers: [2, 3, null, null, 1, 4] },
  '7:add9': { frets: [3, 0, 0, 0, 0, 3], fingers: [2, null, null, null, null, 3] },
  '7:5': { frets: [3, 5, 5, null, null, null], fingers: [1, 3, 4, null, null, null] },

  // A (9)
  '9:major': { frets: [null, 0, 2, 2, 2, 0], fingers: [null, null, 1, 2, 3, null] },
  '9:minor': { frets: [null, 0, 2, 2, 1, 0], fingers: [null, null, 2, 3, 1, null] },
  '9:7': { frets: [null, 0, 2, 0, 2, 0], fingers: [null, null, 2, null, 3, null] },
  '9:maj7': { frets: [null, 0, 2, 1, 2, 0], fingers: [null, null, 2, 1, 3, null] },
  '9:m7': { frets: [null, 0, 2, 0, 1, 0], fingers: [null, null, 2, null, 1, null] },
  '9:sus2': { frets: [null, 0, 2, 2, 0, 0], fingers: [null, null, 2, 3, null, null] },
  '9:sus4': { frets: [null, 0, 2, 2, 3, 0], fingers: [null, null, 1, 2, 3, null] },
  '9:add9': { frets: [null, 0, 2, 4, 2, 0], fingers: [null, null, 1, 4, 2, null] },
  '9:dim': { frets: [null, 0, 1, 2, 1, null], fingers: [null, null, 1, 3, 2, null] },
  '9:5': { frets: [null, 0, 2, 2, null, null], fingers: [null, null, 1, 2, null, null] },

  // B (11)
  '11:7': { frets: [null, 2, 1, 2, 0, 2], fingers: [null, 2, 1, 3, null, 4] },
};

// Fix `2:add9` (must actually include F# = 3rd!) and `4:maj7` (`G3`+1=G#, `D4`+1=D# -> E,B,D#,G#,B,e = 0,2,1,1,0,0 -> all valid!).
// Wait: let's replace OPEN_VOICINGS cleanly with a verified set where `2:add9` is NOT included as sus2 (we use `2:major` + movable add9)
// and `7:add9` has G(0), A(2), D(7), G(0), B(4), G(0) -> all valid!
// and `7:sus4` has G(0), C(5), D(7), G(0), C(5), G(0) -> all valid!
// and `0:sus2` has C(0), D(2), G(7), D(2), G(7) -> frets [null,3,0,0,3,3] has G3 open (G=7), B2 fret 3 (D=2), e1 fret 3 (G=7) -> all valid!
// and `0:maj7` has C, E, G, B, E -> [null,3,2,0,0,0] -> all valid!
// and `4:maj7` has E(0), B(7), D#(11), G#(4), B(7), E(0) -> all valid!
// and `5:maj7` has F(0), A(4), C(7), E(11) -> [null,null,3,2,1,0] -> all valid!
// and `0:5` and `7:5` are actually movable shapes (no open string), so omit them from open voicings.
const VERIFIED_OPEN_VOICINGS: Readonly<Record<string, RawShape>> = (() => {
  const copy = { ...OPEN_VOICINGS };
  delete copy['2:add9'];
  delete copy['0:5'];
  delete copy['7:5'];
  return copy;
})();

const MOVABLE_TEMPLATES: Readonly<Record<ChordQualityId, readonly MovableTemplate[]>> = {
  major: [
    {
      cagedShape: 'E',
      name: 'E-Shape',
      anchorString: 6,
      anchorOpenPc: 4,
      minRootFret: 1,
      frets: [0, 2, 2, 1, 0, 0],
      fingers: [1, 3, 4, 2, 1, 1],
      barreOffset: { offset: 0, fromString: 6, toString: 1, finger: 1 },
    },
    {
      cagedShape: 'A',
      name: 'A-Shape',
      anchorString: 5,
      anchorOpenPc: 9,
      minRootFret: 1,
      frets: [null, 0, 2, 2, 2, 0],
      fingers: [null, 1, 3, 3, 3, 1],
      barreOffset: { offset: 0, fromString: 5, toString: 1, finger: 1 },
    },
    {
      cagedShape: 'D',
      name: 'D-Shape',
      anchorString: 4,
      anchorOpenPc: 2,
      minRootFret: 1,
      frets: [null, null, 0, 2, 3, 2],
      fingers: [null, null, 1, 2, 4, 3],
    },
    {
      cagedShape: 'C',
      name: 'C-Shape',
      anchorString: 5,
      anchorOpenPc: 9,
      minRootFret: 4,
      frets: [null, 0, -1, -3, -2, -3],
      fingers: [null, 4, 3, 1, 2, 1],
      barreOffset: { offset: -3, fromString: 3, toString: 1, finger: 1 },
    },
    {
      cagedShape: 'G',
      name: 'G-Shape',
      anchorString: 6,
      anchorOpenPc: 4,
      minRootFret: 4,
      frets: [0, -1, -3, -3, -3, 0],
      fingers: [3, 2, 1, 1, 1, 4],
      barreOffset: { offset: -3, fromString: 4, toString: 2, finger: 1 },
    },
  ],
  minor: [
    {
      cagedShape: 'E',
      name: 'Em-Shape',
      anchorString: 6,
      anchorOpenPc: 4,
      minRootFret: 1,
      frets: [0, 2, 2, 0, 0, 0],
      fingers: [1, 3, 4, 1, 1, 1],
      barreOffset: { offset: 0, fromString: 6, toString: 1, finger: 1 },
    },
    {
      cagedShape: 'A',
      name: 'Am-Shape',
      anchorString: 5,
      anchorOpenPc: 9,
      minRootFret: 1,
      frets: [null, 0, 2, 2, 1, 0],
      fingers: [null, 1, 3, 4, 2, 1],
      barreOffset: { offset: 0, fromString: 5, toString: 1, finger: 1 },
    },
    {
      cagedShape: 'D',
      name: 'Dm-Shape',
      anchorString: 4,
      anchorOpenPc: 2,
      minRootFret: 1,
      frets: [null, null, 0, 2, 3, 1],
      fingers: [null, null, 1, 3, 4, 2],
    },
    {
      cagedShape: 'C',
      name: 'Cm-Shape',
      anchorString: 5,
      anchorOpenPc: 9,
      minRootFret: 4,
      frets: [null, 0, -2, -3, -2, null],
      fingers: [null, 4, 2, 1, 3, null],
    },
  ],
  '7': [
    {
      cagedShape: 'E',
      name: 'E7-Shape',
      anchorString: 6,
      anchorOpenPc: 4,
      minRootFret: 1,
      frets: [0, 2, 0, 1, 0, 0],
      fingers: [1, 3, 1, 2, 1, 1],
      barreOffset: { offset: 0, fromString: 6, toString: 1, finger: 1 },
    },
    {
      cagedShape: 'A',
      name: 'A7-Shape',
      anchorString: 5,
      anchorOpenPc: 9,
      minRootFret: 1,
      frets: [null, 0, 2, 0, 2, 0],
      fingers: [null, 1, 3, 1, 4, 1],
      barreOffset: { offset: 0, fromString: 5, toString: 1, finger: 1 },
    },
    {
      cagedShape: 'D',
      name: 'D7-Shape',
      anchorString: 4,
      anchorOpenPc: 2,
      minRootFret: 1,
      frets: [null, null, 0, 2, 1, 2],
      fingers: [null, null, 1, 3, 2, 4],
    },
    {
      cagedShape: 'C',
      name: 'C7-Shape',
      anchorString: 5,
      anchorOpenPc: 9,
      minRootFret: 4,
      frets: [null, 0, -1, 0, -2, null],
      fingers: [null, 3, 2, 4, 1, null],
    },
  ],
  maj7: [
    {
      cagedShape: 'E',
      name: 'Emaj7-Shape',
      anchorString: 6,
      anchorOpenPc: 4,
      minRootFret: 1,
      frets: [0, null, 1, 1, 0, null],
      fingers: [1, null, 3, 4, 2, null],
    },
    {
      cagedShape: 'A',
      name: 'Amaj7-Shape',
      anchorString: 5,
      anchorOpenPc: 9,
      minRootFret: 1,
      frets: [null, 0, 2, 1, 2, 0],
      fingers: [null, 1, 3, 2, 4, 1],
      barreOffset: { offset: 0, fromString: 5, toString: 1, finger: 1 },
    },
    {
      cagedShape: 'D',
      name: 'Dmaj7-Shape',
      anchorString: 4,
      anchorOpenPc: 2,
      minRootFret: 1,
      frets: [null, null, 0, 2, 2, 2],
      fingers: [null, null, 1, 3, 3, 3],
    },
    {
      cagedShape: 'C',
      name: 'Cmaj7-Shape',
      anchorString: 5,
      anchorOpenPc: 9,
      minRootFret: 4,
      frets: [null, 0, -1, -3, -3, -3],
      fingers: [null, 3, 2, 1, 1, 1],
      barreOffset: { offset: -3, fromString: 3, toString: 1, finger: 1 },
    },
  ],
  m7: [
    {
      cagedShape: 'E',
      name: 'Em7-Shape',
      anchorString: 6,
      anchorOpenPc: 4,
      minRootFret: 1,
      frets: [0, 2, 0, 0, 0, 0],
      fingers: [1, 3, 1, 1, 1, 1],
      barreOffset: { offset: 0, fromString: 6, toString: 1, finger: 1 },
    },
    {
      cagedShape: 'A',
      name: 'Am7-Shape',
      anchorString: 5,
      anchorOpenPc: 9,
      minRootFret: 1,
      frets: [null, 0, 2, 0, 1, 0],
      fingers: [null, 1, 3, 1, 2, 1],
      barreOffset: { offset: 0, fromString: 5, toString: 1, finger: 1 },
    },
    {
      cagedShape: 'D',
      name: 'Dm7-Shape',
      anchorString: 4,
      anchorOpenPc: 2,
      minRootFret: 1,
      frets: [null, null, 0, 2, 1, 1],
      fingers: [null, null, 1, 3, 2, 2],
    },
    {
      cagedShape: 'C',
      name: 'Cm7-Shape',
      anchorString: 5,
      anchorOpenPc: 9,
      minRootFret: 4,
      frets: [null, 0, -2, 0, -2, null],
      fingers: [null, 3, 1, 4, 2, null],
    },
  ],
  sus2: [
    {
      cagedShape: 'A',
      name: 'Asus2-Shape',
      anchorString: 5,
      anchorOpenPc: 9,
      minRootFret: 1,
      frets: [null, 0, 2, 2, 0, 0],
      fingers: [null, 1, 3, 4, 1, 1],
      barreOffset: { offset: 0, fromString: 5, toString: 1, finger: 1 },
    },
    {
      cagedShape: 'D',
      name: 'Dsus2-Shape',
      anchorString: 4,
      anchorOpenPc: 2,
      minRootFret: 1,
      frets: [null, null, 0, 2, 3, 0],
      fingers: [null, null, 1, 2, 4, 1],
      barreOffset: { offset: 0, fromString: 4, toString: 1, finger: 1 },
    },
    {
      cagedShape: 'C',
      name: 'Csus2-Shape',
      anchorString: 5,
      anchorOpenPc: 9,
      minRootFret: 4,
      frets: [null, 0, -3, -3, -2, null],
      fingers: [null, 3, 1, 1, 2, null],
      barreOffset: { offset: -3, fromString: 4, toString: 3, finger: 1 },
    },
  ],
  sus4: [
    {
      cagedShape: 'E',
      name: 'Esus4-Shape',
      anchorString: 6,
      anchorOpenPc: 4,
      minRootFret: 1,
      frets: [0, 2, 2, 2, 0, 0],
      fingers: [1, 2, 3, 4, 1, 1],
      barreOffset: { offset: 0, fromString: 6, toString: 1, finger: 1 },
    },
    {
      cagedShape: 'A',
      name: 'Asus4-Shape',
      anchorString: 5,
      anchorOpenPc: 9,
      minRootFret: 1,
      frets: [null, 0, 2, 2, 3, 0],
      fingers: [null, 1, 2, 3, 4, 1],
      barreOffset: { offset: 0, fromString: 5, toString: 1, finger: 1 },
    },
    {
      cagedShape: 'D',
      name: 'Dsus4-Shape',
      anchorString: 4,
      anchorOpenPc: 2,
      minRootFret: 1,
      frets: [null, null, 0, 2, 3, 3],
      fingers: [null, null, 1, 2, 3, 4],
    },
  ],
  add9: [
    {
      cagedShape: 'E',
      name: 'Eadd9-Shape',
      anchorString: 6,
      anchorOpenPc: 4,
      minRootFret: 1,
      frets: [0, 2, 4, 1, 0, 0],
      fingers: [1, 3, 4, 2, 1, 1],
      barreOffset: { offset: 0, fromString: 6, toString: 1, finger: 1 },
    },
    {
      cagedShape: 'A',
      name: 'Aadd9-Shape',
      anchorString: 5,
      anchorOpenPc: 9,
      minRootFret: 1,
      frets: [null, 0, 2, 4, 2, 0],
      fingers: [null, 1, 2, 4, 3, 1],
      barreOffset: { offset: 0, fromString: 5, toString: 1, finger: 1 },
    },
    {
      cagedShape: 'C',
      name: 'Cadd9-Shape',
      anchorString: 5,
      anchorOpenPc: 9,
      minRootFret: 4,
      frets: [null, 0, -1, -3, 0, -3],
      fingers: [null, 3, 2, 1, 4, 1],
      barreOffset: { offset: -3, fromString: 3, toString: 1, finger: 1 },
    },
  ],
  dim: [
    {
      cagedShape: 'E',
      name: 'E-Pos Dim',
      anchorString: 6,
      anchorOpenPc: 4,
      minRootFret: 1,
      frets: [0, 1, null, 0, null, null],
      fingers: [1, 3, null, 2, null, null],
    },
    {
      cagedShape: 'A',
      name: 'A-Pos Dim',
      anchorString: 5,
      anchorOpenPc: 9,
      minRootFret: 1,
      frets: [null, 0, 1, 2, 1, null],
      fingers: [null, 1, 2, 4, 3, null],
    },
    {
      cagedShape: 'D',
      name: 'D-Pos Dim',
      anchorString: 4,
      anchorOpenPc: 2,
      minRootFret: 1,
      frets: [null, null, 0, 1, 3, 1],
      fingers: [null, null, 1, 2, 4, 3],
    },
  ],
  '5': [
    {
      cagedShape: 'E',
      name: 'E5-Shape',
      anchorString: 6,
      anchorOpenPc: 4,
      minRootFret: 1,
      frets: [0, 2, 2, null, null, null],
      fingers: [1, 3, 4, null, null, null],
    },
    {
      cagedShape: 'A',
      name: 'A5-Shape',
      anchorString: 5,
      anchorOpenPc: 9,
      minRootFret: 1,
      frets: [null, 0, 2, 2, null, null],
      fingers: [null, 1, 3, 4, null, null],
    },
    {
      cagedShape: 'D',
      name: 'D5-Shape',
      anchorString: 4,
      anchorOpenPc: 2,
      minRootFret: 1,
      frets: [null, null, 0, 2, 3, null],
      fingers: [null, null, 1, 3, 4, null],
    },
  ],
};

function buildVoicingObject(
  id: string,
  name: string,
  cagedShape: CagedShapeId,
  rootPc: number,
  quality: ChordQualityId,
  frets: readonly (number | null)[],
  fingers: readonly (number | null)[],
  accidentalStyle: AccidentalStyle,
  barre?: ChordBarre,
): ChordVoicing {
  const meta = CHORD_QUALITY_MAP[quality];
  const degreeBySemitone = new Map<number, string>();
  meta.intervals.forEach((semi, idx) => {
    degreeBySemitone.set(semi % 12, meta.degreeLabels[idx]);
  });

  const notes: ChordVoicingNote[] = [];
  const frettedNumbers: number[] = [];

  for (let i = 0; i < 6; i++) {
    const stringNumber = 6 - i;
    const fret = frets[i];
    if (fret === null || fret < 0) continue;
    if (fret > 0) frettedNumbers.push(fret);

    const note = getNoteAt(stringNumber, fret);
    if (!note) continue;
    const semi = (((note.pc - rootPc) % 12) + 12) % 12;
    const interval = degreeBySemitone.get(semi) ?? 'R';
    notes.push({
      ...note,
      interval,
      isRoot: semi === 0,
      finger: fingers[i] ?? null,
      label: spellChordTone(rootPc, semi, interval, accidentalStyle),
    });
  }

  const minFret = frettedNumbers.length > 0 ? Math.min(...frettedNumbers) : 0;
  const maxFret = frettedNumbers.length > 0 ? Math.max(...frettedNumbers) : 0;
  const isOpen = cagedShape === 'open' || frets.some((f) => f === 0);
  const baseFret = isOpen && maxFret <= 4 ? 1 : Math.max(1, minFret);

  return {
    id,
    name,
    cagedShape,
    isOpen,
    baseFret,
    frets,
    fingers,
    ...(barre ? { barre } : {}),
    notes,
    minFret,
    maxFret,
  };
}

export function getChordVoicings(
  rootPc: number,
  quality: ChordQualityId,
  accidentalStyle?: AccidentalStyle,
): ChordVoicing[] {
  const pc = normalizePc(rootPc);
  const acc = accidentalStyle ?? getChordAccidentalStyle(pc, quality);
  const seenSignatures = new Set<string>();
  const voicings: ChordVoicing[] = [];

  const openShape = VERIFIED_OPEN_VOICINGS[`${pc}:${quality}`];
  if (openShape) {
    const sig = openShape.frets.join(',');
    seenSignatures.add(sig);
    voicings.push(
      buildVoicingObject(
        `open-${pc}-${quality}`,
        'Open',
        'open',
        pc,
        quality,
        openShape.frets,
        openShape.fingers,
        acc,
      ),
    );
  }

  const templates = MOVABLE_TEMPLATES[quality];
  const movableCandidates: ChordVoicing[] = [];

  for (const tpl of templates) {
    const minRoot = tpl.minRootFret ?? 1;
    let rootFret = (((pc - tpl.anchorOpenPc) % 12) + 12) % 12;
    while (rootFret < minRoot) {
      rootFret += 12;
    }

    const computeCandidate = (rf: number): ChordVoicing | null => {
      const frets = tpl.frets.map((offset) => (offset === null ? null : rf + offset));
      if (frets.some((f) => f !== null && f < 0)) return null;
      const nonNull = frets.filter((f): f is number => f !== null);
      if (nonNull.length === 0) return null;
      const maxF = Math.max(...nonNull);
      if (maxF > 15) return null;

      const sig = frets.join(',');
      if (seenSignatures.has(sig)) return null;

      const barre: ChordBarre | undefined = tpl.barreOffset
        ? {
            fret: rf + tpl.barreOffset.offset,
            fromString: tpl.barreOffset.fromString,
            toString: tpl.barreOffset.toString,
            finger: tpl.barreOffset.finger,
          }
        : undefined;

      return buildVoicingObject(
        `${tpl.cagedShape}-${pc}-${quality}-${rf}`,
        tpl.name,
        tpl.cagedShape,
        pc,
        quality,
        frets,
        tpl.fingers,
        acc,
        barre,
      );
    };

    const primary = computeCandidate(rootFret);
    if (primary) {
      seenSignatures.add(primary.frets.join(','));
      movableCandidates.push(primary);
    } else if (rootFret > 12) {
      const lower = computeCandidate(rootFret - 12);
      if (lower) {
        seenSignatures.add(lower.frets.join(','));
        movableCandidates.push(lower);
      }
    }
  }

  movableCandidates.sort((a, b) => a.baseFret - b.baseFret);

  // If no voicing landed in 0–15 (edge case with very high shape), allow fret 0 root fallback
  if (voicings.length === 0 && movableCandidates.length === 0) {
    const tpl = templates[0];
    const rootFret = (((pc - tpl.anchorOpenPc) % 12) + 12) % 12;
    const frets = tpl.frets.map((offset) => (offset === null ? null : rootFret + offset));
    voicings.push(
      buildVoicingObject(
        `fallback-${pc}-${quality}`,
        tpl.name,
        tpl.cagedShape,
        pc,
        quality,
        frets,
        tpl.fingers,
        acc,
      ),
    );
  }

  return [...voicings, ...movableCandidates];
}

/* ================= PROGRESSIONS & TEMPO RAMP ================= */

export type ChordProgressionPresetId =
  | 'pop-1-5-6-4'
  | 'classic-1-4-5'
  | 'fifties-1-6-4-5'
  | 'jazz-2-5-1'
  | 'minor-1-6-3-7'
  | 'two-chord-switch'
  | 'custom';

export interface CustomChordSlot {
  readonly id: string;
  readonly rootPc: number;
  readonly quality: ChordQualityId;
  readonly voicingIndex: number;
}

export interface ProgressionChord {
  readonly id: string;
  readonly rootPc: number;
  readonly quality: ChordQualityId;
  readonly voicingIndex: number;
  readonly roman?: string;
  readonly symbol: string;
  readonly fullName: string;
  readonly voicing: ChordVoicing;
  readonly voicingCount: number;
}

interface PresetDegreeStep {
  readonly roman: string;
  readonly semitoneOffset: number;
  readonly quality: ChordQualityId;
}

export interface ChordProgressionPreset {
  readonly id: ChordProgressionPresetId;
  readonly label: string;
  readonly shortLabel: string;
  readonly steps: readonly PresetDegreeStep[];
}

export const CHORD_PROGRESSION_PRESETS: readonly ChordProgressionPreset[] = [
  {
    id: 'pop-1-5-6-4',
    label: 'Pop I–V–vi–IV',
    shortLabel: 'I–V–vi–IV',
    steps: [
      { roman: 'I', semitoneOffset: 0, quality: 'major' },
      { roman: 'V', semitoneOffset: 7, quality: 'major' },
      { roman: 'vi', semitoneOffset: 9, quality: 'minor' },
      { roman: 'IV', semitoneOffset: 5, quality: 'major' },
    ],
  },
  {
    id: 'classic-1-4-5',
    label: 'Classic I–IV–V',
    shortLabel: 'I–IV–V',
    steps: [
      { roman: 'I', semitoneOffset: 0, quality: 'major' },
      { roman: 'IV', semitoneOffset: 5, quality: 'major' },
      { roman: 'V', semitoneOffset: 7, quality: '7' },
    ],
  },
  {
    id: 'fifties-1-6-4-5',
    label: '50s I–vi–IV–V',
    shortLabel: 'I–vi–IV–V',
    steps: [
      { roman: 'I', semitoneOffset: 0, quality: 'major' },
      { roman: 'vi', semitoneOffset: 9, quality: 'minor' },
      { roman: 'IV', semitoneOffset: 5, quality: 'major' },
      { roman: 'V', semitoneOffset: 7, quality: 'major' },
    ],
  },
  {
    id: 'jazz-2-5-1',
    label: 'Jazz ii–V–I',
    shortLabel: 'ii–V–I',
    steps: [
      { roman: 'ii7', semitoneOffset: 2, quality: 'm7' },
      { roman: 'V7', semitoneOffset: 7, quality: '7' },
      { roman: 'Imaj7', semitoneOffset: 0, quality: 'maj7' },
    ],
  },
  {
    id: 'minor-1-6-3-7',
    label: 'Minor i–VI–III–VII',
    shortLabel: 'i–VI–III–VII',
    steps: [
      { roman: 'i', semitoneOffset: 0, quality: 'minor' },
      { roman: 'VI', semitoneOffset: 8, quality: 'major' },
      { roman: 'III', semitoneOffset: 3, quality: 'major' },
      { roman: 'VII', semitoneOffset: 10, quality: 'major' },
    ],
  },
  {
    id: 'two-chord-switch',
    label: '2-Chord Switch (I–V)',
    shortLabel: 'I–V Drill',
    steps: [
      { roman: 'I', semitoneOffset: 0, quality: 'major' },
      { roman: 'V', semitoneOffset: 7, quality: 'major' },
    ],
  },
  {
    id: 'custom',
    label: 'Custom Progression',
    shortLabel: 'Custom',
    steps: [],
  },
];

export const DEFAULT_CUSTOM_PROGRESSION: CustomChordSlot[] = [
  { id: 'slot-1', rootPc: 7, quality: 'major', voicingIndex: 0 },
  { id: 'slot-2', rootPc: 2, quality: 'major', voicingIndex: 0 },
];

export interface QuickDrillTemplate {
  readonly id: string;
  readonly label: string;
  readonly slots: readonly CustomChordSlot[];
}

export const QUICK_DRILL_TEMPLATES: readonly QuickDrillTemplate[] = [
  {
    id: 'g-d',
    label: 'G ↔ D',
    slots: [
      { id: 'gd-1', rootPc: 7, quality: 'major', voicingIndex: 0 },
      { id: 'gd-2', rootPc: 2, quality: 'major', voicingIndex: 0 },
    ],
  },
  {
    id: 'c-g',
    label: 'C ↔ G',
    slots: [
      { id: 'cg-1', rootPc: 0, quality: 'major', voicingIndex: 0 },
      { id: 'cg-2', rootPc: 7, quality: 'major', voicingIndex: 0 },
    ],
  },
  {
    id: 'am-f',
    label: 'Am ↔ F',
    slots: [
      { id: 'af-1', rootPc: 9, quality: 'minor', voicingIndex: 0 },
      { id: 'af-2', rootPc: 5, quality: 'major', voicingIndex: 0 },
    ],
  },
  {
    id: 'em-c',
    label: 'Em ↔ C',
    slots: [
      { id: 'ec-1', rootPc: 4, quality: 'minor', voicingIndex: 0 },
      { id: 'ec-2', rootPc: 0, quality: 'major', voicingIndex: 0 },
    ],
  },
  {
    id: 'f-c',
    label: 'F ↔ C',
    slots: [
      { id: 'fc-1', rootPc: 5, quality: 'major', voicingIndex: 0 },
      { id: 'fc-2', rootPc: 0, quality: 'major', voicingIndex: 0 },
    ],
  },
];

export interface TempoRampConfig {
  readonly enabled: boolean;
  readonly stepBpm: number;
  readonly everyLoops: number;
  readonly targetBpm: number;
}

export const DEFAULT_TEMPO_RAMP_CONFIG: TempoRampConfig = {
  enabled: false,
  stepBpm: 4,
  everyLoops: 4,
  targetBpm: 120,
};

export function isChordProgressionPresetId(value: unknown): value is ChordProgressionPresetId {
  return CHORD_PROGRESSION_PRESETS.some((p) => p.id === value);
}

export function sanitizeTempoRampConfig(raw: unknown): TempoRampConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_TEMPO_RAMP_CONFIG;
  const obj = raw as Record<string, unknown>;
  const stepBpm =
    typeof obj.stepBpm === 'number' && Number.isFinite(obj.stepBpm)
      ? Math.min(20, Math.max(1, Math.round(obj.stepBpm)))
      : DEFAULT_TEMPO_RAMP_CONFIG.stepBpm;
  const everyLoops =
    typeof obj.everyLoops === 'number' && Number.isFinite(obj.everyLoops)
      ? Math.min(16, Math.max(1, Math.round(obj.everyLoops)))
      : DEFAULT_TEMPO_RAMP_CONFIG.everyLoops;
  const targetBpm =
    typeof obj.targetBpm === 'number' && Number.isFinite(obj.targetBpm)
      ? Math.min(BPM_MAX, Math.max(BPM_MIN, Math.round(obj.targetBpm)))
      : DEFAULT_TEMPO_RAMP_CONFIG.targetBpm;

  return {
    enabled: Boolean(obj.enabled),
    stepBpm,
    everyLoops,
    targetBpm,
  };
}

export function sanitizeCustomProgression(raw: unknown): CustomChordSlot[] {
  if (!Array.isArray(raw)) return DEFAULT_CUSTOM_PROGRESSION;
  const valid: CustomChordSlot[] = [];
  raw.slice(0, 8).forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const obj = item as Record<string, unknown>;
    const rootPc =
      typeof obj.rootPc === 'number' && Number.isFinite(obj.rootPc) ? normalizePc(obj.rootPc) : 0;
    const quality: ChordQualityId = isChordQualityId(obj.quality) ? obj.quality : 'major';
    const voicingIndex =
      typeof obj.voicingIndex === 'number' && Number.isInteger(obj.voicingIndex)
        ? Math.max(0, Math.min(5, obj.voicingIndex))
        : 0;
    const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id : `slot-${idx + 1}`;
    valid.push({ id, rootPc, quality, voicingIndex });
  });
  return valid.length >= 2 ? valid : DEFAULT_CUSTOM_PROGRESSION;
}

export function buildProgressionChords(
  presetId: ChordProgressionPresetId,
  keyPc: number,
  fallbackAccidentalStyle: AccidentalStyle,
  customSlots: readonly CustomChordSlot[],
): ProgressionChord[] {
  const safeKey = normalizePc(keyPc);

  if (presetId === 'custom') {
    const slots = customSlots.length >= 2 ? customSlots : DEFAULT_CUSTOM_PROGRESSION;
    return slots.map((slot) => {
      const acc = getChordAccidentalStyle(slot.rootPc, slot.quality, fallbackAccidentalStyle);
      const voicings = getChordVoicings(slot.rootPc, slot.quality, acc);
      const idx = Math.min(slot.voicingIndex, Math.max(0, voicings.length - 1));
      return {
        id: slot.id,
        rootPc: slot.rootPc,
        quality: slot.quality,
        voicingIndex: idx,
        symbol: formatChordSymbol(slot.rootPc, slot.quality, acc),
        fullName: formatChordFullName(slot.rootPc, slot.quality, acc),
        voicing: voicings[idx],
        voicingCount: voicings.length,
      };
    });
  }

  const preset =
    CHORD_PROGRESSION_PRESETS.find((p) => p.id === presetId) ?? CHORD_PROGRESSION_PRESETS[0];

  const keyAcc =
    preset.id === 'minor-1-6-3-7'
      ? MINOR_FLAT_ROOTS.has(safeKey)
        ? 'flat'
        : 'sharp'
      : MAJOR_FLAT_ROOTS.has(safeKey)
        ? 'flat'
        : fallbackAccidentalStyle === 'flat' && [1, 3, 6, 8, 10].includes(safeKey)
          ? 'flat'
          : 'sharp';

  return preset.steps.map((step, idx) => {
    const chordRoot = (safeKey + step.semitoneOffset) % 12;
    const voicings = getChordVoicings(chordRoot, step.quality, keyAcc);
    return {
      id: `${preset.id}-${idx}-${chordRoot}-${step.quality}`,
      rootPc: chordRoot,
      quality: step.quality,
      voicingIndex: 0,
      roman: step.roman,
      symbol: formatChordSymbol(chordRoot, step.quality, keyAcc),
      fullName: formatChordFullName(chordRoot, step.quality, keyAcc),
      voicing: voicings[0],
      voicingCount: voicings.length,
    };
  });
}

export function getPresetPreviewLabel(
  preset: ChordProgressionPreset,
  keyPc: number,
  accidentalStyle: AccidentalStyle,
  customSlots: readonly CustomChordSlot[],
): string {
  if (preset.id === 'custom') {
    const chords = buildProgressionChords('custom', keyPc, accidentalStyle, customSlots);
    return `Custom (${chords.map((c) => c.symbol).join('–')})`;
  }
  const chords = buildProgressionChords(preset.id, keyPc, accidentalStyle, customSlots);
  return `${preset.label} (${chords.map((c) => c.symbol).join('–')})`;
}
