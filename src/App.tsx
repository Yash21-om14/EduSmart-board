import { useState, useEffect, useCallback, useRef } from 'react';
import { INITIAL_BOARDS } from './data/initialBoards';
import {
  DEFAULT_STICKY_PLACEHOLDER,
  DEFAULT_TEXT_PLACEHOLDER,
  isDefaultPlaceholderText,
  type AiChatMessage,
  type BoardDocument,
  type BoardElement,
  type BoardPage,
  type BoardSurface,
  type EraserMode,
  type NumberLineConfig,
  type PagePattern,
  type ShapeKind,
  type StrokePath,
  type ToolType,
} from './types/whiteboard';
import { TopToolbar } from './components/TopToolbar';
import { LeftDrawingToolbar } from './components/LeftDrawingToolbar';
import { RightInspector } from './components/RightInspector';
import { BottomPageBar } from './components/BottomPageBar';
import { WhiteboardStage } from './components/WhiteboardStage';
import { AiTutorDrawer } from './components/AiTutorDrawer';
import { VoiceInputDrawer } from './components/VoiceInputDrawer';
import {
  BoardsLibraryModal,
  EquationModal,
  PresentationOverlay,
  ShareModal,
} from './components/Modals';
import { NumberLineModal } from './components/NumberLineModal';
import { TableFormatModal } from './components/TableFormatModal';
import { Alphabet3DViewerModal } from './components/Alphabet3DViewerModal';
import { getAlphabetById, type AlphabetItem } from './data/alphabetCatalog';
import { getShapeMeta } from './data/shapeCatalog';
import { exportPageToPng } from './utils/exportBoardPng';
import {
  createElementsFromRepeaterCommand,
  parseBoardRepeaterCommand,
  type BoardRepeaterCommand,
  type TableOutputFormat,
} from './utils/numberTableGenerator';
import { renderInkSnapshot } from './utils/inkSnapshot';

const STORAGE_KEY = 'smartboard_studio_boards_v1';

function loadInitialBoards(): BoardDocument[] {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed as BoardDocument[];
      }
    }
  } catch {
    // Fallback to initial seed
  }
  return INITIAL_BOARDS;
}

export default function App() {
  const [boards, setBoards] = useState<BoardDocument[]>(loadInitialBoards);
  const [activeBoardId, setActiveBoardId] = useState<string>(() => loadInitialBoards()[0].id);
  const [pageIndex, setPageIndex] = useState<number>(0);

  // History stacks per board (stores snapshots of pages[])
  const [undoStack, setUndoStack] = useState<BoardPage[][]>([]);
  const [redoStack, setRedoStack] = useState<BoardPage[][]>([]);

  // Workspace UI state (matching Stitch initial defaults)
  const [activeTool, setActiveTool] = useState<ToolType>('pen');
  const [activeShape, setActiveShape] = useState<ShapeKind>('rectangle');
  const [eraserMode, setEraserMode] = useState<EraserMode>('drag');
  const [strokeColor, setStrokeColor] = useState<string>('#4CD7F6');
  const [strokeSize, setStrokeSize] = useState<number>(3);
  const [textBold, setTextBold] = useState<boolean>(false);
  const [textItalic, setTextItalic] = useState<boolean>(false);
  const [textAlign, setTextAlign] = useState<'left' | 'center'>('left');

  const [zoom, setZoom] = useState<number>(100);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [selectedElementId, setSelectedElementId] = useState<string | null>('p1-equation');

  const [saveStatus, setSaveStatus] = useState<'saved' | 'saving'>('saved');
  const [isDarkUi, setIsDarkUi] = useState<boolean>(true);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState<boolean>(false);

  // Modals & Drawers
  const [aiOpen, setAiOpen] = useState<boolean>(false);
  const [voiceOpen, setVoiceOpen] = useState<boolean>(false);
  const [voiceRecording, setVoiceRecording] = useState<boolean>(false);
  const [aiMessages, setAiMessages] = useState<AiChatMessage[]>([]);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [isRecognizingInk, setIsRecognizingInk] = useState<boolean>(false);
  const [inkNotice, setInkNotice] = useState<string | null>(null);
  const inkNoticeTimerRef = useRef<number | null>(null);

  const [shareOpen, setShareOpen] = useState<boolean>(false);
  const [boardsModalOpen, setBoardsModalOpen] = useState<boolean>(false);
  const [presentOpen, setPresentOpen] = useState<boolean>(false);
  const [equationModal, setEquationModal] = useState<{
    open: boolean;
    mode: 'create' | 'edit';
    targetId: string | null;
    formula: string;
  }>({ open: false, mode: 'create', targetId: null, formula: '' });

  const [numberLineModal, setNumberLineModal] = useState<{
    open: boolean;
    targetId: string | null;
    kind: ShapeKind;
    config?: NumberLineConfig;
  }>({ open: false, targetId: null, kind: 'number-line-int' });

  const [pendingTableChoice, setPendingTableChoice] = useState<{
    open: boolean;
    base: number;
    rows: number;
    x: number;
    y: number;
    color: string;
    bold?: boolean;
    italic?: boolean;
    replaceElementId?: string;
    removeStrokeIds?: string[];
  } | null>(null);

  const [alphabetViewerItem, setAlphabetViewerItem] = useState<AlphabetItem | null>(null);
  const [pendingEditRequest, setPendingEditRequest] = useState<{
    id: string;
    clearPlaceholder: boolean;
  } | null>(null);

  const activeBoard = boards.find((b) => b.id === activeBoardId) || boards[0];
  const safePageIndex = Math.min(pageIndex, Math.max(0, activeBoard.pages.length - 1));
  const currentPage = activeBoard.pages[safePageIndex] || activeBoard.pages[0];

  // Sync dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDarkUi);
  }, [isDarkUi]);

  // Persist boards to localStorage with brief saving state
  useEffect(() => {
    setSaveStatus('saving');
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(boards));
      } catch {
        // Ignore storage quota issues
      }
      setSaveStatus('saved');
    }, 280);
    return () => clearTimeout(timer);
  }, [boards]);

  // Sync fullscreen status
  useEffect(() => {
    function onFsChange() {
      setIsFullscreen(Boolean(document.fullscreenElement));
    }
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const updateBoardPages = useCallback(
    (updater: (pages: BoardPage[]) => BoardPage[], recordHistory = true) => {
      setBoards((prevBoards) =>
        prevBoards.map((board) => {
          if (board.id !== activeBoard.id) return board;
          if (recordHistory) {
            setUndoStack((prev) => [...prev.slice(-29), board.pages]);
            setRedoStack([]);
          }
          return {
            ...board,
            updatedAt: 'Just now',
            pages: updater(board.pages),
          };
        })
      );
    },
    [activeBoard.id]
  );

  const handleUndo = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const previousPages = prev[prev.length - 1];
      setRedoStack((r) => [...r, activeBoard.pages]);
      setBoards((boardsList) =>
        boardsList.map((b) => (b.id === activeBoard.id ? { ...b, pages: previousPages } : b))
      );
      return prev.slice(0, -1);
    });
  }, [activeBoard.id, activeBoard.pages]);

  const handleRedo = useCallback(() => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const nextPages = prev[prev.length - 1];
      setUndoStack((u) => [...u, activeBoard.pages]);
      setBoards((boardsList) =>
        boardsList.map((b) => (b.id === activeBoard.id ? { ...b, pages: nextPages } : b))
      );
      return prev.slice(0, -1);
    });
  }, [activeBoard.id, activeBoard.pages]);

  const handleAddStroke = useCallback(
    (stroke: StrokePath) => {
      updateBoardPages((pages) =>
        pages.map((p, idx) =>
          idx === safePageIndex ? { ...p, strokes: [...p.strokes, stroke] } : p
        )
      );
    },
    [safePageIndex, updateBoardPages]
  );

  const handleRemoveStrokes = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      updateBoardPages((pages) =>
        pages.map((p, idx) =>
          idx === safePageIndex
            ? { ...p, strokes: p.strokes.filter((s) => !idSet.has(s.id)) }
            : p
        )
      );
    },
    [safePageIndex, updateBoardPages]
  );

  const handleEraseSelection = useCallback(
    (strokeIds: string[], elementIds: string[]) => {
      if (strokeIds.length === 0 && elementIds.length === 0) return;
      const strokeSet = new Set(strokeIds);
      const elementSet = new Set(elementIds);
      const selectedTarget = selectedElementId
        ? currentPage.elements.find((el) => el.id === selectedElementId)
        : undefined;

      updateBoardPages((pages) =>
        pages.map((p, idx) =>
          idx === safePageIndex
            ? {
                ...p,
                strokes: p.strokes.filter((s) => !strokeSet.has(s.id)),
                elements: p.elements.filter((el) => !(elementSet.has(el.id) && !el.locked)),
              }
            : p
        )
      );

      if (selectedTarget && !selectedTarget.locked && elementSet.has(selectedTarget.id)) {
        setSelectedElementId(null);
      }
    },
    [currentPage.elements, safePageIndex, selectedElementId, updateBoardPages]
  );

  const handleUpdateElement = useCallback(
    (id: string, patch: Partial<BoardElement>, recordHistory = true) => {
      updateBoardPages(
        (pages) =>
          pages.map((p, idx) =>
            idx === safePageIndex
              ? {
                  ...p,
                  elements: p.elements.map((el) => (el.id === id ? { ...el, ...patch } : el)),
                }
              : p
          ),
        recordHistory
      );
    },
    [safePageIndex, updateBoardPages]
  );

  const handleDuplicateElement = useCallback(
    (id: string) => {
      const target = currentPage.elements.find((el) => el.id === id);
      if (!target) return;
      const clone: BoardElement = {
        ...target,
        id: `el-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        name: `${target.name} Copy`,
        x: target.x + 24,
        y: target.y + 24,
        locked: false,
      };
      updateBoardPages((pages) =>
        pages.map((p, idx) =>
          idx === safePageIndex ? { ...p, elements: [...p.elements, clone] } : p
        )
      );
      setSelectedElementId(clone.id);
    },
    [currentPage.elements, safePageIndex, updateBoardPages]
  );

  const handleDeleteElement = useCallback(
    (id: string) => {
      const target = currentPage.elements.find((el) => el.id === id);
      if (!target || target.locked) return;
      updateBoardPages((pages) =>
        pages.map((p, idx) =>
          idx === safePageIndex
            ? { ...p, elements: p.elements.filter((el) => el.id !== id) }
            : p
        )
      );
      if (selectedElementId === id) {
        setSelectedElementId(null);
      }
    },
    [currentPage.elements, safePageIndex, selectedElementId, updateBoardPages]
  );

  const handleCreateElementAt = useCallback(
    (type: 'text' | 'sticky' | 'shapes', x: number, y: number) => {
      const id = `el-${Date.now()}`;
      let newEl: BoardElement;
      if (type === 'sticky') {
        newEl = {
          id,
          name: 'Sticky Note',
          type: 'sticky',
          x: Math.max(0, x - 110),
          y: Math.max(0, y - 36),
          width: 220,
          visible: true,
          locked: false,
          color: strokeColor,
          bold: textBold,
          italic: textItalic,
          align: textAlign,
          text: DEFAULT_STICKY_PLACEHOLDER,
        };
      } else if (type === 'shapes') {
        const meta = getShapeMeta(activeShape);
        newEl = {
          id,
          name: meta.label,
          type: 'shape',
          x: Math.max(0, Math.round(x - meta.defaultWidth / 2)),
          y: Math.max(0, Math.round(y - meta.defaultHeight / 2)),
          width: meta.defaultWidth,
          height: meta.defaultHeight,
          visible: true,
          locked: false,
          color: strokeColor,
          shapeKind: activeShape,
          strokeWidth: strokeSize,
          numberLineConfig: meta.defaultNumberLineConfig
            ? {
                ...meta.defaultNumberLineConfig,
                ticks: [...meta.defaultNumberLineConfig.ticks],
                markedTicks: [...meta.defaultNumberLineConfig.markedTicks],
              }
            : undefined,
        };
      } else {
        newEl = {
          id,
          name: 'Text Block',
          type: 'text',
          x: Math.max(0, x - 120),
          y: Math.max(0, y - 16),
          width: 260,
          visible: true,
          locked: false,
          color: strokeColor,
          bold: textBold,
          italic: textItalic,
          align: textAlign,
          text: DEFAULT_TEXT_PLACEHOLDER,
        };
      }

      updateBoardPages((pages) =>
        pages.map((p, idx) =>
          idx === safePageIndex ? { ...p, elements: [...p.elements, newEl] } : p
        )
      );
      setSelectedElementId(id);
      setActiveTool('select');
      if (type === 'text' || type === 'sticky') {
        setPendingEditRequest({ id, clearPlaceholder: false });
      }
    },
    [
      activeShape,
      safePageIndex,
      strokeColor,
      strokeSize,
      textAlign,
      textBold,
      textItalic,
      updateBoardPages,
    ]
  );

  const handleInsertImage = useCallback(
    (dataUrl: string, fileName: string, x?: number, y?: number) => {
      const id = `img-${Date.now()}`;
      const imgWidth = 320;
      const imgEl: BoardElement = {
        id,
        name: fileName.replace(/\.[^/.]+$/, '') || 'Uploaded Image',
        type: 'image',
        x: x !== undefined ? Math.max(0, Math.round(x - imgWidth / 2)) : 180,
        y: y !== undefined ? Math.max(0, Math.round(y - 110)) : 120,
        width: imgWidth,
        visible: true,
        locked: false,
        src: dataUrl,
        alt: fileName,
      };
      updateBoardPages((pages) =>
        pages.map((p, idx) =>
          idx === safePageIndex ? { ...p, elements: [...p.elements, imgEl] } : p
        )
      );
      setSelectedElementId(id);
      setActiveTool('select');
    },
    [safePageIndex, updateBoardPages]
  );

  const showTemporaryInkNotice = useCallback((message: string) => {
    setInkNotice(message);
    if (inkNoticeTimerRef.current) {
      window.clearTimeout(inkNoticeTimerRef.current);
    }
    inkNoticeTimerRef.current = window.setTimeout(() => {
      setInkNotice(null);
      inkNoticeTimerRef.current = null;
    }, 3500);
  }, []);

  const handleInsertRepeaterCommand = useCallback(
    (command: BoardRepeaterCommand, x?: number, y?: number) => {
      const offset = (currentPage.elements.length % 4) * 18;
      const generated = createElementsFromRepeaterCommand(command, {
        x: x ?? 120 + offset,
        y: y ?? 110 + offset,
        color: strokeColor,
        bold: textBold,
        italic: textItalic,
      });
      updateBoardPages((pages) =>
        pages.map((p, idx) =>
          idx === safePageIndex ? { ...p, elements: [...p.elements, ...generated] } : p
        )
      );
      if (generated[0]) {
        setSelectedElementId(generated[0].id);
      }
      setActiveTool('select');
    },
    [currentPage.elements.length, safePageIndex, strokeColor, textBold, textItalic, updateBoardPages]
  );

  const handleExpandRepeaterCommand = useCallback(
    (sourceElement: BoardElement, command: BoardRepeaterCommand) => {
      if (command.kind === 'table' && !command.formatExplicit) {
        if (sourceElement.text) {
          handleUpdateElement(sourceElement.id, { text: sourceElement.text }, true);
        }
        setPendingTableChoice({
          open: true,
          base: command.base,
          rows: command.rows,
          x: sourceElement.x,
          y: sourceElement.y,
          color: sourceElement.color || strokeColor,
          bold: sourceElement.bold,
          italic: sourceElement.italic,
          replaceElementId: sourceElement.id,
        });
        return;
      }

      const generated = createElementsFromRepeaterCommand(command, {
        x: sourceElement.x,
        y: sourceElement.y,
        color: sourceElement.color || strokeColor,
        bold: sourceElement.bold,
        italic: sourceElement.italic,
      });
      updateBoardPages((pages) =>
        pages.map((p, idx) => {
          if (idx !== safePageIndex) return p;
          const nextElements: BoardElement[] = [];
          for (const item of p.elements) {
            if (item.id === sourceElement.id) {
              nextElements.push(...generated);
            } else {
              nextElements.push(item);
            }
          }
          return { ...p, elements: nextElements };
        })
      );
      if (generated[0]) {
        setSelectedElementId(generated[0].id);
      }
      setActiveTool('select');
    },
    [handleUpdateElement, safePageIndex, strokeColor, updateBoardPages]
  );

  const handleConfirmPendingTableFormat = useCallback(
    (format: TableOutputFormat, rows: number) => {
      if (!pendingTableChoice) return;
      const choice = pendingTableChoice;
      const generated = createElementsFromRepeaterCommand(
        {
          kind: 'table',
          base: choice.base,
          rows,
          format,
          formatExplicit: true,
        },
        {
          x: choice.x,
          y: choice.y,
          color: choice.color,
          bold: choice.bold,
          italic: choice.italic,
        }
      );

      const removeStrokeSet = choice.removeStrokeIds
        ? new Set(choice.removeStrokeIds)
        : null;

      updateBoardPages((pages) =>
        pages.map((p, idx) => {
          if (idx !== safePageIndex) return p;
          let nextElements: BoardElement[];
          if (choice.replaceElementId) {
            nextElements = [];
            for (const item of p.elements) {
              if (item.id === choice.replaceElementId) {
                nextElements.push(...generated);
              } else {
                nextElements.push(item);
              }
            }
          } else {
            nextElements = [...p.elements, ...generated];
          }
          return {
            ...p,
            strokes: removeStrokeSet
              ? p.strokes.filter((s) => !removeStrokeSet.has(s.id))
              : p.strokes,
            elements: nextElements,
          };
        })
      );

      if (generated[0]) {
        setSelectedElementId(generated[0].id);
      }
      setActiveTool('select');
      setPendingTableChoice(null);
    },
    [pendingTableChoice, safePageIndex, updateBoardPages]
  );

  const handleRecognizeInkCommand = useCallback(async () => {
    const snapshot = renderInkSnapshot(currentPage.strokes);
    if (!snapshot) {
      showTemporaryInkNotice('Write "count 1 to n" or "table of n" with Pen first.');
      return;
    }

    setIsRecognizingInk(true);
    try {
      const res = await fetch('/api/recognize-repeater', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageBase64: snapshot.imageBase64 }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not scan handwriting');
      }

      const parsed = data.recognized ? parseBoardRepeaterCommand(data.commandText || '') : null;
      if (!parsed) {
        const heard = typeof data.transcription === 'string' && data.transcription.trim()
          ? `Read "${data.transcription.trim()}" — try "count 1 to n" or "table of n".`
          : 'Write "count 1 to n" or "table of n" clearly.';
        showTemporaryInkNotice(heard);
        return;
      }

      if (parsed.kind === 'table' && !parsed.formatExplicit) {
        setPendingTableChoice({
          open: true,
          base: parsed.base,
          rows: parsed.rows,
          x: snapshot.bounds.x,
          y: snapshot.bounds.y,
          color: strokeColor,
          bold: textBold,
          italic: textItalic,
          removeStrokeIds: snapshot.strokeIds,
        });
        return;
      }

      const generated = createElementsFromRepeaterCommand(parsed, {
        x: snapshot.bounds.x,
        y: snapshot.bounds.y,
        color: strokeColor,
        bold: textBold,
        italic: textItalic,
      });
      const removeSet = new Set(snapshot.strokeIds);
      updateBoardPages((pages) =>
        pages.map((p, idx) =>
          idx === safePageIndex
            ? {
                ...p,
                strokes: p.strokes.filter((s) => !removeSet.has(s.id)),
                elements: [...p.elements, ...generated],
              }
            : p
        )
      );
      if (generated[0]) {
        setSelectedElementId(generated[0].id);
      }
      setActiveTool('select');
    } catch (err: unknown) {
      showTemporaryInkNotice(
        err instanceof Error ? err.message : 'Unable to scan ink right now.'
      );
    } finally {
      setIsRecognizingInk(false);
    }
  }, [
    currentPage.strokes,
    safePageIndex,
    showTemporaryInkNotice,
    strokeColor,
    textBold,
    textItalic,
    updateBoardPages,
  ]);

  const handleInsertDroppedText = useCallback(
    (text: string, x?: number, y?: number) => {
      const repeaterCmd = parseBoardRepeaterCommand(text);
      if (repeaterCmd) {
        if (repeaterCmd.kind === 'table' && !repeaterCmd.formatExplicit) {
          setPendingTableChoice({
            open: true,
            base: repeaterCmd.base,
            rows: repeaterCmd.rows,
            x: x !== undefined ? Math.max(16, Math.round(x - 100)) : 140,
            y: y !== undefined ? Math.max(16, Math.round(y - 24)) : 120,
            color: strokeColor,
            bold: textBold,
            italic: textItalic,
          });
          return;
        }
        handleInsertRepeaterCommand(
          repeaterCmd,
          x !== undefined ? Math.round(x - 100) : undefined,
          y !== undefined ? Math.round(y - 24) : undefined
        );
        return;
      }

      const id = `txt-${Date.now()}`;
      const width = Math.min(440, Math.max(240, text.length * 8));
      const textEl: BoardElement = {
        id,
        name: text.slice(0, 24) || 'Dropped Text',
        type: 'text',
        x: x !== undefined ? Math.max(0, Math.round(x - width / 2)) : 160,
        y: y !== undefined ? Math.max(0, Math.round(y - 20)) : 180,
        width,
        visible: true,
        locked: false,
        color: strokeColor,
        bold: textBold,
        italic: textItalic,
        align: textAlign,
        text,
      };
      updateBoardPages((pages) =>
        pages.map((p, idx) =>
          idx === safePageIndex ? { ...p, elements: [...p.elements, textEl] } : p
        )
      );
      setSelectedElementId(id);
      setActiveTool('select');
    },
    [
      handleInsertRepeaterCommand,
      safePageIndex,
      strokeColor,
      textAlign,
      textBold,
      textItalic,
      updateBoardPages,
    ]
  );

  function handleSaveNumberLine(config: NumberLineConfig) {
    if (numberLineModal.targetId) {
      handleUpdateElement(numberLineModal.targetId, { numberLineConfig: config }, true);
    }
    setNumberLineModal((prev) => ({ ...prev, open: false, targetId: null }));
  }

  function handleInsertMathSymbol(symbol: string) {
    const id = `sym-${Date.now()}`;
    const offset = (currentPage.elements.length % 5) * 18;
    const symEl: BoardElement = {
      id,
      name: `Symbol ${symbol}`,
      type: 'text',
      x: 330 + offset,
      y: 210 + offset,
      width: 96,
      visible: true,
      locked: false,
      color: strokeColor,
      bold: true,
      align: 'center',
      text: symbol,
    };
    updateBoardPages((pages) =>
      pages.map((p, idx) =>
        idx === safePageIndex ? { ...p, elements: [...p.elements, symEl] } : p
      )
    );
    setSelectedElementId(id);
    setActiveTool('select');
  }

  const handleInsertAlphabetCard = useCallback(
    (item: AlphabetItem) => {
      const id = `alpha-${Date.now()}`;
      const offset = (currentPage.elements.length % 4) * 24;
      const cardEl: BoardElement = {
        id,
        name: `${item.letter} · ${item.word}`,
        type: 'alphabet3d',
        x: 110 + offset,
        y: 90 + offset,
        width: 176,
        height: 192,
        visible: true,
        locked: false,
        alphabetId: item.id,
      };
      updateBoardPages((pages) =>
        pages.map((p, idx) =>
          idx === safePageIndex ? { ...p, elements: [...p.elements, cardEl] } : p
        )
      );
      setSelectedElementId(id);
      setActiveTool('select');
    },
    [currentPage.elements.length, safePageIndex, updateBoardPages]
  );

  const handleInsertVoiceResult = useCallback(
    (text: string, target: 'text' | 'equation' | 'sticky') => {
      const repeaterCmd = target === 'text' ? parseBoardRepeaterCommand(text) : null;
      if (repeaterCmd) {
        if (repeaterCmd.kind === 'table' && !repeaterCmd.formatExplicit) {
          setPendingTableChoice({
            open: true,
            base: repeaterCmd.base,
            rows: repeaterCmd.rows,
            x: 120,
            y: 120,
            color: strokeColor,
            bold: textBold,
            italic: textItalic,
          });
          return;
        }
        handleInsertRepeaterCommand(repeaterCmd, 120, 120);
        return;
      }

      const id = `voice-${Date.now()}`;
      const offset = (currentPage.elements.length % 5) * 20;
      const newEl: BoardElement =
        target === 'equation'
          ? {
              id,
              name: `Formula: ${text.slice(0, 18)}`,
              type: 'equation',
              x: 90 + offset,
              y: 220 + offset,
              width: Math.min(620, Math.max(260, text.length * 14 + 48)),
              visible: true,
              locked: false,
              color: strokeColor,
              bold: textBold,
              italic: textItalic,
              align: textAlign,
              formula: text,
            }
          : target === 'sticky'
            ? {
                id,
                name: `Note: ${text.slice(0, 18)}`,
                type: 'sticky',
                x: 240 + offset,
                y: 140 + offset,
                width: 240,
                visible: true,
                locked: false,
                color: strokeColor,
                bold: textBold,
                italic: textItalic,
                align: textAlign,
                text,
              }
            : {
                id,
                name: `Voice: ${text.slice(0, 18)}`,
                type: 'text',
                x: 110 + offset,
                y: 150 + offset,
                width: Math.min(540, Math.max(240, text.length * 11 + 36)),
                visible: true,
                locked: false,
                color: strokeColor,
                bold: textBold,
                italic: textItalic,
                align: textAlign,
                text,
              };

      updateBoardPages((pages) =>
        pages.map((p, idx) =>
          idx === safePageIndex ? { ...p, elements: [...p.elements, newEl] } : p
        )
      );
      setSelectedElementId(id);
      setActiveTool('select');
    },
    [
      currentPage.elements.length,
      handleInsertRepeaterCommand,
      safePageIndex,
      strokeColor,
      textAlign,
      textBold,
      textItalic,
      updateBoardPages,
    ]
  );

  function handleSaveEquation(formula: string) {
    if (equationModal.mode === 'edit' && equationModal.targetId) {
      handleUpdateElement(equationModal.targetId, { formula }, true);
    } else {
      const id = `eq-${Date.now()}`;
      const eqEl: BoardElement = {
        id,
        name: 'Equation Block',
        type: 'equation',
        x: 40,
        y: 440,
        width: 560,
        visible: true,
        locked: false,
        color: '#E2E2E9',
        formula,
      };
      updateBoardPages((pages) =>
        pages.map((p, idx) =>
          idx === safePageIndex ? { ...p, elements: [...p.elements, eqEl] } : p
        )
      );
      setSelectedElementId(id);
      setActiveTool('select');
    }
    setEquationModal({ open: false, mode: 'create', targetId: null, formula: '' });
  }

  function handleInsertAiBlock(type: 'equation' | 'sticky', content: string) {
    const id = `ai-${Date.now()}`;
    const newEl: BoardElement =
      type === 'equation'
        ? {
            id,
            name: 'AI Equation',
            type: 'equation',
            x: 24,
            y: 440,
            width: 600,
            visible: true,
            locked: false,
            color: '#4CD7F6',
            formula: content,
          }
        : {
            id,
            name: 'AI Summary Note',
            type: 'sticky',
            x: 520,
            y: 100,
            width: 240,
            visible: true,
            locked: false,
            color: '#D2BBFF',
            text: content,
          };

    updateBoardPages((pages) =>
      pages.map((p, idx) =>
        idx === safePageIndex ? { ...p, elements: [...p.elements, newEl] } : p
      )
    );
    setSelectedElementId(id);
    setActiveTool('select');
  }

  async function handleSendAiPrompt(prompt: string) {
    const userMsg: AiChatMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      text: prompt,
    };
    const nextHistory = [...aiMessages, userMsg];
    setAiMessages(nextHistory);
    setAiLoading(true);
    setAiError(null);

    const boardItemsSummary = currentPage.elements
      .filter((el) => el.visible)
      .map((el) => {
        if (el.type === 'header') return `Header: ${el.kicker || ''} - ${el.title || ''}`;
        if (el.type === 'equation') return `Equation: ${el.formula || ''}`;
        if (el.type === 'sticky') return `Sticky Note: ${el.text || ''}`;
        if (el.type === 'text') return `Text: ${el.text || ''}`;
        if (el.type === 'diagram') return `Diagram: ${el.name}`;
        return el.name;
      })
      .join('\n');

    try {
      const res = await fetch('/api/ai-tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          boardTitle: activeBoard.title,
          pageTitle: currentPage.title,
          boardItemsSummary,
          history: nextHistory.map((m) => ({ role: m.role, text: m.text })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to get AI response');
      }
      const assistantMsg: AiChatMessage = {
        id: `msg-${Date.now() + 1}`,
        role: 'assistant',
        text: data.reply,
        insertableType: data.insertableType,
        insertableContent: data.insertableContent,
      };
      setAiMessages((prev) => [...prev, assistantMsg]);
    } catch (err: unknown) {
      setAiError(err instanceof Error ? err.message : 'Unable to reach AI Tutor.');
    } finally {
      setAiLoading(false);
    }
  }

  // Global keyboard shortcuts
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
        return;
      }

      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedElementId && activeTool === 'select') {
        if (e.key === 'Backspace') {
          const sel = currentPage.elements.find((el) => el.id === selectedElementId);
          if (
            sel &&
            !sel.locked &&
            (sel.type === 'text' || sel.type === 'sticky') &&
            isDefaultPlaceholderText(sel.text)
          ) {
            e.preventDefault();
            setPendingEditRequest({ id: sel.id, clearPlaceholder: true });
            return;
          }
        }
        handleDeleteElement(selectedElementId);
        return;
      }

      const key = e.key.toLowerCase();
      if (key === 'v') setActiveTool('select');
      else if (key === 'p') setActiveTool('pen');
      else if (key === 'h') setActiveTool('highlighter');
      else if (key === 'e') setActiveTool('eraser');
      else if (key === 't') setActiveTool('text');
      else if (key === 's' && !e.metaKey && !e.ctrlKey) setActiveTool('shapes');
      else if (e.code === 'Space' && !presentOpen) {
        e.preventDefault();
        setActiveTool((prev) => (prev === 'hand' ? 'select' : 'hand'));
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeTool,
    currentPage.elements,
    handleDeleteElement,
    handleRedo,
    handleUndo,
    presentOpen,
    selectedElementId,
  ]);

  function handleChangeStrokeColor(color: string) {
    setStrokeColor(color);
    if (selectedElementId) {
      const sel = currentPage.elements.find((el) => el.id === selectedElementId);
      if (sel && !sel.locked && (sel.type === 'text' || sel.type === 'sticky' || sel.type === 'shape' || sel.type === 'equation')) {
        handleUpdateElement(sel.id, { color }, true);
      }
    }
  }

  function handleChangeStrokeSize(size: number) {
    setStrokeSize(size);
    if (selectedElementId) {
      const sel = currentPage.elements.find((el) => el.id === selectedElementId);
      if (sel && !sel.locked && sel.type === 'shape') {
        handleUpdateElement(sel.id, { strokeWidth: size }, true);
      }
    }
  }

  function handleToggleBold() {
    if (selectedElementId) {
      const sel = currentPage.elements.find((el) => el.id === selectedElementId);
      if (sel && !sel.locked) {
        handleUpdateElement(sel.id, { bold: !sel.bold }, true);
        return;
      }
    }
    setTextBold((prev) => !prev);
  }

  function handleToggleItalic() {
    if (selectedElementId) {
      const sel = currentPage.elements.find((el) => el.id === selectedElementId);
      if (sel && !sel.locked) {
        handleUpdateElement(sel.id, { italic: !sel.italic }, true);
        return;
      }
    }
    setTextItalic((prev) => !prev);
  }

  function handleChangeAlign(align: 'left' | 'center') {
    if (selectedElementId) {
      const sel = currentPage.elements.find((el) => el.id === selectedElementId);
      if (sel && !sel.locked) {
        handleUpdateElement(sel.id, { align }, true);
        return;
      }
    }
    setTextAlign(align);
  }

  function handleToggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(activeBoard, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${activeBoard.id}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function handleAddPage(pattern: PagePattern = 'dots') {
    const nextNum = activeBoard.pages.length + 1;
    const titleByPattern: Record<PagePattern, string> = {
      dots: `Page ${nextNum}`,
      'four-ruled': `English 4-Ruled · P${nextNum}`,
      'math-grid': `Maths Grid · P${nextNum}`,
      'double-ruled': `Hindi 2-Line · P${nextNum}`,
    };

    const newPage: BoardPage = {
      id: `p-${Date.now()}`,
      title: titleByPattern[pattern],
      pattern,
      inkVisible: true,
      strokes: [],
      elements:
        pattern === 'dots'
          ? [
              {
                id: `hdr-${Date.now()}`,
                name: 'Page Header',
                type: 'header',
                x: 0,
                y: 0,
                width: 520,
                visible: true,
                locked: false,
                kicker: `PAGE ${String(nextNum).padStart(2, '0')} · WORKSPACE`,
                title: 'Untitled Lecture Canvas',
              },
            ]
          : [],
    };
    updateBoardPages((pages) => [...pages, newPage]);
    setPageIndex(activeBoard.pages.length);
    setSelectedElementId(null);
  }

  function handleChangePagePattern(pattern: PagePattern) {
    updateBoardPages((pages) =>
      pages.map((p, idx) => (idx === safePageIndex ? { ...p, pattern } : p))
    );
  }

  function handleClearInk() {
    if (currentPage.strokes.length === 0) return;
    updateBoardPages((pages) =>
      pages.map((p, idx) => (idx === safePageIndex ? { ...p, strokes: [] } : p))
    );
  }

  function handleChangeSurface(surface: BoardSurface) {
    setBoards((prev) =>
      prev.map((b) => (b.id === activeBoard.id ? { ...b, surface } : b))
    );
  }

  function handleSelectPage(idx: number) {
    setPageIndex(idx);
    const targetPage = activeBoard.pages[idx];
    if (targetPage && idx === 0) {
      const hasEq = targetPage.elements.some((el) => el.id === 'p1-equation');
      setSelectedElementId(hasEq ? 'p1-equation' : null);
    } else {
      setSelectedElementId(null);
    }
  }

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-light-background dark:bg-dark-background text-light-on-background dark:text-dark-on-background">
      <TopToolbar
        boardTitle={activeBoard.title}
        onRenameBoard={(title) =>
          setBoards((prev) =>
            prev.map((b) => (b.id === activeBoard.id ? { ...b, title } : b))
          )
        }
        saveStatus={saveStatus}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        onUndo={handleUndo}
        onRedo={handleRedo}
        zoom={zoom}
        onZoomIn={() => setZoom((z) => Math.min(250, z + 10))}
        onZoomOut={() => setZoom((z) => Math.max(50, z - 10))}
        onZoomReset={() => {
          setZoom(100);
          setPan({ x: 0, y: 0 });
        }}
        aiOpen={aiOpen}
        onToggleAi={() => {
          setAiOpen((prev) => {
            const next = !prev;
            if (next) setVoiceOpen(false);
            return next;
          });
        }}
        voiceOpen={voiceOpen}
        voiceRecording={voiceRecording}
        onToggleVoice={() => {
          setVoiceOpen((prev) => {
            const next = !prev;
            if (next) setAiOpen(false);
            return next;
          });
        }}
        onPresent={() => setPresentOpen(true)}
        onOpenShare={() => setShareOpen(true)}
        onExportPng={() => exportPageToPng(activeBoard.title, currentPage, activeBoard.surface)}
        isFullscreen={isFullscreen}
        onToggleFullscreen={handleToggleFullscreen}
        onOpenBoards={() => setBoardsModalOpen(true)}
        isDarkUi={isDarkUi}
        onToggleDarkUi={() => setIsDarkUi((prev) => !prev)}
        onToggleMobileInspector={() => setMobileInspectorOpen(true)}
      />

      {/* Main Workspace Body */}
      <div className="flex-1 flex min-h-0 relative">
        <LeftDrawingToolbar
          activeTool={activeTool}
          activeShape={activeShape}
          eraserMode={eraserMode}
          isDarkUi={isDarkUi}
          hasInkStrokes={
            currentPage.inkVisible &&
            currentPage.strokes.some((s) => s.tool !== 'eraser' && s.points.length > 0)
          }
          isRecognizingInk={isRecognizingInk}
          voiceOpen={voiceOpen}
          voiceRecording={voiceRecording}
          onSelectTool={setActiveTool}
          onSelectShape={setActiveShape}
          onSelectEraserMode={setEraserMode}
          onInsertImage={handleInsertImage}
          onInsertMathSymbol={handleInsertMathSymbol}
          onOpenEquationModal={() =>
            setEquationModal({ open: true, mode: 'create', targetId: null, formula: '' })
          }
          onInsertRepeaterCommand={(cmd) => handleInsertRepeaterCommand(cmd)}
          onRecognizeInkCommand={handleRecognizeInkCommand}
          onToggleVoice={() => {
            setVoiceOpen((prev) => {
              const next = !prev;
              if (next) setAiOpen(false);
              return next;
            });
          }}
          onInsertAlphabetCard={handleInsertAlphabetCard}
          onOpenAlphabet3DViewer={(item) => setAlphabetViewerItem(item)}
        />

        <WhiteboardStage
          page={currentPage}
          surface={activeBoard.surface}
          activeTool={activeTool}
          activeShape={activeShape}
          eraserMode={eraserMode}
          onChangeEraserMode={setEraserMode}
          strokeColor={strokeColor}
          strokeSize={strokeSize}
          zoom={zoom}
          pan={pan}
          onPanChange={setPan}
          onZoomChange={(nextZoom, nextPan) => {
            setZoom(Math.max(50, Math.min(250, nextZoom)));
            if (nextPan !== undefined) setPan(nextPan);
          }}
          selectedElementId={selectedElementId}
          onSelectElement={setSelectedElementId}
          pendingEditRequest={pendingEditRequest}
          onConsumePendingEditRequest={() => setPendingEditRequest(null)}
          onAddStroke={handleAddStroke}
          onRemoveStrokes={handleRemoveStrokes}
          onEraseSelection={handleEraseSelection}
          onUpdateElement={handleUpdateElement}
          onDuplicateElement={handleDuplicateElement}
          onDeleteElement={handleDeleteElement}
          onCreateElementAt={handleCreateElementAt}
          onExpandRepeaterCommand={handleExpandRepeaterCommand}
          onRecognizeInkCommand={handleRecognizeInkCommand}
          isRecognizingInk={isRecognizingInk}
          inkNotice={inkNotice}
          onDropImage={handleInsertImage}
          onDropText={handleInsertDroppedText}
          onEditEquation={(el) =>
            setEquationModal({
              open: true,
              mode: 'edit',
              targetId: el.id,
              formula: el.formula || '',
            })
          }
          onEditNumberLine={(el) =>
            setNumberLineModal({
              open: true,
              targetId: el.id,
              kind: el.shapeKind || 'number-line-int',
              config: el.numberLineConfig,
            })
          }
          onOpenAlphabet3DViewer={(alphabetId) =>
            setAlphabetViewerItem(getAlphabetById(alphabetId))
          }
        >
          {!voiceOpen && !aiOpen && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setAiOpen(false);
                setVoiceOpen(true);
              }}
              aria-label="Open Voice Input Studio"
              title="Voice Input — Speak Text, Math Formulas, or Hindi (हिन्दी)"
              className="absolute right-4 top-3 z-[25] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-light-surface-container-high/95 dark:bg-dark-surface-container-high/95 backdrop-blur-sm border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary shadow-md text-light-on-surface dark:text-dark-on-surface transition-colors"
            >
              <span className="material-symbols-outlined text-[18px] text-light-primary dark:text-dark-primary">
                {voiceRecording ? 'graphic_eq' : 'mic'}
              </span>
              <span className="font-label text-label-sm">Voice Input</span>
              <span className="font-mono text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant hidden sm:inline">
                Text · Math · हिन्दी
              </span>
              {voiceRecording && (
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping" />
              )}
            </button>
          )}

          <VoiceInputDrawer
            open={voiceOpen}
            onClose={() => setVoiceOpen(false)}
            onInsertVoiceResult={handleInsertVoiceResult}
            onInsertRepeaterCommand={(cmd) => handleInsertRepeaterCommand(cmd)}
            onRecordingStateChange={setVoiceRecording}
          />

          <AiTutorDrawer
            open={aiOpen}
            onClose={() => setAiOpen(false)}
            messages={aiMessages}
            loading={aiLoading}
            error={aiError}
            onSendPrompt={handleSendAiPrompt}
            onInsertToBoard={handleInsertAiBlock}
          />
        </WhiteboardStage>

        <RightInspector
          activeTool={activeTool}
          eraserMode={eraserMode}
          onChangeEraserMode={setEraserMode}
          strokeColor={strokeColor}
          onChangeStrokeColor={handleChangeStrokeColor}
          strokeSize={strokeSize}
          onChangeStrokeSize={handleChangeStrokeSize}
          textBold={textBold}
          textItalic={textItalic}
          textAlign={textAlign}
          onToggleBold={handleToggleBold}
          onToggleItalic={handleToggleItalic}
          onChangeAlign={handleChangeAlign}
          elements={currentPage.elements}
          selectedElementId={selectedElementId}
          onSelectElement={(id) => {
            setSelectedElementId(id);
            setActiveTool('select');
          }}
          onUpdateElement={handleUpdateElement}
          onToggleElementVisibility={(id) => {
            const target = currentPage.elements.find((el) => el.id === id);
            if (target) handleUpdateElement(id, { visible: !target.visible }, true);
          }}
          inkVisible={currentPage.inkVisible}
          onToggleInkVisibility={() =>
            updateBoardPages((pages) =>
              pages.map((p, idx) =>
                idx === safePageIndex ? { ...p, inkVisible: !p.inkVisible } : p
              )
            )
          }
          boardSurface={activeBoard.surface}
          onChangeBoardSurface={handleChangeSurface}
          pagePattern={currentPage.pattern || 'dots'}
          onChangePagePattern={handleChangePagePattern}
          mobileOpen={mobileInspectorOpen}
          onCloseMobile={() => setMobileInspectorOpen(false)}
        />
      </div>

      <BottomPageBar
        pages={activeBoard.pages}
        currentPageIndex={safePageIndex}
        currentPattern={currentPage.pattern || 'dots'}
        onSelectPage={handleSelectPage}
        onPrevPage={() => handleSelectPage(Math.max(0, safePageIndex - 1))}
        onNextPage={() => handleSelectPage(Math.min(activeBoard.pages.length - 1, safePageIndex + 1))}
        onAddPage={handleAddPage}
        onChangePagePattern={handleChangePagePattern}
        onClearInk={handleClearInk}
        zoom={zoom}
      />

      {/* Modals & Presentation Mode */}
      <EquationModal
        open={equationModal.open}
        initialFormula={equationModal.formula}
        mode={equationModal.mode}
        onClose={() => setEquationModal((prev) => ({ ...prev, open: false }))}
        onSubmit={handleSaveEquation}
      />

      <NumberLineModal
        open={numberLineModal.open}
        initialKind={numberLineModal.kind}
        initialConfig={numberLineModal.config}
        isLightBoard={activeBoard.surface === 'whiteboard'}
        onClose={() => setNumberLineModal((prev) => ({ ...prev, open: false }))}
        onSubmit={handleSaveNumberLine}
      />

      <TableFormatModal
        open={Boolean(pendingTableChoice?.open)}
        base={pendingTableChoice?.base ?? 2}
        initialRows={pendingTableChoice?.rows ?? 10}
        canKeepText={Boolean(pendingTableChoice?.replaceElementId)}
        onSelectFormat={handleConfirmPendingTableFormat}
        onClose={() => setPendingTableChoice(null)}
      />

      <Alphabet3DViewerModal
        open={Boolean(alphabetViewerItem)}
        item={alphabetViewerItem}
        onSelectItem={(next) => setAlphabetViewerItem(next)}
        onClose={() => setAlphabetViewerItem(null)}
        onAddCardToBoard={handleInsertAlphabetCard}
        onCaptureSnapshot={(dataUrl, item) =>
          handleInsertImage(dataUrl, `${item.letter}-${item.word}-3D.png`)
        }
      />

      <ShareModal
        open={shareOpen}
        board={activeBoard}
        onClose={() => setShareOpen(false)}
        onExportJson={handleExportJson}
        onExportPng={() => exportPageToPng(activeBoard.title, currentPage, activeBoard.surface)}
      />

      <BoardsLibraryModal
        open={boardsModalOpen}
        boards={boards}
        activeBoardId={activeBoard.id}
        onClose={() => setBoardsModalOpen(false)}
        onSelectBoard={(id) => {
          setActiveBoardId(id);
          setPageIndex(0);
          setUndoStack([]);
          setRedoStack([]);
          setPan({ x: 0, y: 0 });
          setZoom(100);
          setSelectedElementId(id === 'board-physics-101' ? 'p1-equation' : null);
        }}
        onCreateBoard={(title, subject) => {
          const newBoard: BoardDocument = {
            id: `board-${Date.now()}`,
            title,
            subject,
            updatedAt: 'Just now',
            surface: 'dark',
            pages: [
              {
                id: `p-${Date.now()}`,
                title: 'Page 1',
                inkVisible: true,
                strokes: [],
                elements: [
                  {
                    id: `hdr-${Date.now()}`,
                    name: 'Lecture Header',
                    type: 'header',
                    x: 0,
                    y: 0,
                    width: 540,
                    visible: true,
                    locked: false,
                    kicker: subject.toUpperCase(),
                    title,
                  },
                ],
              },
            ],
          };
          setBoards((prev) => [newBoard, ...prev]);
          setActiveBoardId(newBoard.id);
          setPageIndex(0);
          setUndoStack([]);
          setRedoStack([]);
          setSelectedElementId(null);
          setBoardsModalOpen(false);
        }}
        onDeleteBoard={(id) => {
          setBoards((prev) => {
            const filtered = prev.filter((b) => b.id !== id);
            if (activeBoardId === id && filtered.length > 0) {
              setActiveBoardId(filtered[0].id);
              setPageIndex(0);
            }
            return filtered;
          });
        }}
      />

      <PresentationOverlay
        open={presentOpen}
        boardTitle={activeBoard.title}
        surface={activeBoard.surface}
        pages={activeBoard.pages}
        currentPageIndex={safePageIndex}
        initialColor={strokeColor}
        initialSize={strokeSize}
        initialEraserMode={eraserMode}
        canUndo={undoStack.length > 0}
        onSelectPage={handleSelectPage}
        onAddStroke={handleAddStroke}
        onRemoveStrokes={handleRemoveStrokes}
        onUndo={handleUndo}
        onClearInk={handleClearInk}
        onClose={() => setPresentOpen(false)}
      />
    </div>
  );
}
