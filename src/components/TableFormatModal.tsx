import { useState, useEffect } from 'react';
import {
  buildTableNormalText,
  buildTableVerticalText,
  type TableOutputFormat,
} from '../utils/numberTableGenerator';

interface TableFormatModalProps {
  open: boolean;
  base: number;
  initialRows: number;
  canKeepText?: boolean;
  onSelectFormat: (format: TableOutputFormat, rows: number) => void;
  onClose: () => void;
}

export function TableFormatModal({
  open,
  base,
  initialRows,
  canKeepText = false,
  onSelectFormat,
  onClose,
}: TableFormatModalProps) {
  const [rows, setRows] = useState(initialRows);

  useEffect(() => {
    setRows(initialRows);
  }, [initialRows, open]);

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const normalPreview = buildTableNormalText(base, Math.min(5, rows)).text;
  const verticalPreview = buildTableVerticalText(base, Math.min(5, rows)).text;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Choose format for Table of ${base}`}
        className="w-full max-w-lg rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-2xl flex flex-col gap-gutter-md"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary">
              format_list_numbered
            </span>
            <div>
              <h2 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface leading-tight">
                Select Format for Table of {base}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant dark:text-dark-on-surface-variant">
                Choose which table style to print on the board
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close format selector"
            className="p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* Rows selector */}
        <div className="flex items-center justify-between px-3 py-2 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant">
          <span className="font-label text-label-lg text-light-on-surface dark:text-dark-on-surface">
            Rows to Print
          </span>
          <div className="flex items-center gap-1.5">
            {[5, 10, 12, 20].map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setRows(preset)}
                className={`px-2 py-0.5 rounded font-mono text-mono-sm border transition-colors ${
                  rows === preset
                    ? 'bg-light-primary-container dark:bg-dark-primary-container border-light-primary dark:border-dark-primary text-light-on-primary-container dark:text-dark-on-primary-container'
                    : 'bg-light-surface-container-low dark:bg-dark-surface-container-low border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {preset}
              </button>
            ))}
          </div>
        </div>

        {/* Format Option Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onSelectFormat('normal', rows)}
            className="p-3 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container hover:border-light-primary dark:hover:border-dark-primary hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high text-left flex flex-col gap-2 transition-colors"
          >
            <div className="flex items-center justify-between w-full">
              <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Normal Format
              </span>
              <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-light-primary-container/20 dark:bg-dark-primary-container/30 text-light-primary dark:text-dark-primary">
                1*{base}={base}
              </span>
            </div>
            <pre className="w-full p-2 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant font-mono text-[12px] leading-relaxed text-light-on-surface dark:text-dark-on-surface whitespace-pre">
              {normalPreview}
            </pre>
          </button>

          <button
            type="button"
            onClick={() => onSelectFormat('vertical', rows)}
            className="p-3 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container dark:bg-dark-surface-container hover:border-light-primary dark:hover:border-dark-primary hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high text-left flex flex-col gap-2 transition-colors"
          >
            <div className="flex items-center justify-between w-full">
              <span className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                Vertical Format
              </span>
              <span className="font-mono text-[11px] px-1.5 py-0.5 rounded bg-light-secondary-container/30 dark:bg-dark-secondary-container/30 text-light-secondary dark:text-dark-secondary">
                {base},{base * 2},{base * 3}...
              </span>
            </div>
            <pre className="w-full p-2 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant font-mono text-[12px] leading-relaxed text-light-on-surface dark:text-dark-on-surface whitespace-pre">
              {verticalPreview}
            </pre>
          </button>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-lg text-light-on-surface dark:text-dark-on-surface"
          >
            {canKeepText ? 'Keep as Text' : 'Cancel'}
          </button>
          <button
            type="button"
            onClick={() => onSelectFormat('both', rows)}
            className="px-4 py-1.5 rounded bg-light-secondary-container dark:bg-dark-secondary-container text-light-on-secondary-container dark:text-dark-on-secondary-container font-label text-label-lg hover:opacity-90 transition-opacity"
          >
            Print Both Formats
          </button>
        </div>
      </div>
    </div>
  );
}
