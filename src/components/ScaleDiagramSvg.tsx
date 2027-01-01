import React from 'react';
import type { ScaleDisplayMode } from '../data/presets';
import type { ScalePosition } from '../engine/scales';

export interface ScaleDiagramSvgProps {
  readonly position: ScalePosition;
  readonly size?: 'sm' | 'lg';
  readonly displayMode?: ScaleDisplayMode;
  readonly activeNoteKey?: string | null;
  readonly ariaLabel?: string;
}

const SIZE_CONFIG = {
  sm: { width: 68, height: 78, dotR: 3.6, fontSize: 5.5, fretLabelFont: 7 },
  lg: { width: 184, height: 192, dotR: 9.2, fontSize: 9.2, fretLabelFont: 11 },
} as const;

export const ScaleDiagramSvg: React.FC<ScaleDiagramSvgProps> = ({
  position,
  size = 'lg',
  displayMode = 'notes',
  activeNoteKey = null,
  ariaLabel,
}) => {
  const cfg = SIZE_CONFIG[size];
  const showNut = position.baseFret === 1;
  const extraLeft = !showNut && position.baseFret >= 10 ? (size === 'lg' ? 12 : 6) : 0;
  const baseLeftPad = size === 'lg' ? 30 : 12;
  const leftPad = baseLeftPad + extraLeft;
  const rightPad = size === 'lg' ? 20 : 9;
  const topPad = size === 'lg' ? 30 : 14;
  const bottomPad = size === 'lg' ? 14 : 7;

  const svgWidth = cfg.width + extraLeft;
  const gridW = cfg.width - baseLeftPad - rightPad;
  const gridH = cfg.height - topPad - bottomPad;
  const span = Math.max(4, position.maxFret - position.baseFret + 1);
  const fretCount = Math.min(6, span);

  const stringX = (idx: number) => leftPad + (idx / 5) * gridW;
  const fretY = (row: number) => topPad + (row / fretCount) * gridH;

  const getDotText = (label: string, interval: string, finger: number | null): string => {
    if (size === 'sm') return '';
    if (displayMode === 'intervals') return interval;
    if (displayMode === 'fingers') return finger ? String(finger) : '○';
    return label;
  };

  return (
    <svg
      viewBox={`0 0 ${svgWidth} ${cfg.height}`}
      width={svgWidth}
      height={cfg.height}
      role="img"
      aria-label={ariaLabel ?? `${position.name} scale diagram`}
      className="block shrink-0 select-none"
    >
      {/* Fret position indicator for movable positions */}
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
          {position.baseFret}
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
          strokeWidth={row === 0 && showNut ? (size === 'lg' ? 4.5 : 2.8) : 1}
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

      {/* Open string markers (○) above the nut */}
      {showNut &&
        position.notes
          .filter((n) => n.fret === 0)
          .map((n) => {
            const idx = 6 - n.stringNumber;
            const x = stringX(idx);
            const y = topPad - (size === 'lg' ? 13 : 6.5);
            const isActive = activeNoteKey === `${n.stringNumber}:${n.fret}`;
            const stroke = isActive ? '#34d399' : n.isRoot ? '#fbbf24' : '#e2e8f0';
            return (
              <circle
                key={`open-${n.stringNumber}`}
                cx={x}
                cy={y}
                r={size === 'lg' ? 5.2 : 2.2}
                fill={
                  isActive ? 'rgba(16, 185, 129, 0.28)' : n.isRoot ? 'rgba(245,158,11,0.2)' : 'none'
                }
                stroke={stroke}
                strokeWidth={size === 'sm' ? 1.1 : 1.7}
              />
            );
          })}

      {/* Fretted scale note dots */}
      {position.notes
        .filter((n) => n.fret > 0)
        .map((n) => {
          const row = n.fret - position.baseFret;
          if (row < 0 || row >= fretCount) return null;

          const idx = 6 - n.stringNumber;
          const cx = stringX(idx);
          const cy = fretY(row) + gridH / fretCount / 2;
          const isActive = activeNoteKey === `${n.stringNumber}:${n.fret}`;
          const fill = isActive ? '#10b981' : n.isRoot ? '#f59e0b' : '#f3f6fc';
          const stroke = isActive ? '#d1fae5' : n.isRoot ? '#fef3c7' : 'rgba(15, 23, 42, 0.35)';
          const textFill = isActive ? '#052e1f' : n.isRoot ? '#11151c' : '#0f131a';
          const text = getDotText(n.label, n.interval, n.finger);

          return (
            <g key={`dot-${n.stringNumber}-${n.fret}`}>
              <circle
                cx={cx}
                cy={cy}
                r={cfg.dotR}
                fill={fill}
                stroke={stroke}
                strokeWidth={size === 'sm' ? 0.7 : 1.3}
              />
              {text && (
                <text
                  x={cx}
                  y={cy + 0.5}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill={textFill}
                  fontSize={text.length > 2 ? cfg.fontSize - 1.4 : cfg.fontSize}
                  fontFamily="Inter, sans-serif"
                  fontWeight="800"
                >
                  {text}
                </text>
              )}
            </g>
          );
        })}
    </svg>
  );
};

export default ScaleDiagramSvg;
