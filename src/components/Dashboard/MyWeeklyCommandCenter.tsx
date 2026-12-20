import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  EQUIPPED_BADGE_CHANGED_EVENT,
  fetchDashboardSummary,
  type DashboardPersonalSummary,
} from '../../services/workspaceApi';
import { EquippedBadgeChip } from '../Workspace/BadgeEmblem';
import { formatKrwCompact } from '../../utils/lottoRoiCalculator';

const GRADE_LABEL: Record<
  DashboardPersonalSummary['portfolio']['balanceGrade'],
  { label: string; tone: string }
> = {
  EMPTY: {
    label: '조합 대기',
    tone: 'bg-surface text-muted',
  },
  EXCELLENT: {
    label: '균형 우수',
    tone: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  },
  GOOD: {
    label: '양호',
    tone: 'bg-primary-cyan/15 text-primary-cyan',
  },
  IMBALANCED: {
    label: '편중 주의',
    tone: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  },
};

export function MyWeeklyCommandCenter() {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [summary, setSummary] = useState<DashboardPersonalSummary | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      return;
    }
    let cancelled = false;
    fetchDashboardSummary()
      .then((data) => {
        if (!cancelled) setSummary(data);
      })
      .catch(() => {
        if (!cancelled) setSummary(null);
      })
      .finally(() => {
        if (!cancelled) setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  useEffect(() => {
    const handleBadgeChange = (event: Event) => {
      const custom = event as CustomEvent<string | null>;
      setSummary((prev) =>
        prev ? { ...prev, equippedBadgeKey: custom.detail ?? null } : prev,
      );
    };
    window.addEventListener(EQUIPPED_BADGE_CHANGED_EVENT, handleBadgeChange);
    return () =>
      window.removeEventListener(
        EQUIPPED_BADGE_CHANGED_EVENT,
        handleBadgeChange,
      );
  }, []);

  if (!isAuthenticated) return null;

  if (!loaded && !summary) {
    return (
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 animate-pulse">
        <div className="bento-card h-44 p-6 lg:col-span-8" />
        <div className="bento-card h-44 p-6 lg:col-span-4" />
      </div>
    );
  }

  if (!summary) return null;

  const gradeInfo = GRADE_LABEL[summary.portfolio.balanceGrade];
  const imminent = summary.imminentAchievement;
  const imminentPct = imminent
    ? Math.min(100, Math.round((imminent.progress / imminent.target) * 100))
    : 100;

  return (
    <section
      aria-label="내 이번 주 로또 워크스페이스"
      className="grid grid-cols-1 gap-4 lg:grid-cols-12"
    >
      {/* Left 8 cols: Weekly Portfolio Status */}
      <div className="bento-card relative flex flex-col justify-between overflow-hidden p-5 sm:p-6 lg:col-span-8">
        <div className="pointer-events-none absolute -top-20 -right-20 h-48 w-48 rounded-full bg-primary-purple/8 blur-3xl" />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-lg bg-primary-purple/15 px-2.5 py-1 text-xs font-extrabold text-primary-purple">
              제 {summary.targetEpisode}회 준비 현황
            </span>
            <span className="text-sm font-bold text-main">
              {user?.nickname
                ? `${user.nickname}님의 주간 워크스페이스`
                : '내 주간 워크스페이스'}
            </span>
            <EquippedBadgeChip badgeKey={summary.equippedBadgeKey} compact />
          </div>
          <span
            className={`rounded-lg px-2.5 py-1 text-xs font-bold ${gradeInfo.tone}`}
          >
            {summary.portfolio.totalGames > 0
              ? `균형 ${summary.portfolio.balanceScore}점 · ${gradeInfo.label}`
              : gradeInfo.label}
          </span>
        </div>

        {summary.portfolio.totalGames === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-glass-border bg-surface/50 p-4">
            <p className="m-0 text-sm font-semibold text-main">
              제 {summary.targetEpisode}회 조합이 아직 비어 있어요.
            </p>
            <p className="mt-1 mb-0 text-xs text-muted">
              번호를 생성하거나 백테스트로 검증한 조합을 담아두면, 토요일 추첨
              직후 자동 채점해 드립니다.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => navigate('/generate')}
                className="btn-neon btn-cyan cursor-pointer rounded-xl px-3.5 py-2 text-xs font-bold"
              >
                AI 번호 생성하기
              </button>
              <button
                type="button"
                onClick={() => navigate('/backtest')}
                className="btn-outline cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold"
              >
                역대 회차 백테스트
              </button>
              <button
                type="button"
                onClick={() => navigate('/portfolio')}
                className="btn-outline cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold"
              >
                직접 조합 입력
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-4 flex flex-col gap-3">
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl border border-glass-border bg-surface/60 px-3 py-2.5">
                <span className="block text-[0.7rem] font-semibold text-muted">
                  준비된 조합
                </span>
                <div className="mt-0.5 font-display text-lg font-extrabold text-main tabular-nums">
                  {summary.portfolio.totalGames}게임
                </div>
                <span className="text-[0.68rem] text-muted">
                  구매 체크 {summary.portfolio.purchasedCount}건
                </span>
              </div>
              <div className="rounded-xl border border-glass-border bg-surface/60 px-3 py-2.5">
                <span className="block text-[0.7rem] font-semibold text-muted">
                  번호 커버리지
                </span>
                <div className="mt-0.5 font-display text-lg font-extrabold text-primary-cyan tabular-nums">
                  {summary.portfolio.uniqueCoverageCount} / 45
                </div>
                <span className="text-[0.68rem] text-muted">
                  전체의 {summary.portfolio.coveragePercent}% 분산
                </span>
              </div>
              <div className="rounded-xl border border-glass-border bg-surface/60 px-3 py-2.5">
                <span className="block text-[0.7rem] font-semibold text-muted">
                  중복 과열
                </span>
                <div
                  className={`mt-0.5 font-display text-lg font-extrabold tabular-nums ${
                    summary.portfolio.overheatedCount > 0
                      ? 'text-amber-500'
                      : 'text-emerald-500'
                  }`}
                >
                  {summary.portfolio.overheatedCount}개
                </div>
                <span className="text-[0.68rem] text-muted">
                  3회 이상 중복 기준
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap gap-2">
                <Link
                  to="/portfolio"
                  className="btn-neon btn-cyan rounded-xl px-3.5 py-2 text-xs font-bold no-underline"
                >
                  조합 점검 & 구매 체크 →
                </Link>
                <Link
                  to="/backtest"
                  className="btn-outline rounded-xl px-3.5 py-2 text-xs font-semibold no-underline"
                >
                  역대 백테스트
                </Link>
              </div>
              <Link
                to="/generate"
                className="text-xs font-bold text-primary-purple no-underline hover:underline"
              >
                + 새 번호 추가 생성
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* Right 4 cols: Saturday Auto-Scoring Recap + Imminent Achievement */}
      <div className="flex flex-col gap-3 lg:col-span-4">
        <div className="bento-card flex flex-1 flex-col justify-between p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-muted">
              제 {summary.latestRecap.episode}회 자동 채점 복기
            </span>
            {summary.latestRecap.status === 'PENDING' && (
              <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[0.68rem] font-bold text-amber-600 dark:text-amber-400">
                추첨 집계 중
              </span>
            )}
          </div>

          {summary.latestRecap.status === 'PENDING' ? (
            <p className="mt-2 mb-0 text-xs leading-relaxed text-muted">
              토요일 추첨 결과를 집계하고 있습니다. 발표 직후 자동 채점됩니다.
            </p>
          ) : summary.latestRecap.totalGames > 0 ? (
            <div className="mt-2">
              <div className="flex items-baseline gap-2">
                <span className="font-display text-xl font-extrabold text-main">
                  {summary.latestRecap.winCount > 0
                    ? `${summary.latestRecap.bestRank}등 포함 ${summary.latestRecap.winCount}건 당첨`
                    : `${summary.latestRecap.totalGames}게임 복기 완료`}
                </span>
              </div>
              <p className="mt-1 mb-0 text-xs text-muted">
                {summary.latestRecap.totalPrize > 0
                  ? `예상 당첨금 ${formatKrwCompact(summary.latestRecap.totalPrize)}`
                  : '아차상(±1) 및 전략 기록을 확인해 보세요.'}
              </p>
            </div>
          ) : (
            <p className="mt-2 mb-0 text-xs text-muted">
              지난 회차 기록이 없습니다. 이번 주 조합을 담아 자동 채점을 시작해
              보세요.
            </p>
          )}

          <Link
            to="/my-report"
            className="mt-3 inline-flex items-center text-xs font-bold text-primary-cyan no-underline hover:underline"
          >
            복기 리포트 & 배지 보기 →
          </Link>
        </div>

        {imminent && (
          <Link
            to={imminent.ctaPath}
            className="bento-card-interactive block p-4 no-underline"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[0.7rem] font-bold text-primary-purple">
                다음 업적 도전
              </span>
              <span className="text-[0.7rem] font-bold text-muted tabular-nums">
                {imminent.progress} / {imminent.target}
              </span>
            </div>
            <p className="mt-1 mb-0 text-xs font-bold text-main">
              {imminent.title}
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-surface">
              <div
                className="h-full rounded-full bg-linear-to-r from-primary-cyan to-primary-purple transition-all"
                style={{ width: `${Math.max(8, imminentPct)}%` }}
              />
            </div>
          </Link>
        )}
      </div>
    </section>
  );
}

export function GuestWorkspaceStrip() {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) return null;

  return (
    <section
      aria-label="주간 로또 워크스페이스 안내"
      className="bento-card flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-purple/12 text-primary-purple">
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
            <path d="M3 3v5h5" />
            <path d="M12 7v5l3 2" />
          </svg>
        </div>
        <div>
          <h2 className="m-0 text-sm font-bold text-main sm:text-base">
            내 번호 역대 1,200회 백테스트 & 주간 자동 채점
          </h2>
          <p className="mt-1 mb-0 text-xs leading-relaxed text-muted">
            로그인 없이 역대 회차 백테스트를 바로 체험해 보세요. 로그인하면 이번
            주 조합 분산 진단, 토요일 자동 채점 복기, 활동 배지까지 무료로
            이용할 수 있습니다.
          </p>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Link
          to="/backtest"
          className="btn-neon btn-cyan rounded-xl px-4 py-2 text-xs font-bold no-underline whitespace-nowrap"
        >
          무료 백테스트 체험 →
        </Link>
        <Link
          to="/login"
          className="btn-outline rounded-xl px-4 py-2 text-xs font-semibold no-underline whitespace-nowrap"
        >
          로그인하기
        </Link>
      </div>
    </section>
  );
}
