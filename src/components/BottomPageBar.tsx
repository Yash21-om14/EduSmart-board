import { useState, useRef, useEffect } from 'react';
import type { BoardPage, PagePattern } from '../types/whiteboard';
import { PAGE_PATTERN_OPTIONS } from './PagePatternOverlay';

interface BottomPageBarProps {
  pages: BoardPage[];
  currentPageIndex: number;
  currentPattern: PagePattern;
  onSelectPage: (index: number) => void;
  onPrevPage: () => void;
  onNextPage: () => void;
  onAddPage: (pattern: PagePattern) => void;
  onChangePagePattern: (pattern: PagePattern) => void;
  onClearInk: () => void;
  zoom: number;
}

function PatternMiniPreview({ pattern }: { pattern: PagePattern }) {
  if (pattern === 'four-ruled') {
    return (
      <span className="w-6 h-4 rounded-sm border border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface-container-lowest flex flex-col justify-between p-0.5 shrink-0">
        <span className="h-px w-full bg-rose-500" />
        <span className="h-px w-full bg-blue-500" />
        <span className="h-px w-full bg-blue-500" />
        <span className="h-px w-full bg-rose-500" />
      </span>
    );
  }
  if (pattern === 'math-grid') {
    return (
      <span
        className="w-6 h-4 rounded-sm border border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface-container-lowest shrink-0"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(99,102,241,0.45) 1px, transparent 1px), linear-gradient(to bottom, rgba(99,102,241,0.45) 1px, transparent 1px)',
          backgroundSize: '4px 4px',
        }}
      />
    );
  }
  if (pattern === 'double-ruled') {
    return (
      <span className="w-6 h-4 rounded-sm border border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface-container-lowest flex flex-col justify-center gap-[3px] px-0.5 shrink-0">
        <span className="h-px w-full bg-teal-500" />
        <span className="h-px w-full bg-teal-500" />
      </span>
    );
  }
  return (
    <span
      className="w-6 h-4 rounded-sm border border-light-outline-variant dark:border-dark-outline-variant bg-white dark:bg-dark-surface-container-lowest shrink-0"
      style={{
        backgroundImage: 'radial-gradient(rgba(148,163,184,0.8) 0.75px, transparent 0.75px)',
        backgroundSize: '4px 4px',
      }}
    />
  );
}

export function BottomPageBar({
  pages,
  currentPageIndex,
  currentPattern,
  onSelectPage,
  onPrevPage,
  onNextPage,
  onAddPage,
  onChangePagePattern,
  onClearInk,
  zoom,
}: BottomPageBarProps) {
  const [addMenuOpen, setAddMenuOpen] = useState(false);
  const [typeMenuOpen, setTypeMenuOpen] = useState(false);
  const addWrapRef = useRef<HTMLDivElement>(null);
  const typeWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (addWrapRef.current && !addWrapRef.current.contains(e.target as Node)) {
        setAddMenuOpen(false);
      }
      if (typeWrapRef.current && !typeWrapRef.current.contains(e.target as Node)) {
        setTypeMenuOpen(false);
      }
    }
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, []);

  const currentMeta =
    PAGE_PATTERN_OPTIONS.find((opt) => opt.id === currentPattern) || PAGE_PATTERN_OPTIONS[0];

  return (
    <footer className="z-30 bg-light-surface-container-low dark:bg-dark-surface-container-low border-t border-light-outline-variant dark:border-dark-outline-variant px-gutter-md py-2 flex flex-wrap items-center justify-between gap-gutter-sm">
      <div className="flex items-center gap-gutter-sm">
        <button
          id="prev-page"
          type="button"
          onClick={onPrevPage}
          disabled={currentPageIndex <= 0}
          aria-label="Previous page"
          className="inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high disabled:opacity-35 disabled:pointer-events-none transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">chevron_left</span>
        </button>
        <span
          id="page-indicator"
          className="font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface tabular-nums"
        >
          Page {currentPageIndex + 1} / {pages.length}
        </span>
        <button
          id="next-page"
          type="button"
          onClick={onNextPage}
          disabled={currentPageIndex >= pages.length - 1}
          aria-label="Next page"
          className="inline-flex items-center justify-center w-8 h-8 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high disabled:opacity-35 disabled:pointer-events-none transition-colors"
        >
          <span className="material-symbols-outlined text-[18px]">chevron_right</span>
        </button>

        <div className="w-px h-5 bg-light-outline-variant dark:bg-dark-outline-variant mx-1" />

        {/* Add Page with Page Type Picker */}
        <div ref={addWrapRef} className="relative">
          <button
            id="add-page"
            type="button"
            onClick={() => {
              setTypeMenuOpen(false);
              setAddMenuOpen((prev) => !prev);
            }}
            aria-expanded={addMenuOpen}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary font-label text-label-sm text-light-on-surface dark:text-dark-on-surface transition-colors"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              add
            </span>
            <span>Add Page</span>
            <span className="material-symbols-outlined text-[14px] opacity-70" aria-hidden="true">
              expand_less
            </span>
          </button>

          {addMenuOpen && (
            <div
              role="menu"
              aria-label="Choose page type to add"
              className="absolute bottom-full left-0 mb-2 w-64 max-h-[calc(100vh-110px)] overflow-y-auto overscroll-contain rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant shadow-xl p-1.5 flex flex-col gap-1 z-50"
            >
              <span className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Add New Page Type
              </span>
              {PAGE_PATTERN_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    onAddPage(opt.id);
                    setAddMenuOpen(false);
                  }}
                  className="w-full text-left px-2 py-1.5 rounded hover:bg-light-surface-container-highest dark:hover:bg-dark-surface-container-highest flex items-center gap-2.5 transition-colors"
                >
                  <PatternMiniPreview pattern={opt.id} />
                  <div className="min-w-0 flex-1">
                    <div className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface truncate">
                      {opt.label}
                    </div>
                    <div className="font-body text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                      {opt.subtitle}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Switch Current Page Type */}
        <div ref={typeWrapRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setAddMenuOpen(false);
              setTypeMenuOpen((prev) => !prev);
            }}
            aria-expanded={typeMenuOpen}
            title="Change current page ruling"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary font-label text-label-sm text-light-on-surface dark:text-dark-on-surface transition-colors"
          >
            <PatternMiniPreview pattern={currentPattern} />
            <span>{currentMeta.shortLabel}</span>
            <span className="material-symbols-outlined text-[14px] opacity-70" aria-hidden="true">
              expand_less
            </span>
          </button>

          {typeMenuOpen && (
            <div
              role="menu"
              aria-label="Switch current page ruling"
              className="absolute bottom-full left-0 mb-2 w-64 max-h-[calc(100vh-110px)] overflow-y-auto overscroll-contain rounded-md bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant shadow-xl p-1.5 flex flex-col gap-1 z-50"
            >
              <span className="px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Current Page Ruling
              </span>
              {PAGE_PATTERN_OPTIONS.map((opt) => {
                const isSelected = opt.id === currentPattern;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isSelected}
                    onClick={() => {
                      onChangePagePattern(opt.id);
                      setTypeMenuOpen(false);
                    }}
                    className={`w-full text-left px-2 py-1.5 rounded flex items-center gap-2.5 transition-colors ${
                      isSelected
                        ? 'bg-light-primary-container/20 dark:bg-dark-primary-container/30 border border-light-primary dark:border-dark-primary'
                        : 'hover:bg-light-surface-container-highest dark:hover:bg-dark-surface-container-highest'
                    }`}
                  >
                    <PatternMiniPreview pattern={opt.id} />
                    <div className="min-w-0 flex-1">
                      <div className="font-label text-label-sm text-light-on-surface dark:text-dark-on-surface truncate">
                        {opt.label}
                      </div>
                      <div className="font-body text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                        {opt.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Page Thumbnails Strip */}
      <div className="hidden sm:flex items-center gap-1.5">
        {pages.map((p, idx) => {
          const isCurrent = idx === currentPageIndex;
          const pType = p.pattern || 'dots';
          const badge =
            pType === 'four-ruled'
              ? '4L'
              : pType === 'math-grid'
                ? 'Grid'
                : pType === 'double-ruled'
                  ? '2L'
                  : null;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectPage(idx)}
              aria-label={`Go to page ${idx + 1}${badge ? ` (${badge})` : ''}`}
              aria-current={isCurrent ? 'page' : undefined}
              title={p.title}
              className={`px-2.5 py-1 rounded-sm font-mono text-mono-sm tabular-nums transition-colors inline-flex items-center gap-1 ${
                isCurrent
                  ? 'bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container'
                  : 'bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              <span>{idx + 1}</span>
              {badge && <span className="text-[10px] opacity-80">· {badge}</span>}
            </button>
          );
        })}
      </div>

      <div className="flex items-center gap-gutter-sm">
        <button
          id="clear-ink"
          type="button"
          onClick={onClearInk}
          className="px-2.5 py-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface font-label text-label-sm transition-colors"
        >
          Clear Ink
        </button>
        <span className="font-mono text-mono-sm text-light-tertiary dark:text-dark-tertiary tabular-nums">
          {zoom}%
        </span>
      </div>
    </footer>
  );
}
