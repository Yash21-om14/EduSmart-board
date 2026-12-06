import type { BoardPage, BoardSurface } from '../types/whiteboard';

const SURFACE_COLORS: Record<BoardSurface, { bg: string; dot: string; text: string; card: string; border: string; accent: string }> = {
  dark: {
    bg: '#0C0E13',
    dot: '#282A2F',
    text: '#E2E2E9',
    card: '#1E2025',
    border: '#4A4455',
    accent: '#4CD7F6',
  },
  whiteboard: {
    bg: '#F9F9FF',
    dot: '#CCC3D8',
    text: '#1A1B21',
    card: '#FFFFFF',
    border: '#CCC3D8',
    accent: '#005766',
  },
  blackboard: {
    bg: '#14171A',
    dot: '#2E3036',
    text: '#E2E2E9',
    card: '#1E2025',
    border: '#4A4455',
    accent: '#4CD7F6',
  },
  greenboard: {
    bg: '#122923',
    dot: '#1F443A',
    text: '#E2E2E9',
    card: '#18352D',
    border: '#2B5B4E',
    accent: '#4CD7F6',
  },
};

export async function exportPageToPng(
  boardTitle: string,
  page: BoardPage,
  surface: BoardSurface
): Promise<void> {
  const width = 1040;
  const height = 680;
  const padX = 136;
  const padY = 80;
  const dpr = 2;

  const canvas = document.createElement('canvas');
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.scale(dpr, dpr);
  const palette = SURFACE_COLORS[surface];

  // Background
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, width, height);

  const pattern = page.pattern || 'dots';
  const isLight = surface === 'whiteboard';

  if (pattern === 'four-ruled') {
    const red = isLight ? 'rgba(239, 68, 68, 0.72)' : 'rgba(251, 113, 133, 0.62)';
    const blue = isLight ? 'rgba(59, 130, 246, 0.68)' : 'rgba(96, 165, 250, 0.54)';
    for (let baseY = padY; baseY < height; baseY += 68) {
      const lines = [
        { y: baseY + 10, color: red, w: 1.25 },
        { y: baseY + 24, color: blue, w: 1.1 },
        { y: baseY + 38, color: blue, w: 1.1 },
        { y: baseY + 52, color: red, w: 1.25 },
      ];
      for (const l of lines) {
        ctx.strokeStyle = l.color;
        ctx.lineWidth = l.w;
        ctx.beginPath();
        ctx.moveTo(0, l.y);
        ctx.lineTo(width, l.y);
        ctx.stroke();
      }
    }
    ctx.strokeStyle = isLight ? 'rgba(239, 68, 68, 0.55)' : 'rgba(251, 113, 133, 0.45)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(padX + 44, 0);
    ctx.lineTo(padX + 44, height);
    ctx.moveTo(padX + 48, 0);
    ctx.lineTo(padX + 48, height);
    ctx.stroke();
  } else if (pattern === 'math-grid') {
    ctx.strokeStyle = isLight ? 'rgba(99, 102, 241, 0.24)' : 'rgba(148, 163, 184, 0.18)';
    ctx.lineWidth = 1;
    for (let x = padX % 24; x < width; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = padY % 24; y < height; y += 24) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.strokeStyle = isLight ? 'rgba(79, 70, 229, 0.44)' : 'rgba(76, 215, 246, 0.30)';
    ctx.lineWidth = 1.4;
    for (let x = padX % 120; x < width; x += 120) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = padY % 120; y < height; y += 120) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
  } else if (pattern === 'double-ruled') {
    const lineColor = isLight ? 'rgba(13, 148, 136, 0.72)' : 'rgba(94, 234, 212, 0.56)';
    const bandFill = isLight ? 'rgba(13, 148, 136, 0.05)' : 'rgba(94, 234, 212, 0.045)';
    for (let baseY = padY; baseY < height; baseY += 54) {
      ctx.fillStyle = bandFill;
      ctx.fillRect(0, baseY + 14, width, 18);
      ctx.strokeStyle = lineColor;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.moveTo(0, baseY + 14);
      ctx.lineTo(width, baseY + 14);
      ctx.moveTo(0, baseY + 32);
      ctx.lineTo(width, baseY + 32);
      ctx.stroke();
    }
    ctx.strokeStyle = isLight ? 'rgba(239, 68, 68, 0.55)' : 'rgba(251, 113, 133, 0.45)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(padX + 44, 0);
    ctx.lineTo(padX + 44, height);
    ctx.moveTo(padX + 48, 0);
    ctx.lineTo(padX + 48, height);
    ctx.stroke();
  } else {
    // Subtle dot grid
    ctx.fillStyle = palette.dot;
    for (let gx = 12; gx < width; gx += 24) {
      for (let gy = 12; gy < height; gy += 24) {
        ctx.beginPath();
        ctx.arc(gx, gy, 1.1, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  ctx.save();
  ctx.translate(padX, padY);

  // Render visible board elements
  for (const el of page.elements.filter((item) => item.visible)) {
    const w = el.width || 180;
    const h =
      el.height ||
      (el.type === 'alphabet3d'
        ? 192
        : el.type === 'diagram'
          ? 300
          : el.type === 'sticky'
            ? 76
            : el.type === 'equation'
              ? 52
              : el.type === 'header'
                ? 60
                : el.type === 'text'
                  ? Math.max(36, (el.text || '').split('\n').length * 22 + 12)
                  : 130);

    ctx.save();
    if (el.rotation || el.flipX || el.flipY) {
      const cx = el.x + w / 2;
      const cy = el.y + h / 2;
      ctx.translate(cx, cy);
      if (el.rotation) {
        ctx.rotate((el.rotation * Math.PI) / 180);
      }
      if (el.flipX || el.flipY) {
        ctx.scale(el.flipX ? -1 : 1, el.flipY ? -1 : 1);
      }
      ctx.translate(-cx, -cy);
    }

    if (el.type === 'header') {
      ctx.fillStyle = palette.accent;
      ctx.font = '500 12px "Spline Sans Mono", monospace';
      ctx.fillText(el.kicker || '', el.x, el.y + 14);

      ctx.fillStyle = palette.text;
      ctx.font = '600 28px "Wix Madefor Display", sans-serif';
      ctx.fillText(el.title || '', el.x, el.y + 48);
    } else if (el.type === 'sticky') {
      ctx.fillStyle = surface === 'whiteboard' ? '#E8E7EF' : '#282A2F';
      ctx.strokeStyle = el.color || palette.accent;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(el.x, el.y, el.width, 76, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = palette.text;
      ctx.font = '400 13px "Instrument Sans", sans-serif';
      wrapText(ctx, el.text || '', el.x + 12, el.y + 24, el.width - 24, 18);
    } else if (el.type === 'diagram') {
      ctx.fillStyle = surface === 'whiteboard' ? '#F3F3FA' : '#1A1B21';
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(el.x, el.y, el.width, el.height || 300, 10);
      ctx.fill();
      ctx.stroke();

      // Draw simplified crisp trajectory curve inside exported diagram
      ctx.save();
      ctx.translate(el.x + 48, el.y + 32);
      ctx.strokeStyle = '#958DA1';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, 210);
      ctx.lineTo(620, 210);
      ctx.moveTo(0, 210);
      ctx.lineTo(0, 14);
      ctx.stroke();

      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, 210);
      ctx.quadraticCurveTo(300, -10, 600, 210);
      ctx.stroke();
      ctx.restore();
    } else if (el.type === 'equation') {
      ctx.fillStyle = palette.card;
      ctx.strokeStyle = palette.border;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(el.x, el.y, el.width, 52, 6);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = el.color || palette.text;
      ctx.font = '600 17px "Spline Sans Mono", monospace';
      ctx.fillText(el.formula || '', el.x + 18, el.y + 32);
    } else if (el.type === 'text') {
      ctx.fillStyle = el.color || palette.text;
      const fontFamily = el.mono
        ? '"Spline Sans Mono", monospace'
        : '"Instrument Sans", sans-serif';
      ctx.font = `${el.italic ? 'italic ' : ''}${el.bold ? '700' : '400'} 15px ${fontFamily}`;
      wrapText(ctx, el.text || '', el.x + 8, el.y + 20, el.width - 16, 22);
    } else if (el.type === 'shape' || el.type === 'alphabet3d') {
      const selector =
        el.type === 'alphabet3d'
          ? `[data-alphabet-id="${el.id}"] svg`
          : `[data-shape-id="${el.id}"] svg`;
      const svgNode = document.querySelector(selector);
      if (svgNode) {
        const clone = svgNode.cloneNode(true) as SVGSVGElement;
        clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
        clone.setAttribute('width', String(w));
        clone.setAttribute('height', String(h));
        const xml = new XMLSerializer().serializeToString(clone);
        const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
        const svgUrl = URL.createObjectURL(svgBlob);
        await new Promise<void>((resolve) => {
          const img = new Image();
          img.onload = () => {
            ctx.drawImage(img, el.x, el.y, w, h);
            URL.revokeObjectURL(svgUrl);
            resolve();
          };
          img.onerror = () => {
            URL.revokeObjectURL(svgUrl);
            resolve();
          };
          img.src = svgUrl;
        });
      }
    } else if (el.type === 'image' && el.src) {
      await new Promise<void>((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          const imgW = el.width || 240;
          const aspect = img.naturalHeight && img.naturalWidth ? img.naturalHeight / img.naturalWidth : 0.75;
          const imgH = el.height || Math.round(imgW * aspect);
          ctx.drawImage(img, el.x, el.y, imgW, imgH);
          resolve();
        };
        img.onerror = () => resolve();
        img.src = el.src!;
      });
    }
    ctx.restore();
  }

  // Render freehand ink strokes
  if (page.inkVisible) {
    for (const stroke of page.strokes) {
      if (stroke.points.length === 0) continue;
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      if (stroke.tool === 'eraser') {
        ctx.strokeStyle = palette.bg;
        ctx.lineWidth = stroke.size * 4;
      } else if (stroke.tool === 'highlighter') {
        ctx.globalAlpha = 0.35;
        ctx.strokeStyle = stroke.color;
        ctx.lineWidth = stroke.size * 4;
      } else if (stroke.tool === 'pencil') {
        ctx.globalAlpha = 0.78;
        ctx.strokeStyle = stroke.color;
        ctx.lineWidth = Math.max(1.2, stroke.size * 0.75);
      } else {
        ctx.strokeStyle = stroke.color;
        ctx.lineWidth = stroke.size;
      }
      ctx.beginPath();
      ctx.moveTo(stroke.points[0].x, stroke.points[0].y);
      for (let i = 1; i < stroke.points.length; i++) {
        ctx.lineTo(stroke.points[i].x, stroke.points[i].y);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  ctx.restore();

  const link = document.createElement('a');
  const safeName = boardTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  link.download = `${safeName || 'smartboard'}-${page.id}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const paragraphs = text.split('\n');
  let currentY = y;

  for (const para of paragraphs) {
    if (para === '') {
      currentY += lineHeight;
      continue;
    }
    const words = para.split(' ');
    let line = '';
    for (let i = 0; i < words.length; i++) {
      const testLine = line + words[i] + (i < words.length - 1 ? ' ' : '');
      if (ctx.measureText(testLine).width > maxWidth && line !== '') {
        ctx.fillText(line.trimEnd(), x, currentY);
        line = words[i] + ' ';
        currentY += lineHeight;
      } else {
        line = testLine;
      }
    }
    if (line.length > 0) {
      ctx.fillText(line.trimEnd(), x, currentY);
    }
    currentY += lineHeight;
  }
}
