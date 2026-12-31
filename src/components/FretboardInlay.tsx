import React, { useId } from 'react';
import type { FretboardInlayId } from '../data/presets';

const STANDARD_FRETS = new Set([3, 5, 7, 9, 15, 17]);
const STANDARD_WITH_12_FRETS = new Set([3, 5, 7, 9, 12, 15, 17]);
const BLOCK_FRETS = new Set([1, 3, 5, 7, 9, 12, 15, 17]);
const SUPER_SPLIT_3PIECE_FRETS = new Set([1, 5, 9, 15]);

type InlayKind = 'single' | 'double' | 'offset-bass' | 'offset-treble' | 'offset-double' | null;

function getInlayKind(inlay: FretboardInlayId, fret: number): InlayKind {
  if (inlay === 'dots') {
    if (fret === 12) return 'double';
    return STANDARD_FRETS.has(fret) ? 'single' : null;
  }
  if (inlay === 'offset-dots') {
    if (fret === 12) return 'offset-double';
    if (fret === 15 || fret === 17) return 'offset-treble';
    return STANDARD_FRETS.has(fret) ? 'offset-bass' : null;
  }
  if (inlay === 'mop-blocks' || inlay === 'super-split-blocks') {
    return BLOCK_FRETS.has(fret) ? 'single' : null;
  }
  return STANDARD_WITH_12_FRETS.has(fret) ? 'single' : null;
}

interface FretboardInlayGlyphProps {
  readonly inlay: FretboardInlayId;
  readonly fret?: number;
  readonly variant?: 'neck' | 'thumb';
  readonly kind?: Exclude<InlayKind, null>;
}

const FretboardInlayGlyph: React.FC<FretboardInlayGlyphProps> = ({
  inlay,
  fret = 1,
  variant = 'neck',
  kind = 'single',
}) => {
  const gradId = useId();
  const isThumb = variant === 'thumb';

  if (inlay === 'dots') {
    if (isThumb) {
      return <span className="inlay-thumb-dot" aria-hidden="true" />;
    }
    if (kind === 'double') {
      return (
        <>
          <span className="inlay-dot double-top" aria-hidden="true" />
          <span className="inlay-dot double-bottom" aria-hidden="true" />
        </>
      );
    }
    return <span className="inlay-dot single" aria-hidden="true" />;
  }

  if (inlay === 'offset-dots') {
    if (isThumb) {
      return <span className="inlay-thumb-dot offset" aria-hidden="true" />;
    }
    if (kind === 'offset-double') {
      return (
        <>
          <span className="inlay-dot offset-double-top" aria-hidden="true" />
          <span className="inlay-dot offset-double-bottom" aria-hidden="true" />
        </>
      );
    }
    if (kind === 'offset-treble') {
      return <span className="inlay-dot offset-treble" aria-hidden="true" />;
    }
    return <span className="inlay-dot offset-bass" aria-hidden="true" />;
  }

  const gradUrl = `url(#${gradId})`;

  const renderGradient = (
    <defs>
      <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="var(--inlay-stop-1)" />
        <stop offset="32%" stopColor="var(--inlay-stop-2)" />
        <stop offset="60%" stopColor="var(--inlay-stop-1)" />
        <stop offset="86%" stopColor="var(--inlay-stop-3)" />
        <stop offset="100%" stopColor="var(--inlay-stop-2)" />
      </linearGradient>
    </defs>
  );

  if (inlay === 'acrylic-trapezoids') {
    return (
      <svg
        viewBox="0 0 100 200"
        preserveAspectRatio="none"
        className={
          isThumb
            ? 'inlay-thumb-svg inlay-acrylic-trapezoid'
            : 'inlay-shape inlay-acrylic-trapezoid'
        }
        aria-hidden="true"
      >
        {renderGradient}
        <path
          d="M 4 12 Q 50 25 96 32 L 96 168 Q 50 175 4 188 Z"
          fill={gradUrl}
          fillOpacity="0.82"
          stroke="var(--inlay-stroke)"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (inlay === 'mop-blocks') {
    return (
      <svg
        viewBox="0 0 100 200"
        preserveAspectRatio="none"
        className={isThumb ? 'inlay-thumb-svg inlay-mop-block' : 'inlay-shape inlay-mop-block'}
        aria-hidden="true"
      >
        {renderGradient}
        <rect
          x="6"
          y="4"
          width="88"
          height="192"
          rx="3"
          fill={gradUrl}
          stroke="var(--inlay-stroke)"
          strokeWidth="1.5"
        />
        <rect
          x="11"
          y="9"
          width="78"
          height="182"
          rx="1.5"
          fill="none"
          stroke="var(--inlay-inner-stroke)"
          strokeWidth="1"
        />
      </svg>
    );
  }

  if (inlay === 'super-split-blocks') {
    const isThreePiece = isThumb || SUPER_SPLIT_3PIECE_FRETS.has(fret);
    const pieceClass = isThreePiece ? 'inlay-super-split-3' : 'inlay-super-split-2';
    return (
      <svg
        viewBox="0 0 100 200"
        preserveAspectRatio="none"
        className={
          isThumb
            ? `inlay-thumb-svg inlay-super-split-block ${pieceClass}`
            : `inlay-shape inlay-super-split-block ${pieceClass}`
        }
        aria-hidden="true"
      >
        {renderGradient}
        {isThreePiece ? (
          <>
            <path
              d="M 10 12 L 62 12 L 10 112 Z"
              fill={gradUrl}
              stroke="var(--inlay-stroke)"
              strokeWidth="1.2"
            />
            <path
              d="M 10 136 L 74 12 L 90 12 L 90 64 L 26 188 L 10 188 Z"
              fill={gradUrl}
              stroke="var(--inlay-stroke)"
              strokeWidth="1.2"
            />
            <path
              d="M 38 188 L 90 88 L 90 188 Z"
              fill={gradUrl}
              stroke="var(--inlay-stroke)"
              strokeWidth="1.2"
            />
          </>
        ) : (
          <>
            <path
              d="M 10 12 L 82 12 L 10 156 Z"
              fill={gradUrl}
              stroke="var(--inlay-stroke)"
              strokeWidth="1.2"
            />
            <path
              d="M 90 44 L 90 188 L 18 188 Z"
              fill={gradUrl}
              stroke="var(--inlay-stroke)"
              strokeWidth="1.2"
            />
          </>
        )}
      </svg>
    );
  }

  if (inlay === 'split-parallelograms') {
    return (
      <svg
        viewBox="0 0 100 200"
        preserveAspectRatio="none"
        className={
          isThumb
            ? 'inlay-thumb-svg inlay-split-parallelogram'
            : 'inlay-shape inlay-split-parallelogram'
        }
        aria-hidden="true"
      >
        {renderGradient}
        <path
          d="M 22 12 L 86 12 L 74 88 L 10 88 Z"
          fill={gradUrl}
          stroke="var(--inlay-stroke)"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
        <path
          d="M 10 112 L 74 112 L 86 188 L 22 188 Z"
          fill={gradUrl}
          stroke="var(--inlay-stroke)"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (inlay === 'thumbnails') {
    return (
      <svg
        viewBox="0 0 100 60"
        preserveAspectRatio="none"
        className={isThumb ? 'inlay-thumb-svg inlay-thumbnail' : 'inlay-shape inlay-thumbnail'}
        aria-hidden="true"
      >
        {renderGradient}
        <path
          d="M 6 60 L 6 46 Q 50 -6 94 46 L 94 60 Z"
          fill={gradUrl}
          stroke="var(--inlay-stroke)"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (inlay === 'sharkfins') {
    return (
      <svg
        viewBox="0 0 100 200"
        preserveAspectRatio="none"
        className={isThumb ? 'inlay-thumb-svg inlay-sharkfin' : 'inlay-shape inlay-sharkfin'}
        aria-hidden="true"
      >
        {renderGradient}
        <path
          d="M 8 190 L 92 10 L 88 190 Z"
          fill={gradUrl}
          stroke="var(--inlay-stroke)"
          strokeWidth="1.4"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg
      viewBox="0 0 100 200"
      preserveAspectRatio="none"
      className={isThumb ? 'inlay-thumb-svg inlay-crown' : 'inlay-shape inlay-crown'}
      aria-hidden="true"
    >
      {renderGradient}
      <path
        d="M 24 10 Q 50 24 76 10 Q 66 56 88 100 Q 66 144 76 190 Q 50 176 24 190 Q 34 144 12 100 Q 34 56 24 10 Z"
        fill={gradUrl}
        stroke="var(--inlay-stroke)"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
    </svg>
  );
};

export interface FretboardInlayProps {
  readonly fret: number;
  readonly inlay: FretboardInlayId;
}

export const FretboardInlay: React.FC<FretboardInlayProps> = ({ fret, inlay }) => {
  const kind = getInlayKind(inlay, fret);
  if (!kind) return null;
  return <FretboardInlayGlyph inlay={inlay} fret={fret} variant="neck" kind={kind} />;
};

export interface FretboardInlayThumbProps {
  readonly inlay: FretboardInlayId;
}

export const FretboardInlayThumb: React.FC<FretboardInlayThumbProps> = ({ inlay }) => (
  <FretboardInlayGlyph inlay={inlay} variant="thumb" />
);

export default FretboardInlay;
