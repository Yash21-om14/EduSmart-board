import type { NumberLineConfig, ShapeKind } from '../types/whiteboard';

export type ShapeCategoryId =
  | '2d'
  | '3d'
  | 'graphs'
  | 'number-lines'
  | 'sets-data'
  | 'annotations';

export interface ShapeCatalogItem {
  kind: ShapeKind;
  label: string;
  category: ShapeCategoryId;
  defaultWidth: number;
  defaultHeight: number;
  defaultNumberLineConfig?: NumberLineConfig;
}

export const SHAPE_CATEGORIES: { id: ShapeCategoryId; label: string; icon: string }[] = [
  { id: '2d', label: '2D Shapes', icon: 'pentagon' },
  { id: '3d', label: '3D Solids', icon: 'deployed_code' },
  { id: 'graphs', label: 'Graphs & Calc', icon: 'ssid_chart' },
  { id: 'number-lines', label: 'Number Lines', icon: 'linear_scale' },
  { id: 'sets-data', label: 'Sets & Data', icon: 'donut_large' },
  { id: 'annotations', label: 'Annotations', icon: 'functions' },
];

export const SHAPE_CATALOG: ShapeCatalogItem[] = [
  // 2D Geometric Shapes
  { kind: 'rectangle', label: 'Rectangle', category: '2d', defaultWidth: 180, defaultHeight: 120 },
  { kind: 'square', label: 'Square', category: '2d', defaultWidth: 140, defaultHeight: 140 },
  { kind: 'circle', label: 'Circle', category: '2d', defaultWidth: 140, defaultHeight: 140 },
  { kind: 'ellipse', label: 'Ellipse', category: '2d', defaultWidth: 180, defaultHeight: 120 },
  { kind: 'triangle', label: 'Triangle', category: '2d', defaultWidth: 170, defaultHeight: 130 },
  { kind: 'right-triangle', label: 'Right Triangle', category: '2d', defaultWidth: 170, defaultHeight: 130 },
  { kind: 'parallelogram', label: 'Parallelogram', category: '2d', defaultWidth: 190, defaultHeight: 120 },
  { kind: 'rhombus', label: 'Rhombus', category: '2d', defaultWidth: 160, defaultHeight: 130 },
  { kind: 'trapezium', label: 'Trapezium', category: '2d', defaultWidth: 190, defaultHeight: 120 },
  { kind: 'pentagon', label: 'Pentagon', category: '2d', defaultWidth: 150, defaultHeight: 140 },
  { kind: 'hexagon', label: 'Hexagon', category: '2d', defaultWidth: 160, defaultHeight: 140 },
  { kind: 'angle-arc', label: 'Angle (θ)', category: '2d', defaultWidth: 160, defaultHeight: 120 },

  // 3D Shapes
  { kind: 'cube', label: 'Cube', category: '3d', defaultWidth: 160, defaultHeight: 150 },
  { kind: 'cuboid', label: 'Cuboid', category: '3d', defaultWidth: 200, defaultHeight: 140 },
  { kind: 'cylinder', label: 'Cylinder', category: '3d', defaultWidth: 140, defaultHeight: 160 },
  { kind: 'cone', label: 'Cone', category: '3d', defaultWidth: 150, defaultHeight: 160 },
  { kind: 'sphere', label: 'Sphere', category: '3d', defaultWidth: 150, defaultHeight: 150 },
  { kind: 'square-pyramid', label: 'Pyramid', category: '3d', defaultWidth: 160, defaultHeight: 155 },
  { kind: 'triangular-prism', label: 'Triangular Prism', category: '3d', defaultWidth: 190, defaultHeight: 140 },

  // Coordinate Geometry, Graphs & Calculus
  { kind: 'axes', label: '1st Quad Axes', category: 'graphs', defaultWidth: 220, defaultHeight: 160 },
  { kind: 'axes-4quad', label: '4-Quad Plane', category: 'graphs', defaultWidth: 220, defaultHeight: 180 },
  { kind: 'parabola', label: 'Parabola y=x²', category: 'graphs', defaultWidth: 220, defaultHeight: 170 },
  { kind: 'sine-wave', label: 'Sine Wave', category: 'graphs', defaultWidth: 240, defaultHeight: 150 },
  { kind: 'exponential', label: 'Exponential eˣ', category: 'graphs', defaultWidth: 220, defaultHeight: 160 },
  { kind: 'tangent-slope', label: 'Tangent & Slope', category: 'graphs', defaultWidth: 230, defaultHeight: 165 },
  { kind: 'area-integral', label: 'Integral Area ∫', category: 'graphs', defaultWidth: 230, defaultHeight: 165 },
  { kind: 'arrow', label: 'Vector Arrow', category: 'graphs', defaultWidth: 180, defaultHeight: 90 },

  // Number Lines
  {
    kind: 'number-line-pos',
    label: 'Positive (+ve)',
    category: 'number-lines',
    defaultWidth: 380,
    defaultHeight: 92,
    defaultNumberLineConfig: {
      variant: 'positive',
      ticks: ['0', '1', '2', '3', '4', '5', '6', '7', '8'],
      markedTicks: [],
      showArrows: true,
    },
  },
  {
    kind: 'number-line-neg',
    label: 'Negative (-ve)',
    category: 'number-lines',
    defaultWidth: 380,
    defaultHeight: 92,
    defaultNumberLineConfig: {
      variant: 'negative',
      ticks: ['-8', '-7', '-6', '-5', '-4', '-3', '-2', '-1', '0'],
      markedTicks: [],
      showArrows: true,
    },
  },
  {
    kind: 'number-line-int',
    label: 'Integer Line',
    category: 'number-lines',
    defaultWidth: 420,
    defaultHeight: 92,
    defaultNumberLineConfig: {
      variant: 'integer',
      ticks: ['-5', '-4', '-3', '-2', '-1', '0', '1', '2', '3', '4', '5'],
      markedTicks: ['0'],
      showArrows: true,
    },
  },
  {
    kind: 'number-line-blank',
    label: 'Blank (Editable)',
    category: 'number-lines',
    defaultWidth: 380,
    defaultHeight: 92,
    defaultNumberLineConfig: {
      variant: 'blank',
      ticks: ['', '', '', '', '', '', '', '', ''],
      markedTicks: [],
      showArrows: true,
    },
  },

  // Set Theory, Logic & Data Representation
  { kind: 'venn-2', label: '2-Set Venn', category: 'sets-data', defaultWidth: 240, defaultHeight: 160 },
  { kind: 'venn-3', label: '3-Set Venn', category: 'sets-data', defaultWidth: 230, defaultHeight: 180 },
  { kind: 'bar-chart', label: 'Bar Chart', category: 'sets-data', defaultWidth: 230, defaultHeight: 160 },
  { kind: 'pie-chart', label: 'Pie Chart', category: 'sets-data', defaultWidth: 170, defaultHeight: 160 },
  { kind: 'histogram', label: 'Histogram', category: 'sets-data', defaultWidth: 230, defaultHeight: 160 },
  { kind: 'box-plot', label: 'Box Plot', category: 'sets-data', defaultWidth: 250, defaultHeight: 120 },
  { kind: 'flowchart-decision', label: 'Logic Decision', category: 'sets-data', defaultWidth: 180, defaultHeight: 130 },
  { kind: 'mapping-diagram', label: 'Function Map', category: 'sets-data', defaultWidth: 240, defaultHeight: 155 },

  // Helpful Mathematical Annotations
  { kind: 'brace-curly', label: 'Curly Brace {', category: 'annotations', defaultWidth: 90, defaultHeight: 150 },
  { kind: 'callout-bracket', label: 'Measure Span', category: 'annotations', defaultWidth: 220, defaultHeight: 80 },
  { kind: 'parallel-lines', label: 'Parallel & ∠', category: 'annotations', defaultWidth: 210, defaultHeight: 140 },
  { kind: 'perpendicular', label: 'Perpendicular ⊥', category: 'annotations', defaultWidth: 170, defaultHeight: 130 },
  { kind: 'fraction-bar', label: 'Fraction Strip', category: 'annotations', defaultWidth: 240, defaultHeight: 84 },
];

export function getShapeMeta(kind: ShapeKind): ShapeCatalogItem {
  return SHAPE_CATALOG.find((item) => item.kind === kind) || SHAPE_CATALOG[0];
}

export function isNumberLineKind(kind?: ShapeKind): boolean {
  return (
    kind === 'number-line-pos' ||
    kind === 'number-line-neg' ||
    kind === 'number-line-int' ||
    kind === 'number-line-blank'
  );
}

export const MATH_ANNOTATION_SYMBOLS: { symbol: string; title: string }[] = [
  { symbol: '±', title: 'Plus-minus' },
  { symbol: '×', title: 'Multiply' },
  { symbol: '÷', title: 'Divide' },
  { symbol: '≠', title: 'Not equal' },
  { symbol: '≈', title: 'Approximately' },
  { symbol: '≤', title: 'Less than or equal' },
  { symbol: '≥', title: 'Greater than or equal' },
  { symbol: '∞', title: 'Infinity' },
  { symbol: '√', title: 'Square root' },
  { symbol: 'π', title: 'Pi' },
  { symbol: 'θ', title: 'Theta' },
  { symbol: 'α', title: 'Alpha' },
  { symbol: 'β', title: 'Beta' },
  { symbol: 'Δ', title: 'Delta' },
  { symbol: '∑', title: 'Summation' },
  { symbol: '∫', title: 'Integral' },
  { symbol: '∂', title: 'Partial derivative' },
  { symbol: '∇', title: 'Nabla / Gradient' },
  { symbol: '∈', title: 'Element of' },
  { symbol: '∉', title: 'Not element of' },
  { symbol: '⊂', title: 'Proper subset' },
  { symbol: '⊆', title: 'Subset or equal' },
  { symbol: '∪', title: 'Union' },
  { symbol: '∩', title: 'Intersection' },
  { symbol: '∅', title: 'Empty set' },
  { symbol: '∀', title: 'For all' },
  { symbol: '∃', title: 'There exists' },
  { symbol: '⇒', title: 'Implies' },
  { symbol: '⇔', title: 'If and only if' },
  { symbol: '∧', title: 'Logical AND' },
  { symbol: '∨', title: 'Logical OR' },
  { symbol: '¬', title: 'Logical NOT' },
  { symbol: '∴', title: 'Therefore' },
  { symbol: '∵', title: 'Because' },
  { symbol: '∠', title: 'Angle' },
  { symbol: '△', title: 'Triangle' },
  { symbol: '⊥', title: 'Perpendicular' },
  { symbol: '∥', title: 'Parallel' },
  { symbol: '°', title: 'Degree' },
  { symbol: '→', title: 'Maps to' },
];
