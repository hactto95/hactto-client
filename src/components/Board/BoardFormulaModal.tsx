import React, { useMemo, useRef, useState } from 'react';
import { API_BASE_URL } from '../../utils';
import {
  evaluateSafeMathExpression,
  formatFormulaValue,
} from '../../utils/safeMathParser';
import {
  calculateRoiSummary,
  DEFAULT_RANK_AMOUNTS,
  formatKrw,
  type RoiRowInput,
} from '../../utils/lottoRoiCalculator';
import type { WinningNumber, WinningNumberPrizeInfo } from '../../types';
import type { FormulaPayload, RoiSummaryPayload } from './boardWidgetNodes';

export interface BoardFormulaModalProps {
  initialTab?: 'math' | 'roi';
  initialFormula?: FormulaPayload | null;
  initialRoi?: RoiSummaryPayload | null;
  onSubmitFormula: (payload: FormulaPayload) => void;
  onSubmitRoi: (payload: RoiSummaryPayload) => void;
  onDelete?: () => void;
  onClose: () => void;
}

const episodePrizeCache = new Map<number, WinningNumberPrizeInfo | null>();

function makeEmptyRow(episode: number | null = null): RoiRowInput {
  return {
    episode,
    games: 5,
    wins: [0, 0, 0, 0, 0],
    prizeSource: 'default',
    rankAmounts: [...DEFAULT_RANK_AMOUNTS],
  };
}

const BoardFormulaModal: React.FC<BoardFormulaModalProps> = ({
  initialTab = 'math',
  initialFormula,
  initialRoi,
  onSubmitFormula,
  onSubmitRoi,
  onDelete,
  onClose,
}) => {
  const [tab, setTab] = useState<'math' | 'roi'>(
    initialRoi ? 'roi' : initialFormula ? 'math' : initialTab,
  );

  // Tab 1: Math Formula state
  const [label, setLabel] = useState(initialFormula?.label ?? '');
  const [expression, setExpression] = useState(
    initialFormula?.expression ?? '(50000 - 15000) / 15000 * 100',
  );
  const [format, setFormat] = useState<'number' | 'krw' | 'percent'>(
    initialFormula?.format ?? 'percent',
  );
  const [display, setDisplay] = useState<'inline' | 'card'>(
    initialFormula?.display ?? 'card',
  );

  const mathResult = useMemo(
    () => evaluateSafeMathExpression(expression),
    [expression],
  );

  // Tab 2: ROI state
  const [roiTitle, setRoiTitle] = useState(initialRoi?.title ?? '');
  const [afterTax, setAfterTax] = useState(initialRoi?.afterTax ?? true);
  const [rows, setRows] = useState<RoiRowInput[]>(() =>
    initialRoi && initialRoi.rows.length > 0
      ? initialRoi.rows.map((r) => ({
          ...r,
          wins: [...r.wins] as [number, number, number, number, number],
          rankAmounts: [...r.rankAmounts] as [
            number,
            number,
            number,
            number,
            number,
          ],
        }))
      : [makeEmptyRow(null)],
  );
  const [loadingRowIdx, setLoadingRowIdx] = useState<number | null>(null);
  const [expandedAmountsRowIdx, setExpandedAmountsRowIdx] = useState<
    number | null
  >(null);
  const fetchSeqRef = useRef(0);

  const roiSummary = useMemo(
    () => calculateRoiSummary(rows, afterTax),
    [rows, afterTax],
  );

  const fetchEpisodePrizes = async (rowIdx: number, episode: number) => {
    const seq = ++fetchSeqRef.current;
    setLoadingRowIdx(rowIdx);
    try {
      let prizeInfo: WinningNumberPrizeInfo | null | undefined =
        episodePrizeCache.get(episode);
      if (prizeInfo === undefined) {
        const res = await fetch(
          `${API_BASE_URL}/winning-numbers/${encodeURIComponent(String(episode))}`,
        );
        if (res.ok) {
          const json = await res.json();
          const wn = (json.data || json) as WinningNumber;
          prizeInfo = wn?.prizeInfo ?? null;
        } else {
          prizeInfo = null;
        }
        episodePrizeCache.set(episode, prizeInfo);
      }

      if (seq !== fetchSeqRef.current) return;

      setRows((prev) =>
        prev.map((row, idx) => {
          if (idx !== rowIdx || row.episode !== episode) return row;
          if (
            prizeInfo &&
            (prizeInfo.ranks[1].winAmount !== null ||
              prizeInfo.ranks[4].winAmount !== null)
          ) {
            return {
              ...row,
              prizeSource: 'actual',
              rankAmounts: [
                prizeInfo.ranks[1].winAmount ?? DEFAULT_RANK_AMOUNTS[0],
                prizeInfo.ranks[2].winAmount ?? DEFAULT_RANK_AMOUNTS[1],
                prizeInfo.ranks[3].winAmount ?? DEFAULT_RANK_AMOUNTS[2],
                prizeInfo.ranks[4].winAmount ?? DEFAULT_RANK_AMOUNTS[3],
                prizeInfo.ranks[5].winAmount ?? DEFAULT_RANK_AMOUNTS[4],
              ],
            };
          }
          return {
            ...row,
            prizeSource: 'default',
            rankAmounts: [...DEFAULT_RANK_AMOUNTS],
          };
        }),
      );
    } catch {
      // Fallback gracefully to default amounts
    } finally {
      if (seq === fetchSeqRef.current) {
        setLoadingRowIdx(null);
      }
    }
  };

  const handleEpisodeChange = (rowIdx: number, raw: string) => {
    const parsed = Number(raw.trim());
    const episode =
      raw.trim() && Number.isInteger(parsed) && parsed >= 1 && parsed <= 99999
        ? parsed
        : null;
    setRows((prev) =>
      prev.map((r, i) =>
        i === rowIdx
          ? {
              ...r,
              episode,
              prizeSource: episode ? r.prizeSource : 'default',
            }
          : r,
      ),
    );
  };

  const handleAddRow = () => {
    if (rows.length >= 20) return;
    const lastEp = rows[rows.length - 1]?.episode;
    const nextEp = lastEp ? lastEp + 1 : null;
    const nextIdx = rows.length;
    setRows((prev) => [...prev, makeEmptyRow(nextEp)]);
    if (nextEp) {
      void fetchEpisodePrizes(nextIdx, nextEp);
    }
  };

  const handleRemoveRow = (idx: number) => {
    if (rows.length <= 1) return;
    setRows((prev) => prev.filter((_, i) => i !== idx));
    if (expandedAmountsRowIdx === idx) setExpandedAmountsRowIdx(null);
  };

  const handleUpdateWin = (rowIdx: number, rankIdx: number, val: string) => {
    const num = Math.max(0, Math.min(100000, Math.trunc(Number(val) || 0)));
    setRows((prev) =>
      prev.map((r, i) => {
        if (i !== rowIdx) return r;
        const nextWins = [...r.wins] as [
          number,
          number,
          number,
          number,
          number,
        ];
        nextWins[rankIdx] = num;
        return { ...r, wins: nextWins };
      }),
    );
  };

  const handleUpdateRankAmount = (
    rowIdx: number,
    rankIdx: number,
    val: string,
  ) => {
    const num = Math.max(0, Math.trunc(Number(val) || 0));
    setRows((prev) =>
      prev.map((r, i) => {
        if (i !== rowIdx) return r;
        const nextAmounts = [...r.rankAmounts] as [
          number,
          number,
          number,
          number,
          number,
        ];
        nextAmounts[rankIdx] = num;
        return { ...r, prizeSource: 'custom', rankAmounts: nextAmounts };
      }),
    );
  };

  const handleInsertFormula = () => {
    if (!mathResult.ok) return;
    onSubmitFormula({
      label: label.trim().slice(0, 60),
      expression: expression.trim().slice(0, 120),
      result: mathResult.value,
      format,
      display,
    });
  };

  const handleInsertRoi = () => {
    if (rows.length === 0 || roiSummary.totalGames <= 0) return;
    onSubmitRoi({
      title: roiTitle.trim().slice(0, 80),
      afterTax,
      rows,
      summary: {
        totalGames: roiSummary.totalGames,
        totalCost: roiSummary.totalCost,
        totalPrize: roiSummary.totalPrize,
        netProfit: roiSummary.netProfit,
        roiPercent: roiSummary.roiPercent,
      },
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="수식 및 수익률 계산기"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-glass-border-strong bg-modal shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-glass-border px-5 py-3.5">
          <div>
            <h3 className="text-base font-extrabold text-main">
              함수 · 수익률 계산기 (fx)
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              사칙연산 수식 또는 회차별 실제 당첨금 기반 수익률(ROI) 카드를
              삽입합니다.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-surface-hover hover:text-main"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="flex gap-1 border-b border-glass-border bg-surface/60 px-5 py-2">
          <button
            type="button"
            onClick={() => setTab('math')}
            className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors ${
              tab === 'math'
                ? 'bg-primary-cyan text-white shadow-xs'
                : 'text-muted hover:text-main'
            }`}
          >
            사칙연산 수식
          </button>
          <button
            type="button"
            onClick={() => setTab('roi')}
            className={`cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors ${
              tab === 'roi'
                ? 'bg-primary-cyan text-white shadow-xs'
                : 'text-muted hover:text-main'
            }`}
          >
            회차별 당첨 · 수익률(ROI)
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {tab === 'math' ? (
            <>
              <div>
                <label className="mb-1 block text-xs font-semibold text-muted">
                  라벨 (선택)
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={label}
                  onChange={(e) => setLabel(e.target.value)}
                  placeholder="예: 5주 총 투자 대비 수익률"
                  className="w-full rounded-xl border border-glass-border bg-input px-3 py-2 text-sm text-main outline-none focus:border-primary-cyan"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-muted">
                  수식 입력 (+, -, *, /, 괄호, % 지원)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={expression}
                  onChange={(e) => setExpression(e.target.value)}
                  placeholder="예: (50000 - 15000) / 15000 * 100"
                  className="w-full rounded-xl border border-glass-border bg-input px-3 py-2.5 font-mono text-sm text-main outline-none focus:border-primary-cyan"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <span className="mb-1.5 block text-xs font-semibold text-muted">
                    표시 형식
                  </span>
                  <div className="flex gap-1.5">
                    {(
                      [
                        ['krw', '원 (₩)'],
                        ['percent', '백분율 (%)'],
                        ['number', '일반 숫자'],
                      ] as const
                    ).map(([val, text]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setFormat(val)}
                        className={`flex-1 cursor-pointer rounded-xl border py-1.5 text-xs font-bold ${
                          format === val
                            ? 'border-primary-cyan bg-primary-cyan/15 text-primary-cyan'
                            : 'border-glass-border bg-surface text-muted'
                        }`}
                      >
                        {text}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <span className="mb-1.5 block text-xs font-semibold text-muted">
                    삽입 형태
                  </span>
                  <div className="flex gap-1.5">
                    {(
                      [
                        ['card', '강조 수식 카드'],
                        ['inline', '문장 내 인라인 칩'],
                      ] as const
                    ).map(([val, text]) => (
                      <button
                        key={val}
                        type="button"
                        onClick={() => setDisplay(val)}
                        className={`flex-1 cursor-pointer rounded-xl border py-1.5 text-xs font-bold ${
                          display === val
                            ? 'border-primary-cyan bg-primary-cyan/15 text-primary-cyan'
                            : 'border-glass-border bg-surface text-muted'
                        }`}
                      >
                        {text}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Live Preview */}
              <div className="rounded-xl border border-glass-border bg-surface/70 p-4">
                <span className="block text-[0.7rem] font-semibold text-muted">
                  실시간 계산 결과
                </span>
                {mathResult.ok ? (
                  <div className="mt-1.5 flex items-baseline justify-between gap-2">
                    <span className="font-mono text-xs text-dim">
                      {expression.trim()} =
                    </span>
                    <span className="font-display text-2xl font-extrabold text-primary-cyan tabular-nums">
                      {formatFormulaValue(mathResult.value, format)}
                    </span>
                  </div>
                ) : (
                  <p className="mt-1.5 text-xs font-semibold text-red-500">
                    {mathResult.error}
                  </p>
                )}
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="min-w-[200px] flex-1">
                  <label className="mb-1 block text-xs font-semibold text-muted">
                    리포트 제목 (선택)
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={roiTitle}
                    onChange={(e) => setRoiTitle(e.target.value)}
                    placeholder="예: 1205~1209회 자동 구매 수익률 복기"
                    className="w-full rounded-xl border border-glass-border bg-input px-3 py-2 text-sm text-main outline-none focus:border-primary-cyan"
                  />
                </div>
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-glass-border bg-surface px-3 py-2 text-xs font-bold text-main">
                  <input
                    type="checkbox"
                    checked={afterTax}
                    onChange={(e) => setAfterTax(e.target.checked)}
                    className="h-4 w-4 accent-primary-cyan"
                  />
                  <span>세후(실수령) 계산</span>
                </label>
              </div>

              {/* Episode Rows */}
              <div className="space-y-2.5">
                {rows.map((row, rowIdx) => (
                  <div
                    key={rowIdx}
                    className="rounded-xl border border-glass-border bg-surface/60 p-3"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={1}
                          max={99999}
                          value={row.episode ?? ''}
                          onChange={(e) =>
                            handleEpisodeChange(rowIdx, e.target.value)
                          }
                          placeholder="회차"
                          className="w-20 rounded-lg border border-glass-border bg-input px-2 py-1.5 text-xs font-bold text-main tabular-nums outline-none focus:border-primary-cyan"
                        />
                        <button
                          type="button"
                          disabled={!row.episode || loadingRowIdx === rowIdx}
                          onClick={() => {
                            if (row.episode) {
                              void fetchEpisodePrizes(rowIdx, row.episode);
                            }
                          }}
                          className="cursor-pointer rounded-lg border border-primary-cyan/40 bg-primary-cyan/10 px-2 py-1.5 text-[0.7rem] font-bold text-primary-cyan hover:bg-primary-cyan/20 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {loadingRowIdx === rowIdx
                            ? '조회중...'
                            : '실제 당첨금 적용'}
                        </button>
                      </div>

                      <div className="flex items-center gap-1">
                        <span className="text-xs text-muted">구매</span>
                        <input
                          type="number"
                          min={1}
                          max={100000}
                          value={row.games}
                          onChange={(e) => {
                            const games = Math.max(
                              1,
                              Math.min(
                                100000,
                                Math.trunc(Number(e.target.value) || 1),
                              ),
                            );
                            setRows((prev) =>
                              prev.map((r, i) =>
                                i === rowIdx ? { ...r, games } : r,
                              ),
                            );
                          }}
                          className="w-16 rounded-lg border border-glass-border bg-input px-2 py-1.5 text-xs font-bold text-main tabular-nums outline-none focus:border-primary-cyan"
                        />
                        <span className="text-xs text-muted">게임</span>
                      </div>

                      <span
                        className={`rounded-md px-2 py-0.5 text-[0.68rem] font-bold ${
                          row.prizeSource === 'actual'
                            ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                            : row.prizeSource === 'custom'
                              ? 'bg-primary-purple/15 text-primary-purple'
                              : 'bg-surface-hover text-dim'
                        }`}
                      >
                        {row.prizeSource === 'actual'
                          ? '실제 당첨금 적용됨'
                          : row.prizeSource === 'custom'
                            ? '직접 수정'
                            : '기본 추정치'}
                      </span>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedAmountsRowIdx((prev) =>
                            prev === rowIdx ? null : rowIdx,
                          )
                        }
                        className="ml-auto cursor-pointer text-[0.7rem] font-semibold text-primary-cyan hover:underline"
                      >
                        {expandedAmountsRowIdx === rowIdx
                          ? '당첨금 접기'
                          : '1~5등 금액 수정'}
                      </button>

                      {rows.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveRow(rowIdx)}
                          aria-label="행 삭제"
                          className="cursor-pointer rounded-lg p-1 text-dim hover:bg-red-500/10 hover:text-red-500"
                        >
                          <svg
                            className="h-3.5 w-3.5"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                          >
                            <line x1="18" y1="6" x2="6" y2="18" />
                            <line x1="6" y1="6" x2="18" y2="18" />
                          </svg>
                        </button>
                      )}
                    </div>

                    {/* 1~5 Rank Win Counts */}
                    <div className="mt-2.5 grid grid-cols-5 gap-1.5">
                      {([1, 2, 3, 4, 5] as const).map((rank, rIdx) => (
                        <label
                          key={rank}
                          className="flex flex-col gap-0.5 text-[0.68rem] font-semibold text-muted"
                        >
                          <span>{rank}등 횟수</span>
                          <input
                            type="number"
                            min={0}
                            max={100000}
                            value={row.wins[rIdx]}
                            onChange={(e) =>
                              handleUpdateWin(rowIdx, rIdx, e.target.value)
                            }
                            className="w-full rounded-lg border border-glass-border bg-input px-2 py-1 text-xs font-bold text-main tabular-nums outline-none focus:border-primary-cyan"
                          />
                        </label>
                      ))}
                    </div>

                    {/* Optional Editable Rank Amounts */}
                    {expandedAmountsRowIdx === rowIdx && (
                      <div className="mt-2.5 grid grid-cols-2 gap-2 border-t border-glass-border pt-2.5 sm:grid-cols-5">
                        {([1, 2, 3, 4, 5] as const).map((rank, rIdx) => (
                          <label
                            key={rank}
                            className="flex flex-col gap-0.5 text-[0.66rem] text-dim"
                          >
                            <span>{rank}등 1인당(원)</span>
                            <input
                              type="number"
                              min={0}
                              value={row.rankAmounts[rIdx]}
                              onChange={(e) =>
                                handleUpdateRankAmount(
                                  rowIdx,
                                  rIdx,
                                  e.target.value,
                                )
                              }
                              className="w-full rounded-lg border border-glass-border bg-input px-2 py-1 text-[0.72rem] text-main tabular-nums outline-none focus:border-primary-cyan"
                            />
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                ))}

                {rows.length < 20 && (
                  <button
                    type="button"
                    onClick={handleAddRow}
                    className="w-full cursor-pointer rounded-xl border border-dashed border-glass-border-strong py-2 text-xs font-bold text-muted hover:border-primary-cyan hover:text-primary-cyan"
                  >
                    + 회차 추가 (최대 20행)
                  </button>
                )}
              </div>

              {/* Live ROI Summary */}
              <div className="rounded-xl border border-glass-border bg-surface/80 p-3.5">
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div>
                    <span className="block text-[0.68rem] text-muted">
                      총 투자금 ({roiSummary.totalGames}게임)
                    </span>
                    <span className="font-display text-sm font-extrabold text-main tabular-nums">
                      {formatKrw(roiSummary.totalCost)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[0.68rem] text-muted">
                      총 당첨금 ({afterTax ? '세후' : '세전'})
                    </span>
                    <span className="font-display text-sm font-extrabold text-main tabular-nums">
                      {formatKrw(roiSummary.totalPrize)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[0.68rem] text-muted">
                      순수익
                    </span>
                    <span
                      className={`font-display text-sm font-extrabold tabular-nums ${
                        roiSummary.netProfit > 0
                          ? 'text-emerald-500'
                          : roiSummary.netProfit < 0
                            ? 'text-red-500'
                            : 'text-main'
                      }`}
                    >
                      {roiSummary.netProfit > 0 ? '+' : ''}
                      {formatKrw(roiSummary.netProfit)}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[0.68rem] text-muted">
                      수익률 (ROI)
                    </span>
                    <span
                      className={`font-display text-base font-extrabold tabular-nums ${
                        roiSummary.roiPercent > 0
                          ? 'text-emerald-500'
                          : roiSummary.roiPercent < 0
                            ? 'text-red-500'
                            : 'text-main'
                      }`}
                    >
                      {roiSummary.roiPercent > 0 ? '+' : ''}
                      {roiSummary.roiPercent}%
                    </span>
                  </div>
                </div>
                {afterTax && (
                  <p className="mt-2 text-[0.68rem] text-dim">
                    ※ 200만원 이하 비과세, 1게임(1,000원) 공제 후 3억 이하 22% ·
                    초과분 33% (지급청구일 기준 예상치)
                  </p>
                )}
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 border-t border-glass-border px-5 py-3.5">
          <div>
            {onDelete && (
              <button
                type="button"
                onClick={onDelete}
                className="cursor-pointer rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-xs font-bold text-red-500 hover:bg-red-500/20"
              >
                위젯 삭제
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-glass-border bg-surface px-4 py-2 text-xs font-semibold text-muted hover:text-main"
            >
              취소
            </button>
            {tab === 'math' ? (
              <button
                type="button"
                disabled={!mathResult.ok}
                onClick={handleInsertFormula}
                className="cursor-pointer rounded-xl bg-primary-cyan px-4 py-2 text-xs font-bold text-white shadow-xs hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                수식 본문에 삽입
              </button>
            ) : (
              <button
                type="button"
                disabled={roiSummary.totalGames <= 0}
                onClick={handleInsertRoi}
                className="cursor-pointer rounded-xl bg-primary-cyan px-4 py-2 text-xs font-bold text-white shadow-xs hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
              >
                수익률 카드 본문에 삽입
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BoardFormulaModal;
