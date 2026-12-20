import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { SEO } from '../../components/SEO';
import { GuestPreviewGate } from '../../components/GuestPreviewGate';
import { LottoBalls } from '../../components/LottoBall';
import {
  BadgeEmblemIcon,
  EquippedBadgeChip,
} from '../../components/Workspace/BadgeEmblem';
import { TIER_ORDER, TIER_STYLES } from '../../components/Workspace/badgeMeta';
import {
  EQUIPPED_BADGE_CHANGED_EVENT,
  equipBadge,
  fetchAchievements,
  fetchMyReport,
  updateWeeklyBudget,
  type AchievementsOverview,
  type MyReportResponse,
} from '../../services/workspaceApi';
import { formatKrwCompact } from '../../utils/lottoRoiCalculator';

export function MyReport() {
  const { isAuthenticated } = useAuth();
  const { showAlert } = useApp();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [activeTab, setActiveTab] = useState<'recap' | 'achievements'>(() =>
    searchParams.get('tab') === 'achievements' ? 'achievements' : 'recap',
  );
  const [range, setRange] = useState<'all' | '10w' | '3m'>('all');
  const [report, setReport] = useState<MyReportResponse | null>(null);
  const [achievements, setAchievements] = useState<AchievementsOverview | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [budgetInput, setBudgetInput] = useState('');
  const [savingBudget, setSavingBudget] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    Promise.all([fetchMyReport(range), fetchAchievements()])
      .then(([rep, ach]) => {
        if (!cancelled) {
          setReport(rep);
          setAchievements(ach);
          setBudgetInput(rep.weeklyBudget ? String(rep.weeklyBudget) : '');
        }
      })
      .catch((err) => {
        if (!cancelled) showAlert('error', (err as Error).message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, range, showAlert]);

  useEffect(() => {
    const handleBadgeChange = (event: Event) => {
      const custom = event as CustomEvent<string | null>;
      const nextEncoded = custom.detail ?? null;
      const nextBaseKey = nextEncoded ? nextEncoded.split(':')[0] : null;
      setAchievements((prev) =>
        prev
          ? {
              ...prev,
              equippedBadgeKey: nextEncoded,
              items: prev.items.map((item) => ({
                ...item,
                isEquipped: Boolean(nextBaseKey && item.key === nextBaseKey),
              })),
            }
          : prev,
      );
    };
    window.addEventListener(EQUIPPED_BADGE_CHANGED_EVENT, handleBadgeChange);
    return () =>
      window.removeEventListener(
        EQUIPPED_BADGE_CHANGED_EVENT,
        handleBadgeChange,
      );
  }, []);

  if (!isAuthenticated) {
    return (
      <>
        <SEO
          title="내 당첨 복기 & 업적 배지 | Hactto"
          description="토요일 추첨 직후 내 조합 자동 채점 복기, ±1 아차상, 전략 선택 히스토리와 활동 업적·배지를 확인하세요."
          canonical="https://hactto.com/my-report"
        />
        <GuestPreviewGate
          pageKey="my-report"
          badge="주간 복기 & 업적 도감"
          title="매주 토요일 자동 채점 복기와 활동 배지를 모아보세요"
          description="이번 주 조합에 담아둔 번호를 토요일 추첨 직후 자동 채점해 드립니다. 아깝게 빗나간 ±1 번호와 내 전략 기록, 그리고 활동에 따라 획득하는 등급 배지를 한곳에서 확인하세요."
          highlights={[
            {
              badge: '자동 채점',
              title: '회차별 복기 & ±1 아차상',
              description:
                '실제 당첨번호와 내 조합을 자동 대조하고 아깝게 1끗 차이로 빗나간 번호까지 표시합니다.',
            },
            {
              badge: '건전 기록장',
              title: '옵트인 가계부 & 주간 예산',
              description:
                '원할 때만 펼쳐보는 가계부와 주간 예산 한도 설정으로 계획적인 로또 습관을 돕습니다.',
            },
            {
              badge: '업적 & 배지',
              title: '등급 엠블럼 & 대표 배지 장착',
              description:
                '주간 루틴과 데이터 실험으로 Bronze~Platinum 배지를 획득하고 대시보드에 장착하세요.',
            },
          ]}
        />
      </>
    );
  }

  const handleSaveBudget = async () => {
    const trimmed = budgetInput.trim();
    const parsed = trimmed === '' ? null : Number(trimmed);
    if (
      parsed !== null &&
      (!Number.isInteger(parsed) || parsed < 1000 || parsed > 1000000)
    ) {
      showAlert(
        'error',
        '주간 예산은 1,000원 ~ 1,000,000원 사이 정수로 입력해 주세요.',
      );
      return;
    }
    setSavingBudget(true);
    try {
      const res = await updateWeeklyBudget(parsed);
      setReport((prev) =>
        prev ? { ...prev, weeklyBudget: res.weeklyBudget } : prev,
      );
      showAlert('success', '주간 구매 예산 한도를 저장했습니다.');
    } catch (err) {
      showAlert('error', (err as Error).message);
    } finally {
      setSavingBudget(false);
    }
  };

  const handleEquipBadge = async (key: string, currentlyEquipped: boolean) => {
    try {
      const nextKey = currentlyEquipped ? null : key;
      const res = await equipBadge(nextKey);
      setAchievements((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          equippedBadgeKey: res.equippedBadgeKey,
          items: prev.items.map((item) => ({
            ...item,
            isEquipped: Boolean(nextKey && item.key === nextKey),
          })),
        };
      });
      showAlert(
        'success',
        nextKey
          ? '대표 배지를 장착했습니다.'
          : '대표 배지 장착을 해제했습니다.',
      );
    } catch (err) {
      showAlert('error', (err as Error).message);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <SEO
        title="내 당첨 복기 & 업적 배지 | Hactto"
        description="토요일 추첨 직후 내 조합 자동 채점 복기, ±1 아차상, 전략 선택 히스토리와 활동 업적·배지를 확인하세요."
        canonical="https://hactto.com/my-report"
      />

      {/* Header & Tabs */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center rounded-full bg-primary-cyan/12 px-3 py-1 text-xs font-bold text-primary-cyan">
              주간 복기 & 활동 기록
            </span>
            {achievements?.equippedBadgeKey && (
              <EquippedBadgeChip
                badgeKey={achievements.equippedBadgeKey}
                compact
              />
            )}
          </div>
          <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-main sm:text-3xl">
            내 당첨 복기 · 업적
          </h1>
        </div>

        <div className="inline-flex rounded-xl border border-glass-border bg-surface p-1">
          <button
            type="button"
            onClick={() => setActiveTab('recap')}
            className={`cursor-pointer rounded-lg border-none px-4 py-1.5 text-xs font-bold transition-colors ${
              activeTab === 'recap'
                ? 'bg-primary-cyan text-white'
                : 'bg-transparent text-muted hover:text-main'
            }`}
          >
            주간 복기 & 기록
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('achievements')}
            className={`cursor-pointer rounded-lg border-none px-4 py-1.5 text-xs font-bold transition-colors ${
              activeTab === 'achievements'
                ? 'bg-primary-purple text-white'
                : 'bg-transparent text-muted hover:text-main'
            }`}
          >
            업적 & 배지 ({achievements?.unlockedCount ?? 0}/
            {achievements?.totalCount ?? 8})
          </button>
        </div>
      </div>

      {loading ? (
        <div className="bento-card h-48 animate-pulse p-6" />
      ) : activeTab === 'recap' && report ? (
        <>
          {/* Range Selector */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'all', label: '전체 기간' },
                  { id: '10w', label: '최근 10회차' },
                  { id: '3m', label: '최근 3개월' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRange(opt.id)}
                  className={`cursor-pointer rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                    range === opt.id
                      ? 'border-primary-cyan bg-primary-cyan/12 text-primary-cyan'
                      : 'border-glass-border bg-surface text-muted hover:text-main'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <span className="text-xs text-muted">
              최신 추첨 회차: 제 {report.latestDrawnEpisode}회
            </span>
          </div>

          {/* Opt-in Ledger (Native details/summary per Modern Web Guidance & Debate Verdict) */}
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
                내 로또 가계부 & 주간 예산 한도 (원할 때만 펼쳐보기)
              </span>
              <span className="text-xs font-normal text-muted">
                {report.weeklyBudget
                  ? `주간 한도 ${report.weeklyBudget.toLocaleString()}원`
                  : '예산 미설정'}
              </span>
            </summary>

            <div className="mt-4 flex flex-col gap-4 border-t border-glass-border pt-4">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-glass-border bg-surface/60 p-3">
                  <span className="text-[0.7rem] text-muted">
                    구매 체크 기준 투자
                  </span>
                  <div className="mt-1 font-display text-lg font-extrabold text-main tabular-nums">
                    {formatKrwCompact(report.optInLedger.purchasedTotalCost)}
                  </div>
                  <span className="text-[0.7rem] text-muted">
                    {report.optInLedger.purchasedGamesCount}게임
                  </span>
                </div>
                <div className="rounded-xl border border-glass-border bg-surface/60 p-3">
                  <span className="text-[0.7rem] text-muted">
                    구매 체크 기준 당첨금
                  </span>
                  <div className="mt-1 font-display text-lg font-extrabold text-primary-cyan tabular-nums">
                    {formatKrwCompact(report.optInLedger.purchasedTotalPrize)}
                  </div>
                  <span className="text-[0.7rem] text-muted">
                    회수율 {report.optInLedger.purchasedRoiPercent}%
                  </span>
                </div>
                <div className="rounded-xl border border-glass-border bg-surface/60 p-3">
                  <span className="text-[0.7rem] text-muted">
                    전체 저장 기준 당첨
                  </span>
                  <div className="mt-1 font-display text-lg font-extrabold text-main tabular-nums">
                    {report.optInLedger.totalWins}회
                  </div>
                  <span className="text-[0.7rem] text-muted">
                    최고{' '}
                    {report.optInLedger.bestRank
                      ? `${report.optInLedger.bestRank}등`
                      : '-'}
                  </span>
                </div>
                <div className="rounded-xl border border-glass-border bg-surface/60 p-3">
                  <span className="text-[0.7rem] text-muted">
                    전체 저장 회수율
                  </span>
                  <div className="mt-1 font-display text-lg font-extrabold text-main tabular-nums">
                    {report.optInLedger.allRoiPercent}%
                  </div>
                  <span className="text-[0.7rem] text-muted">
                    총 {report.optInLedger.allGamesCount}게임 기록
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <label
                  htmlFor="weekly-budget-input"
                  className="text-xs font-semibold text-main"
                >
                  주간 구매 예산 한도 (원):
                </label>
                <input
                  id="weekly-budget-input"
                  type="number"
                  min={1000}
                  max={1000000}
                  step={1000}
                  value={budgetInput}
                  onChange={(e) => setBudgetInput(e.target.value)}
                  placeholder="예: 5000"
                  className="w-40 rounded-xl border border-glass-border bg-surface px-3 py-1.5 text-xs text-main"
                />
                <button
                  type="button"
                  disabled={savingBudget}
                  onClick={handleSaveBudget}
                  className="btn-outline cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-semibold"
                >
                  {savingBudget ? '저장 중...' : '예산 저장'}
                </button>
              </div>
            </div>
          </details>

          {/* Strategy Selection History */}
          {report.strategyHistory.length > 0 && (
            <div className="bento-card p-5">
              <h2 className="m-0 text-sm font-bold text-main">
                내 전략 선택 히스토리
              </h2>
              <p className="mt-1 mb-0 text-xs text-muted">
                내가 자주 활용한 생성/분석 방식별 기록 요약입니다. (참고용 개인
                이력)
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                {report.strategyHistory.map((st) => (
                  <div
                    key={st.key}
                    className="rounded-xl border border-glass-border bg-surface/60 p-3.5"
                  >
                    <div className="text-xs font-bold text-main">
                      {st.label}
                    </div>
                    <div className="mt-1.5 flex items-baseline justify-between text-xs text-muted">
                      <span>총 {st.totalGames}게임</span>
                      <span>평균 {st.avgMatchCount}개 일치</span>
                      <span className="font-bold text-primary-cyan">
                        당첨 {st.winCount}회
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Episode Recaps */}
          <div className="flex flex-col gap-4">
            <h2 className="m-0 text-base font-bold text-main">
              회차별 자동 채점 복기 ({report.episodes.length}회차)
            </h2>

            {report.episodes.length === 0 ? (
              <div className="bento-card flex flex-col items-center justify-center gap-3 py-12 text-center">
                <p className="m-0 text-sm font-semibold text-main">
                  아직 채점 완료된 지난 회차 기록이 없습니다.
                </p>
                <p className="m-0 text-xs text-muted">
                  이번 주 내 조합에 번호를 담아두면 토요일 추첨 직후 자동으로
                  채점·복기됩니다.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/portfolio')}
                  className="btn-neon btn-cyan cursor-pointer rounded-xl px-4 py-2 text-xs font-bold"
                >
                  이번 주 내 조합 관리하기 →
                </button>
              </div>
            ) : (
              report.episodes.map((ep) => (
                <div key={ep.episode} className="bento-card p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-glass-border pb-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-primary-cyan px-2.5 py-0.5 text-xs font-extrabold text-white">
                        제 {ep.episode}회
                      </span>
                      <span className="text-xs font-semibold text-muted">
                        {ep.totalGames}게임 · 당첨 {ep.winCount}건
                      </span>
                      {ep.status === 'PENDING' && (
                        <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[0.7rem] font-bold text-amber-600 dark:text-amber-400">
                          추첨 집계 중
                        </span>
                      )}
                    </div>
                    {ep.winningNumbers.length === 6 && (
                      <div className="flex items-center gap-2">
                        <span className="text-[0.7rem] font-semibold text-muted">
                          당첨번호
                        </span>
                        <LottoBalls
                          numbers={
                            ep.bonus !== null
                              ? [...ep.winningNumbers, ep.bonus]
                              : ep.winningNumbers
                          }
                        />
                      </div>
                    )}
                  </div>

                  <div className="mt-3 flex flex-col gap-2.5">
                    {ep.items.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between gap-2 rounded-xl border border-glass-border bg-surface/50 p-3 sm:flex-row sm:items-center"
                      >
                        <div className="flex flex-col gap-1.5">
                          <LottoBalls numbers={item.numbers} />
                          <div className="flex flex-wrap items-center gap-1.5 text-[0.72rem]">
                            {item.matchedRank ? (
                              <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 font-bold text-emerald-600 dark:text-emerald-400">
                                {item.matchedRank}등 당첨 (
                                {formatKrwCompact(item.prizeAmount ?? 0)})
                              </span>
                            ) : (
                              <span className="text-muted">
                                {item.matchedCount ?? 0}개 일치
                              </span>
                            )}
                            {item.nearMissNumbers.length > 0 && (
                              <span className="rounded-md bg-primary-purple/12 px-2 py-0.5 font-semibold text-primary-purple">
                                ±1 아차상: {item.nearMissNumbers.join(', ')}번
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            navigate('/backtest', {
                              state: { numbers: item.numbers },
                            })
                          }
                          className="btn-outline shrink-0 cursor-pointer rounded-lg px-3 py-1 text-xs font-semibold"
                        >
                          역대 백테스트
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      ) : activeTab === 'achievements' && achievements ? (
        <div className="flex flex-col gap-4">
          <div className="bento-card flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="m-0 text-base font-bold text-main">
                8대 활동 업적 & 진화형 배지 도감
              </h2>
              <p className="mt-1 mb-0 text-xs text-muted">
                각 주제는 목표 횟수에 따라{' '}
                <strong className="text-main">
                  Bronze → Silver → Gold → Platinum
                </strong>
                으로 진화합니다. 대표 배지는{' '}
                <strong className="text-main">
                  홈 대시보드 · 내 복기 · 로또 토론방
                </strong>
                에 표시됩니다.
              </p>
            </div>
            <div className="flex shrink-0 flex-col items-end">
              <span className="font-display text-xl font-extrabold text-primary-purple tabular-nums">
                {achievements.totalStagesUnlocked} /{' '}
                {achievements.totalStagesCount} 단계
              </span>
              <span className="text-[0.72rem] text-muted tabular-nums">
                해금 주제 {achievements.unlockedCount} /{' '}
                {achievements.totalCount}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {achievements.items.map((ach) => {
              const displayTier =
                ach.currentTier === 'LOCKED' ? 'BRONZE' : ach.currentTier;
              const style = TIER_STYLES[displayTier];
              const pct = Math.min(
                100,
                Math.round((ach.progress / Math.max(1, ach.nextTarget)) * 100),
              );
              const nextTierStyle = ach.nextTier
                ? TIER_STYLES[ach.nextTier]
                : null;

              return (
                <div
                  key={ach.key}
                  className={`bento-card flex flex-col justify-between gap-3.5 p-5 ${
                    ach.isUnlocked ? style.cardClass : 'opacity-90'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
                        ach.isUnlocked
                          ? style.circleClass
                          : 'border-glass-border bg-surface text-dim'
                      }`}
                    >
                      <BadgeEmblemIcon badgeKey={ach.key} size={22} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[0.68rem] font-extrabold uppercase ${
                            ach.isUnlocked ? style.text : 'text-dim'
                          }`}
                        >
                          {ach.currentTier === 'LOCKED'
                            ? '미달성 · Bronze 도전'
                            : `${style.label} 등급`}
                        </span>
                        <span className="text-xs font-bold text-muted tabular-nums">
                          {ach.progress} / {ach.nextTarget}
                          {ach.unitLabel}
                        </span>
                      </div>
                      <h3 className="mt-0.5 mb-0 text-sm font-bold text-main">
                        {ach.title}
                      </h3>
                      <p className="mt-1 mb-0 text-xs leading-relaxed text-muted">
                        {ach.description}
                      </p>
                    </div>
                  </div>

                  {/* 4-Tier Evolution Stepper (BRONZE -> SILVER -> GOLD -> PLATINUM) */}
                  <div className="grid grid-cols-4 gap-1.5">
                    {TIER_ORDER.map((tier) => {
                      const threshold = ach.tiers[tier];
                      const reached = ach.progress >= threshold;
                      const isNext = ach.nextTier === tier;
                      const tStyle = TIER_STYLES[tier];
                      return (
                        <div
                          key={tier}
                          className={`flex flex-col items-center rounded-lg border px-1.5 py-1.5 text-center ${
                            reached
                              ? tStyle.badgeClass
                              : isNext
                                ? 'border-primary-cyan/45 bg-primary-cyan/8 text-main'
                                : 'border-glass-border bg-surface/40 text-dim'
                          }`}
                        >
                          <span className="text-[0.62rem] font-extrabold uppercase">
                            {tStyle.label}
                          </span>
                          <span className="mt-0.5 text-[0.7rem] font-bold tabular-nums">
                            {threshold}
                            {ach.unitLabel}
                          </span>
                        </div>
                      );
                    })}
                  </div>

                  <div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface">
                      <div
                        className={`h-full rounded-full transition-all ${
                          ach.isMaxTier
                            ? style.progressClass
                            : 'bg-linear-to-r from-primary-cyan to-primary-purple'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>

                    <div className="mt-3 flex items-center justify-between gap-2">
                      <span className="truncate text-[0.72rem] text-muted">
                        {ach.isMaxTier ? (
                          <strong className="text-emerald-600 dark:text-emerald-400">
                            최고 등급(Platinum) 마스터
                          </strong>
                        ) : nextTierStyle ? (
                          <>
                            다음 목표:{' '}
                            <strong className={nextTierStyle.text}>
                              {nextTierStyle.label} {ach.nextTarget}
                              {ach.unitLabel}
                            </strong>
                          </>
                        ) : null}
                      </span>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {ach.isUnlocked && (
                          <button
                            type="button"
                            onClick={() =>
                              handleEquipBadge(ach.key, ach.isEquipped)
                            }
                            className={`shrink-0 whitespace-nowrap cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-bold ${
                              ach.isEquipped
                                ? 'border-primary-purple bg-primary-purple text-white'
                                : 'border-glass-border bg-surface text-main hover:bg-surface-hover'
                            }`}
                          >
                            {ach.isEquipped ? '대표 장착됨' : '대표 장착'}
                          </button>
                        )}
                        {!ach.isMaxTier && (
                          <button
                            type="button"
                            onClick={() => navigate(ach.ctaPath)}
                            className="shrink-0 whitespace-nowrap cursor-pointer rounded-lg border border-glass-border bg-surface px-2.5 py-1 text-xs font-semibold text-primary-cyan hover:bg-surface-hover"
                          >
                            {ach.ctaLabel} →
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}

export default MyReport;
