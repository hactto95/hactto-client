import React, { useEffect, useRef, useState } from 'react';
import type {
  AiDailySummaryMetadata,
  ChatMessageItem,
  ChatReportReason,
  LottoShareMetadata,
  MentionedNumberStat,
} from '../../types/chatLounge';
import {
  getLottoBallColorClass,
  parseLottoMessageTokens,
} from '../../utils/lottoMessageParser';
import { UltraBadgeIcon } from '../Archive/ArchiveIcons';
import { EquippedBadgeIconOnly } from '../Workspace/BadgeEmblem';
import {
  AiBotIcon,
  ChatBubbleIcon,
  InfoCircleIcon,
  LottoBallIcon,
} from './LoungeIcons';
import { getRoomVisualTheme, type RoomVisualTheme } from './roomTheme';

const REPORT_REASONS: Array<{ value: ChatReportReason; label: string }> = [
  { value: 'ILLEGAL_TIPSTER', label: '불법 예측/유료 리딩방 유도' },
  { value: 'SPAM', label: '도배 / 홍보 / 스팸' },
  { value: 'ABUSE', label: '욕설 / 비방 / 혐오 표현' },
  { value: 'PRIVACY', label: '개인정보 노출 (연락처/계좌 등)' },
  { value: 'OTHER', label: '기타 커뮤니티 규정 위반' },
];

function formatMessageTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function getDateKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function formatDateDivider(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  });
}

function SubscriptionBadge({ plan }: { plan: string | null | undefined }) {
  if (!plan) return null;
  if (plan === 'YEARLY' || plan === 'UNLIMITED') {
    return (
      <span className="ultra-premium-badge inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-extrabold tracking-wide leading-none whitespace-nowrap">
        <UltraBadgeIcon size={10} className="shrink-0 opacity-95" />
        <span className="leading-none translate-y-[0.5px]">YEAR PRO</span>
      </span>
    );
  }
  if (plan === 'MONTHLY') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/40 bg-gradient-to-r from-amber-500/20 via-yellow-400/20 to-amber-500/20 px-2 py-0.5 text-[10px] font-extrabold tracking-wide leading-none text-amber-400 shadow-xs whitespace-nowrap">
        <svg
          width="10"
          height="10"
          viewBox="0 0 24 24"
          fill="currentColor"
          className="text-amber-400 shrink-0"
          aria-hidden="true"
        >
          <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
        </svg>
        <span className="leading-none translate-y-[0.5px]">PRO</span>
      </span>
    );
  }
  return null;
}

function RichMessageText({ text }: { text: string }) {
  const tokens = parseLottoMessageTokens(text);
  return (
    <span className="whitespace-pre-wrap break-words leading-snug">
      {tokens.map((token, idx) =>
        token.type === 'ball' ? (
          <span
            key={idx}
            className={`mx-0.5 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full px-1 text-[10px] font-extrabold align-middle ring-1 ${getLottoBallColorClass(token.number)}`}
          >
            {token.number}
          </span>
        ) : (
          <React.Fragment key={idx}>{token.value}</React.Fragment>
        ),
      )}
    </span>
  );
}

function LottoShareCard({
  metadata,
  note,
}: {
  metadata: LottoShareMetadata;
  note?: string;
}) {
  const [copied, setCopied] = useState(false);
  const numbers = Array.isArray(metadata.numbers) ? metadata.numbers : [];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(numbers.join(', '));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="mt-1.5 max-w-md rounded-2xl border border-primary-cyan/30 bg-gradient-to-br from-primary-cyan/8 via-card to-primary-purple/8 p-3.5 shadow-2xs">
      <div className="flex items-center justify-between gap-2 mb-2.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <LottoBallIcon className="h-4 w-4 shrink-0 text-primary-cyan" />
          <span className="truncate text-xs font-extrabold text-main">
            {metadata.label || '추천 로또 6번호 조합'}
          </span>
        </div>
        <button
          type="button"
          onClick={() => void handleCopy()}
          className="shrink-0 cursor-pointer rounded-lg border border-glass-border bg-card px-2 py-1 text-[11px] font-bold text-muted transition-colors hover:border-primary-cyan/40 hover:text-primary-cyan"
        >
          {copied ? '복사됨 ✓' : '번호 복사'}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {numbers.map((num) => (
          <span
            key={num}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-xs font-extrabold shadow-xs ring-1 ${getLottoBallColorClass(num)}`}
          >
            {num}
          </span>
        ))}
      </div>

      {note && note.trim().length > 0 && (
        <div className="mt-2.5 border-t border-glass-border pt-2 text-xs text-main/90">
          <RichMessageText text={note} />
        </div>
      )}
    </div>
  );
}

function AiModeratorCard({
  message,
  theme,
}: {
  message: ChatMessageItem;
  theme: RoomVisualTheme;
}) {
  const meta = (message.metadata ?? {}) as AiDailySummaryMetadata;
  const structured = meta.content;
  const headline = structured?.headline || meta.title || message.content;
  const keyPoints = Array.isArray(structured?.keyPoints)
    ? structured.keyPoints
    : [];
  const mentionedNumbers: MentionedNumberStat[] = Array.isArray(
    meta.mentionedNumbers,
  )
    ? meta.mentionedNumbers
    : [];
  const sentimentNote = structured?.sentimentNote;
  const disclaimer =
    structured?.disclaimer ||
    'AI 요약은 커뮤니티 토론 정리이며 당첨을 보장하지 않습니다.';

  return (
    <div
      className={`my-2 rounded-2xl border p-4 backdrop-blur-md shadow-glass ${theme.aiCardSurface}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${theme.aiBadge}`}
          >
            <AiBotIcon className="h-3.5 w-3.5" />
            <span>AI 사회자 일일 요약</span>
          </span>
          {message.round && (
            <span className="text-[11px] font-semibold text-dim">
              제 {message.round}회차
            </span>
          )}
        </div>
        <span className="text-[11px] text-dim">
          {formatMessageTime(message.createdAt)}
        </span>
      </div>

      <h4 className="m-0 text-sm sm:text-[0.95rem] font-extrabold text-main leading-snug">
        {headline}
      </h4>

      {keyPoints.length > 0 && (
        <ul className="m-0 mt-2.5 list-none space-y-1.5 p-0">
          {keyPoints.map((pt, i) => (
            <li
              key={i}
              className="flex items-start gap-2 text-xs sm:text-[0.82rem] leading-relaxed text-main/90"
            >
              <span
                className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${theme.aiBullet}`}
              />
              <span>{pt}</span>
            </li>
          ))}
        </ul>
      )}

      {mentionedNumbers.length > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-bold text-muted mr-1">
            최다 언급:
          </span>
          {mentionedNumbers.slice(0, 5).map((item) => (
            <span
              key={item.number}
              className="inline-flex items-center gap-1 rounded-full border border-glass-border bg-card/90 px-2 py-0.5 text-[11px] font-semibold text-main"
            >
              <span
                className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-extrabold ring-1 ${getLottoBallColorClass(item.number)}`}
              >
                {item.number}
              </span>
              <span>{item.uniqueUsers}명</span>
            </span>
          ))}
        </div>
      )}

      {sentimentNote && (
        <p className="m-0 mt-2.5 flex items-start gap-1.5 text-xs text-muted leading-relaxed">
          <ChatBubbleIcon
            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${theme.aiIconText}`}
          />
          <span>{sentimentNote}</span>
        </p>
      )}

      <p className="m-0 mt-2.5 flex items-center gap-1.5 border-t border-glass-border pt-2 text-[11px] text-dim">
        <InfoCircleIcon className="h-3.5 w-3.5 shrink-0" />
        <span>{disclaimer}</span>
      </p>
    </div>
  );
}

interface ChatMessageListProps {
  messages: ChatMessageItem[];
  roomSlug?: string | null;
  currentUserId: string | null;
  isAuthenticated: boolean;
  loading?: boolean;
  loadingOlder?: boolean;
  hasMoreOlder?: boolean;
  onLoadOlder: () => void;
  onDeleteMessage: (messageId: string) => void;
  onReportMessage: (
    messageId: string,
    reason: ChatReportReason,
    detail?: string,
  ) => Promise<void>;
}

export function ChatMessageList({
  messages,
  roomSlug,
  currentUserId,
  isAuthenticated,
  loading = false,
  loadingOlder = false,
  hasMoreOlder = false,
  onLoadOlder,
  onDeleteMessage,
  onReportMessage,
}: ChatMessageListProps) {
  const roomTheme = getRoomVisualTheme(roomSlug);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const prevLengthRef = useRef<number>(0);
  const isNearBottomRef = useRef<boolean>(true);

  const [reportTarget, setReportTarget] = useState<ChatMessageItem | null>(
    null,
  );
  const [reportReason, setReportReason] =
    useState<ChatReportReason>('ILLEGAL_TIPSTER');
  const [reportDetail, setReportDetail] = useState('');
  const [submittingReport, setSubmittingReport] = useState(false);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    isNearBottomRef.current = distanceFromBottom < 120;
  };

  useEffect(() => {
    const prevLen = prevLengthRef.current;
    prevLengthRef.current = messages.length;

    if (messages.length === 0) return;

    // Initial room load or new message appended while near bottom
    // Scroll ONLY the inner message container (never scrollIntoView, which yanks the outer window scroll)
    if (
      prevLen === 0 ||
      (messages.length > prevLen && isNearBottomRef.current)
    ) {
      const container = scrollContainerRef.current;
      if (container) {
        container.scrollTo({
          top: container.scrollHeight,
          behavior: prevLen === 0 ? 'auto' : 'smooth',
        });
      }
    }
  }, [messages]);

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportTarget) return;
    setSubmittingReport(true);
    try {
      await onReportMessage(
        reportTarget.id,
        reportReason,
        reportDetail.trim() || undefined,
      );
      setReportTarget(null);
      setReportDetail('');
      setReportReason('ILLEGAL_TIPSTER');
    } finally {
      setSubmittingReport(false);
    }
  };

  return (
    <>
      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto px-4 py-4 space-y-3"
      >
        {/* Load Older Button */}
        {hasMoreOlder && (
          <div className="flex justify-center pb-2">
            <button
              type="button"
              disabled={loadingOlder}
              onClick={onLoadOlder}
              className="cursor-pointer rounded-full border border-glass-border bg-surface px-4 py-1.5 text-xs font-semibold text-muted transition-colors hover:border-primary-cyan/40 hover:text-primary-cyan disabled:opacity-50"
            >
              {loadingOlder ? '이전 대화 불러오는 중...' : '이전 대화 더 보기'}
            </button>
          </div>
        )}

        {loading ? (
          <div className="py-16 text-center text-sm text-dim">
            대화를 불러오고 있어요...
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <span className="mb-2.5 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-glass-border bg-surface text-primary-cyan">
              <ChatBubbleIcon className="h-6 w-6" />
            </span>
            <p className="m-0 text-sm font-bold text-main">
              아직 대화가 없습니다
            </p>
            <p className="m-0 mt-1 text-xs text-dim">
              첫 번째 메시지를 남겨보세요! (#7, #23 처럼 입력하면 로또 공으로
              표시됩니다)
            </p>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const currentDateKey = getDateKey(msg.createdAt);
            const prevDateKey =
              idx > 0 ? getDateKey(messages[idx - 1].createdAt) : '';
            const showDateDivider =
              Boolean(currentDateKey) && currentDateKey !== prevDateKey;

            const dateDivider = showDateDivider ? (
              <div
                className="my-3 flex items-center gap-3 select-none"
                role="separator"
                aria-label={formatDateDivider(msg.createdAt)}
              >
                <span className="h-px flex-1 bg-glass-border" />
                <span className="rounded-full border border-glass-border bg-surface/80 px-3 py-0.5 text-[11px] font-semibold text-dim">
                  {formatDateDivider(msg.createdAt)}
                </span>
                <span className="h-px flex-1 bg-glass-border" />
              </div>
            ) : null;

            if (msg.senderType === 'AI_MODERATOR') {
              return (
                <React.Fragment key={msg.id}>
                  {dateDivider}
                  <AiModeratorCard message={msg} theme={roomTheme} />
                </React.Fragment>
              );
            }

            const isOwn = Boolean(
              currentUserId && msg.userId === currentUserId,
            );
            const authorName = msg.author?.nickname || '익명 회원';
            const isLottoShare =
              !msg.isBlinded &&
              msg.messageType === 'LOTTO_SHARE' &&
              msg.metadata &&
              Array.isArray((msg.metadata as LottoShareMetadata).numbers);

            return (
              <React.Fragment key={msg.id}>
                {dateDivider}
                <div
                  className={`group flex flex-col ${
                    isOwn ? 'items-end' : 'items-start'
                  }`}
                >
                  {/* Author Header */}
                  <div
                    className={`mb-0.5 flex items-center gap-1.5 px-1 ${
                      isOwn ? 'flex-row-reverse' : 'flex-row'
                    }`}
                  >
                    <span className="text-xs font-bold text-main">
                      {authorName}
                    </span>
                    <EquippedBadgeIconOnly
                      badgeKey={msg.author?.equippedBadgeKey}
                    />
                    <SubscriptionBadge plan={msg.author?.subscriptionPlan} />
                    <span className="text-[11px] text-dim">
                      {formatMessageTime(msg.createdAt)}
                    </span>

                    {/* Hover actions */}
                    {!msg.isBlinded && (
                      <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                        {isOwn ? (
                          <button
                            type="button"
                            onClick={() => onDeleteMessage(msg.id)}
                            className="cursor-pointer rounded border-none bg-transparent px-1.5 py-0.5 text-[11px] font-semibold text-dim hover:bg-error/10 hover:text-error"
                          >
                            삭제
                          </button>
                        ) : isAuthenticated ? (
                          <button
                            type="button"
                            onClick={() => setReportTarget(msg)}
                            className="cursor-pointer rounded border-none bg-transparent px-1.5 py-0.5 text-[11px] font-semibold text-dim hover:bg-amber-500/10 hover:text-amber-600 dark:hover:text-amber-400"
                          >
                            신고
                          </button>
                        ) : null}
                      </div>
                    )}
                  </div>

                  {/* Bubble or Lotto Share Card */}
                  {msg.isBlinded ? (
                    <div className="max-w-[82%] rounded-xl border border-dashed border-glass-border bg-surface/55 px-2.5 py-1.5 text-xs italic text-dim">
                      {msg.content || '관리자에 의해 가려진 메시지입니다.'}
                    </div>
                  ) : isLottoShare ? (
                    <LottoShareCard
                      metadata={msg.metadata as LottoShareMetadata}
                      note={msg.content}
                    />
                  ) : (
                    <div
                      className={`max-w-[82%] sm:max-w-[70%] rounded-xl px-2.5 py-1.5 text-[0.82rem] ${
                        isOwn
                          ? 'rounded-tr-xs border border-primary-cyan/25 bg-primary-cyan/12 text-main'
                          : 'rounded-tl-xs border border-glass-border/80 bg-surface/75 text-main'
                      }`}
                    >
                      <RichMessageText text={msg.content} />
                    </div>
                  )}
                </div>
              </React.Fragment>
            );
          })
        )}

        <div ref={bottomRef} />
      </div>

      {/* Report Modal */}
      {reportTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-overlay p-4 backdrop-blur-xs"
          onClick={() => setReportTarget(null)}
          role="dialog"
          aria-modal="true"
          aria-label="메시지 신고"
        >
          <div
            className="w-full max-w-md rounded-2xl border border-glass-border bg-modal p-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-3">
              <h3 className="m-0 text-base font-extrabold text-main">
                메시지 신고하기
              </h3>
              <button
                type="button"
                onClick={() => setReportTarget(null)}
                className="cursor-pointer rounded-lg border-none bg-transparent px-2 py-1 text-sm text-dim hover:text-main"
              >
                ✕
              </button>
            </div>

            <div className="mb-3 rounded-xl border border-glass-border bg-surface/60 px-3 py-2 text-xs text-muted line-clamp-2">
              &ldquo;{reportTarget.content || '번호 공유 메시지'}&rdquo;
            </div>

            {reportTarget.authorSanctioned ? (
              <div className="space-y-4">
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-3 text-left">
                  <InfoCircleIcon className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
                  <div>
                    <p className="m-0 text-xs font-bold text-amber-400">
                      이미 제재가 부여된 이용자입니다.
                    </p>
                    <p className="m-0 mt-1 text-[11px] leading-relaxed text-main/85">
                      해당 이용자는 현재 채팅 제재가 적용 중이므로 중복 신고할
                      수 없습니다.
                    </p>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setReportTarget(null)}
                    className="cursor-pointer rounded-xl border border-glass-border bg-surface px-4 py-2 text-xs font-bold text-main hover:bg-surface-hover"
                  >
                    확인
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} className="space-y-3">
                <div className="space-y-1.5">
                  <div className="text-xs font-bold text-muted">신고 사유</div>
                  {REPORT_REASONS.map((opt) => (
                    <label
                      key={opt.value}
                      className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                        reportReason === opt.value
                          ? 'border-primary-cyan/50 bg-primary-cyan/10 text-main'
                          : 'border-glass-border bg-surface/40 text-muted hover:bg-surface-hover'
                      }`}
                    >
                      <input
                        type="radio"
                        name="reportReason"
                        value={opt.value}
                        checked={reportReason === opt.value}
                        onChange={() => setReportReason(opt.value)}
                        className="accent-primary-cyan"
                      />
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-muted">
                    상세 내용 (선택)
                  </label>
                  <textarea
                    value={reportDetail}
                    onChange={(e) =>
                      setReportDetail(e.target.value.slice(0, 500))
                    }
                    rows={2}
                    placeholder="운영팀 확인에 도움이 되는 추가 내용을 입력해 주세요."
                    className="w-full box-border resize-none rounded-xl border border-glass-border bg-input px-3 py-2 text-xs text-main focus:border-primary-cyan focus:outline-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setReportTarget(null)}
                    className="cursor-pointer rounded-xl border border-glass-border bg-surface px-4 py-2 text-xs font-semibold text-muted hover:bg-surface-hover"
                  >
                    취소
                  </button>
                  <button
                    type="submit"
                    disabled={submittingReport}
                    className="cursor-pointer rounded-xl border-none bg-error px-4 py-2 text-xs font-bold text-white hover:brightness-105 disabled:opacity-50"
                  >
                    {submittingReport ? '신고 접수 중...' : '신고 접수'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
