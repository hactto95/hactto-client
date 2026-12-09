import { useState, useEffect, useMemo } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Area,
  Line,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceArea,
  Cell,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { API_BASE_URL } from '../../utils';
import {
  calcMovingAverage,
  exportWinningNumbersCsv,
} from '../../utils/statsUtils';
import type { WinningNumber } from '../../types';
import { SEO } from '../../components/SEO';

const DECADE_META = [
  {
    color: '#f59e0b',
    gradStart: '#fbbf24',
    gradEnd: '#d97706',
    range: '1~9',
    expected: 1.2, // 6 * (9 / 45)
  },
  {
    color: '#3b82f6',
    gradStart: '#60a5fa',
    gradEnd: '#2563eb',
    range: '10~19',
    expected: 1.33, // 6 * (10 / 45)
  },
  {
    color: '#f43f5e',
    gradStart: '#fb7185',
    gradEnd: '#e11d48',
    range: '20~29',
    expected: 1.33,
  },
  {
    color: '#94a3b8',
    gradStart: '#cbd5e1',
    gradEnd: '#475569',
    range: '30~39',
    expected: 1.33,
  },
  {
    color: '#10b981',
    gradStart: '#34d399',
    gradEnd: '#059669',
    range: '40~45',
    expected: 0.8, // 6 * (6 / 45)
  },
] as const;

export function AnalysisCharts() {
  const { appendAuth, showAlert } = useApp();
  const [rawData, setRawData] = useState<WinningNumber[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<30 | 50 | 100 | 'all'>(50);
  const [showMA5, setShowMA5] = useState(true);

  useEffect(() => {
    const fetchWinningNumbers = async () => {
      setLoading(true);
      try {
        const res = await fetch(appendAuth(`${API_BASE_URL}/winning-numbers`));
        if (res.ok) {
          const d = await res.json();
          setRawData(d.data || d || []);
        } else {
          throw new Error('당첨번호 데이터를 가져오지 못했습니다.');
        }
      } catch (err) {
        console.error(err);
        showAlert('error', '분석 차트 데이터를 불러오는 데 실패했습니다.');
      } finally {
        setLoading(false);
      }
    };

    fetchWinningNumbers();
  }, [appendAuth, showAlert]);

  const chartData = useMemo(() => {
    if (!rawData || rawData.length === 0) return [];
    const withAnalysis = rawData.filter((item) => Boolean(item.analysis));
    const sorted = [...withAnalysis].sort((a, b) => a.episode - b.episode);
    return period === 'all' ? sorted : sorted.slice(-period);
  }, [rawData, period]);

  const timeSeriesData = useMemo(() => {
    if (chartData.length === 0) return [];
    const sums = chartData.map((d) => d.analysis!.sum);
    const acs = chartData.map((d) => d.analysis!.ac);
    const sumMA5 = calcMovingAverage(sums, 5);
    const acMA5 = calcMovingAverage(acs, 5);

    return chartData.map((d, idx) => ({
      episode: d.episode,
      label: `${d.episode}회`,
      numbers: d.numbers.slice(0, 6).join(', '),
      sum: d.analysis!.sum,
      sumMA5: sumMA5[idx],
      ac: d.analysis!.ac,
      acMA5: acMA5[idx],
    }));
  }, [chartData]);

  const statsSummary = useMemo(() => {
    if (chartData.length === 0) return null;

    let totalSum = 0;
    let inNormalSumCount = 0;
    let totalAc = 0;
    let optimalAcCount = 0;
    let totalOdd = 0;
    let totalEven = 0;
    let totalLow = 0;
    let totalHigh = 0;
    let totalHot = 0;
    let totalWarm = 0;
    let totalCold = 0;
    let cnt0s = 0;
    let cnt10s = 0;
    let cnt20s = 0;
    let cnt30s = 0;
    let cnt40s = 0;

    chartData.forEach((item) => {
      const a = item.analysis!;
      totalSum += a.sum || 0;
      if (a.sum >= 100 && a.sum <= 175) inNormalSumCount += 1;

      totalAc += a.ac || 0;
      if (a.ac >= 7) optimalAcCount += 1;

      totalOdd += a.odd || 0;
      totalEven += a.even || 0;
      totalLow += a.low || 0;
      totalHigh += a.high || 0;

      totalHot += a.hot || 0;
      totalWarm += a.warm || 0;
      totalCold += a.cold || 0;

      cnt0s += a.cnt0s || 0;
      cnt10s += a.cnt10s || 0;
      cnt20s += a.cnt20s || 0;
      cnt30s += a.cnt30s || 0;
      cnt40s += a.cnt40s || 0;
    });

    const totalGames = chartData.length;
    const totalBalls = totalOdd + totalEven || 1;
    const totalLowHigh = totalLow + totalHigh || 1;
    const totalTemp = totalHot + totalWarm + totalCold || 1;
    const totalDecadeHits = cnt0s + cnt10s + cnt20s + cnt30s + cnt40s || 1;

    const rawDecadeCounts = [
      { label: '단번대 (1~9)', short: '단번대', count: cnt0s },
      { label: '10번대 (10~19)', short: '10번대', count: cnt10s },
      { label: '20번대 (20~29)', short: '20번대', count: cnt20s },
      { label: '30번대 (30~39)', short: '30번대', count: cnt30s },
      { label: '40번대 (40~45)', short: '40번대', count: cnt40s },
    ];

    return {
      totalGames,
      avgSum: (totalSum / totalGames).toFixed(1),
      normalSumPct: ((inNormalSumCount / totalGames) * 100).toFixed(1),
      avgAc: (totalAc / totalGames).toFixed(2),
      optimalAcPct: ((optimalAcCount / totalGames) * 100).toFixed(1),
      oddPct: Math.round((totalOdd / totalBalls) * 100),
      evenPct: 100 - Math.round((totalOdd / totalBalls) * 100),
      avgOdd: (totalOdd / totalGames).toFixed(2),
      avgEven: (totalEven / totalGames).toFixed(2),
      lowPct: Math.round((totalLow / totalLowHigh) * 100),
      highPct: 100 - Math.round((totalLow / totalLowHigh) * 100),
      avgLow: (totalLow / totalGames).toFixed(2),
      avgHigh: (totalHigh / totalGames).toFixed(2),
      avgHot: Number((totalHot / totalGames).toFixed(2)),
      avgWarm: Number((totalWarm / totalGames).toFixed(2)),
      avgCold: Number((totalCold / totalGames).toFixed(2)),
      decades: rawDecadeCounts.map((d, idx) => {
        const avg = Number((d.count / totalGames).toFixed(2));
        const expected = DECADE_META[idx].expected;
        const delta = Number((avg - expected).toFixed(2));
        const sharePct = Number(((d.count / totalDecadeHits) * 100).toFixed(1));
        return {
          ...d,
          range: DECADE_META[idx].range,
          avg,
          expected,
          delta,
          sharePct,
          color: DECADE_META[idx].color,
        };
      }),
      temperatures: [
        {
          name: 'HOT',
          desc: '최근 고빈도',
          avg: Number((totalHot / totalGames).toFixed(2)),
          pct: Number(((totalHot / totalTemp) * 100).toFixed(1)),
          color: '#fb7185',
          badgeBg: 'bg-rose-500/12 text-rose-500 border-rose-500/25',
          barGrad: 'from-rose-500 to-orange-400',
        },
        {
          name: 'WARM',
          desc: '평균 출현',
          avg: Number((totalWarm / totalGames).toFixed(2)),
          pct: Number(((totalWarm / totalTemp) * 100).toFixed(1)),
          color: '#fbbf24',
          badgeBg: 'bg-amber-500/12 text-amber-500 border-amber-500/25',
          barGrad: 'from-amber-400 to-yellow-500',
        },
        {
          name: 'COLD',
          desc: '장기 미출현',
          avg: Number((totalCold / totalGames).toFixed(2)),
          pct: Number(((totalCold / totalTemp) * 100).toFixed(1)),
          color: '#60a5fa',
          badgeBg: 'bg-sky-500/12 text-sky-500 border-sky-500/25',
          barGrad: 'from-sky-400 to-indigo-500',
        },
      ],
    };
  }, [chartData]);

  if (loading) {
    return (
      <div className="flex min-h-[380px] flex-col items-center justify-center gap-3">
        <div className="h-11 w-11 animate-spin rounded-full border-[3px] border-primary-cyan/15 border-t-primary-cyan" />
        <p className="text-sm font-medium text-muted">
          당첨번호 종합 통계 차트를 불러오고 있습니다...
        </p>
      </div>
    );
  }

  if (chartData.length === 0 || !statsSummary) {
    return (
      <div className="p-10 text-center text-sm text-muted">
        표출할 당첨번호 통계 데이터가 존재하지 않습니다.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-8 text-main">
      <SEO
        title="당첨통계 차트"
        description="역대 로또 당첨번호의 총합, 조합 복잡도(AC), 이동평균선(MA5), 번호대별 분포, 홀짝·고저 및 번호 온도 통계를 인터랙티브 차트로 확인하세요."
      />

      {/* 1. Header & Period Selector */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full border border-primary-purple/25 bg-primary-purple/10 px-2.5 py-0.5 text-[0.7rem] font-bold text-primary-purple">
              HISTORICAL ANALYTICS
            </span>
            <span className="inline-flex items-center rounded-full border border-glass-border bg-surface px-2.5 py-0.5 text-[0.7rem] font-medium text-muted">
              최근 {statsSummary.totalGames.toLocaleString()}회차 기준 ·
              독립시행 통계
            </span>
          </div>
          <h1 className="m-0 font-display text-2xl font-extrabold tracking-tight text-main sm:text-3xl">
            역대 당첨번호 종합 통계 차트
          </h1>
          <p className="mt-1 text-xs text-muted sm:text-sm">
            당첨번호 총합·조합 복잡도(AC)의 이동평균선(MA5)과 이론적 정상 구간,
            번호대·온도 분포를 정밀하게 분석합니다.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const descSorted = [...chartData].sort(
                (a, b) => b.episode - a.episode,
              );
              exportWinningNumbersCsv(
                descSorted,
                `hactto-winning-stats-${period === 'all' ? 'all' : `recent-${period}`}`,
              );
              showAlert('success', '당첨통계 CSV 파일을 다운로드했습니다.');
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-glass-border bg-card px-3 py-1.5 text-xs font-bold text-main shadow-xs transition-colors hover:border-primary-cyan/40 hover:bg-surface-hover"
          >
            <svg
              width="14"
              height="14"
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

          <div className="group relative inline-flex">
            <button
              type="button"
              onClick={() => setShowMA5((prev) => !prev)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                showMA5
                  ? 'border-primary-cyan/40 bg-primary-cyan/12 text-primary-cyan'
                  : 'border-glass-border bg-surface text-muted hover:text-main'
              }`}
            >
              <span>MA5 이동평균</span>
              <span className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border border-current text-[0.6rem] leading-none opacity-75">
                ?
              </span>
            </button>
            <div className="pointer-events-none absolute right-0 top-full z-30 mt-2 w-64 rounded-xl border border-glass-border bg-card/95 p-3 text-left text-[0.72rem] leading-relaxed text-muted opacity-0 shadow-xl backdrop-blur-md transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 sm:left-1/2 sm:right-auto sm:-translate-x-1/2">
              <div className="mb-1 font-bold text-main">
                MA5 (5회 이동평균선)
              </div>
              최근 5개 회차 값의 평균을 이어 그린 추세선입니다. 회차별 단기
              변동(노이즈)을 부드럽게 완화해 전체 흐름의 방향성을 파악할 수
              있습니다.
            </div>
          </div>

          <div className="inline-flex rounded-xl border border-glass-border bg-surface p-1">
            {([30, 50, 100, 'all'] as const).map((p) => (
              <button
                key={String(p)}
                type="button"
                onClick={() => setPeriod(p)}
                className={`cursor-pointer rounded-lg border-none px-3 py-1.5 text-xs font-bold transition-all ${
                  period === p
                    ? 'bg-card text-primary-cyan shadow-xs'
                    : 'bg-transparent text-muted hover:text-main'
                }`}
              >
                {p === 'all' ? '전체' : `최근 ${p}회`}
              </button>
            ))}
          </div>
        </div>
      </div>
      {/* 2. 4-Card Summary KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="bento-card p-4">
          <div className="text-[0.72rem] font-semibold text-muted">
            평균 당첨번호 총합
          </div>
          <div className="mt-1.5 font-mono text-xl font-extrabold text-primary-cyan sm:text-2xl tabular-nums">
            {statsSummary.avgSum}
          </div>
          <div className="mt-1 text-xs text-muted">
            정상구간(100~175) 안착{' '}
            <span className="font-mono font-bold text-main">
              {statsSummary.normalSumPct}%
            </span>
          </div>
        </div>

        <div className="bento-card p-4">
          <div className="text-[0.72rem] font-semibold text-muted">
            평균 조합 복잡도 (AC)
          </div>
          <div className="mt-1.5 font-mono text-xl font-extrabold text-primary-purple sm:text-2xl tabular-nums">
            {statsSummary.avgAc}
          </div>
          <div className="mt-1 text-xs text-muted">
            권장구간(AC 7+) 비율{' '}
            <span className="font-mono font-bold text-main">
              {statsSummary.optimalAcPct}%
            </span>
          </div>
        </div>

        <div className="bento-card p-4">
          <div className="text-[0.72rem] font-semibold text-muted">
            홀짝 · 고저 비율
          </div>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-1.5 font-mono text-base font-extrabold sm:text-lg tabular-nums">
            <span className="text-primary-cyan">홀 {statsSummary.oddPct}%</span>
            <span className="text-dim">:</span>
            <span className="text-primary-purple">
              짝 {statsSummary.evenPct}%
            </span>
          </div>
          <div className="mt-1 text-xs text-muted">
            저(1~22) {statsSummary.lowPct}% · 고(23~45) {statsSummary.highPct}%
          </div>
        </div>

        <div className="bento-card p-4">
          <div className="text-[0.72rem] font-semibold text-muted">
            회당 번호 온도 평균
          </div>
          <div className="mt-1.5 flex items-baseline gap-2 font-mono text-base font-extrabold sm:text-lg tabular-nums">
            <span className="text-rose-500">H {statsSummary.avgHot}</span>
            <span className="text-amber-500">W {statsSummary.avgWarm}</span>
            <span className="text-blue-500">C {statsSummary.avgCold}</span>
          </div>
          <div className="mt-1 text-xs text-muted">
            총 6개 번호 기준 평균 구성
          </div>
        </div>
      </div>

      {/* 3. Sum Trend Chart (Recharts ComposedChart + Normal Range Band) */}
      <div className="bento-card p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-main sm:text-lg">
              당첨번호 총합(Sum) 추이
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              이론적 최빈 정상 구간(100~175) 음영 밴드와 5회 이동평균선(MA5)을
              함께 표시합니다.
            </p>
          </div>
          <div className="flex items-center gap-3 text-[0.72rem] font-semibold text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-primary-cyan" />
              회차 총합
            </span>
            {showMA5 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 border-t-2 border-dashed border-amber-400" />
                MA5
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-4 rounded-xs bg-primary-cyan/15 border border-primary-cyan/30" />
              정상구간(100~175)
            </span>
          </div>
        </div>

        <div className="h-[260px] w-full sm:h-[300px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={timeSeriesData}
              margin={{ top: 10, right: 16, left: -12, bottom: 5 }}
            >
              <defs>
                <linearGradient id="sumAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.32} />
                  <stop offset="100%" stopColor="#06b6d4" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--border-subtle, rgba(148,163,184,0.18))"
                vertical={false}
              />
              <ReferenceArea
                y1={100}
                y2={175}
                fill="#06b6d4"
                fillOpacity={0.07}
                strokeOpacity={0}
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: 'var(--text-muted, #94a3b8)' }}
                tickLine={false}
                axisLine={false}
                minTickGap={22}
              />
              <YAxis
                domain={['dataMin - 12', 'dataMax + 12']}
                tick={{ fontSize: 11, fill: 'var(--text-muted, #94a3b8)' }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const row = payload[0].payload as {
                    label: string;
                    numbers: string;
                    sum: number;
                    sumMA5: number | null;
                  };
                  return (
                    <div className="rounded-xl border border-glass-border bg-card/95 p-3 text-xs shadow-lg backdrop-blur-md">
                      <div className="font-mono font-bold text-main">
                        {row.label}
                      </div>
                      <div className="mt-0.5 font-mono text-[0.7rem] text-muted">
                        [{row.numbers}]
                      </div>
                      <div className="mt-2 flex items-center justify-between gap-4">
                        <span className="text-muted">총합</span>
                        <span className="font-mono font-bold text-primary-cyan">
                          {row.sum}
                        </span>
                      </div>
                      {showMA5 && row.sumMA5 !== null && (
                        <div className="mt-0.5 flex items-center justify-between gap-4">
                          <span className="text-muted">MA5</span>
                          <span className="font-mono font-bold text-amber-500">
                            {row.sumMA5.toFixed(1)}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="sum"
                stroke="#06b6d4"
                strokeWidth={2.2}
                fill="url(#sumAreaGrad)"
                dot={period === 30 ? { r: 2.5, strokeWidth: 0 } : false}
                activeDot={{ r: 5 }}
              />
              {showMA5 && (
                <Line
                  type="monotone"
                  dataKey="sumMA5"
                  stroke="#f59e0b"
                  strokeWidth={1.8}
                  strokeDasharray="5 4"
                  dot={false}
                  connectNulls
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 4. AC Value Trend Chart (Recharts ComposedChart + Optimal Band) */}
      <div className="bento-card p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-main sm:text-lg">
              조합 복잡도(AC값) 추이
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              번호 간 산술적 복잡도 지표로, 역대 당첨번호의 대다수가 권장
              구간(7~10)에 분포합니다.
            </p>
          </div>
          <div className="flex items-center gap-3 text-[0.72rem] font-semibold text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-primary-purple" />
              AC값
            </span>
            {showMA5 && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 border-t-2 border-dashed border-cyan-400" />
                MA5
              </span>
            )}
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-4 rounded-xs border border-primary-purple/30 bg-primary-purple/15" />
              권장구간(7~10)
            </span>
          </div>
        </div>

        <div className="h-[240px] w-full sm:h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={timeSeriesData}
              margin={{ top: 10, right: 16, left: -12, bottom: 5 }}
            >
              <defs>
                <linearGradient id="acAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.34} />
                  <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="var(--border-subtle, rgba(148,163,184,0.18))"
                vertical={false}
              />
              <ReferenceArea
                y1={7}
                y2={10}
                fill="#8b5cf6"
                fillOpacity={0.08}
                strokeOpacity={0}
              />
              <XAxis
                dataKey="label"
                tick={{ fontSize: 11, fill: 'var(--text-muted, #94a3b8)' }}
                tickLine={false}
                axisLine={false}
                minTickGap={22}
              />
              <YAxis
                domain={[0, 12]}
                ticks={[0, 3, 6, 7, 10, 12]}
                tick={{ fontSize: 11, fill: 'var(--text-muted, #94a3b8)' }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const row = payload[0].payload as {
                    label: string;
                    ac: number;
                    acMA5: number | null;
                  };
                  return (
                    <div className="rounded-xl border border-glass-border bg-card/95 p-3 text-xs shadow-lg backdrop-blur-md">
                      <div className="font-mono font-bold text-main">
                        {row.label}
                      </div>
                      <div className="mt-1.5 flex items-center justify-between gap-4">
                        <span className="text-muted">AC값</span>
                        <span className="font-mono font-bold text-primary-purple">
                          {row.ac}
                        </span>
                      </div>
                      {showMA5 && row.acMA5 !== null && (
                        <div className="mt-0.5 flex items-center justify-between gap-4">
                          <span className="text-muted">MA5</span>
                          <span className="font-mono font-bold text-primary-cyan">
                            {row.acMA5.toFixed(2)}
                          </span>
                        </div>
                      )}
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="ac"
                stroke="#8b5cf6"
                strokeWidth={2.2}
                fill="url(#acAreaGrad)"
                dot={period === 30 ? { r: 2.5, strokeWidth: 0 } : false}
                activeDot={{ r: 5 }}
              />
              {showMA5 && (
                <Line
                  type="monotone"
                  dataKey="acMA5"
                  stroke="#06b6d4"
                  strokeWidth={1.8}
                  strokeDasharray="5 4"
                  dot={false}
                  connectNulls
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 5. Bottom 2-Column Bento: Decade Distribution + Balance/Temperature */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Decade Distribution & Theoretical Expectation */}
        <div className="bento-card flex flex-col justify-between p-5 sm:p-6 lg:col-span-6">
          <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-block rounded-full border border-primary-cyan/25 bg-primary-cyan/10 px-2.5 py-0.5 text-[0.65rem] font-bold tracking-wider text-primary-cyan">
                DECADE SPECTRUM
              </span>
              <h2 className="mt-1.5 text-base font-bold text-main sm:text-lg">
                번호대별 출현 분포
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                회차당 평균 출현 개수와 수학적 기댓값(E[X]) 대비 편차
              </p>
            </div>

            <div className="flex items-center gap-3 rounded-xl border border-glass-border bg-surface px-3 py-1.5 text-[0.7rem] font-semibold text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-linear-to-b from-primary-cyan to-primary-cyan/40" />
                실측 평균
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-3.5 border-t-2 border-dashed border-slate-400" />
                이론 기댓값
              </span>
            </div>
          </div>

          <div className="h-[235px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={statsSummary.decades}
                margin={{ top: 14, right: 12, left: -18, bottom: 2 }}
              >
                <defs>
                  {DECADE_META.map((meta, idx) => (
                    <linearGradient
                      key={meta.range}
                      id={`decadeBarGrad-${idx}`}
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor={meta.gradStart}
                        stopOpacity={0.95}
                      />
                      <stop
                        offset="100%"
                        stopColor={meta.gradEnd}
                        stopOpacity={0.28}
                      />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--border-subtle, rgba(148,163,184,0.14))"
                  vertical={false}
                />
                <XAxis
                  dataKey="short"
                  tick={{
                    fontSize: 11,
                    fontWeight: 600,
                    fill: 'var(--text-main, #e2e8f0)',
                  }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  domain={[0, 1.8]}
                  ticks={[0, 0.45, 0.9, 1.35, 1.8]}
                  tick={{
                    fontSize: 11,
                    fill: 'var(--text-muted, #94a3b8)',
                  }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(148,163,184,0.06)', radius: 10 }}
                  content={({ active, payload }) => {
                    if (!active || !payload || payload.length === 0)
                      return null;
                    const item = payload[0].payload as {
                      label: string;
                      count: number;
                      avg: number;
                      expected: number;
                      delta: number;
                      sharePct: number;
                      color: string;
                    };
                    return (
                      <div className="min-w-[185px] rounded-2xl border border-glass-border bg-card/95 p-3.5 text-xs shadow-xl backdrop-blur-md">
                        <div className="flex items-center gap-2 font-bold text-main">
                          <span
                            className="h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: item.color }}
                          />
                          <span>{item.label}</span>
                        </div>
                        <div className="mt-2.5 flex flex-col gap-1 border-t border-glass-border pt-2">
                          <div className="flex justify-between gap-4">
                            <span className="text-muted">실측 평균</span>
                            <span className="font-mono font-bold text-main">
                              {item.avg.toFixed(2)}개 ({item.sharePct}%)
                            </span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-muted">이론 기댓값</span>
                            <span className="font-mono text-muted">
                              {item.expected.toFixed(2)}개
                            </span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span className="text-muted">기댓값 편차</span>
                            <span
                              className={`font-mono font-bold ${
                                item.delta > 0
                                  ? 'text-emerald-500'
                                  : item.delta < 0
                                    ? 'text-rose-500'
                                    : 'text-muted'
                              }`}
                            >
                              {item.delta >= 0 ? '+' : ''}
                              {item.delta.toFixed(2)}개
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="avg"
                  radius={[10, 10, 4, 4]}
                  barSize={38}
                  background={{
                    fill: 'rgba(148, 163, 184, 0.06)',
                    radius: 10,
                  }}
                >
                  {statsSummary.decades.map((_, idx) => (
                    <Cell key={idx} fill={`url(#decadeBarGrad-${idx})`} />
                  ))}
                </Bar>
                <Line
                  type="monotone"
                  dataKey="expected"
                  stroke="#94a3b8"
                  strokeWidth={1.75}
                  strokeDasharray="4 4"
                  dot={{
                    r: 3.5,
                    fill: 'var(--bg-card, #12151e)',
                    stroke: '#94a3b8',
                    strokeWidth: 2,
                  }}
                  activeDot={{ r: 5 }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-5 grid grid-cols-5 gap-2 border-t border-glass-border pt-4">
            {statsSummary.decades.map((d, idx) => (
              <div
                key={d.short}
                className="group relative overflow-hidden rounded-xl border border-glass-border bg-surface/80 px-2 py-2.5 text-center transition-colors hover:border-glass-border-strong hover:bg-surface-hover/70"
              >
                <div
                  className="mx-auto mb-1.5 h-1 w-6 rounded-full opacity-85"
                  style={{ backgroundColor: DECADE_META[idx].color }}
                />
                <div className="text-[0.68rem] font-bold text-main">
                  {d.short}
                </div>
                <div className="font-mono text-[0.6rem] text-dim">
                  {d.range}
                </div>
                <div className="mt-1 font-mono text-xs font-extrabold text-main sm:text-sm tabular-nums">
                  {d.avg.toFixed(2)}
                  <span className="ml-0.5 text-[0.65rem] font-semibold text-muted">
                    개
                  </span>
                </div>
                <div
                  className={`mt-0.5 font-mono text-[0.62rem] font-bold tabular-nums ${
                    d.delta > 0
                      ? 'text-emerald-500'
                      : d.delta < 0
                        ? 'text-rose-500'
                        : 'text-muted'
                  }`}
                >
                  {d.delta >= 0 ? '+' : ''}
                  {d.delta.toFixed(2)}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Thermal Spectrum & Structural Balance Matrix */}
        <div className="bento-card flex flex-col justify-between gap-5 p-5 sm:p-6 lg:col-span-6">
          <div>
            <span className="inline-block rounded-full border border-primary-purple/25 bg-primary-purple/10 px-2.5 py-0.5 text-[0.65rem] font-bold tracking-wider text-primary-purple">
              THERMAL &amp; PARITY MATRIX
            </span>
            <h2 className="mt-1.5 text-base font-bold text-main sm:text-lg">
              번호 온도 &amp; 밸런스 구성
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              최근 출현 빈도 기반 온도 스펙트럼과 홀짝·고저 구조적 균형도
            </p>
          </div>

          {/* Thermal Spectrum Module */}
          <div className="rounded-2xl border border-glass-border bg-surface/60 p-4">
            <div className="mb-2.5 flex items-center justify-between text-xs">
              <span className="font-bold text-main">
                출현 온도 스펙트럼 (6구 기준)
              </span>
              <span className="font-mono text-[0.7rem] text-muted">
                HOT {statsSummary.temperatures[0].pct}% · WARM{' '}
                {statsSummary.temperatures[1].pct}% · COLD{' '}
                {statsSummary.temperatures[2].pct}%
              </span>
            </div>

            {/* Multi-segment glowing capsule bar */}
            <div className="flex h-3 w-full gap-1 overflow-hidden rounded-full border border-glass-border bg-canvas/70 p-0.5">
              {statsSummary.temperatures.map((t) => (
                <div
                  key={t.name}
                  className={`h-full rounded-full bg-linear-to-r ${t.barGrad} transition-all duration-500`}
                  style={{ width: `${Math.max(t.pct, 4)}%` }}
                  title={`${t.name}: 평균 ${t.avg}개 (${t.pct}%)`}
                />
              ))}
            </div>

            {/* 3 Thermal Stat Cards */}
            <div className="mt-3.5 grid grid-cols-3 gap-2.5">
              {statsSummary.temperatures.map((t) => (
                <div
                  key={t.name}
                  className="rounded-xl border border-glass-border bg-card/85 p-3 transition-colors hover:border-glass-border-strong"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className={`inline-flex items-center rounded-md border px-1.5 py-0.5 font-mono text-[0.65rem] font-extrabold ${t.badgeBg}`}
                    >
                      {t.name}
                    </span>
                    <span className="font-mono text-[0.68rem] font-bold text-muted tabular-nums">
                      {t.pct}%
                    </span>
                  </div>
                  <div className="mt-2 font-mono text-base font-extrabold text-main sm:text-lg tabular-nums">
                    {t.avg.toFixed(2)}
                    <span className="ml-0.5 text-xs font-semibold text-muted">
                      개
                    </span>
                  </div>
                  <div className="mt-0.5 text-[0.68rem] font-medium text-muted">
                    {t.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Structural Balance Gauges: Odd/Even & Low/High */}
          <div className="flex flex-col gap-3">
            {/* Odd vs Even */}
            <div className="rounded-2xl border border-glass-border bg-surface/60 p-3.5">
              <div className="mb-2 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-primary-cyan" />
                  <span className="font-bold text-main">홀수</span>
                  <span className="font-mono font-extrabold text-primary-cyan tabular-nums">
                    {statsSummary.oddPct}%
                  </span>
                  <span className="hidden font-mono text-[0.68rem] text-muted sm:inline">
                    (평균 {statsSummary.avgOdd}구)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="hidden font-mono text-[0.68rem] text-muted sm:inline">
                    (평균 {statsSummary.avgEven}구)
                  </span>
                  <span className="font-mono font-extrabold text-primary-purple tabular-nums">
                    {statsSummary.evenPct}%
                  </span>
                  <span className="font-bold text-main">짝수</span>
                  <span className="h-2 w-2 rounded-full bg-primary-purple" />
                </div>
              </div>

              <div className="relative flex h-3 w-full gap-0.5 overflow-hidden rounded-full border border-glass-border bg-canvas/70 p-0.5">
                <div
                  className="h-full rounded-l-full bg-linear-to-r from-sky-500 to-primary-cyan transition-all duration-500"
                  style={{ width: `${statsSummary.oddPct}%` }}
                />
                <div
                  className="h-full rounded-r-full bg-linear-to-r from-primary-purple to-indigo-500 transition-all duration-500"
                  style={{ width: `${statsSummary.evenPct}%` }}
                />
                {/* 50% Equilibrium Marker */}
                <div
                  className="pointer-events-none absolute top-0 bottom-0 left-1/2 w-[2px] -translate-x-1/2 bg-white/70 shadow-xs"
                  title="50:50 이론 균형선"
                />
              </div>
            </div>

            {/* Low vs High */}
            <div className="rounded-2xl border border-glass-border bg-surface/60 p-3.5">
              <div className="mb-2 flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-teal-400" />
                  <span className="font-bold text-main">저번호(1~22)</span>
                  <span className="font-mono font-extrabold text-teal-500 dark:text-teal-400 tabular-nums">
                    {statsSummary.lowPct}%
                  </span>
                  <span className="hidden font-mono text-[0.68rem] text-muted sm:inline">
                    (평균 {statsSummary.avgLow}구)
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="hidden font-mono text-[0.68rem] text-muted sm:inline">
                    (평균 {statsSummary.avgHigh}구)
                  </span>
                  <span className="font-mono font-extrabold text-amber-500 dark:text-amber-400 tabular-nums">
                    {statsSummary.highPct}%
                  </span>
                  <span className="font-bold text-main">고번호(23~45)</span>
                  <span className="h-2 w-2 rounded-full bg-amber-400" />
                </div>
              </div>

              <div className="relative flex h-3 w-full gap-0.5 overflow-hidden rounded-full border border-glass-border bg-canvas/70 p-0.5">
                <div
                  className="h-full rounded-l-full bg-linear-to-r from-emerald-500 to-teal-400 transition-all duration-500"
                  style={{ width: `${statsSummary.lowPct}%` }}
                />
                <div
                  className="h-full rounded-r-full bg-linear-to-r from-amber-400 to-orange-500 transition-all duration-500"
                  style={{ width: `${statsSummary.highPct}%` }}
                />
                {/* 50% Equilibrium Marker */}
                <div
                  className="pointer-events-none absolute top-0 bottom-0 left-1/2 w-[2px] -translate-x-1/2 bg-white/70 shadow-xs"
                  title="50:50 이론 균형선"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AnalysisCharts;
