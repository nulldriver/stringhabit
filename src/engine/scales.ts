// Guitar scale definitions, formula audition helpers, and 5-position neck shapes

import {
  STRINGS_LOW_TO_HIGH,
  formatPitchClass,
  getNoteAt,
  midiToFreq,
  type AccidentalStyle,
  type FretNote,
} from './theory';

export type ScaleTypeId =
  | 'minor-pentatonic'
  | 'major-pentatonic'
  | 'major'
  | 'natural-minor'
  | 'blues'
  | 'dorian'
  | 'mixolydian'
  | 'harmonic-minor';

export interface ScaleTypeMeta {
  readonly id: ScaleTypeId;
  readonly label: string;
  readonly shortLabel: string;
  readonly fullNameSuffix: string;
  readonly intervals: readonly number[];
  readonly degreeLabels: readonly string[];
  readonly stepPattern: string;
}

export const SCALE_TYPES: readonly ScaleTypeMeta[] = [
  {
    id: 'minor-pentatonic',
    label: 'Minor Pentatonic',
    shortLabel: 'Min Pent',
    fullNameSuffix: 'Minor Pentatonic',
    intervals: [0, 3, 5, 7, 10],
    degreeLabels: ['R', '♭3', '4', '5', '♭7'],
    stepPattern: '3–2–2–3–2',
  },
  {
    id: 'major-pentatonic',
    label: 'Major Pentatonic',
    shortLabel: 'Maj Pent',
    fullNameSuffix: 'Major Pentatonic',
    intervals: [0, 2, 4, 7, 9],
    degreeLabels: ['R', '2', '3', '5', '6'],
    stepPattern: '2–2–3–2–3',
  },
  {
    id: 'major',
    label: 'Major (Ionian)',
    shortLabel: 'Major',
    fullNameSuffix: 'Major (Ionian)',
    intervals: [0, 2, 4, 5, 7, 9, 11],
    degreeLabels: ['R', '2', '3', '4', '5', '6', '7'],
    stepPattern: 'W–W–H–W–W–W–H',
  },
  {
    id: 'natural-minor',
    label: 'Natural Minor',
    shortLabel: 'Nat Minor',
    fullNameSuffix: 'Natural Minor',
    intervals: [0, 2, 3, 5, 7, 8, 10],
    degreeLabels: ['R', '2', '♭3', '4', '5', '♭6', '♭7'],
    stepPattern: 'W–H–W–W–H–W–W',
  },
  {
    id: 'blues',
    label: 'Blues',
    shortLabel: 'Blues',
    fullNameSuffix: 'Blues',
    intervals: [0, 3, 5, 6, 7, 10],
    degreeLabels: ['R', '♭3', '4', '♭5', '5', '♭7'],
    stepPattern: '3–2–1–1–3–2',
  },
  {
    id: 'dorian',
    label: 'Dorian',
    shortLabel: 'Dorian',
    fullNameSuffix: 'Dorian',
    intervals: [0, 2, 3, 5, 7, 9, 10],
    degreeLabels: ['R', '2', '♭3', '4', '5', '6', '♭7'],
    stepPattern: 'W–H–W–W–W–H–W',
  },
  {
    id: 'mixolydian',
    label: 'Mixolydian',
    shortLabel: 'Mixolydian',
    fullNameSuffix: 'Mixolydian',
    intervals: [0, 2, 4, 5, 7, 9, 10],
    degreeLabels: ['R', '2', '3', '4', '5', '6', '♭7'],
    stepPattern: 'W–W–H–W–W–H–W',
  },
  {
    id: 'harmonic-minor',
    label: 'Harmonic Minor',
    shortLabel: 'Harm Minor',
    fullNameSuffix: 'Harmonic Minor',
    intervals: [0, 2, 3, 5, 7, 8, 11],
    degreeLabels: ['R', '2', '♭3', '4', '5', '♭6', '7'],
    stepPattern: 'W–H–W–W–H–3–H',
  },
];

export const SCALE_TYPE_MAP: Readonly<Record<ScaleTypeId, ScaleTypeMeta>> = Object.fromEntries(
  SCALE_TYPES.map((s) => [s.id, s]),
) as Record<ScaleTypeId, ScaleTypeMeta>;

export interface ScaleFormulaTone {
  readonly degree: string;
  readonly pc: number;
  readonly noteName: string;
  readonly freq: number;
  readonly isRoot: boolean;
}

export interface ScalePositionNote extends FretNote {
  readonly interval: string;
  readonly isRoot: boolean;
  readonly finger: number | null;
  readonly label: string;
}

export interface ScalePosition {
  readonly id: string;
  readonly index: number;
  readonly name: string;
  readonly baseFret: number;
  readonly minFret: number;
  readonly maxFret: number;
  readonly hasOpenNotes: boolean;
  readonly notes: readonly ScalePositionNote[];
}

export interface FullNeckScaleNote {
  readonly stringNumber: number;
  readonly fret: number;
  readonly pc: number;
  readonly interval: string;
  readonly isRoot: boolean;
  readonly label: string;
}

type RawPositionOffsets = readonly (readonly number[])[];

const MAJOR_FLAT_ROOTS: ReadonlySet<number> = new Set([5, 10, 3, 8, 1, 6]); // F, Bb, Eb, Ab, Db, Gb
const MIXOLYDIAN_FLAT_ROOTS: ReadonlySet<number> = new Set([0, 5, 10, 3, 8, 1, 6]); // C, F, Bb, Eb, Ab, Db, Gb
const DORIAN_FLAT_ROOTS: ReadonlySet<number> = new Set([7, 0, 5, 10, 3, 8]); // G, C, F, Bb, Eb, Ab
const MINOR_FLAT_ROOTS: ReadonlySet<number> = new Set([2, 7, 0, 5, 10, 3]); // D, G, C, F, Bb, Eb
const ACCIDENTAL_PCS: ReadonlySet<number> = new Set([1, 3, 6, 8, 10]);

// Ordered Low E (6) -> High e (1), relative to 6th-string root fret r.
const MINOR_PENTATONIC_POSITIONS: readonly RawPositionOffsets[] = [
  [
    [0, 3],
    [0, 2],
    [0, 2],
    [0, 2],
    [0, 3],
    [0, 3],
  ],
  [
    [3, 5],
    [2, 5],
    [2, 5],
    [2, 4],
    [3, 5],
    [3, 5],
  ],
  [
    [5, 7],
    [5, 7],
    [5, 7],
    [4, 7],
    [5, 8],
    [5, 7],
  ],
  [
    [7, 10],
    [7, 10],
    [7, 9],
    [7, 9],
    [8, 10],
    [7, 10],
  ],
  [
    [10, 12],
    [10, 12],
    [9, 12],
    [9, 12],
    [10, 12],
    [10, 12],
  ],
];

const MAJOR_PENTATONIC_POSITIONS: readonly RawPositionOffsets[] = [
  [
    [0, 2],
    [-1, 2],
    [-1, 2],
    [-1, 1],
    [0, 2],
    [0, 2],
  ],
  [
    [2, 4],
    [2, 4],
    [2, 4],
    [1, 4],
    [2, 5],
    [2, 4],
  ],
  [
    [4, 7],
    [4, 7],
    [4, 6],
    [4, 6],
    [5, 7],
    [4, 7],
  ],
  [
    [7, 9],
    [7, 9],
    [6, 9],
    [6, 9],
    [7, 9],
    [7, 9],
  ],
  [
    [9, 12],
    [9, 11],
    [9, 11],
    [9, 11],
    [9, 12],
    [9, 12],
  ],
];

const MAJOR_CAGED_POSITIONS: readonly RawPositionOffsets[] = [
  [
    [-1, 0, 2],
    [-1, 0, 2],
    [-1, 1, 2],
    [-1, 1, 2],
    [0, 2],
    [-1, 0, 2],
  ],
  [
    [2, 4, 5],
    [2, 4],
    [1, 2, 4],
    [1, 2, 4],
    [2, 4, 5],
    [2, 4, 5],
  ],
  [
    [4, 5, 7],
    [4, 6, 7],
    [4, 6, 7],
    [4, 6],
    [4, 5, 7],
    [4, 5, 7],
  ],
  [
    [7, 9],
    [6, 7, 9],
    [6, 7, 9],
    [6, 8, 9],
    [7, 9, 10],
    [7, 9],
  ],
  [
    [9, 11, 12],
    [9, 11, 12],
    [9, 11],
    [8, 9, 11],
    [9, 10, 12],
    [9, 11, 12],
  ],
];

const HARMONIC_MINOR_POSITIONS: readonly RawPositionOffsets[] = [
  [
    [0, 2, 3],
    [0, 2, 3],
    [1, 2],
    [-1, 0, 2],
    [0, 1],
    [-1, 0, 2],
  ],
  [
    [2, 3, 5],
    [2, 3, 6],
    [2, 4, 5],
    [2, 4, 5],
    [4, 5],
    [2, 3, 5],
  ],
  [
    [5, 7, 8],
    [6, 7],
    [4, 5, 7],
    [4, 5, 8],
    [5, 7, 8],
    [5, 7, 8],
  ],
  [
    [7, 8, 11],
    [7, 9, 10],
    [7, 9, 10],
    [8, 9, 11],
    [8, 10],
    [7, 8, 11],
  ],
  [
    [8, 11, 12],
    [9, 10, 12],
    [9, 10],
    [8, 9, 11],
    [8, 10, 12],
    [8, 11, 12],
  ],
];

const STRING_SEMITONE_FROM_LOW_E: readonly number[] = [0, 5, 10, 15, 19, 24];

function normalizePc(pc: number): number {
  return ((Math.round(pc) % 12) + 12) % 12;
}

export function isScaleTypeId(value: unknown): value is ScaleTypeId {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(SCALE_TYPE_MAP, value);
}

export function getScaleLearnAccidentalStyle(
  rootPc: number,
  scaleId: ScaleTypeId,
  fallback: AccidentalStyle = 'sharp',
): AccidentalStyle {
  const pc = normalizePc(rootPc);
  if (scaleId === 'major' || scaleId === 'major-pentatonic') {
    return MAJOR_FLAT_ROOTS.has(pc) ? 'flat' : 'sharp';
  }
  if (scaleId === 'mixolydian') {
    return MIXOLYDIAN_FLAT_ROOTS.has(pc) ? 'flat' : 'sharp';
  }
  if (scaleId === 'dorian') {
    return DORIAN_FLAT_ROOTS.has(pc) ? 'flat' : 'sharp';
  }
  if (MINOR_FLAT_ROOTS.has(pc)) {
    return 'flat';
  }
  if (fallback === 'flat' && ACCIDENTAL_PCS.has(pc)) {
    return 'flat';
  }
  return 'sharp';
}

export function formatScaleFullName(
  rootPc: number,
  scaleId: ScaleTypeId,
  accidentalStyle?: AccidentalStyle,
): string {
  const pc = normalizePc(rootPc);
  const acc = accidentalStyle ?? getScaleLearnAccidentalStyle(pc, scaleId);
  return `${formatPitchClass(pc, acc)} ${SCALE_TYPE_MAP[scaleId].fullNameSuffix}`;
}

export function getScaleFormula(
  rootPc: number,
  scaleId: ScaleTypeId,
  accidentalStyle?: AccidentalStyle,
): ScaleFormulaTone[] {
  const pc = normalizePc(rootPc);
  const meta = SCALE_TYPE_MAP[scaleId];
  const acc = accidentalStyle ?? getScaleLearnAccidentalStyle(pc, scaleId);

  return meta.intervals.map((semitones, idx) => {
    const tonePc = (pc + semitones) % 12;
    const midi = 60 + pc + semitones;
    return {
      degree: meta.degreeLabels[idx],
      pc: tonePc,
      noteName: formatPitchClass(tonePc, acc),
      freq: midiToFreq(midi),
      isRoot: semitones === 0,
    };
  });
}

function getIntervalLabel(scaleId: ScaleTypeId, rootPc: number, notePc: number): string {
  const meta = SCALE_TYPE_MAP[scaleId];
  const semitones = (notePc - rootPc + 12) % 12;
  const idx = meta.intervals.indexOf(semitones);
  return idx >= 0 ? meta.degreeLabels[idx] : '';
}

function assignFinger(fret: number, anchorFret: number, maxFret: number): number | null {
  if (fret === 0) return null;
  const span = maxFret - anchorFret;
  const offset = fret - anchorFret;
  if (span <= 3) {
    return Math.min(4, Math.max(1, offset + 1));
  }
  if (offset <= 0) return 1;
  if (offset === 1) return 2;
  if (offset === 2) return 3;
  return 4;
}

function deriveBluesPositions(): readonly RawPositionOffsets[] {
  const bluesIntervals = new Set(SCALE_TYPE_MAP.blues.intervals);

  return MINOR_PENTATONIC_POSITIONS.map((box) => {
    let boxMin = Infinity;
    let boxMax = -Infinity;
    for (const stringOffsets of box) {
      for (const offset of stringOffsets) {
        if (offset < boxMin) boxMin = offset;
        if (offset > boxMax) boxMax = offset;
      }
    }

    let prevPitch = -Infinity;
    return box.map((_stringOffsets, strIdx) => {
      const openRel = STRING_SEMITONE_FROM_LOW_E[strIdx];
      const nextOffsets: number[] = [];
      for (let offset = boxMin; offset <= boxMax; offset++) {
        const pitch = openRel + offset;
        const interval = ((pitch % 12) + 12) % 12;
        if (bluesIntervals.has(interval) && pitch > prevPitch) {
          nextOffsets.push(offset);
          prevPitch = pitch;
        }
      }
      return nextOffsets;
    });
  });
}

const BLUES_POSITIONS: readonly RawPositionOffsets[] = deriveBluesPositions();

function getRawPositionsForScale(
  rootPc: number,
  scaleId: ScaleTypeId,
): { anchorRootPc: number; positions: readonly RawPositionOffsets[] } {
  if (scaleId === 'minor-pentatonic') {
    return { anchorRootPc: rootPc, positions: MINOR_PENTATONIC_POSITIONS };
  }
  if (scaleId === 'major-pentatonic') {
    return { anchorRootPc: rootPc, positions: MAJOR_PENTATONIC_POSITIONS };
  }
  if (scaleId === 'major') {
    return { anchorRootPc: rootPc, positions: MAJOR_CAGED_POSITIONS };
  }
  if (scaleId === 'blues') {
    return { anchorRootPc: rootPc, positions: BLUES_POSITIONS };
  }
  if (scaleId === 'harmonic-minor') {
    return { anchorRootPc: rootPc, positions: HARMONIC_MINOR_POSITIONS };
  }

  // Modal scales derived from the 5 parent Major CAGED shapes
  const parentRootOffset = scaleId === 'natural-minor' ? 3 : scaleId === 'dorian' ? 10 : 5;
  const parentRootPc = normalizePc(rootPc + parentRootOffset);
  const modeIntervalFromParent = (rootPc - parentRootPc + 12) % 12;

  let startIdx = MAJOR_CAGED_POSITIONS.findIndex((shape) =>
    shape[0].some((offset) => ((offset % 12) + 12) % 12 === modeIntervalFromParent),
  );
  if (startIdx < 0) startIdx = 0;

  const rotated = Array.from(
    { length: MAJOR_CAGED_POSITIONS.length },
    (_, i) => MAJOR_CAGED_POSITIONS[(startIdx + i) % MAJOR_CAGED_POSITIONS.length],
  );
  return { anchorRootPc: parentRootPc, positions: rotated };
}

function buildPositionFromOffsets(
  rawOffsets: RawPositionOffsets,
  anchorRootFretOnLowE: number,
  rootPc: number,
  scaleId: ScaleTypeId,
  index: number,
  accidentalStyle: AccidentalStyle,
): ScalePosition {
  let rawMin = Infinity;
  let rawMax = -Infinity;
  for (const stringOffsets of rawOffsets) {
    for (const offset of stringOffsets) {
      const fret = anchorRootFretOnLowE + offset;
      if (fret < rawMin) rawMin = fret;
      if (fret > rawMax) rawMax = fret;
    }
  }

  let shift = 0;
  if (rawMin < 0) {
    shift = 12;
  } else if (rawMin >= 12 || (rawMax > 15 && rawMin - 12 >= 0)) {
    shift = -12;
  }

  const rawNotes: Array<{ fret: number; note: FretNote }> = [];
  for (let i = 0; i < STRINGS_LOW_TO_HIGH.length; i++) {
    const str = STRINGS_LOW_TO_HIGH[i];
    const offsets = rawOffsets[i];
    for (const offset of offsets) {
      const fret = anchorRootFretOnLowE + offset + shift;
      const note = getNoteAt(str.number, fret);
      if (!note) continue;
      rawNotes.push({ fret, note });
    }
  }

  const allFrets = rawNotes.map((entry) => entry.fret);
  const minFret = allFrets.length > 0 ? Math.min(...allFrets) : 0;
  const maxFret = allFrets.length > 0 ? Math.max(...allFrets) : 4;
  const nonOpenFrets = allFrets.filter((f) => f > 0);
  const minNonOpenFret = nonOpenFrets.length > 0 ? Math.min(...nonOpenFrets) : 1;
  const hasOpenNotes = minFret === 0;
  const baseFret = hasOpenNotes && maxFret <= 5 ? 1 : Math.max(1, minNonOpenFret);
  const fingerAnchor = hasOpenNotes && maxFret <= 5 ? 1 : minNonOpenFret;

  const notes: ScalePositionNote[] = rawNotes.map(({ fret, note }) => ({
    ...note,
    interval: getIntervalLabel(scaleId, rootPc, note.pc),
    isRoot: note.pc === rootPc,
    finger: assignFinger(fret, fingerAnchor, maxFret),
    label: formatPitchClass(note.pc, accidentalStyle),
  }));

  return {
    id: `${scaleId}-${rootPc}-pos-${index + 1}`,
    index,
    name: `Pos ${index + 1}`,
    baseFret,
    minFret,
    maxFret,
    hasOpenNotes,
    notes,
  };
}

export function getScalePositions(
  rootPc: number,
  scaleId: ScaleTypeId,
  accidentalStyle?: AccidentalStyle,
): ScalePosition[] {
  const normalizedRoot = normalizePc(rootPc);
  const acc = accidentalStyle ?? getScaleLearnAccidentalStyle(normalizedRoot, scaleId);
  const { anchorRootPc, positions } = getRawPositionsForScale(normalizedRoot, scaleId);
  const anchorRootFretOnLowE = (((anchorRootPc - 4) % 12) + 12) % 12;

  return positions.map((rawOffsets, index) =>
    buildPositionFromOffsets(rawOffsets, anchorRootFretOnLowE, normalizedRoot, scaleId, index, acc),
  );
}

export function getFullNeckScaleNotes(
  rootPc: number,
  scaleId: ScaleTypeId,
  maxFret = 15,
  accidentalStyle?: AccidentalStyle,
): FullNeckScaleNote[] {
  const normalizedRoot = normalizePc(rootPc);
  const acc = accidentalStyle ?? getScaleLearnAccidentalStyle(normalizedRoot, scaleId);
  const meta = SCALE_TYPE_MAP[scaleId];
  const intervalSet = new Set(meta.intervals);
  const out: FullNeckScaleNote[] = [];

  for (const str of STRINGS_LOW_TO_HIGH) {
    for (let fret = 0; fret <= maxFret; fret++) {
      const note = getNoteAt(str.number, fret);
      if (!note) continue;
      const semitones = (note.pc - normalizedRoot + 12) % 12;
      if (!intervalSet.has(semitones)) continue;
      out.push({
        stringNumber: str.number,
        fret,
        pc: note.pc,
        interval: getIntervalLabel(scaleId, normalizedRoot, note.pc),
        isRoot: note.pc === normalizedRoot,
        label: formatPitchClass(note.pc, acc),
      });
    }
  }

  return out;
}
