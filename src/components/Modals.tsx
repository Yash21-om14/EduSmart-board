import { useState, useEffect, useRef, useCallback } from 'react';
import type { BoardDocument, BoardPage, BoardSurface, EraserMode, StrokePath, StrokePoint } from '../types/whiteboard';
import { DiagramRenderer } from './DiagramRenderer';
import {
  drawStrokesOnCanvas,
  findStrokesAtPoint,
  findStrokesInRect,
  normalizeRect,
  type LogicalRect,
} from '../utils/strokeGeometry';
import { PagePatternOverlay } from './PagePatternOverlay';
import { ShapeRenderer } from './ShapeRenderer';
import { getAlphabetById } from '../data/alphabetCatalog';
import { Alphabet3DCard } from './AlphabetPictureArt';

/* -------------------------------------------------------------------------- */
/* Equation Editor Modal                                                      */
/* -------------------------------------------------------------------------- */

interface EquationModalProps {
  open: boolean;
  initialFormula: string;
  mode: 'create' | 'edit';
  onClose: () => void;
  onSubmit: (formula: string) => void;
}

const MATH_SYMBOLS = ['θ', 'φ', 'α', 'v₀', '²', '³', '√', 'π', 'Δ', '→', '·', '±', '≈', '∫', '∑', '∞'];

export function EquationModal({
  open,
  initialFormula,
  mode,
  onClose,
  onSubmit,
}: EquationModalProps) {
  const [formula, setFormula] = useState(initialFormula);

  useEffect(() => {
    setFormula(initialFormula);
  }, [initialFormula, open]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Equation Editor"
        className="w-full max-w-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-xl flex flex-col gap-gutter-md"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary">
              functions
            </span>
            <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
              {mode === 'edit' ? 'Edit Equation Block' : 'Insert Equation Block'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {MATH_SYMBOLS.map((sym) => (
            <button
              key={sym}
              type="button"
              onClick={() => setFormula((prev) => prev + sym)}
              className="px-2.5 py-1 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface transition-colors"
            >
              {sym}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={formula}
          onChange={(e) => setFormula(e.target.value)}
          placeholder="e.g. F = G · (m₁ · m₂) / r²"
          autoFocus
          onKeyDown={(e) => {
            if (e.key === 'Enter' && formula.trim()) {
              onSubmit(formula.trim());
            }
          }}
          className="w-full px-3 py-2.5 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant font-mono text-title-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
        />

        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!formula.trim()}
            onClick={() => onSubmit(formula.trim())}
            className="px-4 py-1.5 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-lg disabled:opacity-40"
          >
            {mode === 'edit' ? 'Save Equation' : 'Add to Board'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Share & Export Modal                                                       */
/* -------------------------------------------------------------------------- */

interface ShareModalProps {
  open: boolean;
  board: BoardDocument;
  onClose: () => void;
  onExportJson: () => void;
  onExportPng: () => void;
}

export function ShareModal({
  open,
  board,
  onClose,
  onExportJson,
  onExportPng,
}: ShareModalProps) {
  const [copied, setCopied] = useState(false);
  const [accessMode, setAccessMode] = useState<'view' | 'edit'>('view');

  if (!open) return null;

  const shareUrl = `${window.location.origin}/?board=${encodeURIComponent(board.id)}&mode=${accessMode}`;

  function handleCopy() {
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Share Board"
        className="w-full max-w-md rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-xl flex flex-col gap-gutter-md"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
            Share & Export Board
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
            Link Permission
          </span>
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
            <button
              type="button"
              onClick={() => setAccessMode('view')}
              className={`py-1.5 rounded-sm font-label text-label-sm transition-colors ${
                accessMode === 'view'
                  ? 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest text-light-on-surface dark:text-dark-on-surface'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              Students Can View
            </button>
            <button
              type="button"
              onClick={() => setAccessMode('edit')}
              className={`py-1.5 rounded-sm font-label text-label-sm transition-colors ${
                accessMode === 'edit'
                  ? 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest text-light-on-surface dark:text-dark-on-surface'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
              }`}
            >
              Collaborators Can Edit
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="text"
            readOnly
            value={shareUrl}
            className="flex-1 px-3 py-2 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-sm text-light-on-surface-variant dark:text-dark-on-surface-variant"
          />
          <button
            type="button"
            onClick={handleCopy}
            className="px-3 py-2 rounded bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-lg whitespace-nowrap"
          >
            {copied ? 'Copied' : 'Copy Link'}
          </button>
        </div>

        <div className="h-px bg-light-outline-variant dark:bg-dark-outline-variant" />

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              onExportPng();
              onClose();
            }}
            className="flex items-center justify-center gap-1.5 px-3 py-2 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
          >
            <span className="material-symbols-outlined text-[18px]">image</span>
            <span>Download PNG</span>
          </button>
          <button
            type="button"
            onClick={onExportJson}
            className="flex items-center justify-center gap-1.5 px-3 py-2 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
          >
            <span className="material-symbols-outlined text-[18px]">data_object</span>
            <span>Export JSON</span>
          </button>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Boards Library Modal (Opened via Back Arrow)                               */
/* -------------------------------------------------------------------------- */

interface BoardsLibraryModalProps {
  open: boolean;
  boards: BoardDocument[];
  activeBoardId: string;
  onClose: () => void;
  onSelectBoard: (id: string) => void;
  onCreateBoard: (title: string, subject: string) => void;
  onDeleteBoard: (id: string) => void;
}

export function BoardsLibraryModal({
  open,
  boards,
  activeBoardId,
  onClose,
  onSelectBoard,
  onCreateBoard,
  onDeleteBoard,
}: BoardsLibraryModalProps) {
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState('');

  if (!open) return null;

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onCreateBoard(newTitle.trim(), newSubject.trim() || 'General Lecture');
    setNewTitle('');
    setNewSubject('');
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="SmartBoard Studio Library"
        className="w-full max-w-2xl rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-lg shadow-xl flex flex-col gap-gutter-md max-h-[85vh]"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container flex items-center justify-center">
              <span className="material-symbols-outlined text-[18px]">space_dashboard</span>
            </div>
            <div>
              <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                SmartBoard Studio Library
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Select a lecture board or create a new workspace
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close library"
            className="p-1.5 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <form onSubmit={handleCreate} className="flex flex-wrap sm:flex-nowrap gap-2">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="New board title (e.g. Electromagnetism — Gauss's Law)"
            className="flex-1 min-w-[200px] px-3 py-2 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
          />
          <input
            type="text"
            value={newSubject}
            onChange={(e) => setNewSubject(e.target.value)}
            placeholder="Course / Topic"
            className="w-full sm:w-44 px-3 py-2 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-body text-body-md text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
          />
          <button
            type="submit"
            disabled={!newTitle.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-lg disabled:opacity-40 whitespace-nowrap"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>New Board</span>
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 overflow-y-auto pr-1">
          {boards.map((board) => {
            const isCurrent = board.id === activeBoardId;
            return (
              <div
                key={board.id}
                onClick={() => {
                  onSelectBoard(board.id);
                  onClose();
                }}
                className={`p-3.5 rounded-md border cursor-pointer transition-colors flex flex-col justify-between gap-3 ${
                  isCurrent
                    ? 'bg-light-surface-container-high dark:bg-dark-surface-container-high border-light-primary dark:border-dark-primary'
                    : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant hover:border-light-outline dark:hover:border-dark-outline'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="font-mono text-mono-sm text-light-tertiary dark:text-dark-tertiary">
                      {board.subject}
                    </span>
                    <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface mt-0.5">
                      {board.title}
                    </h3>
                  </div>
                  {boards.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteBoard(board.id);
                      }}
                      aria-label={`Delete ${board.title}`}
                      className="p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error dark:hover:text-dark-error"
                    >
                      <span className="material-symbols-outlined text-[16px]">delete</span>
                    </button>
                  )}
                </div>
                <div className="flex items-center justify-between font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span className="tabular-nums">{board.pages.length} pages</span>
                  <span>{isCurrent ? 'Active Board' : board.updatedAt}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Presentation Mode Overlay                                                  */
/* -------------------------------------------------------------------------- */

interface PresentationOverlayProps {
  open: boolean;
  boardTitle: string;
  surface: BoardSurface;
  pages: BoardPage[];
  currentPageIndex: number;
  initialColor: string;
  initialSize: number;
  initialEraserMode: EraserMode;
  canUndo: boolean;
  onSelectPage: (index: number) => void;
  onAddStroke: (stroke: StrokePath) => void;
  onRemoveStrokes: (ids: string[]) => void;
  onUndo: () => void;
  onClearInk: () => void;
  onClose: () => void;
}

const PRESENT_COLORS = ['#4CD7F6', '#D2BBFF', '#10B981', '#F59E0B', '#E2E2E9'];
const PRESENT_LOGICAL_W = 768;
const PRESENT_LOGICAL_H = 520;

export function PresentationOverlay({
  open,
  boardTitle,
  surface,
  pages,
  currentPageIndex,
  initialColor,
  initialSize,
  initialEraserMode,
  canUndo,
  onSelectPage,
  onAddStroke,
  onRemoveStrokes,
  onUndo,
  onClearInk,
  onClose,
}: PresentationOverlayProps) {
  const [presentTool, setPresentTool] = useState<
    'pen' | 'highlighter' | 'drag-erase' | 'select-erase' | 'hand' | 'laser'
  >('pen');
  const [penColor, setPenColor] = useState<string>(initialColor);
  const [penSize] = useState<number>(initialSize);
  const [laserPos, setLaserPos] = useState<{ x: number; y: number } | null>(null);
  const [eraserCursorPos, setEraserCursorPos] = useState<{ x: number; y: number } | null>(null);
  const [selectMarquee, setSelectMarquee] = useState<LogicalRect | null>(null);
  const selectStartRef = useRef<StrokePoint | null>(null);
  const [highlightedIds, setHighlightedIds] = useState<string[]>([]);

  const [presentZoom, setPresentZoom] = useState<number>(100);
  const [presentPan, setPresentPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const panStartRef = useRef({ clientX: 0, clientY: 0, panX: 0, panY: 0 });
  const panMovedRef = useRef(false);
  const zoomHistoryRef = useRef<{ zoom: number; pan: { x: number; y: number } }[]>([]);
  const clickTimerRef = useRef<number | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stageSize, setStageSize] = useState({ width: 1024, height: 640 });
  const [liveStroke, setLiveStroke] = useState<StrokePath | null>(null);
  const livePointsRef = useRef<StrokePoint[]>([]);
  const isDrawingRef = useRef(false);

  useEffect(() => {
    setPenColor(initialColor);
  }, [initialColor, open]);

  useEffect(() => {
    if (open) {
      setPresentTool((prev) =>
        prev === 'drag-erase' || prev === 'select-erase'
          ? initialEraserMode === 'stroke'
            ? 'select-erase'
            : 'drag-erase'
          : prev
      );
      setPresentZoom(100);
      setPresentPan({ x: 0, y: 0 });
      zoomHistoryRef.current = [];
    }
    return () => {
      if (clickTimerRef.current !== null) {
        window.clearTimeout(clickTimerRef.current);
        clickTimerRef.current = null;
      }
    };
  }, [initialEraserMode, open]);

  useEffect(() => {
    setHighlightedIds([]);
    setSelectMarquee(null);
    selectStartRef.current = null;
    setEraserCursorPos(null);
  }, [presentTool, open]);

  useEffect(() => {
    if (!open) return;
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
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        onSelectPage(Math.min(pages.length - 1, currentPageIndex + 1));
      }
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onSelectPage(Math.max(0, currentPageIndex - 1));
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, currentPageIndex, pages.length, onSelectPage, onClose]);

  const page = pages[currentPageIndex] || pages[0];
  const baseScale = Math.min(
    1.15,
    Math.max(0.5, Math.min((stageSize.width - 48) / PRESENT_LOGICAL_W, (stageSize.height - 48) / PRESENT_LOGICAL_H))
  );
  const scale = baseScale * (presentZoom / 100);
  const originX = (stageSize.width - PRESENT_LOGICAL_W * scale) / 2 + presentPan.x;
  const originY = (stageSize.height - PRESENT_LOGICAL_H * scale) / 2 + presentPan.y;

  const clientToLogical = useCallback(
    (clientX: number, clientY: number): StrokePoint => {
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      return {
        x: (clientX - rect.left - originX) / scale,
        y: (clientY - rect.top - originY) / scale,
      };
    },
    [originX, originY, scale]
  );

  const zoomAtClientPoint = useCallback(
    (targetZoom: number, clientX: number, clientY: number) => {
      const clamped = Math.max(50, Math.min(250, Math.round(targetZoom)));
      const rect = stageRef.current?.getBoundingClientRect();
      if (!rect) {
        setPresentZoom(clamped);
        return;
      }
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      const lx = (sx - originX) / scale;
      const ly = (sy - originY) / scale;
      const nextScale = baseScale * (clamped / 100);
      setPresentZoom(clamped);
      setPresentPan({
        x: Math.round(sx - lx * nextScale - (stageSize.width - PRESENT_LOGICAL_W * nextScale) / 2),
        y: Math.round(sy - ly * nextScale - (stageSize.height - PRESENT_LOGICAL_H * nextScale) / 2),
      });
    },
    [baseScale, originX, originY, scale, stageSize.height, stageSize.width]
  );

  // Render existing board strokes + live stroke on the presentation canvas
  useEffect(() => {
    if (!open) return;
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
  }, [open, page.strokes, page.inkVisible, liveStroke, highlightedIds, stageSize, originX, originY, scale]);

  if (!open) return null;

  const isLightBoard = surface === 'whiteboard';
  const pagePattern = page.pattern || 'dots';
  const surfaceClass =
    pagePattern === 'dots' ? `canvas-dots-${surface}` : `canvas-plain-${surface}`;

  function resetZoomAndPan() {
    zoomHistoryRef.current = [];
    setPresentZoom(100);
    setPresentPan({ x: 0, y: 0 });
  }

  function handleStagePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button === 1 || (presentTool === 'hand' && e.button === 0)) {
      e.currentTarget.setPointerCapture(e.pointerId);
      setIsPanning(true);
      panMovedRef.current = false;
      panStartRef.current = {
        clientX: e.clientX,
        clientY: e.clientY,
        panX: presentPan.x,
        panY: presentPan.y,
      };
      return;
    }

    if (presentTool === 'laser' || presentTool === 'hand' || e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = clientToLogical(e.clientX, e.clientY);

    if (presentTool === 'select-erase') {
      selectStartRef.current = pt;
      setSelectMarquee(normalizeRect(pt, pt));
      setHighlightedIds(findStrokesAtPoint(pt, page.strokes, 10));
      return;
    }

    isDrawingRef.current = true;
    livePointsRef.current = [pt];
    setLiveStroke({
      id: `stroke-${Date.now()}`,
      tool: presentTool === 'drag-erase' ? 'eraser' : presentTool,
      color: penColor,
      size: penSize,
      points: [pt],
    });
  }

  function handleStagePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (isPanning) {
      const dx = e.clientX - panStartRef.current.clientX;
      const dy = e.clientY - panStartRef.current.clientY;
      if (Math.hypot(dx, dy) > 4) {
        panMovedRef.current = true;
      }
      setPresentPan({
        x: panStartRef.current.panX + dx,
        y: panStartRef.current.panY + dy,
      });
      return;
    }

    if (presentTool === 'drag-erase' && stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      setEraserCursorPos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    } else if (eraserCursorPos) {
      setEraserCursorPos(null);
    }

    if (presentTool === 'laser') {
      setLaserPos({ x: e.clientX, y: e.clientY });
      return;
    }

    if (presentTool === 'select-erase') {
      const pt = clientToLogical(e.clientX, e.clientY);
      if (selectStartRef.current) {
        const rect = normalizeRect(selectStartRef.current, pt);
        setSelectMarquee(rect);
        const hits = findStrokesInRect(rect, page.strokes);
        const pointHits =
          Math.hypot(rect.x2 - rect.x1, rect.y2 - rect.y1) < 6
            ? findStrokesAtPoint(pt, page.strokes, 10)
            : [];
        setHighlightedIds(Array.from(new Set([...hits, ...pointHits])));
      } else {
        setHighlightedIds(findStrokesAtPoint(pt, page.strokes, 10));
      }
      return;
    }

    if (!isDrawingRef.current) return;
    const pt = clientToLogical(e.clientX, e.clientY);
    const pts = livePointsRef.current;
    const last = pts[pts.length - 1];
    if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 1.5) {
      const nextPts = [...pts, pt];
      livePointsRef.current = nextPts;
      setLiveStroke((prev) => (prev ? { ...prev, points: nextPts } : null));
    }
  }

  function handleStagePointerUp() {
    if (isPanning) {
      setIsPanning(false);
      return;
    }

    if (presentTool === 'select-erase' && selectStartRef.current) {
      if (highlightedIds.length > 0) {
        onRemoveStrokes(highlightedIds);
      }
      selectStartRef.current = null;
      setSelectMarquee(null);
      setHighlightedIds([]);
      return;
    }

    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const pts = livePointsRef.current;
    if (
      pts.length > 0 &&
      (presentTool === 'pen' || presentTool === 'highlighter' || presentTool === 'drag-erase')
    ) {
      onAddStroke({
        id: `stroke-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        tool: presentTool === 'drag-erase' ? 'eraser' : presentTool,
        color: penColor,
        size: penSize,
        points: pts,
      });
    }
    livePointsRef.current = [];
    setLiveStroke(null);
  }

  function handleStageClick(e: React.MouseEvent<HTMLDivElement>) {
    if (presentTool !== 'hand') return;
    if (panMovedRef.current) {
      panMovedRef.current = false;
      return;
    }

    if (e.detail >= 2) {
      if (clickTimerRef.current !== null) {
        window.clearTimeout(clickTimerRef.current);
        clickTimerRef.current = null;
      }
      if (presentZoom < 250) {
        zoomHistoryRef.current.push({ zoom: presentZoom, pan: presentPan });
        zoomAtClientPoint(presentZoom + 50, e.clientX, e.clientY);
      }
      return;
    }

    if (e.detail === 1) {
      const clientX = e.clientX;
      const clientY = e.clientY;
      if (clickTimerRef.current !== null) {
        window.clearTimeout(clickTimerRef.current);
      }
      clickTimerRef.current = window.setTimeout(() => {
        clickTimerRef.current = null;
        const prev = zoomHistoryRef.current.pop();
        if (prev) {
          setPresentZoom(prev.zoom);
          setPresentPan(prev.pan);
        } else if (presentZoom > 100) {
          const nextZoom = Math.max(100, presentZoom - 25);
          if (nextZoom === 100) {
            setPresentZoom(100);
            setPresentPan({ x: 0, y: 0 });
          } else {
            zoomAtClientPoint(nextZoom, clientX, clientY);
          }
        } else if (presentZoom < 100) {
          setPresentZoom(100);
          setPresentPan({ x: 0, y: 0 });
        }
      }, 220);
    }
  }

  function handleStageWheel(e: React.WheelEvent<HTMLDivElement>) {
    e.preventDefault();
    if (e.ctrlKey || e.metaKey || presentTool === 'hand') {
      const delta = e.deltaY < 0 ? 15 : -15;
      zoomAtClientPoint(presentZoom + delta, e.clientX, e.clientY);
      return;
    }
    setPresentPan((prev) => ({
      x: prev.x - e.deltaX,
      y: prev.y - e.deltaY,
    }));
  }

  const stageCursorClass = isPanning
    ? 'cursor-grabbing'
    : presentTool === 'hand'
      ? presentZoom > 100
        ? 'cursor-zoom-out'
        : 'cursor-grab'
      : presentTool === 'laser' || presentTool === 'drag-erase'
        ? 'cursor-none'
        : 'cursor-crosshair';

  return (
    <div className={`fixed inset-0 z-50 flex flex-col ${surfaceClass} select-none`}>
      {/* Top Presenter Bar */}
      <div className="px-6 py-3 flex items-center justify-between bg-black/45 backdrop-blur-sm text-white border-b border-white/10 z-20">
        <div className="flex items-center gap-3">
          <span className="font-mono text-mono-sm text-dark-tertiary">PRESENTATION MODE</span>
          <span className="font-title text-title-md">{boardTitle}</span>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-mono-sm tabular-nums">
            Slide {currentPageIndex + 1} / {pages.length}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-3 py-1 rounded bg-white/15 hover:bg-white/25 font-label text-label-sm"
          >
            <span className="material-symbols-outlined text-[16px]">close</span>
            <span>Exit (Esc)</span>
          </button>
        </div>
      </div>

      {/* Interactive Presentation Slide Stage */}
      <div
        ref={stageRef}
        onPointerDown={handleStagePointerDown}
        onPointerMove={handleStagePointerMove}
        onPointerUp={handleStagePointerUp}
        onClick={handleStageClick}
        onWheel={handleStageWheel}
        onPointerLeave={() => {
          setLaserPos(null);
          setEraserCursorPos(null);
          handleStagePointerUp();
        }}
        className={`flex-1 relative overflow-hidden ${stageCursorClass}`}
      >
        {/* Scaled & Panned Notebook / Grid Ruling Overlay */}
        <PagePatternOverlay
          pattern={pagePattern}
          surface={surface}
          originX={originX}
          originY={originY}
          scale={scale}
          idPrefix="present"
        />

        {/* Scaled Slide Elements */}
        <div
          style={{
            position: 'absolute',
            left: originX,
            top: originY,
            width: PRESENT_LOGICAL_W,
            height: PRESENT_LOGICAL_H,
            transform: `scale(${scale})`,
            transformOrigin: '0 0',
          }}
          className="pointer-events-none z-10"
        >
          {page.elements
            .filter((el) => el.visible)
            .map((el) => {
              const transforms: string[] = [];
              if (el.rotation) transforms.push(`rotate(${el.rotation}deg)`);
              if (el.flipX) transforms.push('scaleX(-1)');
              if (el.flipY) transforms.push('scaleY(-1)');
              return (
                <div
                  key={el.id}
                  style={{
                    position: 'absolute',
                    left: el.x,
                    top: el.y,
                    width: el.width,
                    height: el.height,
                    transform: transforms.length > 0 ? transforms.join(' ') : undefined,
                    transformOrigin: 'center center',
                  }}
                >
                {el.type === 'header' && (
                  <div className="flex flex-col gap-1">
                    <span className={`font-mono text-mono-sm ${isLightBoard ? 'text-light-tertiary' : 'text-dark-tertiary'}`}>
                      {el.kicker}
                    </span>
                    <h1 className={`font-headline text-headline-lg ${isLightBoard ? 'text-light-on-background' : 'text-dark-on-surface'}`}>
                      {el.title}
                    </h1>
                  </div>
                )}
                {el.type === 'sticky' && (
                  <div
                    className={`p-3 rounded border ${
                      isLightBoard
                        ? 'bg-light-surface-container-high border-light-tertiary/50 text-light-on-surface'
                        : 'bg-dark-surface-container-high border-dark-tertiary/50 text-dark-on-surface'
                    }`}
                  >
                    <p className="font-body text-body-md">{el.text}</p>
                  </div>
                )}
                {el.type === 'diagram' && el.diagramKind && (
                  <DiagramRenderer kind={el.diagramKind} surface={surface} />
                )}
                {el.type === 'equation' && (
                  <div
                    className={`px-5 py-3 rounded border ${
                      isLightBoard
                        ? 'bg-light-surface-container border-light-outline-variant text-light-on-surface'
                        : 'bg-dark-surface-container border-dark-outline-variant text-dark-on-surface'
                    }`}
                  >
                    <p className="font-mono text-title-lg tabular-nums">{el.formula}</p>
                  </div>
                )}
                {el.type === 'text' && (
                  <p
                    className={`${
                      el.mono ? 'font-mono tabular-nums leading-relaxed' : 'font-body'
                    } text-body-lg whitespace-pre-wrap ${el.bold ? 'font-bold' : ''} ${
                      el.italic ? 'italic' : ''
                    } ${el.align === 'center' ? 'text-center' : 'text-left'}`}
                    style={{ color: el.color || (isLightBoard ? '#1A1B21' : '#E2E2E9') }}
                  >
                    {el.text}
                  </p>
                )}
                {el.type === 'shape' && el.shapeKind && (
                  <ShapeRenderer
                    kind={el.shapeKind}
                    color={el.color}
                    strokeWidth={el.strokeWidth}
                    isLightBoard={isLightBoard}
                    numberLineConfig={el.numberLineConfig}
                  />
                )}
                {el.type === 'image' && el.src && (
                  <img
                    src={el.src}
                    alt={el.alt || 'Slide graphic'}
                    referrerPolicy="no-referrer"
                    className="w-full h-auto rounded border border-dark-outline-variant"
                  />
                )}
                {el.type === 'alphabet3d' && (
                  <Alphabet3DCard
                    item={getAlphabetById(el.alphabetId)}
                    isLightBoard={isLightBoard}
                  />
                )}
              </div>
              );
            })}
        </div>

        {/* Live Annotation Ink Canvas */}
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none z-20" />

        {/* Select & Erase Marquee Selection Box */}
        {presentTool === 'select-erase' && selectMarquee && (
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
        {presentTool === 'drag-erase' && eraserCursorPos && (
          <div
            className="pointer-events-none absolute rounded-full border-2 border-rose-400 bg-rose-400/15 -translate-x-1/2 -translate-y-1/2 z-30"
            style={{
              left: eraserCursorPos.x,
              top: eraserCursorPos.y,
              width: Math.max(12, penSize * 4 * scale),
              height: Math.max(12, penSize * 4 * scale),
            }}
          />
        )}
      </div>

      {/* Bottom Slide & Annotation Controls */}
      <div className="px-6 py-2.5 flex flex-wrap items-center justify-between gap-3 bg-black/45 backdrop-blur-sm text-white border-t border-white/10 z-20">
        {/* Annotation Tools */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setPresentTool('pen')}
            aria-pressed={presentTool === 'pen'}
            title="Pen"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded font-label text-label-sm transition-colors ${
              presentTool === 'pen' ? 'bg-dark-primary-container text-dark-on-primary-container' : 'bg-white/10 hover:bg-white/20'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">draw</span>
            <span>Pen</span>
          </button>
          <button
            type="button"
            onClick={() => setPresentTool('highlighter')}
            aria-pressed={presentTool === 'highlighter'}
            title="Highlighter"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded font-label text-label-sm transition-colors ${
              presentTool === 'highlighter' ? 'bg-dark-primary-container text-dark-on-primary-container' : 'bg-white/10 hover:bg-white/20'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">ink_highlighter</span>
            <span>Highlight</span>
          </button>
          <button
            type="button"
            onClick={() => setPresentTool('drag-erase')}
            aria-pressed={presentTool === 'drag-erase'}
            title="Drag & Erase — Erase along brush path"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded font-label text-label-sm transition-colors ${
              presentTool === 'drag-erase' ? 'bg-dark-primary-container text-dark-on-primary-container' : 'bg-white/10 hover:bg-white/20'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">ink_eraser</span>
            <span>Drag Erase</span>
          </button>
          <button
            type="button"
            onClick={() => setPresentTool('select-erase')}
            aria-pressed={presentTool === 'select-erase'}
            title="Select & Erase — Click stroke or drag box to erase"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded font-label text-label-sm transition-colors ${
              presentTool === 'select-erase' ? 'bg-dark-primary-container text-dark-on-primary-container' : 'bg-white/10 hover:bg-white/20'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">select_all</span>
            <span>Select & Erase</span>
          </button>
          <button
            type="button"
            onClick={() => setPresentTool('hand')}
            aria-pressed={presentTool === 'hand'}
            title="Pan & Zoom — Drag to pan · Double-click zoom in · Click zoom out"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded font-label text-label-sm transition-colors ${
              presentTool === 'hand' ? 'bg-dark-primary-container text-dark-on-primary-container' : 'bg-white/10 hover:bg-white/20'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">pan_tool</span>
            <span>Pan & Zoom</span>
          </button>
          <button
            type="button"
            onClick={() => setPresentTool('laser')}
            aria-pressed={presentTool === 'laser'}
            title="Laser Pointer"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded font-label text-label-sm transition-colors ${
              presentTool === 'laser' ? 'bg-rose-600 text-white' : 'bg-white/10 hover:bg-white/20'
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">adjust</span>
            <span>Laser</span>
          </button>

          <div className="w-px h-5 bg-white/15 mx-1.5" />

          {/* Color Swatches */}
          <div className="flex items-center gap-1.5">
            {PRESENT_COLORS.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => {
                  setPenColor(color);
                  if (
                    presentTool === 'laser' ||
                    presentTool === 'drag-erase' ||
                    presentTool === 'select-erase' ||
                    presentTool === 'hand'
                  ) {
                    setPresentTool('pen');
                  }
                }}
                aria-label={`Select color ${color}`}
                className={`w-5 h-5 rounded-full transition-transform ${
                  penColor.toLowerCase() === color.toLowerCase()
                    ? 'ring-2 ring-white ring-offset-2 ring-offset-black scale-110'
                    : 'hover:scale-105'
                }`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>

          <div className="w-px h-5 bg-white/15 mx-1.5" />

          <button
            type="button"
            disabled={!canUndo}
            onClick={onUndo}
            aria-label="Undo annotation"
            className="inline-flex items-center justify-center w-8 h-8 rounded bg-white/10 hover:bg-white/20 disabled:opacity-35"
          >
            <span className="material-symbols-outlined text-[16px]">undo</span>
          </button>
          <button
            type="button"
            onClick={onClearInk}
            className="px-2.5 py-1.5 rounded bg-white/10 hover:bg-white/20 font-label text-label-sm"
          >
            Clear Ink
          </button>
        </div>

        {/* Zoom & Slide Navigation */}
        <div className="flex items-center gap-2">
          <div className="flex items-center rounded bg-white/10 p-0.5 mr-1">
            <button
              type="button"
              onClick={() => {
                const rect = stageRef.current?.getBoundingClientRect();
                const cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
                const cy = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
                zoomAtClientPoint(presentZoom - 25, cx, cy);
              }}
              aria-label="Zoom out slide"
              className="inline-flex items-center justify-center w-7 h-7 rounded hover:bg-white/15"
            >
              <span className="material-symbols-outlined text-[16px]">remove</span>
            </button>
            <button
              type="button"
              onClick={resetZoomAndPan}
              title="Reset zoom & pan to 100%"
              className="px-2 h-7 font-mono text-mono-sm tabular-nums hover:bg-white/15 rounded"
            >
              {presentZoom}%
            </button>
            <button
              type="button"
              onClick={() => {
                const rect = stageRef.current?.getBoundingClientRect();
                const cx = rect ? rect.left + rect.width / 2 : window.innerWidth / 2;
                const cy = rect ? rect.top + rect.height / 2 : window.innerHeight / 2;
                zoomAtClientPoint(presentZoom + 25, cx, cy);
              }}
              aria-label="Zoom in slide"
              className="inline-flex items-center justify-center w-7 h-7 rounded hover:bg-white/15"
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
            </button>
          </div>

          <button
            type="button"
            disabled={currentPageIndex <= 0}
            onClick={() => onSelectPage(Math.max(0, currentPageIndex - 1))}
            className="px-3 py-1.5 rounded bg-white/10 hover:bg-white/20 disabled:opacity-35 font-label text-label-lg"
          >
            Previous
          </button>
          <button
            type="button"
            disabled={currentPageIndex >= pages.length - 1}
            onClick={() => onSelectPage(Math.min(pages.length - 1, currentPageIndex + 1))}
            className="px-3 py-1.5 rounded bg-white/10 hover:bg-white/20 disabled:opacity-35 font-label text-label-lg"
          >
            Next Slide
          </button>
        </div>
      </div>

      {/* Subtle Red Laser Pointer */}
      {presentTool === 'laser' && laserPos && (
        <div
          className="pointer-events-none fixed w-3.5 h-3.5 rounded-full bg-rose-500 shadow-[0_0_12px_4px_rgba(244,63,94,0.65)] -translate-x-1/2 -translate-y-1/2 z-50"
          style={{ left: laserPos.x, top: laserPos.y }}
        />
      )}
    </div>
  );
}
