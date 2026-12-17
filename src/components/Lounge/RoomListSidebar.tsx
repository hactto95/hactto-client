import type { ChatRoomItem } from '../../types/chatLounge';
import { getRoomVisualTheme } from './roomTheme';

function formatRelativeTime(iso: string | null): string {
  if (!iso) return '대화 없음';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';

  const diffSec = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSec < 60) return '방금 전';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}분 전`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}시간 전`;
  return date.toLocaleDateString('ko-KR', { month: 'numeric', day: 'numeric' });
}

interface RoomListSidebarProps {
  rooms: ChatRoomItem[];
  selectedRoomId: string | null;
  loading?: boolean;
  onSelectRoom: (roomId: string) => void;
}

export function RoomListSidebar({
  rooms,
  selectedRoomId,
  loading = false,
  onSelectRoom,
}: RoomListSidebarProps) {
  const totalOnline = rooms.reduce((sum, r) => sum + (r.onlineCount || 0), 0);

  return (
    <aside className="flex h-full flex-col rounded-2xl border border-glass-border bg-card/90 shadow-glass overflow-hidden">
      {/* Sidebar Header */}
      <div className="flex items-center justify-between border-b border-glass-border px-4 py-3.5">
        <div>
          <h2 className="m-0 text-sm font-extrabold text-main">
            주제별 토론방
          </h2>
          <p className="m-0 mt-0.5 text-[0.72rem] text-dim">
            관심 전략 방에 입장해 실시간 토론
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 border border-emerald-500/30 px-2.5 py-0.5 text-[0.72rem] font-bold text-emerald-600 dark:text-emerald-400">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
          <span>{totalOnline}</span>
        </span>
      </div>

      {/* Room List */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden p-2 space-y-1.5">
        {loading ? (
          Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="rounded-xl border border-glass-border bg-surface/60 p-3 animate-pulse"
            >
              <div className="h-3.5 w-16 rounded bg-surface-hover mb-2" />
              <div className="h-4 w-3/4 rounded bg-surface-hover mb-1.5" />
              <div className="h-3 w-full rounded bg-surface-hover" />
            </div>
          ))
        ) : rooms.length === 0 ? (
          <div className="py-12 text-center text-xs text-dim">
            활성화된 채팅방이 없습니다.
          </div>
        ) : (
          rooms.map((room) => {
            const isSelected = room.id === selectedRoomId;
            const theme = getRoomVisualTheme(room.slug);
            const TopicIcon = theme.Icon;
            const displayDesc = theme.shortDescription || room.description;

            return (
              <button
                key={room.id}
                type="button"
                onClick={() => onSelectRoom(room.id)}
                className={`group relative w-full cursor-pointer overflow-hidden rounded-xl border px-3 py-2.5 pl-3.5 text-left transition-all ${
                  isSelected
                    ? `${theme.selectedCardBg} ${theme.selectedBorder} shadow-sm`
                    : `${theme.cardBg} border-glass-border/65 opacity-75 hover:opacity-100 hover:border-glass-border-strong`
                }`}
              >
                {/* Left Accent Strip */}
                <span
                  aria-hidden="true"
                  className={`absolute inset-y-1.5 left-0 rounded-r-full transition-all ${theme.accentBar} ${
                    isSelected
                      ? 'w-[4px] opacity-100'
                      : 'w-[3px] opacity-40 group-hover:opacity-80'
                  }`}
                />

                {/* Right-edge active connector highlight pointing toward the chat pane */}
                {isSelected && (
                  <span
                    aria-hidden="true"
                    className={`hidden md:block absolute inset-y-2.5 right-0 w-[3px] rounded-l-full ${theme.accentBar}`}
                  />
                )}

                {/* Subtle Background Watermark SVG */}
                <TopicIcon
                  className={`pointer-events-none absolute -right-2 -bottom-2 h-16 w-16 transition-all duration-300 ${theme.watermarkColor} ${
                    isSelected
                      ? 'opacity-[0.16] scale-105'
                      : 'opacity-[0.06] group-hover:opacity-[0.11]'
                  }`}
                />

                <div className="relative z-10">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[0.66rem] font-bold ${theme.tagBadge}`}
                    >
                      <TopicIcon className="h-3 w-3 shrink-0" />
                      <span>#{room.topicTag}</span>
                    </span>

                    <div className="flex items-center gap-1.5">
                      <span className="inline-flex items-center gap-1 text-[0.72rem] font-bold text-emerald-600 dark:text-emerald-400">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        <span>{room.onlineCount}</span>
                      </span>
                      {isSelected && (
                        <svg
                          className={`hidden md:block h-3.5 w-3.5 ${theme.titleActive}`}
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth={2.4}
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <path d="M9 18l6-6-6-6" />
                        </svg>
                      )}
                    </div>
                  </div>

                  <div
                    className={`text-[0.86rem] font-extrabold leading-snug ${
                      isSelected ? theme.titleActive : 'text-main'
                    }`}
                  >
                    {room.title}
                  </div>

                  <p className="m-0 mt-0.5 text-[0.72rem] leading-snug text-muted">
                    {displayDesc}
                  </p>

                  <div className="mt-1.5 flex items-center justify-between text-[0.67rem] text-dim">
                    <span>
                      오늘 {room.messageCountToday.toLocaleString()}건
                    </span>
                    <span>{formatRelativeTime(room.latestMessageAt)}</span>
                  </div>
                </div>
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
}
