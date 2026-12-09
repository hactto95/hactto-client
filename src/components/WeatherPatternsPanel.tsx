import React, { useEffect, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
} from 'recharts';
import { useApp } from '../context/AppContext';
import { API_BASE_URL } from '../utils';
import { LottoBalls } from './LottoBall';

type WeatherBucketKey = 'ALL' | 'CLEAR' | 'CLOUDY' | 'RAIN' | 'SNOW';
type SeasonBucketKey = 'SPRING' | 'SUMMER' | 'AUTUMN' | 'WINTER';

interface BallFrequencyStat {
  ball: number;
  count: number;
  rate: number;
}

interface WeatherPatternBucket {
  key: string;
  label: string;
  sampleCount: number;
  topNumbers: BallFrequencyStat[];
  coldNumbers: BallFrequencyStat[];
  avgSum: number;
  avgOddCount: number;
  avgLowCount: number;
  decadeDistribution: Array<{
    range: string;
    avgCount: number;
    pct: number;
  }>;
}

interface WeatherPatternsResponse {
  totalWeatherEpisodes: number;
  latestWeather: {
    episode: number;
    drawDate: string;
    condition: 'CLEAR' | 'CLOUDY' | 'RAIN' | 'SNOW';
    avgTemp: number;
    precipitation: number;
  } | null;
  byCondition: Record<WeatherBucketKey, WeatherPatternBucket>;
  bySeason: Record<SeasonBucketKey, WeatherPatternBucket>;
}

const WEATHER_OPTIONS: Array<{ key: WeatherBucketKey; label: string }> = [
  { key: 'ALL', label: '전체' },
  { key: 'CLEAR', label: '맑음' },
  { key: 'CLOUDY', label: '흐림 · 구름' },
  { key: 'RAIN', label: '비' },
  { key: 'SNOW', label: '눈' },
];

const SEASON_OPTIONS: Array<{ key: SeasonBucketKey; label: string }> = [
  { key: 'SPRING', label: '봄 (3~5월)' },
  { key: 'SUMMER', label: '여름 (6~8월)' },
  { key: 'AUTUMN', label: '가을 (9~11월)' },
  { key: 'WINTER', label: '겨울 (12~2월)' },
];

const DECADE_COLORS = ['#f59e0b', '#3b82f6', '#f43f5e', '#94a3b8', '#10b981'];

const CONDITION_KO: Record<'CLEAR' | 'CLOUDY' | 'RAIN' | 'SNOW', string> = {
  CLEAR: '맑음',
  CLOUDY: '흐림 · 구름',
  RAIN: '비',
  SNOW: '눈',
};

function WeatherIcon({ type }: { type: WeatherBucketKey }) {
  if (type === 'CLEAR') {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2" />
        <path d="M12 20v2" />
        <path d="m4.93 4.93 1.41 1.41" />
        <path d="m17.66 17.66 1.41 1.41" />
        <path d="M2 12h2" />
        <path d="M20 12h2" />
        <path d="m6.34 17.66-1.41 1.41" />
        <path d="m19.07 4.93-1.41 1.41" />
      </svg>
    );
  }
  if (type === 'CLOUDY') {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z" />
      </svg>
    );
  }
  if (type === 'RAIN') {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
        <path d="M16 14v6" />
        <path d="M8 14v6" />
        <path d="M12 16v6" />
      </svg>
    );
  }
  if (type === 'SNOW') {
    return (
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
        <path d="M8 15h.01" />
        <path d="M8 19h.01" />
        <path d="M12 17h.01" />
        <path d="M12 21h.01" />
        <path d="M16 15h.01" />
        <path d="M16 19h.01" />
      </svg>
    );
  }
  return (
    <svg
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M2 12h20" />
      <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
    </svg>
  );
}

export const WeatherPatternsPanel: React.FC = () => {
  const { appendAuth } = useApp();
  const [data, setData] = useState<WeatherPatternsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dimension, setDimension] = useState<'CONDITION' | 'SEASON'>(
    'CONDITION',
  );
  const [selectedCondition, setSelectedCondition] =
    useState<WeatherBucketKey>('CLEAR');
  const [selectedSeason, setSelectedSeason] =
    useState<SeasonBucketKey>('WINTER');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(
          appendAuth(`${API_BASE_URL}/Analysis/weather-patterns`),
        );
        if (!res.ok)
          throw new Error('날씨·계절 패턴 데이터를 불러오지 못했습니다.');
        const json = await res.json();
        const payload = (json?.data || json) as WeatherPatternsResponse;
        if (!cancelled) {
          setData(payload);
          if (payload?.latestWeather?.condition) {
            setSelectedCondition(payload.latestWeather.condition);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error
              ? err.message
              : '날씨·계절 패턴 데이터를 불러오지 못했습니다.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [appendAuth]);

  if (loading) {
    return (
      <div className="bento-card flex flex-col items-center justify-center py-20 text-muted">
        <div className="spinner !m-0 mb-3" />
        <p className="text-sm">기상청 추첨일 데이터를 분석하고 있어요...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bento-card py-16 text-center text-sm text-error">
        {error || '날씨 데이터가 아직 적재되지 않았습니다.'}
      </div>
    );
  }

  const activeBucket =
    dimension === 'CONDITION'
      ? data.byCondition[selectedCondition]
      : data.bySeason[selectedSeason];

  return (
    <div className="flex flex-col gap-5">
      {/* Header & Filter Controls */}
      <div className="bento-card p-5 sm:p-6 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-primary-cyan/12 px-2.5 py-0.5 text-[0.7rem] font-bold text-primary-cyan">
                기상청 ASOS 추첨일 데이터 연동 ({data.totalWeatherEpisodes}회차)
              </span>
              {data.latestWeather && (
                <span className="rounded-full bg-surface border border-glass-border px-2.5 py-0.5 text-[0.7rem] font-semibold text-muted">
                  최근 제 {data.latestWeather.episode}회 (
                  {data.latestWeather.drawDate}):{' '}
                  {CONDITION_KO[data.latestWeather.condition]} ·{' '}
                  {data.latestWeather.avgTemp.toFixed(1)}°C
                </span>
              )}
            </div>
            <h2 className="m-0 mt-2 text-lg sm:text-xl font-extrabold text-main">
              추첨일 날씨 · 계절별 당첨번호 패턴 인사이트
            </h2>
          </div>

          <div className="inline-flex rounded-xl border border-glass-border bg-surface p-1">
            <button
              type="button"
              onClick={() => setDimension('CONDITION')}
              className={`cursor-pointer rounded-lg border-none px-3 py-1.5 text-xs font-bold transition-all ${
                dimension === 'CONDITION'
                  ? 'bg-primary-cyan text-white'
                  : 'bg-transparent text-muted hover:text-main'
              }`}
            >
              날씨별 보기
            </button>
            <button
              type="button"
              onClick={() => setDimension('SEASON')}
              className={`cursor-pointer rounded-lg border-none px-3 py-1.5 text-xs font-bold transition-all ${
                dimension === 'SEASON'
                  ? 'bg-primary-purple text-white'
                  : 'bg-transparent text-muted hover:text-main'
              }`}
            >
              계절별 보기
            </button>
          </div>
        </div>

        {/* Filter Chips */}
        <div className="flex flex-wrap items-center gap-2">
          {dimension === 'CONDITION'
            ? WEATHER_OPTIONS.map((opt) => {
                const count = data.byCondition[opt.key].sampleCount;
                const active = selectedCondition === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSelectedCondition(opt.key)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                      active
                        ? 'border-primary-cyan bg-primary-cyan/15 text-primary-cyan'
                        : 'border-glass-border bg-surface text-muted hover:text-main'
                    }`}
                  >
                    <WeatherIcon type={opt.key} />
                    <span>{opt.label}</span>
                    <span className="opacity-75">({count})</span>
                  </button>
                );
              })
            : SEASON_OPTIONS.map((opt) => {
                const count = data.bySeason[opt.key].sampleCount;
                const active = selectedSeason === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setSelectedSeason(opt.key)}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-all ${
                      active
                        ? 'border-primary-purple bg-primary-purple/15 text-primary-purple'
                        : 'border-glass-border bg-surface text-muted hover:text-main'
                    }`}
                  >
                    <span>{opt.label}</span>
                    <span className="opacity-75">({count})</span>
                  </button>
                );
              })}
        </div>
      </div>

      {/* KPI & Top/Cold Numbers */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Top & Cold Balls (7 cols) */}
        <div className="bento-card p-5 sm:p-6 lg:col-span-7 flex flex-col gap-5">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="m-0 text-sm sm:text-base font-extrabold text-main">
                {activeBucket.label} 최다 출현 TOP 6
              </h3>
              <span className="text-xs font-bold text-primary-cyan">
                표본 {activeBucket.sampleCount}회차 기준
              </span>
            </div>
            <div className="rounded-2xl border border-glass-border bg-surface/70 p-4">
              <LottoBalls
                numbers={activeBucket.topNumbers.map((x) => x.ball)}
              />
              <div className="mt-3 grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
                {activeBucket.topNumbers.map((x) => (
                  <div
                    key={x.ball}
                    className="rounded-lg bg-card border border-glass-border py-1.5 px-1"
                  >
                    <div className="text-[0.7rem] font-extrabold text-main">
                      {x.ball}번
                    </div>
                    <div className="text-[0.65rem] text-primary-cyan font-bold">
                      {x.count}회 ({x.rate}%)
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div>
            <h3 className="m-0 mb-3 text-sm sm:text-base font-extrabold text-main">
              {activeBucket.label} 최소 출현 TOP 6
            </h3>
            <div className="rounded-2xl border border-glass-border bg-surface/70 p-4">
              <LottoBalls
                numbers={activeBucket.coldNumbers.map((x) => x.ball)}
              />
              <div className="mt-3 grid grid-cols-3 sm:grid-cols-6 gap-2 text-center">
                {activeBucket.coldNumbers.map((x) => (
                  <div
                    key={x.ball}
                    className="rounded-lg bg-card border border-glass-border py-1.5 px-1"
                  >
                    <div className="text-[0.7rem] font-extrabold text-main">
                      {x.ball}번
                    </div>
                    <div className="text-[0.65rem] text-muted font-bold">
                      {x.count}회 ({x.rate}%)
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Summary KPIs + Decade Bar Chart (5 cols) */}
        <div className="bento-card p-5 sm:p-6 lg:col-span-5 flex flex-col justify-between gap-4">
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-glass-border bg-surface p-3 text-center">
              <div className="text-[0.68rem] font-semibold text-dim">
                평균 합계
              </div>
              <div className="mt-1 font-display text-lg font-extrabold text-main tabular-nums">
                {activeBucket.avgSum}
              </div>
            </div>
            <div className="rounded-xl border border-glass-border bg-surface p-3 text-center">
              <div className="text-[0.68rem] font-semibold text-dim">
                평균 홀수
              </div>
              <div className="mt-1 font-display text-lg font-extrabold text-primary-cyan tabular-nums">
                {activeBucket.avgOddCount}개
              </div>
            </div>
            <div className="rounded-xl border border-glass-border bg-surface p-3 text-center">
              <div className="text-[0.68rem] font-semibold text-dim">
                평균 저번호
              </div>
              <div className="mt-1 font-display text-lg font-extrabold text-primary-purple tabular-nums">
                {activeBucket.avgLowCount}개
              </div>
            </div>
          </div>

          <div>
            <h3 className="m-0 mb-2 text-sm font-extrabold text-main">
              번호대별 평균 출현 비율 (%)
            </h3>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={activeBucket.decadeDistribution}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(148,163,184,0.18)"
                  />
                  <XAxis dataKey="range" stroke="#94a3b8" fontSize={11} />
                  <YAxis stroke="#94a3b8" fontSize={11} unit="%" />
                  <Tooltip
                    formatter={(value) => [`${String(value)}%`, '출현 비율']}
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid rgba(255,255,255,0.12)',
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                  <Bar dataKey="pct" radius={[8, 8, 0, 0]}>
                    {activeBucket.decadeDistribution.map((entry, idx) => (
                      <Cell
                        key={entry.range}
                        fill={DECADE_COLORS[idx % DECADE_COLORS.length]}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <p className="m-0 rounded-xl bg-surface/70 px-3 py-2 text-[0.7rem] leading-relaxed text-dim">
            ※ 본 데이터는 기상청 서울(108) 지점 추첨일 관측 기록과 과거
            당첨번호를 교차 집계한 통계적 흥미 콘텐츠이며, 미래 당첨 확률을
            보장하지 않습니다.
          </p>
        </div>
      </div>
    </div>
  );
};
