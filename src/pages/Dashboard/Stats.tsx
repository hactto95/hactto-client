import { useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  ResponsiveContainer,
  ComposedChart,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { API_BASE_URL, parseAlgorithmName, getBallStyle } from '../../utils';
import {
  type AlgorithmOverviewItem,
  CHART_SERIES_COLORS,
  calcMovingAverage,
  exportAlgorithmOverviewCsv,
} from '../../utils/statsUtils';
import { LottoAnalysisCard } from '../../components/LottoAnalysisCard';
import { BallHoverTooltip } from '../../components/BallHoverTooltip';
import { SEO } from '../../components/SEO';

type SortKey =
  | 'average'
  | 'recentAverage'
  | 'momentum'
  | 'stdDev'
  | 'bestScore'
  | 'highScoreRate'
  | 'sampleCount';

interface HistoryPoint {
  episode: number;
  averageScore: number;
}

export function Stats() {
  const { appendAuth, showAlert } = useApp();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [algorithmTypes, setAlgorithmTypes] = useState<any[]>([]);
  const [overview, setOverview] = useState<AlgorithmOverviewItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Table sort state
  const [sortKey, setSortKey] = useState<SortKey>('average');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // Multi-algorithm comparison chart state
  const [comparedAlgorithms, setComparedAlgorithms] = useState<string[]>([]);
  const [historyPeriod, setHistoryPeriod] = useState<10 | 20 | 50>(20);
  const [showMA5, setShowMA5] = useState(true);
  const [historyByAlgo, setHistoryByAlgo] = useState<
    Record<string, HistoryPoint[]>
  >({});
  const [historyLoading, setHistoryLoading] = useState(false);

  // Episode detail modal state
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [clickedPointData, setClickedPointData] = useState<any | null>(null);
  const [clickedPointLoading, setClickedPointLoading] = useState(false);

  const getDisplayName = useCallback(
    (algoCode: string) =>
      parseAlgorithmName(
        algorithmTypes.find((a) => a.type === algoCode) || algoCode,
      ),
    [algorithmTypes],
  );

  // Prevent body scroll when modal is open
  useEffect(() => {
    const scrollContainer = document.querySelector(
      '.scroll-y-container',
    ) as HTMLElement | null;
    if (clickedPointLoading || clickedPointData) {
      document.body.style.overflow = 'hidden';
      if (scrollContainer) scrollContainer.style.overflowY = 'hidden';
    } else {
      document.body.style.overflow = '';
      if (scrollContainer) scrollContainer.style.overflowY = 'auto';
    }
    return () => {
      document.body.style.overflow = '';
      if (scrollContainer) scrollContainer.style.overflowY = 'auto';
    };
  }, [clickedPointLoading, clickedPointData]);

  // Initial parallel fetch for unified dashboard
  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      try {
        const [algoRes, overviewRes] = await Promise.all([
          fetch(appendAuth(`${API_BASE_URL}/algorithms`)),
          fetch(appendAuth(`${API_BASE_URL}/Analysis/overview`)),
        ]);

        if (algoRes.ok) {
          const d = await algoRes.json();
          setAlgorithmTypes(d.data || d || []);
        }

        let overviewList: AlgorithmOverviewItem[] = [];
        if (overviewRes.ok) {
          const d = await overviewRes.json();
          overviewList = d.data || d || [];
        } else {
          // Graceful fallback to legacy /Analysis/averages if overview is not yet deployed
          const avgRes = await fetch(
            appendAuth(`${API_BASE_URL}/Analysis/averages`),
          );
          if (avgRes.ok) {
            const d = await avgRes.json();
            const legacy: { algorithm: string; average: number }[] =
              d.data || d || [];
            overviewList = legacy.map((item) => ({
              algorithm: item.algorithm,
              average: item.average,
              recentAverage: item.average,
              momentum: 0,
              stdDev: 0,
              bestScore: item.average,
              worstScore: item.average,
              sampleCount: 0,
              episodeCount: 0,
              highScoreRate: 0,
              sparkline: [],
            }));
          }
        }

        setOverview(overviewList);
        if (overviewList.length > 0) {
          setComparedAlgorithms(
            overviewList.slice(0, 2).map((item) => item.algorithm),
          );
        }
      } catch (err) {
        console.error('Stats overview fetch failed', err);
        showAlert('error', '통계 데이터를 불러오지 못했습니다.');
      } finally {
        setLoading(false);
      }
    };

    fetchAll();
  }, [appendAuth, showAlert]);

  // Fetch multi-algorithm history whenever comparedAlgorithms or historyPeriod changes
  useEffect(() => {
    if (comparedAlgorithms.length === 0) return;

    let cancelled = false;
    const fetchHistories = async () => {
      setHistoryLoading(true);
      try {
        const entries = await Promise.all(
          comparedAlgorithms.map(async (algo) => {
            const res = await fetch(
              appendAuth(
                `${API_BASE_URL}/Analysis/history?algorithm=${encodeURIComponent(algo)}&limit=${historyPeriod}`,
              ),
            );
            if (!res.ok) return [algo, [] as HistoryPoint[]] as const;
            const d = await res.json();
            return [algo, (d.data || d || []) as HistoryPoint[]] as const;
          }),
        );
        if (!cancelled) {
          const map: Record<string, HistoryPoint[]> = {};
          for (const [algo, points] of entries) {
            map[algo] = points;
          }
          setHistoryByAlgo(map);
        }
      } catch (err) {
        console.error('Multi-algorithm history fetch failed', err);
      } finally {
        if (!cancelled) setHistoryLoading(false);
      }
    };

    fetchHistories();
    return () => {
      cancelled = true;
    };
  }, [comparedAlgorithms, historyPeriod, appendAuth]);

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      // Lower stdDev is better (more stable), default ascending for stdDev
      setSortDir(key === 'stdDev' ? 'asc' : 'desc');
    }
  };

  const toggleComparedAlgorithm = (algo: string) => {
    setComparedAlgorithms((prev) => {
      if (prev.includes(algo)) {
        if (prev.length === 1) return prev; // Keep at least 1 selected
        return prev.filter((a) => a !== algo);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), algo];
      }
      return [...prev, algo];
    });
  };

  const handlePointClick = async (episode: number, algorithm: string) => {
    setClickedPointLoading(true);
    setClickedPointData(null);
    try {
      const res = await fetch(
        appendAuth(
          `${API_BASE_URL}/Analysis/best?episode=${episode}&algorithm=${encodeURIComponent(algorithm)}`,
        ),
      );
      if (res.ok) {
        const d = await res.json();
        setClickedPointData(d.data || d);
      } else {
        showAlert(
          'error',
          '해당 회차 최고 분석 점수 조합 정보를 불러오지 못했습니다.',
        );
      }
    } catch (err) {
      console.error('Failed to fetch clicked episode best prediction', err);
      showAlert(
        'error',
        '해당 회차 최고 분석 점수 조합 정보를 불러오지 못했습니다.',
      );
    } finally {
      setClickedPointLoading(false);
    }
  };

  // Sorted table rows
  const sortedOverview = useMemo(() => {
    return [...overview].sort((a, b) => {
      const diff = a[sortKey] - b[sortKey];
      return sortDir === 'desc' ? -diff : diff;
    });
  }, [overview, sortKey, sortDir]);

  // Executive KPIs
  const kpis = useMemo(() => {
    const valid = overview.filter((item) => item.episodeCount > 0);
    const pool = valid.length > 0 ? valid : overview;
    const topAvg =
      pool.length > 0
        ? [...pool].sort((a, b) => b.average - a.average)[0]
        : null;
    const topMomentum =
      pool.length > 0
        ? [...pool].sort((a, b) => b.momentum - a.momentum)[0]
        : null;
    const mostStable =
      pool.length > 0 ? [...pool].sort((a, b) => a.stdDev - b.stdDev)[0] : null;
    const totalSamples = overview.reduce(
      (acc, item) => acc + item.sampleCount,
      0,
    );

    return { topAvg, topMomentum, mostStable, totalSamples };
  }, [overview]);

  // Merged chart data for Recharts ComposedChart
  const mergedChartData = useMemo(() => {
    const episodeSet = new Set<number>();
    comparedAlgorithms.forEach((algo) => {
      (historyByAlgo[algo] || []).forEach((pt) => episodeSet.add(pt.episode));
    });
    const episodes = Array.from(episodeSet).sort((a, b) => a - b);

    const primaryAlgo = comparedAlgorithms[0];
    const primaryScores = episodes.map((ep) => {
      const found = (historyByAlgo[primaryAlgo] || []).find(
        (p) => p.episode === ep,
      );
      return found ? found.averageScore : NaN;
    });
    const validPrimaryScores = primaryScores.map((s) =>
      Number.isNaN(s) ? 0 : s,
    );
    const ma5Values = calcMovingAverage(validPrimaryScores, 5);

    return episodes.map((ep, idx) => {
      const row: Record<string, number | string | null> = {
        episode: ep,
        label: `${ep}회`,
      };
      comparedAlgorithms.forEach((algo) => {
        const found = (historyByAlgo[algo] || []).find((p) => p.episode === ep);
        row[algo] = found ? found.averageScore : null;
      });
      if (primaryAlgo && !Number.isNaN(primaryScores[idx])) {
        row.__ma5 = ma5Values[idx];
      } else {
        row.__ma5 = null;
      }
      return row;
    });
  }, [comparedAlgorithms, historyByAlgo]);

  const handleExportCsv = () => {
    if (sortedOverview.length === 0) return;
    exportAlgorithmOverviewCsv(sortedOverview, getDisplayName);
    showAlert('success', '알고리즘 성과표 CSV 파일을 다운로드했습니다.');
  };

  const renderSortIndicator = (key: SortKey) => {
    if (sortKey !== key) {
      return <span className="ml-1 text-[0.65rem] opacity-35">↕</span>;
    }
    return (
      <span className="ml-1 text-[0.65rem] text-primary-cyan">
        {sortDir === 'desc' ? '↓' : '↑'}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex min-h-[380px] flex-col items-center justify-center gap-3">
        <div className="h-11 w-11 animate-spin rounded-full border-[3px] border-primary-cyan/15 border-t-primary-cyan" />
        <p className="text-sm font-medium text-muted">
          알고리즘 퀀트 통계를 집계하고 있습니다...
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-8 text-main">
      <SEO
        title="알고리즘 통계"
        description="Hactto AI 로또 알고리즘별 평균 신뢰도, 최근 10회 모멘텀, 안정성(표준편차), 시계열 비교 차트 및 주간 생성 분포를 한눈에 확인하세요."
      />

      {/* 1. Header Bar */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full border border-primary-cyan/25 bg-primary-cyan/10 px-2.5 py-0.5 text-[0.7rem] font-bold text-primary-cyan">
              QUANT ANALYTICS
            </span>
            <span className="inline-flex items-center rounded-full border border-glass-border bg-surface px-2.5 py-0.5 text-[0.7rem] font-medium text-muted">
              과거 회차 기반 통계 · 매 추첨은 독립시행
            </span>
          </div>
          <h1 className="m-0 font-display text-2xl font-extrabold tracking-tight text-main sm:text-3xl">
            알고리즘 통계 대시보드
          </h1>
          <p className="mt-1 text-xs text-muted sm:text-sm">
            알고리즘별 누적 평균, 최근 10회 모멘텀, 안정성(표준편차)과 회차별
            추이를 단일 화면에서 비교 분석합니다.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          disabled={sortedOverview.length === 0}
          className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-glass-border bg-card px-3.5 py-2 text-xs font-bold text-main shadow-xs transition-colors hover:border-primary-cyan/40 hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-45"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-primary-cyan"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          <span>CSV 다운로드</span>
        </button>
      </div>

      {/* 2. Executive 4-KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="bento-card p-4">
          <div className="text-[0.72rem] font-semibold text-muted">
            평균 신뢰도 1위
          </div>
          <div className="mt-1.5 font-mono text-xl font-extrabold text-primary-cyan sm:text-2xl tabular-nums">
            {kpis.topAvg ? `${kpis.topAvg.average.toFixed(2)}%` : '-'}
          </div>
          <div className="mt-1 truncate text-xs font-semibold text-main">
            {kpis.topAvg
              ? getDisplayName(kpis.topAvg.algorithm)
              : '데이터 없음'}
          </div>
        </div>

        <div className="bento-card p-4">
          <div className="text-[0.72rem] font-semibold text-muted">
            최근 10회 모멘텀 1위
          </div>
          <div
            className={`mt-1.5 font-mono text-xl font-extrabold sm:text-2xl tabular-nums ${
              kpis.topMomentum && kpis.topMomentum.momentum >= 0
                ? 'text-emerald-500'
                : 'text-rose-500'
            }`}
          >
            {kpis.topMomentum
              ? `${kpis.topMomentum.momentum >= 0 ? '+' : ''}${kpis.topMomentum.momentum.toFixed(2)}%p`
              : '-'}
          </div>
          <div className="mt-1 truncate text-xs font-semibold text-main">
            {kpis.topMomentum
              ? getDisplayName(kpis.topMomentum.algorithm)
              : '데이터 없음'}
          </div>
        </div>

        <div className="bento-card p-4">
          <div className="text-[0.72rem] font-semibold text-muted">
            최고 안정성 (최저 σ)
          </div>
          <div className="mt-1.5 font-mono text-xl font-extrabold text-primary-purple sm:text-2xl tabular-nums">
            {kpis.mostStable ? `±${kpis.mostStable.stdDev.toFixed(2)}` : '-'}
          </div>
          <div className="mt-1 truncate text-xs font-semibold text-main">
            {kpis.mostStable
              ? getDisplayName(kpis.mostStable.algorithm)
              : '데이터 없음'}
          </div>
        </div>

        <div className="bento-card p-4">
          <div className="text-[0.72rem] font-semibold text-muted">
            총 누적 분석 샘플
          </div>
          <div className="mt-1.5 font-mono text-xl font-extrabold text-main sm:text-2xl tabular-nums">
            {kpis.totalSamples.toLocaleString()}건
          </div>
          <div className="mt-1 truncate text-xs font-semibold text-muted">
            활성 알고리즘 {overview.length}종 집계
          </div>
        </div>
      </div>

      {/* 3. Sortable Algorithm Quant Comparison Table */}
      <div className="bento-card overflow-hidden p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-main sm:text-lg">
              알고리즘 성과 비교표
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              행을 클릭하면 아래 시계열 비교 차트에 최대 3개 알고리즘을 동시에
              오버레이합니다.
            </p>
          </div>
          <span className="rounded-lg border border-glass-border bg-surface px-2.5 py-1 text-[0.72rem] font-semibold text-muted">
            비교 선택: {comparedAlgorithms.length} / 3
          </span>
        </div>

        {sortedOverview.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">
            분석 가능한 알고리즘 통계가 아직 없습니다.
          </p>
        ) : (
          <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <table className="w-full min-w-[780px] border-collapse text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-glass-border text-[0.72rem] font-bold text-muted">
                  <th className="py-2.5 pr-3">순위</th>
                  <th className="py-2.5 pr-3">알고리즘</th>
                  <th className="py-2.5 px-2 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('average')}
                      className="cursor-pointer border-none bg-transparent p-0 font-bold text-inherit hover:text-main"
                    >
                      전체 평균{renderSortIndicator('average')}
                    </button>
                  </th>
                  <th className="py-2.5 px-2 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('recentAverage')}
                      className="cursor-pointer border-none bg-transparent p-0 font-bold text-inherit hover:text-main"
                    >
                      최근 10회{renderSortIndicator('recentAverage')}
                    </button>
                  </th>
                  <th className="py-2.5 px-2 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('momentum')}
                      className="cursor-pointer border-none bg-transparent p-0 font-bold text-inherit hover:text-main"
                    >
                      모멘텀(Δ){renderSortIndicator('momentum')}
                    </button>
                  </th>
                  <th className="py-2.5 px-2 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('stdDev')}
                      className="cursor-pointer border-none bg-transparent p-0 font-bold text-inherit hover:text-main"
                    >
                      안정성(σ){renderSortIndicator('stdDev')}
                    </button>
                  </th>
                  <th className="py-2.5 px-2 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('bestScore')}
                      className="cursor-pointer border-none bg-transparent p-0 font-bold text-inherit hover:text-main"
                    >
                      최고점{renderSortIndicator('bestScore')}
                    </button>
                  </th>
                  <th className="py-2.5 px-2 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('highScoreRate')}
                      className="cursor-pointer border-none bg-transparent p-0 font-bold text-inherit hover:text-main"
                    >
                      50점+ 비율{renderSortIndicator('highScoreRate')}
                    </button>
                  </th>
                  <th className="py-2.5 px-2 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort('sampleCount')}
                      className="cursor-pointer border-none bg-transparent p-0 font-bold text-inherit hover:text-main"
                    >
                      샘플{renderSortIndicator('sampleCount')}
                    </button>
                  </th>
                  <th className="py-2.5 pl-3 text-right">최근 12회 추이</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-glass-border/60">
                {sortedOverview.map((row, idx) => {
                  const selectedIdx = comparedAlgorithms.indexOf(row.algorithm);
                  const isSelected = selectedIdx !== -1;
                  const seriesColor = isSelected
                    ? CHART_SERIES_COLORS[
                        selectedIdx % CHART_SERIES_COLORS.length
                      ]
                    : '#06b6d4';

                  return (
                    <tr
                      key={row.algorithm}
                      onClick={() => toggleComparedAlgorithm(row.algorithm)}
                      className={`cursor-pointer transition-colors hover:bg-surface-hover/70 ${
                        isSelected ? 'bg-primary-cyan/[0.04]' : ''
                      }`}
                    >
                      <td className="py-3 pr-3 font-mono text-xs font-extrabold">
                        <span
                          className={`inline-flex w-9 justify-center rounded px-1.5 py-0.5 ${
                            idx === 0
                              ? 'border border-amber-500/30 bg-amber-500/15 text-amber-600 dark:text-amber-400'
                              : idx === 1
                                ? 'border border-slate-400/30 bg-slate-400/15 text-slate-600 dark:text-slate-300'
                                : idx === 2
                                  ? 'border border-orange-500/30 bg-orange-500/15 text-orange-600 dark:text-orange-400'
                                  : 'bg-surface text-muted'
                          }`}
                        >
                          {idx + 1}
                        </span>
                      </td>
                      <td className="py-3 pr-3">
                        <div className="flex items-center gap-2">
                          <span
                            className="inline-block h-2.5 w-2.5 shrink-0 rounded-full border border-glass-border"
                            style={{
                              backgroundColor: isSelected
                                ? seriesColor
                                : 'transparent',
                            }}
                          />
                          <span className="font-bold text-main">
                            {getDisplayName(row.algorithm)}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-2 text-right font-mono font-bold text-main tabular-nums">
                        {row.average.toFixed(2)}%
                      </td>
                      <td className="py-3 px-2 text-right font-mono font-semibold text-main tabular-nums">
                        {row.recentAverage.toFixed(2)}%
                      </td>
                      <td className="py-3 px-2 text-right font-mono font-bold tabular-nums">
                        <span
                          className={`inline-flex rounded px-1.5 py-0.5 text-[0.72rem] ${
                            row.momentum > 0
                              ? 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400'
                              : row.momentum < 0
                                ? 'bg-rose-500/12 text-rose-600 dark:text-rose-400'
                                : 'bg-surface text-muted'
                          }`}
                        >
                          {row.momentum >= 0 ? '+' : ''}
                          {row.momentum.toFixed(2)}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-right font-mono text-muted tabular-nums">
                        ±{row.stdDev.toFixed(2)}
                      </td>
                      <td className="py-3 px-2 text-right font-mono font-semibold text-primary-cyan tabular-nums">
                        {row.bestScore.toFixed(1)}%
                      </td>
                      <td className="py-3 px-2 text-right font-mono text-muted tabular-nums">
                        {row.highScoreRate.toFixed(1)}%
                      </td>
                      <td className="py-3 px-2 text-right font-mono text-muted tabular-nums">
                        {row.sampleCount.toLocaleString()}
                      </td>
                      <td className="py-2 pl-3">
                        <div className="ml-auto h-7 w-24">
                          {row.sparkline.length > 1 ? (
                            <ResponsiveContainer width="100%" height="100%">
                              <LineChart data={row.sparkline}>
                                <Line
                                  type="monotone"
                                  dataKey="score"
                                  stroke={seriesColor}
                                  strokeWidth={2}
                                  dot={false}
                                  isAnimationActive={false}
                                />
                              </LineChart>
                            </ResponsiveContainer>
                          ) : (
                            <div className="flex h-full items-center justify-end text-[0.7rem] text-dim">
                              -
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* 4. Multi-Algorithm Recharts Trend Comparison */}
      <div className="bento-card p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-main sm:text-lg">
              회차별 신뢰도 시계열 비교
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              차트 포인트를 클릭하면 첫 번째 선택 알고리즘의 해당 회차 최고 분석
              조합을 확인할 수 있습니다.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* MA5 Toggle with Hover Tooltip */}
            <div className="group relative inline-flex">
              <button
                type="button"
                onClick={() => setShowMA5((prev) => !prev)}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-bold transition-colors ${
                  showMA5
                    ? 'border-primary-cyan/40 bg-primary-cyan/12 text-primary-cyan'
                    : 'border-glass-border bg-surface text-muted hover:text-main'
                }`}
              >
                <span>MA5 추세선</span>
                <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border border-current text-[0.6rem] leading-none opacity-75">
                  ?
                </span>
              </button>
              <div className="pointer-events-none absolute right-0 bottom-full z-30 mb-2 w-64 rounded-xl border border-glass-border bg-card/95 p-3 text-left text-[0.72rem] leading-relaxed text-muted opacity-0 shadow-xl backdrop-blur-md transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 sm:left-1/2 sm:right-auto sm:-translate-x-1/2">
                <div className="mb-1 font-bold text-main">
                  MA5 (5회 이동평균선)
                </div>
                최근 5개 회차 점수의 평균을 이어 그린 추세선입니다. 단기 회차별
                변동(노이즈)을 완화해 알고리즘 성과가 상승·하락 중인지 쉽게
                파악할 수 있습니다.
              </div>
            </div>

            {/* Period Selector */}
            <div className="inline-flex rounded-xl border border-glass-border bg-surface p-0.5">
              {([10, 20, 50] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setHistoryPeriod(p)}
                  className={`cursor-pointer rounded-lg border-none px-2.5 py-1 text-xs font-bold transition-all ${
                    historyPeriod === p
                      ? 'bg-card text-primary-cyan shadow-xs'
                      : 'bg-transparent text-muted hover:text-main'
                  }`}
                >
                  최근 {p}회
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Active Compared Algorithm Chips */}
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {comparedAlgorithms.map((algo, idx) => (
            <button
              key={algo}
              type="button"
              onClick={() => toggleComparedAlgorithm(algo)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-glass-border bg-surface px-3 py-1 text-xs font-bold text-main transition-colors hover:bg-surface-hover"
            >
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{
                  backgroundColor:
                    CHART_SERIES_COLORS[idx % CHART_SERIES_COLORS.length],
                }}
              />
              <span>{getDisplayName(algo)}</span>
              {comparedAlgorithms.length > 1 && (
                <span className="ml-0.5 text-muted">×</span>
              )}
            </button>
          ))}
        </div>

        {/* Chart Area */}
        <div className="h-[290px] w-full sm:h-[340px]">
          {historyLoading ? (
            <div className="flex h-full items-center justify-center text-sm text-muted">
              시계열 데이터를 불러오는 중...
            </div>
          ) : mergedChartData.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-muted">
              표시할 회차 히스토리 데이터가 없습니다.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={mergedChartData}
                margin={{ top: 10, right: 16, left: -12, bottom: 5 }}
                onClick={(state) => {
                  const idx =
                    typeof state?.activeTooltipIndex === 'number'
                      ? state.activeTooltipIndex
                      : -1;
                  const row = idx >= 0 ? mergedChartData[idx] : undefined;
                  if (
                    row &&
                    typeof row.episode === 'number' &&
                    comparedAlgorithms[0]
                  ) {
                    handlePointClick(row.episode, comparedAlgorithms[0]);
                  }
                }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border-subtle, rgba(148,163,184,0.18))"
                  vertical={false}
                />
                <XAxis
                  dataKey="label"
                  tick={{ fontSize: 11, fill: 'var(--text-muted, #94a3b8)' }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={18}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: 'var(--text-muted, #94a3b8)' }}
                  tickLine={false}
                  axisLine={false}
                  domain={['auto', 'auto']}
                  tickFormatter={(v) => `${v}%`}
                />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (!active || !payload || payload.length === 0)
                      return null;
                    return (
                      <div className="rounded-xl border border-glass-border bg-card/95 p-3 text-xs shadow-lg backdrop-blur-md">
                        <div className="mb-1.5 font-mono font-bold text-main">
                          {label}
                        </div>
                        <div className="flex flex-col gap-1">
                          {payload.map((entry) => (
                            <div
                              key={String(entry.dataKey)}
                              className="flex items-center justify-between gap-4"
                            >
                              <span className="flex items-center gap-1.5 text-muted">
                                <span
                                  className="h-2 w-2 rounded-full"
                                  style={{ backgroundColor: entry.color }}
                                />
                                {entry.dataKey === '__ma5'
                                  ? `${getDisplayName(comparedAlgorithms[0])} (MA5)`
                                  : getDisplayName(String(entry.dataKey))}
                              </span>
                              <span className="font-mono font-bold text-main">
                                {typeof entry.value === 'number'
                                  ? `${entry.value.toFixed(2)}%`
                                  : '-'}
                              </span>
                            </div>
                          ))}
                        </div>
                        <div className="mt-2 border-t border-glass-border pt-1.5 text-[0.68rem] text-primary-cyan">
                          클릭하여 {getDisplayName(comparedAlgorithms[0])} 최고
                          조합 보기
                        </div>
                      </div>
                    );
                  }}
                />

                {comparedAlgorithms.map((algo, idx) => (
                  <Line
                    key={algo}
                    type="monotone"
                    dataKey={algo}
                    stroke={
                      CHART_SERIES_COLORS[idx % CHART_SERIES_COLORS.length]
                    }
                    strokeWidth={idx === 0 ? 2.6 : 2}
                    dot={{ r: idx === 0 ? 3.5 : 2.5, strokeWidth: 0 }}
                    activeDot={{ r: 6, cursor: 'pointer' }}
                    connectNulls
                  />
                ))}

                {showMA5 && comparedAlgorithms.length > 0 && (
                  <Line
                    type="monotone"
                    dataKey="__ma5"
                    stroke="#94a3b8"
                    strokeWidth={1.6}
                    strokeDasharray="5 4"
                    dot={false}
                    connectNulls
                  />
                )}
              </ComposedChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Clicked Episode Detail Modal */}
      {(clickedPointLoading || clickedPointData) &&
        createPortal(
          <div
            className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
            onClick={() => {
              if (!clickedPointLoading) setClickedPointData(null);
            }}
          >
            <div
              className="relative max-h-[88dvh] w-full max-w-[540px] overflow-y-auto rounded-2xl border border-glass-border bg-card p-5 shadow-2xl sm:p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                aria-label="닫기"
                onClick={() => setClickedPointData(null)}
                className="absolute top-4 right-4 flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-glass-border bg-surface text-muted transition-colors hover:bg-surface-hover hover:text-main"
              >
                ✕
              </button>

              {clickedPointLoading && (
                <div className="flex flex-col items-center justify-center py-12">
                  <div className="mb-3 h-9 w-9 animate-spin rounded-full border-[3px] border-primary-purple/20 border-t-primary-purple" />
                  <p className="text-sm text-muted">
                    최고 분석 점수 데이터를 불러오는 중...
                  </p>
                </div>
              )}

              {!clickedPointLoading &&
                clickedPointData &&
                (() => {
                  const prediction = clickedPointData.prediction;
                  const winningNumber = clickedPointData.winningNumber;
                  if (!prediction) {
                    return (
                      <div className="py-6 text-center text-sm text-muted">
                        상세 데이터가 존재하지 않습니다.
                      </div>
                    );
                  }

                  const algoType =
                    typeof prediction.algorithm === 'object' &&
                    prediction.algorithm !== null
                      ? prediction.algorithm.type
                      : prediction.algorithm || '';
                  const predictionNumbers: number[] = Array.isArray(
                    prediction.numbers,
                  )
                    ? prediction.numbers
                    : [];
                  const winningNumbers: number[] = Array.isArray(
                    winningNumber?.numbers,
                  )
                    ? winningNumber.numbers
                    : [];
                  const mainNumbers = winningNumbers.slice(0, 6);
                  const bonusNumber = winningNumbers[6];
                  const isMatched = (num: number) => mainNumbers.includes(num);
                  const isBonusMatched = (num: number) =>
                    bonusNumber !== undefined && bonusNumber === num;

                  return (
                    <div className="text-main">
                      <div className="mb-5 flex items-start justify-between gap-2 border-b border-glass-border pb-4 pr-9">
                        <div className="min-w-0">
                          <span className="inline-block rounded border border-primary-purple/25 bg-primary-purple/15 px-2 py-0.5 text-xs font-bold text-primary-purple">
                            EPISODE DETAIL
                          </span>
                          <h3 className="mt-2 text-base font-bold text-main sm:text-lg">
                            {prediction.episode}회차 최고 분석 점수 예측
                          </h3>
                          <div className="mt-0.5 text-xs text-muted">
                            {getDisplayName(algoType)}
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <div className="font-mono text-xl font-extrabold text-primary-purple sm:text-2xl">
                            {typeof prediction.reliabilityScore === 'number'
                              ? prediction.reliabilityScore.toFixed(2)
                              : '0.00'}
                            %
                          </div>
                          <span className="text-[0.7rem] text-muted">
                            분석 스코어
                          </span>
                        </div>
                      </div>

                      <div className="mb-5">
                        <div className="mb-2 text-xs font-semibold text-muted">
                          생성된 예측번호
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                          {predictionNumbers.slice(0, 6).map((num, i) => {
                            const matched = isMatched(num);
                            const bonusMatched = isBonusMatched(num);
                            return (
                              <BallHoverTooltip key={i} ball={num}>
                                <div
                                  className={`lotto-ball relative h-8! w-8! text-xs! sm:h-9! sm:w-9! sm:text-sm! ${
                                    matched
                                      ? 'border-2! border-emerald-500! shadow-[0_0_15px_rgba(16,185,129,0.6)]!'
                                      : bonusMatched
                                        ? 'border-2! border-purple-400! shadow-[0_0_15px_rgba(192,132,252,0.6)]!'
                                        : 'border border-white/15'
                                  }`}
                                  style={getBallStyle(num)}
                                >
                                  {num}
                                  {(matched || bonusMatched) && (
                                    <div
                                      className={`absolute -top-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full text-[8px] font-bold text-white ${
                                        matched
                                          ? 'bg-emerald-500'
                                          : 'bg-purple-400'
                                      }`}
                                    >
                                      ✓
                                    </div>
                                  )}
                                </div>
                              </BallHoverTooltip>
                            );
                          })}
                        </div>
                      </div>

                      {winningNumbers.length > 0 && (
                        <div className="mb-5 rounded-xl border border-dashed border-glass-border bg-surface p-3.5">
                          <div className="mb-2 text-xs font-semibold text-muted">
                            실제 발표 당첨번호
                          </div>
                          <div className="flex flex-nowrap items-center gap-1.5 sm:gap-2">
                            {winningNumbers.slice(0, 6).map((num, i) => (
                              <BallHoverTooltip key={i} ball={num}>
                                <div
                                  className="lotto-ball h-7! w-7! shrink-0 text-xs! opacity-85 sm:h-9! sm:w-9! sm:text-sm!"
                                  style={getBallStyle(num)}
                                >
                                  {num}
                                </div>
                              </BallHoverTooltip>
                            ))}
                            <span className="px-0.5 text-sm font-bold text-dim">
                              +
                            </span>
                            <BallHoverTooltip ball={winningNumbers[6] ?? 0}>
                              <div
                                className="lotto-ball h-7! w-7! shrink-0 text-xs! opacity-85 sm:h-9! sm:w-9! sm:text-sm!"
                                style={getBallStyle(winningNumbers[6] ?? 0)}
                              >
                                {winningNumbers[6] ?? 0}
                              </div>
                            </BallHoverTooltip>
                          </div>
                        </div>
                      )}

                      {prediction.analysis && (
                        <div className="mb-5">
                          <LottoAnalysisCard
                            numbers={predictionNumbers}
                            analysis={prediction.analysis}
                            title="예측 번호 심층 분석"
                          />
                        </div>
                      )}
                    </div>
                  );
                })()}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

export default Stats;
