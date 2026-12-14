import type { LotteryBallStat, WinningNumber } from '../types';
import {
  getArchiveDefaultTitle,
  getFolderPathLabel,
  type ArchiveFolder,
  type ArchiveItemSummary,
} from '../types/archive';

export interface SparklinePoint {
  episode: number;
  score: number;
}

export interface AlgorithmOverviewItem {
  algorithm: string;
  tier?: 'STANDARD' | 'PREMIUM' | 'ULTRA_PREMIUM' | string;
  average: number;
  recentAverage: number;
  momentum: number;
  stdDev: number;
  bestScore: number;
  worstScore: number;
  sampleCount: number;
  episodeCount: number;
  highScoreRate: number;
  sparkline: SparklinePoint[];
}

export const CHART_SERIES_COLORS = ['#06b6d4', '#8b5cf6', '#f59e0b'] as const;

/**
 * Computes a simple moving average over a numeric series.
 * Returns null for indices before enough samples accumulate, or when windowSize <= 1.
 */
export function calcMovingAverage(
  values: number[],
  windowSize: number = 5,
): (number | null)[] {
  if (windowSize <= 1) return values.map((v) => Math.round(v * 100) / 100);
  return values.map((_, idx) => {
    if (idx < windowSize - 1) return null;
    let sum = 0;
    for (let i = idx - windowSize + 1; i <= idx; i += 1) {
      sum += values[i];
    }
    return Math.round((sum / windowSize) * 100) / 100;
  });
}

const escapeCsvCell = (value: string | number | null | undefined): string => {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

/**
 * Shared UTF-8 BOM CSV downloader so Korean headers open cleanly in Excel/Numbers/Sheets.
 */
export function downloadCsv(
  filenamePrefix: string,
  headers: string[],
  rows: (string | number | null | undefined)[][],
): void {
  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ];

  const bom = '\uFEFF';
  const blob = new Blob([bom + lines.join('\r\n')], {
    type: 'text/csv;charset=utf-8;',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `${filenamePrefix}-${today}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Downloads the algorithm performance overview table as a CSV file.
 */
export function exportAlgorithmOverviewCsv(
  rows: AlgorithmOverviewItem[],
  getDisplayName: (algorithm: string) => string,
): void {
  const headers = [
    '순위',
    '알고리즘',
    '코드',
    '전체 평균(%)',
    '최근 10회 평균(%)',
    '모멘텀(Δ%p)',
    '안정성(표준편차 σ)',
    '최고 점수(%)',
    '최저 점수(%)',
    '50점+ 비율(%)',
    '분석 회차 수',
    '누적 샘플 수',
  ];

  const dataRows = rows.map((row, idx) => [
    idx + 1,
    getDisplayName(row.algorithm),
    row.algorithm,
    row.average.toFixed(2),
    row.recentAverage.toFixed(2),
    row.momentum >= 0 ? `+${row.momentum.toFixed(2)}` : row.momentum.toFixed(2),
    row.stdDev.toFixed(2),
    row.bestScore.toFixed(2),
    row.worstScore.toFixed(2),
    row.highScoreRate.toFixed(2),
    row.episodeCount,
    row.sampleCount,
  ]);

  downloadCsv('hactto-algorithm-stats', headers, dataRows);
}

/**
 * Downloads historical winning numbers (with analysis metrics if available) as a CSV file.
 */
export function exportWinningNumbersCsv(
  items: WinningNumber[],
  filenamePrefix: string = 'hactto-winning-numbers',
): void {
  const headers = [
    '회차',
    '1구',
    '2구',
    '3구',
    '4구',
    '5구',
    '6구',
    '보너스',
    '총합',
    'AC값',
    '홀수',
    '짝수',
    '저번호(1~22)',
    '고번호(23~45)',
    'HOT',
    'WARM',
    'COLD',
  ];

  const dataRows = items.map((item) => {
    const nums = item.numbers || [];
    const a = item.analysis;
    return [
      item.episode,
      nums[0] ?? '',
      nums[1] ?? '',
      nums[2] ?? '',
      nums[3] ?? '',
      nums[4] ?? '',
      nums[5] ?? '',
      nums[6] ?? '',
      a?.sum ?? '',
      a?.ac ?? '',
      a?.odd ?? '',
      a?.even ?? '',
      a?.low ?? '',
      a?.high ?? '',
      a?.hot ?? '',
      a?.warm ?? '',
      a?.cold ?? '',
    ];
  });

  downloadCsv(filenamePrefix, headers, dataRows);
}

/**
 * Downloads 1~45 lottery ball statistics as a CSV file.
 */
export function exportBallStatsCsv(items: LotteryBallStat[]): void {
  const headers = [
    '번호',
    '출현 순위',
    '온도 상태',
    '총 출현 횟수',
    '보너스 출현',
    '출현율(%)',
    '최근 10회 출현',
    '최근 30회 출현',
    '미출현 기간(회)',
    '1구 출현',
    '2구 출현',
    '3구 출현',
    '4구 출현',
    '5구 출현',
    '6구 출현',
    '대표 궁합수',
  ];

  const dataRows = items.map((item) => [
    item.ball,
    item.rank,
    item.status,
    item.totalCount,
    item.bonusCount,
    item.appearanceRate.toFixed(2),
    item.recentTen,
    item.recentThirty,
    item.skip,
    item.positionCounts?.[0] ?? 0,
    item.positionCounts?.[1] ?? 0,
    item.positionCounts?.[2] ?? 0,
    item.positionCounts?.[3] ?? 0,
    item.positionCounts?.[4] ?? 0,
    item.positionCounts?.[5] ?? 0,
    (item.friendlyNumbers || []).slice(0, 5).join(' / '),
  ]);

  downloadCsv('hactto-ball-analysis', headers, dataRows);
}

/**
 * Downloads archive items (filtered or selected) as a UTF-8 BOM CSV file.
 */
export function exportArchiveItemsCsv(
  items: ArchiveItemSummary[],
  folders: ArchiveFolder[],
): void {
  const headers = [
    '회차',
    '유형',
    '별칭',
    '알고리즘',
    '1구',
    '2구',
    '3구',
    '4구',
    '5구',
    '6구',
    '당첨 등수',
    '적중 개수',
    '보너스 일치',
    '폴더',
    '생성일',
  ];

  const dataRows = items.map((item) => {
    const nums = item.numbers || [];
    const rankLabel = !item.matchResult
      ? '추첨 대기'
      : item.matchResult.rank > 0
        ? `${item.matchResult.rank}등`
        : '낙첨';
    const folderLabels = (item.folderIds || [])
      .map((fid) => getFolderPathLabel(folders, fid))
      .filter(Boolean)
      .join(' | ');

    return [
      item.episode,
      item.itemType === 'ALGORITHM' ? 'AI 예측' : '직접 저장',
      item.alias || getArchiveDefaultTitle(item),
      item.algorithm?.name || item.algorithm?.type || '직접 입력',
      nums[0] ?? '',
      nums[1] ?? '',
      nums[2] ?? '',
      nums[3] ?? '',
      nums[4] ?? '',
      nums[5] ?? '',
      rankLabel,
      item.matchResult ? item.matchResult.matchCount : '',
      item.matchResult ? (item.matchResult.bonusMatch ? 'Y' : 'N') : '',
      folderLabels,
      item.createdAt ? item.createdAt.slice(0, 10) : '',
    ];
  });

  downloadCsv('hactto-my-archive', headers, dataRows);
}
