import type { BoardElement } from '../types/whiteboard';

export type TableOutputFormat = 'both' | 'normal' | 'vertical';

export type BoardRepeaterCommand =
  | {
      kind: 'count';
      start: number;
      end: number;
      columns?: number;
    }
  | {
      kind: 'table';
      base: number;
      rows: number;
      format: TableOutputFormat;
      formatExplicit?: boolean;
    };

const MAX_COUNT_ITEMS = 500;
const MAX_TABLE_ROWS = 30;

/**
 * Parses natural classroom commands typed or handwritten on the board:
 *  - "count 1 to 10", "count 1 to 100", "count to 20", "count 5 to 25", "counting 1-15"
 *  - "table of 2", "tables of 12", "table 5", "2 table", "table of 7 up to 12"
 *  - Optional explicit format suffix: "table of 2 normal", "table of 2 vertical", "table of 2 both"
 */
export function parseBoardRepeaterCommand(rawText: string): BoardRepeaterCommand | null {
  const normalized = rawText
    .trim()
    .replace(/\s+/g, ' ')
    .replace(/[.,!?;:]+$/g, '');

  if (!normalized) return null;

  // 1. Counting commands: "count 1 to 20", "count from 1 to 50", "count to 15", "counting 1-10"
  const countRangeMatch = normalized.match(
    /^(?:please\s+|print\s+|write\s+)?(?:count|counting|numbers?)(?:\s+from)?\s+(-?\d+)\s*(?:to|till|upto|up\s+to|-|–|—)\s*(-?\d+)$/i
  );
  if (countRangeMatch) {
    const start = Number.parseInt(countRangeMatch[1], 10);
    const end = Number.parseInt(countRangeMatch[2], 10);
    if (Number.isFinite(start) && Number.isFinite(end)) {
      return { kind: 'count', start, end };
    }
  }

  const countSingleMatch = normalized.match(
    /^(?:please\s+|print\s+|write\s+)?(?:count|counting|numbers?)\s+(?:to|till|upto|up\s+to)\s+(-?\d+)$/i
  );
  if (countSingleMatch) {
    const end = Number.parseInt(countSingleMatch[1], 10);
    if (Number.isFinite(end)) {
      return { kind: 'count', start: 1, end };
    }
  }

  // 2. Multiplication table commands: "table of 2", "tables of 5", "table 7", "table of 3 up to 12 [normal|vertical|both]"
  const tableMatch = normalized.match(
    /^(?:please\s+|print\s+|write\s+)?(?:multiplication\s+)?tables?\s*(?:of|for)?\s*(-?\d+(?:\.\d+)?)(?:\s*(?:up\s*to|upto|till|to)\s*(\d+))?(?:\s+(normal|vertical|both))?$/i
  );
  if (tableMatch) {
    const base = Number.parseFloat(tableMatch[1]);
    const rows = tableMatch[2] ? Number.parseInt(tableMatch[2], 10) : 10;
    const explicitFmt = tableMatch[3]?.toLowerCase() as TableOutputFormat | undefined;
    if (Number.isFinite(base)) {
      return {
        kind: 'table',
        base,
        rows: Math.max(1, Math.min(MAX_TABLE_ROWS, Number.isFinite(rows) ? rows : 10)),
        format: explicitFmt || 'both',
        formatExplicit: Boolean(explicitFmt),
      };
    }
  }

  const suffixTableMatch = normalized.match(
    /^(-?\d+(?:\.\d+)?)\s*(?:ka\s+table|times\s+table|table)(?:\s+(normal|vertical|both))?$/i
  );
  if (suffixTableMatch) {
    const base = Number.parseFloat(suffixTableMatch[1]);
    const explicitFmt = suffixTableMatch[2]?.toLowerCase() as TableOutputFormat | undefined;
    if (Number.isFinite(base)) {
      return {
        kind: 'table',
        base,
        rows: 10,
        format: explicitFmt || 'both',
        formatExplicit: Boolean(explicitFmt),
      };
    }
  }

  return null;
}

function formatNumberValue(val: number): string {
  if (Number.isInteger(val)) return String(val);
  return String(Number(val.toFixed(4)));
}

export function buildCountingText(
  start: number,
  end: number,
  preferredColumns?: number
): { text: string; width: number; clampedCount: number } {
  const step = start <= end ? 1 : -1;
  const totalRequested = Math.abs(end - start) + 1;
  const clampedCount = Math.min(MAX_COUNT_ITEMS, totalRequested);

  const values: string[] = [];
  for (let i = 0; i < clampedCount; i++) {
    values.push(String(start + i * step));
  }

  const maxLen = values.reduce((acc, v) => Math.max(acc, v.length), 1);
  const cols = preferredColumns
    ? Math.max(1, Math.min(20, preferredColumns))
    : clampedCount <= 10
      ? clampedCount
      : 10;

  const lines: string[] = [];
  for (let i = 0; i < values.length; i += cols) {
    const slice = values.slice(i, i + cols).map((v) => v.padStart(maxLen, ' '));
    lines.push(slice.join('  '));
  }

  const longestLine = lines.reduce((acc, l) => Math.max(acc, l.length), 1);
  const estimatedWidth = Math.max(140, Math.min(680, Math.round(longestLine * 10.6 + 32)));

  return {
    text: lines.join('\n'),
    width: estimatedWidth,
    clampedCount,
  };
}

export function buildTableNormalText(base: number, rows = 10): { text: string; width: number } {
  const safeRows = Math.max(1, Math.min(MAX_TABLE_ROWS, rows));
  const baseLabel = formatNumberValue(base);
  const lines: string[] = [];

  for (let i = 1; i <= safeRows; i++) {
    const product = formatNumberValue(i * base);
    lines.push(`${i} * ${baseLabel} = ${product}`);
  }

  const longestLine = lines.reduce((acc, l) => Math.max(acc, l.length), 8);
  const estimatedWidth = Math.max(165, Math.min(360, Math.round(longestLine * 11 + 36)));

  return {
    text: lines.join('\n'),
    width: estimatedWidth,
  };
}

export function buildTableVerticalText(base: number, rows = 10): { text: string; width: number } {
  const safeRows = Math.max(1, Math.min(MAX_TABLE_ROWS, rows));
  const lines: string[] = [];

  for (let i = 1; i <= safeRows; i++) {
    lines.push(formatNumberValue(i * base));
  }

  const longestLine = lines.reduce((acc, l) => Math.max(acc, l.length), 2);
  const estimatedWidth = Math.max(88, Math.min(200, Math.round(longestLine * 11 + 36)));

  return {
    text: lines.join('\n'),
    width: estimatedWidth,
  };
}

export function createElementsFromRepeaterCommand(
  command: BoardRepeaterCommand,
  options: {
    x: number;
    y: number;
    color: string;
    bold?: boolean;
    italic?: boolean;
  }
): BoardElement[] {
  const now = Date.now();
  const baseX = Math.max(16, Math.round(options.x));
  const baseY = Math.max(16, Math.round(options.y));

  if (command.kind === 'count') {
    const { text, width } = buildCountingText(command.start, command.end, command.columns);
    const clampedX = Math.min(baseX, Math.max(16, 740 - width));
    return [
      {
        id: `cnt-${now}`,
        name: `Count ${command.start} to ${command.end}`,
        type: 'text',
        x: clampedX,
        y: baseY,
        width,
        visible: true,
        locked: false,
        color: options.color,
        bold: options.bold ?? true,
        italic: options.italic ?? false,
        mono: true,
        align: 'left',
        text,
      },
    ];
  }

  const baseLabel = formatNumberValue(command.base);
  const normal = buildTableNormalText(command.base, command.rows);
  const vertical = buildTableVerticalText(command.base, command.rows);
  const clampedY = Math.min(baseY, 240);

  if (command.format === 'normal') {
    return [
      {
        id: `tbl-norm-${now}`,
        name: `Table of ${baseLabel} (Normal)`,
        type: 'text',
        x: Math.min(baseX, Math.max(16, 740 - normal.width)),
        y: clampedY,
        width: normal.width,
        visible: true,
        locked: false,
        color: options.color,
        bold: options.bold ?? true,
        italic: options.italic ?? false,
        mono: true,
        align: 'left',
        text: normal.text,
      },
    ];
  }

  if (command.format === 'vertical') {
    return [
      {
        id: `tbl-vert-${now}`,
        name: `Table of ${baseLabel} (Vertical)`,
        type: 'text',
        x: Math.min(baseX, Math.max(16, 740 - vertical.width)),
        y: clampedY,
        width: vertical.width,
        visible: true,
        locked: false,
        color: options.color,
        bold: options.bold ?? true,
        italic: options.italic ?? false,
        mono: true,
        align: 'left',
        text: vertical.text,
      },
    ];
  }

  // Default: Both formats side-by-side (1*2=2 and vertical 2, 4, 6, 8...)
  const totalWidth = normal.width + 24 + vertical.width;
  const startX = Math.min(baseX, Math.max(16, 748 - totalWidth));

  return [
    {
      id: `tbl-norm-${now}`,
      name: `Table of ${baseLabel} (Normal)`,
      type: 'text',
      x: startX,
      y: clampedY,
      width: normal.width,
      visible: true,
      locked: false,
      color: options.color,
      bold: options.bold ?? true,
      italic: options.italic ?? false,
      mono: true,
      align: 'left',
      text: normal.text,
    },
    {
      id: `tbl-vert-${now + 1}`,
      name: `Table of ${baseLabel} (Vertical)`,
      type: 'text',
      x: startX + normal.width + 24,
      y: clampedY,
      width: vertical.width,
      visible: true,
      locked: false,
      color: options.color,
      bold: options.bold ?? true,
      italic: options.italic ?? false,
      mono: true,
      align: 'left',
      text: vertical.text,
    },
  ];
}

export function describeRepeaterCommand(command: BoardRepeaterCommand): string {
  if (command.kind === 'count') {
    return `Counting ${command.start} to ${command.end}`;
  }
  const label = formatNumberValue(command.base);
  if (command.format === 'normal') return `Table of ${label} (1*${label}=${label})`;
  if (command.format === 'vertical') return `Table of ${label} (Vertical)`;
  return `Table of ${label} (Normal 1*${label}=${label} + Vertical)`;
}
