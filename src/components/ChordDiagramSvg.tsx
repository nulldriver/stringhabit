import React from 'react';
import type { ChordDisplayMode } from '../data/presets';
import type { ChordVoicing } from '../engine/chords';

export interface ChordDiagramSvgProps {
  readonly voicing: ChordVoicing;
  readonly size?: 'sm' | 'md' | 'lg';
  readonly accent?: 'amber' | 'cyan';
  readonly displayMode?: ChordDisplayMode;
  readonly ariaLabel?: string;
}

const SIZE_CONFIG = {
  sm: { width: 68, height: 76, dotR: 4.5, fontSize: 6, markerFont: 7.5, fretLabelFont: 7 },
  md: { width: 92, height: 108, dotR: 6.8, fontSize: 7.8, markerFont: 9.5, fretLabelFont: 8.5 },
  lg: { width: 176, height: 184, dotR: 10.5, fontSize: 10.5, markerFont: 12, fretLabelFont: 11 },
} as const;

export const ChordDiagramSvg: React.FC<ChordDiagramSvgProps> = ({
  voicing,
  size = 'md',
  accent = 'amber',
  displayMode = 'fingers',
  ariaLabel,
}) => {
  const cfg = SIZE_CONFIG[size];
  const showNut = voicing.baseFret === 1;
  const extraLeft =
    !showNut && voicing.baseFret >= 10 ? (size === 'lg' ? 12 : size === 'md' ? 7 : 6) : 0;
  const baseLeftPad = size === 'lg' ? 28 : size === 'md' ? 16 : 11;
  const leftPad = baseLeftPad + extraLeft;
  const rightPad = size === 'lg' ? 20 : size === 'md' ? 12 : 9;
  const topPad = size === 'lg' ? 32 : size === 'md' ? 22 : 16;
  const bottomPad = size === 'lg' ? 16 : size === 'md' ? 10 : 8;

  const svgWidth = cfg.width + extraLeft;
  const gridW = cfg.width - baseLeftPad - rightPad;
  const gridH = cfg.height - topPad - bottomPad;
  const span = Math.max(4, voicing.maxFret - voicing.baseFret + 1);
  const fretCount = Math.min(5, span);

  const stringX = (idx: number) => leftPad + (idx / 5) * gridW;
  const fretY = (row: number) => topPad + (row / fretCount) * gridH;

  const noteByString = new Map(voicing.notes.map((n) => [n.stringNumber, n]));

  const getDotText = (stringNumber: number, finger: number | null): string => {
    if (size === 'sm') return '';
    const note = noteByString.get(stringNumber);
    if (displayMode === 'notes' && note) return note.label;
    if (displayMode === 'intervals' && note) return note.interval;
    return finger ? String(finger) : '';
  };

  const getDotFill = (isRoot: boolean): { fill: string; stroke: string; textFill: string } => {
    if (accent === 'cyan') {
      return {
        fill: '#38bdf8',
        stroke: '#e0f2fe',
        textFill: '#062235',
      };
    }
    if (isRoot) {
      return {
        fill: '#f59e0b',
        stroke: '#fef3c7',
        textFill: '#11151c',
      };
    }
    return {
      fill: '#f3f6fc',
      stroke: 'rgba(15, 23, 42, 0.35)',
      textFill: '#0f131a',
    };
  };

  const barreRow = voicing.barre ? voicing.barre.fret - voicing.baseFret : -1;
  const showBarre = voicing.barre !== undefined && barreRow >= 0 && barreRow < fretCount;

  return (
    <svg
      viewBox={`0 0 ${svgWidth} ${cfg.height}`}
      width={svgWidth}
      height={cfg.height}
      role="img"
      aria-label={ariaLabel ?? `${voicing.name} chord diagram`}
      className="block shrink-0 select-none"
    >
      {/* Fret position indicator for movable chords */}
      {!showNut && (
        <text
          x={leftPad - (size === 'lg' ? 8 : 5)}
          y={fretY(0) + gridH / fretCount / 2 + 3}
          textAnchor="end"
          fill="#9aa6be"
          fontSize={cfg.fretLabelFont}
          fontFamily="JetBrains Mono, ui-monospace, monospace"
          fontWeight="700"
        >
          {voicing.baseFret}
          {size === 'lg' ? 'fr' : ''}
        </text>
      )}

      {/* Horizontal fret lines */}
      {Array.from({ length: fretCount + 1 }, (_, row) => (
        <line
          key={`fret-${row}`}
          x1={leftPad}
          y1={fretY(row)}
          x2={leftPad + gridW}
          y2={fretY(row)}
          stroke={row === 0 && showNut ? '#efe6d5' : 'rgba(255, 255, 255, 0.22)'}
          strokeWidth={row === 0 && showNut ? (size === 'lg' ? 4.5 : 3) : 1}
          strokeLinecap="square"
        />
      ))}

      {/* Vertical string lines (Low E left -> High e right) */}
      {Array.from({ length: 6 }, (_, idx) => (
        <line
          key={`str-${idx}`}
          x1={stringX(idx)}
          y1={topPad}
          x2={stringX(idx)}
          y2={topPad + gridH}
          stroke="rgba(148, 163, 184, 0.42)"
          strokeWidth={size === 'lg' ? 1.5 - idx * 0.12 : 1}
        />
      ))}

      {/* Barre arc / capsule */}
      {showBarre && voicing.barre && (
        <rect
          x={stringX(6 - voicing.barre.fromString) - cfg.dotR * 0.92}
          y={fretY(barreRow) + gridH / fretCount / 2 - cfg.dotR * 0.85}
          width={
            stringX(6 - voicing.barre.toString) -
            stringX(6 - voicing.barre.fromString) +
            cfg.dotR * 1.84
          }
          height={cfg.dotR * 1.7}
          rx={cfg.dotR * 0.85}
          fill={accent === 'cyan' ? 'rgba(56, 189, 248, 0.3)' : 'rgba(245, 158, 11, 0.28)'}
          stroke={accent === 'cyan' ? '#38bdf8' : '#f59e0b'}
          strokeWidth={size === 'sm' ? 1 : 1.4}
        />
      )}

      {/* Open (○) / Muted (×) markers above the nut */}
      {voicing.frets.map((fret, idx) => {
        const x = stringX(idx);
        const y = topPad - (size === 'lg' ? 14 : size === 'md' ? 10 : 7);

        if (fret === null) {
          const half = size === 'lg' ? 4 : size === 'md' ? 2.8 : 2;
          return (
            <g key={`mute-${idx}`} stroke="#8c9ab5" strokeWidth={size === 'sm' ? 1.1 : 1.4}>
              <line x1={x - half} y1={y - half} x2={x + half} y2={y + half} />
              <line x1={x + half} y1={y - half} x2={x - half} y2={y + half} />
            </g>
          );
        }

        if (fret === 0) {
          const note = noteByString.get(6 - idx);
          const stroke = accent === 'cyan' ? '#38bdf8' : note?.isRoot ? '#fbbf24' : '#34d399';
          return (
            <circle
              key={`open-${idx}`}
              cx={x}
              cy={y}
              r={size === 'lg' ? 4.8 : size === 'md' ? 3.2 : 2.2}
              fill="none"
              stroke={stroke}
              strokeWidth={size === 'sm' ? 1.1 : 1.5}
            />
          );
        }

        return null;
      })}

      {/* Fretted finger/note dots */}
      {voicing.frets.map((fret, idx) => {
        if (fret === null || fret <= 0) return null;
        const row = fret - voicing.baseFret;
        if (row < 0 || row >= fretCount) return null;

        const stringNumber = 6 - idx;
        const note = noteByString.get(stringNumber);
        const finger = voicing.fingers[idx];
        const cx = stringX(idx);
        const cy = fretY(row) + gridH / fretCount / 2;
        const colors = getDotFill(Boolean(note?.isRoot));
        const label = getDotText(stringNumber, finger);

        return (
          <g key={`dot-${idx}`}>
            <circle
              cx={cx}
              cy={cy}
              r={cfg.dotR}
              fill={colors.fill}
              stroke={colors.stroke}
              strokeWidth={size === 'sm' ? 0.8 : 1.3}
            />
            {label && (
              <text
                x={cx}
                y={cy + 0.5}
                textAnchor="middle"
                dominantBaseline="central"
                fill={colors.textFill}
                fontSize={label.length > 2 ? cfg.fontSize - 1.5 : cfg.fontSize}
                fontFamily="Inter, sans-serif"
                fontWeight="800"
              >
                {label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
};

export default ChordDiagramSvg;
