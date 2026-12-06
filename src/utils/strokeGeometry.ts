import type { BoardElement, StrokePath, StrokePoint } from '../types/whiteboard';

export interface LogicalRect {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export type ElementRectMap = Record<string, LogicalRect>;

export function normalizeRect(a: StrokePoint, b: StrokePoint): LogicalRect {
  return {
    x1: Math.min(a.x, b.x),
    y1: Math.min(a.y, b.y),
    x2: Math.max(a.x, b.x),
    y2: Math.max(a.y, b.y),
  };
}

function rectsIntersect(a: LogicalRect, b: LogicalRect): boolean {
  return a.x1 <= b.x2 && a.x2 >= b.x1 && a.y1 <= b.y2 && a.y2 >= b.y1;
}

export function estimateElementRect(el: BoardElement): LogicalRect {
  const width = Math.max(40, el.width || 180);
  let height = el.height;
  if (height === undefined) {
    if (el.type === 'header') {
      height = 68;
    } else if (el.type === 'equation') {
      height = 56;
    } else if (el.type === 'sticky') {
      const lines = (el.text || '').split('\n').length;
      height = Math.max(76, lines * 20 + 28);
    } else if (el.type === 'text') {
      const lines = (el.text || '').split('\n').length;
      height = Math.max(34, lines * 24 + 14);
    } else if (el.type === 'diagram') {
      height = 300;
    } else if (el.type === 'alphabet3d') {
      height = 192;
    } else if (el.type === 'image') {
      height = 180;
    } else {
      height = 120;
    }
  }
  const baseRect = {
    x1: el.x,
    y1: el.y,
    x2: el.x + width,
    y2: el.y + height,
  };
  if (!el.rotation) {
    return baseRect;
  }
  const rad = (el.rotation * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  const rotW = width * cos + height * sin;
  const rotH = width * sin + height * cos;
  const cx = el.x + width / 2;
  const cy = el.y + height / 2;
  return {
    x1: cx - rotW / 2,
    y1: cy - rotH / 2,
    x2: cx + rotW / 2,
    y2: cy + rotH / 2,
  };
}

export function findElementsAtPoint(
  pt: StrokePoint,
  elements: BoardElement[],
  domBounds?: ElementRectMap,
  tolerance = 4
): string[] {
  for (let i = elements.length - 1; i >= 0; i--) {
    const el = elements[i];
    if (!el.visible || el.locked) continue;
    const rect = domBounds?.[el.id] || estimateElementRect(el);
    if (
      pt.x >= rect.x1 - tolerance &&
      pt.x <= rect.x2 + tolerance &&
      pt.y >= rect.y1 - tolerance &&
      pt.y <= rect.y2 + tolerance
    ) {
      return [el.id];
    }
  }
  return [];
}

export function findElementsInRect(
  rect: LogicalRect,
  elements: BoardElement[],
  domBounds?: ElementRectMap
): string[] {
  const hits: string[] = [];
  for (const el of elements) {
    if (!el.visible || el.locked) continue;
    const elRect = domBounds?.[el.id] || estimateElementRect(el);
    if (rectsIntersect(rect, elRect)) {
      hits.push(el.id);
    }
  }
  return hits;
}

function distPointToSegment(p: StrokePoint, a: StrokePoint, b: StrokePoint): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(p.x - a.x, p.y - a.y);
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

function pointInRect(p: StrokePoint, r: LogicalRect): boolean {
  return p.x >= r.x1 && p.x <= r.x2 && p.y >= r.y1 && p.y <= r.y2;
}

function segmentsIntersect(p1: StrokePoint, p2: StrokePoint, q1: StrokePoint, q2: StrokePoint): boolean {
  const ccw = (a: StrokePoint, b: StrokePoint, c: StrokePoint) =>
    (c.y - a.y) * (b.x - a.x) > (b.y - a.y) * (c.x - a.x);
  return ccw(p1, q1, q2) !== ccw(p2, q1, q2) && ccw(p1, p2, q1) !== ccw(p1, p2, q2);
}

function segmentIntersectsRect(a: StrokePoint, b: StrokePoint, r: LogicalRect): boolean {
  if (pointInRect(a, r) || pointInRect(b, r)) return true;
  if (Math.max(a.x, b.x) < r.x1 || Math.min(a.x, b.x) > r.x2) return false;
  if (Math.max(a.y, b.y) < r.y1 || Math.min(a.y, b.y) > r.y2) return false;

  const tl = { x: r.x1, y: r.y1 };
  const tr = { x: r.x2, y: r.y1 };
  const br = { x: r.x2, y: r.y2 };
  const bl = { x: r.x1, y: r.y2 };

  return (
    segmentsIntersect(a, b, tl, tr) ||
    segmentsIntersect(a, b, tr, br) ||
    segmentsIntersect(a, b, br, bl) ||
    segmentsIntersect(a, b, bl, tl)
  );
}

export function isPointNearStroke(
  pt: StrokePoint,
  stroke: StrokePath,
  baseTolerance = 10
): boolean {
  if (stroke.tool === 'eraser' || stroke.points.length === 0) return false;
  const strokeRadius =
    stroke.tool === 'highlighter' ? (stroke.size * 4) / 2 : stroke.size / 2;
  const tolerance = baseTolerance + strokeRadius;

  if (stroke.points.length === 1) {
    return Math.hypot(pt.x - stroke.points[0].x, pt.y - stroke.points[0].y) <= tolerance;
  }

  for (let i = 0; i < stroke.points.length - 1; i++) {
    if (distPointToSegment(pt, stroke.points[i], stroke.points[i + 1]) <= tolerance) {
      return true;
    }
  }
  return false;
}

export function findStrokesAtPoint(
  pt: StrokePoint,
  strokes: StrokePath[],
  baseTolerance = 10
): string[] {
  // Search topmost stroke first
  for (let i = strokes.length - 1; i >= 0; i--) {
    if (isPointNearStroke(pt, strokes[i], baseTolerance)) {
      return [strokes[i].id];
    }
  }
  return [];
}

export function findStrokesInRect(rect: LogicalRect, strokes: StrokePath[]): string[] {
  const hits: string[] = [];
  for (const stroke of strokes) {
    if (stroke.tool === 'eraser' || stroke.points.length === 0) continue;
    if (stroke.points.length === 1) {
      if (pointInRect(stroke.points[0], rect)) {
        hits.push(stroke.id);
      }
      continue;
    }
    let hit = false;
    for (let i = 0; i < stroke.points.length - 1; i++) {
      if (segmentIntersectsRect(stroke.points[i], stroke.points[i + 1], rect)) {
        hit = true;
        break;
      }
    }
    if (hit) hits.push(stroke.id);
  }
  return hits;
}

export function drawStrokesOnCanvas(
  ctx: CanvasRenderingContext2D,
  strokes: StrokePath[],
  highlightedStrokeIds?: Set<string>
): void {
  for (const stroke of strokes) {
    if (stroke.points.length === 0) continue;
    const isHighlighted = highlightedStrokeIds?.has(stroke.id) ?? false;

    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (stroke.tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.strokeStyle = 'rgba(0,0,0,1)';
      ctx.lineWidth = stroke.size * 4;
    } else if (stroke.tool === 'highlighter') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = isHighlighted ? 0.65 : 0.35;
      ctx.strokeStyle = isHighlighted ? '#EF4444' : stroke.color;
      ctx.lineWidth = stroke.size * 4;
    } else if (stroke.tool === 'pencil') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = isHighlighted ? 0.95 : 0.78;
      ctx.strokeStyle = isHighlighted ? '#EF4444' : stroke.color;
      ctx.lineWidth = Math.max(1.2, stroke.size * 0.75) + (isHighlighted ? 2 : 0);
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.strokeStyle = isHighlighted ? '#EF4444' : stroke.color;
      ctx.lineWidth = stroke.size + (isHighlighted ? 2.5 : 0);
    }

    ctx.beginPath();
    const pts = stroke.points;
    if (pts.length === 1) {
      ctx.arc(pts[0].x, pts[0].y, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fillStyle = isHighlighted ? '#EF4444' : stroke.color;
      ctx.fill();
    } else {
      ctx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length - 1; i++) {
        const midX = (pts[i].x + pts[i + 1].x) / 2;
        const midY = (pts[i].y + pts[i + 1].y) / 2;
        ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last.x, last.y);
      ctx.stroke();
    }
    ctx.restore();
  }
}
