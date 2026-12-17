import { useCallback, useEffect, useState } from 'react';
import {
  fetchGlobalBriefingByRound,
  fetchGlobalBriefings,
} from '../../services/chatLoungeApi';
import type { GlobalBriefingItem } from '../../types/chatLounge';
import { getLottoBallColorClass } from '../../utils/lottoMessageParser';
import { AiSparkleIcon, BarChartIcon, InfoCircleIcon } from './LoungeIcons';

interface RoundBriefingArchiveModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialRound?: number | null;
}

export function RoundBriefingArchiveModal({
  isOpen,
  onClose,
  initialRound = null,
}: RoundBriefingArchiveModalProps) {
  const [items, setItems] = useState<GlobalBriefingItem[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingList, setLoadingList] = useState(false);

  const [selectedRound, setSelectedRound] = useState<number | null>(
    initialRound,
  );
  const [detail, setDetail] = useState<GlobalBriefingItem | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadList = useCallback(async (targetPage: number) => {
    setLoadingList(true);
    setError(null);
    try {
      const res = await fetchGlobalBriefings(targetPage, 10);
      setItems(res.items ?? []);
      setPage(res.page ?? targetPage);
      setTotalPages(Math.max(1, res.totalPages ?? 1));
      return res.items ?? [];
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : '브리핑 목록을 불러오지 못했습니다.',
      );
      return [];
    } finally {
      setLoadingList(false);
    }
  }, []);

  const loadRoundDetail = useCallback(async (round: number) => {
    setSelectedRound(round);
    setLoadingDetail(true);
    setError(null);
    try {
      const data = await fetchGlobalBriefingByRound(round);
      setDetail(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : '회차 브리핑 상세를 불러오지 못했습니다.',
      );
      setDetail(null);
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;

    void (async () => {
      const list = await loadList(1);
      if (!active) return;
      const targetRound = initialRound ?? list[0]?.round ?? null;
      if (targetRound !== null) {
        await loadRoundDetail(targetRound);
      } else {
        setDetail(null);
      }
    })();

    return () => {
      active = false;
    };
  }, [isOpen, initialRound, loadList, loadRoundDetail]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const matchedSet = new Set(
    detail?.retrospectiveComparison?.matchedMentionedNumbers ?? [],
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="회차별 AI 종합 브리핑 아카이브"
    >
      <div
        className="flex max-h-[86vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-glass-border bg-modal shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-glass-border px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500 dark:text-amber-300">
              <AiSparkleIcon className="h-4 w-4" />
            </span>
            <div>
              <h3 className="m-0 text-base font-extrabold text-main">
                회차별 AI 종합 브리핑 아카이브
              </h3>
              <p className="m-0 text-xs text-dim">
                매주 토요일 18:00 추첨 전 생성된 커뮤니티 종합 브리핑 및 사후
                통계 회고
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-glass-border bg-surface text-muted transition-colors hover:bg-surface-hover hover:text-main"
          >
            ✕
          </button>
        </div>

        {/* Body: 2-column responsive layout */}
        <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[240px_1fr]">
          {/* Left: Round List */}
          <div className="flex flex-col border-b border-glass-border md:border-r md:border-b-0 overflow-y-auto max-h-48 md:max-h-none bg-surface/40">
            <div className="p-3 space-y-1.5 flex-1">
              {loadingList ? (
                <div className="py-8 text-center text-xs text-dim">
                  목록 불러오는 중...
                </div>
              ) : items.length === 0 ? (
                <div className="py-8 text-center text-xs text-dim">
                  아직 공개된 회차별 브리핑이 없습니다.
                </div>
              ) : (
                items.map((item) => {
                  const isActive = selectedRound === item.round;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => void loadRoundDetail(item.round)}
                      className={`w-full cursor-pointer rounded-xl border px-3 py-2.5 text-left transition-all ${
                        isActive
                          ? 'border-violet-500/40 bg-violet-500/10 text-main shadow-2xs'
                          : 'border-transparent bg-transparent text-muted hover:bg-surface-hover hover:text-main'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-extrabold">
                          제 {item.round}회차
                        </span>
                        <span className="text-[0.7rem] text-dim">
                          {item.summaryDate}
                        </span>
                      </div>
                      <p className="m-0 mt-1 line-clamp-1 text-xs text-dim">
                        {item.content?.headline || item.title}
                      </p>
                    </button>
                  );
                })
              )}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-glass-border px-3 py-2 text-xs">
                <button
                  type="button"
                  disabled={page <= 1 || loadingList}
                  onClick={() => void loadList(page - 1)}
                  className="cursor-pointer rounded-md border border-glass-border bg-card px-2 py-1 text-muted disabled:opacity-40"
                >
                  이전
                </button>
                <span className="text-dim">
                  {page} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages || loadingList}
                  onClick={() => void loadList(page + 1)}
                  className="cursor-pointer rounded-md border border-glass-border bg-card px-2 py-1 text-muted disabled:opacity-40"
                >
                  다음
                </button>
              </div>
            )}
          </div>

          {/* Right: Selected Round Detail */}
          <div className="overflow-y-auto p-5">
            {error && (
              <div className="mb-4 rounded-xl border border-error/30 bg-error/10 px-3.5 py-2.5 text-xs text-error">
                {error}
              </div>
            )}

            {loadingDetail ? (
              <div className="py-16 text-center text-sm text-dim">
                브리핑 상세를 불러오는 중...
              </div>
            ) : !detail ? (
              <div className="py-16 text-center text-sm text-dim">
                왼쪽에서 회차를 선택하면 종합 브리핑과 사후 회고를 확인할 수
                있습니다.
              </div>
            ) : (
              <div className="space-y-5">
                {/* Title & Meta */}
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className="rounded-full bg-violet-500/15 border border-violet-500/30 px-2.5 py-0.5 text-xs font-extrabold text-violet-600 dark:text-violet-300">
                      제 {detail.round}회차 종합 브리핑
                    </span>
                    <span className="text-xs text-dim">
                      {detail.summaryDate} · 분석 메시지{' '}
                      {detail.sourceMessageCount.toLocaleString()}건
                    </span>
                  </div>
                  <h4 className="m-0 text-lg font-extrabold text-main leading-snug">
                    {detail.content?.headline || detail.title}
                  </h4>
                </div>

                {/* Mentioned Numbers */}
                {Array.isArray(detail.mentionedNumbers) &&
                  detail.mentionedNumbers.length > 0 && (
                    <div className="rounded-xl border border-glass-border bg-surface/60 p-3.5">
                      <div className="mb-2 text-xs font-bold text-muted">
                        추첨 전 커뮤니티 최다 언급 번호 TOP{' '}
                        {detail.mentionedNumbers.length}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {detail.mentionedNumbers.map((item) => {
                          const isMatched = matchedSet.has(item.number);
                          return (
                            <div
                              key={item.number}
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 ${
                                isMatched
                                  ? 'border-emerald-500/60 bg-emerald-500/10 ring-2 ring-emerald-400/40'
                                  : 'border-glass-border bg-card'
                              }`}
                            >
                              <span
                                className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-extrabold ring-1 ${getLottoBallColorClass(item.number)}`}
                              >
                                {item.number}
                              </span>
                              <span className="text-xs font-semibold text-main">
                                {item.uniqueUsers}명
                              </span>
                              {isMatched && (
                                <span className="rounded-full bg-emerald-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                                  적중
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                {/* Key Points */}
                {Array.isArray(detail.content?.keyPoints) &&
                  detail.content.keyPoints.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-xs font-bold text-muted">
                        핵심 토론 요약
                      </div>
                      <ul className="m-0 list-none space-y-2 p-0">
                        {detail.content.keyPoints.map((pt, i) => (
                          <li
                            key={i}
                            className="flex items-start gap-2.5 rounded-xl border border-glass-border bg-surface/40 px-3.5 py-2.5 text-sm leading-relaxed text-main"
                          >
                            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-violet-500/15 text-[0.7rem] font-extrabold text-violet-600 dark:text-violet-300">
                              {i + 1}
                            </span>
                            <span>{pt}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                {/* Sentiment Note */}
                {detail.content?.sentimentNote && (
                  <div className="rounded-xl border border-glass-border bg-surface/40 px-3.5 py-3">
                    <div className="mb-1 text-xs font-bold text-muted">
                      커뮤니티 분위기
                    </div>
                    <p className="m-0 text-sm text-main/90 leading-relaxed">
                      {detail.content.sentimentNote}
                    </p>
                  </div>
                )}

                {/* Retrospective Comparison (only when drawn) */}
                {detail.retrospectiveComparison && (
                  <div className="rounded-2xl border border-emerald-500/35 bg-gradient-to-br from-emerald-500/8 via-card to-primary-cyan/8 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <h5 className="m-0 text-sm font-extrabold text-main flex items-center gap-1.5">
                        <BarChartIcon className="h-4 w-4 text-emerald-500" />
                        <span>해당 회차 커뮤니티 최다 언급 번호 통계 회고</span>
                      </h5>
                      <span className="rounded-full bg-emerald-500/15 border border-emerald-500/35 px-2.5 py-0.5 text-xs font-extrabold text-emerald-600 dark:text-emerald-300">
                        상위 언급 중{' '}
                        {
                          detail.retrospectiveComparison.matchedMentionedNumbers
                            .length
                        }
                        개 일치
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs font-semibold text-muted mr-1">
                        실제 당첨번호
                      </span>
                      {detail.retrospectiveComparison.winningNumbers.map(
                        (num) => {
                          const hit = matchedSet.has(num);
                          return (
                            <span
                              key={num}
                              className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold ring-1 transition-transform ${getLottoBallColorClass(num)} ${
                                hit
                                  ? 'ring-2 ring-emerald-400 scale-110 shadow-md'
                                  : 'opacity-85'
                              }`}
                            >
                              {num}
                            </span>
                          );
                        },
                      )}
                      <span className="mx-1 text-xs font-bold text-dim">+</span>
                      <span
                        title="보너스 번호"
                        className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold ring-2 ring-dashed ring-amber-400 ${getLottoBallColorClass(detail.retrospectiveComparison.bonusNumber)}`}
                      >
                        {detail.retrospectiveComparison.bonusNumber}
                      </span>
                    </div>

                    {detail.retrospectiveComparison.matchedMentionedNumbers
                      .length > 0 && (
                      <p className="m-0 mt-2.5 text-xs text-muted">
                        일치한 최다 언급 번호:{' '}
                        <strong className="text-emerald-600 dark:text-emerald-300">
                          {detail.retrospectiveComparison.matchedMentionedNumbers
                            .map((n) => `#${n}`)
                            .join(', ')}
                        </strong>
                      </p>
                    )}
                  </div>
                )}

                {/* Disclaimer */}
                <p className="m-0 flex items-center gap-1.5 text-xs text-dim">
                  <InfoCircleIcon className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {detail.content?.disclaimer ||
                      'AI 요약은 커뮤니티 토론 정리이며 당첨을 보장하지 않습니다.'}
                  </span>
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
