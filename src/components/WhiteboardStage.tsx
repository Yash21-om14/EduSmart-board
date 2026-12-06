import { useRef, useEffect, useState, useCallback } from 'react';
import {
  DEFAULT_STICKY_PLACEHOLDER,
  DEFAULT_TEXT_PLACEHOLDER,
  isDefaultPlaceholderText,
  normalizeAngle,
  type BoardElement,
  type BoardPage,
  type BoardSurface,
  type EraserMode,
  type ShapeKind,
  type StrokePath,
  type StrokePoint,
  type ToolType,
} from '../types/whiteboard';
import { DiagramRenderer } from './DiagramRenderer';
import {
  drawStrokesOnCanvas,
  findElementsAtPoint,
  findElementsInRect,
  findStrokesAtPoint,
  findStrokesInRect,
  normalizeRect,
  type ElementRectMap,
  type LogicalRect,
} from '../utils/strokeGeometry';
import { extractDropPayload } from '../utils/dropContentParser';
import { PagePatternOverlay } from './PagePatternOverlay';
import { ShapeRenderer } from './ShapeRenderer';
import { isNumberLineKind } from '../data/shapeCatalog';
import {
  describeRepeaterCommand,
  parseBoardRepeaterCommand,
  type BoardRepeaterCommand,
} from '../utils/numberTableGenerator';
import { getAlphabetById } from '../data/alphabetCatalog';
import { Alphabet3DCard, speakAlphabetPhrase } from './AlphabetPictureArt';

type SelectEraserFilter = 'all' | 'ink' | 'shapes' | 'text';

function filterErasableElements(
  elements: BoardElement[],
  filter: SelectEraserFilter
): BoardElement[] {
  if (filter === 'ink') return [];
  if (filter === 'shapes') {
    return elements.filter(
      (el) =>
        el.type === 'shape' ||
        el.type === 'diagram' ||
        el.type === 'image' ||
        el.type === 'alphabet3d'
    );
  }
  if (filter === 'text') {
    return elements.filter(
      (el) =>
        el.type === 'text' ||
        el.type === 'sticky' ||
        el.type === 'equation' ||
        el.type === 'header'
    );
  }
  return elements;
}

interface WhiteboardStageProps {
  page: BoardPage;
  surface: BoardSurface;
  activeTool: ToolType;
  activeShape: ShapeKind;
  eraserMode: EraserMode;
  onChangeEraserMode: (mode: EraserMode) => void;
  strokeColor: string;
  strokeSize: number;
  zoom: number;
  pan: { x: number; y: number };
  onPanChange: (pan: { x: number; y: number }) => void;
  onZoomChange: (zoom: number, pan?: { x: number; y: number }) => void;
  selectedElementId: string | null;
  onSelectElement: (id: string | null) => void;
  pendingEditRequest: { id: string; clearPlaceholder: boolean } | null;
  onConsumePendingEditRequest: () => void;
  onAddStroke: (stroke: StrokePath) => void;
  onRemoveStrokes: (ids: string[]) => void;
  onEraseSelection: (strokeIds: string[], elementIds: string[]) => void;
  onUpdateElement: (id: string, patch: Partial<BoardElement>, recordHistory?: boolean) => void;
  onDuplicateElement: (id: string) => void;
  onDeleteElement: (id: string) => void;
  onCreateElementAt: (type: 'text' | 'sticky' | 'shapes', x: number, y: number) => void;
  onExpandRepeaterCommand: (sourceElement: BoardElement, command: BoardRepeaterCommand) => void;
  onRecognizeInkCommand: () => void;
  isRecognizingInk: boolean;
  inkNotice: string | null;
  onDropImage: (src: string, name: string, x: number, y: number) => void;
  onDropText: (text: string, x: number, y: number) => void;
  onEditEquation: (el: BoardElement) => void;
  onEditNumberLine: (el: BoardElement) => void;
  onOpenAlphabet3DViewer: (alphabetId?: string) => void;
  children?: React.ReactNode;
}

const LOGICAL_WIDTH = 768;
const LOGICAL_HEIGHT = 520;

export function WhiteboardStage({
  page,
  surface,
  activeTool,
  eraserMode,
  onChangeEraserMode,
  strokeColor,
  strokeSize,
  zoom,
  pan,
  onPanChange,
  onZoomChange,
  selectedElementId,
  onSelectElement,
  pendingEditRequest,
  onConsumePendingEditRequest,
  onAddStroke,
  onRemoveStrokes: _onRemoveStrokes,
  onEraseSelection,
  onUpdateElement,
  onDuplicateElement,
  onDeleteElement,
  onCreateElementAt,
  onExpandRepeaterCommand,
  onRecognizeInkCommand,
  isRecognizingInk,
  inkNotice,
  onDropImage,
  onDropText,
  onEditEquation,
  onEditNumberLine,
  onOpenAlphabet3DViewer,
  children,
}: WhiteboardStageProps) {
  const stageRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [stageSize, setStageSize] = useState({ width: 960, height: 760 });
  const [liveStroke, setLiveStroke] = useState<StrokePath | null>(null);
  const livePointsRef = useRef<StrokePoint[]>([]);
  const isDrawingRef = useRef(false);

  // External drag-and-drop overlay state
  const [isDragOver, setIsDragOver] = useState(false);
  const dragDepthRef = useRef(0);

  // Eraser UI state: circular brush cursor for drag-erase, marquee + hover highlights for select-erase
  const [eraserCursorPos, setEraserCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [eraserFilter, setEraserFilter] = useState<SelectEraserFilter>('all');
  const [selectMarquee, setSelectMarquee] = useState<LogicalRect | null>(null);
  const selectStartRef = useRef<StrokePoint | null>(null);
  const [highlightedIds, setHighlightedIds] = useState<string[]>([]);
  const [highlightedElementIds, setHighlightedElementIds] = useState<string[]>([]);

  // Panning & click-zoom state
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef({ clientX: 0, clientY: 0, panX: 0, panY: 0 });
  const panMovedRef = useRef(false);
  const zoomHistoryRef = useRef<{ zoom: number; pan: { x: number; y: number } }[]>([]);
  const clickTimerRef = useRef<number | null>(null);

  // Element drag & resize state
  const dragRef = useRef<{
    id: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
    moved: boolean;
  } | null>(null);

  const resizeRef = useRef<{
    id: string;
    startClientX: number;
    startClientY: number;
    origW: number;
    origH?: number;
    origRotation: number;
    moved: boolean;
  } | null>(null);

  const rotateRef = useRef<{
    id: string;
    centerX: number;
    centerY: number;
    moved: boolean;
  } | null>(null);
  const [rotatingState, setRotatingState] = useState<{ id: string; angle: number } | null>(null);

  // Inline editing state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState('');
  const [placeholderVisible, setPlaceholderVisible] = useState(false);
  const editTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const scale = zoom / 100;
  const isLightBoard = surface === 'whiteboard';
  const pagePattern = page.pattern || 'dots';
  const surfaceClass =
    pagePattern === 'dots' ? `canvas-dots-${surface}` : `canvas-plain-${surface}`;

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      setStageSize({ width: rect.width, height: rect.height });
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Clear hover/marquee highlights when switching tools or eraser filter
  useEffect(() => {
    setHighlightedIds([]);
    setHighlightedElementIds([]);
    setSelectMarquee(null);
    selectStartRef.current = null;
  }, [activeTool, eraserMode, eraserFilter]);

  // Allow pasting images or text from Google / clipboard onto the board center
  useEffect(() => {
    async function handleWindowPaste(e: ClipboardEvent) {
      if (editingId) return;
      const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') return;
      if ((document.activeElement as HTMLElement | null)?.isContentEditable) return;
      if (!e.clipboardData) return;

      const payload = await extractDropPayload(e.clipboardData);
      if (!payload) return;

      e.preventDefault();
      if (payload.kind === 'image') {
        onDropImage(payload.src, payload.name, LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2);
      } else {
        onDropText(payload.text, LOGICAL_WIDTH / 2, LOGICAL_HEIGHT / 2);
      }
    }
    window.addEventListener('paste', handleWindowPaste);
    return () => window.removeEventListener('paste', handleWindowPaste);
  }, [editingId, onDropImage, onDropText]);

  const originX = stageSize.width / 2 - (LOGICAL_WIDTH * scale) / 2 + pan.x;
  const originY = stageSize.height / 2 - (LOGICAL_HEIGHT * scale) / 2 + pan.y;

  const clientToLogical = useCallback(
    (clientX: number, clientY: number): StrokePoint => {
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      return {
        x: (sx - originX) / scale,
        y: (sy - originY) / scale,
      };
    },
    [originX, originY, scale]
  );

  const measureElementBounds = useCallback((): ElementRectMap => {
    const map: ElementRectMap = {};
    const stageEl = stageRef.current;
    if (!stageEl) return map;
    const stageRect = stageEl.getBoundingClientRect();
    const nodes = stageEl.querySelectorAll<HTMLElement>('[data-element-id]');
    nodes.forEach((node) => {
      const id = node.dataset.elementId;
      if (!id) return;
      const r = node.getBoundingClientRect();
      map[id] = {
        x1: (r.left - stageRect.left - originX) / scale,
        y1: (r.top - stageRect.top - originY) / scale,
        x2: (r.right - stageRect.left - originX) / scale,
        y2: (r.bottom - stageRect.top - originY) / scale,
      };
    });
    return map;
  }, [originX, originY, scale]);

  const computeSelectEraseHits = useCallback(
    (pt: StrokePoint, marquee: LogicalRect | null) => {
      const allowInk = page.inkVisible && (eraserFilter === 'all' || eraserFilter === 'ink');
      const targetElements = filterErasableElements(page.elements, eraserFilter);
      const domBounds = measureElementBounds();

      const isMarqueeDrag =
        marquee !== null && Math.hypot(marquee.x2 - marquee.x1, marquee.y2 - marquee.y1) >= 6;

      if (isMarqueeDrag && marquee) {
        const strokeHits = allowInk ? findStrokesInRect(marquee, page.strokes) : [];
        const elementHits =
          eraserFilter !== 'ink' ? findElementsInRect(marquee, targetElements, domBounds) : [];
        return { strokeHits, elementHits };
      }

      const pointStrokeHits = allowInk ? findStrokesAtPoint(pt, page.strokes, 10) : [];
      if (pointStrokeHits.length > 0 && eraserFilter === 'all') {
        return { strokeHits: pointStrokeHits, elementHits: [] as string[] };
      }
      if (eraserFilter === 'ink') {
        return { strokeHits: pointStrokeHits, elementHits: [] as string[] };
      }

      const pointElementHits = findElementsAtPoint(pt, targetElements, domBounds, 4);
      if (pointElementHits.length > 0) {
        return { strokeHits: [] as string[], elementHits: pointElementHits };
      }

      return { strokeHits: pointStrokeHits, elementHits: [] as string[] };
    },
    [eraserFilter, measureElementBounds, page.elements, page.inkVisible, page.strokes]
  );

  const zoomAtClientPoint = useCallback(
    (targetZoom: number, clientX: number, clientY: number) => {
      const rect = stageRef.current?.getBoundingClientRect();
      const clamped = Math.max(50, Math.min(250, Math.round(targetZoom)));
      if (!rect) {
        onZoomChange(clamped);
        return;
      }
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      const lx = (sx - originX) / scale;
      const ly = (sy - originY) / scale;
      const nextScale = clamped / 100;
      const nextPan = {
        x: Math.round(sx - lx * nextScale - (stageSize.width / 2 - (LOGICAL_WIDTH * nextScale) / 2)),
        y: Math.round(sy - ly * nextScale - (stageSize.height / 2 - (LOGICAL_HEIGHT * nextScale) / 2)),
      };
      onZoomChange(clamped, nextPan);
    },
    [onZoomChange, originX, originY, scale, stageSize.height, stageSize.width]
  );

  // Redraw ink strokes cleanly
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.floor(stageSize.width * dpr));
    canvas.height = Math.max(1, Math.floor(stageSize.height * dpr));

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, stageSize.width, stageSize.height);

    if (!page.inkVisible) {
      ctx.restore();
      return;
    }

    ctx.translate(originX, originY);
    ctx.scale(scale, scale);

    const allStrokes = liveStroke ? [...page.strokes, liveStroke] : page.strokes;
    drawStrokesOnCanvas(
      ctx,
      allStrokes,
      highlightedIds.length > 0 ? new Set(highlightedIds) : undefined
    );

    ctx.restore();
  }, [page.strokes, page.inkVisible, liveStroke, highlightedIds, stageSize, originX, originY, scale]);

  const isDragEraser = activeTool === 'eraser' && eraserMode === 'drag';
  const isSelectEraser = activeTool === 'eraser' && eraserMode === 'stroke';
  const isInkTool =
    activeTool === 'pen' ||
    activeTool === 'pencil' ||
    activeTool === 'highlighter' ||
    isDragEraser;

  function handleStagePointerDown(e: React.PointerEvent<HTMLElement>) {
    if (editingId) return;

    if (activeTool === 'hand' || e.button === 1) {
      e.preventDefault();
      setIsPanning(true);
      panMovedRef.current = false;
      panStartRef.current = {
        clientX: e.clientX,
        clientY: e.clientY,
        panX: pan.x,
        panY: pan.y,
      };
      return;
    }

    if (activeTool === 'text' || activeTool === 'sticky' || activeTool === 'shapes') {
      if (activeTool === 'text' || activeTool === 'sticky') {
        e.preventDefault();
      }
      const pos = clientToLogical(e.clientX, e.clientY);
      onCreateElementAt(activeTool, Math.round(pos.x), Math.round(pos.y));
      return;
    }

    if (activeTool === 'select') {
      onSelectElement(null);
      return;
    }

    // Select & Erase mode: start marquee selection or click-to-erase ink, shapes, text & tables
    if (isSelectEraser && e.button === 0) {
      const pt = clientToLogical(e.clientX, e.clientY);
      selectStartRef.current = pt;
      const rect = normalizeRect(pt, pt);
      setSelectMarquee(rect);
      const hits = computeSelectEraseHits(pt, rect);
      setHighlightedIds(hits.strokeHits);
      setHighlightedElementIds(hits.elementHits);
      return;
    }

    // Freehand Draw or Drag & Erase
    if (isInkTool && e.button === 0) {
      const pt = clientToLogical(e.clientX, e.clientY);
      isDrawingRef.current = true;
      livePointsRef.current = [pt];
      setLiveStroke({
        id: `stroke-${Date.now()}`,
        tool: activeTool as StrokePath['tool'],
        color: strokeColor,
        size: strokeSize,
        points: [pt],
      });
    }
  }

  function handleStagePointerMove(e: React.PointerEvent<HTMLElement>) {
    if (isDragEraser && stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      setEraserCursorPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    } else if (eraserCursorPos) {
      setEraserCursorPos(null);
    }

    if (isPanning) {
      const dx = e.clientX - panStartRef.current.clientX;
      const dy = e.clientY - panStartRef.current.clientY;
      if (Math.hypot(dx, dy) > 4) {
        panMovedRef.current = true;
        if (clickTimerRef.current) {
          window.clearTimeout(clickTimerRef.current);
          clickTimerRef.current = null;
        }
      }
      onPanChange({
        x: panStartRef.current.panX + dx,
        y: panStartRef.current.panY + dy,
      });
      return;
    }

    if (rotateRef.current) {
      const rot = rotateRef.current;
      const rawDeg =
        (Math.atan2(e.clientY - rot.centerY, e.clientX - rot.centerX) * 180) / Math.PI + 90;
      let angle = normalizeAngle(rawDeg);
      if (e.shiftKey) {
        angle = normalizeAngle(Math.round(angle / 15) * 15);
      }
      rot.moved = true;
      setRotatingState({ id: rot.id, angle });
      onUpdateElement(rot.id, { rotation: angle }, false);
      return;
    }

    if (resizeRef.current) {
      const r = resizeRef.current;
      const dx = (e.clientX - r.startClientX) / scale;
      const dy = (e.clientY - r.startClientY) / scale;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        r.moved = true;
      }
      const rad = (r.origRotation * Math.PI) / 180;
      const localDx = dx * Math.cos(rad) + dy * Math.sin(rad);
      const localDy = -dx * Math.sin(rad) + dy * Math.cos(rad);
      const patch: Partial<BoardElement> = {
        width: Math.max(48, Math.round(r.origW + localDx)),
      };
      if (r.origH !== undefined) {
        patch.height = Math.max(40, Math.round(r.origH + localDy));
      }
      onUpdateElement(r.id, patch, false);
      return;
    }

    if (dragRef.current) {
      const d = dragRef.current;
      const dx = (e.clientX - d.startClientX) / scale;
      const dy = (e.clientY - d.startClientY) / scale;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) {
        d.moved = true;
      }
      onUpdateElement(
        d.id,
        {
          x: Math.round(d.origX + dx),
          y: Math.round(d.origY + dy),
        },
        false
      );
      return;
    }

    if (isSelectEraser) {
      const pt = clientToLogical(e.clientX, e.clientY);
      if (selectStartRef.current) {
        const rect = normalizeRect(selectStartRef.current, pt);
        setSelectMarquee(rect);
        const hits = computeSelectEraseHits(pt, rect);
        setHighlightedIds(hits.strokeHits);
        setHighlightedElementIds(hits.elementHits);
      } else {
        const hits = computeSelectEraseHits(pt, null);
        setHighlightedIds(hits.strokeHits);
        setHighlightedElementIds(hits.elementHits);
      }
      return;
    }

    if (isDrawingRef.current) {
      const pt = clientToLogical(e.clientX, e.clientY);
      const pts = livePointsRef.current;
      const last = pts[pts.length - 1];
      if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 1.5) {
        const nextPts = [...pts, pt];
        livePointsRef.current = nextPts;
        setLiveStroke((prev) => (prev ? { ...prev, points: nextPts } : null));
      }
    }
  }

  function handleStagePointerUp() {
    if (isPanning) {
      setIsPanning(false);
    }

    if (rotateRef.current) {
      if (rotateRef.current.moved) {
        const currentEl = page.elements.find((el) => el.id === rotateRef.current?.id);
        if (currentEl) {
          onUpdateElement(currentEl.id, { rotation: currentEl.rotation ?? 0 }, true);
        }
      }
      rotateRef.current = null;
      setRotatingState(null);
    }

    if (resizeRef.current) {
      if (resizeRef.current.moved) {
        const currentEl = page.elements.find((el) => el.id === resizeRef.current?.id);
        if (currentEl) {
          onUpdateElement(
            currentEl.id,
            { width: currentEl.width, height: currentEl.height },
            true
          );
        }
      }
      resizeRef.current = null;
    }

    if (dragRef.current) {
      if (dragRef.current.moved) {
        const currentEl = page.elements.find((el) => el.id === dragRef.current?.id);
        if (currentEl) {
          onUpdateElement(currentEl.id, { x: currentEl.x, y: currentEl.y }, true);
        }
      }
      dragRef.current = null;
    }

    if (isSelectEraser && selectStartRef.current) {
      if (highlightedIds.length > 0 || highlightedElementIds.length > 0) {
        onEraseSelection(highlightedIds, highlightedElementIds);
      }
      selectStartRef.current = null;
      setSelectMarquee(null);
      setHighlightedIds([]);
      setHighlightedElementIds([]);
      return;
    }

    if (isDrawingRef.current) {
      isDrawingRef.current = false;
      const pts = livePointsRef.current;
      if (pts.length > 0 && isInkTool) {
        onAddStroke({
          id: `stroke-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          tool: activeTool as StrokePath['tool'],
          color: strokeColor,
          size: strokeSize,
          points: pts,
        });
      }
      livePointsRef.current = [];
      setLiveStroke(null);
    }
  }

  const startInlineEdit = useCallback(
    (el: BoardElement, clearPlaceholder = false) => {
      if (el.type === 'alphabet3d') {
        onOpenAlphabet3DViewer(el.alphabetId);
        return;
      }
      if (el.locked) return;
      if (el.type === 'equation') {
        onEditEquation(el);
        return;
      }
      if (el.type === 'shape' && isNumberLineKind(el.shapeKind)) {
        onEditNumberLine(el);
        return;
      }
      if (el.type === 'sticky' || el.type === 'text') {
        setEditingId(el.id);
        if (isDefaultPlaceholderText(el.text)) {
          setEditDraft('');
          setPlaceholderVisible(!clearPlaceholder);
        } else {
          setEditDraft(el.text || '');
          setPlaceholderVisible(false);
        }
      } else if (el.type === 'header') {
        setEditingId(el.id);
        setEditDraft(el.title || '');
        setPlaceholderVisible(false);
      }
    },
    [onEditEquation, onEditNumberLine, onOpenAlphabet3DViewer]
  );

  useEffect(() => {
    if (!pendingEditRequest) return;
    const target = page.elements.find((el) => el.id === pendingEditRequest.id);
    if (!target) return;
    startInlineEdit(target, pendingEditRequest.clearPlaceholder);
    onConsumePendingEditRequest();
  }, [onConsumePendingEditRequest, page.elements, pendingEditRequest, startInlineEdit]);

  useEffect(() => {
    if (!editingId) return;
    const raf = window.requestAnimationFrame(() => {
      editTextareaRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [editingId]);

  function commitInlineEdit(el: BoardElement) {
    const trimmed = editDraft.trim();
    if (trimmed) {
      if (el.type === 'header') {
        onUpdateElement(el.id, { title: trimmed }, true);
      } else {
        const repeaterCommand = parseBoardRepeaterCommand(trimmed);
        if (repeaterCommand) {
          onExpandRepeaterCommand({ ...el, text: trimmed }, repeaterCommand);
          setEditingId(null);
          setPlaceholderVisible(false);
          return;
        }
        onUpdateElement(el.id, { text: trimmed }, true);
      }
    }
    setEditingId(null);
    setPlaceholderVisible(false);
  }

  function renderInlineRepeaterHint(el: BoardElement) {
    const matched = parseBoardRepeaterCommand(editDraft);
    if (!matched) return null;

    if (matched.kind === 'count') {
      return (
        <span className="px-2 py-0.5 rounded bg-dark-primary-container text-dark-on-primary-container font-mono text-[10px] leading-tight">
          Enter -&gt; {describeRepeaterCommand(matched)}
        </span>
      );
    }

    return (
      <div
        onMouseDown={(e) => e.preventDefault()}
        className="p-1.5 rounded bg-dark-surface-container-high border border-dark-outline-variant shadow-md flex flex-col gap-1"
      >
        <span className="font-mono text-[10px] text-dark-on-surface-variant">
          Table of {matched.base} format (or Enter to choose):
        </span>
        <div className="flex items-center gap-1 flex-wrap">
          {(
            [
              { fmt: 'normal', label: `1*${matched.base}=${matched.base}` },
              { fmt: 'vertical', label: `${matched.base},${matched.base * 2}... Vertical` },
              { fmt: 'both', label: 'Both' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.fmt}
              type="button"
              onClick={() => {
                const trimmed = editDraft.trim();
                onExpandRepeaterCommand(
                  { ...el, text: trimmed || el.text },
                  { ...matched, format: opt.fmt, formatExplicit: true }
                );
                setEditingId(null);
              }}
              className="px-2 py-0.5 rounded bg-dark-primary-container hover:opacity-90 text-dark-on-primary-container font-mono text-[10px] transition-opacity"
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const hasDrawableInk =
    page.inkVisible && page.strokes.some((s) => s.tool !== 'eraser' && s.points.length > 0);

  function handleStageClick(e: React.MouseEvent<HTMLElement>) {
    if (activeTool !== 'hand' || panMovedRef.current) return;
    const cx = e.clientX;
    const cy = e.clientY;

    if (e.detail >= 2) {
      if (clickTimerRef.current) {
        window.clearTimeout(clickTimerRef.current);
        clickTimerRef.current = null;
      }
      zoomHistoryRef.current.push({ zoom, pan });
      zoomAtClientPoint(zoom + 50, cx, cy);
      return;
    }

    if (clickTimerRef.current) {
      window.clearTimeout(clickTimerRef.current);
    }
    clickTimerRef.current = window.setTimeout(() => {
      clickTimerRef.current = null;
      if (zoomHistoryRef.current.length > 0) {
        const prev = zoomHistoryRef.current.pop()!;
        onZoomChange(prev.zoom, prev.pan);
      } else if (zoom > 100) {
        onZoomChange(100, { x: 0, y: 0 });
      } else {
        zoomAtClientPoint(zoom - 25, cx, cy);
      }
    }, 220);
  }

  function handleStageWheel(e: React.WheelEvent<HTMLElement>) {
    if (e.ctrlKey || e.metaKey || activeTool === 'hand') {
      e.preventDefault();
      const step = e.deltaY < 0 ? 15 : -15;
      zoomAtClientPoint(zoom + step, e.clientX, e.clientY);
    } else {
      onPanChange({
        x: Math.round(pan.x - e.deltaX),
        y: Math.round(pan.y - e.deltaY),
      });
    }
  }

  function hasSupportedExternalDrop(dt: DataTransfer | null): boolean {
    if (!dt) return false;
    const types = Array.from(dt.types || []);
    return (
      types.includes('Files') ||
      types.includes('text/html') ||
      types.includes('text/uri-list') ||
      types.includes('text/plain')
    );
  }

  function handleStageDragEnter(e: React.DragEvent<HTMLElement>) {
    if (!hasSupportedExternalDrop(e.dataTransfer)) return;
    e.preventDefault();
    dragDepthRef.current += 1;
    setIsDragOver(true);
  }

  function handleStageDragOver(e: React.DragEvent<HTMLElement>) {
    if (!hasSupportedExternalDrop(e.dataTransfer)) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
    if (!isDragOver) {
      setIsDragOver(true);
    }
  }

  function handleStageDragLeave(e: React.DragEvent<HTMLElement>) {
    if (!hasSupportedExternalDrop(e.dataTransfer)) return;
    e.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragOver(false);
    }
  }

  async function handleStageDrop(e: React.DragEvent<HTMLElement>) {
    e.preventDefault();
    dragDepthRef.current = 0;
    setIsDragOver(false);
    if (!e.dataTransfer) return;

    const pt = clientToLogical(e.clientX, e.clientY);
    const payload = await extractDropPayload(e.dataTransfer);
    if (!payload) return;

    if (payload.kind === 'image') {
      onDropImage(payload.src, payload.name, pt.x, pt.y);
    } else {
      onDropText(payload.text, pt.x, pt.y);
    }
  }

  const stageCursorClass =
    activeTool === 'hand'
      ? isPanning
        ? 'cursor-grabbing'
        : zoom > 100
          ? 'cursor-zoom-out'
          : 'cursor-grab'
      : isDragEraser
        ? 'cursor-none'
        : isSelectEraser
          ? 'cursor-crosshair'
          : isInkTool
            ? 'cursor-crosshair'
            : activeTool === 'select'
              ? 'cursor-default'
              : 'cursor-cell';

  return (
    <main
      ref={stageRef}
      id="canvas-stage"
      onPointerDown={handleStagePointerDown}
      onPointerMove={handleStagePointerMove}
      onPointerUp={handleStagePointerUp}
      onPointerLeave={() => {
        setEraserCursorPos(null);
        handleStagePointerUp();
      }}
      onClick={handleStageClick}
      onWheel={handleStageWheel}
      onDragEnter={handleStageDragEnter}
      onDragOver={handleStageDragOver}
      onDragLeave={handleStageDragLeave}
      onDrop={handleStageDrop}
      className={`flex-1 relative overflow-hidden ${surfaceClass} ${stageCursorClass} select-none`}
    >
      {/* Scaled & Panned Notebook / Grid Ruling Overlay */}
      <PagePatternOverlay
        pattern={pagePattern}
        surface={surface}
        originX={originX}
        originY={originY}
        scale={scale}
        idPrefix="stage"
      />

      {/* Scaled & Panned Interactive Board Elements Layer */}
      <div
        style={{
          position: 'absolute',
          left: originX,
          top: originY,
          width: LOGICAL_WIDTH,
          height: LOGICAL_HEIGHT,
          transform: `scale(${scale})`,
          transformOrigin: '0 0',
        }}
        className="z-10 pointer-events-none"
      >
        {page.elements
          .filter((el) => el.visible)
          .map((el) => {
            const isSelected = el.id === selectedElementId;
            const isEditing = editingId === el.id;
            const canSelectOrDrag = activeTool === 'select';
            const isMarkedForErase =
              isSelectEraser && !el.locked && highlightedElementIds.includes(el.id);
            const rotation = normalizeAngle(el.rotation || 0);
            const isRotatable = el.type !== 'header';
            const flipTransform =
              el.flipX || el.flipY
                ? `scaleX(${el.flipX ? -1 : 1}) scaleY(${el.flipY ? -1 : 1})`
                : undefined;

            return (
              <div
                key={el.id}
                data-element-id={el.id}
                onPointerDown={(e) => {
                  if (!canSelectOrDrag) return;
                  e.stopPropagation();
                  onSelectElement(el.id);
                  if (!el.locked && !isEditing) {
                    dragRef.current = {
                      id: el.id,
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      origX: el.x,
                      origY: el.y,
                      moved: false,
                    };
                  }
                }}
                onDoubleClick={(e) => {
                  if (!canSelectOrDrag) return;
                  e.stopPropagation();
                  startInlineEdit(el);
                }}
                style={{
                  position: 'absolute',
                  left: el.x,
                  top: el.y,
                  width: el.width,
                  height: el.height,
                }}
                className={`${canSelectOrDrag ? 'pointer-events-auto cursor-move' : 'pointer-events-none'} ${
                  el.locked && canSelectOrDrag ? 'cursor-not-allowed' : ''
                }`}
              >
                {isSelected && (
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    className={`absolute ${
                      isRotatable && !el.locked ? '-top-16' : '-top-11'
                    } left-0 inline-flex items-center gap-1 px-2 py-1 rounded bg-dark-surface-container-high border border-dark-secondary shadow-sm pointer-events-auto z-30`}
                  >
                    <span className="font-mono text-mono-sm text-dark-secondary px-1.5 whitespace-nowrap">
                      {el.type === 'equation'
                        ? 'Equation'
                        : el.type === 'diagram'
                          ? 'Diagram'
                          : el.type === 'sticky'
                            ? 'Sticky'
                            : el.type === 'header'
                              ? 'Header'
                              : el.type === 'shape'
                                ? 'Shape'
                                : el.type === 'image'
                                  ? 'Image'
                                  : el.type === 'alphabet3d'
                                    ? '3D Alphabet'
                                    : 'Text'}
                    </span>
                    <span className="w-px h-4 bg-dark-outline-variant" />
                    {el.type === 'alphabet3d' && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            const item = getAlphabetById(el.alphabetId);
                            speakAlphabetPhrase(
                              item.spokenPhrase,
                              item.script === 'hindi' ? 'hi-IN' : 'en-US'
                            );
                          }}
                          aria-label="Speak pronunciation"
                          title="Speak aloud"
                          className="p-1 rounded-sm text-dark-on-surface-variant hover:text-dark-on-surface"
                        >
                          <span className="material-symbols-outlined text-[16px]">volume_up</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onOpenAlphabet3DViewer(el.alphabetId)}
                          aria-label="Open 3D viewer"
                          title="Rotate in 3D"
                          className="p-1 rounded-sm text-dark-on-surface-variant hover:text-dark-on-surface"
                        >
                          <span className="material-symbols-outlined text-[16px]">view_in_ar</span>
                        </button>
                      </>
                    )}
                    {(el.type === 'equation' ||
                      el.type === 'sticky' ||
                      el.type === 'text' ||
                      el.type === 'header' ||
                      (el.type === 'shape' && isNumberLineKind(el.shapeKind))) && (
                      <button
                        type="button"
                        onClick={() => startInlineEdit(el)}
                        aria-label="Edit element"
                        title={
                          el.type === 'shape' && isNumberLineKind(el.shapeKind)
                            ? 'Customize Number Line'
                            : 'Edit'
                        }
                        className="p-1 rounded-sm text-dark-on-surface-variant hover:text-dark-on-surface"
                      >
                        <span className="material-symbols-outlined text-[16px]">edit</span>
                      </button>
                    )}
                    {isRotatable && !el.locked && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateElement(
                              el.id,
                              { rotation: normalizeAngle(rotation - 45) },
                              true
                            )
                          }
                          aria-label="Rotate left 45 degrees"
                          title="Tilt left (-45°)"
                          className="p-1 rounded-sm text-dark-on-surface-variant hover:text-dark-on-surface"
                        >
                          <span className="material-symbols-outlined text-[16px]">rotate_left</span>
                        </button>
                        {rotation !== 0 && (
                          <button
                            type="button"
                            onClick={() => onUpdateElement(el.id, { rotation: 0 }, true)}
                            title="Click to reset angle to 0°"
                            className="px-1 py-0.5 rounded-sm bg-dark-surface-container font-mono text-[10px] text-dark-tertiary tabular-nums hover:text-dark-on-surface"
                          >
                            {rotation}°
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateElement(
                              el.id,
                              { rotation: normalizeAngle(rotation + 45) },
                              true
                            )
                          }
                          aria-label="Rotate right 45 degrees"
                          title="Tilt right (+45°)"
                          className="p-1 rounded-sm text-dark-on-surface-variant hover:text-dark-on-surface"
                        >
                          <span className="material-symbols-outlined text-[16px]">rotate_right</span>
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => onDuplicateElement(el.id)}
                      aria-label={`Duplicate ${el.name}`}
                      title="Duplicate"
                      className="p-1 rounded-sm text-dark-on-surface-variant hover:text-dark-on-surface"
                    >
                      <span className="material-symbols-outlined text-[16px]">content_copy</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateElement(el.id, { locked: !el.locked }, true)}
                      aria-label={el.locked ? 'Unlock object' : 'Lock object'}
                      title={el.locked ? 'Unlock' : 'Lock'}
                      className={`p-1 rounded-sm ${
                        el.locked ? 'text-warning' : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[16px]">
                        {el.locked ? 'lock' : 'lock_open'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteElement(el.id)}
                      aria-label="Delete object"
                      title="Delete"
                      className="p-1 rounded-sm text-dark-error hover:opacity-80"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                    </button>
                  </div>
                )}

                <div
                  data-rotatable-box={el.id}
                  style={{
                    transform: rotation ? `rotate(${rotation}deg)` : undefined,
                    transformOrigin: 'center center',
                  }}
                  className={`relative h-full ${
                    isMarkedForErase
                      ? 'rounded ring-2 ring-rose-500 bg-rose-500/15'
                      : isSelected
                        ? 'rounded border-2 border-dark-secondary'
                        : ''
                  }`}
                >
                  {isSelected && (
                    <>
                      {/* Interactive 360° Free-Rotate Knob */}
                      {isRotatable && !el.locked && (
                        <div className="absolute -top-7 left-1/2 -translate-x-1/2 flex flex-col items-center pointer-events-none z-30">
                          {rotatingState?.id === el.id && (
                            <span
                              style={{ transform: `rotate(${-rotation}deg)` }}
                              className="mb-1 px-1.5 py-0.5 rounded bg-dark-surface-container-highest border border-dark-primary font-mono text-[10px] text-dark-on-surface shadow-sm whitespace-nowrap"
                            >
                              {rotatingState.angle}°
                            </span>
                          )}
                          <button
                            type="button"
                            aria-label="Rotate element"
                            title="Drag to rotate in any direction (Hold Shift for 15° snap)"
                            onPointerDown={(e) => {
                              e.stopPropagation();
                              const box = e.currentTarget
                                .closest('[data-rotatable-box]')
                                ?.getBoundingClientRect();
                              if (!box) return;
                              rotateRef.current = {
                                id: el.id,
                                centerX: box.left + box.width / 2,
                                centerY: box.top + box.height / 2,
                                moved: false,
                              };
                              setRotatingState({ id: el.id, angle: rotation });
                            }}
                            className="w-5 h-5 rounded-full bg-dark-primary border border-dark-on-primary text-dark-on-primary flex items-center justify-center shadow cursor-grab active:cursor-grabbing pointer-events-auto"
                          >
                            <span className="material-symbols-outlined text-[13px]">refresh</span>
                          </button>
                          <span className="w-px h-3 bg-dark-secondary" />
                        </div>
                      )}

                      <span className="absolute -top-1.5 -left-1.5 w-2.5 h-2.5 rounded-sm bg-dark-on-surface border border-dark-secondary pointer-events-none" />
                      <span className="absolute -top-1.5 -right-1.5 w-2.5 h-2.5 rounded-sm bg-dark-on-surface border border-dark-secondary pointer-events-none" />
                      <span className="absolute -bottom-1.5 -left-1.5 w-2.5 h-2.5 rounded-sm bg-dark-on-surface border border-dark-secondary pointer-events-none" />
                      {!el.locked && (el.type === 'shape' || el.type === 'image' || el.type === 'text' || el.type === 'sticky' || el.type === 'alphabet3d') ? (
                        <button
                          type="button"
                          aria-label="Resize element"
                          title="Drag to resize"
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            resizeRef.current = {
                              id: el.id,
                              startClientX: e.clientX,
                              startClientY: e.clientY,
                              origW: el.width,
                              origH: el.height,
                              origRotation: rotation,
                              moved: false,
                            };
                          }}
                          className="absolute -bottom-2 -right-2 w-3.5 h-3.5 rounded-sm bg-dark-primary border border-dark-on-primary cursor-nwse-resize pointer-events-auto z-30"
                        />
                      ) : (
                        <span className="absolute -bottom-1.5 -right-1.5 w-2.5 h-2.5 rounded-sm bg-dark-on-surface border border-dark-secondary pointer-events-none" />
                      )}
                    </>
                  )}
                  <div
                    className="w-full h-full"
                    style={
                      flipTransform
                        ? { transform: flipTransform, transformOrigin: 'center center' }
                        : undefined
                    }
                  >

                  {el.type === 'header' && (
                    <div className="flex flex-col gap-1">
                      <span
                        className={`font-mono text-mono-sm ${
                          isLightBoard ? 'text-light-tertiary' : 'text-dark-tertiary'
                        }`}
                      >
                        {el.kicker}
                      </span>
                      {isEditing ? (
                        <input
                          type="text"
                          value={editDraft}
                          onChange={(e) => setEditDraft(e.target.value)}
                          onBlur={() => commitInlineEdit(el)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') commitInlineEdit(el);
                            if (e.key === 'Escape') setEditingId(null);
                          }}
                          autoFocus
                          className="font-headline text-headline-lg bg-dark-surface-container px-2 py-0.5 rounded border border-dark-primary text-dark-on-surface outline-none"
                        />
                      ) : (
                        <h1
                          className={`font-headline text-headline-lg ${
                            isLightBoard ? 'text-light-on-background' : 'text-dark-on-surface'
                          }`}
                        >
                          {el.title}
                        </h1>
                      )}
                    </div>
                  )}

                  {el.type === 'sticky' && (
                    <div
                      className={`p-3 rounded border ${
                        isLightBoard
                          ? 'bg-light-surface-container-high border-light-tertiary/50 text-light-on-surface'
                          : 'bg-dark-surface-container-high border-dark-tertiary/50 text-dark-on-surface'
                      }`}
                      style={el.color ? { borderColor: `${el.color}80` } : undefined}
                    >
                      {isEditing ? (
                        <div className="flex flex-col gap-1">
                          <textarea
                            ref={editTextareaRef}
                            value={editDraft}
                            placeholder={placeholderVisible ? DEFAULT_STICKY_PLACEHOLDER : ''}
                            onPointerDown={(e) => e.stopPropagation()}
                            onChange={(e) => {
                              setEditDraft(e.target.value);
                              if (placeholderVisible) setPlaceholderVisible(false);
                            }}
                            onBlur={() => commitInlineEdit(el)}
                            onKeyDown={(e) => {
                              if (
                                (e.key === 'Backspace' || e.key === 'Delete') &&
                                placeholderVisible &&
                                editDraft === ''
                              ) {
                                e.preventDefault();
                                setPlaceholderVisible(false);
                                return;
                              }
                              if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                commitInlineEdit(el);
                              }
                              if (e.key === 'Escape') {
                                setEditingId(null);
                                setPlaceholderVisible(false);
                              }
                            }}
                            rows={3}
                            autoFocus
                            className="w-full bg-transparent font-body text-body-md outline-none resize-none placeholder:text-light-on-surface-variant/75 dark:placeholder:text-dark-on-surface-variant/75"
                          />
                          {renderInlineRepeaterHint(el)}
                        </div>
                      ) : (
                        <p
                          className={`font-body text-body-md ${el.bold ? 'font-bold' : ''} ${
                            el.italic ? 'italic' : ''
                          } ${el.align === 'center' ? 'text-center' : 'text-left'}`}
                        >
                          {el.text}
                        </p>
                      )}
                    </div>
                  )}

                  {el.type === 'diagram' && el.diagramKind && (
                    <DiagramRenderer kind={el.diagramKind} surface={surface} />
                  )}

                  {el.type === 'equation' && (
                    <div
                      className={`px-5 py-3 rounded ${
                        isSelected
                          ? isLightBoard
                            ? 'bg-light-surface-container'
                            : 'bg-dark-surface-container'
                          : isLightBoard
                            ? 'bg-light-surface-container border border-light-outline-variant'
                            : 'bg-dark-surface-container border border-dark-outline-variant'
                      }`}
                    >
                      <p
                        className={`font-mono text-title-lg tabular-nums ${el.bold ? 'font-bold' : ''} ${
                          el.italic ? 'italic' : ''
                        } ${el.align === 'center' ? 'text-center' : 'text-left'}`}
                        style={{
                          color: isLightBoard ? '#1A1B21' : el.color || '#E2E2E9',
                        }}
                      >
                        {el.formula}
                      </p>
                    </div>
                  )}

                  {el.type === 'text' && (
                    <div className="px-2 py-1">
                      {isEditing ? (
                        <div className="flex flex-col gap-1">
                          <textarea
                            ref={editTextareaRef}
                            value={editDraft}
                            placeholder={placeholderVisible ? DEFAULT_TEXT_PLACEHOLDER : ''}
                            onPointerDown={(e) => e.stopPropagation()}
                            onChange={(e) => {
                              setEditDraft(e.target.value);
                              if (placeholderVisible) setPlaceholderVisible(false);
                            }}
                            onBlur={() => commitInlineEdit(el)}
                            onKeyDown={(e) => {
                              if (
                                (e.key === 'Backspace' || e.key === 'Delete') &&
                                placeholderVisible &&
                                editDraft === ''
                              ) {
                                e.preventDefault();
                                setPlaceholderVisible(false);
                                return;
                              }
                              if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                commitInlineEdit(el);
                              }
                              if (e.key === 'Escape') {
                                setEditingId(null);
                                setPlaceholderVisible(false);
                              }
                            }}
                            rows={2}
                            autoFocus
                            className="w-full bg-dark-surface-container/90 px-2 py-1 rounded border border-dark-primary font-body text-body-lg text-dark-on-surface placeholder:text-dark-on-surface-variant/75 outline-none resize-none"
                          />
                          {renderInlineRepeaterHint(el)}
                        </div>
                      ) : (
                        <p
                          className={`${
                            el.mono ? 'font-mono tabular-nums leading-relaxed' : 'font-body'
                          } text-body-lg whitespace-pre-wrap ${el.bold ? 'font-bold' : ''} ${
                            el.italic ? 'italic' : ''
                          } ${el.align === 'center' ? 'text-center' : 'text-left'}`}
                          style={{
                            color: isLightBoard
                              ? el.color === '#E2E2E9' || !el.color
                                ? '#1A1B21'
                                : el.color
                              : el.color || '#E2E2E9',
                          }}
                        >
                          {el.text}
                        </p>
                      )}
                    </div>
                  )}

                  {el.type === 'shape' && el.shapeKind && (
                    <div data-shape-id={el.id} className="w-full h-full">
                      <ShapeRenderer
                        kind={el.shapeKind}
                        color={el.color}
                        strokeWidth={el.strokeWidth}
                        isLightBoard={isLightBoard}
                        numberLineConfig={el.numberLineConfig}
                      />
                    </div>
                  )}

                  {el.type === 'image' && el.src && (
                    <img
                      src={el.src}
                      alt={el.alt || 'Inserted image'}
                      draggable={false}
                      referrerPolicy="no-referrer"
                      className="w-full h-auto rounded border border-dark-outline-variant"
                    />
                  )}

                  {el.type === 'alphabet3d' && (
                    <div data-alphabet-id={el.id} className="w-full h-full">
                      <Alphabet3DCard
                        item={getAlphabetById(el.alphabetId)}
                        isLightBoard={isLightBoard}
                      />
                    </div>
                  )}
                  </div>
                </div>
              </div>
            );
          })}
      </div>

      {/* Interactive HTML5 Freehand Drawing Canvas */}
      <canvas
        ref={canvasRef}
        id="draw-canvas"
        className={`absolute inset-0 w-full h-full pointer-events-none ${
          isInkTool || isSelectEraser ? 'z-20' : 'z-10'
        }`}
      />

      {/* Select & Erase Marquee Selection Box */}
      {isSelectEraser && selectMarquee && (
        <div
          className="pointer-events-none absolute border-2 border-dashed border-rose-500 bg-rose-500/15 rounded-sm z-30"
          style={{
            left: originX + selectMarquee.x1 * scale,
            top: originY + selectMarquee.y1 * scale,
            width: Math.max(2, (selectMarquee.x2 - selectMarquee.x1) * scale),
            height: Math.max(2, (selectMarquee.y2 - selectMarquee.y1) * scale),
          }}
        />
      )}

      {/* Drag & Erase Circular Brush Ring Preview */}
      {isDragEraser && eraserCursorPos && (
        <div
          className="pointer-events-none absolute rounded-full border-2 border-rose-400 bg-rose-400/15 -translate-x-1/2 -translate-y-1/2 z-30"
          style={{
            left: eraserCursorPos.x,
            top: eraserCursorPos.y,
            width: Math.max(12, strokeSize * 4 * scale),
            height: Math.max(12, strokeSize * 4 * scale),
          }}
        />
      )}

      {/* Floating Eraser Mode & Target Filter Bar */}
      {activeTool === 'eraser' && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="absolute top-3 left-4 z-[25] inline-flex flex-wrap items-center gap-1 p-1 rounded-md bg-light-surface-container-high/95 dark:bg-dark-surface-container-high/95 backdrop-blur-sm border border-light-outline-variant dark:border-dark-outline-variant shadow-md max-w-[calc(100%-32px)]"
        >
          <button
            type="button"
            onClick={() => onChangeEraserMode('drag')}
            aria-pressed={eraserMode === 'drag'}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-sm font-label text-label-sm transition-colors ${
              eraserMode === 'drag'
                ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">ink_eraser</span>
            <span>Drag &amp; Erase</span>
          </button>
          <button
            type="button"
            onClick={() => onChangeEraserMode('stroke')}
            aria-pressed={eraserMode === 'stroke'}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-sm font-label text-label-sm transition-colors ${
              eraserMode === 'stroke'
                ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            <span className="material-symbols-outlined text-[15px]">select_all</span>
            <span>Select &amp; Erase</span>
          </button>

          {eraserMode === 'stroke' && (
            <>
              <span className="w-px h-4 bg-light-outline-variant dark:bg-dark-outline-variant mx-0.5" />
              <div className="inline-flex items-center gap-0.5" role="group" aria-label="Select and erase target">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'ink', label: 'Ink' },
                    { id: 'shapes', label: 'Shapes' },
                    { id: 'text', label: 'Text & Tables' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setEraserFilter(opt.id)}
                    aria-pressed={eraserFilter === opt.id}
                    className={`px-2 py-1 rounded-sm font-mono text-[11px] transition-colors ${
                      eraserFilter === opt.id
                        ? 'bg-rose-500/20 text-rose-600 dark:text-rose-300 border border-rose-500/50'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface border border-transparent'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}

      {/* Floating Pan & Zoom Quick Controls (when using Hand tool or zoomed/panned) */}
      {(activeTool === 'hand' || zoom !== 100 || Math.abs(pan.x) > 12 || Math.abs(pan.y) > 12) && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-4 left-4 z-30 inline-flex items-center gap-1 p-1 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant shadow-md"
        >
          <button
            type="button"
            onClick={() => onZoomChange(Math.max(50, zoom - 25))}
            aria-label="Zoom out"
            title="Zoom out"
            className="inline-flex items-center justify-center w-7 h-7 rounded-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-highest dark:hover:bg-dark-surface-container-highest"
          >
            <span className="material-symbols-outlined text-[16px]">remove</span>
          </button>
          <button
            type="button"
            onClick={() => {
              zoomHistoryRef.current = [];
              onZoomChange(100, { x: 0, y: 0 });
            }}
            title="Reset zoom and center board"
            className="px-2 py-1 font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums hover:text-light-primary dark:hover:text-dark-primary"
          >
            {zoom}%
          </button>
          <button
            type="button"
            onClick={() => onZoomChange(Math.min(250, zoom + 25))}
            aria-label="Zoom in"
            title="Zoom in"
            className="inline-flex items-center justify-center w-7 h-7 rounded-sm text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-highest dark:hover:bg-dark-surface-container-highest"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
          </button>
          {(Math.abs(pan.x) > 12 || Math.abs(pan.y) > 12) && (
            <>
              <span className="w-px h-4 bg-light-outline-variant dark:bg-dark-outline-variant mx-0.5" />
              <button
                type="button"
                onClick={() => {
                  zoomHistoryRef.current = [];
                  onZoomChange(100, { x: 0, y: 0 });
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-sm font-label text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-highest dark:hover:bg-dark-surface-container-highest"
              >
                <span className="material-symbols-outlined text-[15px]">center_focus_strong</span>
                <span>Reset</span>
              </button>
            </>
          )}
        </div>
      )}

      {/* Floating Ink Repeater Action (Detect handwritten 'count 1 to n' or 'table of n') */}
      {(hasDrawableInk || inkNotice) && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-4 right-4 z-20 flex flex-col items-end gap-1.5"
        >
          {inkNotice && (
            <div className="px-2.5 py-1 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant shadow-md font-label text-label-sm text-light-on-surface dark:text-dark-on-surface">
              {inkNotice}
            </div>
          )}
          {hasDrawableInk && (
            <button
              type="button"
              disabled={isRecognizingInk}
              onClick={onRecognizeInkCommand}
              title='Read handwritten "count 1 to n" or "table of n" ink and print on board'
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary shadow-md font-label text-label-sm text-light-on-surface dark:text-dark-on-surface disabled:opacity-60 transition-colors"
            >
              <span className="material-symbols-outlined text-[16px] text-light-primary dark:text-dark-primary">
                auto_fix_high
              </span>
              <span>{isRecognizingInk ? 'Scanning Ink...' : 'Ink -> Count / Table'}</span>
            </button>
          )}
        </div>
      )}

      {/* Drag-and-Drop Overlay for Images & Text from Google or Local Files */}
      {isDragOver && (
        <div className="pointer-events-none absolute inset-3 z-40 rounded-md border-2 border-dashed border-dark-primary bg-dark-primary/10 flex items-center justify-center backdrop-blur-[1px]">
          <div className="px-4 py-2.5 rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-high border border-dark-primary shadow-lg flex items-center gap-2.5 text-light-on-surface dark:text-dark-on-surface">
            <span className="material-symbols-outlined text-[20px] text-dark-primary">add_photo_alternate</span>
            <span className="font-label text-label-lg">Drop image or text onto board</span>
          </div>
        </div>
      )}

      {children}
    </main>
  );
}
