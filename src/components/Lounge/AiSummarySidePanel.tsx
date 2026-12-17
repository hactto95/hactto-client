import type { ChatAiSummaryItem } from '../../types/chatLounge';
import { getLottoBallColorClass } from '../../utils/lottoMessageParser';
import { AiBotIcon, ChatBubbleIcon } from './LoungeIcons';
import { getRoomVisualTheme, type RoomVisualTheme } from './roomTheme';

interface AiSummarySidePanelProps {
  roomTitle?: string;
  roomSlug?: string | null;
  summaries: ChatAiSummaryItem[];
  loading?: boolean;
  isOpen: boolean;
  onClose: () => void;
}

function SummaryListBody({
  summaries,
  loading,
  theme,
}: {
  summaries: ChatAiSummaryItem[];
  loading?: boolean;
  theme: RoomVisualTheme;
}) {
  if (loading) {
    return (
      <div className="space-y-3 p-3.5">
        {Array.from({ length: 3 }).map((_, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-glass-border bg-surface/60 p-3 animate-pulse"
          >
            <div className="h-3 w-20 rounded bg-surface-hover mb-2" />
            <div className="h-4 w-4/5 rounded bg-surface-hover mb-2" />
            <div className="h-3 w-full rounded bg-surface-hover" />
          </div>
        ))}
      </div>
    );
  }

  if (summaries.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center px-4 py-12 text-center">
        <span
          className={`mb-2.5 inline-flex h-10 w-10 items-center justify-center rounded-xl border ${theme.iconBox}`}
        >
          <AiBotIcon className="h-5 w-5" />
        </span>
        <p className="m-0 text-xs font-bold text-main">
          아직 정리된 주제 분석이 없습니다
        </p>
        <p className="m-0 mt-1.5 text-[0.72rem] text-dim leading-relaxed">
          {theme.aiEmptyHint}
        </p>
        <p className="m-0 mt-2.5 rounded-lg border border-glass-border bg-surface/60 px-2.5 py-1.5 text-[11px] text-muted leading-snug">
          주제와 무관한 잡담·인사만 있는 날에는 요약이 생성되지 않습니다.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3 p-3.5">
      {summaries.map((item) => {
        const headline = item.content?.headline || item.title;
        const keyPoints = Array.isArray(item.content?.keyPoints)
          ? item.content.keyPoints
          : [];
        const mentioned = Array.isArray(item.mentionedNumbers)
          ? item.mentionedNumbers.slice(0, 5)
          : [];

        return (
          <article
            key={item.id}
            className="rounded-xl border border-glass-border bg-surface/55 p-3.5 space-y-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span
                className={`rounded-md border px-2 py-0.5 text-[10px] font-extrabold ${theme.aiBadge}`}
              >
                제 {item.round}회차
              </span>
              <span className="text-[11px] text-dim">{item.summaryDate}</span>
            </div>

            <h4 className="m-0 text-xs font-extrabold text-main leading-snug">
              {headline}
            </h4>

            {mentioned.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {mentioned.map((m) => (
                  <span
                    key={m.number}
                    className="inline-flex items-center gap-1 rounded-full border border-glass-border bg-card px-1.5 py-0.5 text-[10px] font-semibold text-muted"
                  >
                    <span
                      className={`inline-flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-extrabold ring-1 ${getLottoBallColorClass(m.number)}`}
                    >
                      {m.number}
                    </span>
                    <span>{m.uniqueUsers}</span>
                  </span>
                ))}
              </div>
            )}

            {keyPoints.length > 0 && (
              <ul className="m-0 list-none space-y-1 p-0">
                {keyPoints.map((pt, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-1.5 text-[11px] leading-relaxed text-muted"
                  >
                    <span
                      className={`mt-1.5 h-1 w-1 shrink-0 rounded-full ${theme.aiBullet}`}
                    />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            )}

            {item.content?.sentimentNote && (
              <p className="m-0 flex items-start gap-1.5 text-[11px] text-dim leading-relaxed">
                <ChatBubbleIcon
                  className={`mt-0.5 h-3 w-3 shrink-0 ${theme.aiIconText}`}
                />
                <span>{item.content.sentimentNote}</span>
              </p>
            )}
          </article>
        );
      })}
    </div>
  );
}

export function AiSummarySidePanel({
  roomTitle,
  roomSlug,
  summaries,
  loading = false,
  isOpen,
  onClose,
}: AiSummarySidePanelProps) {
  if (!isOpen) return null;

  const theme = getRoomVisualTheme(roomSlug);

  return (
    <>
      {/* Desktop Collapsible Right Panel (300px) */}
      <aside
        className={`hidden lg:flex h-full w-[300px] shrink-0 flex-col rounded-2xl border bg-card/90 shadow-glass overflow-hidden transition-colors ${theme.paneBorder}`}
      >
        <div
          className={`flex items-center justify-between border-b border-glass-border px-4 py-3.5 ${theme.headerBg}`}
        >
          <div className="min-w-0">
            <h3 className="m-0 text-sm font-extrabold text-main flex items-center gap-1.5">
              <AiBotIcon className={`h-4 w-4 ${theme.aiIconText}`} />
              <span>AI 일일 요약</span>
            </h3>
            <p className="m-0 mt-0.5 truncate text-[0.7rem] text-dim">
              {roomTitle ? `${roomTitle} · 매일 23:00` : '매일 23:00 자동 요약'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="AI 요약 패널 닫기"
            className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-glass-border bg-surface text-xs text-muted hover:bg-surface-hover hover:text-main"
          >
            ✕
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          <SummaryListBody
            summaries={summaries}
            loading={loading}
            theme={theme}
          />
        </div>
      </aside>

      {/* Mobile / Tablet Bottom Sheet */}
      <div
        className="fixed inset-0 z-50 flex items-end justify-center bg-overlay backdrop-blur-xs lg:hidden"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label="AI 일일 요약"
      >
        <div
          className="flex max-h-[78vh] w-full flex-col rounded-t-3xl border-t border-glass-border bg-modal shadow-2xl overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-center pt-2.5 pb-1">
            <div className="h-1 w-10 rounded-full bg-glass-border-strong" />
          </div>
          <div
            className={`flex items-center justify-between border-b border-glass-border px-5 py-3 ${theme.headerBg}`}
          >
            <div>
              <h3 className="m-0 flex items-center gap-1.5 text-sm font-extrabold text-main">
                <AiBotIcon className={`h-4 w-4 ${theme.aiIconText}`} />
                <span>AI 일일 요약 아카이브</span>
              </h3>
              <p className="m-0 text-xs text-dim">
                {roomTitle || '현재 채팅방'} · 매일 23:00 생성
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-glass-border bg-surface text-xs text-muted"
            >
              ✕
            </button>
          </div>
          <div className="flex-1 overflow-y-auto">
            <SummaryListBody
              summaries={summaries}
              loading={loading}
              theme={theme}
            />
          </div>
        </div>
      </div>
    </>
  );
}
