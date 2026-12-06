import { useRef, useState, useEffect } from 'react';
import type { EraserMode, ShapeKind, ToolType } from '../types/whiteboard';
import {
  MATH_ANNOTATION_SYMBOLS,
  SHAPE_CATALOG,
  SHAPE_CATEGORIES,
  type ShapeCategoryId,
} from '../data/shapeCatalog';
import { ShapeRenderer } from './ShapeRenderer';
import {
  buildCountingText,
  buildTableNormalText,
  buildTableVerticalText,
  parseBoardRepeaterCommand,
  type BoardRepeaterCommand,
  type TableOutputFormat,
} from '../utils/numberTableGenerator';
import {
  ALL_ALPHABET_ITEMS,
  type AlphabetGroup,
  type AlphabetItem,
} from '../data/alphabetCatalog';
import { Alphabet3DCard, speakAlphabetPhrase } from './AlphabetPictureArt';

interface LeftDrawingToolbarProps {
  activeTool: ToolType;
  activeShape: ShapeKind;
  eraserMode: EraserMode;
  isDarkUi: boolean;
  hasInkStrokes: boolean;
  isRecognizingInk: boolean;
  voiceOpen: boolean;
  voiceRecording: boolean;
  onSelectTool: (tool: ToolType) => void;
  onSelectShape: (shape: ShapeKind) => void;
  onSelectEraserMode: (mode: EraserMode) => void;
  onInsertImage: (dataUrl: string, fileName: string) => void;
  onInsertMathSymbol: (symbol: string) => void;
  onOpenEquationModal: () => void;
  onInsertRepeaterCommand: (command: BoardRepeaterCommand) => void;
  onRecognizeInkCommand: () => void;
  onToggleVoice: () => void;
  onInsertAlphabetCard: (item: AlphabetItem) => void;
  onOpenAlphabet3DViewer: (item: AlphabetItem) => void;
}

const ERASER_OPTIONS: { mode: EraserMode; label: string; desc: string; icon: string }[] = [
  { mode: 'drag', label: 'Drag & Erase', desc: 'Erase ink along brush path', icon: 'ink_eraser' },
  {
    mode: 'stroke',
    label: 'Select & Erase',
    desc: 'Select shapes, text, tables & ink',
    icon: 'select_all',
  },
];

export function LeftDrawingToolbar({
  activeTool,
  activeShape,
  eraserMode,
  isDarkUi,
  hasInkStrokes,
  isRecognizingInk,
  voiceOpen,
  voiceRecording,
  onSelectTool,
  onSelectShape,
  onSelectEraserMode,
  onInsertImage,
  onInsertMathSymbol,
  onOpenEquationModal,
  onInsertRepeaterCommand,
  onRecognizeInkCommand,
  onToggleVoice,
  onInsertAlphabetCard,
  onOpenAlphabet3DViewer,
}: LeftDrawingToolbarProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const shapeWrapRef = useRef<HTMLDivElement>(null);
  const eraserWrapRef = useRef<HTMLDivElement>(null);
  const repeaterWrapRef = useRef<HTMLDivElement>(null);
  const alphabetWrapRef = useRef<HTMLDivElement>(null);

  const [shapeMenuOpen, setShapeMenuOpen] = useState(false);
  const [eraserMenuOpen, setEraserMenuOpen] = useState(false);
  const [repeaterMenuOpen, setRepeaterMenuOpen] = useState(false);
  const [alphabetMenuOpen, setAlphabetMenuOpen] = useState(false);
  const [shapeCategory, setShapeCategory] = useState<'all' | ShapeCategoryId>('all');

  // Number & Table Repeater controls
  const [repeaterTab, setRepeaterTab] = useState<'count' | 'table'>('count');
  const [repeaterCommandText, setRepeaterCommandText] = useState('');
  const [countStart, setCountStart] = useState(1);
  const [countEnd, setCountEnd] = useState(20);
  const [countCols, setCountCols] = useState(10);
  const [tableBase, setTableBase] = useState(2);
  const [tableRows, setTableRows] = useState(10);
  const [tableFormat, setTableFormat] = useState<TableOutputFormat>('normal');

  // 3D Alphabet Pictures state
  const [alphabetGroup, setAlphabetGroup] = useState<AlphabetGroup>('alphabet');
  const [alphabetQuery, setAlphabetQuery] = useState('');

  useEffect(() => {
    function handleOutsideClick(e: MouseEvent) {
      if (shapeWrapRef.current && !shapeWrapRef.current.contains(e.target as Node)) {
        setShapeMenuOpen(false);
      }
      if (eraserWrapRef.current && !eraserWrapRef.current.contains(e.target as Node)) {
        setEraserMenuOpen(false);
      }
      if (repeaterWrapRef.current && !repeaterWrapRef.current.contains(e.target as Node)) {
        setRepeaterMenuOpen(false);
      }
      if (alphabetWrapRef.current && !alphabetWrapRef.current.contains(e.target as Node)) {
        setAlphabetMenuOpen(false);
      }
    }
    window.addEventListener('mousedown', handleOutsideClick);
    return () => window.removeEventListener('mousedown', handleOutsideClick);
  }, []);

  function closeAllMenus() {
    setShapeMenuOpen(false);
    setEraserMenuOpen(false);
    setRepeaterMenuOpen(false);
    setAlphabetMenuOpen(false);
  }



  function toolClass(tool: ToolType) {
    const isActive = activeTool === tool;
    return `inline-flex items-center justify-center w-10 h-10 rounded transition-colors duration-state-change ${
      isActive
        ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
    }`;
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onInsertImage(reader.result, file.name);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  const parsedQuickCommand = parseBoardRepeaterCommand(repeaterCommandText);

  function handlePrintRepeater(overrideFormat?: TableOutputFormat) {
    if (parsedQuickCommand) {
      if (parsedQuickCommand.kind === 'table') {
        const chosenFormat =
          overrideFormat ||
          (parsedQuickCommand.formatExplicit ? parsedQuickCommand.format : tableFormat);
        onInsertRepeaterCommand({
          ...parsedQuickCommand,
          format: chosenFormat,
          formatExplicit: true,
        });
      } else {
        onInsertRepeaterCommand(parsedQuickCommand);
      }
      setRepeaterCommandText('');
      setRepeaterMenuOpen(false);
      return;
    }

    if (repeaterTab === 'count') {
      onInsertRepeaterCommand({
        kind: 'count',
        start: Number.isFinite(countStart) ? countStart : 1,
        end: Number.isFinite(countEnd) ? countEnd : 20,
        columns: countCols,
      });
    } else {
      onInsertRepeaterCommand({
        kind: 'table',
        base: Number.isFinite(tableBase) ? tableBase : 2,
        rows: Math.max(1, Math.min(30, Number.isFinite(tableRows) ? tableRows : 10)),
        format: tableFormat,
      });
    }
    setRepeaterMenuOpen(false);
  }

  const visibleCategories =
    shapeCategory === 'all'
      ? SHAPE_CATEGORIES
      : SHAPE_CATEGORIES.filter((c) => c.id === shapeCategory);

  const countPreview = buildCountingText(countStart, countEnd, countCols);
  const tableNormalPreview = buildTableNormalText(tableBase, Math.min(5, tableRows));
  const tableVerticalPreview = buildTableVerticalText(tableBase, Math.min(5, tableRows));

  return (
    <aside
      aria-label="Drawing tools"
      className="relative w-14 shrink-0 bg-light-surface-container-low dark:bg-dark-surface-container-low border-r border-light-outline-variant dark:border-dark-outline-variant z-40"
    >
      <div className="w-full h-full overflow-y-auto py-3 flex flex-col items-center gap-1.5 [&::-webkit-scrollbar]:hidden">
        <button
          type="button"
          onClick={() => {
            closeAllMenus();
            onSelectTool('select');
          }}
          aria-label="Select tool"
          aria-pressed={activeTool === 'select'}
          title="Select & Move (V)"
          className={`shrink-0 ${toolClass('select')}`}
        >
          <span className="material-symbols-outlined text-[20px]">arrow_selector_tool</span>
        </button>

        <button
          type="button"
          onClick={() => {
            closeAllMenus();
            onSelectTool('pen');
          }}
          aria-label="Pen tool"
          aria-pressed={activeTool === 'pen'}
          title="Pen (P)"
          className={`shrink-0 ${toolClass('pen')}`}
        >
          <span className="material-symbols-outlined text-[20px]">draw</span>
        </button>

        <button
          type="button"
          onClick={() => {
            closeAllMenus();
            onSelectTool('pencil');
          }}
          aria-label="Pencil tool"
          aria-pressed={activeTool === 'pencil'}
          title="Pencil"
          className={`shrink-0 ${toolClass('pencil')}`}
        >
          <span className="material-symbols-outlined text-[20px]">edit</span>
        </button>

        <button
          type="button"
          onClick={() => {
            closeAllMenus();
            onSelectTool('highlighter');
          }}
          aria-label="Highlighter tool"
          aria-pressed={activeTool === 'highlighter'}
          title="Highlighter (H)"
          className={`shrink-0 ${toolClass('highlighter')}`}
        >
          <span className="material-symbols-outlined text-[20px]">ink_highlighter</span>
        </button>

        <div ref={eraserWrapRef} className="shrink-0">
          <button
            type="button"
            onClick={() => {
              setShapeMenuOpen(false);
              setRepeaterMenuOpen(false);
              setAlphabetMenuOpen(false);
              onSelectTool('eraser');
              setEraserMenuOpen((prev) => !prev);
            }}
            aria-label="Eraser tool"
            aria-pressed={activeTool === 'eraser'}
            title={eraserMode === 'drag' ? 'Drag & Erase (E)' : 'Select & Erase (E)'}
            className={toolClass('eraser')}
          >
            <span className="material-symbols-outlined text-[20px]">
              {eraserMode === 'stroke' ? 'select_all' : 'ink_eraser'}
            </span>
          </button>

          {eraserMenuOpen && (
            <div className="absolute left-full top-2 ml-2 w-52 max-h-[calc(100%-16px)] overflow-y-auto overscroll-contain rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant shadow-lg p-1.5 z-50 flex flex-col gap-1">
              <span className="px-2 py-1 font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Eraser Type
              </span>
              {ERASER_OPTIONS.map((opt) => (
                <button
                  key={opt.mode}
                  type="button"
                  onClick={() => {
                    onSelectEraserMode(opt.mode);
                    onSelectTool('eraser');
                    setEraserMenuOpen(false);
                  }}
                  className={`flex items-start gap-2.5 px-2.5 py-2 rounded text-left transition-colors ${
                    eraserMode === opt.mode && activeTool === 'eraser'
                      ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                      : 'text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-highest dark:hover:bg-dark-surface-container-highest'
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px] mt-0.5">{opt.icon}</span>
                  <div className="flex flex-col">
                    <span className="font-label text-label-lg leading-tight">{opt.label}</span>
                    <span className="font-body text-label-sm opacity-80">{opt.desc}</span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="w-7 h-px shrink-0 bg-light-outline-variant dark:bg-dark-outline-variant my-1" />

        <button
          type="button"
          onClick={() => {
            closeAllMenus();
            onSelectTool('text');
          }}
          aria-label="Text tool"
          aria-pressed={activeTool === 'text'}
          title="Text Box (T) — Type 'count 1 to n' or 'table of n' to auto-print"
          className={`shrink-0 ${toolClass('text')}`}
        >
          <span className="material-symbols-outlined text-[20px]">title</span>
        </button>

        {/* Shapes & Math Geometry Studio */}
        <div ref={shapeWrapRef} className="shrink-0">
          <button
            type="button"
            onClick={() => {
              setEraserMenuOpen(false);
              setRepeaterMenuOpen(false);
              setAlphabetMenuOpen(false);
              onSelectTool('shapes');
              setShapeMenuOpen((prev) => !prev);
            }}
            aria-label="Shapes & Math Library"
            aria-pressed={activeTool === 'shapes'}
            aria-expanded={shapeMenuOpen}
            title="Shapes & Math Library (S) — 2D, 3D, Graphs, Number Lines, Sets & Symbols"
            className={toolClass('shapes')}
          >
            <span className="material-symbols-outlined text-[20px]">category</span>
          </button>

          {shapeMenuOpen && (
            <div
              onWheel={(e) => e.stopPropagation()}
              className="absolute left-full top-2 ml-2 w-[364px] max-w-[calc(100vw-72px)] max-h-[calc(100%-16px)] rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl p-2.5 z-50 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between px-1 shrink-0">
                <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Geometry & Math Shapes
                </span>
                <span className="font-mono text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Scroll & click board
                </span>
              </div>

              {/* Category Filter Tabs */}
              <div className="flex items-center gap-1 overflow-x-auto pb-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setShapeCategory('all')}
                  className={`shrink-0 flex items-center gap-1 px-2 py-1 rounded border font-label text-[11px] transition-colors ${
                    shapeCategory === 'all'
                      ? 'bg-light-primary-container dark:bg-dark-primary-container border-light-primary dark:border-dark-primary text-light-on-primary-container dark:text-dark-on-primary-container'
                      : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[14px]">apps</span>
                  <span>All</span>
                </button>
                {SHAPE_CATEGORIES.map((cat) => {
                  const isCat = shapeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setShapeCategory(cat.id)}
                      className={`shrink-0 flex items-center gap-1 px-2 py-1 rounded border font-label text-[11px] transition-colors ${
                        isCat
                          ? 'bg-light-primary-container dark:bg-dark-primary-container border-light-primary dark:border-dark-primary text-light-on-primary-container dark:text-dark-on-primary-container'
                          : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[14px]">{cat.icon}</span>
                      <span>{cat.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Scrollable Shapes & Symbols Container */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pr-1.5 flex flex-col gap-3 [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-light-outline/45 dark:[&::-webkit-scrollbar-thumb]:bg-dark-outline/50">
                {visibleCategories.map((cat) => {
                  const items = SHAPE_CATALOG.filter((item) => item.category === cat.id);
                  return (
                    <div key={cat.id} className="flex flex-col gap-1.5">
                      {shapeCategory === 'all' && (
                        <div className="sticky top-0 z-10 py-0.5 px-1 bg-light-surface-container-high/95 dark:bg-dark-surface-container-high/95 backdrop-blur-xs flex items-center gap-1.5">
                          <span className="material-symbols-outlined text-[13px] text-light-primary dark:text-dark-primary">
                            {cat.icon}
                          </span>
                          <span className="font-mono text-[10px] uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {cat.label}
                          </span>
                        </div>
                      )}
                      <div className="grid grid-cols-3 gap-1.5">
                        {items.map((item) => {
                          const isSelected = activeShape === item.kind && activeTool === 'shapes';
                          return (
                            <button
                              key={item.kind}
                              type="button"
                              onClick={() => {
                                onSelectShape(item.kind);
                                onSelectTool('shapes');
                                setShapeMenuOpen(false);
                              }}
                              className={`p-1.5 rounded border flex flex-col items-center gap-1 transition-colors ${
                                isSelected
                                  ? 'bg-light-primary-container/20 dark:bg-dark-primary-container/30 border-light-primary dark:border-dark-primary text-light-on-surface dark:text-dark-on-surface'
                                  : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary'
                              }`}
                            >
                              <div className="w-full h-11 p-0.5 flex items-center justify-center">
                                <ShapeRenderer
                                  kind={item.kind}
                                  isLightBoard={!isDarkUi}
                                  compact
                                />
                              </div>
                              <span className="font-label text-[10px] leading-tight text-center line-clamp-1">
                                {item.label}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}

                {/* Quick-Insert Mathematical Symbols (shown in Annotations & All views) */}
                {(shapeCategory === 'annotations' || shapeCategory === 'all') && (
                  <div className="pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-1.5 pb-1">
                    <div className="flex items-center justify-between px-0.5">
                      <span className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Math Symbols (Click to insert)
                      </span>
                    </div>
                    <div className="grid grid-cols-8 gap-1">
                      {MATH_ANNOTATION_SYMBOLS.map((sym) => (
                        <button
                          key={sym.symbol}
                          type="button"
                          title={sym.title}
                          onClick={() => {
                            onInsertMathSymbol(sym.symbol);
                            setShapeMenuOpen(false);
                          }}
                          className="h-8 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container hover:border-light-primary dark:hover:border-dark-primary hover:bg-light-surface-container-highest dark:hover:bg-dark-surface-container-highest font-mono text-[15px] text-light-on-surface dark:text-dark-on-surface flex items-center justify-center transition-colors"
                        >
                          {sym.symbol}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={() => {
            closeAllMenus();
            onSelectTool('sticky');
          }}
          aria-label="Sticky note tool"
          aria-pressed={activeTool === 'sticky'}
          title="Sticky Note — Click canvas to place"
          className={`shrink-0 ${toolClass('sticky')}`}
        >
          <span className="material-symbols-outlined text-[20px]">sticky_note_2</span>
        </button>

        <button
          type="button"
          onClick={() => {
            closeAllMenus();
            fileInputRef.current?.click();
          }}
          aria-label="Insert image"
          title="Insert Image from Device"
          className={`shrink-0 ${toolClass('image')}`}
        >
          <span className="material-symbols-outlined text-[20px]">image</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => {
            closeAllMenus();
            onOpenEquationModal();
          }}
          aria-label="Equation tool"
          aria-pressed={activeTool === 'equation'}
          title="Equation Editor"
          className={`shrink-0 ${toolClass('equation')}`}
        >
          <span className="material-symbols-outlined text-[20px]">functions</span>
        </button>

        {/* Number & Table Repeater Tool */}
        <div ref={repeaterWrapRef} className="shrink-0">
          <button
            type="button"
            onClick={() => {
              setShapeMenuOpen(false);
              setEraserMenuOpen(false);
              setAlphabetMenuOpen(false);
              setRepeaterMenuOpen((prev) => !prev);
            }}
            aria-label="Number & Table Repeater"
            aria-expanded={repeaterMenuOpen}
            title="Count 1 to N & Table Repeater — Auto-print counting & multiplication tables"
            className={`inline-flex items-center justify-center w-10 h-10 rounded transition-colors duration-state-change ${
              repeaterMenuOpen
                ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">format_list_numbered</span>
          </button>

          {repeaterMenuOpen && (
            <div
              onWheel={(e) => e.stopPropagation()}
              className="absolute left-full top-2 ml-2 w-[356px] max-w-[calc(100vw-72px)] max-h-[calc(100%-16px)] rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl p-2.5 z-50 flex flex-col gap-2.5"
            >
              <div className="flex items-center justify-between px-0.5 shrink-0">
                <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  Number & Table Repeater
                </span>
                <span className="font-mono text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Auto-print
                </span>
              </div>

              {/* Quick Command Input */}
              <div className="flex flex-col gap-1 shrink-0">
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={repeaterCommandText}
                    onChange={(e) => setRepeaterCommandText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && parsedQuickCommand) {
                        e.preventDefault();
                        handlePrintRepeater();
                      }
                    }}
                    placeholder='Write "count 1 to 20" or "table of 2"'
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant font-mono text-[12px] text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
                  />
                  {parsedQuickCommand && (
                    <button
                      type="button"
                      onClick={() => handlePrintRepeater()}
                      className="px-2.5 py-1.5 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-sm shrink-0"
                    >
                      Print
                    </button>
                  )}
                </div>
                {parsedQuickCommand?.kind === 'table' ? (
                  <div className="flex items-center gap-1 flex-wrap pt-0.5">
                    <span className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant mr-0.5">
                      Format:
                    </span>
                    {(
                      [
                        { id: 'normal', label: `1*${parsedQuickCommand.base}=${parsedQuickCommand.base}` },
                        { id: 'vertical', label: 'Vertical' },
                        { id: 'both', label: 'Both' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setTableFormat(opt.id);
                          handlePrintRepeater(opt.id);
                        }}
                        className={`px-2 py-0.5 rounded border font-mono text-[11px] transition-colors ${
                          tableFormat === opt.id
                            ? 'bg-light-primary-container dark:bg-dark-primary-container border-light-primary dark:border-dark-primary text-light-on-primary-container dark:text-dark-on-primary-container'
                            : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                ) : (
                  <span className="font-body text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    Tip: Typing these in any board Text Box lets you choose the exact format.
                  </span>
                )}
              </div>

              {/* Mode Tabs */}
              <div className="grid grid-cols-2 p-1 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setRepeaterTab('count')}
                  className={`py-1 rounded-sm font-label text-label-sm transition-colors ${
                    repeaterTab === 'count'
                      ? 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest text-light-on-surface dark:text-dark-on-surface'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  Count 1 to N
                </button>
                <button
                  type="button"
                  onClick={() => setRepeaterTab('table')}
                  className={`py-1 rounded-sm font-label text-label-sm transition-colors ${
                    repeaterTab === 'table'
                      ? 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest text-light-on-surface dark:text-dark-on-surface'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  Table of N
                </button>
              </div>

              {/* Scrollable Body */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pr-1 flex flex-col gap-2.5">
                {repeaterTab === 'count' ? (
                  <>
                    <div className="grid grid-cols-3 gap-1.5">
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Start
                        </span>
                        <input
                          type="number"
                          value={countStart}
                          onChange={(e) => setCountStart(Number(e.target.value))}
                          className="w-full px-2 py-1 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-[12px] text-light-on-surface dark:text-dark-on-surface"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          End (N)
                        </span>
                        <input
                          type="number"
                          value={countEnd}
                          onChange={(e) => setCountEnd(Number(e.target.value))}
                          className="w-full px-2 py-1 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-[12px] text-light-on-surface dark:text-dark-on-surface"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Per Row
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={20}
                          value={countCols}
                          onChange={(e) =>
                            setCountCols(Math.max(1, Math.min(20, Number(e.target.value) || 10)))
                          }
                          className="w-full px-2 py-1 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-[12px] text-light-on-surface dark:text-dark-on-surface"
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {[10, 20, 50, 100].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => {
                            setCountStart(1);
                            setCountEnd(preset);
                            setCountCols(10);
                          }}
                          className="px-2 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container hover:border-light-primary dark:hover:border-dark-primary font-mono text-[11px] text-light-on-surface dark:text-dark-on-surface"
                        >
                          1–{preset}
                        </button>
                      ))}
                    </div>

                    <div className="p-2 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant">
                      <span className="block font-label text-[10px] uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                        Preview
                      </span>
                      <pre className="font-mono text-[11px] leading-relaxed text-light-on-surface dark:text-dark-on-surface whitespace-pre overflow-x-auto max-h-28">
                        {countPreview.text}
                      </pre>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="grid grid-cols-2 gap-1.5">
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Table of (N)
                        </span>
                        <input
                          type="number"
                          value={tableBase}
                          onChange={(e) => setTableBase(Number(e.target.value))}
                          className="w-full px-2 py-1 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-[12px] text-light-on-surface dark:text-dark-on-surface"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          Rows
                        </span>
                        <input
                          type="number"
                          min={1}
                          max={30}
                          value={tableRows}
                          onChange={(e) =>
                            setTableRows(Math.max(1, Math.min(30, Number(e.target.value) || 10)))
                          }
                          className="w-full px-2 py-1 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-[12px] text-light-on-surface dark:text-dark-on-surface"
                        />
                      </label>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {[2, 3, 4, 5, 6, 7, 8, 9, 12].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setTableBase(preset)}
                          className={`px-2 py-1 rounded border font-mono text-[11px] transition-colors ${
                            tableBase === preset
                              ? 'bg-light-primary-container dark:bg-dark-primary-container border-light-primary dark:border-dark-primary text-light-on-primary-container dark:text-dark-on-primary-container'
                              : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                          }`}
                        >
                          {preset}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-col gap-1">
                      <span className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        Table Format
                      </span>
                      <div className="grid grid-cols-3 gap-1">
                        {(
                          [
                            { id: 'both', label: 'Both Forms' },
                            { id: 'normal', label: '1*n=n' },
                            { id: 'vertical', label: 'Vertical' },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setTableFormat(opt.id)}
                            className={`py-1 px-1.5 rounded border font-label text-[11px] transition-colors ${
                              tableFormat === opt.id
                                ? 'bg-light-primary-container dark:bg-dark-primary-container border-light-primary dark:border-dark-primary text-light-on-primary-container dark:text-dark-on-primary-container'
                                : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="p-2 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant">
                      <span className="block font-label text-[10px] uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
                        Preview (First {Math.min(5, tableRows)} rows)
                      </span>
                      <div className="flex gap-4 font-mono text-[11px] leading-relaxed text-light-on-surface dark:text-dark-on-surface">
                        {(tableFormat === 'both' || tableFormat === 'normal') && (
                          <pre className="whitespace-pre">{tableNormalPreview.text}</pre>
                        )}
                        {(tableFormat === 'both' || tableFormat === 'vertical') && (
                          <pre className="whitespace-pre pl-3 border-l border-light-outline-variant dark:border-dark-outline-variant">
                            {tableVerticalPreview.text}
                          </pre>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Footer Actions */}
              <div className="flex items-center gap-1.5 pt-1 border-t border-light-outline-variant dark:border-dark-outline-variant shrink-0">
                <button
                  type="button"
                  onClick={() => handlePrintRepeater()}
                  className="flex-1 py-1.5 px-3 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-sm flex items-center justify-center gap-1.5"
                >
                  <span className="material-symbols-outlined text-[16px]">print</span>
                  <span>Print on Board</span>
                </button>
                {hasInkStrokes && (
                  <button
                    type="button"
                    disabled={isRecognizingInk}
                    onClick={() => {
                      onRecognizeInkCommand();
                      setRepeaterMenuOpen(false);
                    }}
                    title="Scan handwritten 'count 1 to n' or 'table of n' strokes on board"
                    className="py-1.5 px-2.5 rounded bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-sm flex items-center gap-1 disabled:opacity-50"
                  >
                    <span className="material-symbols-outlined text-[16px]">auto_fix_high</span>
                    <span>{isRecognizingInk ? 'Scanning...' : 'Scan Ink'}</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Voice Input Studio Shortcut (Opens upper-right Voice Input Studio) */}
        <button
          type="button"
          onClick={() => {
            closeAllMenus();
            onToggleVoice();
          }}
          aria-label="Voice Input Studio"
          aria-pressed={voiceOpen}
          title="Voice Input — Speak English, Mathematics Formulas, or Hindi"
          className={`shrink-0 inline-flex items-center justify-center w-10 h-10 rounded transition-colors duration-state-change relative ${
            voiceOpen || voiceRecording
              ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
              : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
          }`}
        >
          <span className="material-symbols-outlined text-[20px]">
            {voiceRecording ? 'graphic_eq' : 'mic'}
          </span>
          {voiceRecording && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 animate-ping" />
          )}
        </button>

        {/* 3D Alphabet Pictures Studio (English & Hindi) */}
        <div ref={alphabetWrapRef} className="shrink-0">
          <button
            type="button"
            onClick={() => {
              setShapeMenuOpen(false);
              setEraserMenuOpen(false);
              setRepeaterMenuOpen(false);
              setAlphabetMenuOpen((prev) => !prev);
            }}
            aria-label="3D Alphabet Pictures"
            aria-expanded={alphabetMenuOpen}
            title="3D Alphabet Pictures — English (A–Z) & Hindi (अ–ज्ञ)"
            className={`inline-flex items-center justify-center w-10 h-10 rounded transition-colors duration-state-change ${
              alphabetMenuOpen
                ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
            }`}
          >
            <span className="material-symbols-outlined text-[20px]">abc</span>
          </button>

          {alphabetMenuOpen && (
            <div
              onWheel={(e) => e.stopPropagation()}
              className="absolute left-full top-2 ml-2 w-[388px] max-w-[calc(100vw-72px)] max-h-[calc(100%-16px)] rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant shadow-2xl p-2.5 z-50 flex flex-col gap-2"
            >
              <div className="flex items-center justify-between px-0.5 shrink-0">
                <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                  3D Alphabet Pictures
                </span>
                <span className="font-mono text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  Click card · Spin 3D
                </span>
              </div>

              {/* Script Group Tabs */}
              <div className="grid grid-cols-3 p-1 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant gap-1 shrink-0">
                {(
                  [
                    { id: 'alphabet', label: 'English (A–Z)' },
                    { id: 'swar', label: 'स्वर (अ–अः)' },
                    { id: 'vyanjan', label: 'व्यंजन (क–ज्ञ)' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setAlphabetGroup(tab.id)}
                    className={`py-1 px-1 rounded-sm font-label text-[11px] transition-colors truncate ${
                      alphabetGroup === tab.id
                        ? 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest text-light-on-surface dark:text-dark-on-surface'
                        : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Filter Input */}
              <input
                type="text"
                value={alphabetQuery}
                onChange={(e) => setAlphabetQuery(e.target.value)}
                placeholder="Search letter or word (e.g. A, Apple, अ, अनार)..."
                className="w-full px-2.5 py-1.5 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant font-body text-[12px] text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary shrink-0"
              />

              {/* Scrollable 3D Alphabet Grid */}
              <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain pr-1">
                <div className="grid grid-cols-3 gap-2 pb-1">
                  {ALL_ALPHABET_ITEMS.filter((item) => {
                    if (item.group !== alphabetGroup) return false;
                    const q = alphabetQuery.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      item.letter.toLowerCase().includes(q) ||
                      item.word.toLowerCase().includes(q) ||
                      item.meaning.toLowerCase().includes(q)
                    );
                  }).map((item) => (
                    <div
                      key={item.id}
                      className="group relative rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container hover:border-light-primary dark:hover:border-dark-primary p-1 transition-colors flex flex-col gap-1"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onInsertAlphabetCard(item);
                          setAlphabetMenuOpen(false);
                        }}
                        title={`Add "${item.spokenPhrase}" 3D Card to board`}
                        className="w-full aspect-[11/12] rounded overflow-hidden focus:outline-none"
                      >
                        <Alphabet3DCard item={item} isLightBoard={!isDarkUi} compact />
                      </button>

                      <div className="flex items-center justify-between gap-1 px-0.5">
                        <button
                          type="button"
                          onClick={() =>
                            speakAlphabetPhrase(
                              item.spokenPhrase,
                              item.script === 'hindi' ? 'hi-IN' : 'en-US'
                            )
                          }
                          title={`Speak "${item.spokenPhrase}"`}
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-light-surface-container-highest dark:bg-dark-surface-container-highest text-light-on-surface dark:text-dark-on-surface hover:text-light-primary dark:hover:text-dark-primary font-label text-[10px]"
                        >
                          <span className="material-symbols-outlined text-[13px]">volume_up</span>
                          <span>Say</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onOpenAlphabet3DViewer(item);
                            setAlphabetMenuOpen(false);
                          }}
                          title={`Inspect ${item.letter} in interactive 3D`}
                          className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-[10px]"
                        >
                          <span className="material-symbols-outlined text-[13px]">view_in_ar</span>
                          <span>3D</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="w-7 h-px shrink-0 bg-light-outline-variant dark:bg-dark-outline-variant my-1" />

        <button
          type="button"
          onClick={() => {
            closeAllMenus();
            onSelectTool('hand');
          }}
          aria-label="Hand pan tool"
          aria-pressed={activeTool === 'hand'}
          title="Pan & Zoom (Space) — Drag to pan · Double-click zoom in · Click zoom out"
          className={`shrink-0 ${toolClass('hand')}`}
        >
          <span className="material-symbols-outlined text-[20px]">pan_tool</span>
        </button>
      </div>
    </aside>
  );
}
