import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { API_BASE_URL, getBallStyle } from '../../utils';
import { formatKrwCompact } from '../../utils/lottoRoiCalculator';
import type { WinningNumber } from '../../types';

interface BallStatusItem {
  ball: number;
  recentTen: number;
  recentThirty: number;
  skip: number;
  status: string;
}

interface WinningShopItem {
  id: number;
  rank: number;
  region: string;
  shopName: string;
  purchaseType: string;
}

export interface HomeDataInsightsSectionProps {
  latestEpisode: number;
}

export const HomeDataInsightsSection: React.FC<
  HomeDataInsightsSectionProps
> = ({ latestEpisode }) => {
  const navigate = useNavigate();
  const [recentDraws, setRecentDraws] = useState<WinningNumber[]>([]);
  const [ballStatuses, setBallStatuses] = useState<BallStatusItem[]>([]);
  const [shops, setShops] = useState<WinningShopItem[]>([]);
  const [chartMetric, setChartMetric] = useState<'prize1' | 'sales'>('prize1');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const loadAll = async () => {
      setLoading(true);
      const [drawsRes, ballsRes, shopsRes] = await Promise.allSettled([
        fetch(`${API_BASE_URL}/winning-numbers`).then((r) =>
          r.ok ? r.json() : null,
        ),
        fetch(`${API_BASE_URL}/winning-numbers/lottery-balls`).then((r) =>
          r.ok ? r.json() : null,
        ),
        fetch(`${API_BASE_URL}/winning-numbers/${latestEpisode}/shops`).then(
          (r) => (r.ok ? r.json() : null),
        ),
      ]);

      if (cancelled) return;

      if (drawsRes.status === 'fulfilled' && drawsRes.value) {
        const list = (drawsRes.value.data || drawsRes.value) as WinningNumber[];
        if (Array.isArray(list)) {
          const drawn = list
            .filter((d) => d.isDrawn !== false && d.episode <= latestEpisode)
            .sort((a, b) => a.episode - b.episode)
            .slice(-10);
          setRecentDraws(drawn);
        }
      }

      if (ballsRes.status === 'fulfilled' && ballsRes.value) {
        const list = (ballsRes.value.data ||
          ballsRes.value) as BallStatusItem[];
        if (Array.isArray(list)) {
          setBallStatuses(list);
        }
      }

      if (shopsRes.status === 'fulfilled' && shopsRes.value) {
        const list = (shopsRes.value.data ||
          shopsRes.value) as WinningShopItem[];
        if (Array.isArray(list)) {
          setShops(list);
        }
      }

      setLoading(false);
    };

    void loadAll();
    return () => {
      cancelled = true;
    };
  }, [latestEpisode]);

  // 1. Recent 10 draws prize & sales trend
  const trendPoints = useMemo(() => {
    return recentDraws
      .map((d) => ({
        episode: d.episode,
        prize1: d.prizeInfo?.ranks[1].winAmount ?? null,
        sales: d.prizeInfo?.totalSalesAmount ?? null,
      }))
      .filter((p) =>
        chartMetric === 'prize1' ? p.prize1 !== null : p.sales !== null,
      );
  }, [recentDraws, chartMetric]);

  const maxTrendVal = useMemo(() => {
    if (trendPoints.length === 0) return 1;
    return Math.max(
      1,
      ...trendPoints.map((p) =>
        chartMetric === 'prize1' ? (p.prize1 ?? 0) : (p.sales ?? 0),
      ),
    );
  }, [trendPoints, chartMetric]);

  const deltaPercent = useMemo(() => {
    if (trendPoints.length < 2) return null;
    const prev =
      chartMetric === 'prize1'
        ? trendPoints[trendPoints.length - 2].prize1
        : trendPoints[trendPoints.length - 2].sales;
    const curr =
      chartMetric === 'prize1'
        ? trendPoints[trendPoints.length - 1].prize1
        : trendPoints[trendPoints.length - 1].sales;
    if (!prev || !curr || prev <= 0) return null;
    return Number((((curr - prev) / prev) * 100).toFixed(1));
  }, [trendPoints, chartMetric]);

  // 2. Recent 10 draws Auto / Manual / Semi-auto purchase type aggregate
  const purchaseTypeTotals = useMemo(() => {
    let auto = 0;
    let manual = 0;
    let semiAuto = 0;
    let countedDraws = 0;
    for (const d of recentDraws) {
      const pt = d.prizeInfo?.purchaseTypeCounts;
      if (
        pt &&
        (pt.auto !== null || pt.manual !== null || pt.semiAuto !== null)
      ) {
        auto += pt.auto ?? 0;
        manual += pt.manual ?? 0;
        semiAuto += pt.semiAuto ?? 0;
        countedDraws += 1;
      }
    }
    const total = auto + manual + semiAuto;
    return {
      auto,
      manual,
      semiAuto,
      total,
      countedDraws,
      autoPct: total > 0 ? Math.round((auto / total) * 100) : 0,
      manualPct: total > 0 ? Math.round((manual / total) * 100) : 0,
      semiAutoPct:
        total > 0
          ? Math.max(
              0,
              100 -
                Math.round((auto / total) * 100) -
                Math.round((manual / total) * 100),
            )
          : 0,
    };
  }, [recentDraws]);

  // 3. HOT Top 5 (most frequent in recent 30) & COLD Top 5 (longest skip)
  const { hotBalls, coldBalls } = useMemo(() => {
    if (ballStatuses.length === 0) return { hotBalls: [], coldBalls: [] };
    const hot = [...ballStatuses]
      .sort(
        (a, b) =>
          b.recentThirty - a.recentThirty ||
          b.recentTen - a.recentTen ||
          a.ball - b.ball,
      )
      .slice(0, 5);
    const cold = [...ballStatuses]
      .sort(
        (a, b) =>
          b.skip - a.skip || a.recentThirty - b.recentThirty || a.ball - b.ball,
      )
      .slice(0, 5);
    return { hotBalls: hot, coldBalls: cold };
  }, [ballStatuses]);

  // 4. Latest episode Rank 1 winning shop regions TOP 3
  const topRegions = useMemo(() => {
    const rank1Shops = shops.filter((s) => s.rank === 1);
    const counts = new Map<string, number>();
    for (const s of rank1Shops) {
      const reg = (s.region || '기타').trim() || '기타';
      counts.set(reg, (counts.get(reg) ?? 0) + 1);
    }
    return {
      totalRank1Shops: rank1Shops.length,
      top3: Array.from(counts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3),
    };
  }, [shops]);

  if (loading) {
    return (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 animate-pulse">
        <div className="bento-card h-56 p-5 lg:col-span-7 bg-surface/40" />
        <div className="bento-card h-56 p-5 lg:col-span-5 bg-surface/40" />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Row 1: Trend Chart (7 cols) + Purchase Ratio & Top Regions (5 cols) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Widget 1: Recent 10 Draws Prize & Sales Trend */}
        <div className="bento-card flex flex-col justify-between p-5 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="m-0 text-sm font-extrabold text-main sm:text-base">
                  최근 {trendPoints.length || 10}회차 당첨금 · 판매액 추이
                </h3>
                {deltaPercent !== null && (
                  <span
                    className={`rounded-md px-2 py-0.5 text-[0.68rem] font-extrabold tabular-nums ${
                      deltaPercent > 0
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                        : deltaPercent < 0
                          ? 'bg-red-500/15 text-red-600 dark:text-red-400'
                          : 'bg-surface text-muted'
                    }`}
                  >
                    전회차 대비 {deltaPercent > 0 ? '+' : ''}
                    {deltaPercent}%
                  </span>
                )}
              </div>
              <p className="mt-0.5 mb-0 text-xs text-dim">
                막대에 마우스를 올리면 회차별 정확한 금액을 확인할 수 있습니다.
              </p>
            </div>

            <div className="inline-flex rounded-xl border border-glass-border bg-surface/80 p-0.5">
              <button
                type="button"
                onClick={() => setChartMetric('prize1')}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
                  chartMetric === 'prize1'
                    ? 'bg-primary-cyan text-white'
                    : 'text-muted hover:text-main'
                }`}
              >
                1등 당첨금
              </button>
              <button
                type="button"
                onClick={() => setChartMetric('sales')}
                className={`cursor-pointer rounded-lg px-2.5 py-1 text-xs font-bold transition-colors ${
                  chartMetric === 'sales'
                    ? 'bg-primary-cyan text-white'
                    : 'text-muted hover:text-main'
                }`}
              >
                총 판매액
              </button>
            </div>
          </div>

          {trendPoints.length > 0 ? (
            <div className="mt-5 flex h-40 items-end gap-1.5 sm:gap-2.5 pt-4">
              {trendPoints.map((pt, idx) => {
                const val =
                  chartMetric === 'prize1' ? (pt.prize1 ?? 0) : (pt.sales ?? 0);
                const heightPct = Math.max(
                  12,
                  Math.round((val / maxTrendVal) * 100),
                );
                const isLatest = idx === trendPoints.length - 1;
                return (
                  <div
                    key={pt.episode}
                    className="group relative flex flex-1 flex-col items-center h-full justify-end"
                    title={`${pt.episode}회: ${formatKrwCompact(val)}`}
                  >
                    <span className="mb-1 hidden sm:block text-[0.62rem] font-bold text-dim group-hover:text-main tabular-nums whitespace-nowrap">
                      {formatKrwCompact(val).replace('원', '')}
                    </span>
                    <div
                      className={`w-full rounded-t-lg transition-all duration-200 ${
                        isLatest
                          ? 'bg-primary-cyan shadow-[0_0_12px_var(--primary-cyan-glow)]'
                          : 'bg-primary-cyan/30 group-hover:bg-primary-cyan/60'
                      }`}
                      style={{ height: `${heightPct}%` }}
                    />
                    <span
                      className={`mt-1.5 text-[0.65rem] tabular-nums ${
                        isLatest
                          ? 'font-extrabold text-primary-cyan'
                          : 'font-medium text-dim'
                      }`}
                    >
                      {pt.episode}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-5 flex h-36 items-center justify-center rounded-xl border border-dashed border-glass-border text-xs text-dim">
              회차별 당첨금·판매액 데이터가 아직 집계되지 않았습니다.
            </div>
          )}
        </div>

        {/* Widget 2 & 4: Auto/Manual/Semi Ratio + Latest Rank 1 Top Regions */}
        <div className="flex flex-col gap-4 lg:col-span-5">
          {/* Widget 2: Purchase Type Stacked Ratio */}
          <div className="bento-card flex flex-1 flex-col justify-between p-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="m-0 text-sm font-extrabold text-main">
                  최근 {purchaseTypeTotals.countedDraws || 10}회 1등 구매유형
                  비율
                </h3>
                <span className="text-xs font-bold text-primary-cyan tabular-nums">
                  총 {purchaseTypeTotals.total.toLocaleString('ko-KR')}명
                </span>
              </div>

              {purchaseTypeTotals.total > 0 ? (
                <>
                  <div className="mt-3.5 flex h-3.5 w-full overflow-hidden rounded-full bg-surface-hover">
                    <div
                      className="bg-primary-cyan transition-all"
                      style={{ width: `${purchaseTypeTotals.autoPct}%` }}
                      title={`자동 ${purchaseTypeTotals.autoPct}%`}
                    />
                    <div
                      className="bg-amber-400 transition-all"
                      style={{ width: `${purchaseTypeTotals.manualPct}%` }}
                      title={`수동 ${purchaseTypeTotals.manualPct}%`}
                    />
                    <div
                      className="bg-violet-400 transition-all"
                      style={{ width: `${purchaseTypeTotals.semiAutoPct}%` }}
                      title={`반자동 ${purchaseTypeTotals.semiAutoPct}%`}
                    />
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
                    <div className="rounded-lg bg-surface/70 px-2.5 py-1.5">
                      <span className="flex items-center gap-1.5 text-[0.68rem] text-muted">
                        <span className="h-2 w-2 rounded-full bg-primary-cyan" />
                        자동
                      </span>
                      <span className="mt-0.5 block font-extrabold text-main tabular-nums">
                        {purchaseTypeTotals.autoPct}% ({purchaseTypeTotals.auto}
                        명)
                      </span>
                    </div>
                    <div className="rounded-lg bg-surface/70 px-2.5 py-1.5">
                      <span className="flex items-center gap-1.5 text-[0.68rem] text-muted">
                        <span className="h-2 w-2 rounded-full bg-amber-400" />
                        수동
                      </span>
                      <span className="mt-0.5 block font-extrabold text-main tabular-nums">
                        {purchaseTypeTotals.manualPct}% (
                        {purchaseTypeTotals.manual}명)
                      </span>
                    </div>
                    <div className="rounded-lg bg-surface/70 px-2.5 py-1.5">
                      <span className="flex items-center gap-1.5 text-[0.68rem] text-muted">
                        <span className="h-2 w-2 rounded-full bg-violet-400" />
                        반자동
                      </span>
                      <span className="mt-0.5 block font-extrabold text-main tabular-nums">
                        {purchaseTypeTotals.semiAutoPct}% (
                        {purchaseTypeTotals.semiAuto}명)
                      </span>
                    </div>
                  </div>
                </>
              ) : (
                <p className="mt-3 text-xs text-dim">
                  구매유형 집계 데이터가 없습니다.
                </p>
              )}
            </div>
          </div>

          {/* Widget 4: Latest Episode Rank 1 Winning Regions TOP 3 */}
          <div className="bento-card flex flex-col justify-between p-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="m-0 text-sm font-extrabold text-main">
                제 {latestEpisode}회 1등 배출 지역 TOP 3
              </h3>
              <button
                type="button"
                onClick={() => navigate('/locations')}
                className="cursor-pointer border-none bg-transparent p-0 text-xs font-semibold text-primary-cyan hover:underline"
              >
                배출점 지도 →
              </button>
            </div>
            {topRegions.top3.length > 0 ? (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {topRegions.top3.map(([region, count], idx) => (
                  <span
                    key={region}
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                      idx === 0
                        ? 'border-primary-cyan/40 bg-primary-cyan/10 text-primary-cyan'
                        : 'border-glass-border bg-surface text-main'
                    }`}
                  >
                    <span>{idx + 1}위</span>
                    <span>{region}</span>
                    <span className="tabular-nums opacity-85">{count}곳</span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-2.5 mb-0 text-xs text-dim">
                이번 회차 배출점 집계 대기 중입니다.
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Widget 3: HOT / COLD Top 5 Balls */}
      {(hotBalls.length > 0 || coldBalls.length > 0) && (
        <div className="bento-card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="m-0 text-sm font-extrabold text-main sm:text-base">
                이번 주 주목할 번호 TOP 5 (HOT · COLD)
              </h3>
              <p className="mt-0.5 mb-0 text-xs text-dim">
                최근 30회차 출현 빈도와 장기 미출현 간격(Skip) 기준 상위 5개
                번호입니다.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/ball-analysis')}
              className="cursor-pointer border-none bg-transparent p-0 text-xs font-semibold text-primary-cyan hover:underline"
            >
              전체 45개 공 분석 보기 →
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* HOT */}
            <div className="rounded-xl border border-red-500/25 bg-red-500/[0.04] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-red-500">
                  HOT 최다 출현 TOP 5
                </span>
                <span className="text-[0.68rem] text-dim">최근 30회 기준</span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                {hotBalls.map((item) => (
                  <button
                    key={item.ball}
                    type="button"
                    onClick={() => navigate(`/ball-analysis?ball=${item.ball}`)}
                    className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border border-glass-border bg-card/80 px-2.5 py-2 transition-transform hover:-translate-y-0.5"
                  >
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold tabular-nums shadow-xs"
                      style={getBallStyle(item.ball)}
                    >
                      {item.ball}
                    </span>
                    <span className="text-[0.66rem] font-bold text-main tabular-nums">
                      {item.recentThirty}회
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* COLD */}
            <div className="rounded-xl border border-sky-500/25 bg-sky-500/[0.04] p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-sky-500">
                  COLD 장기 미출현 TOP 5
                </span>
                <span className="text-[0.68rem] text-dim">
                  연속 미출현 회차
                </span>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-3">
                {coldBalls.map((item) => (
                  <button
                    key={item.ball}
                    type="button"
                    onClick={() => navigate(`/ball-analysis?ball=${item.ball}`)}
                    className="flex cursor-pointer flex-col items-center gap-1 rounded-xl border border-glass-border bg-card/80 px-2.5 py-2 transition-transform hover:-translate-y-0.5"
                  >
                    <span
                      className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold tabular-nums shadow-xs"
                      style={getBallStyle(item.ball)}
                    >
                      {item.ball}
                    </span>
                    <span className="text-[0.66rem] font-bold text-main tabular-nums">
                      {item.skip}회째
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
