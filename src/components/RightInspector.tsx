import { useState } from 'react';
import {
  normalizeAngle,
  type BoardElement,
  type BoardSurface,
  type EraserMode,
  type PagePattern,
  type ToolType,
} from '../types/whiteboard';
import { PAGE_PATTERN_OPTIONS } from './PagePatternOverlay';

interface RightInspectorProps {
  activeTool: ToolType;
  eraserMode: EraserMode;
  onChangeEraserMode: (mode: EraserMode) => void;
  strokeColor: string;
  onChangeStrokeColor: (color: string) => void;
  strokeSize: number;
  onChangeStrokeSize: (size: number) => void;
  textBold: boolean;
  textItalic: boolean;
  textAlign: 'left' | 'center';
  onToggleBold: () => void;
  onToggleItalic: () => void;
  onChangeAlign: (align: 'left' | 'center') => void;
  elements: BoardElement[];
  selectedElementId: string | null;
  onSelectElement: (id: string) => void;
  onUpdateElement: (id: string, patch: Partial<BoardElement>, recordHistory?: boolean) => void;
  onToggleElementVisibility: (id: string) => void;
  inkVisible: boolean;
  onToggleInkVisibility: () => void;
  boardSurface: BoardSurface;
  onChangeBoardSurface: (surface: BoardSurface) => void;
  pagePattern: PagePattern;
  onChangePagePattern: (pattern: PagePattern) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const SWATCHES = [
  { color: '#4CD7F6', label: 'Cyan stroke', bgClass: 'bg-dark-tertiary' },
  { color: '#D2BBFF', label: 'Purple stroke', bgClass: 'bg-dark-primary' },
  { color: '#B4C5FF', label: 'Blue stroke', bgClass: 'bg-dark-secondary' },
  { color: '#10B981', label: 'Emerald stroke', bgClass: 'bg-success' },
  { color: '#F59E0B', label: 'Amber stroke', bgClass: 'bg-warning' },
  { color: '#E2E2E9', label: 'White stroke', bgClass: 'bg-dark-on-surface' },
];

const STROKE_SIZES = [2, 3, 6, 12];

function layerIcon(type: BoardElement['type']) {
  switch (type) {
    case 'equation':
      return { icon: 'functions', colorClass: 'text-dark-secondary' };
    case 'diagram':
      return { icon: 'show_chart', colorClass: 'text-dark-tertiary' };
    case 'sticky':
      return { icon: 'sticky_note_2', colorClass: 'text-dark-primary' };
    case 'header':
      return { icon: 'title', colorClass: 'text-light-on-surface-variant dark:text-dark-on-surface-variant' };
    case 'shape':
      return { icon: 'category', colorClass: 'text-success' };
    case 'image':
      return { icon: 'image', colorClass: 'text-warning' };
    case 'alphabet3d':
      return { icon: 'abc', colorClass: 'text-dark-tertiary' };
    default:
      return { icon: 'notes', colorClass: 'text-dark-on-surface-variant' };
  }
}

export function RightInspector({
  activeTool,
  eraserMode,
  onChangeEraserMode,
  strokeColor,
  onChangeStrokeColor,
  strokeSize,
  onChangeStrokeSize,
  textBold,
  textItalic,
  textAlign,
  onToggleBold,
  onToggleItalic,
  onChangeAlign,
  elements,
  selectedElementId,
  onSelectElement,
  onUpdateElement,
  onToggleElementVisibility,
  inkVisible,
  onToggleInkVisibility,
  boardSurface,
  onChangeBoardSurface,
  pagePattern,
  onChangePagePattern,
  mobileOpen,
  onCloseMobile,
}: RightInspectorProps) {
  const [activeTab, setActiveTab] = useState<'props' | 'layers' | 'canvas'>('props');

  const selectedElement = elements.find((el) => el.id === selectedElementId) || null;
  const currentAngle = normalizeAngle(selectedElement?.rotation || 0);
  const canRotateSelected = Boolean(selectedElement && selectedElement.type !== 'header');
  const effectiveBold = selectedElement ? Boolean(selectedElement.bold) : textBold;
  const effectiveItalic = selectedElement ? Boolean(selectedElement.italic) : textItalic;
  const effectiveAlign = selectedElement?.align || textAlign;

  const content = (
    <div className="flex flex-col gap-gutter-md h-full">
      {/* Inspector Tabs */}
      <div className="flex flex-col gap-gutter-md flex-1 min-h-0">
        <div className="flex items-center justify-between lg:hidden">
          <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
            Inspector
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close inspector"
            className="p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <div
          role="tablist"
          aria-label="Inspector sections"
          className="grid grid-cols-3 p-1 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant gap-1"
        >
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'props'}
            onClick={() => setActiveTab('props')}
            className={`px-2 py-1.5 rounded-sm font-label text-label-sm transition-colors ${
              activeTab === 'props'
                ? 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest text-light-on-surface dark:text-dark-on-surface'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            Properties
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'layers'}
            onClick={() => setActiveTab('layers')}
            className={`px-2 py-1.5 rounded-sm font-label text-label-sm transition-colors ${
              activeTab === 'layers'
                ? 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest text-light-on-surface dark:text-dark-on-surface'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            Layers
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={activeTab === 'canvas'}
            onClick={() => setActiveTab('canvas')}
            className={`px-2 py-1.5 rounded-sm font-label text-label-sm transition-colors ${
              activeTab === 'canvas'
                ? 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest text-light-on-surface dark:text-dark-on-surface'
                : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            Canvas
          </button>
        </div>

        {/* Panel: Properties */}
        {activeTab === 'props' && (
          <div role="tabpanel" className="flex flex-col gap-gutter-md flex-1 min-h-0 overflow-y-auto pr-0.5">
            {/* Eraser Mode Selector (shown when Eraser tool is active) */}
            {activeTool === 'eraser' && (
              <div className="flex flex-col gap-2 pb-2 border-b border-light-outline-variant dark:border-dark-outline-variant">
                <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                  Eraser Type
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onChangeEraserMode('drag')}
                    aria-pressed={eraserMode === 'drag'}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded border font-label text-label-sm transition-colors ${
                      eraserMode === 'drag'
                        ? 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest border-light-primary dark:border-dark-primary text-light-on-surface dark:text-dark-on-surface'
                        : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]">ink_eraser</span>
                    <span>Drag & Erase</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeEraserMode('stroke')}
                    aria-pressed={eraserMode === 'stroke'}
                    className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded border font-label text-label-sm transition-colors ${
                      eraserMode === 'stroke'
                        ? 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest border-light-primary dark:border-dark-primary text-light-on-surface dark:text-dark-on-surface'
                        : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]">select_all</span>
                    <span>Select & Erase</span>
                  </button>
                </div>
                <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {eraserMode === 'drag'
                    ? 'Drag anywhere across freehand ink to erase along the brush path.'
                    : 'Click or box-select any shape, text, table, or ink stroke to erase it.'}
                </p>
              </div>
            )}

            {/* Stroke Color */}
            <div className="flex flex-col gap-2">
              <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                Stroke Color
              </span>
              <div className="flex items-center gap-2">
                {SWATCHES.map((swatch) => {
                  const isActive = strokeColor.toLowerCase() === swatch.color.toLowerCase();
                  return (
                    <button
                      key={swatch.color}
                      type="button"
                      onClick={() => onChangeStrokeColor(swatch.color)}
                      aria-label={swatch.label}
                      aria-pressed={isActive}
                      className={`w-7 h-7 rounded-full ${swatch.bgClass} transition-transform ${
                        isActive
                          ? 'ring-2 ring-offset-2 ring-offset-light-surface-container-low dark:ring-offset-dark-surface-container-low ring-light-on-surface dark:ring-dark-on-surface scale-105'
                          : 'hover:scale-105'
                      }`}
                    />
                  );
                })}
              </div>
            </div>

            {/* Stroke Size */}
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                  Stroke Size
                </span>
                <span className="font-mono text-mono-sm text-light-tertiary dark:text-dark-tertiary tabular-nums">
                  {strokeSize}px
                </span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {STROKE_SIZES.map((size) => {
                  const isActive = strokeSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      onClick={() => onChangeStrokeSize(size)}
                      aria-pressed={isActive}
                      className={`py-1.5 rounded font-mono text-mono-sm border transition-colors tabular-nums ${
                        isActive
                          ? 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest border-light-primary dark:border-dark-primary text-light-on-surface dark:text-dark-on-surface'
                          : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                      }`}
                    >
                      {size}px
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Text Formatting */}
            <div className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
              <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                Text Formatting
              </span>
              <div className="grid grid-cols-4 gap-1.5">
                <button
                  type="button"
                  onClick={onToggleBold}
                  aria-label="Bold"
                  aria-pressed={effectiveBold}
                  className={`py-1.5 rounded border transition-colors ${
                    effectiveBold
                      ? 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest border-light-primary dark:border-dark-primary text-light-on-surface dark:text-dark-on-surface'
                      : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">format_bold</span>
                </button>
                <button
                  type="button"
                  onClick={onToggleItalic}
                  aria-label="Italic"
                  aria-pressed={effectiveItalic}
                  className={`py-1.5 rounded border transition-colors ${
                    effectiveItalic
                      ? 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest border-light-primary dark:border-dark-primary text-light-on-surface dark:text-dark-on-surface'
                      : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">format_italic</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeAlign('left')}
                  aria-label="Align left"
                  aria-pressed={effectiveAlign === 'left'}
                  className={`py-1.5 rounded border transition-colors ${
                    effectiveAlign === 'left'
                      ? 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest border-light-primary dark:border-dark-primary text-light-on-surface dark:text-dark-on-surface'
                      : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">format_align_left</span>
                </button>
                <button
                  type="button"
                  onClick={() => onChangeAlign('center')}
                  aria-label="Align center"
                  aria-pressed={effectiveAlign === 'center'}
                  className={`py-1.5 rounded border transition-colors ${
                    effectiveAlign === 'center'
                      ? 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest border-light-primary dark:border-dark-primary text-light-on-surface dark:text-dark-on-surface'
                      : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">format_align_center</span>
                </button>
              </div>
            </div>

            {/* Rotation & Direction Controls (shown when any rotatable object/shape is selected) */}
            {canRotateSelected && selectedElement && (
              <div className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
                <div className="flex items-center justify-between">
                  <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                    Rotation &amp; Tilt
                  </span>
                  <div className="flex items-center gap-1.5">
                    <span className="font-mono text-mono-sm text-light-tertiary dark:text-dark-tertiary tabular-nums">
                      {currentAngle}°
                    </span>
                    {(currentAngle !== 0 || selectedElement.flipX || selectedElement.flipY) && (
                      <button
                        type="button"
                        disabled={selectedElement.locked}
                        onClick={() =>
                          onUpdateElement(
                            selectedElement.id,
                            { rotation: 0, flipX: false, flipY: false },
                            true
                          )
                        }
                        className="px-1.5 py-0.5 rounded-sm bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface disabled:opacity-40"
                      >
                        Reset
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={0}
                    max={359}
                    step={1}
                    disabled={selectedElement.locked}
                    value={currentAngle}
                    aria-label="Rotation angle slider"
                    onChange={(e) =>
                      onUpdateElement(
                        selectedElement.id,
                        { rotation: normalizeAngle(Number(e.target.value)) },
                        false
                      )
                    }
                    onMouseUp={(e) =>
                      onUpdateElement(
                        selectedElement.id,
                        { rotation: normalizeAngle(Number((e.target as HTMLInputElement).value)) },
                        true
                      )
                    }
                    className="flex-1 accent-dark-primary cursor-pointer disabled:opacity-40"
                  />
                  <input
                    type="number"
                    min={-360}
                    max={360}
                    disabled={selectedElement.locked}
                    value={currentAngle}
                    aria-label="Rotation angle degrees"
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val)) {
                        onUpdateElement(
                          selectedElement.id,
                          { rotation: normalizeAngle(val) },
                          true
                        );
                      }
                    }}
                    className="w-14 px-1.5 py-1 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-sm text-center text-light-on-surface dark:text-dark-on-surface tabular-nums disabled:opacity-40"
                  />
                </div>

                {/* Fine Tilt Steps */}
                <div className="grid grid-cols-4 gap-1">
                  {[-45, -15, 15, 45].map((delta) => (
                    <button
                      key={delta}
                      type="button"
                      disabled={selectedElement.locked}
                      onClick={() =>
                        onUpdateElement(
                          selectedElement.id,
                          { rotation: normalizeAngle(currentAngle + delta) },
                          true
                        )
                      }
                      className="py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container hover:border-light-primary dark:hover:border-dark-primary font-mono text-[11px] text-light-on-surface dark:text-dark-on-surface tabular-nums disabled:opacity-40"
                    >
                      {delta > 0 ? `+${delta}°` : `${delta}°`}
                    </button>
                  ))}
                </div>

                {/* 8-Direction Presets */}
                <div className="grid grid-cols-4 gap-1">
                  {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                    <button
                      key={deg}
                      type="button"
                      disabled={selectedElement.locked}
                      onClick={() =>
                        onUpdateElement(selectedElement.id, { rotation: deg }, true)
                      }
                      aria-pressed={currentAngle === deg}
                      className={`py-1 rounded border font-mono text-[11px] tabular-nums transition-colors disabled:opacity-40 ${
                        currentAngle === deg
                          ? 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest border-light-primary dark:border-dark-primary text-light-on-surface dark:text-dark-on-surface'
                          : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                      }`}
                    >
                      {deg}°
                    </button>
                  ))}
                </div>

                {/* Mirror / Flip Direction */}
                <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                  <button
                    type="button"
                    disabled={selectedElement.locked}
                    onClick={() =>
                      onUpdateElement(
                        selectedElement.id,
                        { flipX: !selectedElement.flipX },
                        true
                      )
                    }
                    aria-pressed={Boolean(selectedElement.flipX)}
                    className={`flex items-center justify-center gap-1 py-1.5 rounded border font-label text-label-sm transition-colors disabled:opacity-40 ${
                      selectedElement.flipX
                        ? 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest border-light-primary dark:border-dark-primary text-light-on-surface dark:text-dark-on-surface'
                        : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[15px]">flip</span>
                    <span>Flip H</span>
                  </button>
                  <button
                    type="button"
                    disabled={selectedElement.locked}
                    onClick={() =>
                      onUpdateElement(
                        selectedElement.id,
                        { flipY: !selectedElement.flipY },
                        true
                      )
                    }
                    aria-pressed={Boolean(selectedElement.flipY)}
                    className={`flex items-center justify-center gap-1 py-1.5 rounded border font-label text-label-sm transition-colors disabled:opacity-40 ${
                      selectedElement.flipY
                        ? 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest border-light-primary dark:border-dark-primary text-light-on-surface dark:text-dark-on-surface'
                        : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                    }`}
                  >
                    <span className="material-symbols-outlined text-[15px] rotate-90">flip</span>
                    <span>Flip V</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Panel: Layers */}
        {activeTab === 'layers' && (
          <div role="tabpanel" className="flex flex-col gap-2 overflow-y-auto pr-0.5">
            {/* Freehand Ink Layer */}
            <div className="p-2.5 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-between">
              <div className="flex items-center gap-2 min-w-0">
                <span className="material-symbols-outlined text-[16px] text-light-primary dark:text-dark-primary">
                  draw
                </span>
                <span className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface truncate">
                  Freehand Ink Layer
                </span>
              </div>
              <button
                type="button"
                onClick={onToggleInkVisibility}
                aria-label={inkVisible ? 'Hide ink layer' : 'Show ink layer'}
                className="p-0.5 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
              >
                <span className="material-symbols-outlined text-[16px]">
                  {inkVisible ? 'visibility' : 'visibility_off'}
                </span>
              </button>
            </div>

            {[...elements].reverse().map((el) => {
              const isSelected = el.id === selectedElementId;
              const { icon, colorClass } = layerIcon(el.type);
              return (
                <div
                  key={el.id}
                  onClick={() => onSelectElement(el.id)}
                  className={`p-2.5 rounded bg-light-surface-container dark:bg-dark-surface-container border flex items-center justify-between cursor-pointer transition-colors ${
                    isSelected
                      ? 'border-light-secondary dark:border-dark-secondary'
                      : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-light-outline dark:hover:border-dark-outline'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className={`material-symbols-outlined text-[16px] ${colorClass}`}>{icon}</span>
                    <span
                      className={`font-body text-body-md truncate ${
                        el.visible
                          ? 'text-light-on-surface dark:text-dark-on-surface'
                          : 'text-light-on-surface-variant/50 dark:text-dark-on-surface-variant/50 line-through'
                      }`}
                    >
                      {el.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    {el.locked && (
                      <span className="material-symbols-outlined text-[14px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        lock
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onToggleElementVisibility(el.id);
                      }}
                      aria-label={el.visible ? `Hide ${el.name}` : `Show ${el.name}`}
                      className="p-0.5 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
                    >
                      <span className="material-symbols-outlined text-[16px]">
                        {el.visible ? 'visibility' : 'visibility_off'}
                      </span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Panel: Canvas Background */}
        {activeTab === 'canvas' && (
          <div role="tabpanel" className="flex flex-col gap-gutter-md flex-1 min-h-0 overflow-y-auto pr-0.5">
            <div className="flex flex-col gap-2">
              <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                Board Surface
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => onChangeBoardSurface('dark')}
                  className={`p-2 rounded bg-dark-surface-container-lowest border text-dark-on-surface font-label text-label-sm transition-colors ${
                    boardSurface === 'dark' ? 'border-dark-primary ring-1 ring-dark-primary' : 'border-dark-outline-variant'
                  }`}
                >
                  Dark Studio
                </button>
                <button
                  type="button"
                  onClick={() => onChangeBoardSurface('whiteboard')}
                  className={`p-2 rounded bg-light-surface-container-lowest border text-light-on-surface font-label text-label-sm transition-colors ${
                    boardSurface === 'whiteboard'
                      ? 'border-light-primary ring-1 ring-light-primary'
                      : 'border-light-outline-variant'
                  }`}
                >
                  Whiteboard
                </button>
                <button
                  type="button"
                  onClick={() => onChangeBoardSurface('blackboard')}
                  className={`p-2 rounded bg-dark-surface-container border text-dark-on-surface font-label text-label-sm transition-colors ${
                    boardSurface === 'blackboard'
                      ? 'border-dark-primary ring-1 ring-dark-primary'
                      : 'border-dark-outline-variant'
                  }`}
                >
                  Blackboard
                </button>
                <button
                  type="button"
                  onClick={() => onChangeBoardSurface('greenboard')}
                  className={`p-2 rounded bg-dark-tertiary-container border text-dark-on-tertiary-container font-label text-label-sm transition-colors ${
                    boardSurface === 'greenboard'
                      ? 'border-dark-tertiary ring-1 ring-dark-tertiary'
                      : 'border-dark-outline-variant'
                  }`}
                >
                  Greenboard
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
              <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
                Page Ruling / Type
              </span>
              <div className="flex flex-col gap-1.5">
                {PAGE_PATTERN_OPTIONS.map((opt) => {
                  const isActive = pagePattern === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChangePagePattern(opt.id)}
                      aria-pressed={isActive}
                      className={`p-2 rounded border text-left transition-colors flex items-center gap-2.5 ${
                        isActive
                          ? 'bg-light-surface-container-highest dark:bg-dark-surface-container-highest border-light-primary dark:border-dark-primary text-light-on-surface dark:text-dark-on-surface'
                          : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[18px] shrink-0">
                        {opt.icon}
                      </span>
                      <div className="min-w-0">
                        <div className="font-label text-label-sm truncate">{opt.label}</div>
                        <div className="font-body text-[11px] opacity-75 truncate">
                          {opt.subtitle}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Inspector */}
      <aside
        aria-label="Properties inspector"
        className="hidden lg:flex w-72 shrink-0 min-h-0 overflow-hidden bg-light-surface-container-low dark:bg-dark-surface-container-low border-l border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex-col gap-gutter-md z-20"
      >
        {content}
      </aside>

      {/* Mobile/Tablet Slide-over Inspector */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex justify-end bg-black/40">
          <aside className="w-72 h-full bg-light-surface-container-low dark:bg-dark-surface-container-low border-l border-light-outline-variant dark:border-dark-outline-variant p-gutter-md flex flex-col">
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
