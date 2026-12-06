export type ToolType =
  | 'select'
  | 'pen'
  | 'pencil'
  | 'highlighter'
  | 'eraser'
  | 'text'
  | 'shapes'
  | 'sticky'
  | 'image'
  | 'equation'
  | 'hand';

export type EraserMode = 'drag' | 'stroke';

export type ShapeKind =
  // 2D Geometric Shapes
  | 'rectangle'
  | 'square'
  | 'circle'
  | 'ellipse'
  | 'triangle'
  | 'right-triangle'
  | 'parallelogram'
  | 'rhombus'
  | 'trapezium'
  | 'pentagon'
  | 'hexagon'
  | 'angle-arc'
  // 3D Shapes
  | 'cube'
  | 'cuboid'
  | 'cylinder'
  | 'cone'
  | 'sphere'
  | 'square-pyramid'
  | 'triangular-prism'
  // Coordinate Geometry, Graphs & Calculus
  | 'axes'
  | 'axes-4quad'
  | 'parabola'
  | 'sine-wave'
  | 'exponential'
  | 'tangent-slope'
  | 'area-integral'
  | 'arrow'
  // Number Lines
  | 'number-line-pos'
  | 'number-line-neg'
  | 'number-line-int'
  | 'number-line-blank'
  // Set Theory, Logic & Data Representation
  | 'venn-2'
  | 'venn-3'
  | 'bar-chart'
  | 'pie-chart'
  | 'histogram'
  | 'box-plot'
  | 'flowchart-decision'
  | 'mapping-diagram'
  // Mathematical Annotations
  | 'brace-curly'
  | 'callout-bracket'
  | 'parallel-lines'
  | 'perpendicular'
  | 'fraction-bar';

export interface NumberLineConfig {
  variant: 'positive' | 'negative' | 'integer' | 'blank';
  ticks: string[];
  markedTicks: string[];
  showArrows: boolean;
}

export type BoardSurface = 'dark' | 'whiteboard' | 'blackboard' | 'greenboard';

export type PagePattern = 'dots' | 'four-ruled' | 'math-grid' | 'double-ruled';

export type DiagramKind = 'projectile' | 'decomposition' | 'optimal_angle' | 'cliff_launch';

export interface StrokePoint {
  x: number;
  y: number;
}

export interface StrokePath {
  id: string;
  tool: 'pen' | 'pencil' | 'highlighter' | 'eraser';
  color: string;
  size: number;
  points: StrokePoint[];
}

export interface BoardElement {
  id: string;
  name: string;
  type: 'header' | 'sticky' | 'diagram' | 'equation' | 'text' | 'shape' | 'image' | 'alphabet3d';
  x: number;
  y: number;
  width: number;
  height?: number;
  rotation?: number;
  flipX?: boolean;
  flipY?: boolean;
  visible: boolean;
  locked: boolean;
  color?: string;
  bold?: boolean;
  italic?: boolean;
  mono?: boolean;
  align?: 'left' | 'center';
  // Header fields
  kicker?: string;
  title?: string;
  // Text / Sticky / Equation fields
  text?: string;
  formula?: string;
  // Diagram fields
  diagramKind?: DiagramKind;
  // Shape fields
  shapeKind?: ShapeKind;
  strokeWidth?: number;
  numberLineConfig?: NumberLineConfig;
  // Image fields
  src?: string;
  alt?: string;
  // 3D Alphabet Picture card fields
  alphabetId?: string;
}

export interface BoardPage {
  id: string;
  title: string;
  pattern?: PagePattern;
  elements: BoardElement[];
  strokes: StrokePath[];
  inkVisible: boolean;
}

export interface BoardDocument {
  id: string;
  title: string;
  subject: string;
  updatedAt: string;
  surface: BoardSurface;
  pages: BoardPage[];
}

export interface AiChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  insertableType?: 'none' | 'equation' | 'sticky';
  insertableContent?: string;
}

export const DEFAULT_TEXT_PLACEHOLDER = 'Double-click to edit text';
export const DEFAULT_STICKY_PLACEHOLDER = 'Double-click to edit note...';

export function isDefaultPlaceholderText(text?: string): boolean {
  if (!text) return false;
  const trimmed = text.trim();
  return (
    trimmed === DEFAULT_TEXT_PLACEHOLDER ||
    trimmed === DEFAULT_STICKY_PLACEHOLDER ||
    trimmed.toLowerCase() === 'double-click to write text'
  );
}

export function normalizeAngle(deg: number): number {
  const rounded = Math.round(deg);
  return ((rounded % 360) + 360) % 360;
}


