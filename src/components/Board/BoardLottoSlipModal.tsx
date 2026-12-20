import React, { useMemo, useState } from 'react';
import {
  getLottoBallBand,
  type LottoSlipGame,
  type LottoSlipMode,
  type LottoSlipPayload,
  type LottoSlipSlot,
} from './boardWidgetNodes';

const SLOTS: LottoSlipSlot[] = ['A', 'B', 'C', 'D', 'E'];
const ALL_NUMBERS = Array.from({ length: 45 }, (_, i) => i + 1);

interface DraftGame {
  slot: LottoSlipSlot;
  numbers: number[];
  manualCount: number;
  usedAuto: boolean;
}

export interface BoardLottoSlipModalProps {
  initialPayload?: LottoSlipPayload | null;
  onSubmit: (payload: LottoSlipPayload) => void;
  onDelete?: () => void;
  onClose: () => void;
}

function deriveMode(game: DraftGame): LottoSlipMode {
  if (!game.usedAuto) return 'manual';
  return game.manualCount === 0 ? 'auto' : 'semi';
}

function getBallClassByBand(band: string): string {
  switch (band) {
    case '1-10':
      return 'bg-yellow-400 text-slate-900';
    case '11-20':
      return 'bg-blue-500 text-white';
    case '21-30':
      return 'bg-red-500 text-white';
    case '31-40':
      return 'bg-slate-500 text-white';
    default:
      return 'bg-emerald-500 text-white';
  }
}

function makeInitialGames(initial?: LottoSlipPayload | null): DraftGame[] {
  if (initial && initial.games.length > 0) {
    return initial.games.map((g) => ({
      slot: g.slot,
      numbers: [...g.numbers].sort((a, b) => a - b),
      manualCount: g.mode === 'auto' ? 0 : g.mode === 'semi' ? 3 : 6,
      usedAuto: g.mode !== 'manual',
    }));
  }
  return [{ slot: 'A', numbers: [], manualCount: 0, usedAuto: false }];
}

const BoardLottoSlipModal: React.FC<BoardLottoSlipModalProps> = ({
  initialPayload,
  onSubmit,
  onDelete,
  onClose,
}) => {
  const [episodeInput, setEpisodeInput] = useState(
    initialPayload?.episode ? String(initialPayload.episode) : '',
  );
  const [memo, setMemo] = useState(initialPayload?.memo ?? '');
  const [games, setGames] = useState<DraftGame[]>(() =>
    makeInitialGames(initialPayload),
  );
  const [activeIdx, setActiveIdx] = useState(0);

  const activeGame = games[activeIdx] ?? games[0];
  const selectedSet = useMemo(
    () => new Set(activeGame?.numbers ?? []),
    [activeGame],
  );

  const completedGames: LottoSlipGame[] = useMemo(
    () =>
      games
        .filter((g) => g.numbers.length === 6)
        .map((g) => ({
          slot: g.slot,
          mode: deriveMode(g),
          numbers: [...g.numbers].sort((a, b) => a - b),
        })),
    [games],
  );

  const handleToggleNumber = (num: number) => {
    setGames((prev) =>
      prev.map((g, idx) => {
        if (idx !== activeIdx) return g;
        if (g.numbers.includes(num)) {
          const next = g.numbers.filter((n) => n !== num);
          return {
            ...g,
            numbers: next,
            manualCount: Math.max(0, Math.min(g.manualCount, next.length)),
            usedAuto: next.length === 0 ? false : g.usedAuto,
          };
        }
        if (g.numbers.length >= 6) return g;
        return {
          ...g,
          numbers: [...g.numbers, num].sort((a, b) => a - b),
          manualCount: g.manualCount + 1,
        };
      }),
    );
  };

  const handleAutoFill = () => {
    setGames((prev) =>
      prev.map((g, idx) => {
        if (idx !== activeIdx) return g;
        const base = g.numbers.length === 6 ? [] : [...g.numbers];
        const manualCount = g.numbers.length === 6 ? 0 : g.numbers.length;
        const pool = ALL_NUMBERS.filter((n) => !base.includes(n));
        while (base.length < 6 && pool.length > 0) {
          const r = Math.floor(Math.random() * pool.length);
          base.push(pool.splice(r, 1)[0]);
        }
        return {
          ...g,
          numbers: base.sort((a, b) => a - b),
          manualCount,
          usedAuto: true,
        };
      }),
    );
  };

  const handleClearActive = () => {
    setGames((prev) =>
      prev.map((g, idx) =>
        idx === activeIdx
          ? { ...g, numbers: [], manualCount: 0, usedAuto: false }
          : g,
      ),
    );
  };

  const handleAddGame = () => {
    if (games.length >= 5) return;
    const usedSlots = new Set(games.map((g) => g.slot));
    const nextSlot = SLOTS.find((s) => !usedSlots.has(s));
    if (!nextSlot) return;
    setGames((prev) => [
      ...prev,
      { slot: nextSlot, numbers: [], manualCount: 0, usedAuto: false },
    ]);
    setActiveIdx(games.length);
  };

  const handleRemoveGame = (idx: number) => {
    if (games.length <= 1) return;
    setGames((prev) => prev.filter((_, i) => i !== idx));
    setActiveIdx((prev) => Math.max(0, prev >= idx ? prev - 1 : prev));
  };

  const handleSubmit = () => {
    if (completedGames.length === 0) return;
    const parsedEp = Number(episodeInput.trim());
    const episode =
      episodeInput.trim() &&
      Number.isInteger(parsedEp) &&
      parsedEp >= 1 &&
      parsedEp <= 99999
        ? parsedEp
        : null;
    onSubmit({
      episode,
      memo: memo.trim().slice(0, 60),
      games: completedGames,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-3 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="로또 용지 번호 첨부"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-glass-border-strong bg-modal shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-glass-border px-5 py-3.5">
          <div>
            <h3 className="text-base font-extrabold text-main">
              로또 용지 번호 첨부
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              A~E 최대 5게임까지 6자리를 선택해 게시글에 첨부합니다.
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

        {/* Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Optional Episode & Memo */}
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="mb-1 block text-xs font-semibold text-muted">
                회차 (선택)
              </label>
              <input
                type="number"
                min={1}
                max={99999}
                value={episodeInput}
                onChange={(e) => setEpisodeInput(e.target.value)}
                placeholder="예: 1210"
                className="w-full rounded-xl border border-glass-border bg-input px-3 py-2 text-sm text-main outline-none focus:border-primary-cyan"
              />
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-xs font-semibold text-muted">
                메모 / 제목 (선택)
              </label>
              <input
                type="text"
                maxLength={60}
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
                placeholder="예: 제외수 적용 조합"
                className="w-full rounded-xl border border-glass-border bg-input px-3 py-2 text-sm text-main outline-none focus:border-primary-cyan"
              />
            </div>
          </div>

          {/* Slot Tabs A~E */}
          <div className="flex flex-wrap items-center gap-1.5">
            {games.map((g, idx) => {
              const done = g.numbers.length === 6;
              return (
                <div key={g.slot} className="inline-flex items-center">
                  <button
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    className={`cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                      idx === activeIdx
                        ? 'border-primary-cyan bg-primary-cyan/15 text-primary-cyan'
                        : done
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                          : 'border-glass-border bg-surface text-muted hover:text-main'
                    }`}
                  >
                    {g.slot} ({g.numbers.length}/6)
                  </button>
                  {games.length > 1 && idx === activeIdx && (
                    <button
                      type="button"
                      onClick={() => handleRemoveGame(idx)}
                      title={`${g.slot} 게임 삭제`}
                      aria-label={`${g.slot} 게임 삭제`}
                      className="ml-0.5 cursor-pointer rounded-lg p-1 text-dim hover:bg-red-500/10 hover:text-red-500"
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
              );
            })}
            {games.length < 5 && (
              <button
                type="button"
                onClick={handleAddGame}
                className="cursor-pointer rounded-xl border border-dashed border-glass-border-strong px-2.5 py-1.5 text-xs font-semibold text-muted hover:border-primary-cyan hover:text-primary-cyan"
              >
                + 게임 추가
              </button>
            )}
          </div>

          {/* Selected Preview Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-glass-border bg-surface/70 px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 rounded-md bg-primary-cyan/15 px-1.5 py-0.5 text-xs font-extrabold text-primary-cyan">
                {activeGame.slot}
              </span>
              {activeGame.numbers.length === 0 ? (
                <span className="text-xs text-dim">
                  아래 용지에서 6개 번호를 선택하세요
                </span>
              ) : (
                activeGame.numbers.map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => handleToggleNumber(num)}
                    title="클릭하여 선택 해제"
                    className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-xs font-extrabold tabular-nums shadow-xs ${getBallClassByBand(getLottoBallBand(num))}`}
                  >
                    {num}
                  </button>
                ))
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleAutoFill}
                className="cursor-pointer rounded-lg border border-primary-cyan/40 bg-primary-cyan/10 px-2.5 py-1 text-xs font-bold text-primary-cyan hover:bg-primary-cyan/20"
              >
                {activeGame.numbers.length > 0 && activeGame.numbers.length < 6
                  ? '나머지 자동'
                  : '자동 선택'}
              </button>
              <button
                type="button"
                onClick={handleClearActive}
                className="cursor-pointer rounded-lg border border-glass-border bg-surface px-2.5 py-1 text-xs font-semibold text-muted hover:text-main"
              >
                초기화
              </button>
            </div>
          </div>

          {/* 1~45 OMR Slip Grid */}
          <div className="rounded-xl border border-glass-border bg-surface/50 p-3">
            <div className="grid grid-cols-7 gap-1.5">
              {ALL_NUMBERS.map((num) => {
                const isSelected = selectedSet.has(num);
                const isFull = !isSelected && activeGame.numbers.length >= 6;
                return (
                  <button
                    key={num}
                    type="button"
                    disabled={isFull}
                    onClick={() => handleToggleNumber(num)}
                    className={`flex h-9 cursor-pointer items-center justify-center rounded-lg border text-xs font-extrabold tabular-nums transition-all ${
                      isSelected
                        ? `${getBallClassByBand(getLottoBallBand(num))} border-transparent shadow-sm scale-[1.03]`
                        : 'border-glass-border bg-card text-main hover:border-primary-cyan/60 disabled:cursor-not-allowed disabled:opacity-40'
                    }`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>
          </div>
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
            <button
              type="button"
              disabled={completedGames.length === 0}
              onClick={handleSubmit}
              className="cursor-pointer rounded-xl bg-primary-cyan px-4 py-2 text-xs font-bold text-white shadow-xs transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {completedGames.length > 0
                ? `${completedGames.length}게임 본문에 첨부`
                : '6자리 완성 필요'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BoardLottoSlipModal;
