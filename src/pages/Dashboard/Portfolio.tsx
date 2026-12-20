import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { SEO } from '../../components/SEO';
import { GuestPreviewGate } from '../../components/GuestPreviewGate';
import { LottoBall, LottoBalls } from '../../components/LottoBall';
import {
  addPortfolioItem,
  deletePortfolioItem,
  fetchPortfolio,
  updatePortfolioItem,
  type PortfolioItem,
  type PortfolioResponse,
} from '../../services/workspaceApi';

const SOURCE_BADGE: Record<string, string> = {
  GENERATE: 'AI 생성',
  ANALYZE: '패턴 분석',
  BACKTEST: '백테스트',
  SCAN: 'QR 스캔',
  MANUAL: '직접 입력',
};

const GRADE_STYLE: Record<
  PortfolioResponse['balance']['balanceGrade'],
  { label: string; className: string }
> = {
  EMPTY: { label: '조합 대기', className: 'bg-surface text-muted' },
  EXCELLENT: {
    label: '균형 우수',
    className: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  },
  GOOD: { label: '양호', className: 'bg-primary-cyan/15 text-primary-cyan' },
  IMBALANCED: {
    label: '편중 주의',
    className: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  },
};

export function Portfolio() {
  const { isAuthenticated } = useAuth();
  const { showAlert } = useApp();
  const navigate = useNavigate();

  const [data, setData] = useState<PortfolioResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [manualMemo, setManualMemo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const reloadPortfolio = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await fetchPortfolio();
      setData(res);
    } catch (err) {
      showAlert('error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, showAlert]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    fetchPortfolio()
      .then((res) => {
        if (!cancelled) setData(res);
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
  }, [isAuthenticated, showAlert]);

  if (!isAuthenticated) {
    return (
      <>
        <SEO
          title="이번 주 내 조합 포트폴리오 | Hactto"
          description="이번 회차에 준비한 로또 번호 조합의 1~45 커버리지, 중복 과열, 균형 점수를 진단하고 구매 체크를 관리하세요."
          canonical="https://hactto.com/portfolio"
        />
        <GuestPreviewGate
          pageKey="portfolio"
          badge="주간 포트폴리오 워크스페이스"
          title="이번 주 내 조합을 한곳에서 분산 진단하세요"
          description="AI로 생성하거나 분석한 번호들을 이번 주 포트폴리오에 담아두면 1~45 번호 커버리지 히트맵, 중복 과열 경고, 구매 완료 체크와 토요일 자동 채점까지 한 번에 관리할 수 있습니다."
          highlights={[
            {
              badge: '분산 진단',
              title: '1~45 커버리지 & 균형 점수',
              description:
                '준비한 전체 게임의 구간 분포, 홀짝 비율, 3회 이상 중복된 과열 번호를 즉시 진단합니다.',
            },
            {
              badge: '구매 체크',
              title: '실전 구매 관리 & 메모',
              description:
                '실제로 구매한 게임만 체크해 예산 안에서 계획적으로 로또를 즐길 수 있습니다.',
            },
            {
              badge: '자동 채점',
              title: '토요일 추첨 후 자동 복기',
              description:
                '추첨 발표 직후 담아둔 조합을 자동 채점해 내 복기 리포트에 기록해 드립니다.',
            },
          ]}
        />
      </>
    );
  }

  const toggleNumber = (num: number) => {
    setSelectedNumbers((prev) => {
      if (prev.includes(num)) return prev.filter((n) => n !== num);
      if (prev.length >= 6) return prev;
      return [...prev, num].sort((a, b) => a - b);
    });
  };

  const handleRandomPick = () => {
    const pool = Array.from({ length: 45 }, (_, i) => i + 1);
    const picked: number[] = [];
    while (picked.length < 6) {
      const idx = Math.floor(Math.random() * pool.length);
      picked.push(pool.splice(idx, 1)[0]);
    }
    setSelectedNumbers(picked.sort((a, b) => a - b));
  };

  const handleAddManual = async () => {
    if (selectedNumbers.length !== 6) {
      showAlert('error', '번호 6개를 모두 선택해 주세요.');
      return;
    }
    setSubmitting(true);
    try {
      await addPortfolioItem({
        numbers: selectedNumbers,
        source: 'MANUAL',
        memo: manualMemo.trim() || undefined,
      });
      setSelectedNumbers([]);
      setManualMemo('');
      showAlert('success', '이번 주 내 조합에 담았습니다.');
      await reloadPortfolio();
    } catch (err) {
      showAlert('error', (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleTogglePurchased = async (item: PortfolioItem) => {
    try {
      await updatePortfolioItem(item.id, { isPurchased: !item.isPurchased });
      setData((prev) => {
        if (!prev) return prev;
        const nextItems = prev.items.map((it) =>
          it.id === item.id ? { ...it, isPurchased: !item.isPurchased } : it,
        );
        return {
          ...prev,
          purchasedCount: nextItems.filter((i) => i.isPurchased).length,
          items: nextItems,
        };
      });
    } catch (err) {
      showAlert('error', (err as Error).message);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await deletePortfolioItem(id);
      showAlert('success', '조합을 삭제했습니다.');
      await reloadPortfolio();
    } catch (err) {
      showAlert('error', (err as Error).message);
    }
  };

  const balance = data?.balance;
  const gradeInfo = balance
    ? GRADE_STYLE[balance.balanceGrade]
    : GRADE_STYLE.EMPTY;

  return (
    <div className="flex flex-col gap-6">
      <SEO
        title="이번 주 내 조합 포트폴리오 | Hactto"
        description="이번 회차에 준비한 로또 번호 조합의 1~45 커버리지, 중복 과열, 균형 점수를 진단하고 구매 체크를 관리하세요."
        canonical="https://hactto.com/portfolio"
      />

      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-purple/12 px-3 py-1 text-xs font-bold text-primary-purple">
            {data
              ? `제 ${data.targetEpisode}회 주간 포트폴리오`
              : '주간 포트폴리오'}
          </span>
          <h1 className="mt-2 font-display text-2xl font-extrabold tracking-tight text-main sm:text-3xl">
            이번 주 내 조합
          </h1>
          <p className="mt-1 mb-0 text-xs text-muted sm:text-sm">
            생성·분석·백테스트에서 담은 조합의 분산도와 중복 번호를 점검하고
            실전 구매를 체크하세요.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/generate')}
            className="btn-neon btn-cyan cursor-pointer rounded-xl px-4 py-2 text-xs font-bold"
          >
            + AI 번호 생성하기
          </button>
          <button
            type="button"
            onClick={() => navigate('/backtest')}
            className="btn-outline cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold"
          >
            역대 회차 백테스트
          </button>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="bento-card h-24 p-4" />
          ))}
        </div>
      ) : data && balance ? (
        <>
          {/* KPI Summary Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="bento-card p-4">
              <span className="text-xs font-semibold text-muted">
                준비된 조합
              </span>
              <div className="mt-1 font-display text-2xl font-extrabold text-main tabular-nums">
                {balance.totalGames}게임
              </div>
              <span className="text-xs text-muted">
                구매 체크 {data.purchasedCount}건 (
                {(data.purchasedCount * 1000).toLocaleString()}원)
              </span>
            </div>

            <div className="bento-card p-4">
              <span className="text-xs font-semibold text-muted">
                조합 균형 점수
              </span>
              <div className="mt-1 flex items-center gap-2">
                <span className="font-display text-2xl font-extrabold text-main tabular-nums">
                  {balance.balanceScore}점
                </span>
                <span
                  className={`rounded-md px-2 py-0.5 text-[0.7rem] font-bold ${gradeInfo.className}`}
                >
                  {gradeInfo.label}
                </span>
              </div>
              <span className="text-xs text-muted">구간·홀짝·중복 종합</span>
            </div>

            <div className="bento-card p-4">
              <span className="text-xs font-semibold text-muted">
                번호 커버리지
              </span>
              <div className="mt-1 font-display text-2xl font-extrabold text-primary-cyan tabular-nums">
                {balance.uniqueCoverageCount} / 45
              </div>
              <span className="text-xs text-muted">
                전체 번호의 {balance.coveragePercent}% 커버
              </span>
            </div>

            <div className="bento-card p-4">
              <span className="text-xs font-semibold text-muted">
                중복 과열 번호
              </span>
              <div
                className={`mt-1 font-display text-2xl font-extrabold tabular-nums ${
                  balance.overheatedNumbers.length > 0
                    ? 'text-amber-500'
                    : 'text-emerald-500'
                }`}
              >
                {balance.overheatedNumbers.length}개
              </div>
              <span className="text-xs text-muted">
                {balance.overheatedNumbers.length > 0
                  ? balance.overheatedNumbers.join(', ') + '번 (3회+)'
                  : '과도한 중복 없음'}
              </span>
            </div>
          </div>

          {/* 1~45 Coverage Heatmap */}
          <div className="bento-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="m-0 text-base font-bold text-main">
                1~45 번호 커버리지 히트맵
              </h2>
              <div className="flex items-center gap-3 text-[0.72rem] text-muted">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-surface border border-glass-border" />
                  미포함
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-primary-cyan/25" />
                  1회
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-primary-purple/30" />
                  2회
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-sm bg-amber-500/35" />
                  3회+ 과열
                </span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-9 gap-1.5 sm:grid-cols-15">
              {Array.from({ length: 45 }, (_, idx) => {
                const n = idx + 1;
                const count = balance.numberFrequency[n] ?? 0;
                const cellTone =
                  count >= 3
                    ? 'border-amber-500/50 bg-amber-500/20 text-amber-700 dark:text-amber-300 font-extrabold'
                    : count === 2
                      ? 'border-primary-purple/40 bg-primary-purple/20 text-primary-purple font-bold'
                      : count === 1
                        ? 'border-primary-cyan/40 bg-primary-cyan/15 text-primary-cyan font-bold'
                        : 'border-glass-border bg-surface/50 text-dim';
                return (
                  <div
                    key={n}
                    title={`${n}번: ${count}회 포함`}
                    className={`flex flex-col items-center justify-center rounded-lg border py-1.5 text-xs tabular-nums ${cellTone}`}
                  >
                    <span>{n}</span>
                    {count > 0 && (
                      <span className="text-[0.6rem] opacity-80">
                        {count}회
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Collapsible Direct Manual Add (Native details/summary) */}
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
                직접 6개 번호 골라서 조합 추가하기
              </span>
              <span className="text-xs font-normal text-muted">
                {selectedNumbers.length} / 6 선택됨
              </span>
            </summary>

            <div className="mt-4 border-t border-glass-border pt-4">
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-center">
                <div className="lg:col-span-5">
                  <div className="mx-auto max-w-[320px] rounded-2xl border-2 border-[#c62828]/45 bg-[#fffaf8] p-3 shadow-xs dark:border-[#e57373]/40 dark:bg-[#1f1618]">
                    <div className="mb-2 flex items-center justify-between border-b border-[#c62828]/25 pb-1.5 dark:border-[#e57373]/25">
                      <span className="font-display text-[0.7rem] font-extrabold tracking-wider text-[#c62828] dark:text-[#ef9a9a]">
                        LOTTO 6/45 OMR
                      </span>
                      <span className="rounded bg-[#c62828] px-1.5 py-0.5 text-[0.65rem] font-bold text-white tabular-nums">
                        {selectedNumbers.length} / 6
                      </span>
                    </div>
                    <div className="grid grid-cols-7 gap-x-1 gap-y-1.5">
                      {Array.from({ length: 49 }, (_, idx) => {
                        const n = idx + 1;
                        if (n > 45) {
                          return (
                            <div
                              key={`empty-${n}`}
                              aria-hidden="true"
                              className="h-8"
                            />
                          );
                        }
                        const active = selectedNumbers.includes(n);
                        const isDisabled =
                          !active && selectedNumbers.length >= 6;
                        return (
                          <button
                            key={n}
                            type="button"
                            disabled={isDisabled}
                            onClick={() => toggleNumber(n)}
                            aria-pressed={active}
                            className={`relative flex h-8 items-center justify-center rounded-sm border-none bg-transparent p-0 ${
                              isDisabled
                                ? 'cursor-not-allowed opacity-35'
                                : 'cursor-pointer opacity-100'
                            }`}
                          >
                            <span className="flex h-[26px] w-[22px] items-center justify-center border-y border-[#c62828]/45 bg-[#c62828]/[0.03] text-[0.72rem] font-extrabold text-[#c62828] tabular-nums dark:border-[#e57373]/45 dark:text-[#ef9a9a]">
                              {n}
                            </span>
                            {active && (
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute h-[28px] w-[4.5px] rotate-12 rounded-[1.5px] bg-[#1c1c1c] opacity-90 dark:bg-primary-cyan"
                              />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-3 lg:col-span-7">
                  <div className="min-h-[40px] flex items-center">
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
                        7×7 로또 용지에서 번호 6개를 마킹해 주세요.
                      </span>
                    )}
                  </div>
                  <input
                    type="text"
                    value={manualMemo}
                    onChange={(e) => setManualMemo(e.target.value)}
                    maxLength={120}
                    placeholder="메모 (선택, 예: 반자동 고정수)"
                    className="w-full rounded-xl border border-glass-border bg-surface px-3.5 py-2 text-xs text-main focus:border-primary-cyan focus:outline-none"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedNumbers([])}
                      className="btn-outline shrink-0 whitespace-nowrap cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold"
                    >
                      초기화
                    </button>
                    <button
                      type="button"
                      onClick={handleRandomPick}
                      className="btn-outline shrink-0 whitespace-nowrap cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold"
                    >
                      자동 채우기
                    </button>
                    <button
                      type="button"
                      disabled={submitting || selectedNumbers.length !== 6}
                      onClick={handleAddManual}
                      className="btn-neon btn-cyan shrink-0 whitespace-nowrap cursor-pointer rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-50"
                    >
                      {submitting ? '저장 중...' : '조합에 담기'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </details>

          {/* Portfolio Games List */}
          <div className="flex flex-col gap-3">
            <h2 className="m-0 text-base font-bold text-main">
              담긴 조합 목록 ({data.items.length})
            </h2>

            {data.items.length === 0 ? (
              <div className="bento-card flex flex-col items-center justify-center gap-3 py-12 text-center">
                <p className="m-0 text-sm font-semibold text-main">
                  아직 제 {data.targetEpisode}회에 담긴 조합이 없습니다.
                </p>
                <p className="m-0 max-w-md text-xs text-muted">
                  AI 번호 생성이나 역대 회차 백테스트에서 마음에 드는 번호를
                  담아두면 분산 점수와 토요일 자동 채점을 바로 확인할 수
                  있습니다.
                </p>
                <div className="mt-2 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => navigate('/generate')}
                    className="btn-neon btn-cyan cursor-pointer rounded-xl px-4 py-2 text-xs font-bold"
                  >
                    AI 번호 생성하기
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/backtest')}
                    className="btn-outline cursor-pointer rounded-xl px-4 py-2 text-xs font-semibold"
                  >
                    백테스트 먼저 해보기
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3">
                {data.items.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`bento-card flex flex-col justify-between gap-4 p-4 sm:flex-row sm:items-center ${
                      item.isPurchased ? 'border-emerald-500/40' : ''
                    }`}
                  >
                    <div className="flex flex-col gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-extrabold text-muted">
                          GAME {String.fromCharCode(65 + (idx % 26))}
                        </span>
                        <span className="rounded-md bg-surface px-2 py-0.5 text-[0.7rem] font-semibold text-muted">
                          {item.algorithmKey ||
                            SOURCE_BADGE[item.source] ||
                            item.source}
                        </span>
                        {item.isPurchased && (
                          <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[0.7rem] font-bold text-emerald-600 dark:text-emerald-400">
                            구매 완료
                          </span>
                        )}
                        {item.memo && (
                          <span className="text-xs text-muted">
                            · {item.memo}
                          </span>
                        )}
                      </div>
                      <LottoBalls numbers={item.numbers} />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleTogglePurchased(item)}
                        className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                          item.isPurchased
                            ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : 'border-glass-border bg-surface text-muted hover:text-main'
                        }`}
                      >
                        {item.isPurchased ? '구매 완료됨' : '구매 체크'}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          navigate('/backtest', {
                            state: { numbers: item.numbers },
                          })
                        }
                        className="btn-outline cursor-pointer rounded-xl px-3 py-1.5 text-xs font-semibold"
                      >
                        백테스트
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(item.id)}
                        className="cursor-pointer rounded-xl border border-glass-border bg-transparent px-3 py-1.5 text-xs font-semibold text-muted hover:border-rose-500/40 hover:text-rose-500"
                      >
                        삭제
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}

export default Portfolio;
