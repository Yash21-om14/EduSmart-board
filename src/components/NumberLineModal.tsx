import { useState, useEffect } from 'react';
import type { NumberLineConfig, ShapeKind } from '../types/whiteboard';
import { ShapeRenderer } from './ShapeRenderer';

interface NumberLineModalProps {
  open: boolean;
  initialKind: ShapeKind;
  initialConfig?: NumberLineConfig;
  isLightBoard: boolean;
  onClose: () => void;
  onSubmit: (config: NumberLineConfig) => void;
}

const DEFAULT_CFG: NumberLineConfig = {
  variant: 'integer',
  ticks: ['-5', '-4', '-3', '-2', '-1', '0', '1', '2', '3', '4', '5'],
  markedTicks: ['0'],
  showArrows: true,
};

export function NumberLineModal({
  open,
  initialKind,
  initialConfig,
  isLightBoard,
  onClose,
  onSubmit,
}: NumberLineModalProps) {
  const [ticksText, setTicksText] = useState('');
  const [markedText, setMarkedText] = useState('');
  const [showArrows, setShowArrows] = useState(true);
  const [variant, setVariant] = useState<NumberLineConfig['variant']>('integer');

  // Quick range generator fields
  const [rangeStart, setRangeStart] = useState('0');
  const [rangeStep, setRangeStep] = useState('1');
  const [rangeCount, setRangeCount] = useState('9');

  useEffect(() => {
    if (!open) return;
    const cfg = initialConfig || DEFAULT_CFG;
    setVariant(cfg.variant);
    setTicksText(cfg.ticks.join(', '));
    setMarkedText((cfg.markedTicks || []).join(', '));
    setShowArrows(cfg.showArrows !== false);
  }, [initialConfig, open]);

  if (!open) return null;

  const parsedTicks = ticksText.split(',').map((s) => s.trim());
  const parsedMarked = markedText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const previewConfig: NumberLineConfig = {
    variant,
    ticks: parsedTicks.length > 0 ? parsedTicks : [''],
    markedTicks: parsedMarked,
    showArrows,
  };

  function applyPreset(preset: 'positive' | 'negative' | 'integer' | 'blank') {
    setVariant(preset);
    if (preset === 'positive') {
      setTicksText('0, 1, 2, 3, 4, 5, 6, 7, 8');
      setMarkedText('');
    } else if (preset === 'negative') {
      setTicksText('-8, -7, -6, -5, -4, -3, -2, -1, 0');
      setMarkedText('');
    } else if (preset === 'integer') {
      setTicksText('-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5');
      setMarkedText('0');
    } else {
      setTicksText(' , , , , , , , , ');
      setMarkedText('');
    }
  }

  function applyRangeGenerator() {
    const start = Number(rangeStart);
    const step = Number(rangeStep);
    const count = Math.max(2, Math.min(21, Math.round(Number(rangeCount) || 9)));
    if (Number.isNaN(start) || Number.isNaN(step)) return;
    const vals: string[] = [];
    for (let i = 0; i < count; i++) {
      const val = Number((start + i * step).toFixed(4));
      vals.push(String(val));
    }
    setTicksText(vals.join(', '));
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Edit Number Line"
        className="w-full max-w-xl rounded-md bg-light-surface-container-low dark:bg-dark-surface-container-low border border-light-outline-variant dark:border-dark-outline-variant p-gutter-md shadow-xl flex flex-col gap-gutter-md"
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[20px] text-light-primary dark:text-dark-primary">
              linear_scale
            </span>
            <h2 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              Customize Number Line
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close number line editor"
            className="p-1 rounded text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'positive', label: 'Positive (+ve)' },
              { id: 'negative', label: 'Negative (-ve)' },
              { id: 'integer', label: 'Integer (-5..5)' },
              { id: 'blank', label: 'Blank (Empty Boxes)' },
            ] as const
          ).map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p.id)}
              className={`px-2.5 py-1 rounded border font-label text-label-sm transition-colors ${
                variant === p.id
                  ? 'bg-light-primary-container dark:bg-dark-primary-container border-light-primary dark:border-dark-primary text-light-on-primary-container dark:text-dark-on-primary-container'
                  : 'bg-light-surface-container dark:bg-dark-surface-container border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Live Preview */}
        <div
          className={`rounded border p-3 ${
            isLightBoard
              ? 'bg-white border-light-outline-variant'
              : 'bg-dark-surface-container-lowest border-dark-outline-variant'
          }`}
        >
          <div className="h-24 w-full">
            <ShapeRenderer
              kind={initialKind}
              isLightBoard={isLightBoard}
              numberLineConfig={previewConfig}
            />
          </div>
        </div>

        {/* Comma-separated Tick Labels */}
        <div className="flex flex-col gap-1.5">
          <label className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            Tick Labels (comma-separated — leave a slot empty like `, ,` for a blank box)
          </label>
          <input
            type="text"
            value={ticksText}
            onChange={(e) => setTicksText(e.target.value)}
            placeholder="-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5"
            className="w-full px-3 py-2 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
          />
        </div>

        {/* Quick Sequence Generator */}
        <div className="grid grid-cols-4 gap-2 items-end">
          <div className="flex flex-col gap-1">
            <label className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Start
            </label>
            <input
              type="number"
              value={rangeStart}
              onChange={(e) => setRangeStart(e.target.value)}
              className="px-2 py-1.5 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Step
            </label>
            <input
              type="number"
              step="any"
              value={rangeStep}
              onChange={(e) => setRangeStep(e.target.value)}
              className="px-2 py-1.5 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface"
            />
          </div>
          <div className="flex flex-col gap-1">
            <label className="font-label text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Ticks
            </label>
            <input
              type="number"
              min={2}
              max={21}
              value={rangeCount}
              onChange={(e) => setRangeCount(e.target.value)}
              className="px-2 py-1.5 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface"
            />
          </div>
          <button
            type="button"
            onClick={applyRangeGenerator}
            className="px-3 py-1.5 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high border border-light-outline-variant dark:border-dark-outline-variant hover:border-light-primary dark:hover:border-dark-primary font-label text-label-sm text-light-on-surface dark:text-dark-on-surface"
          >
            Generate
          </button>
        </div>

        {/* Highlighted Dots & Arrows */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex-1 min-w-[200px] flex flex-col gap-1">
            <label className="font-label text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
              Plot Point(s) at Tick (e.g. 0, 3)
            </label>
            <input
              type="text"
              value={markedText}
              onChange={(e) => setMarkedText(e.target.value)}
              placeholder="e.g. 0, 3"
              className="w-full px-3 py-1.5 rounded bg-light-surface-container-lowest dark:bg-dark-surface-container-lowest border border-light-outline-variant dark:border-dark-outline-variant font-mono text-mono-sm text-light-on-surface dark:text-dark-on-surface"
            />
          </div>
          <label className="inline-flex items-center gap-2 font-label text-label-sm text-light-on-surface dark:text-dark-on-surface cursor-pointer pt-4">
            <input
              type="checkbox"
              checked={showArrows}
              onChange={(e) => setShowArrows(e.target.checked)}
              className="accent-light-primary dark:accent-dark-primary"
            />
            <span>End Arrows</span>
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded bg-light-surface-container dark:bg-dark-surface-container border border-light-outline-variant dark:border-dark-outline-variant font-label text-label-sm text-light-on-surface dark:text-dark-on-surface"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onSubmit(previewConfig)}
            className="px-4 py-1.5 rounded bg-light-primary-container dark:bg-dark-primary-container text-light-on-primary-container dark:text-dark-on-primary-container font-label text-label-sm"
          >
            Apply Number Line
          </button>
        </div>
      </div>
    </div>
  );
}
