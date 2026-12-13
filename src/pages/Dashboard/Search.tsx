import { useState, useEffect, useMemo } from 'react';
import type { FormEvent } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { API_BASE_URL } from '../../utils';
import { exportWinningNumbersCsv } from '../../utils/statsUtils';
import {
  ANOMALY_TAG_META,
  analyzeEpisodeAnomaly,
  buildAnomalyReport,
} from '../../utils/anomalyAnalysis';
import type { EpisodeAnomalyResult } from '../../utils/anomalyAnalysis';
import {
  analyzeEpisodePairCorrelation,
  buildCorrelationSeries,
} from '../../utils/episodeCorrelation';
import type { CorrelatedEpisodeItem } from '../../utils/episodeCorrelation';
import { LottoBalls } from '../../components/LottoBall';
import { LottoAnalysisCard } from '../../components/LottoAnalysisCard';
import { EpisodeFlowMatrix } from '../../components/EpisodeFlowMatrix';
import type { WinningNumber } from '../../types';
import { SEO } from '../../components/SEO';

const DISPLAY_COUNT_OPTIONS = [20, 50, 100] as const;
type DisplayCount = (typeof DISPLAY_COUNT_OPTIONS)[number];
type ViewMode = 'list' | 'flow';

export function Search() {
  const { appendAuth, showAlert } = useApp();
  const [searchEpisode, setSearchEpisode] = useState('');
  const [searchResult, setSearchResult] = useState<WinningNumber | null>(null);
  const [searchError, setSearchError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [loading, setLoading] = useState(true);
  const [allWinningNumbers, setAllWinningNumbers] = useState<WinningNumber[]>(
    [],
  );
  const [selectedEpisode, setSelectedEpisode] = useState<WinningNumber | null>(
    null,
  );
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [displayCount, setDisplayCount] = useState<DisplayCount>(20);

  const anomalyMap = useMemo(() => {
    const map = new Map<number, EpisodeAnomalyResult>();
    if (allWinningNumbers.length === 0) return map;
    const report = buildAnomalyReport(allWinningNumbers);
    for (const ep of report.episodes) {
      map.set(ep.episode, ep);
    }
    return map;
  }, [allWinningNumbers]);

  const correlationSeries = useMemo(
    () => buildCorrelationSeries(allWinningNumbers, displayCount),
    [allWinningNumbers, displayCount],
  );

  const correlationMap = useMemo(() => {
    const map = new Map<number, CorrelatedEpisodeItem>();
    for (const item of correlationSeries.items) {
      map.set(item.episode, item);
    }
    return map;
  }, [correlationSeries.items]);

  const selectedDiagnostics = useMemo(() => {
    if (!selectedEpisode) return null;
    const anomaly =
      anomalyMap.get(selectedEpisode.episode) ??
      analyzeEpisodeAnomaly(selectedEpisode);

    // allWinningNumbers is sorted descending by episode
    const prevEpisode = allWinningNumbers.find(
      (wn) => wn.episode < selectedEpisode.episode,
    );
    const correlation = prevEpisode
      ? analyzeEpisodePairCorrelation(selectedEpisode, prevEpisode)
      : null;

    return {
      anomaly,
      correlation,
      prevEpisodeNumber: prevEpisode?.episode ?? null,
    };
  }, [selectedEpisode, anomalyMap, allWinningNumbers]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSelectedEpisode(null);
      }
    };

    if (selectedEpisode) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedEpisode]);

  const handleSelectEpisode = async (episode: number) => {
    try {
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/winning-numbers/${episode}`),
      );
      if (res.ok) {
        const data = await res.json();
        const result = data.data || data;
        setSelectedEpisode(result as WinningNumber);
      }
    } catch (err) {
      console.error('Failed to fetch episode details:', err);
    }
  };

  useEffect(() => {
    const fetchAllWinningNumbers = async () => {
      try {
        const res = await fetch(appendAuth(`${API_BASE_URL}/winning-numbers`));
        if (res.ok) {
          const data = await res.json();
          const result = (data.data || data || []) as WinningNumber[];
          const sorted = [...result].sort((a, b) => b.episode - a.episode);
          const drawnResults = sorted.filter((wn) => wn.isDrawn === true);
          setAllWinningNumbers(drawnResults);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchAllWinningNumbers();
  }, [appendAuth]);

  const handleSearchEpisode = async (e: FormEvent) => {
    e.preventDefault();
    setSearchError('');
    setSearchResult(null);
    if (!searchEpisode.trim() || isNaN(Number(searchEpisode))) {
      setSearchError('올바른 회차 번호를 입력해주세요.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/winning-numbers/${searchEpisode}`),
      );
      if (!res.ok) {
        if (res.status === 404) {
          throw new Error(`${searchEpisode}회차 당첨번호가 존재하지 않습니다.`);
        }
        throw new Error('회차 번호 검색 중 오류가 발생했습니다.');
      }
      const data = await res.json();
      const result = data.data || data;
      if (!result || !result.isDrawn) {
        throw new Error(
          `${searchEpisode}회차는 아직 추첨이 진행되지 않았습니다.`,
        );
      }
      setSearchResult(result as WinningNumber);
    } catch (err) {
      const error = err as Error;
      setSearchError(error.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <SEO
        title="역대 당첨번호 조회"
        description="동행복권 로또 6/45 역대 회차별 당첨번호 검색, 상세 패턴 분석 및 CSV 다운로드."
        canonical="https://hactto.com/search"
      />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-main sm:text-3xl">
            역대 당첨번호 조회
          </h1>
          <p className="mt-1 text-xs text-muted sm:text-sm">
            원하는 회차를 검색하거나 역대 추첨 결과를 클릭해 상세 분석을
            확인하세요.
          </p>
        </div>

        <button
          type="button"
          disabled={allWinningNumbers.length === 0}
          onClick={() => {
            exportWinningNumbersCsv(
              allWinningNumbers,
              'hactto-winning-numbers',
            );
            showAlert(
              'success',
              `역대 당첨번호 ${allWinningNumbers.length}회차 CSV 파일을 다운로드했습니다.`,
            );
          }}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-glass-border bg-card px-3.5 py-2 text-xs font-bold text-main shadow-xs transition-colors hover:border-primary-cyan/40 hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-45"
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="text-primary-cyan"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          <span>CSV 다운로드</span>
        </button>
      </div>

      {/* Search Bar Bento Card */}
      <form
        onSubmit={handleSearchEpisode}
        className="bento-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:p-5"
      >
        <input
          type="text"
          className="input-glow flex-1"
          placeholder="검색할 회차 번호 입력 (예: 1100)"
          value={searchEpisode}
          onChange={(e) => setSearchEpisode(e.target.value)}
          disabled={submitting}
        />
        <button
          className="btn-submit shrink-0 whitespace-nowrap px-6 py-3"
          type="submit"
          disabled={submitting}
        >
          {submitting ? '검색 중...' : '회차 조회'}
        </button>
      </form>

      {searchError && (
        <div className="rounded-2xl border border-error/30 bg-error/10 px-4 py-3 text-sm font-semibold text-error">
          ⚠ {searchError}
        </div>
      )}

      {searchResult && (
        <div
          onClick={() => handleSelectEpisode(searchResult.episode)}
          className="bento-card-interactive cursor-pointer border-primary-cyan/30 bg-primary-cyan/5 p-3.5 sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <span className="shrink-0 whitespace-nowrap rounded-lg bg-primary-cyan px-3 py-1 text-xs font-extrabold text-white">
              제 {searchResult.episode}회 검색 결과
            </span>
            <span className="shrink-0 whitespace-nowrap text-xs font-semibold text-primary-cyan">
              상세 분석 리포트 보기 →
            </span>
          </div>
          <LottoBalls numbers={searchResult.numbers} disableTooltip />
        </div>
      )}

      {/* Episode List Bento Card */}
      <div className="bento-card overflow-hidden p-0">
        <div className="flex flex-col gap-3 border-b border-glass-border px-3.5 py-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-base font-bold text-main">
              최근 {displayCount}개 회차 당첨 내역
            </h2>
            <p className="mt-0.5 text-xs text-dim">
              회차를 탭하거나 클릭하면 심층 분석 모달이 열립니다
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* View Mode Segmented Toggle */}
            <div
              role="tablist"
              aria-label="당첨 내역 보기 모드"
              className="inline-flex rounded-xl border border-glass-border bg-surface p-0.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'list'}
                onClick={() => setViewMode('list')}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  viewMode === 'list'
                    ? 'bg-card text-main shadow-xs'
                    : 'text-muted hover:text-main'
                }`}
              >
                목록 보기
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={viewMode === 'flow'}
                onClick={() => setViewMode('flow')}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-bold transition-colors ${
                  viewMode === 'flow'
                    ? 'bg-primary-cyan text-white shadow-xs'
                    : 'text-muted hover:text-main'
                }`}
              >
                회차 간 흐름 보기
              </button>
            </div>

            {/* Display Count Selector */}
            <div
              role="group"
              aria-label="표시 회차 수"
              className="inline-flex rounded-xl border border-glass-border bg-surface p-0.5"
            >
              {DISPLAY_COUNT_OPTIONS.map((count) => (
                <button
                  key={count}
                  type="button"
                  onClick={() => setDisplayCount(count)}
                  className={`cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-bold tabular-nums transition-colors ${
                    displayCount === count
                      ? 'bg-card text-primary-cyan shadow-xs'
                      : 'text-muted hover:text-main'
                  }`}
                >
                  {count}회
                </button>
              ))}
            </div>
          </div>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-dim">
            당첨 내역을 불러오고 있어요...
          </div>
        ) : allWinningNumbers.length === 0 ? (
          <div className="py-16 text-center text-sm text-dim">
            불러온 내역이 없습니다.
          </div>
        ) : viewMode === 'flow' ? (
          <EpisodeFlowMatrix
            items={correlationSeries.items}
            summary={correlationSeries.summary}
            anomalyMap={anomalyMap}
            onSelectEpisode={handleSelectEpisode}
          />
        ) : (
          <div className="divide-y divide-glass-border">
            {allWinningNumbers.slice(0, displayCount).map((wn) => {
              const corrItem = correlationMap.get(wn.episode);
              const overlapCount = corrItem?.correlation?.overlapCount ?? 0;
              const anomaly = anomalyMap.get(wn.episode);

              return (
                <div
                  key={wn.episode}
                  onClick={() => handleSelectEpisode(wn.episode)}
                  className="flex cursor-pointer flex-col justify-between gap-3 px-3.5 py-4 transition-colors hover:bg-surface sm:flex-row sm:items-center sm:px-6"
                >
                  <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
                    <span className="inline-flex min-w-[84px] shrink-0 items-center justify-center whitespace-nowrap rounded-xl bg-primary-cyan/10 px-3 py-1.5 font-display text-sm font-extrabold text-primary-cyan">
                      제 {wn.episode}회
                    </span>
                    {overlapCount > 0 && (
                      <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-lg border border-primary-cyan/25 bg-primary-cyan/10 px-2 py-0.5 text-[11px] font-bold text-primary-cyan">
                        이월 {overlapCount}
                      </span>
                    )}
                    {anomaly && anomaly.severity === 'EXTREME' && (
                      <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-lg border border-rose-500/30 bg-rose-500/15 px-2 py-0.5 text-[11px] font-bold text-rose-600 dark:text-rose-300">
                        심각 이상
                      </span>
                    )}
                    {anomaly && anomaly.severity === 'CAUTION' && (
                      <span className="inline-flex shrink-0 items-center whitespace-nowrap rounded-lg border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[11px] font-bold text-amber-600 dark:text-amber-300">
                        주의
                      </span>
                    )}
                    {wn.analysis && (
                      <span className="text-xs text-dim">
                        합계 {wn.analysis.sum} · 홀짝 {wn.analysis.odd}:
                        {wn.analysis.even}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <LottoBalls numbers={wn.numbers} disableTooltip />
                    <span className="hidden shrink-0 whitespace-nowrap text-xs font-semibold text-muted sm:inline-block">
                      상세 →
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {selectedEpisode &&
        createPortal(
          <div
            className="admin-modal-overlay"
            onClick={() => setSelectedEpisode(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[90vh] w-[95%] max-w-[800px] flex-col overflow-hidden rounded-3xl border border-glass-border bg-modal shadow-2xl sm:w-[90%]"
            >
              <div className="flex items-center justify-between border-b border-glass-border px-6 py-4">
                <div>
                  <h2 className="font-display text-lg font-extrabold text-main">
                    제 {selectedEpisode.episode}회 당첨 결과 상세 분석
                  </h2>
                  <p className="text-xs text-muted">
                    당첨 번호 조합 및 통계 데이터를 바탕으로 분석한
                    리포트입니다.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedEpisode(null)}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-none bg-surface text-dim transition-colors hover:bg-surface-hover hover:text-main"
                >
                  ✕
                </button>
              </div>

              <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-3.5 sm:p-6">
                {/* Pre-Episode Correlation & Anomaly Diagnostics Strip */}
                {selectedDiagnostics && (
                  <div className="rounded-2xl border border-glass-border bg-surface p-3.5 sm:p-4">
                    <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-main">
                          전 회차 대비 상관관계 &amp; 이상 진단
                        </span>
                        {selectedDiagnostics.prevEpisodeNumber !== null && (
                          <span className="text-[11px] text-dim">
                            (vs 제 {selectedDiagnostics.prevEpisodeNumber}회)
                          </span>
                        )}
                      </div>
                      <Link
                        to="/anomaly-detection"
                        onClick={() => setSelectedEpisode(null)}
                        className="inline-flex items-center gap-1 rounded-lg border border-primary-cyan/30 bg-primary-cyan/10 px-2.5 py-1 text-[11px] font-bold text-primary-cyan transition-colors hover:bg-primary-cyan/20"
                      >
                        이상 감지 전체 분석 →
                      </Link>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      {selectedDiagnostics.correlation ? (
                        <>
                          <span className="rounded-md border border-primary-cyan/30 bg-primary-cyan/10 px-2 py-0.5 font-bold text-primary-cyan">
                            이월수:{' '}
                            {selectedDiagnostics.correlation.carryoverNumbers
                              .length > 0
                              ? selectedDiagnostics.correlation.carryoverNumbers.join(
                                  ', ',
                                )
                              : '없음'}
                          </span>

                          {selectedDiagnostics.correlation.bonusCarryoverNumbers
                            .length > 0 && (
                            <span className="rounded-md border border-purple-500/30 bg-purple-500/15 px-2 py-0.5 font-bold text-purple-600 dark:text-purple-300">
                              보너스 이월:{' '}
                              {selectedDiagnostics.correlation.bonusCarryoverNumbers.join(
                                ', ',
                              )}
                            </span>
                          )}

                          <span className="rounded-md border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 font-bold text-amber-600 dark:text-amber-300">
                            이웃수 (±1):{' '}
                            {selectedDiagnostics.correlation.neighborNumbers
                              .length > 0
                              ? selectedDiagnostics.correlation.neighborNumbers.join(
                                  ', ',
                                )
                              : '없음'}
                          </span>

                          <span
                            className={`rounded-md border px-2 py-0.5 font-bold tabular-nums ${
                              selectedDiagnostics.correlation.sumDelta > 0
                                ? 'border-rose-500/25 bg-rose-500/10 text-rose-600 dark:text-rose-300'
                                : selectedDiagnostics.correlation.sumDelta < 0
                                  ? 'border-sky-500/25 bg-sky-500/10 text-sky-600 dark:text-sky-300'
                                  : 'border-glass-border bg-card text-dim'
                            }`}
                          >
                            Δ합계{' '}
                            {selectedDiagnostics.correlation.sumDelta > 0
                              ? `+${selectedDiagnostics.correlation.sumDelta}`
                              : selectedDiagnostics.correlation.sumDelta}
                          </span>
                        </>
                      ) : (
                        <span className="rounded-md border border-glass-border bg-card px-2 py-0.5 font-medium text-dim">
                          비교할 직전 회차 없음
                        </span>
                      )}

                      <span className="mx-0.5 hidden h-3.5 w-px bg-glass-border sm:inline-block" />

                      {selectedDiagnostics.anomaly.severity === 'EXTREME' ? (
                        <span className="rounded-md border border-rose-500/30 bg-rose-500/15 px-2 py-0.5 font-bold text-rose-600 dark:text-rose-300">
                          심각 이상 ({selectedDiagnostics.anomaly.anomalyScore}
                          점)
                        </span>
                      ) : selectedDiagnostics.anomaly.severity === 'CAUTION' ? (
                        <span className="rounded-md border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 font-bold text-amber-600 dark:text-amber-300">
                          주의 ({selectedDiagnostics.anomaly.anomalyScore}점)
                        </span>
                      ) : (
                        <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 font-bold text-emerald-600 dark:text-emerald-300">
                          정상 범위 ({selectedDiagnostics.anomaly.anomalyScore}
                          점)
                        </span>
                      )}

                      {selectedDiagnostics.anomaly.tags.map((tagCode) => {
                        const meta = ANOMALY_TAG_META[tagCode];
                        const detail =
                          selectedDiagnostics.anomaly.tagDetails[tagCode];
                        return (
                          <span
                            key={tagCode}
                            className={`rounded-md border px-2 py-0.5 font-bold ${meta.badgeClass}`}
                          >
                            {meta.shortLabel}
                            {detail ? ` (${detail})` : ''}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                <LottoAnalysisCard
                  numbers={selectedEpisode.numbers}
                  analysis={selectedEpisode.analysis}
                />
              </div>

              <div className="border-t border-glass-border bg-surface/50 px-6 py-4">
                <button
                  type="button"
                  className="btn-submit w-full py-2.5"
                  onClick={() => setSelectedEpisode(null)}
                >
                  확인
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
export default Search;
