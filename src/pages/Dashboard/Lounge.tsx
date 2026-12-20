import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Socket } from 'socket.io-client';
import { AiSummarySidePanel } from '../../components/Lounge/AiSummarySidePanel';
import {
  AiBotIcon,
  ChatBubbleIcon,
  LockIcon,
} from '../../components/Lounge/LoungeIcons';
import { getRoomVisualTheme } from '../../components/Lounge/roomTheme';
import { ChatInputBar } from '../../components/Lounge/ChatInputBar';
import { ChatMessageList } from '../../components/Lounge/ChatMessageList';
import { GlobalBriefingBanner } from '../../components/Lounge/GlobalBriefingBanner';
import { RoomListSidebar } from '../../components/Lounge/RoomListSidebar';
import { RoundBriefingArchiveModal } from '../../components/Lounge/RoundBriefingArchiveModal';
import { SEO } from '../../components/SEO';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import {
  fetchChatRooms,
  fetchLatestGlobalBriefing,
  fetchMyChatSanction,
  fetchRoomMessages,
  fetchRoomSummaries,
  reportChatMessage,
} from '../../services/chatLoungeApi';
import type {
  ChatAiSummaryItem,
  ChatMessageItem,
  ChatReportReason,
  ChatRoomItem,
  GlobalBriefingItem,
  UserChatSanction,
} from '../../types/chatLounge';
import { API_BASE_URL } from '../../utils';
import { EQUIPPED_BADGE_CHANGED_EVENT } from '../../services/workspaceApi';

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

export function Lounge() {
  const { showAlert } = useApp();
  const { user, isAuthenticated, getAccessToken } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  // Rooms & selection
  const [rooms, setRooms] = useState<ChatRoomItem[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<'rooms' | 'chat'>('rooms');

  // Messages
  const [messages, setMessages] = useState<ChatMessageItem[]>([]);

  // Live sync equipped achievement badge on own messages when changed in Profile modal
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
                author: {
                  ...m.author,
                  equippedBadgeKey: nextBadgeKey,
                },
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
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [sending, setSending] = useState(false);
  const [activeSanction, setActiveSanction] = useState<UserChatSanction | null>(
    null,
  );

  // Room AI Daily Summaries
  const [roomSummaries, setRoomSummaries] = useState<ChatAiSummaryItem[]>([]);
  const [loadingSummaries, setLoadingSummaries] = useState(false);
  const [showSummaryPanel, setShowSummaryPanel] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth >= 1280 : false,
  );

  // Global Saturday 18:00 Briefing
  const [globalBriefing, setGlobalBriefing] =
    useState<GlobalBriefingItem | null>(null);
  const [loadingBriefing, setLoadingBriefing] = useState(true);
  const [showBriefingArchive, setShowBriefingArchive] = useState(false);

  // Socket connection state
  const socketRef = useRef<Socket | null>(null);
  const selectedRoomIdRef = useRef<string | null>(null);
  const joinedRoomIdRef = useRef<string | null>(null);
  const [socketConnected, setSocketConnected] = useState(false);

  useEffect(() => {
    selectedRoomIdRef.current = selectedRoomId;
  }, [selectedRoomId]);

  const selectedRoom = useMemo(
    () => rooms.find((r) => r.id === selectedRoomId) ?? null,
    [rooms, selectedRoomId],
  );

  // Load current user's active chat sanction when authenticated
  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    void (async () => {
      try {
        const sanction = await fetchMyChatSanction();
        if (active) setActiveSanction(sanction);
      } catch {
        // Ignore sanction fetch failures
      }
    })();
    return () => {
      active = false;
    };
  }, [isAuthenticated]);

  // 1. Initial load: rooms + latest global briefing
  useEffect(() => {
    let active = true;

    void (async () => {
      setLoadingRooms(true);
      try {
        const fetchedRooms = await fetchChatRooms();
        if (!active) return;
        setRooms(fetchedRooms);

        const requestedParam = searchParams.get('room');
        const matched = requestedParam
          ? fetchedRooms.find(
              (r) => r.id === requestedParam || r.slug === requestedParam,
            )
          : null;

        const initialRoom = matched ?? fetchedRooms[0] ?? null;
        if (initialRoom) {
          setSelectedRoomId(initialRoom.id);
          if (requestedParam) {
            setMobileView('chat');
          }
        }
      } catch (err) {
        if (!active) return;
        showAlert(
          'error',
          err instanceof Error
            ? err.message
            : '채팅방 목록을 불러오지 못했습니다.',
        );
      } finally {
        if (active) setLoadingRooms(false);
      }
    })();

    void (async () => {
      setLoadingBriefing(true);
      try {
        const latest = await fetchLatestGlobalBriefing();
        if (!active) return;
        setGlobalBriefing(latest);
      } catch {
        // Non-blocking: teaser state will be shown
      } finally {
        if (active) setLoadingBriefing(false);
      }
    })();

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 2. Socket.IO /lounge namespace connection
  useEffect(() => {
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
            if (!sanction) {
              setActiveSanction(null);
              const targetRoom = selectedRoomIdRef.current;
              if (
                activeSocket?.connected &&
                targetRoom &&
                !joinedRoomIdRef.current
              ) {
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
              showAlert(
                'success',
                '관리자에 의해 토론방 제재가 즉시 해제되었습니다.',
              );
              return;
            }
            if (!sanction.type) return;
            setActiveSanction(sanction);
            if (sanction.type === 'BAN' && joinedRoomIdRef.current) {
              activeSocket?.emit('room:leave', {
                roomId: joinedRoomIdRef.current,
              });
              joinedRoomIdRef.current = null;
            }
            const actionLabel =
              sanction.type === 'BAN' ? '이용 정지' : '채팅 금지';
            showAlert(
              'error',
              `관리자에 의해 ${actionLabel} 처리되었습니다. (사유: ${sanction.reason})`,
            );
          },
        );

        activeSocket.on(
          'message:blinded',
          (payload: { roomId: string; messageId: string }) => {
            if (!payload?.messageId) return;
            if (payload.roomId === selectedRoomIdRef.current) {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === payload.messageId
                    ? {
                        ...m,
                        isBlinded: true,
                        content: '관리자에 의해 가려진 메시지입니다.',
                        metadata: null,
                      }
                    : m,
                ),
              );
            }
          },
        );

        const handleAiSummary = (payload: {
          summary?: ChatAiSummaryItem;
          message?: ChatMessageItem;
        }) => {
          const summary = payload?.summary;
          if (summary && summary.roomId === selectedRoomIdRef.current) {
            setRoomSummaries((prev) =>
              prev.some((s) => s.id === summary.id) ? prev : [summary, ...prev],
            );
          }
          const aiMsg = payload?.message;
          if (aiMsg && aiMsg.roomId === selectedRoomIdRef.current) {
            setMessages((prev) =>
              prev.some((m) => m.id === aiMsg.id)
                ? prev
                : [
                    ...prev,
                    {
                      ...aiMsg,
                      createdAt:
                        typeof aiMsg.createdAt === 'string'
                          ? aiMsg.createdAt
                          : new Date(aiMsg.createdAt).toISOString(),
                      author: aiMsg.author ?? null,
                    },
                  ],
            );
          }
        };

        activeSocket.on('ai:summary', handleAiSummary);
        activeSocket.on('ai:summary-posted', handleAiSummary);

        const handleGlobalBriefing = (briefing: GlobalBriefingItem) => {
          if (!briefing?.id) return;
          setGlobalBriefing(briefing);
          showAlert(
            'success',
            `제 ${briefing.round}회차 AI 사회자 종합 브리핑이 공개되었습니다!`,
          );
        };

        activeSocket.on('ai:global-briefing', handleGlobalBriefing);
        activeSocket.on('lounge:global-briefing', handleGlobalBriefing);
      } catch (err) {
        console.error('Failed to connect to /lounge WebSocket:', err);
      }
    };

    void connectSocket();

    return () => {
      isDisposed = true;
      if (activeSocket) {
        if (joinedRoomIdRef.current) {
          activeSocket.emit('room:leave', { roomId: joinedRoomIdRef.current });
          joinedRoomIdRef.current = null;
        }
        activeSocket.disconnect();
      }
      socketRef.current = null;
      setSocketConnected(false);
    };
  }, [isAuthenticated, getAccessToken, showAlert]);

  // 3. Switch room: leave old room, join new room, load messages & summaries
  useEffect(() => {
    if (!selectedRoomId) return;
    let active = true;

    const socket = socketRef.current;
    if (socket?.connected) {
      if (
        joinedRoomIdRef.current &&
        joinedRoomIdRef.current !== selectedRoomId
      ) {
        socket.emit('room:leave', { roomId: joinedRoomIdRef.current });
      }
      socket.emit(
        'room:join',
        { roomId: selectedRoomId },
        (ack?: RoomJoinAck) => {
          if (ack?.ok) {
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
      await Promise.resolve();
      if (!active) return;
      setMessages([]);
      setNextCursor(null);
      setLoadingMessages(true);
      try {
        const page = await fetchRoomMessages(selectedRoomId, undefined, 50);
        if (!active) return;
        setMessages(page.messages ?? []);
        setNextCursor(page.nextCursor ?? null);
      } catch (err) {
        if (!active) return;
        showAlert(
          'error',
          err instanceof Error ? err.message : '메시지를 불러오지 못했습니다.',
        );
      } finally {
        if (active) setLoadingMessages(false);
      }
    })();

    void (async () => {
      await Promise.resolve();
      if (!active) return;
      setLoadingSummaries(true);
      try {
        const summaries = await fetchRoomSummaries(selectedRoomId, 14);
        if (!active) return;
        setRoomSummaries(summaries);
      } catch {
        if (active) setRoomSummaries([]);
      } finally {
        if (active) setLoadingSummaries(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [selectedRoomId, showAlert]);

  const handleSelectRoom = useCallback(
    (roomId: string) => {
      setSelectedRoomId(roomId);
      setMobileView('chat');
      const target = rooms.find((r) => r.id === roomId);
      if (target) {
        setSearchParams({ room: target.slug }, { replace: true });
      }
    },
    [rooms, setSearchParams],
  );

  const handleLoadOlder = useCallback(async () => {
    if (!selectedRoomId || !nextCursor || loadingOlder) return;
    setLoadingOlder(true);
    try {
      const page = await fetchRoomMessages(selectedRoomId, nextCursor, 50);
      const older = page.messages ?? [];
      setMessages((prev) => {
        const existingIds = new Set(prev.map((m) => m.id));
        const uniqueOlder = older.filter((m) => !existingIds.has(m.id));
        return [...uniqueOlder, ...prev];
      });
      setNextCursor(page.nextCursor ?? null);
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

  const emitMessage = useCallback(
    (payload: {
      roomId: string;
      content: string;
      messageType: 'TEXT' | 'LOTTO_SHARE';
      metadata?: Record<string, unknown>;
    }): Promise<void> => {
      return new Promise((resolve) => {
        const socket = socketRef.current;
        if (!socket || !socket.connected) {
          showAlert(
            'error',
            '실시간 서버와 연결이 끊어졌습니다. 잠시 후 다시 시도해 주세요.',
          );
          resolve();
          return;
        }

        setSending(true);
        socket.emit('message:send', payload, (ack?: SendMessageAck) => {
          setSending(false);
          if (!ack?.ok) {
            showAlert('error', ack?.error || '메시지 전송에 실패했습니다.');
          } else if (ack.message) {
            setMessages((prev) =>
              prev.some((m) => m.id === ack.message!.id)
                ? prev
                : [...prev, ack.message!],
            );
          }
          resolve();
        });
      });
    },
    [showAlert],
  );

  const handleSendText = useCallback(
    async (content: string) => {
      if (!selectedRoomId) return;
      await emitMessage({
        roomId: selectedRoomId,
        content,
        messageType: 'TEXT',
      });
    },
    [selectedRoomId, emitMessage],
  );

  const handleSendLottoShare = useCallback(
    async (numbers: number[], label?: string, note?: string) => {
      if (!selectedRoomId) return;
      await emitMessage({
        roomId: selectedRoomId,
        content: note ?? '',
        messageType: 'LOTTO_SHARE',
        metadata: label ? { numbers, label } : { numbers },
      });
    },
    [selectedRoomId, emitMessage],
  );

  const handleDeleteMessage = useCallback(
    (messageId: string) => {
      const socket = socketRef.current;
      if (!socket || !socket.connected) {
        showAlert('error', '서버와 연결되어 있지 않습니다.');
        return;
      }

      socket.emit('message:delete', { messageId }, (ack?: SocketAckBase) => {
        if (!ack?.ok) {
          showAlert('error', ack?.error || '메시지 삭제에 실패했습니다.');
        } else {
          setMessages((prev) => prev.filter((m) => m.id !== messageId));
        }
      });
    },
    [showAlert],
  );

  const handleReportMessage = useCallback(
    async (messageId: string, reason: ChatReportReason, detail?: string) => {
      try {
        await reportChatMessage(messageId, { reason, detail });
        showAlert(
          'success',
          '신고가 접수되었습니다. 운영팀이 신속히 확인하겠습니다.',
        );
      } catch (err) {
        showAlert(
          'error',
          err instanceof Error ? err.message : '신고 접수에 실패했습니다.',
        );
      }
    },
    [showAlert],
  );

  const effectiveSanction = isAuthenticated ? activeSanction : null;

  if (effectiveSanction?.type === 'BAN') {
    const expiryLabel = effectiveSanction.expiresAt
      ? `${new Date(effectiveSanction.expiresAt).toLocaleString('ko-KR', {
          year: 'numeric',
          month: 'numeric',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        })} 해제 예정`
      : '영구 이용 정지';
    const targetList =
      effectiveSanction.targetMessageContents &&
      effectiveSanction.targetMessageContents.length > 0
        ? effectiveSanction.targetMessageContents
        : effectiveSanction.targetMessageContent
          ? [effectiveSanction.targetMessageContent]
          : [];

    return (
      <div className="flex flex-col gap-4">
        <SEO
          title="로또 토론방"
          description="이월수·열냉번호·알고리즘 전략별 실시간 로또 토론방과 AI 사회자 일일 요약 및 토요일 종합 브리핑"
        />
        <div className="mx-auto my-10 w-full max-w-lg rounded-2xl border border-rose-500/35 bg-card/95 p-6 sm:p-8 shadow-glass text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-500/35 bg-rose-500/12 text-rose-400">
            <LockIcon className="h-7 w-7" />
          </div>
          <h1 className="m-0 text-lg sm:text-xl font-extrabold text-main">
            로또 토론방 이용이 정지되었습니다
          </h1>
          <p className="m-0 mt-1.5 text-xs sm:text-sm text-muted">
            커뮤니티 운영 정책 위반으로 토론방 입장 및 열람이 제한되었습니다.
          </p>

          <div className="mt-5 space-y-2.5 rounded-xl border border-glass-border bg-surface/70 p-4 text-left text-xs sm:text-[0.84rem]">
            <div>
              <span className="font-bold text-main">제재 유형:</span>{' '}
              <span className="font-bold text-rose-400">
                라운지 이용 정지 (BAN)
              </span>
            </div>
            <div>
              <span className="font-bold text-main">기간:</span>{' '}
              <span className="text-main/90">{expiryLabel}</span>
            </div>
            <div>
              <span className="font-bold text-main">사유:</span>{' '}
              <span className="text-main/90">{effectiveSanction.reason}</span>
            </div>
            {targetList.length > 0 && (
              <div className="pt-1 flex flex-col items-start gap-1.5">
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-400">
                  <ChatBubbleIcon className="h-3.5 w-3.5" />
                  <span>
                    대상 채팅
                    {targetList.length > 1 ? ` (${targetList.length}건)` : ''}
                  </span>
                </span>
                <div className="flex flex-col items-start gap-1 max-w-full">
                  {targetList.map((msg, idx) => (
                    <div
                      key={idx}
                      className="inline-block max-w-full rounded-xl rounded-tl-xs border border-rose-500/35 bg-rose-500/12 px-3 py-1.5 text-xs font-medium text-main break-words"
                    >
                      {msg}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              to="/support?type=CHAT_SANCTION"
              className="rounded-xl bg-rose-500 px-4 py-2.5 text-xs sm:text-sm font-bold text-white no-underline transition-all hover:brightness-105"
            >
              1:1 제재 해제 문의
            </Link>
            <Link
              to="/home"
              className="rounded-xl border border-glass-border bg-surface px-4 py-2.5 text-xs sm:text-sm font-bold text-main no-underline transition-colors hover:bg-surface-hover"
            >
              홈으로 돌아가기
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <SEO
        title="로또 토론방"
        description="이월수·열냉번호·알고리즘 전략별 실시간 로또 토론방과 AI 사회자 일일 요약 및 토요일 종합 브리핑"
      />

      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="m-0 font-display text-xl sm:text-2xl font-extrabold tracking-tight text-main">
              로또 토론방
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-600 dark:text-emerald-400">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  socketConnected
                    ? 'bg-emerald-500 animate-pulse'
                    : 'bg-amber-500'
                }`}
              />
              <span>{socketConnected ? 'LIVE' : '연결 중'}</span>
            </span>
          </div>
          <p className="m-0 mt-0.5 text-xs sm:text-sm text-dim">
            주제별 로또 분석 토론 ·{' '}
            <code className="rounded bg-surface px-1 py-0.5 text-[0.75rem] text-primary-cyan">
              #번호
            </code>{' '}
            로 공 표시 · 매일 23:00 AI 요약
          </p>
        </div>
      </div>

      {/* Top Saturday 18:00 Global Briefing Banner */}
      <GlobalBriefingBanner
        briefing={globalBriefing}
        loading={loadingBriefing}
        onOpenArchive={() => setShowBriefingArchive(true)}
      />

      {/* Main Responsive Workspace: Room Sidebar + Active Chat Pane + Collapsible AI Summary Panel */}
      <div className="flex h-[calc(100dvh-260px)] min-h-[540px] max-h-[820px] gap-4">
        {/* Left: Room List Sidebar (always visible on md+, toggled on mobile) */}
        <div
          className={`${
            mobileView === 'rooms' ? 'flex w-full' : 'hidden'
          } md:flex md:w-[260px] lg:w-[270px] shrink-0 flex-col`}
        >
          <RoomListSidebar
            rooms={rooms}
            selectedRoomId={selectedRoomId}
            loading={loadingRooms}
            onSelectRoom={handleSelectRoom}
          />
        </div>

        {/* Center: Active Chat Room Pane (themed border matches selected room) */}
        <section
          className={`${
            mobileView === 'chat' ? 'flex' : 'hidden'
          } md:flex min-w-0 flex-1 flex-col rounded-2xl border bg-card/90 shadow-glass overflow-hidden transition-colors ${
            selectedRoom
              ? getRoomVisualTheme(selectedRoom.slug).paneBorder
              : 'border-glass-border'
          }`}
        >
          {/* Chat Room Header */}
          {(() => {
            const roomTheme = getRoomVisualTheme(selectedRoom?.slug);
            const RoomIcon = roomTheme.Icon;
            const headerDesc =
              roomTheme.shortDescription || selectedRoom?.description;
            return (
              <div
                className={`flex items-center justify-between gap-2 border-b border-glass-border px-4 py-3 ${
                  selectedRoom ? roomTheme.headerBg : ''
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileView('rooms')}
                    className="flex md:hidden h-8 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-glass-border bg-surface px-2.5 text-xs font-bold text-muted hover:text-main"
                  >
                    <span>←</span>
                    <span>방 목록</span>
                  </button>

                  {selectedRoom && (
                    <span
                      className={`hidden sm:inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${roomTheme.iconBox}`}
                    >
                      <RoomIcon className="h-4.5 w-4.5" />
                    </span>
                  )}

                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {selectedRoom && (
                        <span
                          className={`hidden sm:inline-flex shrink-0 rounded-md border px-1.5 py-0.5 text-[11px] font-bold ${roomTheme.tagBadge}`}
                        >
                          #{selectedRoom.topicTag}
                        </span>
                      )}
                      <h2 className="m-0 truncate text-sm sm:text-base font-extrabold text-main">
                        {selectedRoom?.title || '토론방을 선택해 주세요'}
                      </h2>
                    </div>
                    {selectedRoom && (
                      <p className="m-0 mt-0.5 text-[0.73rem] text-muted">
                        {headerDesc}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {selectedRoom && (
                    <span className="hidden sm:inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      <span>{selectedRoom.onlineCount}명 접속중</span>
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowSummaryPanel((prev) => !prev)}
                    className={`inline-flex items-center gap-1.5 cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                      showSummaryPanel
                        ? roomTheme.aiButtonActive
                        : `border-glass-border bg-surface text-muted ${roomTheme.aiButtonHover} hover:text-main`
                    }`}
                  >
                    <AiBotIcon className="h-3.5 w-3.5" />
                    <span>
                      AI 요약
                      {roomSummaries.length > 0
                        ? ` (${roomSummaries.length})`
                        : ''}
                    </span>
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Message List */}
          <ChatMessageList
            messages={messages}
            roomSlug={selectedRoom?.slug}
            currentUserId={user?.id ?? null}
            isAuthenticated={isAuthenticated}
            loading={loadingMessages}
            loadingOlder={loadingOlder}
            hasMoreOlder={Boolean(nextCursor)}
            onLoadOlder={() => void handleLoadOlder()}
            onDeleteMessage={handleDeleteMessage}
            onReportMessage={handleReportMessage}
          />

          {/* Input Bar */}
          <ChatInputBar
            isAuthenticated={isAuthenticated}
            activeSanction={isAuthenticated ? activeSanction : null}
            disabled={!selectedRoomId || !socketConnected}
            sending={sending}
            onSendText={handleSendText}
            onSendLottoShare={handleSendLottoShare}
          />
        </section>

        {/* Right: Collapsible AI Daily Summary Panel (Desktop 300px / Mobile Bottom Sheet) */}
        <AiSummarySidePanel
          roomTitle={selectedRoom?.title}
          roomSlug={selectedRoom?.slug}
          summaries={roomSummaries}
          loading={loadingSummaries}
          isOpen={showSummaryPanel}
          onClose={() => setShowSummaryPanel(false)}
        />
      </div>

      {/* Round Briefing Archive Modal */}
      <RoundBriefingArchiveModal
        isOpen={showBriefingArchive}
        onClose={() => setShowBriefingArchive(false)}
        initialRound={globalBriefing?.round ?? null}
      />
    </div>
  );
}
