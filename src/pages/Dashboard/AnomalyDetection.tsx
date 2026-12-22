import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { ToolSeoGuide } from '../../components/ToolSeoGuide';
import { TOOL_SEO_BY_PATH } from '../../data/toolSeoMeta';
import {
  ResponsiveContainer,
  ComposedChart,
  BarChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
} from 'recharts';
import { useApp } from '../../context/AppContext';
import { API_BASE_URL } from '../../utils';
import type { WinningNumber } from '../../types';
import { SEO } from '../../components/SEO';
import { LottoBalls } from '../../components/LottoBall';
import { LottoAnalysisCard } from '../../components/LottoAnalysisCard';
import {
  buildAnomalyReport,
  ANOMALY_TAG_META,
  type AnomalySeverity,
  type AnomalyTagCode,
  type EpisodeAnomalyResult,
  type WilsonCI,
} from '../../utils/anomalyAnalysis';

type PeriodOption = 30 | 50 | 100 | 'all';
type ListFilterMode = 'OFFICIAL' | 'EXTREME' | 'INCLUDE_CAUTION';

const SEVERITY_META: Record<
  AnomalySeverity,
  {
    label: string;
    pillClass: string;
    barColor: string;
    accentText: string;
  }
> = {
  NORMAL: {
    label: '정상',
    pillClass: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
    barColor: '#06b6d4',
    accentText: 'text-emerald-400',
  },
  CAUTION: {
    label: '주의',
    pillClass: 'bg-amber-500/15 text-amber-400 border-amber-500/30',
    barColor: '#f59e0b',
    accentText: 'text-amber-400',
  },
  EXTREME: {
    label: '심각 이상',
    pillClass: 'bg-rose-500/15 text-rose-400 border-rose-500/30',
    barColor: '#f43f5e',
    accentText: 'text-rose-400',
  },
};

function formatPct(ratio: number, decimals = 1): string {
  return `${(ratio * 100).toFixed(decimals)}%`;
}

function formatCiRange(ci: WilsonCI): string {
  return `[${formatPct(ci.lower, 1)} ~ ${formatPct(ci.upper, 1)}]`;
}

function KpiInfoTooltip({
  label,
  description,
}: {
  label: string;
  description: string;
}) {
  return (
    <div className="group relative inline-flex shrink-0 items-center">
      <button
        type="button"
        aria-label={`${label} 설명 보기`}
        className="inline-flex h-4 w-4 cursor-help items-center justify-center rounded-full border border-glass-border bg-surface font-mono text-[0.62rem] font-bold text-muted transition-colors hover:border-primary-cyan/60 hover:text-primary-cyan focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan/50"
      >
        ?
      </button>
      <div
        role="tooltip"
        className="pointer-events-none invisible absolute right-0 top-full z-40 mt-2 w-60 max-w-[calc(100vw-2.5rem)] translate-y-1 rounded-xl border border-glass-border bg-modal p-3 text-left text-[0.72rem] font-normal leading-relaxed text-muted opacity-0 shadow-2xl transition-all duration-150 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 sm:w-64"
      >
        <div className="mb-1 text-[0.72rem] font-bold text-main">{label}</div>
        <p className="m-0">{description}</p>
      </div>
    </div>
  );
}

interface TimelineDatum {
  episode: number;
  label: string;
  anomalyScore: number;
  compositeZ: number;
  severity: AnomalySeverity;
  isAnomaly: boolean;
  numbersText: string;
  tags: AnomalyTagCode[];
  tagDetails: Partial<Record<AnomalyTagCode, string>>;
}

interface TimelineTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: TimelineDatum }>;
}

function TimelineTooltip({ active, payload }: TimelineTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  const sev = SEVERITY_META[item.severity];

  return (
    <div className="max-w-[260px] rounded-xl border border-glass-border bg-slate-950/95 p-3 text-xs text-slate-100 shadow-2xl backdrop-blur-md">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="font-display font-extrabold text-white">
          제 {item.episode}회
        </span>
        <span
          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[0.65rem] font-bold ${sev.pillClass}`}
        >
          {sev.label}
        </span>
      </div>
      <div className="mb-2 font-mono text-[0.72rem] text-slate-300">
        {item.numbersText}
      </div>
      <div className="grid grid-cols-2 gap-2 rounded-lg bg-white/5 px-2.5 py-1.5 font-mono">
        <div>
          <div className="text-[0.65rem] text-slate-400">이상 점수</div>
          <div className="text-sm font-extrabold text-primary-cyan">
            {item.anomalyScore}
            <span className="text-[0.65rem] font-normal text-slate-400">
              /100
            </span>
          </div>
        </div>
        <div>
          <div className="text-[0.65rem] text-slate-400">복합 Z</div>
          <div className="text-sm font-extrabold text-white">
            {item.compositeZ.toFixed(2)}
          </div>
        </div>
      </div>
      {item.tags.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-1">
          {item.tags.map((code) => {
            const meta = ANOMALY_TAG_META[code];
            const detail = item.tagDetails[code];
            return (
              <span
                key={code}
                className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[0.65rem] font-semibold ${meta.badgeClass}`}
              >
                {meta.shortLabel}
                {detail ? ` (${detail})` : ''}
              </span>
            );
          })}
        </div>
      )}
    </div>
  );
}

interface GapTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: { gap: number; label: string; count: number } }>;
}

function GapTooltip({ active, payload }: GapTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0].payload;
  return (
    <div className="rounded-xl border border-glass-border bg-slate-950/95 px-3 py-2 text-xs text-slate-100 shadow-xl backdrop-blur-md">
      <div className="font-bold text-white">간격 {item.label}</div>
      <div className="mt-0.5 font-mono text-primary-cyan">
        {item.count}회 발생
      </div>
    </div>
  );
}

export function AnomalyDetection() {
  const { appendAuth, showAlert } = useApp();
  const [rawData, setRawData] = useState<WinningNumber[]>([]);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<PeriodOption>(50);
  const [listFilter, setListFilter] = useState<ListFilterMode>('OFFICIAL');
  const [activeTagFilter, setActiveTagFilter] = useState<AnomalyTagCode | null>(
    null,
  );
  const [visibleCount, setVisibleCount] = useState(20);
  const [selectedEpisode, setSelectedEpisode] = useState<WinningNumber | null>(
    null,
  );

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
        showAlert('error', '이상 감지 분석 데이터를 불러오는 데 실패했습니다.');
      } finally {
        setLoading(false);
      }
    };

    fetchWinningNumbers();
  }, [appendAuth, showAlert]);

  useEffect(() => {
    if (!selectedEpisode) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedEpisode(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedEpisode]);

  const report = useMemo(() => buildAnomalyReport(rawData), [rawData]);

  const timelineData = useMemo<TimelineDatum[]>(() => {
    const slice =
      period === 'all' ? report.episodes : report.episodes.slice(-period);
    return slice.map((ep) => ({
      episode: ep.episode,
      label: `${ep.episode}회`,
      anomalyScore: ep.anomalyScore,
      compositeZ: ep.compositeZ,
      severity: ep.severity,
      isAnomaly: ep.isAnomaly,
      numbersText: ep.numbers.slice(0, 6).join(', '),
      tags: ep.tags,
      tagDetails: ep.tagDetails,
    }));
  }, [report.episodes, period]);

  const currentHazardBin = useMemo(
    () => report.hazardBins.find((b) => b.isCurrentBin) ?? null,
    [report.hazardBins],
  );

  const filteredEpisodes = useMemo<EpisodeAnomalyResult[]>(() => {
    const desc = report.episodes.slice().reverse();
    return desc.filter((ep) => {
      if (listFilter === 'OFFICIAL' && !ep.isAnomaly) return false;
      if (listFilter === 'EXTREME' && ep.severity !== 'EXTREME') return false;
      if (listFilter === 'INCLUDE_CAUTION' && ep.severity === 'NORMAL') {
        return false;
      }
      if (activeTagFilter && !ep.tags.includes(activeTagFilter)) {
        return false;
      }
      return true;
    });
  }, [report.episodes, listFilter, activeTagFilter]);

  const visibleEpisodes = useMemo(
    () => filteredEpisodes.slice(0, visibleCount),
    [filteredEpisodes, visibleCount],
  );

  const handleTagToggle = (code: AnomalyTagCode) => {
    setActiveTagFilter((prev) => (prev === code ? null : code));
    setVisibleCount(20);
  };

  const handleFilterChange = (mode: ListFilterMode) => {
    setListFilter(mode);
    setVisibleCount(20);
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 text-muted">
        <div className="spinner !m-0" />
        <span className="text-sm font-medium">
          역대 당첨번호 이상 패턴을 분석하고 있어요...
        </span>
      </div>
    );
  }

  if (report.totalEpisodes === 0 || !report.latestEpisode) {
    return (
      <div className="p-10 text-center text-sm text-muted">
        표출할 당첨번호 이상 감지 데이터가 존재하지 않습니다.
      </div>
    );
  }

  const latest = report.latestEpisode;
  const latestSeverity = SEVERITY_META[latest.severity];
  const avgGapRounded =
    report.cycleStats.averageGap !== null
      ? Math.round(report.cycleStats.averageGap)
      : null;

  return (
    <div className="flex flex-col gap-6 pb-8 text-main">
      <SEO
        title={TOOL_SEO_BY_PATH['/anomaly-detection'].title}
        description={TOOL_SEO_BY_PATH['/anomaly-detection'].description}
        canonical={TOOL_SEO_BY_PATH['/anomaly-detection'].canonical}
      />

      {/* 1. Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full border border-rose-500/30 bg-rose-500/10 px-2.5 py-0.5 text-[0.7rem] font-bold text-rose-400">
              ANOMALY DETECTION
            </span>
            <span className="inline-flex items-center rounded-full border border-glass-border bg-surface px-2.5 py-0.5 text-[0.7rem] font-medium text-muted">
              역대 {report.totalEpisodes.toLocaleString()}회차 기준 · 고정 이론
              모수 Z-Score
            </span>
          </div>
          <h1 className="m-0 font-display text-2xl font-extrabold tracking-tight text-main sm:text-3xl">
            로또 이상 감지 분석
          </h1>
          <p className="mt-1 text-xs text-muted sm:text-sm">
            초고·초저합계, 번호대 편중, 극단 고저/홀짝, 저AC 및 연번 밀집 등
            통계적 이상 회차의 주기와 경험적 분포를 진단합니다.
          </p>
        </div>
      </div>

      {/* Independent-Trial Disclaimer Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/8 px-4 py-3 text-xs leading-relaxed text-muted">
        <div className="flex items-start gap-2.5">
          <span
            aria-hidden="true"
            className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-amber-400/40 bg-amber-500/15 font-mono text-[0.7rem] font-bold text-amber-400"
          >
            i
          </span>
          <span>
            <strong className="font-bold text-main">독립시행 안내:</strong> 로또
            추첨은 매 회차 독립 시행이며, 아래 주기·경험적 전이율·위험률(95%
            신뢰구간)은 역대 통계 분포를 진단하기 위한 참고 지표입니다.
          </span>
        </div>
        <Link
          to="/guide/anomaly-detection"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-amber-500/30 bg-card/70 px-3 py-1.5 text-xs font-bold text-amber-400 no-underline transition-colors hover:border-amber-400/60 hover:bg-card"
        >
          이상 감지 분석 가이드 보기 →
        </Link>
      </div>

      {/* Section A — Latest Episode Anomaly Spotlight */}
      <section className="bento-card p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center rounded-lg border border-glass-border bg-surface px-2.5 py-1 font-mono text-xs font-extrabold text-primary-cyan">
              제 {latest.episode}회
            </span>
            <h2 className="m-0 font-display text-base font-extrabold text-main sm:text-lg">
              최근 회차 이상 진단
            </h2>
            <span
              className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${latestSeverity.pillClass}`}
            >
              {latestSeverity.label}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSelectedEpisode(latest.winningNumber)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-glass-border bg-surface px-3 py-1.5 text-xs font-bold text-main transition-colors hover:border-primary-cyan/40 hover:bg-surface-hover"
          >
            상세 분석 보기
          </button>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-center">
          {/* Left: Balls + Triggered Tags */}
          <div className="flex flex-col gap-3.5 lg:col-span-7">
            <div className="overflow-x-auto pb-1">
              <LottoBalls numbers={latest.numbers} size="md" />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {latest.tags.length > 0 ? (
                latest.tags.map((code) => {
                  const meta = ANOMALY_TAG_META[code];
                  const detail = latest.tagDetails[code];
                  return (
                    <span
                      key={code}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold ${meta.badgeClass}`}
                    >
                      <span>{meta.label}</span>
                      {detail && (
                        <span className="font-mono opacity-85">· {detail}</span>
                      )}
                    </span>
                  );
                })
              ) : (
                <span className="inline-flex items-center rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-400">
                  감지된 이상 규칙 태그 없음 (균형 분포)
                </span>
              )}
            </div>

            {/* Key Metrics Strip */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-xl border border-glass-border bg-surface/70 px-3 py-2">
                <div className="text-[0.68rem] font-semibold text-muted">
                  총합 (Sum)
                </div>
                <div className="mt-0.5 font-mono text-sm font-extrabold text-main tabular-nums">
                  {latest.metrics.sum}
                </div>
              </div>
              <div className="rounded-xl border border-glass-border bg-surface/70 px-3 py-2">
                <div className="text-[0.68rem] font-semibold text-muted">
                  고저비 (저:고)
                </div>
                <div className="mt-0.5 font-mono text-sm font-extrabold text-main tabular-nums">
                  {latest.metrics.low}:{latest.metrics.high}
                </div>
              </div>
              <div className="rounded-xl border border-glass-border bg-surface/70 px-3 py-2">
                <div className="text-[0.68rem] font-semibold text-muted">
                  홀짝비 (홀:짝)
                </div>
                <div className="mt-0.5 font-mono text-sm font-extrabold text-main tabular-nums">
                  {latest.metrics.odd}:{latest.metrics.even}
                </div>
              </div>
              <div className="rounded-xl border border-glass-border bg-surface/70 px-3 py-2">
                <div className="text-[0.68rem] font-semibold text-muted">
                  복잡도 (AC)
                </div>
                <div className="mt-0.5 font-mono text-sm font-extrabold text-main tabular-nums">
                  {latest.metrics.ac}
                </div>
              </div>
            </div>
          </div>

          {/* Right: Score Gauge + Composite Z */}
          <div className="rounded-2xl border border-glass-border bg-surface/60 p-4 lg:col-span-5">
            <div className="flex items-end justify-between gap-2">
              <div>
                <div className="text-xs font-semibold text-muted">
                  종합 이상 점수
                </div>
                <div className="mt-1 flex items-baseline gap-1 font-mono tabular-nums">
                  <span
                    className={`text-3xl font-extrabold ${latestSeverity.accentText}`}
                  >
                    {latest.anomalyScore}
                  </span>
                  <span className="text-xs font-semibold text-muted">
                    / 100
                  </span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-xs font-semibold text-muted">
                  복합 Z-Score
                </div>
                <div className="mt-1 font-mono text-xl font-extrabold text-main tabular-nums">
                  {latest.compositeZ.toFixed(2)}
                </div>
              </div>
            </div>

            {/* 0~100 Progress Bar */}
            <div className="mt-3.5">
              <div className="relative h-3 w-full overflow-hidden rounded-full bg-card">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${latest.anomalyScore}%`,
                    backgroundColor: latestSeverity.barColor,
                  }}
                />
                {/* Threshold markers at 60 and 75 */}
                <div
                  className="absolute top-0 bottom-0 w-px bg-amber-400/70"
                  style={{ left: '60%' }}
                  title="주의 기준선 (60)"
                />
                <div
                  className="absolute top-0 bottom-0 w-px bg-rose-400/70"
                  style={{ left: '75%' }}
                  title="심각 이상 기준선 (75)"
                />
              </div>
              <div className="mt-1.5 flex justify-between font-mono text-[0.65rem] text-muted">
                <span>0 정상</span>
                <span className="text-amber-400">60 주의</span>
                <span className="text-rose-400">75 심각</span>
                <span>100</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section B — 4 Bento KPI Cards */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        {/* Card 1: Historical Base Rate */}
        <div className="bento-card flex flex-col justify-between !overflow-visible p-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="text-[0.72rem] font-semibold text-muted">
                역대 이상 출현율 (기저율)
              </div>
              <KpiInfoTooltip
                label="역대 이상 출현율 (기저율)"
                description="전체 역대 회차 중 공식 '이상 회차'(규칙 태그 2개 이상 중첩 또는 종합 이탈도 Z ≥ 2.0)로 판정된 비율입니다. 단일 규칙만 충족한 회차는 '주의' 등급으로 별도 집계됩니다."
              />
            </div>
            <div className="mt-1.5 font-mono text-2xl font-extrabold text-primary-cyan tabular-nums">
              {formatPct(report.baseRate, 1)}
            </div>
          </div>
          <div className="mt-3 space-y-1 text-xs text-muted">
            <div>
              공식 이상{' '}
              <span className="font-mono font-bold text-main">
                {report.anomalyCount.toLocaleString()}
              </span>{' '}
              / {report.totalEpisodes.toLocaleString()}회
            </div>
            <div>
              주의(단일 규칙) 회차{' '}
              <span className="font-mono font-bold text-amber-400">
                {report.cautionCount.toLocaleString()}회
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Cycle Stats & Current Gap */}
        <div className="bento-card flex flex-col justify-between !overflow-visible p-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="text-[0.72rem] font-semibold text-muted">
                평균·중앙 주기 &amp; 현재 경과
              </div>
              <KpiInfoTooltip
                label="평균·중앙 주기 & 현재 경과"
                description="이상 회차가 한 번 출현한 뒤 다음 이상 회차가 나오기까지의 평균·중앙·최대 간격(회차)과, 가장 최근 이상 회차 이후 현재 몇 회차가 지났는지 보여줍니다."
              />
            </div>
            <div className="mt-1.5 flex flex-wrap items-baseline gap-2 font-mono tabular-nums">
              <span className="text-2xl font-extrabold text-primary-purple">
                {report.cycleStats.averageGap !== null
                  ? `${report.cycleStats.averageGap}회`
                  : '-'}
              </span>
              <span className="text-xs font-semibold text-muted">
                중앙 {report.cycleStats.medianGap ?? '-'}회 · 최대{' '}
                {report.cycleStats.maxGap ?? '-'}회
              </span>
            </div>
          </div>
          <div className="mt-3 space-y-1 text-xs text-muted">
            <div>
              마지막 이상{' '}
              <span className="font-mono font-bold text-main">
                {report.cycleStats.lastAnomalyEpisode !== null
                  ? `제 ${report.cycleStats.lastAnomalyEpisode}회`
                  : '-'}
              </span>
            </div>
            <div>
              현재 경과{' '}
              <span className="font-mono font-bold text-primary-cyan">
                {report.cycleStats.currentGap !== null
                  ? report.cycleStats.currentGap === 0
                    ? '0회 (직전 회차 이상)'
                    : `${report.cycleStats.currentGap}회 경과`
                  : '-'}
              </span>
            </div>
          </div>
        </div>

        {/* Card 3: Empirical Markov Transition Rate */}
        <div className="bento-card flex flex-col justify-between !overflow-visible p-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="text-[0.72rem] font-semibold text-muted">
                직전 상태 기준 경험적 전이율 (통합 이상)
              </div>
              <KpiInfoTooltip
                label="직전 상태 기준 경험적 전이율"
                description="직전 회차가 '이상'이었을 때와 '정상'이었을 때, 바로 다음 회차에서 이상이 출현한 역대 비율(1차 마르코프 전이율)입니다. 95% CI는 표본 크기를 반영한 Wilson 신뢰구간입니다."
              />
            </div>
            <div className="mt-2.5 space-y-2">
              <div
                className={`rounded-xl border px-3 py-2.5 transition-colors ${
                  report.markov.currentState === 'ANOMALY'
                    ? 'border-rose-500/45 bg-rose-500/10'
                    : 'border-glass-border bg-surface/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-1.5 whitespace-nowrap font-semibold text-main">
                    <span>P(이상 | 직전 이상)</span>
                    {report.markov.currentState === 'ANOMALY' && (
                      <span className="rounded bg-rose-500/15 dark:bg-rose-500/20 px-1.5 py-0.5 text-[0.6rem] font-bold text-rose-700 dark:text-rose-300">
                        현재
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 font-mono text-sm font-extrabold text-rose-400 tabular-nums">
                    {formatPct(report.markov.anomalyToAnomaly.ci.rate, 1)}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-col gap-0.5 font-mono text-[0.68rem] text-muted tabular-nums">
                  <div className="whitespace-nowrap">
                    표본 n=
                    {report.markov.anomalyToAnomaly.total.toLocaleString()} ·
                    출현 {report.markov.anomalyToAnomaly.count.toLocaleString()}
                    회
                  </div>
                  <div className="whitespace-nowrap text-[0.66rem] opacity-85">
                    95% CI {formatCiRange(report.markov.anomalyToAnomaly.ci)}
                  </div>
                </div>
              </div>

              <div
                className={`rounded-xl border px-3 py-2.5 transition-colors ${
                  report.markov.currentState === 'NORMAL'
                    ? 'border-primary-cyan/45 bg-primary-cyan/10'
                    : 'border-glass-border bg-surface/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-1.5 whitespace-nowrap font-semibold text-main">
                    <span>P(이상 | 직전 정상)</span>
                    {report.markov.currentState === 'NORMAL' && (
                      <span className="rounded bg-primary-cyan/20 px-1.5 py-0.5 text-[0.6rem] font-bold text-primary-cyan">
                        현재
                      </span>
                    )}
                  </span>
                  <span className="shrink-0 font-mono text-sm font-extrabold text-primary-cyan tabular-nums">
                    {formatPct(report.markov.normalToAnomaly.ci.rate, 1)}
                  </span>
                </div>
                <div className="mt-1.5 flex flex-col gap-0.5 font-mono text-[0.68rem] text-muted tabular-nums">
                  <div className="whitespace-nowrap">
                    표본 n=
                    {report.markov.normalToAnomaly.total.toLocaleString()} ·
                    출현 {report.markov.normalToAnomaly.count.toLocaleString()}
                    회
                  </div>
                  <div className="whitespace-nowrap text-[0.66rem] opacity-85">
                    95% CI {formatCiRange(report.markov.normalToAnomaly.ci)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Card 4: Empirical Hazard Rate by Elapsed Gap */}
        <div className="bento-card flex flex-col justify-between !overflow-visible p-4">
          <div>
            <div className="flex items-center justify-between gap-2">
              <div className="text-[0.72rem] font-semibold text-muted">
                현재 경과 구간 경험적 위험률 (Hazard)
              </div>
              <KpiInfoTooltip
                label="현재 경과 구간 경험적 위험률"
                description="마지막 이상 회차 이후 현재 경과 구간(예: 0~2회, 3~5회 등)에 도달했을 때, 바로 다음 회차에서 이상이 출현한 역대 경험적 비율입니다. 로또는 독립시행이므로 기저율과 비교해 참고하세요."
              />
            </div>
            {currentHazardBin ? (
              <div className="mt-1.5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-2xl font-extrabold text-amber-400 tabular-nums">
                    {formatPct(currentHazardBin.ci.rate, 1)}
                  </span>
                  <span className="shrink-0 whitespace-nowrap rounded-md border border-amber-500/40 dark:border-amber-500/30 bg-amber-500/12 dark:bg-amber-500/10 px-2 py-0.5 font-mono text-[0.68rem] font-bold text-amber-800 dark:text-amber-300">
                    {currentHazardBin.label} 구간
                  </span>
                </div>
                <div className="mt-1.5 flex flex-col gap-0.5 font-mono text-[0.68rem] text-muted tabular-nums">
                  <span className="whitespace-nowrap">
                    기저율 {formatPct(report.baseRate, 1)} · 표본 n=
                    {currentHazardBin.total.toLocaleString()}
                  </span>
                  <span className="whitespace-nowrap text-[0.66rem] opacity-85">
                    95% CI {formatCiRange(currentHazardBin.ci)}
                  </span>
                </div>
              </div>
            ) : (
              <div className="mt-2 text-xs text-muted">
                경과 구간 데이터가 부족합니다.
              </div>
            )}
          </div>

          {/* Compact Hazard Bins Comparison */}
          <div className="mt-3 space-y-1.5">
            {report.hazardBins.map((bin) => {
              const widthPct = Math.min(100, Math.round(bin.ci.rate * 100 * 3));
              return (
                <div
                  key={bin.label}
                  className="flex items-center gap-2 text-[0.68rem]"
                >
                  <span
                    className={`w-11 shrink-0 font-mono ${
                      bin.isCurrentBin
                        ? 'font-extrabold text-amber-400'
                        : 'text-muted'
                    }`}
                  >
                    {bin.label}
                  </span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface">
                    <div
                      className={`h-full rounded-full ${
                        bin.isCurrentBin ? 'bg-amber-400' : 'bg-primary-cyan/60'
                      }`}
                      style={{ width: `${Math.max(4, widthPct)}%` }}
                    />
                  </div>
                  <span
                    className={`w-10 shrink-0 text-right font-mono tabular-nums ${
                      bin.isCurrentBin
                        ? 'font-extrabold text-amber-400'
                        : 'text-muted'
                    }`}
                  >
                    {formatPct(bin.ci.rate, 1)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section C — 2 Recharts Charts */}
      <section className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Chart 1: Anomaly Score Timeline */}
        <div className="bento-card p-4 sm:p-6 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="m-0 text-base font-bold text-main sm:text-lg">
                종합 이상 점수 타임라인
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                회차별 0~100 이상 점수 추이와 주의(60) · 심각 이상(75) 기준선을
                표시합니다.
              </p>
            </div>
            <div className="inline-flex rounded-xl border border-glass-border bg-surface p-1">
              {([30, 50, 100, 'all'] as const).map((p) => (
                <button
                  key={String(p)}
                  type="button"
                  onClick={() => setPeriod(p)}
                  className={`cursor-pointer rounded-lg border-none px-2.5 py-1 text-xs font-bold transition-all ${
                    period === p
                      ? 'bg-card text-primary-cyan shadow-xs'
                      : 'bg-transparent text-muted hover:text-main'
                  }`}
                >
                  {p === 'all' ? '전체' : `${p}회`}
                </button>
              ))}
            </div>
          </div>

          <div className="h-[260px] w-full sm:h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart
                data={timelineData}
                margin={{ top: 10, right: 12, left: -16, bottom: 5 }}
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
                  minTickGap={24}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 11, fill: 'var(--text-muted, #94a3b8)' }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip content={<TimelineTooltip />} />
                <ReferenceLine
                  y={60}
                  stroke="#f59e0b"
                  strokeDasharray="4 4"
                  strokeOpacity={0.8}
                  label={{
                    value: '주의 60',
                    position: 'insideTopRight',
                    fill: '#f59e0b',
                    fontSize: 10,
                  }}
                />
                <ReferenceLine
                  y={75}
                  stroke="#f43f5e"
                  strokeDasharray="4 4"
                  strokeOpacity={0.85}
                  label={{
                    value: '심각 75',
                    position: 'insideTopRight',
                    fill: '#f43f5e',
                    fontSize: 10,
                  }}
                />
                <Bar
                  dataKey="anomalyScore"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={period === 'all' ? 6 : 16}
                >
                  {timelineData.map((entry) => (
                    <Cell
                      key={entry.episode}
                      fill={SEVERITY_META[entry.severity].barColor}
                      fillOpacity={entry.severity === 'NORMAL' ? 0.5 : 0.85}
                    />
                  ))}
                </Bar>
                <Line
                  type="monotone"
                  dataKey="anomalyScore"
                  stroke="#38bdf8"
                  strokeWidth={period === 'all' ? 1.2 : 1.8}
                  dot={false}
                  activeDot={{ r: 4, fill: '#38bdf8' }}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Gap Histogram */}
        <div className="bento-card p-4 sm:p-6 lg:col-span-5">
          <div className="mb-4">
            <h2 className="m-0 text-base font-bold text-main sm:text-lg">
              이상 회차 출현 주기(간격) 분포
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              공식 이상 회차 간 발생 간격 히스토그램 (평균{' '}
              <span className="font-mono font-bold text-primary-purple">
                {report.cycleStats.averageGap ?? '-'}회
              </span>
              )
            </p>
          </div>

          <div className="h-[260px] w-full sm:h-[300px]">
            {report.cycleStats.gapHistogram.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={report.cycleStats.gapHistogram}
                  margin={{ top: 10, right: 12, left: -18, bottom: 5 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="var(--border-subtle, rgba(148,163,184,0.18))"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="gap"
                    tick={{ fontSize: 11, fill: 'var(--text-muted, #94a3b8)' }}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `${v}회`}
                    minTickGap={16}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: 'var(--text-muted, #94a3b8)' }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip content={<GapTooltip />} />
                  {avgGapRounded !== null && (
                    <ReferenceLine
                      x={avgGapRounded}
                      stroke="#a855f7"
                      strokeDasharray="4 4"
                      strokeWidth={1.8}
                      label={{
                        value: `평균 ${report.cycleStats.averageGap}회`,
                        position: 'top',
                        fill: '#c084fc',
                        fontSize: 10,
                      }}
                    />
                  )}
                  <Bar
                    dataKey="count"
                    fill="#8b5cf6"
                    fillOpacity={0.8}
                    radius={[4, 4, 0, 0]}
                    maxBarSize={22}
                  />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-xs text-muted">
                주기를 계산할 이상 회차 간격 데이터가 부족합니다.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Section D — 7-Tag Cycle Matrix */}
      <section className="bento-card p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="m-0 text-base font-bold text-main sm:text-lg">
              세부 이상 유형별 주기 매트릭스
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              행 또는 카드를 클릭하면 하단 역대 이상 회차 목록을 해당 유형으로
              필터링합니다.
            </p>
          </div>
          {activeTagFilter && (
            <button
              type="button"
              onClick={() => {
                setActiveTagFilter(null);
                setVisibleCount(20);
              }}
              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-primary-cyan/40 bg-primary-cyan/10 px-3 py-1 text-xs font-bold text-primary-cyan transition-colors hover:bg-primary-cyan/20"
            >
              <span>필터 해제: {ANOMALY_TAG_META[activeTagFilter].label}</span>
              <span>✕</span>
            </button>
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-glass-border text-[0.72rem] font-bold text-muted">
                <th className="py-2.5 pr-3">유형명</th>
                <th className="px-3 py-2.5">판정 기준</th>
                <th className="px-3 py-2.5 text-right">이론 출현율</th>
                <th className="px-3 py-2.5 text-right">실제 출현율</th>
                <th className="px-3 py-2.5 text-right">역대 출현</th>
                <th className="px-3 py-2.5 text-right">평균 주기</th>
                <th className="py-2.5 pl-3 text-right">마지막 출현 (경과)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-glass-border/60">
              {report.tagMatrix.map((row) => {
                const meta = ANOMALY_TAG_META[row.code];
                const isSelected = activeTagFilter === row.code;
                const diff = row.actualRate - row.theoreticalRate;
                return (
                  <tr
                    key={row.code}
                    onClick={() => handleTagToggle(row.code)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-primary-cyan/10'
                        : 'hover:bg-surface-hover/60'
                    }`}
                  >
                    <td className="py-3 pr-3">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${meta.badgeClass}`}
                      >
                        {row.label}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-muted">{row.criteria}</td>
                    <td className="px-3 py-3 text-right font-mono text-muted tabular-nums">
                      {row.theoreticalRate.toFixed(1)}%
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-bold tabular-nums">
                      <span className="text-main">
                        {row.actualRate.toFixed(2)}%
                      </span>
                      <span
                        className={`ml-1.5 text-[0.68rem] ${
                          diff > 0
                            ? 'text-rose-400'
                            : diff < 0
                              ? 'text-sky-400'
                              : 'text-muted'
                        }`}
                      >
                        ({diff >= 0 ? '+' : ''}
                        {diff.toFixed(1)}p)
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-bold text-main tabular-nums">
                      {row.count.toLocaleString()}회
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-main tabular-nums">
                      {row.averageCycle !== null
                        ? `${row.averageCycle}회`
                        : '-'}
                    </td>
                    <td className="py-3 pl-3 text-right font-mono tabular-nums">
                      {row.lastEpisode !== null ? (
                        <span>
                          <span className="font-bold text-main">
                            제 {row.lastEpisode}회
                          </span>
                          <span className="ml-1.5 text-muted">
                            ({row.currentGap ?? 0}회 경과)
                          </span>
                        </span>
                      ) : (
                        <span className="text-muted">-</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards */}
        <div className="grid grid-cols-1 gap-2.5 md:hidden">
          {report.tagMatrix.map((row) => {
            const meta = ANOMALY_TAG_META[row.code];
            const isSelected = activeTagFilter === row.code;
            return (
              <button
                key={row.code}
                type="button"
                onClick={() => handleTagToggle(row.code)}
                className={`w-full cursor-pointer rounded-2xl border p-3.5 text-left transition-colors ${
                  isSelected
                    ? 'border-primary-cyan/50 bg-primary-cyan/10'
                    : 'border-glass-border bg-surface/60 hover:bg-surface-hover/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold ${meta.badgeClass}`}
                  >
                    {row.label}
                  </span>
                  <span className="font-mono text-xs font-bold text-main tabular-nums">
                    {row.count}회 · 평균 {row.averageCycle ?? '-'}회
                  </span>
                </div>
                <div className="mt-1.5 text-xs text-muted">{row.criteria}</div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-glass-border/50 pt-2 font-mono text-[0.7rem] text-muted tabular-nums">
                  <span>
                    이론 {row.theoreticalRate.toFixed(1)}% · 실제{' '}
                    <strong className="text-main">
                      {row.actualRate.toFixed(2)}%
                    </strong>
                  </span>
                  <span>
                    {row.lastEpisode !== null
                      ? `제 ${row.lastEpisode}회 (${row.currentGap ?? 0}회 경과)`
                      : '-'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section E — Historical Anomaly Episodes List + Detail Modal */}
      <section className="bento-card p-4 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="m-0 text-base font-bold text-main sm:text-lg">
              역대 이상 회차 목록
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              총{' '}
              <span className="font-mono font-bold text-primary-cyan">
                {filteredEpisodes.length.toLocaleString()}
              </span>
              건 · 회차를 클릭하면 상세 당첨 분석 리포트를 확인할 수 있습니다.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { mode: 'OFFICIAL', label: '공식 이상' },
                { mode: 'EXTREME', label: '심각 이상' },
                { mode: 'INCLUDE_CAUTION', label: '주의 포함' },
              ] as const
            ).map(({ mode, label }) => (
              <button
                key={mode}
                type="button"
                onClick={() => handleFilterChange(mode)}
                className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
                  listFilter === mode
                    ? 'border-primary-cyan/50 bg-primary-cyan/15 text-primary-cyan'
                    : 'border-glass-border bg-surface text-muted hover:text-main'
                }`}
              >
                {label}
              </button>
            ))}

            {activeTagFilter && (
              <button
                type="button"
                onClick={() => {
                  setActiveTagFilter(null);
                  setVisibleCount(20);
                }}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-rose-500/40 bg-rose-500/12 dark:bg-rose-500/15 px-3 py-1 text-xs font-bold text-rose-700 dark:text-rose-300 transition-colors hover:bg-rose-500/20 dark:hover:bg-rose-500/25"
              >
                <span>{ANOMALY_TAG_META[activeTagFilter].shortLabel}</span>
                <span>✕</span>
              </button>
            )}
          </div>
        </div>

        {visibleEpisodes.length === 0 ? (
          <div className="rounded-2xl border border-glass-border bg-surface/50 py-10 text-center text-sm text-muted">
            선택한 조건에 해당하는 이상 회차가 없습니다.
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {visibleEpisodes.map((ep) => {
              const sev = SEVERITY_META[ep.severity];
              return (
                <button
                  key={ep.episode}
                  type="button"
                  onClick={() => setSelectedEpisode(ep.winningNumber)}
                  className="flex w-full cursor-pointer flex-col gap-3 rounded-2xl border border-glass-border bg-surface/50 p-3.5 text-left transition-all hover:border-primary-cyan/40 hover:bg-surface-hover/70 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex flex-col gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-sm font-extrabold text-main">
                        제 {ep.episode}회
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[0.68rem] font-bold ${sev.pillClass}`}
                      >
                        {sev.label}
                      </span>
                      <span className="font-mono text-xs text-muted tabular-nums">
                        점수{' '}
                        <strong className={sev.accentText}>
                          {ep.anomalyScore}
                        </strong>{' '}
                        · Z {ep.compositeZ.toFixed(2)}
                      </span>
                    </div>

                    <div className="overflow-x-auto">
                      <LottoBalls
                        numbers={ep.numbers}
                        size="sm"
                        disableTooltip
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 sm:max-w-[320px] sm:justify-end">
                    {ep.tags.map((code) => {
                      const meta = ANOMALY_TAG_META[code];
                      const detail = ep.tagDetails[code];
                      return (
                        <span
                          key={code}
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[0.68rem] font-bold ${meta.badgeClass}`}
                        >
                          <span>{meta.shortLabel}</span>
                          {detail && (
                            <span className="font-mono opacity-85">
                              {detail}
                            </span>
                          )}
                        </span>
                      );
                    })}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {visibleCount < filteredEpisodes.length && (
          <div className="mt-4 text-center">
            <button
              type="button"
              onClick={() => setVisibleCount((prev) => prev + 20)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-glass-border bg-surface px-5 py-2 text-xs font-bold text-main transition-colors hover:border-primary-cyan/40 hover:bg-surface-hover"
            >
              <span>
                더 보기 ({visibleEpisodes.length} / {filteredEpisodes.length})
              </span>
            </button>
          </div>
        )}
      </section>

      {/* Episode Detail Portal Modal (matches Search.tsx) */}
      {selectedEpisode &&
        createPortal(
          <div
            className="admin-modal-overlay"
            onClick={() => setSelectedEpisode(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[90vh] w-[95%] max-w-[800px] flex-col overflow-hidden rounded-3xl border border-glass-border bg-modal shadow-2xl sm:w-[90%]"
            >
              <div className="flex items-center justify-between border-b border-glass-border px-6 py-4">
                <div>
                  <h2 className="font-display text-lg font-extrabold text-main">
                    제 {selectedEpisode.episode}회 당첨 결과 상세 분석
                  </h2>
                  <p className="text-xs text-muted">
                    당첨 번호 조합 및 통계 데이터를 바탕으로 분석한
                    리포트입니다.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedEpisode(null)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-none bg-surface text-dim transition-colors hover:bg-surface-hover hover:text-main"
                >
                  ✕
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-3.5 sm:p-6">
                <LottoAnalysisCard
                  numbers={selectedEpisode.numbers}
                  analysis={selectedEpisode.analysis}
                />
              </div>

              <div className="border-t border-glass-border bg-surface/50 px-6 py-4">
                <button
                  type="button"
                  className="btn-submit w-full py-2.5"
                  onClick={() => setSelectedEpisode(null)}
                >
                  확인
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
      <ToolSeoGuide routePath="/anomaly-detection" />
    </div>
  );
}

export default AnomalyDetection;
