import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { API_BASE_URL } from '../../utils';
import { trackFunnelEvent } from '../../utils/funnel';
import {
  getAcKpiSummary,
  getOddEvenKpiSummary,
  getSumKpiSummary,
  KPI_TONE_BADGE_CLASSES,
  KPI_TONE_DOT_CLASSES,
  LOTTO_KPI_THRESHOLDS,
} from '../../utils/lottoKpiSummary';
import {
  calculateAfterTaxPrize,
  formatDrawDateYmd,
  formatKrwCompact,
} from '../../utils/lottoRoiCalculator';
import { LottoBalls } from '../../components/LottoBall';
import { LottoAnalysisCard } from '../../components/LottoAnalysisCard';
import { HomeCommunitySection } from '../../components/HomeCommunitySection';
import { HomeLoungeWidget } from '../../components/Lounge/HomeLoungeWidget';
import { NextDrawCountdownBadge } from '../../components/NextDrawCountdownBadge';
import { HomeDataInsightsSection } from '../../components/Dashboard/HomeDataInsightsSection';
import { HomeQuickWinChecker } from '../../components/Dashboard/HomeQuickWinChecker';
import {
  GuestWorkspaceStrip,
  MyWeeklyCommandCenter,
} from '../../components/Dashboard/MyWeeklyCommandCenter';
import type { WinningNumber } from '../../types';
import { SEO } from '../../components/SEO';

export function Home() {
  const { appendAuth, showAlert } = useApp();
  const navigate = useNavigate();
  const [latestWinningNumber, setLatestWinningNumber] =
    useState<WinningNumber | null>(null);
  const [loading, setLoading] = useState(true);
  const [retryKey, setRetryKey] = useState(0);
  const [copiedNumbers, setCopiedNumbers] = useState(false);
  const [rightPanelTab, setRightPanelTab] = useState<'prize' | 'pattern'>(
    'prize',
  );
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const fetchLatestWinningNumber = async () => {
      try {
        const res = await fetch(
          appendAuth(`${API_BASE_URL}/winning-numbers/latest`),
        );
        if (!res.ok) throw new Error('최근 당첨번호를 가져오지 못했습니다.');
        const data = await res.json();
        if (!cancelled) {
          setLatestWinningNumber((data.data || data) as WinningNumber);
        }
      } catch (err) {
        if (!cancelled) {
          const error = err as Error;
          showAlert('error', error.message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    fetchLatestWinningNumber();
    return () => {
      cancelled = true;
    };
  }, [appendAuth, showAlert, retryKey]);

  const handleRetry = () => {
    setLoading(true);
    setRetryKey((prev) => prev + 1);
  };

  const handleCopyWinningNumbers = async () => {
    if (!latestWinningNumber?.numbers?.length) return;
    const mainNums = latestWinningNumber.numbers.slice(0, 6);
    const bonusNum = latestWinningNumber.numbers[6];
    const formatted =
      bonusNum !== undefined
        ? `제 ${latestWinningNumber.episode}회 당첨번호: ${mainNums.join(', ')} + 보너스 ${bonusNum}`
        : `제 ${latestWinningNumber.episode}회 당첨번호: ${mainNums.join(', ')}`;

    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedNumbers(true);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedNumbers(false);
      }, 2000);
    } catch {
      showAlert('error', '클립보드 복사에 실패했습니다.');
    }
  };

  const analysis = latestWinningNumber?.analysis;
  const prizeInfo = latestWinningNumber?.prizeInfo ?? null;
  const hasPrizeSummary = Boolean(
    prizeInfo &&
    (prizeInfo.ranks[1].winAmount !== null ||
      prizeInfo.totalSalesAmount !== null),
  );
  const effectiveRightTab = hasPrizeSummary ? rightPanelTab : 'pattern';
  const rank1Amount = prizeInfo?.ranks[1].winAmount ?? null;
  const rank1AfterTax =
    rank1Amount !== null ? calculateAfterTaxPrize(rank1Amount) : null;
  const drawDateFormatted = formatDrawDateYmd(prizeInfo?.drawDate);
  const sumSummary =
    analysis?.sum !== undefined ? getSumKpiSummary(analysis.sum) : null;
  const acSummary =
    analysis?.ac !== undefined ? getAcKpiSummary(analysis.ac) : null;
  const oddEvenSummary =
    analysis !== undefined && analysis !== null
      ? getOddEvenKpiSummary(analysis.odd, analysis.even)
      : null;

  return (
    <div className="flex flex-col gap-6">
      <SEO canonical="https://hactto.com/" />

      {/* Page Header */}
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-cyan/10 px-3 py-1 text-xs font-bold text-primary-cyan">
            <span className="h-1.5 w-1.5 rounded-full bg-primary-cyan" />
            동행복권 공식 데이터 실시간 연동
          </span>
          <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-main sm:text-3xl">
            이번 주 당첨 결과 리포트
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/search')}
            className="btn-outline shrink-0 whitespace-nowrap cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold"
          >
            역대 회차 조회
          </button>
          <button
            type="button"
            onClick={() => {
              trackFunnelEvent('home_cta_click', { target: '/draw' });
              navigate('/draw');
            }}
            className="btn-outline shrink-0 whitespace-nowrap cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold"
          >
            3D 가상 추첨기 →
          </button>
        </div>
      </div>

      {/* Personalized Weekly Command Center (Logged-in users only) */}
      <MyWeeklyCommandCenter />

      {loading ? (
        <div
          className="flex flex-col gap-5"
          aria-busy="true"
          aria-label="최신 당첨 번호 로딩 중"
        >
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="bento-card p-6 sm:p-8 lg:col-span-8 animate-pulse">
              <div className="flex items-center justify-between gap-2">
                <div className="h-6 w-36 rounded-xl bg-surface" />
                <div className="h-5 w-40 rounded-lg bg-surface" />
              </div>
              <div className="mt-5 h-7 w-48 rounded-lg bg-surface" />
              <div className="mt-5 flex items-center gap-3 rounded-2xl border border-glass-border bg-surface/60 p-5">
                {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                  <div
                    key={i}
                    className="h-11 w-11 rounded-full bg-surface-hover"
                  />
                ))}
              </div>
              <div className="mt-6 h-4 w-2/3 rounded bg-surface" />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
              <div className="bento-card p-5 animate-pulse">
                <div className="h-4 w-24 rounded bg-surface" />
                <div className="mt-4 h-9 w-28 rounded-lg bg-surface" />
              </div>
              <div className="bento-card p-5 animate-pulse">
                <div className="h-4 w-32 rounded bg-surface" />
                <div className="mt-4 h-9 w-full rounded-lg bg-surface" />
              </div>
            </div>
          </div>
          <div className="bento-card h-52 p-6 animate-pulse">
            <div className="h-5 w-56 rounded bg-surface" />
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-24 rounded-2xl bg-surface" />
              ))}
            </div>
          </div>
        </div>
      ) : latestWinningNumber ? (
        <>
          {/* Hero Bento Grid */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Main Winning Numbers Hero Card (8 cols) */}
            <div className="bento-card relative flex flex-col justify-between overflow-hidden p-6 sm:p-8 lg:col-span-8">
              <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-primary-cyan/8 blur-3xl" />

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="shrink-0 whitespace-nowrap rounded-xl bg-primary-cyan px-3 py-1 text-xs font-extrabold text-white shadow-xs">
                      제 {latestWinningNumber.episode}회
                    </span>
                    <span className="text-sm font-semibold text-muted">
                      공식 추첨 결과
                      {drawDateFormatted ? ` · ${drawDateFormatted}` : ''}
                    </span>
                  </div>
                  <NextDrawCountdownBadge />
                </div>

                <h2 className="mt-4 text-lg font-bold text-main sm:text-xl">
                  당첨 번호 및 보너스 볼
                </h2>

                <div className="mt-5 flex items-center rounded-2xl border border-glass-border bg-surface/80 p-3 sm:p-5">
                  <LottoBalls numbers={latestWinningNumber.numbers} />
                </div>

                {hasPrizeSummary && prizeInfo && (
                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <div className="rounded-xl border border-glass-border bg-surface/60 px-3.5 py-2.5">
                      <span className="block text-[0.7rem] font-semibold text-muted">
                        1등 1인당 당첨금
                      </span>
                      <div className="mt-1 font-display text-base font-extrabold text-main tabular-nums">
                        {formatKrwCompact(rank1Amount)}
                      </div>
                      <span className="mt-0.5 block text-[0.68rem] text-primary-cyan font-semibold tabular-nums">
                        세후 예상 {formatKrwCompact(rank1AfterTax)}
                      </span>
                    </div>

                    <div className="rounded-xl border border-glass-border bg-surface/60 px-3.5 py-2.5">
                      <span className="block text-[0.7rem] font-semibold text-muted">
                        1등 당첨자 · 구매유형
                      </span>
                      <div className="mt-1 font-display text-base font-extrabold text-main tabular-nums">
                        {prizeInfo.ranks[1].winCount !== null
                          ? `${prizeInfo.ranks[1].winCount.toLocaleString('ko-KR')}명`
                          : '미집계'}
                      </div>
                      <span className="mt-0.5 block text-[0.68rem] text-dim tabular-nums">
                        {prizeInfo.purchaseTypeCounts.auto !== null ||
                        prizeInfo.purchaseTypeCounts.manual !== null
                          ? `자동 ${prizeInfo.purchaseTypeCounts.auto ?? '-'} · 수동 ${prizeInfo.purchaseTypeCounts.manual ?? '-'} · 반자동 ${prizeInfo.purchaseTypeCounts.semiAuto ?? '-'}`
                          : '구매유형 미집계'}
                      </span>
                    </div>

                    <div className="rounded-xl border border-glass-border bg-surface/60 px-3.5 py-2.5">
                      <span className="block text-[0.7rem] font-semibold text-muted">
                        총 판매액
                      </span>
                      <div className="mt-1 font-display text-base font-extrabold text-main tabular-nums">
                        {formatKrwCompact(prizeInfo.totalSalesAmount)}
                      </div>
                      <span className="mt-0.5 block text-[0.68rem] text-dim">
                        지급청구일 기준 세법 적용
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-glass-border pt-4 text-xs text-dim">
                <span>
                  번호를 탭하거나 마우스를 올리면 출현 순위와 현재
                  온도(HOT/WARM/COLD)를 확인할 수 있습니다.
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleCopyWinningNumbers}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-glass-border bg-surface px-2.5 py-1 text-xs font-semibold text-muted transition-colors hover:border-primary-cyan/40 hover:text-primary-cyan"
                  >
                    {copiedNumbers ? (
                      <>
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                        <span>복사됨</span>
                      </>
                    ) : (
                      <>
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <rect
                            x="9"
                            y="9"
                            width="13"
                            height="13"
                            rx="2"
                            ry="2"
                          />
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                        </svg>
                        <span>당첨번호 복사</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/locations')}
                    className="cursor-pointer border-none bg-transparent p-0 font-semibold text-primary-cyan hover:underline"
                  >
                    이번 회차 1·2등 배출점 지도 보기 →
                  </button>
                </div>
              </div>
            </div>

            {/* Quick KPI & Prize Summary Bento Column (4 cols) */}
            <div className="flex flex-col gap-3 lg:col-span-4">
              {hasPrizeSummary && (
                <div
                  className="inline-flex rounded-xl border border-glass-border bg-surface/80 p-1"
                  role="tablist"
                  aria-label="이번 회차 요약 지표 전환"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={effectiveRightTab === 'prize'}
                    onClick={() => setRightPanelTab('prize')}
                    className={`flex-1 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                      effectiveRightTab === 'prize'
                        ? 'bg-primary-cyan text-white shadow-xs'
                        : 'text-muted hover:text-main'
                    }`}
                  >
                    1~5등 당첨금 요약
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={effectiveRightTab === 'pattern'}
                    onClick={() => setRightPanelTab('pattern')}
                    className={`flex-1 cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                      effectiveRightTab === 'pattern'
                        ? 'bg-primary-cyan text-white shadow-xs'
                        : 'text-muted hover:text-main'
                    }`}
                  >
                    번호 패턴 KPI
                  </button>
                </div>
              )}

              {effectiveRightTab === 'prize' && prizeInfo ? (
                <div className="bento-card flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-main">
                        제 {latestWinningNumber.episode}회 등수별 당첨 현황
                      </span>
                      <span className="rounded-lg bg-primary-cyan/10 px-2 py-0.5 text-[0.68rem] font-bold text-primary-cyan">
                        공식 집계
                      </span>
                    </div>
                    <div className="mt-3 divide-y divide-glass-border">
                      {([1, 2, 3, 4, 5] as const).map((rank) => {
                        const info = prizeInfo.ranks[rank];
                        return (
                          <div
                            key={rank}
                            className="flex items-center justify-between py-2 text-xs"
                          >
                            <div className="flex items-center gap-2">
                              <span className="inline-flex h-5 w-7 items-center justify-center rounded-md bg-surface font-extrabold text-main">
                                {rank}등
                              </span>
                              <span className="text-dim tabular-nums">
                                {info.winCount !== null
                                  ? `${info.winCount.toLocaleString('ko-KR')}명`
                                  : '미집계'}
                              </span>
                            </div>
                            <span className="font-bold text-main tabular-nums">
                              {formatKrwCompact(info.winAmount)}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between border-t border-glass-border pt-3 text-[0.7rem] text-dim">
                    <span>200만원 이하 비과세</span>
                    <button
                      type="button"
                      onClick={() => navigate('/board')}
                      className="cursor-pointer border-none bg-transparent p-0 font-semibold text-primary-cyan hover:underline"
                    >
                      수익률 글쓰기 →
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid flex-1 grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-1">
                  <div className="bento-card flex flex-col justify-between p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-muted whitespace-nowrap">
                        6개 번호 총합
                      </span>
                      {sumSummary ? (
                        <span
                          className={`shrink-0 whitespace-nowrap rounded-lg px-2 py-0.5 text-[0.7rem] font-bold ${KPI_TONE_BADGE_CLASSES[sumSummary.tone]}`}
                        >
                          {sumSummary.label}
                        </span>
                      ) : (
                        <span className="shrink-0 whitespace-nowrap rounded-lg bg-primary-cyan/10 px-2 py-0.5 text-[0.7rem] font-bold text-primary-cyan">
                          합계 지표
                        </span>
                      )}
                    </div>
                    <div className="mt-3 flex items-baseline gap-2">
                      <span className="font-display text-3xl font-extrabold text-main">
                        {analysis?.sum ?? '-'}
                      </span>
                      <span className="text-xs text-dim whitespace-nowrap">
                        (끝자리 합 {analysis?.sumLastDigits ?? '-'})
                      </span>
                    </div>
                    {sumSummary && (
                      <div className="mt-3">
                        <div
                          className="relative h-1.5 w-full rounded-full bg-surface-hover"
                          aria-label={`총합 ${analysis?.sum}, 적정 구간 ${LOTTO_KPI_THRESHOLDS.sum.lowMax + 1}~${LOTTO_KPI_THRESHOLDS.sum.highMin - 1}`}
                        >
                          <div
                            className="absolute top-0 h-full rounded-full bg-emerald-500/25"
                            style={{
                              left: `${sumSummary.normalStartPct}%`,
                              width: `${sumSummary.normalWidthPct}%`,
                            }}
                          />
                          <span
                            className={`absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-card ${KPI_TONE_DOT_CLASSES[sumSummary.tone]}`}
                            style={{ left: `${sumSummary.positionPct}%` }}
                          />
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-[0.68rem] text-dim">
                          <span>평균 {LOTTO_KPI_THRESHOLDS.sum.mean}</span>
                          <span>
                            적정 {LOTTO_KPI_THRESHOLDS.sum.lowMax + 1}~
                            {LOTTO_KPI_THRESHOLDS.sum.highMin - 1}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="bento-card flex flex-col justify-between p-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-muted whitespace-nowrap">
                        조합 복잡도 & 홀짝비
                      </span>
                      <span className="shrink-0 whitespace-nowrap rounded-lg bg-primary-purple/10 px-2 py-0.5 text-[0.7rem] font-bold text-primary-purple">
                        패턴 지표
                      </span>
                    </div>
                    <div className="mt-3 flex items-end justify-between gap-2">
                      <div className="flex flex-col gap-1">
                        <div>
                          <span className="text-xs text-dim">AC값 </span>
                          <span className="font-display text-2xl font-extrabold text-main">
                            {analysis?.ac ?? '-'}
                          </span>
                        </div>
                        {acSummary && (
                          <span
                            className={`inline-flex w-fit whitespace-nowrap rounded-md px-1.5 py-0.5 text-[0.68rem] font-bold ${KPI_TONE_BADGE_CLASSES[acSummary.tone]}`}
                          >
                            {acSummary.label}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-1 text-right">
                        <div>
                          <span className="text-xs text-dim">홀짝 </span>
                          <span className="font-display text-lg font-bold text-primary-cyan">
                            {analysis
                              ? `${analysis.odd} : ${analysis.even}`
                              : '-'}
                          </span>
                        </div>
                        {oddEvenSummary && (
                          <span
                            className={`inline-flex w-fit whitespace-nowrap rounded-md px-1.5 py-0.5 text-[0.68rem] font-bold ${KPI_TONE_BADGE_CLASSES[oddEvenSummary.tone]}`}
                          >
                            {oddEvenSummary.label}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Non-blocking Workspace Teaser (Guests only, below latest winning numbers) */}
          <GuestWorkspaceStrip />

          {/* Quick Win Checker (Instant 6-number match & after-tax prize) */}
          <HomeQuickWinChecker latestWinningNumber={latestWinningNumber} />

          {/* Recent 10 Draws Trend, Purchase Ratio, Top Regions & HOT/COLD Balls */}
          <HomeDataInsightsSection
            latestEpisode={latestWinningNumber.episode}
          />

          {/* Collapsible Deep Analysis Bento Card (Native details/summary) */}
          <details className="bento-card group p-5">
            <summary className="flex cursor-pointer list-none items-center justify-between text-sm font-bold text-main">
              <span className="inline-flex items-center gap-2">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-primary-cyan transition-transform group-open:rotate-90"
                  aria-hidden="true"
                >
                  <polyline points="9 18 15 12 9 6" />
                </svg>
                제 1~6구 당첨 번호 심층 패턴 리포트 펼쳐보기
              </span>
              <span className="text-xs font-normal text-muted">
                총합·AC값·구간·연속수 상세 분석
              </span>
            </summary>
            <div className="mt-4">
              <LottoAnalysisCard
                numbers={latestWinningNumber.numbers}
                analysis={latestWinningNumber.analysis}
                title="제 1~6구 당첨 번호 심층 패턴 리포트"
              />
            </div>
          </details>
        </>
      ) : (
        <div className="bento-card flex flex-col items-center justify-center gap-3 py-16 text-center text-dim">
          <p className="m-0 text-sm">
            최근 당첨 번호 정보를 불러오지 못했습니다.
          </p>
          <button
            type="button"
            onClick={handleRetry}
            className="btn-outline cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold"
          >
            다시 불러오기
          </button>
        </div>
      )}

      {/* Real-time Lotto Chat Lounge Widget */}
      <HomeLoungeWidget />

      {/* Community Highlights Bento Section */}
      <HomeCommunitySection />

      {/* Bottom Feature Highlights Bento Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link
          to="/ball-analysis"
          onClick={() =>
            trackFunnelEvent('home_cta_click', { target: '/ball-analysis' })
          }
          className="bento-card-interactive flex cursor-pointer flex-col justify-between p-6 no-underline"
        >
          <div>
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-primary-cyan/10 text-primary-cyan">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M12 6v6l4 2" />
              </svg>
            </div>
            <h3 className="text-base font-bold text-main">
              1~45번 개별 추첨 분석
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              번호별 역대 출현 확률, 미출현 주수, 동반 출현 궁합수와 온도 상태를
              한눈에 비교해보세요.
            </p>
          </div>
          <span className="mt-4 text-xs font-bold text-primary-cyan">
            번호 분석 보러가기 →
          </span>
        </Link>

        <Link
          to="/stats"
          onClick={() =>
            trackFunnelEvent('home_cta_click', { target: '/stats' })
          }
          className="bento-card-interactive flex cursor-pointer flex-col justify-between p-6 no-underline"
        >
          <div>
            <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-primary-purple/10 text-primary-purple">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="18" y1="20" x2="18" y2="10" />
                <line x1="12" y1="20" x2="12" y2="4" />
                <line x1="6" y1="20" x2="6" y2="14" />
              </svg>
            </div>
            <h3 className="text-base font-bold text-main">
              AI 알고리즘 적중 통계
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              역가중 가설 및 빈도 모델별 실제 회차 적중 성적과 누적 수익률
              지표를 투명하게 검증합니다.
            </p>
          </div>
          <span className="mt-4 text-xs font-bold text-primary-purple">
            알고리즘 성적 확인 →
          </span>
        </Link>

        <Link
          to="/analyze"
          onClick={() =>
            trackFunnelEvent('home_cta_click', { target: '/analyze' })
          }
          className="bento-card-interactive flex cursor-pointer flex-col justify-between p-6 no-underline"
        >
          <div>
            <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
              </svg>
            </div>
            <h3 className="text-base font-bold text-main">
              내 번호 패턴 정밀 분석
            </h3>
            <p className="mt-1.5 text-xs leading-relaxed text-muted">
              직접 고른 6개 번호의 총합·AC값·홀짝비와 역대 1등 당첨 패턴
              유사도를 즉시 진단해보세요.
            </p>
          </div>
          <span className="mt-4 text-xs font-bold text-emerald-500">
            패턴 분석 보러가기 →
          </span>
        </Link>
      </div>
    </div>
  );
}
export default Home;
