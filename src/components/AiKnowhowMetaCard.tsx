import {
  type WeeklyKnowhowMetadata,
  getLottoBallColorClass,
} from '../types/aiPostMetadata';

interface AiKnowhowMetaCardProps {
  metadata: WeeklyKnowhowMetadata;
}

function formatWeatherDisplay(raw: unknown): string {
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    return !trimmed || trimmed === '[object Object]'
      ? '기상 정보 없음'
      : trimmed;
  }
  if (!raw || typeof raw !== 'object') return '기상 정보 없음';
  const obj = raw as {
    conditionLabel?: unknown;
    minTemp?: unknown;
    maxTemp?: unknown;
    avgHumidity?: unknown;
  };
  const parts: string[] = [];
  if (typeof obj.conditionLabel === 'string' && obj.conditionLabel.trim()) {
    parts.push(obj.conditionLabel.trim());
  }
  const hasMin =
    typeof obj.minTemp === 'number' && Number.isFinite(obj.minTemp);
  const hasMax =
    typeof obj.maxTemp === 'number' && Number.isFinite(obj.maxTemp);
  if (hasMin && hasMax) {
    parts.push(
      `최저 ${(obj.minTemp as number).toFixed(1)}°C / 최고 ${(obj.maxTemp as number).toFixed(1)}°C`,
    );
  }
  if (
    typeof obj.avgHumidity === 'number' &&
    Number.isFinite(obj.avgHumidity)
  ) {
    parts.push(`습도 ${Math.round(obj.avgHumidity)}%`);
  }
  return parts.length > 0 ? parts.join(' · ') : '기상 정보 없음';
}

export function AiKnowhowMetaCard({ metadata }: AiKnowhowMetaCardProps) {
  const { onePick, weatherSimilarity, targetRound } = metadata;
  const overlapSet = new Set(weatherSimilarity?.overlappingNumbers || []);

  return (
    <div className="mb-5 flex flex-col gap-3 text-left">
      {/* 1. Friday Shorts AI ONE-PICK Card */}
      <div className="p-3.5 sm:p-4 rounded-2xl bg-primary-cyan/5 border border-primary-cyan/25">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div className="flex flex-wrap items-center gap-2 min-w-0">
            <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-primary-cyan/20 text-primary-cyan border border-primary-cyan/30 whitespace-nowrap shrink-0">
              제 {targetRound}회 AI ONE-PICK
            </span>
            <span className="text-xs text-muted font-medium truncate">
              {onePick.algorithmName}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5 text-xs text-muted">
            <span className="px-2 py-0.5 rounded bg-surface border border-glass-border whitespace-nowrap shrink-0">
              총합 <strong className="text-main">{onePick.sum}</strong>
            </span>
            <span className="px-2 py-0.5 rounded bg-surface border border-glass-border whitespace-nowrap shrink-0">
              홀짝 <strong className="text-main">{onePick.oddEvenRatio}</strong>
            </span>
            <span className="px-2 py-0.5 rounded bg-surface border border-glass-border whitespace-nowrap shrink-0">
              AC <strong className="text-main">{onePick.ac}</strong>
            </span>
          </div>
        </div>

        <div className="flex flex-nowrap items-center gap-1.5 sm:gap-2">
          {onePick.numbers.map((num) => {
            const isOverlap = overlapSet.has(num);
            return (
              <span
                key={num}
                className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full inline-flex items-center justify-center font-extrabold text-xs sm:text-sm shadow-sm shrink-0 ${getLottoBallColorClass(num)} ${
                  isOverlap
                    ? 'ring-2 ring-red-400 ring-offset-2 ring-offset-bg'
                    : ''
                }`}
                title={
                  isOverlap ? '날씨 유사도 1위 회차와 일치 번호' : undefined
                }
              >
                {num}
              </span>
            );
          })}
        </div>
      </div>

      {/* 2. Saturday Weather Similarity 1st Place & YouTube Shorts Card */}
      {weatherSimilarity && (
        <div className="p-3.5 sm:p-4 rounded-2xl bg-surface/80 border border-glass-border flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30 whitespace-nowrap shrink-0">
                날씨 유사도 1위 · {weatherSimilarity.similarityPercent}%
              </span>
              <span className="text-xs font-semibold text-main whitespace-nowrap shrink-0">
                제 {weatherSimilarity.matchedEpisode}회 (
                {weatherSimilarity.matchedDate})
              </span>
            </div>
            <span className="text-xs text-muted px-2 py-0.5 rounded-full bg-surface border border-glass-border whitespace-nowrap shrink-0">
              기상 패턴 기반 관전 지표
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-muted">
            <div className="p-2.5 rounded-xl bg-bg/50 border border-glass-border">
              <div className="text-[0.7rem] text-dim mb-0.5">
                오늘 서울 날씨 ({weatherSimilarity.todayDate})
              </div>
              <div className="text-main font-medium">
                {formatWeatherDisplay(weatherSimilarity.todayWeather)}
              </div>
            </div>
            <div className="p-2.5 rounded-xl bg-bg/50 border border-glass-border">
              <div className="text-[0.7rem] text-dim mb-0.5">
                제 {weatherSimilarity.matchedEpisode}회 당시 날씨
              </div>
              <div className="text-main font-medium">
                {formatWeatherDisplay(weatherSimilarity.matchedWeather)}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center sm:justify-between gap-2.5">
            <div className="flex flex-col gap-1.5">
              <span className="text-xs text-muted font-medium whitespace-nowrap">
                유사 1위 당첨번호
              </span>
              <div className="flex flex-nowrap items-center gap-1 sm:gap-1.5">
                {weatherSimilarity.matchedWinningNumbers.map((num) => {
                  const isOverlap = overlapSet.has(num);
                  return (
                    <span
                      key={num}
                      className={`w-7 h-7 rounded-full inline-flex items-center justify-center font-bold text-xs shrink-0 ${getLottoBallColorClass(num)} ${
                        isOverlap
                          ? 'ring-2 ring-red-400 ring-offset-1 ring-offset-bg'
                          : 'opacity-85'
                      }`}
                    >
                      {num}
                    </span>
                  );
                })}
                <span className="text-xs text-muted mx-0.5 shrink-0">+</span>
                <span
                  className={`w-7 h-7 rounded-full inline-flex items-center justify-center font-bold text-xs opacity-75 shrink-0 ${getLottoBallColorClass(weatherSimilarity.matchedBonusNumber)}`}
                >
                  {weatherSimilarity.matchedBonusNumber}
                </span>
              </div>
            </div>

            <div className="text-xs">
              {weatherSimilarity.overlappingNumbers.length > 0 ? (
                <span className="text-red-400 font-semibold">
                  AI ONE-PICK 일치:{' '}
                  {weatherSimilarity.overlappingNumbers.join(', ')} (
                  {weatherSimilarity.overlappingNumbers.length}개)
                </span>
              ) : (
                <span className="text-muted">일치 번호 0개 (참고용)</span>
              )}
            </div>
          </div>

          {weatherSimilarity.youtubeShortsUrl && (
            <a
              href={weatherSimilarity.youtubeShortsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 flex items-center justify-between gap-3 p-3 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-main no-underline transition-colors"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-lg bg-red-600 text-white inline-flex items-center justify-center shrink-0 font-bold text-xs">
                  ▶
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-main truncate">
                    토요일 날씨 유사도 유튜브 숏츠 보기
                  </div>
                  <div className="text-[0.7rem] text-dim truncate">
                    {weatherSimilarity.youtubeShortsUrl}
                  </div>
                </div>
              </div>
              <span className="text-xs font-bold text-red-400 shrink-0">
                열기 →
              </span>
            </a>
          )}
        </div>
      )}
    </div>
  );
}
