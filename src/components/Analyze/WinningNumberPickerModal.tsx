import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { API_BASE_URL, getBallStyle } from '../../utils';
import {
  CloseIcon,
  HistoryClockIcon,
  SearchIcon,
} from '../Archive/ArchiveIcons';

interface WinningRoundItem {
  episode: number;
  numbers: number[];
  isDrawn?: boolean;
}

interface WinningNumberPickerModalProps {
  isOpen: boolean;
  targetGameLabel: string;
  onClose: () => void;
  onSelect: (numbers: number[], episode: number) => void;
}

export const WinningNumberPickerModal: React.FC<
  WinningNumberPickerModalProps
> = ({ isOpen, targetGameLabel, onClose, onSelect }) => {
  const [rounds, setRounds] = useState<WinningRoundItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [visibleCount, setVisibleCount] = useState(40);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || rounds.length > 0) return;
    let cancelled = false;
    const loadRounds = async () => {
      setLoading(true);
      try {
        const r = await fetch(`${API_BASE_URL}/winning-numbers`);
        const json = await r.json();
        if (cancelled) return;
        const list = Array.isArray(json?.data)
          ? json.data
          : Array.isArray(json)
            ? json
            : [];
        const drawn: WinningRoundItem[] = list
          .filter(
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (w: any) =>
              w.isDrawn !== false &&
              Array.isArray(w.numbers) &&
              w.numbers.length >= 6 &&
              w.numbers.slice(0, 6).every((n: number) => n >= 1 && n <= 45),
          )
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .map((w: any) => ({
            episode: Number(w.episode),
            numbers: w.numbers.slice(0, 7).map(Number),
            isDrawn: true,
          }))
          .sort(
            (a: WinningRoundItem, b: WinningRoundItem) => b.episode - a.episode,
          );
        setRounds(drawn);
      } catch {
        if (!cancelled) setRounds([]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    void loadRounds();
    return () => {
      cancelled = true;
    };
  }, [isOpen, rounds.length]);

  const filtered = useMemo(() => {
    const q = query.trim();
    if (!q) return rounds;
    return rounds.filter((r) => String(r.episode).includes(q));
  }, [rounds, query]);

  if (!isOpen) return null;

  return createPortal(
    <div
      className="admin-modal-overlay z-[1150]!"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="glass-card admin-modal-content max-w-[540px]! w-full text-left! overflow-hidden">
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-glass-border">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-primary-cyan/12 text-primary-cyan border border-primary-cyan/25">
              <HistoryClockIcon size={18} />
            </span>
            <div>
              <h3 className="m-0 text-base font-bold text-main">
                이전 당첨 회차 불러오기
              </h3>
              <p className="m-0 text-xs text-muted">
                선택한 회차의 당첨번호 6개가{' '}
                <strong className="text-primary-cyan">{targetGameLabel}</strong>
                에 입력됩니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="p-1.5 rounded-lg text-dim hover:text-main hover:bg-surface-hover transition-colors cursor-pointer bg-transparent border-none"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        {/* Search */}
        <div className="relative mt-4 mb-3">
          <SearchIcon
            size={15}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-dim pointer-events-none"
          />
          <input
            type="text"
            inputMode="numeric"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(40);
            }}
            placeholder="회차 번호 검색 (예: 1210)"
            className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-surface border border-glass-border text-sm text-main placeholder:text-dim focus:outline-none focus:border-primary-cyan"
          />
        </div>

        {/* List */}
        <div className="max-h-[52vh] overflow-y-auto flex flex-col gap-2 pr-1">
          {loading ? (
            <div className="py-12 text-center text-sm text-muted">
              역대 당첨 회차를 불러오는 중...
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-12 text-center text-sm text-dim">
              일치하는 회차가 없습니다.
            </div>
          ) : (
            <>
              {filtered.slice(0, visibleCount).map((round) => {
                const main6 = [...round.numbers.slice(0, 6)].sort(
                  (a, b) => a - b,
                );
                const bonus = round.numbers[6];
                return (
                  <button
                    key={round.episode}
                    type="button"
                    onClick={() => {
                      onSelect(main6, round.episode);
                      onClose();
                    }}
                    className="w-full flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3 px-3.5 py-2.5 rounded-xl bg-surface hover:bg-surface-hover border border-glass-border hover:border-primary-cyan/40 transition-all cursor-pointer text-left"
                  >
                    <span className="text-xs sm:text-sm font-bold text-main tabular-nums shrink-0 whitespace-nowrap min-w-[78px]">
                      제 {round.episode}회
                    </span>
                    <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap justify-start sm:justify-end">
                      {main6.map((n) => (
                        <span
                          key={n}
                          className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[0.72rem] font-extrabold shadow-xs tabular-nums shrink-0"
                          style={getBallStyle(n)}
                        >
                          {n}
                        </span>
                      ))}
                      {bonus ? (
                        <span className="ml-0.5 sm:ml-1 text-[0.68rem] font-semibold text-dim tabular-nums whitespace-nowrap shrink-0">
                          +{bonus}
                        </span>
                      ) : null}
                    </div>
                  </button>
                );
              })}
              {filtered.length > visibleCount && (
                <button
                  type="button"
                  onClick={() => setVisibleCount((prev) => prev + 50)}
                  className="mt-1 py-2 rounded-xl border border-glass-border bg-surface hover:bg-surface-hover text-xs font-semibold text-muted cursor-pointer"
                >
                  이전 회차 더 보기 ({filtered.length - visibleCount}개 남음)
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
};
