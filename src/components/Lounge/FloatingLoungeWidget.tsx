import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Socket } from 'socket.io-client';
import { useApp } from '../../context/AppContext';
import { useAuth, authFetch } from '../../context/AuthContext';
import {
  fetchChatRooms,
  fetchLatestGlobalBriefing,
  fetchMyChatSanction,
  fetchRoomMessages,
  fetchRoomSummaries,
  reportChatMessage,
} from '../../services/chatLoungeApi';
import { EQUIPPED_BADGE_CHANGED_EVENT } from '../../services/workspaceApi';
import type {
  ChatAiSummaryItem,
  ChatMessageItem,
  ChatReportReason,
  ChatRoomItem,
  GlobalBriefingItem,
  UserChatSanction,
} from '../../types/chatLounge';
import { API_BASE_URL } from '../../utils';
import { LottoBall } from '../LottoBall';
import { ChatInputBar } from './ChatInputBar';
import { ChatMessageList } from './ChatMessageList';
import { AiBotIcon, ChatBubbleIcon } from './LoungeIcons';
import {
  LIVE_LOUNGE_PREF_CHANGED_EVENT,
  LIVE_LOUNGE_STORAGE_KEY,
  OPEN_LIVE_LOUNGE_EVENT,
} from './liveLoungeEvents';
import { getRoomVisualTheme } from './roomTheme';

interface SocketAckBase {
  ok: boolean;
  error?: string;
}

interface RoomJoinAck extends SocketAckBase {
  roomId?: string;
  onlineCount?: number;
}

interface SendMessageAck extends SocketAckBase {
  message?: ChatMessageItem;
}

// 5 topic rooms fanned counter-clockwise from 12 o'clock (90°) to 9 o'clock (180°)
const RADIAL_ANGLES_DEG = [90, 112.5, 135, 157.5, 180];

const ROOM_RING_COLOR: Record<
  string,
  { bg: string; border: string; text: string; activeRing: string }
> = {
  carryover: {
    bg: 'bg-sky-500/15',
    border: 'border-sky-400/70',
    text: 'text-sky-500 dark:text-sky-300',
    activeRing: 'ring-sky-400/50',
  },
  'hot-cold': {
    bg: 'bg-rose-500/15',
    border: 'border-rose-400/70',
    text: 'text-rose-500 dark:text-rose-300',
    activeRing: 'ring-rose-400/50',
  },
  'pattern-strategy': {
    bg: 'bg-amber-500/15',
    border: 'border-amber-400/70',
    text: 'text-amber-600 dark:text-amber-300',
    activeRing: 'ring-amber-400/50',
  },
  'algorithm-pick': {
    bg: 'bg-violet-500/15',
    border: 'border-violet-400/70',
    text: 'text-violet-600 dark:text-violet-300',
    activeRing: 'ring-violet-400/50',
  },
  'free-lounge': {
    bg: 'bg-emerald-500/15',
    border: 'border-emerald-400/70',
    text: 'text-emerald-600 dark:text-emerald-300',
    activeRing: 'ring-emerald-400/50',
  },
};

function FlameBadgeIcon({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
    </svg>
  );
}

function computeActivityScore(room: ChatRoomItem): number {
  let score = room.onlineCount * 3 + room.messageCountToday;
  if (room.latestMessageAt) {
    const ageMs = Date.now() - new Date(room.latestMessageAt).getTime();
    if (ageMs >= 0 && ageMs <= 10 * 60 * 1000) {
      score += 5;
    }
  }
  return score;
}

export function FloatingLoungeWidget() {
  const { showAlert } = useApp();
  const { user, isAuthenticated, getAccessToken } = useAuth();

  // Profile ON/OFF visibility preference
  const [isEnabled, setIsEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const cached = localStorage.getItem(LIVE_LOUNGE_STORAGE_KEY);
    return cached === null ? true : cached !== '0';
  });
  const [tempVisibleOverride, setTempVisibleOverride] = useState(false);

  // Radial menu & active chat popup state
  const [isRadialOpen, setIsRadialOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [popupTab, setPopupTab] = useState<'chat' | 'ai'>('chat');
  const [isNoticeExpanded, setIsNoticeExpanded] = useState(false);
  const [rooms, setRooms] = useState<ChatRoomItem[]>([]);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [roomSummaries, setRoomSummaries] = useState<ChatAiSummaryItem[]>([]);
  const [globalBriefing, setGlobalBriefing] =
    useState<GlobalBriefingItem | null>(null);
  const [loadingAiSummaries, setLoadingAiSummaries] = useState(false);
  const [isCompactViewport, setIsCompactViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth <= 640 : false,
  );

  // Chat messages & socket state
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [sending, setSending] = useState(false);
  const [socketConnected, setSocketConnected] = useState(false);
  const [activeSanction, setActiveSanction] = useState<UserChatSanction | null>(
    null,
  );

  const socketRef = useRef<Socket | null>(null);
  const selectedRoomIdRef = useRef<string | null>(null);
  const joinedRoomIdRef = useRef<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    selectedRoomIdRef.current = selectedRoomId;
  }, [selectedRoomId]);

  useEffect(() => {
    const onResize = () => setIsCompactViewport(window.innerWidth <= 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Load user preference from API when authenticated
  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    void (async () => {
      try {
        const res = await authFetch(
          `${API_BASE_URL}/user/preferences?t=${Date.now()}`,
          { cache: 'no-store' },
        );
        if (!res.ok || !active) return;
        const json = await res.json();
        const rawVal =
          json?.data?.showLiveLounge ?? json?.data?.data?.showLiveLounge;
        if (typeof rawVal === 'boolean') {
          setIsEnabled(rawVal);
          try {
            localStorage.setItem(LIVE_LOUNGE_STORAGE_KEY, rawVal ? '1' : '0');
          } catch {
            // ignore
          }
        }
      } catch {
        // keep cached preference
      }
    })();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  // Listen for profile ON/OFF changes
  useEffect(() => {
    const handlePrefChange = (event: Event) => {
      const custom = event as CustomEvent<boolean>;
      const next = Boolean(custom.detail);
      setIsEnabled(next);
      if (!next) {
        setIsRadialOpen(false);
        setIsChatOpen(false);
        setTempVisibleOverride(false);
      }
    };
    window.addEventListener(LIVE_LOUNGE_PREF_CHANGED_EVENT, handlePrefChange);
    return () =>
      window.removeEventListener(
        LIVE_LOUNGE_PREF_CHANGED_EVENT,
        handlePrefChange,
      );
  }, []);

  const visible = isEnabled || tempVisibleOverride;

  // Lightweight REST polling for rooms + activity (every 60s when visible)
  const refreshRooms = useCallback(async () => {
    try {
      const fetched = await fetchChatRooms();
      setRooms(fetched.slice(0, 5));
      return fetched.slice(0, 5);
    } catch {
      return [];
    }
  }, []);

  useEffect(() => {
    if (!visible) return;
    let active = true;
    const load = () => {
      fetchChatRooms()
        .then((fetched) => {
          if (active) setRooms(fetched.slice(0, 5));
        })
        .catch(() => {
          // ignore background poll errors
        });
    };
    load();
    const timer = window.setInterval(load, 60000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [visible]);

  const hottestRoomId = useMemo(() => {
    if (rooms.length === 0) return null;
    let bestId: string | null = null;
    let bestScore = 0;
    for (const room of rooms) {
      const score = computeActivityScore(room);
      if (score > bestScore) {
        bestScore = score;
        bestId = room.id;
      }
    }
    return bestId;
  }, [rooms]);

  const selectedRoom = useMemo(
    () => rooms.find((r) => r.id === selectedRoomId) ?? null,
    [rooms, selectedRoomId],
  );

  // Listen for /lounge redirect -> auto-open event
  useEffect(() => {
    const handleOpenEvent = async (event: Event) => {
      const custom = event as CustomEvent<{ roomSlug?: string | null }>;
      const slug = custom.detail?.roomSlug;

      if (!isEnabled) {
        setTempVisibleOverride(true);
        showAlert(
          'success',
          '프로필에서 Live 토론방 위젯이 꺼져 있어 일시적으로 열었습니다. 프로필 설정에서 상시 표시를 켤 수 있어요.',
        );
      }

      const list = rooms.length > 0 ? rooms : await refreshRooms();
      if (list.length === 0) return;

      const matched = slug
        ? list.find((r) => r.slug === slug || r.id === slug)
        : null;
      const target =
        matched ??
        (hottestRoomId ? list.find((r) => r.id === hottestRoomId) : null) ??
        list[0];

      if (target) {
        setSelectedRoomId(target.id);
        setIsRadialOpen(false);
        setIsChatOpen(true);
      }
    };

    window.addEventListener(OPEN_LIVE_LOUNGE_EVENT, handleOpenEvent);
    return () =>
      window.removeEventListener(OPEN_LIVE_LOUNGE_EVENT, handleOpenEvent);
  }, [isEnabled, rooms, hottestRoomId, refreshRooms, showAlert]);

  // Close radial menu on outside click or Escape
  useEffect(() => {
    if (!isRadialOpen) return;
    const onPointerDown = (e: MouseEvent | TouchEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsRadialOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsRadialOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isRadialOpen]);

  // Live sync equipped badge on own messages
  useEffect(() => {
    const myId = user?.id;
    if (!myId) return;
    const handleBadgeChange = (event: Event) => {
      const custom = event as CustomEvent<string | null>;
      const nextBadgeKey = custom.detail ?? null;
      setMessages((prev) =>
        prev.map((m) =>
          m.userId === myId && m.author
            ? {
                ...m,
                author: { ...m.author, equippedBadgeKey: nextBadgeKey },
              }
            : m,
        ),
      );
    };
    window.addEventListener(EQUIPPED_BADGE_CHANGED_EVENT, handleBadgeChange);
    return () =>
      window.removeEventListener(
        EQUIPPED_BADGE_CHANGED_EVENT,
        handleBadgeChange,
      );
  }, [user?.id]);

  // Load sanction status when chat opens
  useEffect(() => {
    if (!isChatOpen || !isAuthenticated) return;
    let active = true;
    void (async () => {
      try {
        const sanction = await fetchMyChatSanction();
        if (active) setActiveSanction(sanction);
      } catch {
        // ignore
      }
    })();
    return () => {
      active = false;
    };
  }, [isChatOpen, isAuthenticated]);

  // Lazy Socket.IO connection: ONLY connects while chat popup is open
  useEffect(() => {
    if (!isChatOpen) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      joinedRoomIdRef.current = null;
      return;
    }

    let isDisposed = false;
    let activeSocket: Socket | null = null;

    const connectSocket = async () => {
      try {
        const { io } = await import('socket.io-client');
        if (isDisposed) return;

        const origin = new URL(API_BASE_URL).origin;
        const token = isAuthenticated ? getAccessToken() : null;

        activeSocket = io(`${origin}/lounge`, {
          reconnection: true,
          transports: ['websocket', 'polling'],
          ...(token ? { auth: { token } } : {}),
        });
        socketRef.current = activeSocket;

        activeSocket.on('connect', () => {
          if (isDisposed) return;
          setSocketConnected(true);
          const targetRoom = selectedRoomIdRef.current;
          if (targetRoom && activeSocket) {
            activeSocket.emit(
              'room:join',
              { roomId: targetRoom },
              (ack?: RoomJoinAck) => {
                if (ack?.ok) {
                  joinedRoomIdRef.current = targetRoom;
                  if (typeof ack.onlineCount === 'number') {
                    setRooms((prev) =>
                      prev.map((r) =>
                        r.id === targetRoom
                          ? { ...r, onlineCount: ack.onlineCount! }
                          : r,
                      ),
                    );
                  }
                }
              },
            );
          }
        });

        activeSocket.on('disconnect', () => {
          if (!isDisposed) {
            setSocketConnected(false);
            joinedRoomIdRef.current = null;
          }
        });

        activeSocket.on(
          'room:presence',
          (payload: { roomId: string; onlineCount: number }) => {
            if (!payload?.roomId || typeof payload.onlineCount !== 'number')
              return;
            setRooms((prev) =>
              prev.map((r) =>
                r.id === payload.roomId
                  ? { ...r, onlineCount: payload.onlineCount }
                  : r,
              ),
            );
          },
        );

        activeSocket.on('message:new', (msg: ChatMessageItem) => {
          if (!msg?.id) return;
          setRooms((prev) =>
            prev.map((r) =>
              r.id === msg.roomId
                ? {
                    ...r,
                    latestMessageAt: msg.createdAt,
                    messageCountToday: r.messageCountToday + 1,
                  }
                : r,
            ),
          );
          if (msg.roomId === selectedRoomIdRef.current) {
            setMessages((prev) =>
              prev.some((m) => m.id === msg.id) ? prev : [...prev, msg],
            );
          }
        });

        activeSocket.on(
          'message:deleted',
          (payload: { roomId: string; messageId: string }) => {
            if (!payload?.messageId) return;
            if (payload.roomId === selectedRoomIdRef.current) {
              setMessages((prev) =>
                prev.filter((m) => m.id !== payload.messageId),
              );
            }
          },
        );

        activeSocket.on(
          'sanction:updated',
          (sanction: UserChatSanction | null) => {
            setActiveSanction(sanction);
          },
        );
      } catch (err) {
        console.error('Floating lounge socket connect failed:', err);
      }
    };

    void connectSocket();

    return () => {
      isDisposed = true;
      if (activeSocket) {
        activeSocket.disconnect();
      }
      socketRef.current = null;
      joinedRoomIdRef.current = null;
      setSocketConnected(false);
    };
  }, [isChatOpen, isAuthenticated, getAccessToken]);

  // Switch joined room + fetch messages when selectedRoomId changes while chat is open
  useEffect(() => {
    if (!isChatOpen || !selectedRoomId) return;
    let active = true;

    const socket = socketRef.current;
    const prevJoined = joinedRoomIdRef.current;
    if (socket?.connected) {
      if (prevJoined && prevJoined !== selectedRoomId) {
        socket.emit('room:leave', { roomId: prevJoined });
      }
      socket.emit(
        'room:join',
        { roomId: selectedRoomId },
        (ack?: RoomJoinAck) => {
          if (ack?.ok && active) {
            joinedRoomIdRef.current = selectedRoomId;
            if (typeof ack.onlineCount === 'number') {
              setRooms((prev) =>
                prev.map((r) =>
                  r.id === selectedRoomId
                    ? { ...r, onlineCount: ack.onlineCount! }
                    : r,
                ),
              );
            }
          }
        },
      );
    }

    void (async () => {
      try {
        const page = await fetchRoomMessages(selectedRoomId, undefined, 40);
        if (!active) return;
        setMessages(page.messages);
        setNextCursor(page.nextCursor);
      } catch (err) {
        if (active) {
          showAlert(
            'error',
            err instanceof Error
              ? err.message
              : '메시지를 불러오지 못했습니다.',
          );
        }
      } finally {
        if (active) setLoadingMessages(false);
      }
    })();

    void (async () => {
      try {
        const [summaries, briefing] = await Promise.all([
          fetchRoomSummaries(selectedRoomId, 10),
          fetchLatestGlobalBriefing().catch(() => null),
        ]);
        if (!active) return;
        setRoomSummaries(summaries);
        setGlobalBriefing(briefing);
      } catch {
        if (active) setRoomSummaries([]);
      } finally {
        if (active) setLoadingAiSummaries(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [isChatOpen, selectedRoomId, showAlert]);

  const handleLoadOlder = useCallback(async () => {
    if (!selectedRoomId || !nextCursor || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const page = await fetchRoomMessages(selectedRoomId, nextCursor, 40);
      setMessages((prev) => {
        const existing = new Set(prev.map((m) => m.id));
        const older = page.messages.filter((m) => !existing.has(m.id));
        return [...older, ...prev];
      });
      setNextCursor(page.nextCursor);
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error
          ? err.message
          : '이전 메시지를 불러오지 못했습니다.',
      );
    } finally {
      setLoadingOlder(false);
    }
  }, [selectedRoomId, nextCursor, loadingOlder, showAlert]);

  const handleSendText = useCallback(
    async (content: string) => {
      const socket = socketRef.current;
      if (!socket?.connected || !selectedRoomId) {
        showAlert('error', '실시간 서버 연결을 확인해 주세요.');
        return;
      }
      setSending(true);
      try {
        await new Promise<void>((resolve, reject) => {
          socket.emit(
            'message:send',
            { roomId: selectedRoomId, messageType: 'TEXT', content },
            (ack?: SendMessageAck) => {
              if (ack?.ok) resolve();
              else reject(new Error(ack?.error || '메시지 전송 실패'));
            },
          );
        });
      } catch (err) {
        showAlert(
          'error',
          err instanceof Error ? err.message : '메시지 전송에 실패했습니다.',
        );
      } finally {
        setSending(false);
      }
    },
    [selectedRoomId, showAlert],
  );

  const handleSendLottoShare = useCallback(
    async (numbers: number[], label?: string, note?: string) => {
      const socket = socketRef.current;
      if (!socket?.connected || !selectedRoomId) {
        showAlert('error', '실시간 서버 연결을 확인해 주세요.');
        return;
      }
      setSending(true);
      try {
        await new Promise<void>((resolve, reject) => {
          socket.emit(
            'message:send',
            {
              roomId: selectedRoomId,
              messageType: 'LOTTO_SHARE',
              content: note || `${numbers.join(', ')} 조합 공유`,
              metadata: { numbers, ...(label ? { label } : {}) },
            },
            (ack?: SendMessageAck) => {
              if (ack?.ok) resolve();
              else reject(new Error(ack?.error || '번호 공유 실패'));
            },
          );
        });
      } catch (err) {
        showAlert(
          'error',
          err instanceof Error ? err.message : '번호 공유에 실패했습니다.',
        );
      } finally {
        setSending(false);
      }
    },
    [selectedRoomId, showAlert],
  );

  const handleDeleteMessage = useCallback(
    (messageId: string) => {
      const socket = socketRef.current;
      if (!socket?.connected || !selectedRoomId) return;
      socket.emit(
        'message:delete',
        { roomId: selectedRoomId, messageId },
        (ack?: SocketAckBase) => {
          if (!ack?.ok) {
            showAlert('error', ack?.error || '메시지 삭제에 실패했습니다.');
          }
        },
      );
    },
    [selectedRoomId, showAlert],
  );

  const handleReportMessage = useCallback(
    async (messageId: string, reason: ChatReportReason, detail?: string) => {
      await reportChatMessage(messageId, { reason, detail });
      showAlert('success', '신고가 접수되었습니다.');
    },
    [showAlert],
  );

  const handleSelectRoom = (room: ChatRoomItem) => {
    setLoadingMessages(true);
    setLoadingAiSummaries(true);
    setSelectedRoomId(room.id);
    setIsRadialOpen(false);
    setIsChatOpen(true);
  };

  const handleToggleFab = () => {
    if (!isRadialOpen && rooms.length === 0) {
      void refreshRooms();
    }
    setIsRadialOpen((prev) => !prev);
  };

  const handleCloseChat = () => {
    setIsChatOpen(false);
    setIsRadialOpen(false);
    if (!isEnabled) {
      setTempVisibleOverride(false);
    }
  };

  if (!visible || typeof document === 'undefined') return null;

  const activeTheme = selectedRoom
    ? getRoomVisualTheme(selectedRoom.slug)
    : null;
  const activeRing = selectedRoom
    ? (ROOM_RING_COLOR[selectedRoom.slug] ?? ROOM_RING_COLOR.carryover)
    : null;
  const ActiveTopicIcon = activeTheme?.Icon ?? ChatBubbleIcon;

  const radius = isCompactViewport ? 100 : 124;

  return createPortal(
    <div
      ref={containerRef}
      style={{ position: 'fixed', bottom: 24, right: 24, zIndex: 90 }}
    >
      {/* Floating Chat Stack (Saturday 18:00 Global Notice outside above + Chat Popup) */}
      {isChatOpen && selectedRoom && activeTheme && (
        <div
          style={{ zIndex: 90 }}
          className="fixed bottom-[92px] right-4 sm:right-6 flex w-[min(calc(100vw-24px),420px)] flex-col gap-2"
        >
          {/* Saturday 18:00 Global AI Briefing Notice Banner (shown only while in chat view) */}
          {globalBriefing && !isNoticeExpanded && (
            <button
              type="button"
              onClick={() => setIsNoticeExpanded(true)}
              className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-2xl border border-primary-purple/45 bg-card/95 px-3.5 py-2.5 text-left shadow-xl backdrop-blur-xl transition-colors hover:border-primary-purple/75"
            >
              <div className="flex min-w-0 items-center gap-2">
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary-purple px-2 py-0.5 text-[0.62rem] font-black text-white">
                  <AiBotIcon className="h-3 w-3" />
                  토요일 18시 공지
                </span>
                <span className="truncate text-xs font-extrabold text-main">
                  제 {globalBriefing.round}회{' '}
                  {globalBriefing.content?.headline || globalBriefing.title}
                </span>
              </div>
              <span className="shrink-0 whitespace-nowrap rounded-lg bg-primary-purple/15 px-2 py-0.5 text-[0.66rem] font-extrabold text-primary-purple">
                펼쳐보기
              </span>
            </button>
          )}

          {/* Main Chat Window (switches to Global Briefing Detail when notice is opened) */}
          <section
            aria-label={
              isNoticeExpanded && globalBriefing
                ? `제 ${globalBriefing.round}회 토요일 18시 종합 브리핑`
                : `${selectedRoom.title} 실시간 채팅`
            }
            className={`flex h-[min(72dvh,630px)] flex-col overflow-hidden rounded-3xl border bg-card/95 shadow-2xl backdrop-blur-xl transition-all duration-200 ${
              isNoticeExpanded && globalBriefing
                ? 'border-primary-purple/55'
                : activeTheme.paneBorder
            }`}
          >
            {isNoticeExpanded && globalBriefing ? (
              <>
                {/* Global Briefing Header */}
                <div className="flex items-center justify-between gap-2 border-b border-primary-purple/25 bg-linear-to-r from-primary-purple/18 via-primary-purple/8 to-primary-cyan/10 px-4 py-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary-purple px-2 py-0.5 text-[0.64rem] font-black text-white">
                      <AiBotIcon className="h-3 w-3" />
                      토요일 18시 공지
                    </span>
                    <span className="truncate text-xs font-extrabold text-main">
                      제 {globalBriefing.round}회 종합 브리핑
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={handleCloseChat}
                    aria-label="토론방 닫기"
                    className="cursor-pointer rounded-lg border-none bg-transparent p-1.5 text-muted transition-colors hover:bg-surface-hover hover:text-main"
                  >
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M18 6 6 18" />
                      <path d="m6 6 12 12" />
                    </svg>
                  </button>
                </div>

                {/* Full Global Briefing Body */}
                <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
                  <div className="flex items-center justify-between gap-2 text-[0.7rem] font-semibold text-muted tabular-nums">
                    <span>추첨 전 5개 토론방 AI 종합 요약</span>
                    <span>
                      {globalBriefing.summaryDate} · 대화{' '}
                      {globalBriefing.sourceMessageCount}건 분석
                    </span>
                  </div>

                  <h2 className="m-0 text-base font-extrabold leading-snug text-main">
                    {globalBriefing.content?.headline || globalBriefing.title}
                  </h2>

                  {globalBriefing.content?.keyPoints?.length > 0 && (
                    <div className="rounded-2xl border border-glass-border bg-surface/65 p-3.5">
                      <div className="mb-2 text-xs font-extrabold text-main">
                        핵심 토론 포인트
                      </div>
                      <ul className="m-0 space-y-2 pl-4 text-xs leading-relaxed text-main/90">
                        {globalBriefing.content.keyPoints.map((pt, i) => (
                          <li key={i}>{pt}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {globalBriefing.mentionedNumbers?.length > 0 && (
                    <div className="rounded-2xl border border-glass-border bg-surface/65 p-3.5">
                      <div className="mb-2.5 text-xs font-extrabold text-main">
                        5개 토론방 최다 언급 번호
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {globalBriefing.mentionedNumbers
                          .slice(0, 8)
                          .map((m) => (
                            <span
                              key={m.number}
                              className="inline-flex items-center gap-1.5 rounded-full border border-glass-border bg-card px-2 py-1"
                            >
                              <LottoBall number={m.number} size="sm" />
                              <span className="text-[0.7rem] font-bold text-muted tabular-nums">
                                {m.uniqueUsers}명
                              </span>
                            </span>
                          ))}
                      </div>
                    </div>
                  )}

                  {globalBriefing.content?.sentimentNote && (
                    <div className="rounded-2xl border border-primary-purple/25 bg-primary-purple/[0.06] p-3.5">
                      <div className="mb-1 text-xs font-extrabold text-primary-purple">
                        전체 커뮤니티 분위기
                      </div>
                      <p className="m-0 text-xs leading-relaxed text-main/90">
                        {globalBriefing.content.sentimentNote}
                      </p>
                    </div>
                  )}

                  <p className="m-0 text-center text-[0.68rem] text-dim">
                    {globalBriefing.content?.disclaimer ||
                      'AI 요약은 커뮤니티 토론 정리이며 당첨을 보장하지 않습니다.'}
                  </p>
                </div>

                {/* Bottom Back to Chat Footer */}
                <div className="border-t border-border/70 bg-surface/60 p-3">
                  <button
                    type="button"
                    onClick={() => setIsNoticeExpanded(false)}
                    className="w-full cursor-pointer rounded-xl border-none bg-primary-cyan py-2.5 text-xs font-extrabold text-white shadow-xs transition-opacity hover:opacity-95"
                  >
                    {selectedRoom.title}으로 돌아가기
                  </button>
                </div>
              </>
            ) : (
              <>
                {/* Chat Header */}
                <div
                  className={`flex items-center justify-between gap-2 border-b border-border/70 px-4 py-3 ${activeTheme.headerBg}`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${activeTheme.iconBox}`}
                    >
                      <activeTheme.Icon className="h-4.5 w-4.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h2 className="truncate text-sm font-extrabold text-main">
                          {selectedRoom.title}
                        </h2>
                        {selectedRoom.id === hottestRoomId && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-orange-500/15 px-1.5 py-0.5 text-[0.62rem] font-extrabold text-orange-500">
                            <FlameBadgeIcon className="h-3 w-3 lounge-flame-flicker" />
                            HOT
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[0.7rem] text-muted">
                        <span className="inline-flex items-center gap-1">
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              socketConnected
                                ? 'bg-emerald-500 animate-pulse'
                                : 'bg-amber-400'
                            }`}
                          />
                          {socketConnected ? 'LIVE' : '연결 중'}
                        </span>
                        <span>·</span>
                        <span>참여 {selectedRoom.onlineCount}명</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={handleToggleFab}
                      title="다른 토론방으로 전환"
                      className="cursor-pointer rounded-lg border border-border/70 bg-surface/80 px-2 py-1 text-[0.7rem] font-bold text-muted transition-colors hover:border-primary-cyan/50 hover:text-main"
                    >
                      방 전환
                    </button>
                    <button
                      type="button"
                      onClick={handleCloseChat}
                      aria-label="토론방 닫기"
                      className="cursor-pointer rounded-lg border-none bg-transparent p-1.5 text-muted transition-colors hover:bg-surface-hover hover:text-main"
                    >
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <path d="M18 6 6 18" />
                        <path d="m6 6 12 12" />
                      </svg>
                    </button>
                  </div>
                </div>

                {/* Popup Mode Tabs: 실시간 채팅 vs AI 분석 요약 */}
                <div className="flex items-center gap-1.5 border-b border-border/60 bg-surface/60 px-3 py-2">
                  <button
                    type="button"
                    onClick={() => setPopupTab('chat')}
                    className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-none py-1.5 text-xs font-extrabold transition-colors ${
                      popupTab === 'chat'
                        ? 'bg-primary-cyan text-white shadow-xs'
                        : 'bg-transparent text-muted hover:text-main'
                    }`}
                  >
                    <ChatBubbleIcon className="h-3.5 w-3.5" />
                    <span>실시간 채팅</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setPopupTab('ai')}
                    className={`flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-none py-1.5 text-xs font-extrabold transition-colors ${
                      popupTab === 'ai'
                        ? 'bg-primary-purple text-white shadow-xs'
                        : 'bg-transparent text-muted hover:text-main'
                    }`}
                  >
                    <AiBotIcon className="h-3.5 w-3.5" />
                    <span>AI 분석 요약</span>
                    {roomSummaries.length > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[0.62rem] font-extrabold tabular-nums ${
                          popupTab === 'ai'
                            ? 'bg-white/20 text-white'
                            : 'bg-primary-purple/15 text-primary-purple'
                        }`}
                      >
                        {roomSummaries.length}
                      </span>
                    )}
                  </button>
                </div>

                {popupTab === 'chat' ? (
                  <>
                    {/* Chat Message List */}
                    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
                      <ChatMessageList
                        messages={messages}
                        roomSlug={selectedRoom.slug}
                        currentUserId={user?.id ?? null}
                        isAuthenticated={isAuthenticated}
                        loading={loadingMessages}
                        loadingOlder={loadingOlder}
                        hasMoreOlder={Boolean(nextCursor)}
                        onLoadOlder={handleLoadOlder}
                        onDeleteMessage={handleDeleteMessage}
                        onReportMessage={handleReportMessage}
                      />
                    </div>

                    {/* Chat Input Bar */}
                    <ChatInputBar
                      isAuthenticated={isAuthenticated}
                      activeSanction={activeSanction}
                      disabled={!socketConnected}
                      sending={sending}
                      compact
                      onSendText={handleSendText}
                      onSendLottoShare={handleSendLottoShare}
                    />
                  </>
                ) : (
                  /* One-glance Room AI Analysis View */
                  <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3.5">
                    {loadingAiSummaries && roomSummaries.length === 0 ? (
                      <div className="flex flex-1 flex-col items-center justify-center gap-2 py-12 text-xs text-muted">
                        <div className="spinner !m-0" />
                        <span>AI 분석 요약을 불러오고 있어요...</span>
                      </div>
                    ) : (
                      <>
                        {/* Room Daily AI Summaries */}
                        <div className="flex items-center justify-between px-0.5">
                          <span className="text-[0.72rem] font-extrabold text-main">
                            {selectedRoom.topicTag} AI 일일 분석 (
                            {roomSummaries.length}
                            건)
                          </span>
                          <span className="text-[0.66rem] text-dim">
                            매일 23:00 자동 정리
                          </span>
                        </div>

                        {roomSummaries.length === 0 ? (
                          <div className="rounded-2xl border border-dashed border-glass-border bg-surface/50 p-5 text-center text-xs leading-relaxed text-muted">
                            {activeTheme.aiEmptyHint}
                          </div>
                        ) : (
                          roomSummaries.map((item) => (
                            <article
                              key={item.id}
                              className={`rounded-2xl border p-3.5 ${activeTheme.aiCardSurface}`}
                            >
                              <div className="flex items-center justify-between gap-2">
                                <span
                                  className={`rounded-full border px-2 py-0.5 text-[0.62rem] font-extrabold ${activeTheme.aiBadge}`}
                                >
                                  제 {item.round}회 · {item.summaryDate}
                                </span>
                                <span className="text-[0.65rem] text-muted tabular-nums">
                                  대화 {item.sourceMessageCount}건 분석
                                </span>
                              </div>
                              <h4 className="mt-2 mb-1.5 text-[0.82rem] font-extrabold leading-snug text-main">
                                {item.content?.headline || item.title}
                              </h4>
                              {item.content?.keyPoints?.length > 0 && (
                                <ul className="m-0 space-y-1 pl-4 text-[0.74rem] leading-relaxed text-main/90">
                                  {item.content.keyPoints.map((pt, i) => (
                                    <li key={i}>{pt}</li>
                                  ))}
                                </ul>
                              )}
                              {item.mentionedNumbers?.length > 0 && (
                                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                                  {item.mentionedNumbers
                                    .slice(0, 6)
                                    .map((m) => (
                                      <span
                                        key={m.number}
                                        className="inline-flex items-center gap-1 rounded-full border border-glass-border bg-card/80 pr-1.5"
                                      >
                                        <LottoBall
                                          number={m.number}
                                          size="sm"
                                        />
                                        <span className="text-[0.64rem] font-bold text-muted tabular-nums">
                                          {m.uniqueUsers}명
                                        </span>
                                      </span>
                                    ))}
                                </div>
                              )}
                              {item.content?.sentimentNote && (
                                <p className="mt-2 mb-0 rounded-xl bg-surface/70 px-2.5 py-1.5 text-[0.7rem] leading-relaxed text-muted">
                                  {item.content.sentimentNote}
                                </p>
                              )}
                            </article>
                          ))
                        )}
                      </>
                    )}
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      )}

      {/* Radial 5-Room Counter-Clockwise Fan-out (always painted ABOVE chat popup) */}
      <div
        style={{ zIndex: 110 }}
        className="pointer-events-none relative h-14 w-14"
        aria-hidden={!isRadialOpen}
      >
        {rooms.slice(0, 5).map((room, idx) => {
          const angleDeg = RADIAL_ANGLES_DEG[idx] ?? 90 + idx * 22.5;
          const rad = (angleDeg * Math.PI) / 180;
          const tx = Math.round(Math.cos(rad) * radius);
          const ty = Math.round(-Math.sin(rad) * radius);
          const theme = getRoomVisualTheme(room.slug);
          const ring = ROOM_RING_COLOR[room.slug] ?? ROOM_RING_COLOR.carryover;
          const isHottest = room.id === hottestRoomId;
          const isCurrent = isChatOpen && room.id === selectedRoomId;
          const delayMs = isRadialOpen ? idx * 45 : (4 - idx) * 25;

          return (
            <div
              key={room.id}
              style={{
                transform: isRadialOpen
                  ? `translate(${tx}px, ${ty}px) scale(1)`
                  : 'translate(0px, 0px) scale(0.35)',
                opacity: isRadialOpen ? 1 : 0,
                transitionDelay: `${delayMs}ms`,
              }}
              className={`group absolute bottom-1.5 right-1.5 z-10 hover:z-50 focus-within:z-50 transition-all duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                isRadialOpen ? 'pointer-events-auto' : 'pointer-events-none'
              }`}
            >
              <button
                type="button"
                tabIndex={isRadialOpen ? 0 : -1}
                onClick={() => handleSelectRoom(room)}
                aria-label={`${room.title}${isHottest ? ' (가장 활발한 토론방)' : ''}`}
                className={`relative flex h-11 w-11 sm:h-12 sm:w-12 cursor-pointer items-center justify-center rounded-full border-2 bg-card/95 shadow-lg backdrop-blur-md transition-transform duration-150 hover:scale-110 ${
                  isHottest
                    ? 'lounge-flame-aura border-orange-400 text-orange-500 dark:text-orange-300'
                    : `${ring.border} ${ring.text}`
                } ${isCurrent ? `ring-4 ${ring.activeRing} scale-105` : ''}`}
              >
                <theme.Icon className="h-5 w-5" />

                {/* Flame badge for hottest room */}
                {isHottest && (
                  <span
                    title="가장 활발한 토론방"
                    className="lounge-flame-flicker absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-linear-to-tr from-rose-600 via-orange-500 to-amber-300 text-white shadow-[0_0_10px_rgba(249,115,22,0.85)]"
                  >
                    <FlameBadgeIcon className="h-3 w-3" />
                  </span>
                )}
              </button>

              {/* Hover / Focus Topic Label Tooltip (never clipped behind sibling circles) */}
              <div
                className={`pointer-events-none absolute whitespace-nowrap rounded-xl border border-white/20 bg-slate-950/95 px-2.5 py-1 text-[0.74rem] font-bold text-white opacity-0 shadow-xl backdrop-blur-md transition-opacity duration-150 group-hover:opacity-100 group-focus-within:opacity-100 ${
                  idx <= 1
                    ? 'bottom-full right-0 mb-2'
                    : 'right-full top-1/2 mr-2.5 -translate-y-1/2'
                }`}
              >
                <span>{room.topicTag}</span>
                {room.onlineCount > 0 && (
                  <span className="ml-1.5 text-[0.66rem] font-semibold text-primary-cyan">
                    {room.onlineCount}명
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Dual soft radar ripple rings behind main FAB when closed */}
      {!isChatOpen && !isRadialOpen && (
        <div
          aria-hidden="true"
          style={{ zIndex: 105 }}
          className="pointer-events-none absolute bottom-0 right-0 h-14 w-14"
        >
          <span className="lounge-radar-ring absolute inset-0 rounded-full border-2 border-rose-500/60 dark:border-rose-400/60" />
          <span className="lounge-radar-ring-delayed absolute inset-0 rounded-full border-2 border-primary-cyan/55" />
        </div>
      )}

      {/* Main Circular Bottom-Right FAB */}
      <button
        type="button"
        onClick={handleToggleFab}
        style={{ zIndex: 110 }}
        aria-expanded={isRadialOpen}
        aria-label={
          isChatOpen && selectedRoom
            ? `${selectedRoom.title} 열림 — 눌러서 토론방 전환`
            : 'LIVE 토론방 열기'
        }
        className={`absolute bottom-0 right-0 flex h-14 w-14 cursor-pointer items-center justify-center rounded-full border-2 shadow-xl transition-all duration-200 hover:scale-105 active:scale-95 ${
          isChatOpen && activeRing
            ? `bg-card/95 ${activeRing.border} ${activeRing.text} ring-4 ${activeRing.activeRing}`
            : 'border-white/40 bg-linear-to-br from-primary-cyan via-sky-500 to-indigo-600 text-white shadow-[0_8px_28px_rgba(6,182,212,0.45)]'
        } ${!isChatOpen && !isRadialOpen ? 'lounge-heartbeat-bounce' : ''}`}
      >
        <ActiveTopicIcon
          className={`h-6 w-6 transition-transform duration-200 ${
            isRadialOpen ? 'rotate-12 scale-110' : ''
          }`}
        />

        {/* High-contrast LIVE signal pill with inline broadcast wave SVG */}
        <span className="pointer-events-none absolute -bottom-2 inline-flex items-center gap-1 rounded-full bg-linear-to-r from-rose-600 via-red-500 to-orange-500 px-2 py-0.5 text-[0.58rem] font-black tracking-wider text-white shadow-[0_2px_10px_rgba(244,63,94,0.65)] ring-2 ring-card">
          <svg
            width="9"
            height="9"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="shrink-0"
          >
            <path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9" />
            <path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5" />
            <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
            <path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5" />
            <path d="M19.1 4.9C23 8.8 23 15.1 19.1 19" />
          </svg>
          <span>LIVE</span>
        </span>
      </button>
    </div>,
    document.body,
  );
}
