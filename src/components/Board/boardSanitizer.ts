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
