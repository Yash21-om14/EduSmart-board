import type { NumberLineConfig, ShapeKind } from '../types/whiteboard';
import { getShapeMeta } from '../data/shapeCatalog';

interface ShapeRendererProps {
  kind: ShapeKind;
  color?: string;
  strokeWidth?: number;
  isLightBoard: boolean;
  numberLineConfig?: NumberLineConfig;
  compact?: boolean;
}

export function ShapeRenderer({
  kind,
  color,
  strokeWidth = 2.5,
  isLightBoard,
  numberLineConfig,
  compact = false,
}: ShapeRendererProps) {
  const stroke = color || (isLightBoard ? '#005766' : '#4CD7F6');
  const labelColor = isLightBoard ? '#1A1B21' : '#E2E2E9';
  const mutedStroke = isLightBoard ? 'rgba(26,27,33,0.35)' : 'rgba(226,226,233,0.32)';
  const accentFill = isLightBoard ? 'rgba(0, 87, 102, 0.12)' : 'rgba(76, 215, 246, 0.14)';
  const secondaryFill = isLightBoard ? 'rgba(124, 58, 237, 0.14)' : 'rgba(210, 187, 255, 0.16)';
  const tertiaryFill = isLightBoard ? 'rgba(16, 185, 129, 0.14)' : 'rgba(16, 185, 129, 0.18)';
  const sw = compact ? 2 : strokeWidth;

  // Number Lines (wider viewBox 360x96 on canvas, simplified preview in compact mode)
  if (
    kind === 'number-line-pos' ||
    kind === 'number-line-neg' ||
    kind === 'number-line-int' ||
    kind === 'number-line-blank'
  ) {
    const meta = getShapeMeta(kind);
    const cfg = numberLineConfig || meta.defaultNumberLineConfig!;
    const ticks = cfg.ticks.length > 0 ? cfg.ticks : ['', '', '', '', ''];
    const markedSet = new Set((cfg.markedTicks || []).map((v) => v.trim()));
    const leftX = 28;
    const rightX = 332;
    const lineY = 44;
    const span = rightX - leftX;
    const count = ticks.length;

    if (compact) {
      const previewTicks =
        kind === 'number-line-pos'
          ? ['0', '1', '2', '3']
          : kind === 'number-line-neg'
            ? ['-3', '-2', '-1', '0']
            : kind === 'number-line-int'
              ? ['-2', '-1', '0', '1', '2']
              : ['', '', '', ''];
      return (
        <svg viewBox="0 0 180 80" className="w-full h-full overflow-visible">
          <line x1="16" y1="36" x2="164" y2="36" stroke={stroke} strokeWidth="2.5" />
          <polygon points="10,36 18,31 18,41" fill={stroke} />
          <polygon points="170,36 162,31 162,41" fill={stroke} />
          {previewTicks.map((t, i) => {
            const x = 32 + (i * 116) / Math.max(1, previewTicks.length - 1);
            return (
              <g key={i}>
                <line x1={x} y1="28" x2={x} y2="44" stroke={stroke} strokeWidth="2" />
                {t ? (
                  <text
                    x={x}
                    y="62"
                    textAnchor="middle"
                    fill={labelColor}
                    fontSize="13"
                    fontFamily="Spline Sans Mono, monospace"
                  >
                    {t}
                  </text>
                ) : (
                  <rect
                    x={x - 9}
                    y="50"
                    width="18"
                    height="15"
                    rx="2"
                    fill="none"
                    stroke={mutedStroke}
                    strokeWidth="1.5"
                    strokeDasharray="2 2"
                  />
                )}
              </g>
            );
          })}
        </svg>
      );
    }

    return (
      <svg viewBox="0 0 360 96" className="w-full h-full overflow-visible">
        <line x1={leftX - 10} y1={lineY} x2={rightX + 10} y2={lineY} stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        {cfg.showArrows !== false && (
          <>
            <polygon points={`${leftX - 18},${lineY} ${leftX - 8},${lineY - 6} ${leftX - 8},${lineY + 6}`} fill={stroke} />
            <polygon points={`${rightX + 18},${lineY} ${rightX + 8},${lineY - 6} ${rightX + 8},${lineY + 6}`} fill={stroke} />
          </>
        )}
        {ticks.map((label, idx) => {
          const x = count === 1 ? (leftX + rightX) / 2 : leftX + (idx * span) / (count - 1);
          const trimmed = label.trim();
          const isZero = trimmed === '0';
          const isMarked = trimmed !== '' && markedSet.has(trimmed);

          return (
            <g key={idx}>
              <line
                x1={x}
                y1={isZero ? lineY - 12 : lineY - 8}
                x2={x}
                y2={isZero ? lineY + 12 : lineY + 8}
                stroke={stroke}
                strokeWidth={isZero ? sw + 0.8 : Math.max(1.6, sw - 0.5)}
                strokeLinecap="round"
              />
              {isMarked && (
                <circle
                  cx={x}
                  cy={lineY}
                  r={5.5}
                  fill="#F59E0B"
                  stroke={isLightBoard ? '#FFFFFF' : '#0C0E13'}
                  strokeWidth="1.8"
                />
              )}
              {trimmed !== '' ? (
                <text
                  x={x}
                  y={lineY + 28}
                  textAnchor="middle"
                  fill={isZero ? stroke : labelColor}
                  fontWeight={isZero ? 700 : 500}
                  fontSize="13"
                  fontFamily="Spline Sans Mono, monospace"
                >
                  {trimmed}
                </text>
              ) : (
                <rect
                  x={x - 12}
                  y={lineY + 15}
                  width="24"
                  height="18"
                  rx="3"
                  fill={accentFill}
                  stroke={mutedStroke}
                  strokeWidth="1.2"
                  strokeDasharray="3 2"
                />
              )}
            </g>
          );
        })}
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 180 130" className="w-full h-full overflow-visible">
      {/* ---------------- 2D Geometric Shapes ---------------- */}
      {kind === 'rectangle' && (
        <rect x="14" y="16" width="152" height="98" rx="4" fill="none" stroke={stroke} strokeWidth={sw} />
      )}
      {kind === 'square' && (
        <rect x="35" y="10" width="110" height="110" rx="4" fill="none" stroke={stroke} strokeWidth={sw} />
      )}
      {kind === 'circle' && (
        <circle cx="90" cy="65" r="54" fill="none" stroke={stroke} strokeWidth={sw} />
      )}
      {kind === 'ellipse' && (
        <ellipse cx="90" cy="65" rx="76" ry="44" fill="none" stroke={stroke} strokeWidth={sw} />
      )}
      {kind === 'triangle' && (
        <polygon points="90,12 164,116 16,116" fill="none" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
      )}
      {kind === 'right-triangle' && (
        <>
          <polygon points="24,16 24,114 156,114" fill="none" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <polyline points="24,96 42,96 42,114" fill="none" stroke={stroke} strokeWidth={Math.max(1.5, sw - 0.6)} />
        </>
      )}
      {kind === 'parallelogram' && (
        <polygon points="46,18 166,18 134,112 14,112" fill="none" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
      )}
      {kind === 'rhombus' && (
        <polygon points="90,10 162,65 90,120 18,65" fill="none" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
      )}
      {kind === 'trapezium' && (
        <polygon points="48,20 132,20 166,110 14,110" fill="none" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
      )}
      {kind === 'pentagon' && (
        <polygon points="90,10 146,50 124,116 56,116 34,50" fill="none" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
      )}
      {kind === 'hexagon' && (
        <polygon points="90,10 142,37 142,93 90,120 38,93 38,37" fill="none" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
      )}
      {kind === 'angle-arc' && (
        <>
          <line x1="26" y1="104" x2="162" y2="104" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <line x1="26" y1="104" x2="132" y2="22" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <polygon points="166,104 154,98 154,110" fill={stroke} />
          <polygon points="136,19 123,22 130,32" fill={stroke} />
          <path d="M 68 104 A 42 42 0 0 0 58 79" fill="none" stroke="#F59E0B" strokeWidth={Math.max(1.8, sw - 0.4)} />
          {!compact && (
            <text x="76" y="92" fill={labelColor} fontSize="14" fontFamily="Spline Sans Mono, monospace">
              θ
            </text>
          )}
        </>
      )}

      {/* ---------------- 3D Shapes ---------------- */}
      {kind === 'cube' && (
        <>
          <rect x="34" y="42" width="76" height="76" fill={accentFill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <polygon points="34,42 66,14 142,14 110,42" fill="none" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <polygon points="110,42 142,14 142,90 110,118" fill="none" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <line x1="66" y1="14" x2="66" y2="90" stroke={mutedStroke} strokeWidth={1.6} strokeDasharray="4 4" />
          <line x1="34" y1="118" x2="66" y2="90" stroke={mutedStroke} strokeWidth={1.6} strokeDasharray="4 4" />
          <line x1="66" y1="90" x2="142" y2="90" stroke={mutedStroke} strokeWidth={1.6} strokeDasharray="4 4" />
        </>
      )}
      {kind === 'cuboid' && (
        <>
          <rect x="18" y="46" width="110" height="68" fill={accentFill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <polygon points="18,46 52,18 162,18 128,46" fill="none" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <polygon points="128,46 162,18 162,86 128,114" fill="none" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <line x1="52" y1="18" x2="52" y2="86" stroke={mutedStroke} strokeWidth={1.6} strokeDasharray="4 4" />
          <line x1="18" y1="114" x2="52" y2="86" stroke={mutedStroke} strokeWidth={1.6} strokeDasharray="4 4" />
          <line x1="52" y1="86" x2="162" y2="86" stroke={mutedStroke} strokeWidth={1.6} strokeDasharray="4 4" />
        </>
      )}
      {kind === 'cylinder' && (
        <>
          <ellipse cx="90" cy="26" rx="46" ry="15" fill={accentFill} stroke={stroke} strokeWidth={sw} />
          <line x1="44" y1="26" x2="44" y2="104" stroke={stroke} strokeWidth={sw} />
          <line x1="136" y1="26" x2="136" y2="104" stroke={stroke} strokeWidth={sw} />
          <path d="M 44 104 A 46 15 0 0 0 136 104" fill="none" stroke={stroke} strokeWidth={sw} />
          <path d="M 44 104 A 46 15 0 0 1 136 104" fill="none" stroke={mutedStroke} strokeWidth={1.6} strokeDasharray="4 4" />
        </>
      )}
      {kind === 'cone' && (
        <>
          <line x1="90" y1="12" x2="36" y2="104" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <line x1="90" y1="12" x2="144" y2="104" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <path d="M 36 104 A 54 15 0 0 0 144 104" fill="none" stroke={stroke} strokeWidth={sw} />
          <path d="M 36 104 A 54 15 0 0 1 144 104" fill="none" stroke={mutedStroke} strokeWidth={1.6} strokeDasharray="4 4" />
          <line x1="90" y1="12" x2="90" y2="104" stroke={mutedStroke} strokeWidth={1.4} strokeDasharray="4 4" />
        </>
      )}
      {kind === 'sphere' && (
        <>
          <circle cx="90" cy="65" r="52" fill={accentFill} stroke={stroke} strokeWidth={sw} />
          <path d="M 38 65 A 52 16 0 0 0 142 65" fill="none" stroke={stroke} strokeWidth={Math.max(1.6, sw - 0.5)} />
          <path d="M 38 65 A 52 16 0 0 1 142 65" fill="none" stroke={mutedStroke} strokeWidth={1.5} strokeDasharray="4 4" />
        </>
      )}
      {kind === 'square-pyramid' && (
        <>
          <polygon points="90,12 24,108 118,118" fill={accentFill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <polygon points="90,12 118,118 156,88" fill="none" stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <line x1="24" y1="108" x2="62" y2="80" stroke={mutedStroke} strokeWidth={1.5} strokeDasharray="4 4" />
          <line x1="62" y1="80" x2="156" y2="88" stroke={mutedStroke} strokeWidth={1.5} strokeDasharray="4 4" />
          <line x1="90" y1="12" x2="62" y2="80" stroke={mutedStroke} strokeWidth={1.5} strokeDasharray="4 4" />
        </>
      )}
      {kind === 'triangular-prism' && (
        <>
          <polygon points="22,108 58,28 94,108" fill={accentFill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          <line x1="58" y1="28" x2="128" y2="16" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <line x1="94" y1="108" x2="162" y2="96" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <line x1="128" y1="16" x2="162" y2="96" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <line x1="22" y1="108" x2="94" y2="96" stroke={mutedStroke} strokeWidth={1.5} strokeDasharray="4 4" />
          <line x1="128" y1="16" x2="94" y2="96" stroke={mutedStroke} strokeWidth={1.5} strokeDasharray="4 4" />
          <line x1="94" y1="96" x2="162" y2="96" stroke={mutedStroke} strokeWidth={1.5} strokeDasharray="4 4" />
        </>
      )}

      {/* ---------------- Coordinate Geometry, Graphs & Calculus ---------------- */}
      {kind === 'axes' && (
        <>
          <line x1="24" y1="110" x2="164" y2="110" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <line x1="24" y1="110" x2="24" y2="16" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <polygon points="170,110 158,104 158,116" fill={stroke} />
          <polygon points="24,10 18,22 30,22" fill={stroke} />
          {!compact && (
            <>
              <text x="166" y="125" fill={labelColor} fontSize="11" fontFamily="Spline Sans Mono, monospace">x</text>
              <text x="10" y="20" fill={labelColor} fontSize="11" fontFamily="Spline Sans Mono, monospace">y</text>
              <text x="12" y="124" fill={labelColor} fontSize="10" fontFamily="Spline Sans Mono, monospace">O</text>
            </>
          )}
        </>
      )}
      {kind === 'axes-4quad' && (
        <>
          <line x1="16" y1="65" x2="164" y2="65" stroke={stroke} strokeWidth={sw} />
          <line x1="90" y1="12" x2="90" y2="118" stroke={stroke} strokeWidth={sw} />
          <polygon points="170,65 160,60 160,70" fill={stroke} />
          <polygon points="10,65 20,60 20,70" fill={stroke} />
          <polygon points="90,6 85,16 95,16" fill={stroke} />
          <polygon points="90,124 85,114 95,114" fill={stroke} />
          {[38, 64, 116, 142].map((tx) => (
            <line key={tx} x1={tx} y1="61" x2={tx} y2="69" stroke={mutedStroke} strokeWidth="1.4" />
          ))}
          {[27, 46, 84, 103].map((ty) => (
            <line key={ty} x1="86" y1={ty} x2="94" y2={ty} stroke={mutedStroke} strokeWidth="1.4" />
          ))}
          {!compact && (
            <>
              <text x="162" y="80" fill={labelColor} fontSize="11" fontFamily="Spline Sans Mono, monospace">x</text>
              <text x="98" y="18" fill={labelColor} fontSize="11" fontFamily="Spline Sans Mono, monospace">y</text>
              <text x="77" y="79" fill={labelColor} fontSize="10" fontFamily="Spline Sans Mono, monospace">O</text>
            </>
          )}
        </>
      )}
      {kind === 'parabola' && (
        <>
          <line x1="20" y1="104" x2="160" y2="104" stroke={mutedStroke} strokeWidth="1.6" />
          <line x1="90" y1="12" x2="90" y2="118" stroke={mutedStroke} strokeWidth="1.6" />
          <path d="M 34 20 Q 90 186 146 20" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
        </>
      )}
      {kind === 'sine-wave' && (
        <>
          <line x1="16" y1="65" x2="164" y2="65" stroke={mutedStroke} strokeWidth="1.6" />
          <line x1="24" y1="14" x2="24" y2="116" stroke={mutedStroke} strokeWidth="1.6" />
          <path
            d="M 24 65 C 42 15, 62 15, 80 65 C 98 115, 118 115, 136 65 C 146 38, 155 28, 162 28"
            fill="none"
            stroke={stroke}
            strokeWidth={sw}
            strokeLinecap="round"
          />
        </>
      )}
      {kind === 'exponential' && (
        <>
          <line x1="20" y1="106" x2="162" y2="106" stroke={mutedStroke} strokeWidth="1.6" />
          <line x1="42" y1="14" x2="42" y2="118" stroke={mutedStroke} strokeWidth="1.6" />
          <path d="M 20 102 C 70 100, 108 88, 146 16" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <circle cx="42" cy="98" r="3.5" fill="#F59E0B" />
        </>
      )}
      {kind === 'tangent-slope' && (
        <>
          <line x1="20" y1="112" x2="162" y2="112" stroke={mutedStroke} strokeWidth="1.5" />
          <line x1="28" y1="14" x2="28" y2="118" stroke={mutedStroke} strokeWidth="1.5" />
          <path d="M 34 102 Q 86 92 146 20" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <line x1="44" y1="106" x2="152" y2="38" stroke="#D2BBFF" strokeWidth={Math.max(1.8, sw - 0.3)} strokeDasharray="5 3" />
          <polyline points="80,84 120,84 120,58" fill="none" stroke="#F59E0B" strokeWidth="1.6" />
          <circle cx="96" cy="73" r="4" fill="#F59E0B" />
          {!compact && (
            <>
              <text x="125" y="75" fill="#F59E0B" fontSize="10" fontFamily="Spline Sans Mono, monospace">Δy</text>
              <text x="95" y="96" fill="#F59E0B" fontSize="10" fontFamily="Spline Sans Mono, monospace">Δx</text>
            </>
          )}
        </>
      )}
      {kind === 'area-integral' && (
        <>
          <path d="M 48 110 L 48 64 C 72 34, 102 28, 134 52 L 134 110 Z" fill={accentFill} />
          <line x1="20" y1="110" x2="164" y2="110" stroke={mutedStroke} strokeWidth="1.6" />
          <line x1="28" y1="14" x2="28" y2="118" stroke={mutedStroke} strokeWidth="1.6" />
          <path d="M 32 82 C 62 32, 104 22, 152 64" fill="none" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <line x1="48" y1="64" x2="48" y2="110" stroke={stroke} strokeWidth="1.6" strokeDasharray="3 3" />
          <line x1="134" y1="52" x2="134" y2="110" stroke={stroke} strokeWidth="1.6" strokeDasharray="3 3" />
          {!compact && (
            <>
              <text x="44" y="124" fill={labelColor} fontSize="11" fontFamily="Spline Sans Mono, monospace">a</text>
              <text x="130" y="124" fill={labelColor} fontSize="11" fontFamily="Spline Sans Mono, monospace">b</text>
            </>
          )}
        </>
      )}
      {kind === 'arrow' && (
        <>
          <line x1="16" y1="65" x2="150" y2="65" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <polygon points="168,65 144,52 144,78" fill={stroke} />
        </>
      )}

      {/* ---------------- Set Theory, Logic & Data Representation ---------------- */}
      {kind === 'venn-2' && (
        <>
          <rect x="10" y="10" width="160" height="110" rx="6" fill="none" stroke={mutedStroke} strokeWidth="1.6" />
          <circle cx="68" cy="68" r="38" fill={accentFill} stroke={stroke} strokeWidth={sw} />
          <circle cx="112" cy="68" r="38" fill={secondaryFill} stroke="#D2BBFF" strokeWidth={sw} />
          {!compact && (
            <>
              <text x="18" y="26" fill={labelColor} fontSize="11" fontFamily="Spline Sans Mono, monospace">U</text>
              <text x="48" y="72" fill={labelColor} fontSize="13" fontFamily="Spline Sans Mono, monospace">A</text>
              <text x="124" y="72" fill={labelColor} fontSize="13" fontFamily="Spline Sans Mono, monospace">B</text>
            </>
          )}
        </>
      )}
      {kind === 'venn-3' && (
        <>
          <circle cx="90" cy="46" r="34" fill={accentFill} stroke={stroke} strokeWidth={sw} />
          <circle cx="66" cy="84" r="34" fill={secondaryFill} stroke="#D2BBFF" strokeWidth={sw} />
          <circle cx="114" cy="84" r="34" fill={tertiaryFill} stroke="#10B981" strokeWidth={sw} />
          {!compact && (
            <>
              <text x="86" y="34" fill={labelColor} fontSize="12" fontFamily="Spline Sans Mono, monospace">A</text>
              <text x="48" y="94" fill={labelColor} fontSize="12" fontFamily="Spline Sans Mono, monospace">B</text>
              <text x="124" y="94" fill={labelColor} fontSize="12" fontFamily="Spline Sans Mono, monospace">C</text>
            </>
          )}
        </>
      )}
      {kind === 'bar-chart' && (
        <>
          <line x1="24" y1="112" x2="164" y2="112" stroke={stroke} strokeWidth="2" />
          <line x1="24" y1="112" x2="24" y2="16" stroke={stroke} strokeWidth="2" />
          <rect x="38" y="68" width="22" height="44" rx="2" fill={accentFill} stroke={stroke} strokeWidth="2" />
          <rect x="72" y="34" width="22" height="78" rx="2" fill={secondaryFill} stroke="#D2BBFF" strokeWidth="2" />
          <rect x="106" y="52" width="22" height="60" rx="2" fill={tertiaryFill} stroke="#10B981" strokeWidth="2" />
          <rect x="140" y="24" width="22" height="88" rx="2" fill={accentFill} stroke="#F59E0B" strokeWidth="2" />
        </>
      )}
      {kind === 'pie-chart' && (
        <>
          <circle cx="90" cy="65" r="50" fill={accentFill} stroke={stroke} strokeWidth={sw} />
          <path d="M 90 65 L 90 15 A 50 50 0 0 1 138 78 Z" fill={secondaryFill} stroke={stroke} strokeWidth="1.8" />
          <path d="M 90 65 L 138 78 A 50 50 0 0 1 65 108 Z" fill={tertiaryFill} stroke={stroke} strokeWidth="1.8" />
          <line x1="90" y1="65" x2="45" y2="42" stroke={stroke} strokeWidth="1.8" />
        </>
      )}
      {kind === 'histogram' && (
        <>
          <line x1="24" y1="112" x2="164" y2="112" stroke={stroke} strokeWidth="2" />
          <line x1="24" y1="112" x2="24" y2="16" stroke={stroke} strokeWidth="2" />
          <rect x="30" y="84" width="26" height="28" fill={accentFill} stroke={stroke} strokeWidth="1.8" />
          <rect x="56" y="52" width="26" height="60" fill={accentFill} stroke={stroke} strokeWidth="1.8" />
          <rect x="82" y="24" width="26" height="88" fill={secondaryFill} stroke={stroke} strokeWidth="1.8" />
          <rect x="108" y="42" width="26" height="70" fill={accentFill} stroke={stroke} strokeWidth="1.8" />
          <rect x="134" y="76" width="26" height="36" fill={accentFill} stroke={stroke} strokeWidth="1.8" />
        </>
      )}
      {kind === 'box-plot' && (
        <>
          <line x1="20" y1="104" x2="160" y2="104" stroke={mutedStroke} strokeWidth="1.5" />
          <line x1="26" y1="54" x2="58" y2="54" stroke={stroke} strokeWidth={sw} />
          <line x1="122" y1="54" x2="154" y2="54" stroke={stroke} strokeWidth={sw} />
          <line x1="26" y1="40" x2="26" y2="68" stroke={stroke} strokeWidth={sw} />
          <line x1="154" y1="40" x2="154" y2="68" stroke={stroke} strokeWidth={sw} />
          <rect x="58" y="34" width="64" height="40" fill={accentFill} stroke={stroke} strokeWidth={sw} />
          <line x1="94" y1="34" x2="94" y2="74" stroke="#F59E0B" strokeWidth={sw + 0.6} />
        </>
      )}
      {kind === 'flowchart-decision' && (
        <>
          <polygon points="90,14 162,65 90,116 18,65" fill={accentFill} stroke={stroke} strokeWidth={sw} strokeLinejoin="round" />
          {!compact && (
            <text x="90" y="69" textAnchor="middle" fill={labelColor} fontSize="13" fontFamily="Spline Sans Mono, monospace">
              If ?
            </text>
          )}
        </>
      )}
      {kind === 'mapping-diagram' && (
        <>
          <ellipse cx="46" cy="65" rx="28" ry="48" fill={accentFill} stroke={stroke} strokeWidth={sw} />
          <ellipse cx="134" cy="65" rx="28" ry="48" fill={secondaryFill} stroke="#D2BBFF" strokeWidth={sw} />
          {[42, 65, 88].map((y, idx) => (
            <g key={y}>
              <circle cx="46" cy={y} r="3" fill={stroke} />
              <circle cx="134" cy={y} r="3" fill="#D2BBFF" />
              <line
                x1="50"
                y1={y}
                x2="126"
                y2={idx === 1 ? 88 : idx === 2 ? 65 : 42}
                stroke={mutedStroke}
                strokeWidth="1.6"
              />
            </g>
          ))}
          {!compact && (
            <>
              <text x="46" y="13" textAnchor="middle" fill={labelColor} fontSize="11" fontFamily="Spline Sans Mono, monospace">X</text>
              <text x="134" y="13" textAnchor="middle" fill={labelColor} fontSize="11" fontFamily="Spline Sans Mono, monospace">Y</text>
            </>
          )}
        </>
      )}

      {/* ---------------- Helpful Mathematical Annotations ---------------- */}
      {kind === 'brace-curly' && (
        <path
          d="M 116 12 C 92 12, 92 26, 92 42 C 92 56, 82 65, 64 65 C 82 65, 92 74, 92 88 C 92 104, 92 118, 116 118"
          fill="none"
          stroke={stroke}
          strokeWidth={sw + 0.6}
          strokeLinecap="round"
        />
      )}
      {kind === 'callout-bracket' && (
        <>
          <line x1="20" y1="40" x2="20" y2="86" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <line x1="160" y1="40" x2="160" y2="86" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <line x1="26" y1="63" x2="154" y2="63" stroke={stroke} strokeWidth={sw} />
          <polygon points="20,63 32,57 32,69" fill={stroke} />
          <polygon points="160,63 148,57 148,69" fill={stroke} />
        </>
      )}
      {kind === 'parallel-lines' && (
        <>
          <line x1="18" y1="44" x2="162" y2="44" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <line x1="18" y1="88" x2="162" y2="88" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <line x1="48" y1="116" x2="132" y2="16" stroke="#D2BBFF" strokeWidth={sw} strokeLinecap="round" />
          <polyline points="82,38 92,44 82,50" fill="none" stroke={stroke} strokeWidth="2" />
          <polyline points="82,82 92,88 82,94" fill="none" stroke={stroke} strokeWidth="2" />
        </>
      )}
      {kind === 'perpendicular' && (
        <>
          <line x1="20" y1="106" x2="160" y2="106" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <line x1="90" y1="18" x2="90" y2="106" stroke={stroke} strokeWidth={sw} strokeLinecap="round" />
          <polyline points="90,86 110,86 110,106" fill="none" stroke="#F59E0B" strokeWidth="2" />
        </>
      )}
      {kind === 'fraction-bar' && (
        <>
          <rect x="16" y="44" width="37" height="42" fill={accentFill} stroke={stroke} strokeWidth={sw} />
          <rect x="53" y="44" width="37" height="42" fill={accentFill} stroke={stroke} strokeWidth={sw} />
          <rect x="90" y="44" width="37" height="42" fill={accentFill} stroke={stroke} strokeWidth={sw} />
          <rect x="127" y="44" width="37" height="42" fill="none" stroke={stroke} strokeWidth={sw} />
          {!compact && (
            <text x="90" y="30" textAnchor="middle" fill={labelColor} fontSize="13" fontFamily="Spline Sans Mono, monospace">
              3 / 4
            </text>
          )}
        </>
      )}
    </svg>
  );
}
