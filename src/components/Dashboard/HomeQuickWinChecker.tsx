import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getBallStyle } from '../../utils';
import {
  calculateAfterTaxPrize,
  DEFAULT_RANK_AMOUNTS,
  formatKrw,
} from '../../utils/lottoRoiCalculator';
import type { WinningNumber } from '../../types';

const ALL_NUMBERS = Array.from({ length: 45 }, (_, i) => i + 1);

export interface HomeQuickWinCheckerProps {
  latestWinningNumber: WinningNumber;
}

interface CheckResult {
  rank: number | null;
  matchCount: number;
  bonusMatched: boolean;
  grossPrize: number;
  afterTaxPrize: number;
  sortedNumbers: number[];
}

export const HomeQuickWinChecker: React.FC<HomeQuickWinCheckerProps> = ({
  latestWinningNumber,
}) => {
  const navigate = useNavigate();
  const { isAuthenticated, requireAuthAction } = useAuth();
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [isPadOpen, setIsPadOpen] = useState(true);
  const [copiedResult, setCopiedResult] = useState(false);

  const selectedSet = useMemo(
    () => new Set(selectedNumbers),
    [selectedNumbers],
  );
  const mainWinning = useMemo(
    () => new Set(latestWinningNumber.numbers.slice(0, 6)),
    [latestWinningNumber.numbers],
  );
  const bonusWinning = latestWinningNumber.numbers[6];

  const checkResult: CheckResult | null = useMemo(() => {
    if (selectedNumbers.length !== 6) return null;
    const sortedNumbers = [...selectedNumbers].sort((a, b) => a - b);
    const matchCount = sortedNumbers.filter((n) => mainWinning.has(n)).length;
    const bonusMatched =
      bonusWinning !== undefined && sortedNumbers.includes(bonusWinning);

    let rank: number | null = null;
    if (matchCount === 6) rank = 1;
    else if (matchCount === 5 && bonusMatched) rank = 2;
    else if (matchCount === 5) rank = 3;
    else if (matchCount === 4) rank = 4;
    else if (matchCount === 3) rank = 5;

    let grossPrize = 0;
    if (rank !== null) {
      const actual =
        latestWinningNumber.prizeInfo?.ranks[rank as 1 | 2 | 3 | 4 | 5]
          ?.winAmount ?? null;
      grossPrize = actual !== null ? actual : DEFAULT_RANK_AMOUNTS[rank - 1];
    }

    return {
      rank,
      matchCount,
      bonusMatched,
      grossPrize,
      afterTaxPrize: calculateAfterTaxPrize(grossPrize),
      sortedNumbers,
    };
  }, [
    selectedNumbers,
    mainWinning,
    bonusWinning,
    latestWinningNumber.prizeInfo,
  ]);

  const handleToggleNumber = (num: number) => {
    setSelectedNumbers((prev) => {
      if (prev.includes(num)) {
        return prev.filter((n) => n !== num);
      }
      if (prev.length >= 6) return prev;
      return [...prev, num].sort((a, b) => a - b);
    });
  };

  const handleAutoFill = () => {
    setSelectedNumbers((prev) => {
      const base = prev.length === 6 ? [] : [...prev];
      const pool = ALL_NUMBERS.filter((n) => !base.includes(n));
      while (base.length < 6 && pool.length > 0) {
        const r = Math.floor(Math.random() * pool.length);
        base.push(pool.splice(r, 1)[0]);
      }
      return base.sort((a, b) => a - b);
    });
  };

  return (
    <div className="bento-card p-5 sm:p-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="m-0 text-sm font-extrabold text-main sm:text-base">
            제 {latestWinningNumber.episode}회 내 번호 초간편 당첨 확인기
          </h3>
          <p className="mt-0.5 mb-0 text-xs text-dim">
            아래 번호판에서 6개 번호를 탭하면 등수와 이번 회차 실제 당첨금(세후
            예상액 포함)을 즉시 계산합니다.
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleAutoFill}
            className="cursor-pointer rounded-lg border border-primary-cyan/40 bg-primary-cyan/10 px-2.5 py-1 text-xs font-bold text-primary-cyan hover:bg-primary-cyan/20"
          >
            {selectedNumbers.length > 0 && selectedNumbers.length < 6
              ? '나머지 자동'
              : '자동 선택'}
          </button>
          <button
            type="button"
            onClick={() => setSelectedNumbers([])}
            disabled={selectedNumbers.length === 0}
            className="cursor-pointer rounded-lg border border-glass-border bg-surface px-2.5 py-1 text-xs font-semibold text-muted hover:text-main disabled:cursor-not-allowed disabled:opacity-40"
          >
            초기화
          </button>
          <button
            type="button"
            onClick={() => setIsPadOpen((v) => !v)}
            className="cursor-pointer rounded-lg border border-glass-border bg-surface px-2.5 py-1 text-xs font-semibold text-muted hover:text-main"
          >
            {isPadOpen ? '번호판 접기' : '번호판 열기'}
          </button>
        </div>
      </div>

      {/* Selected 6 Ball Slots */}
      <div className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-glass-border bg-surface/60 px-3.5 py-3">
        <span className="mr-1 text-xs font-bold text-muted tabular-nums">
          선택 ({selectedNumbers.length}/6)
        </span>
        {Array.from({ length: 6 }, (_, idx) => {
          const num = selectedNumbers[idx];
          if (num !== undefined) {
            const isHit =
              checkResult !== null &&
              (mainWinning.has(num) || num === bonusWinning);
            return (
              <button
                key={num}
                type="button"
                onClick={() => handleToggleNumber(num)}
                title="클릭하여 선택 해제"
                className={`flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-xs font-extrabold tabular-nums shadow-xs transition-transform hover:scale-105 ${
                  checkResult !== null
                    ? isHit
                      ? 'ring-2 ring-primary-cyan'
                      : 'opacity-45'
                    : ''
                }`}
                style={getBallStyle(num)}
              >
                {num}
              </button>
            );
          }
          return (
            <button
              key={`empty-${idx}`}
              type="button"
              onClick={() => setIsPadOpen(true)}
              aria-label={`${idx + 1}번째 번호 선택`}
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-dashed border-glass-border-strong bg-card/50 text-xs font-bold text-dim hover:border-primary-cyan"
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      {/* Compact 1~45 Number Pad */}
      {isPadOpen && (
        <div className="mt-3 rounded-2xl border border-glass-border bg-surface/40 p-3">
          <div className="grid grid-cols-9 gap-1.5 sm:grid-cols-15">
            {ALL_NUMBERS.map((num) => {
              const isSelected = selectedSet.has(num);
              const isFull = !isSelected && selectedNumbers.length >= 6;
              return (
                <button
                  key={num}
                  type="button"
                  disabled={isFull}
                  onClick={() => handleToggleNumber(num)}
                  style={isSelected ? getBallStyle(num) : undefined}
                  className={`flex h-8 w-full cursor-pointer items-center justify-center rounded-lg border text-xs font-extrabold tabular-nums transition-all ${
                    isSelected
                      ? 'border-transparent shadow-sm scale-[1.04]'
                      : 'border-glass-border bg-card/80 text-main hover:border-primary-cyan/60 hover:text-primary-cyan disabled:cursor-not-allowed disabled:opacity-35'
                  }`}
                >
                  {num}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Instant Check Result */}
      {checkResult && (
        <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-glass-border bg-surface/80 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-lg px-2.5 py-1 text-xs font-extrabold ${
                  checkResult.rank !== null
                    ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                    : 'bg-surface-hover text-main'
                }`}
              >
                {checkResult.rank !== null
                  ? `${checkResult.rank}등 당첨`
                  : '아쉽게 낙첨'}
              </span>
              <span className="text-xs font-semibold text-muted">
                당첨번호 {checkResult.matchCount}개 일치
                {checkResult.bonusMatched ? ' · 보너스 볼 일치' : ''}
              </span>
            </div>
            {checkResult.rank !== null ? (
              <div className="flex flex-wrap items-baseline gap-1.5">
                <span className="font-display text-base font-extrabold text-main tabular-nums">
                  {formatKrw(checkResult.grossPrize)}
                </span>
                {checkResult.afterTaxPrize !== checkResult.grossPrize && (
                  <span className="text-xs font-bold text-primary-cyan tabular-nums">
                    (세후 예상 {formatKrw(checkResult.afterTaxPrize)})
                  </span>
                )}
              </div>
            ) : (
              <span className="text-xs text-dim">
                선택한 조합의 패턴 강점과 통계 균형을 무료로 분석해 보세요.
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                navigate('/analyze', {
                  state: { prefillGameA: checkResult.sortedNumbers },
                })
              }
              className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-xl bg-primary-cyan px-4 text-xs font-bold text-white shadow-xs transition-opacity hover:opacity-90"
            >
              {isAuthenticated ? '이 번호 정밀 분석 →' : '이 번호 무료 분석 →'}
            </button>
            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => navigate('/board')}
                className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-xl border border-glass-border-strong bg-card px-3.5 text-xs font-semibold text-main transition-colors hover:border-primary-cyan/50 hover:text-primary-cyan"
              >
                커뮤니티 공유
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={async () => {
                    const summary = `제 ${latestWinningNumber.episode}회 내 번호 [${checkResult.sortedNumbers.join(', ')}] → ${
                      checkResult.rank !== null
                        ? `${checkResult.rank}등 당첨 (${formatKrw(checkResult.grossPrize)})`
                        : `낙첨 (${checkResult.matchCount}개 일치)`
                    }`;
                    try {
                      await navigator.clipboard.writeText(summary);
                      setCopiedResult(true);
                      window.setTimeout(() => setCopiedResult(false), 2000);
                    } catch {
                      // ignore clipboard permission errors
                    }
                  }}
                  className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-xl border border-glass-border-strong bg-card px-3.5 text-xs font-semibold text-main transition-colors hover:border-primary-cyan/50 hover:text-primary-cyan"
                >
                  {copiedResult ? '결과 복사됨' : '결과 복사'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    requireAuthAction(() => navigate('/board'), {
                      title: '커뮤니티 공유는 로그인 후 이용할 수 있습니다',
                      desc: '로그인하면 당첨 결과와 로또 용지·수익률 카드를 커뮤니티에 바로 공유할 수 있습니다.',
                    })
                  }
                  className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-xl border border-glass-border bg-surface px-3.5 text-xs font-semibold text-muted transition-colors hover:border-primary-cyan/40 hover:text-primary-cyan"
                >
                  로그인 후 공유
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
