import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { SEO } from '../../components/SEO';
import { LottoBall, LottoBalls } from '../../components/LottoBall';
import {
  addPortfolioItem,
  simulateBacktest,
  type BacktestSimulationResponse,
} from '../../services/workspaceApi';
import { formatKrwCompact } from '../../utils/lottoRoiCalculator';

interface BacktestLocationState {
  numbers?: number[];
  algorithmKey?: string;
}

export function Backtest() {
  const { isAuthenticated } = useAuth();
  const { showAlert } = useApp();
  const location = useLocation();
  const navigate = useNavigate();

  const initialState = (location.state ?? {}) as BacktestLocationState;

  const [selectedNumbers, setSelectedNumbers] = useState<number[]>(() => {
    if (
      Array.isArray(initialState.numbers) &&
      initialState.numbers.length === 6
    ) {
      return [...initialState.numbers].sort((a, b) => a - b);
    }
    return [];
  });
  const [result, setResult] = useState<BacktestSimulationResponse | null>(null);
  const [previousResult, setPreviousResult] =
    useState<BacktestSimulationResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const runSimulation = useCallback(
    async (nums: number[], keepPrevious = true) => {
      if (nums.length !== 6) return;
      setLoading(true);
      try {
        const res = await simulateBacktest(nums, isAuthenticated);
        setResult((prev) => {
          if (keepPrevious && prev) {
            setPreviousResult(prev);
          } else if (!keepPrevious) {
            setPreviousResult(null);
          }
          return res;
        });
      } catch (err) {
        showAlert('error', (err as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [isAuthenticated, showAlert],
  );

  // Auto-run when navigated from /generate, /analyze, or /portfolio with 6 numbers
  useEffect(() => {
    if (
      !Array.isArray(initialState.numbers) ||
      initialState.numbers.length !== 6
    ) {
      return;
    }
    let cancelled = false;
    const nums = [...initialState.numbers].sort((a, b) => a - b);
    simulateBacktest(nums, isAuthenticated)
      .then((res) => {
        if (!cancelled) {
          setResult(res);
          setPreviousResult(null);
        }
      })
      .catch((err) => {
        if (!cancelled) showAlert('error', (err as Error).message);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleNumber = (num: number) => {
    const isRemoving = selectedNumbers.includes(num);
    if (!isRemoving && selectedNumbers.length >= 6) return;

    const next = isRemoving
      ? selectedNumbers.filter((n) => n !== num)
      : [...selectedNumbers, num].sort((a, b) => a - b);

    setSelectedNumbers(next);

    // Live simulation automatically triggers as soon as 6 numbers are marked
    if (next.length === 6) {
      void runSimulation(next, true);
    }
  };

  const handleRandomFill = () => {
    const pool = Array.from({ length: 45 }, (_, i) => i + 1);
    const picked: number[] = [];
    while (picked.length < 6) {
      const idx = Math.floor(Math.random() * pool.length);
      picked.push(pool.splice(idx, 1)[0]);
    }
    const sorted = picked.sort((a, b) => a - b);
    setSelectedNumbers(sorted);
    void runSimulation(sorted, Boolean(result));
  };

  const handleReset = () => {
    setSelectedNumbers([]);
    setResult(null);
    setPreviousResult(null);
  };

  const handleSaveToPortfolio = async () => {
    if (!result) return;
    if (!isAuthenticated) {
      showAlert('error', '이번 주 조합에 담으려면 로그인이 필요합니다.');
      navigate('/login', { state: { from: '/backtest' } });
      return;
    }
    setSaving(true);
    try {
      await addPortfolioItem({
        numbers: result.numbers,
        source: 'BACKTEST',
        algorithmKey: initialState.algorithmKey,
        memo: `백테스트 ${result.totalWins}회 당첨`,
      });
      showAlert('success', '이번 주 내 조합 포트폴리오에 담았습니다.');
    } catch (err) {
      showAlert('error', (err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const winsDelta =
    result && previousResult
      ? result.totalWins - previousResult.totalWins
      : null;
  const roiDelta =
    result && previousResult
      ? Number((result.roiPercent - previousResult.roiPercent).toFixed(1))
      : null;

  return (
    <div className="flex flex-col gap-6">
      <SEO
        title="역대 회차 백테스트 타임머신 | Hactto"
        description="내 로또 번호 6개를 제1회부터 최신 회차까지 대입해 역대 당첨 횟수, 최고 등수, 아까웠던 회차를 즉시 시뮬레이션해 보세요."
        canonical="https://hactto.com/backtest"
      />

      {/* Page Header */}
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-cyan/12 px-3 py-1 text-xs font-bold text-primary-cyan">
          역대 전체 회차 실시간 타임머신
        </span>
        <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-main sm:text-3xl">
          역대 회차 백테스트
        </h1>
        <p className="mt-1 mb-0 text-xs text-muted sm:text-sm">
          좌측 7×7 용지에서 6개 번호를 마킹하면 우측에 역대 전체 회차 시뮬레이션
          결과가 실시간으로 반영됩니다.
        </p>
      </div>

      {/* Main 2-Column Split: Sticky Left OMR Slip + Right Live Results */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Panel: Sticky 7x7 Lotto OMR Slip */}
        <aside className="bento-card flex flex-col gap-4 p-5 lg:sticky lg:top-24 lg:col-span-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-bold text-main">번호 선택 용지</span>
            <span className="rounded-md bg-primary-cyan/12 px-2 py-0.5 text-xs font-extrabold text-primary-cyan tabular-nums">
              {selectedNumbers.length} / 6
            </span>
          </div>

          {/* 7x7 OMR Slip */}
          <div className="mx-auto w-full max-w-[330px] rounded-2xl border-2 border-[#c62828]/45 bg-[#fffaf8] p-3.5 shadow-sm dark:border-[#e57373]/40 dark:bg-[#1f1618]">
            <div className="mb-2.5 flex items-center justify-between border-b border-[#c62828]/25 pb-2 dark:border-[#e57373]/25">
              <span className="font-display text-xs font-extrabold tracking-wider text-[#c62828] dark:text-[#ef9a9a]">
                LOTTO 6/45 OMR
              </span>
              <span className="rounded bg-[#c62828] px-2 py-0.5 text-[0.68rem] font-bold text-white tabular-nums">
                {selectedNumbers.length === 6
                  ? '실시간 반영'
                  : `${6 - selectedNumbers.length}개 남음`}
              </span>
            </div>

            <div className="grid grid-cols-7 gap-x-1.5 gap-y-2">
              {Array.from({ length: 49 }, (_, idx) => {
                const n = idx + 1;
                if (n > 45) {
                  return (
                    <div
                      key={`empty-${n}`}
                      aria-hidden="true"
                      className="h-9"
                    />
                  );
                }
                const active = selectedNumbers.includes(n);
                const isDisabled = !active && selectedNumbers.length >= 6;
                return (
                  <button
                    key={n}
                    type="button"
                    disabled={isDisabled}
                    onClick={() => toggleNumber(n)}
                    aria-pressed={active}
                    className={`relative flex h-9 items-center justify-center rounded-sm border-none bg-transparent p-0 transition-opacity ${
                      isDisabled
                        ? 'cursor-not-allowed opacity-35'
                        : 'cursor-pointer opacity-100 hover:scale-105'
                    }`}
                  >
                    <span
                      className={`flex h-[30px] w-[24px] items-center justify-center border-y text-xs font-extrabold tabular-nums ${
                        active
                          ? 'border-[#c62828] bg-[#c62828]/10 text-[#c62828] dark:border-[#ef9a9a] dark:text-[#ffcdd2]'
                          : 'border-[#c62828]/45 bg-[#c62828]/[0.03] text-[#c62828] dark:border-[#e57373]/45 dark:bg-[#e57373]/[0.05] dark:text-[#ef9a9a]'
                      }`}
                    >
                      {n}
                    </span>
                    {active && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute h-[32px] w-[5px] rotate-12 rounded-[1.5px] bg-[#1c1c1c] opacity-90 dark:bg-primary-cyan"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Balls Preview */}
          <div className="rounded-xl border border-glass-border bg-surface/50 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-[0.72rem] font-semibold text-muted">
                마킹된 번호 (클릭해 해제 가능)
              </span>
              {loading && (
                <span className="text-[0.7rem] font-bold text-primary-cyan">
                  계산 중...
                </span>
              )}
            </div>
            <div className="min-h-[38px] flex items-center">
              {selectedNumbers.length > 0 ? (
                <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto">
                  {selectedNumbers.map((num) => (
                    <button
                      key={num}
                      type="button"
                      onClick={() => toggleNumber(num)}
                      title={`${num}번 선택 해제`}
                      className="shrink-0 cursor-pointer border-none bg-transparent p-0 transition-transform hover:scale-105"
                    >
                      <LottoBall number={num} size="sm" disableTooltip />
                    </button>
                  ))}
                </div>
              ) : (
                <span className="text-xs text-muted">
                  6개를 고르면 자동으로 시뮬레이션됩니다.
                </span>
              )}
            </div>
          </div>

          {/* Slip Actions (Non-wrapping) */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="btn-outline shrink-0 whitespace-nowrap flex-1 cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              초기화
            </button>
            <button
              type="button"
              onClick={handleRandomFill}
              className="btn-outline shrink-0 whitespace-nowrap flex-1 cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold"
            >
              랜덤 채우기
            </button>
          </div>

          {result && (
            <div className="flex flex-col gap-2 border-t border-glass-border pt-3">
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveToPortfolio}
                className="btn-neon btn-cyan shrink-0 whitespace-nowrap w-full cursor-pointer rounded-xl px-4 py-2.5 text-xs font-bold"
              >
                {saving ? '담는 중...' : '이번 주 내 조합에 담기'}
              </button>
              <button
                type="button"
                onClick={() =>
                  navigate('/analyze', {
                    state: {
                      prefillGameA: result.numbers,
                      prefillSourceLabel: '백테스트 번호',
                    },
                  })
                }
                className="btn-outline shrink-0 whitespace-nowrap w-full cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold"
              >
                패턴 정밀 분석으로 이동 →
              </button>
            </div>
          )}
        </aside>

        {/* Right Panel: Live Backtest Results */}
        <div className="flex flex-col gap-5 lg:col-span-8">
          {!result ? (
            <div className="bento-card flex min-h-[420px] flex-col items-center justify-center gap-3 p-8 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-cyan/12 text-primary-cyan">
                <svg
                  width="24"
                  height="24"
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
              <h2 className="m-0 text-base font-bold text-main">
                좌측 7×7 용지에서 번호 6개를 마킹해 보세요
              </h2>
              <p className="m-0 max-w-md text-xs leading-relaxed text-muted">
                6번째 번호를 선택하는 즉시 제1회부터 최신 회차까지 대입한 당첨
                분포, 역대 최고 등수, 아까웠던 회차 TOP 3가 이곳에 실시간으로
                나타납니다.
              </p>
              <button
                type="button"
                onClick={handleRandomFill}
                className="btn-neon btn-cyan mt-2 shrink-0 whitespace-nowrap cursor-pointer rounded-xl px-5 py-2.5 text-xs font-bold"
              >
                랜덤 6개로 바로 확인하기
              </button>
            </div>
          ) : (
            <>
              {/* Live Header & Before/After Delta Strip */}
              <div className="bento-card flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center">
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-primary-cyan">
                      실시간 시뮬레이션 결과
                    </span>
                    {loading && (
                      <span className="rounded bg-primary-cyan/15 px-1.5 py-0.5 text-[0.65rem] font-bold text-primary-cyan">
                        업데이트 중
                      </span>
                    )}
                  </div>
                  <LottoBalls numbers={result.numbers} />
                </div>

                {previousResult && winsDelta !== null && roiDelta !== null ? (
                  <div className="flex shrink-0 items-center gap-2 rounded-xl border border-glass-border bg-surface/80 px-3.5 py-2 text-xs font-bold whitespace-nowrap">
                    <span className="text-muted">직전 조합 대비</span>
                    <span
                      className={
                        winsDelta >= 0 ? 'text-emerald-500' : 'text-rose-500'
                      }
                    >
                      당첨 {winsDelta >= 0 ? `+${winsDelta}` : winsDelta}회
                    </span>
                    <span className="text-dim">|</span>
                    <span
                      className={
                        roiDelta >= 0 ? 'text-emerald-500' : 'text-rose-500'
                      }
                    >
                      회수율{' '}
                      {roiDelta >= 0 ? `+${roiDelta}%p` : `${roiDelta}%p`}
                    </span>
                  </div>
                ) : (
                  <span className="text-xs text-muted">
                    좌측 용지에서 1개 번호를 바꿔 직전 결과와 비교해 보세요.
                  </span>
                )}
              </div>

              {/* KPI Grid */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="bento-card p-4">
                  <span className="text-xs font-semibold text-muted">
                    총 시뮬레이션 회차
                  </span>
                  <div className="mt-1 font-display text-xl font-extrabold text-main tabular-nums sm:text-2xl">
                    {result.totalDraws.toLocaleString()}회
                  </div>
                  <span className="text-xs text-muted">
                    투자 {formatKrwCompact(result.totalCost)}
                  </span>
                </div>

                <div className="bento-card p-4">
                  <span className="text-xs font-semibold text-muted">
                    누적 당첨 횟수
                  </span>
                  <div className="mt-1 font-display text-xl font-extrabold text-primary-cyan tabular-nums sm:text-2xl">
                    {result.totalWins}회
                  </div>
                  <span className="text-xs text-muted">
                    최근 100회 중 {result.recent100Wins}회
                  </span>
                </div>

                <div className="bento-card p-4">
                  <span className="text-xs font-semibold text-muted">
                    역대 최고 등수
                  </span>
                  <div className="mt-1 font-display text-xl font-extrabold text-primary-purple tabular-nums sm:text-2xl">
                    {result.bestRank ? `${result.bestRank}등` : '미당첨'}
                  </div>
                  <span className="text-xs text-muted">
                    {result.bestEpisode ? `제 ${result.bestEpisode}회` : '-'}
                  </span>
                </div>

                <div className="bento-card p-4">
                  <span className="text-xs font-semibold text-muted">
                    누적 가상 당첨금
                  </span>
                  <div className="mt-1 font-display text-xl font-extrabold text-main tabular-nums sm:text-2xl">
                    {formatKrwCompact(result.totalPrize)}
                  </div>
                  <span
                    className={`text-xs font-bold tabular-nums ${
                      result.roiPercent >= 0 ? 'text-emerald-500' : 'text-muted'
                    }`}
                  >
                    가상 수익률{' '}
                    {result.roiPercent >= 0
                      ? `+${result.roiPercent}%`
                      : `${result.roiPercent}%`}
                  </span>
                </div>
              </div>

              {/* Rank Distribution */}
              <div className="bento-card p-5">
                <h2 className="m-0 text-sm font-bold text-main">
                  등수별 당첨 분포
                </h2>
                <div className="mt-4 flex flex-col gap-2.5">
                  {(['1', '2', '3', '4', '5'] as const).map((rank) => {
                    const count = result.rankCounts[rank] ?? 0;
                    const pct =
                      result.totalWins > 0
                        ? Math.round((count / result.totalWins) * 100)
                        : 0;
                    return (
                      <div key={rank} className="flex items-center gap-3">
                        <span className="w-10 text-xs font-bold text-main">
                          {rank}등
                        </span>
                        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface">
                          <div
                            className="h-full rounded-full bg-linear-to-r from-primary-cyan to-primary-purple transition-all"
                            style={{
                              width: `${count > 0 ? Math.max(6, pct) : 0}%`,
                            }}
                          />
                        </div>
                        <span className="w-12 text-right text-xs font-bold text-main tabular-nums">
                          {count}회
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Near-miss Top 3 */}
              <div className="bento-card p-5">
                <h2 className="m-0 text-sm font-bold text-main">
                  가장 잘 맞았던 / 아까웠던 회차 TOP 3
                </h2>
                {result.nearMissTop3.length === 0 ? (
                  <p className="mt-4 mb-0 text-xs text-muted">
                    3개 이상 일치한 역대 회차가 없습니다. 좌측 용지에서 번호를
                    조금 바꿔 실험해 보세요.
                  </p>
                ) : (
                  <div className="mt-4 flex flex-col gap-3">
                    {result.nearMissTop3.map((item) => (
                      <div
                        key={item.episode}
                        className="flex flex-col justify-between gap-2 rounded-xl border border-glass-border bg-surface/60 p-3 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-extrabold text-primary-cyan">
                              제 {item.episode}회
                            </span>
                            <span className="text-xs font-bold text-main">
                              {item.rank ? `${item.rank}등` : '아차상'} ·{' '}
                              {item.matchCount}개 일치
                              {item.bonusMatched ? ' + 보너스' : ''}
                            </span>
                          </div>
                          <div className="mt-2">
                            <LottoBalls
                              numbers={[...item.winningNumbers, item.bonus]}
                            />
                          </div>
                        </div>
                        {item.prizeAmount > 0 && (
                          <span className="shrink-0 text-xs font-extrabold text-main tabular-nums">
                            {formatKrwCompact(item.prizeAmount)}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Independent-trial disclaimer */}
              <p className="m-0 rounded-xl border border-glass-border bg-surface/50 px-4 py-3 text-xs leading-relaxed text-muted">
                안내: 로또 6/45는 매 회차 독립 시행이며, 과거 회차 백테스트
                시뮬레이션 결과는 재미와 참고용 데이터일 뿐 미래 당첨 확률을
                높이거나 보장하지 않습니다.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default Backtest;
