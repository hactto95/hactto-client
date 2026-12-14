import { useState, useEffect, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../../context/AppContext';
import {
  API_BASE_URL,
  parseAlgorithmName,
  getBallStyle,
  getAlgorithmTier,
  type AlgorithmTier,
} from '../../utils';
import {
  type AlgorithmOverviewItem,
  calcMovingAverage,
  exportAlgorithmOverviewCsv,
} from '../../utils/statsUtils';
import { ToolSeoGuide } from '../../components/ToolSeoGuide';
import { TOOL_SEO_BY_PATH } from '../../data/toolSeoMeta';
import { LottoAnalysisCard } from '../../components/LottoAnalysisCard';
import { BallHoverTooltip } from '../../components/BallHoverTooltip';
import { SEO } from '../../components/SEO';
import { StatsKpiStrip } from '../../components/stats/StatsKpiStrip';
import {
  StatsTrendChart,
  type HistoryPeriod,
} from '../../components/stats/StatsTrendChart';
import {
  AlgorithmSelectorPanel,
  type QuickPresetType,
} from '../../components/stats/AlgorithmSelectorPanel';
import {
  AlgorithmComparisonTable,
  type StatsSortKey,
} from '../../components/stats/AlgorithmComparisonTable';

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

  // Table sort & tier filter state
  const [tierFilter, setTierFilter] = useState<'ALL' | AlgorithmTier>('ALL');
  const [sortKey, setSortKey] = useState<StatsSortKey>('average');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // Multi-algorithm comparison chart state
  const [comparedAlgorithms, setComparedAlgorithms] = useState<string[]>([]);
  const [historyPeriod, setHistoryPeriod] = useState<HistoryPeriod>(20);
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

  const getAlgoTier = useCallback(
    (algoCode: string): AlgorithmTier => {
      const overviewItem = overview.find((o) => o.algorithm === algoCode);
      if (
        overviewItem?.tier === 'ULTRA_PREMIUM' ||
        overviewItem?.tier === 'PREMIUM' ||
        overviewItem?.tier === 'STANDARD'
      ) {
        return overviewItem.tier;
      }
      return getAlgorithmTier(
        algorithmTypes.find((a) => a.type === algoCode) || algoCode,
      );
    },
    [algorithmTypes, overview],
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

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let loadedAlgos: any[] = [];
        if (algoRes.ok) {
          const d = await algoRes.json();
          loadedAlgos = d.data || d || [];
          setAlgorithmTypes(loadedAlgos);
        }

        let overviewList: AlgorithmOverviewItem[] = [];
        if (overviewRes.ok) {
          const d = await overviewRes.json();
          const rawList: AlgorithmOverviewItem[] = d.data || d || [];
          overviewList = rawList.filter((item) => {
            const tier =
              item.tier ||
              getAlgorithmTier(
                loadedAlgos.find((a) => a.type === item.algorithm) ||
                  item.algorithm,
              );
            // Always show ULTRA_PREMIUM algorithms even before first draw evaluation (pending state)
            if (tier === 'ULTRA_PREMIUM') return true;
            return item.sampleCount > 0 && item.episodeCount > 0;
          });
        } else {
          // Graceful fallback to legacy /Analysis/averages if overview is not yet deployed
          const avgRes = await fetch(
            appendAuth(`${API_BASE_URL}/Analysis/averages`),
          );
          if (avgRes.ok) {
            const d = await avgRes.json();
            const legacy: { algorithm: string; average: number }[] =
              d.data || d || [];
            overviewList = legacy
              .filter((item) => item.average > 0)
              .map((item) => ({
                algorithm: item.algorithm,
                tier: getAlgorithmTier(
                  loadedAlgos.find((a) => a.type === item.algorithm) ||
                    item.algorithm,
                ),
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

        // Ensure registered ULTRA_PREMIUM algorithms appear even if absent from overview payload
        const existingCodes = new Set(overviewList.map((o) => o.algorithm));
        for (const algo of loadedAlgos) {
          const code = typeof algo === 'object' ? algo.type : algo;
          if (
            code &&
            !existingCodes.has(code) &&
            getAlgorithmTier(algo) === 'ULTRA_PREMIUM'
          ) {
            overviewList.push({
              algorithm: code,
              tier: 'ULTRA_PREMIUM',
              average: 0,
              recentAverage: 0,
              momentum: 0,
              stdDev: 0,
              bestScore: 0,
              worstScore: 0,
              sampleCount: 0,
              episodeCount: 0,
              highScoreRate: 0,
              sparkline: [],
            });
          }
        }

        setOverview(overviewList);
        const evaluatedList = overviewList.filter(
          (item) => item.sampleCount > 0 && item.episodeCount > 0,
        );
        if (evaluatedList.length > 0) {
          setComparedAlgorithms(
            evaluatedList.slice(0, 2).map((item) => item.algorithm),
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

  const handleSort = (key: StatsSortKey) => {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortKey(key);
      // Lower stdDev is better (more stable), default ascending for stdDev
      setSortDir(key === 'stdDev' ? 'asc' : 'desc');
    }
  };

  const toggleComparedAlgorithm = (algo: string) => {
    const target = overview.find((item) => item.algorithm === algo);
    if (target && (target.sampleCount === 0 || target.episodeCount === 0)) {
      showAlert(
        'error',
        '해당 알고리즘은 다음 회차 추첨 평가 후 그래프 비교가 가능합니다.',
      );
      return;
    }
    setComparedAlgorithms((prev) => {
      if (prev.includes(algo)) {
        if (prev.length === 1) return prev; // Keep at least 1 selected
        return prev.filter((a) => a !== algo);
      }
      if (prev.length >= 3) {
        return [prev[0], prev[1], algo];
      }
      return [...prev, algo];
    });
  };

  const applyQuickPreset = (preset: QuickPresetType) => {
    const valid = overview.filter((item) => item.episodeCount > 0);
    const pool = valid.length > 0 ? valid : overview;
    if (pool.length === 0) return;

    const sorted = [...pool].sort((a, b) => {
      if (preset === 'topMomentum') return b.momentum - a.momentum;
      if (preset === 'mostStable') return a.stdDev - b.stdDev;
      return b.average - a.average;
    });

    setComparedAlgorithms(sorted.slice(0, 3).map((item) => item.algorithm));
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

  // Overview lookup map for chart summary bar
  const overviewMap = useMemo(() => {
    const map: Record<string, AlgorithmOverviewItem> = {};
    for (const item of overview) {
      map[item.algorithm] = item;
    }
    return map;
  }, [overview]);

  const tierCounts = useMemo(() => {
    const counts = {
      ALL: overview.length,
      STANDARD: 0,
      PREMIUM: 0,
      ULTRA_PREMIUM: 0,
    };
    for (const item of overview) {
      const t = getAlgoTier(item.algorithm);
      counts[t] += 1;
    }
    return counts;
  }, [overview, getAlgoTier]);

  const filteredOverview = useMemo(() => {
    if (tierFilter === 'ALL') return overview;
    return overview.filter(
      (item) => getAlgoTier(item.algorithm) === tierFilter,
    );
  }, [overview, tierFilter, getAlgoTier]);

  // Default average-sorted list for quick selector panel (pending items at bottom)
  const selectorItems = useMemo(() => {
    return [...filteredOverview].sort((a, b) => {
      const aPending = a.sampleCount === 0 || a.episodeCount === 0 ? 1 : 0;
      const bPending = b.sampleCount === 0 || b.episodeCount === 0 ? 1 : 0;
      if (aPending !== bPending) return aPending - bPending;
      return b.average - a.average;
    });
  }, [filteredOverview]);

  // Sorted table rows (keep pending items at bottom)
  const sortedOverview = useMemo(() => {
    return [...filteredOverview].sort((a, b) => {
      const aPending = a.sampleCount === 0 || a.episodeCount === 0 ? 1 : 0;
      const bPending = b.sampleCount === 0 || b.episodeCount === 0 ? 1 : 0;
      if (aPending !== bPending) return aPending - bPending;
      const diff = a[sortKey] - b[sortKey];
      return sortDir === 'desc' ? -diff : diff;
    });
  }, [filteredOverview, sortKey, sortDir]);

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
    <div className="flex flex-col gap-5 pb-8 text-main">
      <SEO
        title={TOOL_SEO_BY_PATH['/stats'].title}
        description={TOOL_SEO_BY_PATH['/stats'].description}
        canonical={TOOL_SEO_BY_PATH['/stats'].canonical}
      />

      {/* 1. Compact Header Bar */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="mb-1 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full border border-primary-cyan/25 bg-primary-cyan/10 px-2.5 py-0.5 text-[0.68rem] font-bold text-primary-cyan">
              QUANT ANALYTICS
            </span>
            <span className="inline-flex items-center rounded-full border border-glass-border bg-surface px-2.5 py-0.5 text-[0.68rem] font-medium text-muted">
              과거 회차 기반 통계 · 매 추첨은 독립시행
            </span>
          </div>
          <h1 className="m-0 font-display text-2xl font-extrabold tracking-tight text-main sm:text-3xl">
            알고리즘 통계 대시보드
          </h1>
          <p className="mt-1 text-xs text-muted sm:text-sm">
            핵심 요약 지표와 시계열 그래프를 중심으로 알고리즘별
            신뢰도·모멘텀·안정성을 한눈에 비교합니다.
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

      {/* 2. Compact 4-KPI Strip with plain-Korean subtitles & '?' tooltips */}
      <StatsKpiStrip
        kpis={kpis}
        algorithmCount={overview.length}
        getDisplayName={getDisplayName}
        getAlgoTier={getAlgoTier}
      />

      {/* 2.5 Tier Filter Bar */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'ALL', label: '전체' },
            { id: 'ULTRA_PREMIUM', label: 'U · PREMIUM' },
            { id: 'PREMIUM', label: 'PREMIUM' },
            { id: 'STANDARD', label: '일반' },
          ] as const
        ).map((tab) => {
          const active = tierFilter === tab.id;
          const isUltra = tab.id === 'ULTRA_PREMIUM';
          const isPrem = tab.id === 'PREMIUM';
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTierFilter(tab.id)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-extrabold transition-all ${
                active
                  ? isUltra
                    ? 'ultra-premium-badge border-slate-300/70 shadow-sm'
                    : isPrem
                      ? 'border-amber-400/60 bg-amber-500/18 text-amber-500 shadow-xs'
                      : 'border-primary-cyan/50 bg-primary-cyan/15 text-primary-cyan shadow-xs'
                  : 'border-glass-border bg-surface text-muted hover:bg-surface-hover hover:text-main'
              }`}
            >
              <span>{tab.label}</span>
              <span className="font-mono text-[0.68rem] opacity-80 tabular-nums">
                {tierCounts[tab.id]}
              </span>
            </button>
          );
        })}
      </div>

      {/* 3. Graph-First 2-Column Split Workspace (xl+: Left Chart / Right Selector; <xl: Slim Chip Bar above Chart) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_320px] xl:items-stretch 2xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="order-2 min-w-0 xl:order-1">
          <StatsTrendChart
            mergedChartData={mergedChartData}
            comparedAlgorithms={comparedAlgorithms}
            overviewMap={overviewMap}
            historyPeriod={historyPeriod}
            showMA5={showMA5}
            historyLoading={historyLoading}
            getDisplayName={getDisplayName}
            getAlgoTier={getAlgoTier}
            onChangePeriod={setHistoryPeriod}
            onToggleMA5={() => setShowMA5((prev) => !prev)}
            onToggleAlgorithm={toggleComparedAlgorithm}
            onPointClick={handlePointClick}
          />
        </div>

        <div className="order-1 min-w-0 xl:order-2">
          <AlgorithmSelectorPanel
            items={selectorItems}
            comparedAlgorithms={comparedAlgorithms}
            getDisplayName={getDisplayName}
            getAlgoTier={getAlgoTier}
            onToggleAlgorithm={toggleComparedAlgorithm}
            onApplyPreset={applyQuickPreset}
          />
        </div>
      </div>

      {/* 4. Detailed Sortable Comparison Table */}
      <AlgorithmComparisonTable
        rows={sortedOverview}
        comparedAlgorithms={comparedAlgorithms}
        sortKey={sortKey}
        sortDir={sortDir}
        getDisplayName={getDisplayName}
        getAlgoTier={getAlgoTier}
        onSort={handleSort}
        onToggleAlgorithm={toggleComparedAlgorithm}
      />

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
                      <div className="mb-5 flex items-start justify-between gap-2 border-b border-glass-border pr-9 pb-4">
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
      <ToolSeoGuide routePath="/stats" />
    </div>
  );
}

export default Stats;
