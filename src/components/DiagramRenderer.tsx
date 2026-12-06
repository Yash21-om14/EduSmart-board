import type { BoardSurface, DiagramKind } from '../types/whiteboard';

interface DiagramRendererProps {
  kind: DiagramKind;
  surface: BoardSurface;
}

export function DiagramRenderer({ kind, surface }: DiagramRendererProps) {
  const isLightBoard = surface === 'whiteboard';
  const axisColor = isLightBoard ? '#7B7487' : '#958DA1';
  const labelColor = isLightBoard ? '#1A1B21' : '#CCC3D8';
  const curvePrimary = isLightBoard ? '#005766' : '#4CD7F6';
  const vectorPurple = isLightBoard ? '#630ED4' : '#D2BBFF';
  const markerBlue = isLightBoard ? '#0051D5' : '#B4C5FF';
  const nodeFill = isLightBoard ? '#7C3AED' : '#7C3AED';
  const nodeStroke = isLightBoard ? '#FFFFFF' : '#EDE0FF';
  const cardBg = isLightBoard
    ? 'bg-light-surface-container-low/90 border-light-outline-variant'
    : 'bg-dark-surface-container-low/80 border-dark-outline-variant';

  if (kind === 'decomposition') {
    return (
      <div className={`p-gutter-md rounded-md border ${cardBg}`}>
        <svg viewBox="0 0 680 260" className="w-full h-auto" aria-label="Velocity vector decomposition diagram">
          <line x1="64" y1="220" x2="620" y2="220" stroke={axisColor} strokeWidth="1.5" />
          <line x1="64" y1="220" x2="64" y2="28" stroke={axisColor} strokeWidth="1.5" />
          <text x="628" y="224" fill={labelColor} fontSize="12" fontFamily="Spline Sans Mono">x</text>
          <text x="54" y="20" fill={labelColor} fontSize="12" fontFamily="Spline Sans Mono">y</text>

          {/* Horizontal component v_x */}
          <line x1="64" y1="220" x2="320" y2="220" stroke={curvePrimary} strokeWidth="3" />
          <polygon points="326,220 314,214 314,226" fill={curvePrimary} />
          <text x="160" y="242" fill={curvePrimary} fontSize="13" fontFamily="Spline Sans Mono">v_x = v₀ cos(θ)</text>

          {/* Vertical component v_y */}
          <line x1="64" y1="220" x2="64" y2="74" stroke={markerBlue} strokeWidth="3" />
          <polygon points="64,68 58,80 70,80" fill={markerBlue} />
          <text x="78" y="130" fill={markerBlue} fontSize="13" fontFamily="Spline Sans Mono">v_y = v₀ sin(θ)</text>

          {/* Dashed projections */}
          <line x1="320" y1="74" x2="320" y2="220" stroke={axisColor} strokeWidth="1.25" strokeDasharray="5 5" />
          <line x1="64" y1="74" x2="320" y2="74" stroke={axisColor} strokeWidth="1.25" strokeDasharray="5 5" />

          {/* Resultant velocity vector */}
          <line x1="64" y1="220" x2="316" y2="76" stroke={vectorPurple} strokeWidth="3" />
          <polygon points="322,72 308,74 314,84" fill={vectorPurple} />
          <text x="205" y="128" fill={vectorPurple} fontSize="14" fontFamily="Spline Sans Mono">v₀ = 24 m/s</text>

          {/* Angle arc */}
          <path d="M 122 220 A 58 58 0 0 0 114 191" fill="none" stroke={vectorPurple} strokeWidth="1.8" />
          <text x="132" y="204" fill={vectorPurple} fontSize="12" fontFamily="Spline Sans Mono">θ = 38°</text>

          {/* Summary Box */}
          <rect x="415" y="54" width="210" height="106" rx="6" fill={isLightBoard ? '#EDEDF5' : '#1E2025'} stroke={axisColor} strokeOpacity="0.45" />
          <text x="432" y="82" fill={curvePrimary} fontSize="12" fontFamily="Spline Sans Mono">v_x = 18.91 m/s</text>
          <text x="432" y="108" fill={markerBlue} fontSize="12" fontFamily="Spline Sans Mono">v_y0 = 14.78 m/s</text>
          <text x="432" y="134" fill={labelColor} fontSize="12" fontFamily="Spline Sans Mono">a_y = −9.81 m/s²</text>
        </svg>
      </div>
    );
  }

  if (kind === 'optimal_angle') {
    return (
      <div className={`p-gutter-md rounded-md border ${cardBg}`}>
        <svg viewBox="0 0 680 260" className="w-full h-auto" aria-label="Optimal launch angle trajectory family diagram">
          <line x1="48" y1="220" x2="640" y2="220" stroke={axisColor} strokeWidth="1.5" />
          <line x1="48" y1="220" x2="48" y2="24" stroke={axisColor} strokeWidth="1.5" />
          <text x="646" y="224" fill={labelColor} fontSize="12" fontFamily="Spline Sans Mono">x (m)</text>
          <text x="36" y="16" fill={labelColor} fontSize="12" fontFamily="Spline Sans Mono">y (m)</text>

          {/* 30 deg */}
          <path d="M 48 220 Q 270 110 492 220" fill="none" stroke={markerBlue} strokeWidth="2" strokeDasharray="6 4" />
          <text x="246" y="150" fill={markerBlue} fontSize="12" fontFamily="Spline Sans Mono">θ = 30°</text>

          {/* 45 deg (max range) */}
          <path d="M 48 220 Q 334 -10 620 220" fill="none" stroke={curvePrimary} strokeWidth="3" strokeLinecap="round" />
          <text x="322" y="92" fill={curvePrimary} fontSize="12" fontFamily="Spline Sans Mono">θ = 45° (R_max)</text>

          {/* 60 deg */}
          <path d="M 48 220 Q 270 -50 492 220" fill="none" stroke={vectorPurple} strokeWidth="2" />
          <text x="192" y="68" fill={vectorPurple} fontSize="12" fontFamily="Spline Sans Mono">θ = 60°</text>

          <circle cx="492" cy="220" r="4.5" fill={vectorPurple} />
          <circle cx="620" cy="220" r="4.5" fill={curvePrimary} />
          <text x="466" y="242" fill={labelColor} fontSize="11" fontFamily="Spline Sans Mono">50.8 m</text>
          <text x="594" y="242" fill={curvePrimary} fontSize="11" fontFamily="Spline Sans Mono">58.7 m</text>
        </svg>
      </div>
    );
  }

  if (kind === 'cliff_launch') {
    return (
      <div className={`p-gutter-md rounded-md border ${cardBg}`}>
        <svg viewBox="0 0 680 260" className="w-full h-auto" aria-label="Elevated cliff launch diagram">
          <line x1="48" y1="220" x2="640" y2="220" stroke={axisColor} strokeWidth="1.5" />
          <line x1="48" y1="220" x2="48" y2="24" stroke={axisColor} strokeWidth="1.5" />

          {/* Cliff block */}
          <rect x="48" y="88" width="110" height="132" fill={isLightBoard ? '#E2E2E9' : '#282A2F'} stroke={axisColor} strokeWidth="1.5" />
          <text x="68" y="160" fill={labelColor} fontSize="12" fontFamily="Spline Sans Mono">h₀ = 45 m</text>

          {/* Horizontal launch vector */}
          <line x1="158" y1="88" x2="260" y2="88" stroke={vectorPurple} strokeWidth="2.5" />
          <polygon points="266,88 254,83 254,93" fill={vectorPurple} />
          <text x="172" y="74" fill={vectorPurple} fontSize="12" fontFamily="Spline Sans Mono">v₀ = 18 m/s</text>

          {/* Parabolic drop */}
          <path d="M 158 88 Q 370 92 520 220" fill="none" stroke={curvePrimary} strokeWidth="3" strokeLinecap="round" />
          <circle cx="520" cy="220" r="5" fill={nodeFill} stroke={nodeStroke} strokeWidth="2" />
          <text x="500" y="242" fill={curvePrimary} fontSize="12" fontFamily="Spline Sans Mono">Impact (x_f)</text>
        </svg>
      </div>
    );
  }

  // Default: 'projectile' — faithful match to Digital_Whiteboard_Workspace.html
  return (
    <div className={`p-gutter-md rounded-md border ${cardBg}`}>
      <svg viewBox="0 0 680 260" className="w-full h-auto" aria-label="Projectile motion trajectory diagram">
        {/* Axes */}
        <line x1="48" y1="220" x2="640" y2="220" stroke={axisColor} strokeWidth="1.5" />
        <line x1="48" y1="220" x2="48" y2="24" stroke={axisColor} strokeWidth="1.5" />
        <text x="646" y="224" fill={labelColor} fontSize="12" fontFamily="Spline Sans Mono">x (m)</text>
        <text x="36" y="16" fill={labelColor} fontSize="12" fontFamily="Spline Sans Mono">y (m)</text>

        {/* Parabolic Curve */}
        <path d="M 48 220 Q 330 -20 612 220" fill="none" stroke={curvePrimary} strokeWidth="3" strokeLinecap="round" />

        {/* Initial Velocity Vector */}
        <line x1="48" y1="220" x2="145" y2="112" stroke={vectorPurple} strokeWidth="2.5" />
        <polygon points="148,108 137,113 144,120" fill={vectorPurple} />
        <text x="108" y="128" fill={vectorPurple} fontSize="13" fontFamily="Spline Sans Mono">v₀ = 24 m/s</text>

        {/* Max Height Marker */}
        <line x1="330" y1="100" x2="330" y2="220" stroke={markerBlue} strokeWidth="1.5" strokeDasharray="5 5" />
        <circle cx="330" cy="100" r="5" fill={nodeFill} stroke={nodeStroke} strokeWidth="2" />
        <text x="342" y="106" fill={markerBlue} fontSize="12" fontFamily="Spline Sans Mono">H_max (v_y = 0)</text>

        {/* Range Marker */}
        <circle cx="612" cy="220" r="4.5" fill={curvePrimary} />
        <text x="580" y="242" fill={curvePrimary} fontSize="12" fontFamily="Spline Sans Mono">R = 58.7 m</text>
      </svg>
    </div>
  );
}
