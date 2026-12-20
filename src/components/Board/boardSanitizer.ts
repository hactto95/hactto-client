import DOMPurify from 'dompurify';

export type BoardTextColor =
  | 'red'
  | 'orange'
  | 'yellow'
  | 'green'
  | 'blue'
  | 'purple'
  | 'pink'
  | 'gray';

export type BoardBgColor =
  | 'yellow'
  | 'green'
  | 'blue'
  | 'purple'
  | 'red'
  | 'gray';

export type BoardTextSize = 'sm' | 'md' | 'lg' | 'xl';

export type BoardTextAlign = 'left' | 'center' | 'right';

export const ALLOWED_BOARD_TAGS: string[] = [
  'p',
  'br',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'blockquote',
  'ul',
  'ol',
  'li',
  'hr',
  'a',
  'img',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'span',
  'div',
  'h2',
  'h3',
];

export const ALLOWED_BOARD_ATTRS: string[] = [
  'href',
  'target',
  'rel',
  'src',
  'alt',
  'data-color',
  'data-bg',
  'data-size',
  'data-align',
  'data-board-widget',
  'data-widget-payload',
  'data-widget-part',
  'data-lotto-ball',
  'data-roi-sign',
  'colspan',
  'rowspan',
];

const ALLOWED_TEXT_COLORS = new Set<string>([
  'red',
  'orange',
  'yellow',
  'green',
  'blue',
  'purple',
  'pink',
  'gray',
]);

const ALLOWED_BG_COLORS = new Set<string>([
  'yellow',
  'green',
  'blue',
  'purple',
  'red',
  'gray',
]);

const ALLOWED_TEXT_SIZES = new Set<string>(['sm', 'md', 'lg', 'xl']);

const ALLOWED_TEXT_ALIGNS = new Set<string>(['left', 'center', 'right']);

const ALLOWED_WIDGET_TYPES = new Set<string>([
  'lotto-slip',
  'formula-inline',
  'formula-card',
  'roi-summary',
]);

const ALLOWED_WIDGET_PARTS = new Set<string>([
  'header',
  'title',
  'badge',
  'meta',
  'body',
  'row',
  'slot',
  'mode',
  'balls',
  'expr',
  'result',
  'kpis',
  'kpi',
  'kpi-label',
  'kpi-value',
  'table',
  'note',
]);

const ALLOWED_LOTTO_BALL_BANDS = new Set<string>([
  '1-10',
  '11-20',
  '21-30',
  '31-40',
  '41-45',
]);

const ALLOWED_ROI_SIGNS = new Set<string>(['pos', 'neg', 'zero']);
const ALLOWED_SLOTS = new Set<string>(['A', 'B', 'C', 'D', 'E']);
const ALLOWED_MODES = new Set<string>(['manual', 'semi', 'auto']);
const ALLOWED_FORMULA_FORMATS = new Set<string>(['number', 'krw', 'percent']);
const ALLOWED_PRIZE_SOURCES = new Set<string>(['actual', 'custom', 'default']);
const MAX_WIDGET_PAYLOAD_LENGTH = 8192;

function sanitizeClientWidgetPayload(
  widgetType: string,
  rawPayload: string | null,
): string | null {
  if (!rawPayload || rawPayload.length > MAX_WIDGET_PAYLOAD_LENGTH) return null;
  let parsed: Record<string, unknown>;
  try {
    const obj: unknown = JSON.parse(rawPayload);
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null;
    parsed = obj as Record<string, unknown>;
  } catch {
    return null;
  }

  if (widgetType === 'lotto-slip') {
    const games = parsed.games;
    if (!Array.isArray(games) || games.length < 1 || games.length > 5) {
      return null;
    }
    const cleanGames = [];
    for (const item of games) {
      if (!item || typeof item !== 'object') return null;
      const g = item as Record<string, unknown>;
      if (
        typeof g.slot !== 'string' ||
        !ALLOWED_SLOTS.has(g.slot) ||
        typeof g.mode !== 'string' ||
        !ALLOWED_MODES.has(g.mode) ||
        !Array.isArray(g.numbers) ||
        g.numbers.length !== 6
      ) {
        return null;
      }
      const numSet = new Set<number>();
      for (const n of g.numbers) {
        if (typeof n !== 'number' || !Number.isInteger(n) || n < 1 || n > 45) {
          return null;
        }
        numSet.add(n);
      }
      if (numSet.size !== 6) return null;
      cleanGames.push({
        slot: g.slot,
        mode: g.mode,
        numbers: Array.from(numSet).sort((a, b) => a - b),
      });
    }
    const episode =
      typeof parsed.episode === 'number' &&
      Number.isInteger(parsed.episode) &&
      parsed.episode >= 1 &&
      parsed.episode <= 99999
        ? parsed.episode
        : null;
    const memo =
      typeof parsed.memo === 'string' ? parsed.memo.trim().slice(0, 60) : '';
    return JSON.stringify({ episode, memo, games: cleanGames });
  }

  if (widgetType === 'formula-inline' || widgetType === 'formula-card') {
    const expression =
      typeof parsed.expression === 'string'
        ? parsed.expression.trim().slice(0, 120)
        : '';
    if (!expression) return null;
    if (typeof parsed.result !== 'number' || !Number.isFinite(parsed.result)) {
      return null;
    }
    const format =
      typeof parsed.format === 'string' &&
      ALLOWED_FORMULA_FORMATS.has(parsed.format)
        ? parsed.format
        : 'number';
    const display = widgetType === 'formula-inline' ? 'inline' : 'card';
    const label =
      typeof parsed.label === 'string' ? parsed.label.trim().slice(0, 60) : '';
    return JSON.stringify({
      label,
      expression,
      result: parsed.result,
      format,
      display,
    });
  }

  if (widgetType === 'roi-summary') {
    const rows = parsed.rows;
    if (!Array.isArray(rows) || rows.length < 1 || rows.length > 20) {
      return null;
    }
    const cleanRows = [];
    for (const item of rows) {
      if (!item || typeof item !== 'object') return null;
      const r = item as Record<string, unknown>;
      if (
        typeof r.games !== 'number' ||
        !Number.isInteger(r.games) ||
        r.games < 1 ||
        r.games > 100000 ||
        !Array.isArray(r.wins) ||
        r.wins.length !== 5 ||
        !Array.isArray(r.rankAmounts) ||
        r.rankAmounts.length !== 5
      ) {
        return null;
      }
      const cleanWins: number[] = [];
      for (const w of r.wins) {
        if (
          typeof w !== 'number' ||
          !Number.isInteger(w) ||
          w < 0 ||
          w > 100000
        ) {
          return null;
        }
        cleanWins.push(w);
      }
      const cleanAmounts: number[] = [];
      for (const a of r.rankAmounts) {
        if (typeof a !== 'number' || !Number.isFinite(a) || a < 0) return null;
        cleanAmounts.push(Math.trunc(a));
      }
      const episode =
        typeof r.episode === 'number' &&
        Number.isInteger(r.episode) &&
        r.episode >= 1 &&
        r.episode <= 99999
          ? r.episode
          : null;
      const prizeSource =
        typeof r.prizeSource === 'string' &&
        ALLOWED_PRIZE_SOURCES.has(r.prizeSource)
          ? r.prizeSource
          : 'default';
      cleanRows.push({
        episode,
        games: r.games,
        wins: cleanWins,
        prizeSource,
        rankAmounts: cleanAmounts,
      });
    }
    const s = parsed.summary as Record<string, unknown> | undefined;
    if (!s || typeof s !== 'object') return null;
    const nums = [
      s.totalGames,
      s.totalCost,
      s.totalPrize,
      s.netProfit,
      s.roiPercent,
    ];
    if (nums.some((n) => typeof n !== 'number' || !Number.isFinite(n))) {
      return null;
    }
    const title =
      typeof parsed.title === 'string' ? parsed.title.trim().slice(0, 80) : '';
    return JSON.stringify({
      title,
      afterTax: Boolean(parsed.afterTax),
      rows: cleanRows,
      summary: {
        totalGames: Math.trunc(s.totalGames as number),
        totalCost: Math.trunc(s.totalCost as number),
        totalPrize: Math.trunc(s.totalPrize as number),
        netProfit: Math.trunc(s.netProfit as number),
        roiPercent: Number((s.roiPercent as number).toFixed(2)),
      },
    });
  }

  return null;
}

function isAllowedHref(raw: string): boolean {
  const trimmed = raw.trim();
  return /^https?:\/\//i.test(trimmed);
}

function isAllowedImageSrc(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (/^data:/i.test(trimmed)) return false;
  return /^https?:\/\//i.test(trimmed) || trimmed.startsWith('/uploads/');
}

/**
 * Sanitizes rich board HTML 1:1 with backend `board-html-sanitizer.ts`.
 * Strips all inline `style`, disallowed tags/attrs, `data:` images,
 * non-http(s) links, and invalid `data-*` attribute values.
 */
export function sanitizeBoardHtml(html: string): string {
  if (!html) return '';

  const fragment = DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ALLOWED_BOARD_TAGS,
    ALLOWED_ATTR: ALLOWED_BOARD_ATTRS,
    FORBID_ATTR: ['style'],
    RETURN_DOM_FRAGMENT: true,
  });

  const elements = Array.from(fragment.querySelectorAll('*'));
  for (const el of elements) {
    const tag = el.tagName.toLowerCase();

    // Enforce safe image src (no data: base64 or arbitrary protocols)
    if (tag === 'img') {
      const src = el.getAttribute('src') ?? '';
      if (!isAllowedImageSrc(src)) {
        el.remove();
        continue;
      }
    }

    // Enforce http(s) links with rel="noopener noreferrer" target="_blank"
    if (tag === 'a') {
      const href = el.getAttribute('href') ?? '';
      if (!isAllowedHref(href)) {
        el.removeAttribute('href');
        el.removeAttribute('target');
        el.removeAttribute('rel');
      } else {
        el.setAttribute('href', href.trim());
        el.setAttribute('target', '_blank');
        el.setAttribute('rel', 'noopener noreferrer');
      }
    }

    // Validate fixed WCAG AA attribute enums
    const dataColor = el.getAttribute('data-color');
    if (dataColor !== null && !ALLOWED_TEXT_COLORS.has(dataColor)) {
      el.removeAttribute('data-color');
    }

    const dataBg = el.getAttribute('data-bg');
    if (dataBg !== null && !ALLOWED_BG_COLORS.has(dataBg)) {
      el.removeAttribute('data-bg');
    }

    const dataSize = el.getAttribute('data-size');
    if (dataSize !== null && !ALLOWED_TEXT_SIZES.has(dataSize)) {
      el.removeAttribute('data-size');
    }

    const dataAlign = el.getAttribute('data-align');
    if (dataAlign !== null && !ALLOWED_TEXT_ALIGNS.has(dataAlign)) {
      el.removeAttribute('data-align');
    }

    const widgetType = el.getAttribute('data-board-widget');
    if (widgetType !== null) {
      if (!ALLOWED_WIDGET_TYPES.has(widgetType)) {
        el.remove();
        continue;
      }
      const normalizedPayload = sanitizeClientWidgetPayload(
        widgetType,
        el.getAttribute('data-widget-payload'),
      );
      if (!normalizedPayload) {
        el.remove();
        continue;
      }
      el.setAttribute('data-widget-payload', normalizedPayload);
    } else if (el.hasAttribute('data-widget-payload')) {
      el.removeAttribute('data-widget-payload');
    }

    const widgetPart = el.getAttribute('data-widget-part');
    if (widgetPart !== null && !ALLOWED_WIDGET_PARTS.has(widgetPart)) {
      el.removeAttribute('data-widget-part');
    }

    const lottoBall = el.getAttribute('data-lotto-ball');
    if (lottoBall !== null && !ALLOWED_LOTTO_BALL_BANDS.has(lottoBall)) {
      el.removeAttribute('data-lotto-ball');
    }

    const roiSign = el.getAttribute('data-roi-sign');
    if (roiSign !== null && !ALLOWED_ROI_SIGNS.has(roiSign)) {
      el.removeAttribute('data-roi-sign');
    }

    if (
      tag === 'div' &&
      !el.hasAttribute('data-board-widget') &&
      !el.hasAttribute('data-widget-part')
    ) {
      const parent = el.parentNode;
      if (parent) {
        while (el.firstChild) {
          parent.insertBefore(el.firstChild, el);
        }
        parent.removeChild(el);
      }
    }
  }

  const container = document.createElement('div');
  container.appendChild(fragment);
  return container.innerHTML;
}

/**
 * Wraps every `<table>` inside sanitized HTML in `<div class="board-table-scroll">`
 * so wide tables scroll horizontally without breaking 360px mobile viewports.
 */
export function wrapBoardTables(sanitizedHtml: string): string {
  if (!sanitizedHtml || !sanitizedHtml.includes('<table')) {
    return sanitizedHtml;
  }

  const container = document.createElement('div');
  container.innerHTML = sanitizedHtml;

  const tables = Array.from(container.querySelectorAll('table'));
  for (const table of tables) {
    const parent = table.parentElement;
    if (parent && parent.classList.contains('board-table-scroll')) {
      continue;
    }
    const wrapper = document.createElement('div');
    wrapper.className = 'board-table-scroll';
    table.parentNode?.insertBefore(wrapper, table);
    wrapper.appendChild(table);
  }

  return container.innerHTML;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Safely converts a legacy PLAIN text post into editable board HTML
 * (escapes HTML entities such as `<1등 기원>` and converts paragraphs/newlines).
 */
export function plainTextToBoardHtml(plain: string): string {
  if (!plain) return '';

  const normalized = plain.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (!normalized.trim()) return '';

  const paragraphs = normalized.split(/\n{2,}/);
  return paragraphs
    .map((para) => {
      const escaped = escapeHtml(para).replace(/\n/g, '<br />');
      return `<p>${escaped}</p>`;
    })
    .join('');
}
