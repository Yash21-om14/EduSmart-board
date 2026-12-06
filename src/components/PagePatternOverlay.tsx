import type { BoardSurface, PagePattern } from '../types/whiteboard';

export interface PagePatternMeta {
  id: PagePattern;
  label: string;
  shortLabel: string;
  subtitle: string;
  icon: string;
}

export const PAGE_PATTERN_OPTIONS: PagePatternMeta[] = [
  {
    id: 'dots',
    label: 'Dot Grid (Standard)',
    shortLabel: 'Dots',
    subtitle: 'Freeform lecture & diagram board',
    icon: 'grid_on',
  },
  {
    id: 'four-ruled',
    label: '4-Ruled (English Nursery)',
    shortLabel: '4-Line',
    subtitle: 'Red & blue lines for early handwriting',
    icon: 'format_line_spacing',
  },
  {
    id: 'math-grid',
    label: 'Grid / Squared (Maths)',
    shortLabel: 'Maths Grid',
    subtitle: 'Squared notebook grid & major blocks',
    icon: 'grid_4x4',
  },
  {
    id: 'double-ruled',
    label: 'Double-Ruled (Hindi)',
    shortLabel: '2-Line',
    subtitle: 'Paired lines for Hindi writing & matras',
    icon: 'reorder',
  },
];

interface PagePatternOverlayProps {
  pattern?: PagePattern;
  surface: BoardSurface;
  originX: number;
  originY: number;
  scale: number;
  idPrefix: string;
}

export function PagePatternOverlay({
  pattern = 'dots',
  surface,
  originX,
  originY,
  scale,
  idPrefix,
}: PagePatternOverlayProps) {
  if (pattern === 'dots') return null;

  const isLight = surface === 'whiteboard';
  const safeScale = Math.max(0.25, scale);

  if (pattern === 'four-ruled') {
    const cycleH = 68 * safeScale;
    const tileW = 200 * safeScale;
    const redStroke = isLight ? 'rgba(239, 68, 68, 0.72)' : 'rgba(251, 113, 133, 0.62)';
    const blueStroke = isLight ? 'rgba(59, 130, 246, 0.68)' : 'rgba(96, 165, 250, 0.54)';
    const marginStroke = isLight ? 'rgba(239, 68, 68, 0.55)' : 'rgba(251, 113, 133, 0.45)';
    const patternId = `${idPrefix}-four-ruled`;
    const marginX = originX + 44 * safeScale;

    return (
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full z-0"
      >
        <defs>
          <pattern
            id={patternId}
            x={originX}
            y={originY}
            width={tileW}
            height={cycleH}
            patternUnits="userSpaceOnUse"
          >
            {/* Top ascender line (Red) */}
            <line
              x1={0}
              y1={10 * safeScale}
              x2={tileW}
              y2={10 * safeScale}
              stroke={redStroke}
              strokeWidth={1.25}
            />
            {/* Upper midline (Blue) */}
            <line
              x1={0}
              y1={24 * safeScale}
              x2={tileW}
              y2={24 * safeScale}
              stroke={blueStroke}
              strokeWidth={1.1}
            />
            {/* Lower baseline (Blue) */}
            <line
              x1={0}
              y1={38 * safeScale}
              x2={tileW}
              y2={38 * safeScale}
              stroke={blueStroke}
              strokeWidth={1.1}
            />
            {/* Bottom descender line (Red) */}
            <line
              x1={0}
              y1={52 * safeScale}
              x2={tileW}
              y2={52 * safeScale}
              stroke={redStroke}
              strokeWidth={1.25}
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
        {/* Classic notebook double vertical margin on left */}
        <line
          x1={marginX}
          y1={0}
          x2={marginX}
          y2="100%"
          stroke={marginStroke}
          strokeWidth={1.25}
        />
        <line
          x1={marginX + 4 * safeScale}
          y1={0}
          x2={marginX + 4 * safeScale}
          y2="100%"
          stroke={marginStroke}
          strokeWidth={1}
        />
      </svg>
    );
  }

  if (pattern === 'math-grid') {
    const minorSize = 24 * safeScale;
    const majorSize = 120 * safeScale;
    const minorStroke = isLight ? 'rgba(99, 102, 241, 0.24)' : 'rgba(148, 163, 184, 0.18)';
    const majorStroke = isLight ? 'rgba(79, 70, 229, 0.44)' : 'rgba(76, 215, 246, 0.30)';
    const minorId = `${idPrefix}-math-minor`;
    const majorId = `${idPrefix}-math-major`;

    return (
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full z-0"
      >
        <defs>
          <pattern
            id={minorId}
            x={originX}
            y={originY}
            width={minorSize}
            height={minorSize}
            patternUnits="userSpaceOnUse"
          >
            <rect
              x={0}
              y={0}
              width={minorSize}
              height={minorSize}
              fill="none"
              stroke={minorStroke}
              strokeWidth={1}
            />
          </pattern>
          <pattern
            id={majorId}
            x={originX}
            y={originY}
            width={majorSize}
            height={majorSize}
            patternUnits="userSpaceOnUse"
          >
            <rect
              x={0}
              y={0}
              width={majorSize}
              height={majorSize}
              fill="none"
              stroke={majorStroke}
              strokeWidth={1.4}
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill={`url(#${minorId})`} />
        <rect width="100%" height="100%" fill={`url(#${majorId})`} />
      </svg>
    );
  }

  // Double-Ruled (Hindi two-line notebook)
  const cycleH = 54 * safeScale;
  const tileW = 200 * safeScale;
  const lineStroke = isLight ? 'rgba(13, 148, 136, 0.72)' : 'rgba(94, 234, 212, 0.56)';
  const bandFill = isLight ? 'rgba(13, 148, 136, 0.05)' : 'rgba(94, 234, 212, 0.045)';
  const marginStroke = isLight ? 'rgba(239, 68, 68, 0.55)' : 'rgba(251, 113, 133, 0.45)';
  const patternId = `${idPrefix}-double-ruled`;
  const marginX = originX + 44 * safeScale;

  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 w-full h-full z-0"
    >
      <defs>
        <pattern
          id={patternId}
          x={originX}
          y={originY}
          width={tileW}
          height={cycleH}
          patternUnits="userSpaceOnUse"
        >
          {/* Subtle shaded writing band between the paired lines */}
          <rect
            x={0}
            y={14 * safeScale}
            width={tileW}
            height={18 * safeScale}
            fill={bandFill}
          />
          {/* Top line of Hindi pair */}
          <line
            x1={0}
            y1={14 * safeScale}
            x2={tileW}
            y2={14 * safeScale}
            stroke={lineStroke}
            strokeWidth={1.25}
          />
          {/* Bottom line of Hindi pair */}
          <line
            x1={0}
            y1={32 * safeScale}
            x2={tileW}
            y2={32 * safeScale}
            stroke={lineStroke}
            strokeWidth={1.25}
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      {/* Left vertical margin line */}
      <line
        x1={marginX}
        y1={0}
        x2={marginX}
        y2="100%"
        stroke={marginStroke}
        strokeWidth={1.25}
      />
      <line
        x1={marginX + 4 * safeScale}
        y1={0}
        x2={marginX + 4 * safeScale}
        y2="100%"
        stroke={marginStroke}
        strokeWidth={1}
      />
    </svg>
  );
}
