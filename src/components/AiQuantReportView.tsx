import {
  type DeltaDirection,
  type MetricDelta,
  type QuantAnalysisMetadata,
  getLottoBallColorClass,
} from '../types/aiPostMetadata';

interface AiQuantReportViewProps {
  metadata: QuantAnalysisMetadata;
}

function getDeltaStyle(dir: DeltaDirection): {
  text: string;
  badge: string;
  arrow: string;
} {
  if (dir === 'up') {
    return {
      text: 'text-red-500',
      badge: 'bg-red-500/10 text-red-500 border-red-500/30',
      arrow: '▲',
    };
  }
  if (dir === 'down') {
    return {
      text: 'text-blue-500',
      badge: 'bg-blue-500/10 text-blue-500 border-blue-500/30',
      arrow: '▼',
    };
  }
  return {
    text: 'text-dim',
    badge: 'bg-surface text-dim border-glass-border',
    arrow: '−',
  };
}

function formatSigned(val: number): string {
  if (val > 0) return `+${val}`;
  return `${val}`;
}

function KpiCard({
  label,
  valueText,
  delta,
  subLabel,
}: {
  label: string;
  valueText: string;
  delta: MetricDelta;
  subLabel?: string;
}) {
  const prevStyle = getDeltaStyle(delta.directionFromPrevious);
  const avgStyle = getDeltaStyle(delta.directionFromAvg);

  return (
    <div className="p-2.5 sm:p-3.5 rounded-xl bg-surface/80 border border-glass-border flex flex-col gap-1.5 text-left min-w-0">
      <div className="flex flex-wrap items-center justify-between gap-1">
        <span className="text-xs text-muted font-medium leading-tight">
          {label}
        </span>
        <span
          className={`px-1.5 py-0.5 rounded text-[0.7rem] font-bold border whitespace-nowrap shrink-0 ${prevStyle.badge}`}
        >
          {prevStyle.arrow} {formatSigned(delta.diffFromPrevious)}
        </span>
      </div>
      <div className="text-lg font-extrabold text-main leading-tight">
        {valueText}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-1 text-[0.72rem] text-muted">
        <span className="whitespace-nowrap shrink-0">
          역대 평균 {delta.allTimeAvg}
        </span>
        <span
          className={`font-semibold whitespace-nowrap shrink-0 ${avgStyle.text}`}
        >
          {avgStyle.arrow} {formatSigned(delta.diffFromAvg)}
        </span>
      </div>
      {subLabel && (
        <div className="text-[0.72rem] text-muted border-t border-glass-border pt-1 mt-0.5">
          {subLabel}
        </div>
      )}
    </div>
  );
}

export function AiQuantReportView({ metadata }: AiQuantReportViewProps) {
  const {
    round,
    nextRound,
    totalRoundsAnalyzed,
    winningNumbers,
    bonusNumber,
    metrics,
    sections,
    recentTrend,
    nextRoundForecast,
  } = metadata;

  // SVG Trend chart dimensions
  const svgW = 520;
  const svgH = 160;
  const padL = 34;
  const padR = 16;
  const padT = 18;
  const padB = 26;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const acValues = recentTrend.map((t) => t.ac);
  const acMin = Math.min(4, ...acValues, metrics.ac.allTimeAvg);
  const acMax = Math.max(10, ...acValues, metrics.ac.allTimeAvg);
  const acRange = acMax - acMin || 1;

  const sumValues = recentTrend.map((t) => t.sum);
  const sumMin = Math.min(80, ...sumValues, metrics.sum.allTimeAvg) - 5;
  const sumMax = Math.max(190, ...sumValues, metrics.sum.allTimeAvg) + 5;
  const sumRange = sumMax - sumMin || 1;

  const xPos = (idx: number) =>
    recentTrend.length <= 1
      ? padL + plotW / 2
      : padL + (idx / (recentTrend.length - 1)) * plotW;

  const acY = (v: number) => padT + plotH - ((v - acMin) / acRange) * plotH;
  const sumY = (v: number) => padT + plotH - ((v - sumMin) / sumRange) * plotH;

  const acPolyline = recentTrend
    .map((t, i) => `${xPos(i)},${acY(t.ac)}`)
    .join(' ');
  const sumPolyline = recentTrend
    .map((t, i) => `${xPos(i)},${sumY(t.sum)}`)
    .join(' ');

  const maxSectionVal = Math.max(
    3,
    ...sections.map((s) => Math.max(s.currentCount, s.allTimeAvg)),
  );

  return (
    <div className="mb-6 flex flex-col gap-4 text-left">
      {/* 1. Winning Numbers Header Banner */}
      <div className="p-3.5 sm:p-4 rounded-2xl bg-primary-cyan/5 border border-primary-cyan/25 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-xs sm:text-sm font-bold bg-primary-cyan/20 text-primary-cyan border border-primary-cyan/30 whitespace-nowrap shrink-0">
              제 {round}회 정량 분석 리포트
            </span>
            <span className="text-xs text-muted whitespace-nowrap shrink-0">
              누적 {totalRoundsAnalyzed.toLocaleString()}회차 실측 기반
            </span>
          </div>
          <div className="text-xs text-muted">
            <span className="text-red-500 font-semibold">빨간색(▲)</span> 상승 ·{' '}
            <span className="text-blue-500 font-semibold">파란색(▼)</span> 하락
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 flex-nowrap">
          {winningNumbers.map((num) => (
            <span
              key={num}
              className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full inline-flex items-center justify-center font-extrabold text-xs shadow-sm shrink-0 ${getLottoBallColorClass(num)}`}
            >
              {num}
            </span>
          ))}
          <span className="text-muted text-xs mx-0.5 shrink-0">+</span>
          <span
            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full inline-flex items-center justify-center font-extrabold text-xs opacity-85 ring-1 ring-glass-border shrink-0 ${getLottoBallColorClass(bonusNumber)}`}
          >
            {bonusNumber}
          </span>
        </div>
      </div>

      {/* 2. KPI Delta Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5">
        <KpiCard
          label="AC값 (산술 복잡도)"
          valueText={`${metrics.ac.current}`}
          delta={metrics.ac}
          subLabel={`직전 ${metrics.ac.previous}`}
        />
        <KpiCard
          label="번호 총합"
          valueText={`${metrics.sum.current}`}
          delta={metrics.sum}
          subLabel={`Z-score ${metrics.sum.zScore > 0 ? `+${metrics.sum.zScore}` : metrics.sum.zScore}`}
        />
        <KpiCard
          label="홀수 : 짝수"
          valueText={`${metrics.oddCount.current} : ${6 - metrics.oddCount.current}`}
          delta={metrics.oddCount}
          subLabel={`직전 ${metrics.oddCount.previous}:${6 - metrics.oddCount.previous}`}
        />
        <KpiCard
          label="고번호 (23~45)"
          valueText={`${metrics.highCount.current}개`}
          delta={metrics.highCount}
          subLabel={`저번호 ${6 - metrics.highCount.current}개`}
        />
        <KpiCard
          label="끝수 합"
          valueText={`${metrics.sumLastDigits.current}`}
          delta={metrics.sumLastDigits}
          subLabel={`직전 ${metrics.sumLastDigits.previous}`}
        />
        <KpiCard
          label="연속번호 쌍"
          valueText={`${metrics.consecutive.current}쌍`}
          delta={metrics.consecutive}
          subLabel={`직전 ${metrics.consecutive.previous}쌍`}
        />
      </div>

      {/* 3. Custom SVG Trend Charts (AC & Sum) */}
      {recentTrend.length > 1 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {/* AC Trend Line Chart */}
          <div className="p-3.5 rounded-xl bg-surface/70 border border-glass-border">
            <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
              <span className="text-xs font-bold text-main whitespace-nowrap shrink-0">
                최근 {recentTrend.length}회차 AC 추이
              </span>
              <span className="text-xs text-muted whitespace-nowrap shrink-0">
                점선: 역대 평균 ({metrics.ac.allTimeAvg})
              </span>
            </div>
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-auto overflow-visible"
              role="img"
              aria-label="최근 10회차 AC 추이 차트"
            >
              <line
                x1={padL}
                x2={svgW - padR}
                y1={acY(metrics.ac.allTimeAvg)}
                y2={acY(metrics.ac.allTimeAvg)}
                stroke="currentColor"
                strokeOpacity="0.35"
                strokeDasharray="4 4"
              />
              <polyline
                fill="none"
                stroke="#00f0ff"
                strokeWidth="2.5"
                points={acPolyline}
              />
              {recentTrend.map((pt, idx) => {
                const isUp = pt.ac > metrics.ac.allTimeAvg;
                const isDown = pt.ac < metrics.ac.allTimeAvg;
                const fill = isUp ? '#ef4444' : isDown ? '#3b82f6' : '#94a3b8';
                return (
                  <g key={pt.episode}>
                    <circle
                      cx={xPos(idx)}
                      cy={acY(pt.ac)}
                      r={idx === recentTrend.length - 1 ? 5.5 : 4}
                      fill={fill}
                    />
                    <text
                      x={xPos(idx)}
                      y={acY(pt.ac) - 9}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill={fill}
                    >
                      {pt.ac}
                    </text>
                    <text
                      x={xPos(idx)}
                      y={svgH - 6}
                      textAnchor="middle"
                      fontSize="9"
                      fill="currentColor"
                      opacity="0.6"
                    >
                      {pt.episode}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Sum Trend Line Chart */}
          <div className="p-3.5 rounded-xl bg-surface/70 border border-glass-border">
            <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2">
              <span className="text-xs font-bold text-main whitespace-nowrap shrink-0">
                최근 {recentTrend.length}회차 총합 추이
              </span>
              <span className="text-xs text-muted whitespace-nowrap shrink-0">
                점선: 역대 평균 ({metrics.sum.allTimeAvg})
              </span>
            </div>
            <svg
              viewBox={`0 0 ${svgW} ${svgH}`}
              className="w-full h-auto overflow-visible"
              role="img"
              aria-label="최근 10회차 번호 총합 추이 차트"
            >
              <line
                x1={padL}
                x2={svgW - padR}
                y1={sumY(metrics.sum.allTimeAvg)}
                y2={sumY(metrics.sum.allTimeAvg)}
                stroke="currentColor"
                strokeOpacity="0.35"
                strokeDasharray="4 4"
              />
              <polyline
                fill="none"
                stroke="#a855f7"
                strokeWidth="2.5"
                points={sumPolyline}
              />
              {recentTrend.map((pt, idx) => {
                const isUp = pt.sum > metrics.sum.allTimeAvg;
                const isDown = pt.sum < metrics.sum.allTimeAvg;
                const fill = isUp ? '#ef4444' : isDown ? '#3b82f6' : '#94a3b8';
                return (
                  <g key={pt.episode}>
                    <circle
                      cx={xPos(idx)}
                      cy={sumY(pt.sum)}
                      r={idx === recentTrend.length - 1 ? 5.5 : 4}
                      fill={fill}
                    />
                    <text
                      x={xPos(idx)}
                      y={sumY(pt.sum) - 9}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill={fill}
                    >
                      {pt.sum}
                    </text>
                    <text
                      x={xPos(idx)}
                      y={svgH - 6}
                      textAnchor="middle"
                      fontSize="9"
                      fill="currentColor"
                      opacity="0.6"
                    >
                      {pt.episode}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      )}

      {/* 4. Odd/Even Stacked Flow & 5-Section Distribution */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {/* Odd/Even Stacked Bar Chart */}
        <div className="p-3.5 rounded-xl bg-surface/70 border border-glass-border">
          <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2.5">
            <span className="text-xs font-bold text-main whitespace-nowrap shrink-0">
              최근 {recentTrend.length}회차 홀짝 비율 흐름
            </span>
            <div className="flex items-center gap-2 text-xs shrink-0">
              <span className="inline-flex items-center gap-1 text-red-400 whitespace-nowrap shrink-0">
                <span className="w-2 h-2 rounded-sm bg-red-500/80 inline-block" />
                홀수
              </span>
              <span className="inline-flex items-center gap-1 text-blue-400 whitespace-nowrap shrink-0">
                <span className="w-2 h-2 rounded-sm bg-blue-500/80 inline-block" />
                짝수
              </span>
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            {recentTrend.map((pt) => {
              const oddPct = (pt.odd / 6) * 100;
              const evenPct = (pt.even / 6) * 100;
              return (
                <div
                  key={pt.episode}
                  className="flex items-center gap-2 text-[0.7rem]"
                >
                  <span className="w-11 text-dim shrink-0">{pt.episode}회</span>
                  <div className="flex-1 h-4 rounded-md overflow-hidden flex bg-bg/60 border border-glass-border">
                    {pt.odd > 0 && (
                      <div
                        style={{ width: `${oddPct}%` }}
                        className="bg-red-500/75 text-white text-[0.62rem] font-bold flex items-center justify-center"
                      >
                        {pt.odd}
                      </div>
                    )}
                    {pt.even > 0 && (
                      <div
                        style={{ width: `${evenPct}%` }}
                        className="bg-blue-500/75 text-white text-[0.62rem] font-bold flex items-center justify-center"
                      >
                        {pt.even}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 5-Section Current vs All-Time Avg Comparison */}
        <div className="p-3.5 rounded-xl bg-surface/70 border border-glass-border">
          <div className="flex flex-wrap items-center justify-between gap-1.5 mb-2.5">
            <span className="text-xs font-bold text-main whitespace-nowrap shrink-0">
              구간별 출현 수 vs 역대 평균
            </span>
            <span className="text-xs text-muted whitespace-nowrap shrink-0">
              초과(빨강) / 미달(파랑)
            </span>
          </div>
          <div className="flex flex-col gap-2.5">
            {sections.map((sec) => {
              const st = getDeltaStyle(sec.direction);
              const curW = Math.min(
                100,
                (sec.currentCount / maxSectionVal) * 100,
              );
              const avgW = Math.min(
                100,
                (sec.allTimeAvg / maxSectionVal) * 100,
              );
              const barColor =
                sec.direction === 'up'
                  ? 'bg-red-500/80'
                  : sec.direction === 'down'
                    ? 'bg-blue-500/80'
                    : 'bg-slate-400/70';

              return (
                <div key={sec.label} className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center justify-between gap-1 text-xs">
                    <span className="font-semibold text-main whitespace-nowrap shrink-0">
                      {sec.label}
                    </span>
                    <span className="flex items-center gap-1.5 whitespace-nowrap shrink-0">
                      <span className="text-muted">평균 {sec.allTimeAvg}</span>
                      <span className={`font-bold ${st.text}`}>
                        이번 주 {sec.currentCount} ({st.arrow}{' '}
                        {formatSigned(sec.diffFromAvg)})
                      </span>
                    </span>
                  </div>
                  <div className="relative h-3 rounded-full bg-bg/60 border border-glass-border overflow-hidden">
                    <div
                      style={{ width: `${curW}%` }}
                      className={`h-full rounded-full ${barColor} transition-all`}
                    />
                    <div
                      style={{ left: `${avgW}%` }}
                      className="absolute top-0 bottom-0 w-0.5 bg-white/80"
                      title={`역대 평균 ${sec.allTimeAvg}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 5. Next Round Mathematical Forecast Card */}
      <div className="p-4 rounded-2xl bg-primary-purple/10 border border-primary-purple/30 flex flex-col gap-2.5">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="text-xs font-extrabold text-primary-purple">
            제 {nextRound}회 평균 회귀 기반 정량 예측 범위
          </span>
          <span className="text-[0.68rem] text-dim">
            최근 10회 편차 + 역대 평균 회귀 산출
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <div className="p-2.5 rounded-xl bg-bg/60 border border-glass-border">
            <div className="text-[0.68rem] text-dim">목표 AC 범위</div>
            <div className="font-bold text-main mt-0.5">
              {nextRoundForecast.targetAcRange[0]} ~{' '}
              {nextRoundForecast.targetAcRange[1]}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-bg/60 border border-glass-border">
            <div className="text-[0.68rem] text-dim">목표 총합 범위</div>
            <div className="font-bold text-main mt-0.5">
              {nextRoundForecast.targetSumRange[0]} ~{' '}
              {nextRoundForecast.targetSumRange[1]}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-bg/60 border border-glass-border">
            <div className="text-[0.68rem] text-dim">유력 홀짝 비율</div>
            <div className="font-bold text-main mt-0.5">
              {nextRoundForecast.recommendedOddEven.join(' / ')}
            </div>
          </div>
          <div className="p-2.5 rounded-xl bg-bg/60 border border-glass-border">
            <div className="text-[0.68rem] text-dim">주목 반등 / 과열 구간</div>
            <div className="mt-0.5 flex flex-wrap gap-1">
              {nextRoundForecast.underrepresentedSections.map((s) => (
                <span
                  key={`u-${s}`}
                  className="text-[0.68rem] font-bold text-blue-400"
                >
                  ▼{s}
                </span>
              ))}
              {nextRoundForecast.overheatedSections.map((s) => (
                <span
                  key={`o-${s}`}
                  className="text-[0.68rem] font-bold text-red-400"
                >
                  ▲{s}
                </span>
              ))}
              {nextRoundForecast.underrepresentedSections.length === 0 &&
                nextRoundForecast.overheatedSections.length === 0 && (
                  <span className="text-main font-semibold">균형 분포</span>
                )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
