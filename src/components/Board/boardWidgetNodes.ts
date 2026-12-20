import { Node } from '@tiptap/core';
import type { DOMOutputSpec } from '@tiptap/pm/model';
import { formatFormulaValue } from '../../utils/safeMathParser';
import { formatKrw, type RoiRowInput } from '../../utils/lottoRoiCalculator';

export type LottoSlipSlot = 'A' | 'B' | 'C' | 'D' | 'E';
export type LottoSlipMode = 'manual' | 'semi' | 'auto';

export interface LottoSlipGame {
  slot: LottoSlipSlot;
  mode: LottoSlipMode;
  numbers: number[];
}

export interface LottoSlipPayload {
  episode: number | null;
  memo: string;
  games: LottoSlipGame[];
}

export interface FormulaPayload {
  label: string;
  expression: string;
  result: number;
  format: 'number' | 'krw' | 'percent';
  display: 'inline' | 'card';
}

export interface RoiSummaryPayload {
  title: string;
  afterTax: boolean;
  rows: RoiRowInput[];
  summary: {
    totalGames: number;
    totalCost: number;
    totalPrize: number;
    netProfit: number;
    roiPercent: number;
  };
}

export function getLottoBallBand(num: number): string {
  if (num <= 10) return '1-10';
  if (num <= 20) return '11-20';
  if (num <= 30) return '21-30';
  if (num <= 40) return '31-40';
  return '41-45';
}

const MODE_LABELS: Record<LottoSlipMode, string> = {
  manual: '수동',
  semi: '반자동',
  auto: '자동',
};

function parsePayloadAttr<T>(el: HTMLElement): T | null {
  const raw = el.getAttribute('data-widget-payload');
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export const LottoSlipNode = Node.create({
  name: 'lottoSlip',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,

  addAttributes() {
    return {
      payload: {
        default: null,
        parseHTML: (el: HTMLElement) => parsePayloadAttr<LottoSlipPayload>(el),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-board-widget="lotto-slip"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const payload = HTMLAttributes.payload as LottoSlipPayload | null;
    if (
      !payload ||
      !Array.isArray(payload.games) ||
      payload.games.length === 0
    ) {
      return ['div', { 'data-board-widget': 'lotto-slip' }];
    }

    const headerChildren: DOMOutputSpec[] = [
      [
        'span',
        { 'data-widget-part': 'title' },
        payload.episode
          ? `로또 6/45 · 제 ${payload.episode}회`
          : '로또 6/45 조합 용지',
      ],
      ['span', { 'data-widget-part': 'badge' }, `${payload.games.length}게임`],
    ];
    if (payload.memo) {
      headerChildren.push([
        'span',
        { 'data-widget-part': 'meta' },
        payload.memo,
      ]);
    }

    const rowSpecs: DOMOutputSpec[] = payload.games.map((g) => {
      const sorted = [...g.numbers].sort((a, b) => a - b);
      const ballSpecs: DOMOutputSpec[] = sorted.map((n) => [
        'span',
        { 'data-lotto-ball': getLottoBallBand(n) },
        String(n),
      ]);
      return [
        'div',
        { 'data-widget-part': 'row' },
        ['span', { 'data-widget-part': 'slot' }, g.slot],
        ['span', { 'data-widget-part': 'mode' }, MODE_LABELS[g.mode] ?? '수동'],
        ['span', { 'data-widget-part': 'balls' }, ...ballSpecs],
      ];
    });

    return [
      'div',
      {
        'data-board-widget': 'lotto-slip',
        'data-widget-payload': JSON.stringify(payload),
      },
      ['div', { 'data-widget-part': 'header' }, ...headerChildren],
      ['div', { 'data-widget-part': 'body' }, ...rowSpecs],
    ];
  },
});

export const FormulaInlineNode = Node.create({
  name: 'formulaInline',
  group: 'inline',
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      payload: {
        default: null,
        parseHTML: (el: HTMLElement) => parsePayloadAttr<FormulaPayload>(el),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-board-widget="formula-inline"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const payload = HTMLAttributes.payload as FormulaPayload | null;
    if (!payload) {
      return ['span', { 'data-board-widget': 'formula-inline' }];
    }
    const formatted = formatFormulaValue(payload.result, payload.format);
    const children: DOMOutputSpec[] = [];
    if (payload.label) {
      children.push(['span', { 'data-widget-part': 'title' }, payload.label]);
    }
    children.push(['span', { 'data-widget-part': 'result' }, formatted]);
    children.push([
      'span',
      { 'data-widget-part': 'expr' },
      `(${payload.expression})`,
    ]);

    return [
      'span',
      {
        'data-board-widget': 'formula-inline',
        'data-widget-payload': JSON.stringify(payload),
      },
      ...children,
    ];
  },
});

export const FormulaCardNode = Node.create({
  name: 'formulaCard',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,

  addAttributes() {
    return {
      payload: {
        default: null,
        parseHTML: (el: HTMLElement) => parsePayloadAttr<FormulaPayload>(el),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-board-widget="formula-card"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const payload = HTMLAttributes.payload as FormulaPayload | null;
    if (!payload) {
      return ['div', { 'data-board-widget': 'formula-card' }];
    }
    const formatted = formatFormulaValue(payload.result, payload.format);

    return [
      'div',
      {
        'data-board-widget': 'formula-card',
        'data-widget-payload': JSON.stringify(payload),
      },
      [
        'div',
        { 'data-widget-part': 'header' },
        [
          'span',
          { 'data-widget-part': 'title' },
          payload.label || '수식 계산 결과',
        ],
        ['span', { 'data-widget-part': 'badge' }, 'fx 계산'],
      ],
      [
        'div',
        { 'data-widget-part': 'body' },
        ['span', { 'data-widget-part': 'expr' }, `${payload.expression} =`],
        ['span', { 'data-widget-part': 'result' }, formatted],
      ],
    ];
  },
});

export const RoiSummaryNode = Node.create({
  name: 'roiSummary',
  group: 'block',
  atom: true,
  selectable: true,
  draggable: true,

  addAttributes() {
    return {
      payload: {
        default: null,
        parseHTML: (el: HTMLElement) => parsePayloadAttr<RoiSummaryPayload>(el),
      },
    };
  },

  parseHTML() {
    return [{ tag: 'div[data-board-widget="roi-summary"]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const payload = HTMLAttributes.payload as RoiSummaryPayload | null;
    if (!payload || !payload.summary) {
      return ['div', { 'data-board-widget': 'roi-summary' }];
    }
    const { summary } = payload;
    const sign =
      summary.roiPercent > 0 ? 'pos' : summary.roiPercent < 0 ? 'neg' : 'zero';
    const roiText = `${summary.roiPercent > 0 ? '+' : ''}${summary.roiPercent}%`;
    const netText = `${summary.netProfit > 0 ? '+' : ''}${formatKrw(summary.netProfit)}`;

    const tableRows: DOMOutputSpec[] = payload.rows.map((r) => {
      const winSummary =
        r.wins
          .map((cnt, idx) => (cnt > 0 ? `${idx + 1}등 ${cnt}` : null))
          .filter(Boolean)
          .join(', ') || '낙첨';
      return [
        'tr',
        {},
        ['td', {}, r.episode ? `${r.episode}회` : '미지정'],
        ['td', {}, `${r.games.toLocaleString('ko-KR')}게임`],
        ['td', {}, winSummary],
        [
          'td',
          {},
          r.prizeSource === 'actual'
            ? '실제 당첨금'
            : r.prizeSource === 'custom'
              ? '직접 입력'
              : '기본 추정',
        ],
      ];
    });

    return [
      'div',
      {
        'data-board-widget': 'roi-summary',
        'data-widget-payload': JSON.stringify(payload),
        'data-roi-sign': sign,
      },
      [
        'div',
        { 'data-widget-part': 'header' },
        [
          'span',
          { 'data-widget-part': 'title' },
          payload.title || '로또 회차별 수익률(ROI) 리포트',
        ],
        [
          'span',
          { 'data-widget-part': 'badge' },
          `${payload.afterTax ? '세후 예상' : '세전'} · ROI ${roiText}`,
        ],
      ],
      [
        'div',
        { 'data-widget-part': 'kpis' },
        [
          'div',
          { 'data-widget-part': 'kpi' },
          ['span', { 'data-widget-part': 'kpi-label' }, '총 투자금'],
          [
            'span',
            { 'data-widget-part': 'kpi-value' },
            `${formatKrw(summary.totalCost)} (${summary.totalGames.toLocaleString('ko-KR')}게임)`,
          ],
        ],
        [
          'div',
          { 'data-widget-part': 'kpi' },
          [
            'span',
            { 'data-widget-part': 'kpi-label' },
            payload.afterTax ? '총 당첨금 (세후)' : '총 당첨금 (세전)',
          ],
          [
            'span',
            { 'data-widget-part': 'kpi-value' },
            formatKrw(summary.totalPrize),
          ],
        ],
        [
          'div',
          { 'data-widget-part': 'kpi' },
          ['span', { 'data-widget-part': 'kpi-label' }, '순수익'],
          ['span', { 'data-widget-part': 'kpi-value' }, netText],
        ],
        [
          'div',
          { 'data-widget-part': 'kpi' },
          ['span', { 'data-widget-part': 'kpi-label' }, '수익률 (ROI)'],
          ['span', { 'data-widget-part': 'kpi-value' }, roiText],
        ],
      ],
      [
        'table',
        {},
        [
          'thead',
          {},
          [
            'tr',
            {},
            ['th', {}, '회차'],
            ['th', {}, '구매'],
            ['th', {}, '당첨 내역'],
            ['th', {}, '당첨금 기준'],
          ],
        ],
        ['tbody', {}, ...tableRows],
      ],
      [
        'div',
        { 'data-widget-part': 'note' },
        payload.afterTax
          ? '※ 200만원 이하 비과세, 1게임(1,000원) 공제 후 3억 이하 22% · 초과분 33% (지급청구일 기준 예상치)'
          : '※ 세전 당첨금 기준 계산 (1게임 = 1,000원)',
      ],
    ];
  },
});
