import type { StrokePath } from '../types/whiteboard';

export interface InkSnapshotResult {
  imageBase64: string;
  bounds: { x: number; y: number; width: number; height: number };
  strokeIds: string[];
}

/**
 * Renders visible freehand ink strokes onto a crisp white background PNG
 * cropped around the handwritten bounding box for Gemini Vision recognition.
 */
export function renderInkSnapshot(strokes: StrokePath[]): InkSnapshotResult | null {
  const drawableStrokes = strokes.filter(
    (s) => s.tool !== 'eraser' && s.points.length > 0
  );
  if (drawableStrokes.length === 0) return null;

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const s of drawableStrokes) {
    for (const pt of s.points) {
      if (pt.x < minX) minX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y > maxY) maxY = pt.y;
    }
  }

  if (!Number.isFinite(minX) || !Number.isFinite(minY)) return null;

  const pad = 24;
  const rawW = Math.max(120, maxX - minX + pad * 2);
  const rawH = Math.max(80, maxY - minY + pad * 2);
  const scale = Math.min(2, 960 / rawW);

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(rawW * scale);
  canvas.height = Math.round(rawH * scale);
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(-(minX - pad), -(minY - pad));
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (const stroke of drawableStrokes) {
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = Math.max(3, stroke.size);
    ctx.beginPath();
    ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
    if (stroke.points.length === 1) {
      ctx.lineTo(stroke.points[0].x + 0.5, stroke.points[0].y + 0.5);
    } else {
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
      }
    }
    ctx.stroke();
  }

  ctx.restore();

  const dataUrl = canvas.toDataURL('image/png');
  const imageBase64 = dataUrl.replace(/^data:image\/png;base64,/, '');

  return {
    imageBase64,
    bounds: {
      x: Math.round(minX),
      y: Math.round(minY),
      width: Math.round(maxX - minX),
      height: Math.round(maxY - minY),
    },
    strokeIds: drawableStrokes.map((s) => s.id),
  };
}
