/* eslint-disable */
import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { useAuth, authFetch } from '../context/AuthContext';
import { API_BASE_URL } from '../utils';
import { ProfileHeroCard } from './profile/ProfileHeroCard';
import {
  PredictionStatsCard,
  FavoriteNumbersCard,
  CommunitySummaryCard,
} from './profile/ProfileStatsDashboard';
import { ProfileVisibilityPanel } from './profile/ProfileVisibilityPanel';
import {
  DEFAULT_PROFILE_VISIBILITY,
  type ProfileVisibilitySettings,
  type StatsFilterScope,
  type UserProfileStatsData,
} from './profile/types';
import { ChatBubbleIcon } from './Lounge/LoungeIcons';
import {
  dispatchLiveLoungePrefChanged,
  LIVE_LOUNGE_STORAGE_KEY,
} from './Lounge/liveLoungeEvents';
import { BadgeEmblemIcon, EquippedBadgeChip } from './Workspace/BadgeEmblem';
import {
  GRAND_SLAM_BADGE_KEY,
  TIER_ORDER,
  TIER_STYLES,
} from './Workspace/badgeMeta';
import {
  equipBadge,
  fetchAchievements,
  type AchievementCategory,
  type AchievementsOverview,
} from '../services/workspaceApi';

function renderNotificationContent(content: string) {
  const lines = content.split('\n');
  type Block =
    | { kind: 'chat-group'; messages: string[] }
    | { kind: 'kv'; label: string; value: string }
    | { kind: 'text'; text: string };

  const blocks: Block[] = [];
  for (const line of lines) {
    const targetMatch = line.match(/^대상 채팅:\s*"?(.*?)"?$/);
    if (targetMatch) {
      const chatText = targetMatch[1];
      const prev = blocks[blocks.length - 1];
      if (prev && prev.kind === 'chat-group') {
        prev.messages.push(chatText);
      } else {
        blocks.push({ kind: 'chat-group', messages: [chatText] });
      }
      continue;
    }

    const kvMatch = line.match(/^(사유|기간):\s*(.+)$/);
    if (kvMatch) {
      blocks.push({ kind: 'kv', label: kvMatch[1], value: kvMatch[2] });
      continue;
    }

    blocks.push({ kind: 'text', text: line });
  }

  return (
    <div className="space-y-2 text-[0.86rem] leading-[1.6] text-main/90">
      {blocks.map((block, idx) => {
        if (block.kind === 'chat-group') {
          return (
            <div key={idx} className="my-1.5 flex flex-col items-start gap-1.5">
              <span className="inline-flex items-center gap-1 text-[0.74rem] font-semibold text-rose-400">
                <ChatBubbleIcon className="h-3.5 w-3.5" />
                <span>
                  대상 채팅
                  {block.messages.length > 1
                    ? ` (${block.messages.length}건)`
                    : ''}
                </span>
              </span>
              <div className="flex flex-col items-start gap-1 max-w-full">
                {block.messages.map((msg, mIdx) => (
                  <div
                    key={mIdx}
                    className="inline-block max-w-full rounded-xl rounded-tl-xs border border-rose-500/35 bg-rose-500/12 px-3 py-1.5 text-[0.84rem] font-medium text-main break-words"
                  >
                    {msg}
                  </div>
                ))}
              </div>
            </div>
          );
        }

        if (block.kind === 'kv') {
          return (
            <div key={idx} className="text-main/90">
              <span className="font-bold text-main">{block.label}:</span>{' '}
              <span>{block.value}</span>
            </div>
          );
        }

        return (
          <div key={idx} className="whitespace-pre-wrap">
            {block.text}
          </div>
        );
      })}
    </div>
  );
}

interface UserDetailModalProps {
  isOpen: boolean;
  initialTab?: TabType;
  onClose: () => void;
  openPaymentModal: (target?: 'HON' | 'SUBSCRIPTION') => void;
}

type TabType =
  | 'PROFILE'
  | 'ACHIEVEMENTS'
  | 'VISIBILITY'
  | 'HISTORY'
  | 'NOTIFICATIONS';
type HistoryTabType = 'ALL' | 'FREE' | 'PAID';

interface HonEvent {
  id: number;
  type: string;
  amount: number;
  freeAmount: number;
  paidAmount: number;
  balance: number;
  description: string | null;
  createdAt: string;
}

interface NotificationItem {
  id: number;
  title: string;
  content: string;
  isRead: boolean;
  createdAt: string;
}

export function UserDetailModal({
  isOpen,
  initialTab,
  onClose,
  openPaymentModal,
}: UserDetailModalProps) {
  const { freeHon, paidHon, subscription, showAlert, checkIpStatus } = useApp();
  const { user, updateUser, logout } = useAuth();
  const nickname = user?.nickname;
  const userId = user?.id;

  const [activeTab, setActiveTab] = useState<TabType>(initialTab || 'PROFILE');
  const [achievementFilter, setAchievementFilter] = useState<
    'ALL' | AchievementCategory
  >('ALL');
  const [showLiveLounge, setShowLiveLounge] = useState<boolean>(() => {
    if (typeof window === 'undefined') return true;
    const cached = localStorage.getItem(LIVE_LOUNGE_STORAGE_KEY);
    return cached === null ? true : cached !== '0';
  });
  const [savingLiveLounge, setSavingLiveLounge] = useState(false);

  useEffect(() => {
    if (isOpen && initialTab) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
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
          setShowLiveLounge(rawVal);
        }
      } catch {
        // ignore
      }
    })();
    return () => {
      active = false;
    };
  }, [isOpen]);

  const handleToggleLiveLounge = async () => {
    if (savingLiveLounge) return;
    const next = !showLiveLounge;
    setShowLiveLounge(next);
    dispatchLiveLoungePrefChanged(next);
    setSavingLiveLounge(true);
    try {
      const res = await authFetch(`${API_BASE_URL}/user/preferences`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ showLiveLounge: next }),
      });
      if (!res.ok && res.status !== 404) {
        throw new Error('설정을 저장하지 못했습니다.');
      }
      showAlert(
        'success',
        next
          ? '우측 하단 LIVE 토론방 버튼이 활성화되었습니다.'
          : '우측 하단 LIVE 토론방 버튼을 숨겼습니다.',
      );
    } catch (err) {
      setShowLiveLounge(!next);
      dispatchLiveLoungePrefChanged(!next);
      showAlert(
        'error',
        err instanceof Error
          ? err.message
          : '설정 변경 중 오류가 발생했습니다.',
      );
    } finally {
      setSavingLiveLounge(false);
    }
  };

  // Nickname State
  const [nicknameInput, setNicknameInput] = useState('');
  const [isChecking, setIsChecking] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [isAvailable, setIsAvailable] = useState<boolean | null>(null);
  const [isSubmittingNickname, setIsSubmittingNickname] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  // History State
  const [events, setEvents] = useState<HonEvent[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyTab, setHistoryTab] = useState<HistoryTabType>('ALL');

  // Notifications State
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loadingNoti, setLoadingNoti] = useState(false);
  const [expandedNotiId, setExpandedNotiId] = useState<number | null>(null);

  // Profile Stats State
  const [profileStats, setProfileStats] = useState<UserProfileStatsData | null>(
    null,
  );
  const [loadingStats, setLoadingStats] = useState(false);
  const [statsError, setStatsError] = useState(false);
  const [statsFilter, setStatsFilter] = useState<StatsFilterScope>('all');
  const statsFetchedRef = useRef(false);
  const [achievements, setAchievements] = useState<AchievementsOverview | null>(
    null,
  );
  const [loadingAchievements, setLoadingAchievements] = useState(false);
  const achievementsFetchedRef = useRef(false);

  // Profile Visibility State
  const [visibilitySettings, setVisibilitySettings] =
    useState<ProfileVisibilitySettings>(DEFAULT_PROFILE_VISIBILITY);
  const [loadingVisibility, setLoadingVisibility] = useState(false);
  const [savingVisibilityKey, setSavingVisibilityKey] = useState<
    keyof ProfileVisibilitySettings | 'ALL' | null
  >(null);
  const visibilityFetchedRef = useRef(false);

  const fetchProfileVisibility = useCallback(async () => {
    if (visibilityFetchedRef.current) return;
    visibilityFetchedRef.current = true;
    setLoadingVisibility(true);
    try {
      const res = await authFetch(`${API_BASE_URL}/user/profile-visibility`);
      if (res.ok) {
        const json = await res.json();
        if (json.data) {
          setVisibilitySettings(json.data);
        }
      } else {
        visibilityFetchedRef.current = false;
      }
    } catch {
      visibilityFetchedRef.current = false;
      showAlert('error', '공개 설정을 불러오지 못했습니다.');
    } finally {
      setLoadingVisibility(false);
    }
  }, [showAlert]);

  const handleToggleVisibility = async (
    key: keyof ProfileVisibilitySettings,
    value: boolean,
  ) => {
    const prev = visibilitySettings;
    const next = { ...prev, [key]: value };
    setVisibilitySettings(next);
    setSavingVisibilityKey(key);
    try {
      const res = await authFetch(`${API_BASE_URL}/user/profile-visibility`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ [key]: value }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.data) setVisibilitySettings(json.data);
      } else {
        setVisibilitySettings(prev);
        showAlert('error', '공개 설정 저장에 실패했습니다.');
      }
    } catch {
      setVisibilitySettings(prev);
      showAlert('error', '공개 설정 저장 중 오류가 발생했습니다.');
    } finally {
      setSavingVisibilityKey(null);
    }
  };

  const handleSetAllVisibility = async (value: boolean) => {
    const prev = visibilitySettings;
    const next: ProfileVisibilitySettings = {
      showPredictionStats: value,
      showFavoriteNumbers: value,
      showCommunityStats: value,
      showJoinedAt: value,
    };
    setVisibilitySettings(next);
    setSavingVisibilityKey('ALL');
    try {
      const res = await authFetch(`${API_BASE_URL}/user/profile-visibility`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(next),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.data) setVisibilitySettings(json.data);
        showAlert(
          'success',
          value
            ? '모든 항목이 공개로 설정되었습니다.'
            : '모든 항목이 비공개로 설정되었습니다.',
        );
      } else {
        setVisibilitySettings(prev);
        showAlert('error', '공개 설정 저장에 실패했습니다.');
      }
    } catch {
      setVisibilitySettings(prev);
      showAlert('error', '공개 설정 저장 중 오류가 발생했습니다.');
    } finally {
      setSavingVisibilityKey(null);
    }
  };

  const fetchProfileStats = useCallback(async (force = false) => {
    if (!force && statsFetchedRef.current) return;
    statsFetchedRef.current = true;
    setLoadingStats(true);
    setStatsError(false);
    try {
      const res = await authFetch(`${API_BASE_URL}/user/profile-stats`);
      if (res.ok) {
        const json = await res.json();
        setProfileStats(json.data ?? null);
      } else {
        setStatsError(true);
        statsFetchedRef.current = false;
      }
    } catch {
      setStatsError(true);
      statsFetchedRef.current = false;
    } finally {
      setLoadingStats(false);
    }
  }, []);

  const loadAchievements = useCallback(async (force = false) => {
    if (!force && achievementsFetchedRef.current) return;
    achievementsFetchedRef.current = true;
    setLoadingAchievements(true);
    try {
      const data = await fetchAchievements();
      setAchievements(data);
    } catch {
      achievementsFetchedRef.current = false;
    } finally {
      setLoadingAchievements(false);
    }
  }, []);

  const handleEquipProfileBadge = async (
    key: string,
    currentlyEquipped: boolean,
  ) => {
    try {
      const nextKey = currentlyEquipped ? null : key;
      const res = await equipBadge(nextKey);
      setAchievements((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          equippedBadgeKey: res.equippedBadgeKey,
          items: prev.items.map((item) => ({
            ...item,
            isEquipped: Boolean(nextKey && item.key === nextKey),
          })),
        };
      });
      showAlert(
        'success',
        nextKey
          ? '대표 배지를 장착했습니다.'
          : '대표 배지 장착을 해제했습니다.',
      );
    } catch (err) {
      showAlert('error', (err as Error).message);
    }
  };

  const handleCopyId = () => {
    if (userId) {
      navigator.clipboard.writeText(userId);
      showAlert('success', '고유 식별자가 복사되었습니다.');
    }
  };

  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const res = await authFetch(`${API_BASE_URL}/user/hon-events`);
      if (res.ok) {
        const data = await res.json();
        setEvents(Array.isArray(data.data) ? data.data : []);
      }
    } catch {
      showAlert('error', 'HON 사용내역을 불러오지 못했습니다.');
    } finally {
      setLoadingHistory(false);
    }
  }, [showAlert]);

  const fetchNotifications = useCallback(async () => {
    setLoadingNoti(true);
    try {
      const res = await authFetch(
        `${API_BASE_URL}/user/notifications?t=${Date.now()}`,
        {
          cache: 'no-store',
        },
      );
      if (res.ok) {
        const data = await res.json();
        setNotifications(Array.isArray(data.data) ? data.data : []);
      }
    } catch {
      showAlert('error', '알림을 불러오지 못했습니다.');
    } finally {
      setLoadingNoti(false);
    }
  }, [showAlert]);

  // Pre-fetch notifications as soon as the modal opens so the unread dot on "개별 알림" is visible immediately
  useEffect(() => {
    if (!isOpen) return;
    void fetchNotifications();
  }, [isOpen, fetchNotifications]);

  useEffect(() => {
    if (!isOpen) {
      statsFetchedRef.current = false;
      visibilityFetchedRef.current = false;
      achievementsFetchedRef.current = false;
      return;
    }

    if (!nickname) {
      setNicknameInput('');
      setIsAvailable(null);
      setErrorMsg('');
    }
    if (activeTab === 'PROFILE') {
      checkIpStatus(true);
      if (nickname) {
        fetchProfileStats();
      }
      loadAchievements();
    } else if (activeTab === 'ACHIEVEMENTS') {
      loadAchievements();
    } else if (activeTab === 'VISIBILITY') {
      fetchProfileVisibility();
    } else if (activeTab === 'HISTORY') {
      fetchHistory();
    } else if (activeTab === 'NOTIFICATIONS') {
      fetchNotifications();
    }
  }, [
    isOpen,
    activeTab,
    nickname,
    checkIpStatus,
    fetchProfileStats,
    loadAchievements,
    fetchProfileVisibility,
    fetchHistory,
    fetchNotifications,
  ]);

  // Close modal on Escape key press
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showConfirmModal) {
          setShowConfirmModal(false);
        } else {
          onClose();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, showConfirmModal, onClose]);

  useEffect(() => {
    if (!nicknameInput) {
      setIsAvailable(null);

      setErrorMsg('');
      return;
    }

    if (nicknameInput.trim().length < 2 || nicknameInput.trim().length > 20) {
      setErrorMsg('닉네임은 2자 이상 20자 이하로 입력해주세요.');

      setIsAvailable(false);
      return;
    }

    if (nicknameInput.includes('관리자')) {
      setErrorMsg('관리자가 포함된 닉네임은 사용할 수 없습니다.');

      setIsAvailable(false);
      return;
    }

    const checkDuplicate = async () => {
      setIsChecking(true);
      try {
        const res = await authFetch(
          `${API_BASE_URL}/user/check-nickname?nickname=${encodeURIComponent(nicknameInput)}`,
        );
        const data = await res.json();
        const exists =
          data.exists !== undefined ? data.exists : data.data?.exists;
        if (exists) {
          setErrorMsg('이미 사용 중인 닉네임입니다.');
          setIsAvailable(false);
        } else {
          setErrorMsg('');
          setIsAvailable(true);
        }
      } catch {
        setErrorMsg('중복 확인에 실패했습니다.');
        setIsAvailable(false);
      } finally {
        setIsChecking(false);
      }
    };

    const debounceTimer = setTimeout(checkDuplicate, 500);
    return () => clearTimeout(debounceTimer);
  }, [nicknameInput]);

  const handleSubmitNickname = async () => {
    if (!isAvailable || isSubmittingNickname || !user) return;
    setIsSubmittingNickname(true);
    try {
      const res = await authFetch(`${API_BASE_URL}/user/nickname`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ nickname: nicknameInput }),
      });
      const data = await res.json();
      const isSuccess = data.success || data.data?.success;
      if (res.ok && isSuccess) {
        showAlert('success', '닉네임이 설정되었습니다.');
        updateUser({ ...user, nickname: nicknameInput });
        setShowConfirmModal(false);
      } else {
        showAlert('error', data.message || '닉네임 설정에 실패했습니다.');
      }
    } catch {
      showAlert('error', '네트워크 오류가 발생했습니다.');
    } finally {
      setIsSubmittingNickname(false);
    }
  };

  const markAsRead = async (id: number) => {
    try {
      await authFetch(`${API_BASE_URL}/user/notifications/${id}/read`, {
        method: 'PATCH',
      });
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)),
      );
    } catch (e) {
      console.error(e);
    }
  };

  const navigate = useNavigate();
  const handleQuickNavigate = (to: string) => {
    onClose();
    navigate(to);
  };

  if (!isOpen) return null;

  const totalHon = freeHon + paidHon;
  const isSubscribed =
    subscription &&
    (subscription.status === 'ACTIVE' ||
      (subscription.status === 'CANCELLED' &&
        subscription.endsAt &&
        new Date(subscription.endsAt) > new Date()));
  const isYearly =
    isSubscribed &&
    (subscription.plan === 'YEARLY' || subscription.plan === 'UNLIMITED');

  const filteredEvents = events.filter((e) => {
    if (historyTab === 'FREE') return e.freeAmount !== 0;
    if (historyTab === 'PAID') return e.paidAmount !== 0;
    return true;
  });

  return (
    <div
      className="fixed inset-0 w-full h-full bg-overlay backdrop-blur-md flex items-center justify-center z-99999 p-3 sm:p-5 box-border"
      onClick={onClose}
    >
      <div
        className="glass-card max-w-[880px] w-full h-[90dvh] sm:h-[820px] sm:max-h-[90dvh] bg-card border border-glass-border rounded-2xl flex flex-col relative overflow-hidden p-0"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3.5 sm:px-6 sm:py-4 border-b border-glass-border/80 shrink-0 flex flex-wrap justify-between items-center gap-2">
          <h2 className="m-0 text-[1.15rem] sm:text-[1.3rem] font-extrabold text-main tracking-tight">
            내 프로필
          </h2>
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              role="switch"
              aria-checked={showLiveLounge}
              disabled={savingLiveLounge}
              onClick={handleToggleLiveLounge}
              title="우측 하단 LIVE 토론방 버튼 표시 ON/OFF"
              className={`inline-flex items-center gap-1.5 border cursor-pointer text-[0.74rem] sm:text-[0.78rem] px-2.5 py-1.5 rounded-lg font-bold whitespace-nowrap shrink-0 transition-colors ${
                showLiveLounge
                  ? 'bg-emerald-500/12 border-emerald-500/40 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20'
                  : 'bg-surface border-glass-border text-muted hover:text-main'
              }`}
            >
              <ChatBubbleIcon className="h-3.5 w-3.5" />
              <span>토론방</span>
              <span
                className={`inline-flex h-4 w-7 items-center rounded-full p-0.5 transition-colors ${
                  showLiveLounge ? 'bg-emerald-500' : 'bg-border'
                }`}
              >
                <span
                  className={`h-3 w-3 rounded-full bg-white shadow-xs transition-transform ${
                    showLiveLounge ? 'translate-x-3' : 'translate-x-0'
                  }`}
                />
              </span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickNavigate('/history')}
              className="inline-flex items-center gap-1.5 bg-primary-purple/10 hover:bg-primary-purple/20 border border-primary-purple/35 text-primary-purple cursor-pointer text-[0.75rem] sm:text-[0.8rem] px-2.5 py-1.5 rounded-lg font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <polyline points="21 8 21 21 3 21 3 8" />
                <rect x="1" y="3" width="22" height="5" />
                <line x1="10" y1="12" x2="14" y2="12" />
              </svg>
              <span>보관함</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickNavigate('/board?myPosts=true')}
              className="inline-flex items-center gap-1.5 bg-primary-cyan/10 hover:bg-primary-cyan/20 border border-primary-cyan/35 text-primary-cyan cursor-pointer text-[0.75rem] sm:text-[0.8rem] px-2.5 py-1.5 rounded-lg font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </svg>
              <span>내 게시글</span>
            </button>
            <button
              onClick={() => {
                onClose();
                logout();
              }}
              className="bg-error/10 hover:bg-error/20 border border-error/60 text-error cursor-pointer text-[0.75rem] sm:text-[0.8rem] px-2.5 sm:px-3 py-1.5 rounded-lg font-bold whitespace-nowrap shrink-0 transition-colors"
            >
              로그아웃
            </button>
            <button
              onClick={onClose}
              aria-label="모달 닫기"
              className="w-8 h-8 rounded-lg bg-transparent hover:bg-surface border-none text-dim hover:text-main cursor-pointer text-[1.1rem] shrink-0 flex items-center justify-center transition-colors"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex overflow-x-auto border-b border-glass-border/80 px-4 sm:px-6 shrink-0 gap-1">
          {[
            { id: 'PROFILE', label: '상세 정보' },
            { id: 'ACHIEVEMENTS', label: '업적 · 배지' },
            { id: 'VISIBILITY', label: '공개 설정' },
            { id: 'HISTORY', label: 'HON 사용 내역' },
            { id: 'NOTIFICATIONS', label: '개별 알림' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as TabType)}
              className={`bg-transparent border-none border-b-2 px-3 sm:px-4 py-3 text-[0.82rem] sm:text-[0.9rem] cursor-pointer transition-all duration-200 whitespace-nowrap shrink-0 ${
                activeTab === tab.id
                  ? 'border-b-primary-cyan text-primary-cyan font-bold'
                  : 'border-b-transparent text-dim hover:text-main font-medium'
              }`}
            >
              {tab.label}
              {tab.id === 'NOTIFICATIONS' &&
                notifications.some((n) => !n.isRead) && (
                  <span className="inline-block w-2 h-2 bg-error rounded-full ml-1.5 -translate-y-0.5" />
                )}
            </button>
          ))}
        </div>

        {/* Content (list tabs use inner-only scroll; fixed modal height prevents tab shift) */}
        <div
          className={`flex-1 min-h-0 p-4 sm:p-5 ${
            activeTab === 'HISTORY' || activeTab === 'NOTIFICATIONS'
              ? 'flex flex-col overflow-hidden'
              : 'overflow-y-auto'
          }`}
        >
          {activeTab === 'PROFILE' &&
            (nickname ? (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5 items-stretch">
                {/* Row 1 Left: Profile Identity */}
                <div className="order-1 md:order-1 md:col-span-5">
                  <ProfileHeroCard
                    nickname={nickname}
                    userId={userId || ''}
                    avatarUrl={user?.avatarUrl || null}
                    isSubscribed={Boolean(isSubscribed)}
                    isYearly={Boolean(isYearly)}
                    bestRank={profileStats?.buckets.all.bestRank ?? null}
                    loadingStats={loadingStats && !profileStats}
                    onCopyId={handleCopyId}
                    onAvatarUploadSuccess={(newUrl) => {
                      if (user) {
                        updateUser({ ...user, avatarUrl: newUrl });
                      }
                    }}
                    showAlert={showAlert}
                  />
                </div>

                {/* Row 1 Right: 내 예측 성적 */}
                <div className="order-4 md:order-2 md:col-span-7">
                  <PredictionStatsCard
                    stats={profileStats}
                    loading={loadingStats}
                    error={statsError}
                    filterScope={statsFilter}
                    onFilterChange={setStatsFilter}
                    onRetry={() => fetchProfileStats(true)}
                  />
                </div>

                {/* Row 2 Left: 보유 HON */}
                <div className="order-2 md:order-3 md:col-span-5">
                  <div className="h-full p-4 sm:p-5 rounded-2xl bg-surface border border-primary-cyan/25 flex flex-col justify-between relative overflow-hidden">
                    <div className="pointer-events-none absolute -top-6 -right-6 w-24 h-24 bg-primary-cyan blur-2xl opacity-15" />
                    <div className="flex items-baseline justify-between gap-2 mb-2.5">
                      <span className="text-[0.82rem] text-primary-cyan font-bold">
                        보유 HON
                      </span>
                      <span className="text-[1.65rem] font-extrabold text-main tabular-nums leading-none">
                        {totalHon.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[0.78rem] text-dim bg-canvas/55 rounded-xl px-3 py-2 mb-3.5 border border-glass-border/60">
                      <div className="flex items-center gap-1.5">
                        <span>무료</span>
                        <span className="text-main font-semibold tabular-nums">
                          {freeHon.toLocaleString()}
                        </span>
                      </div>
                      <span className="text-glass-border">|</span>
                      <div className="flex items-center gap-1.5">
                        <span>유료</span>
                        <span className="text-main font-semibold tabular-nums">
                          {paidHon.toLocaleString()}
                        </span>
                      </div>
                    </div>
                    <button
                      onClick={() => openPaymentModal('HON')}
                      className="mt-auto w-full py-2.5 px-3 bg-primary-cyan/12 hover:bg-primary-cyan/22 text-primary-cyan border border-primary-cyan/30 rounded-xl text-[0.84rem] font-bold cursor-pointer transition-all duration-200"
                    >
                      HON 충전하기
                    </button>
                  </div>
                </div>

                {/* Row 2 Right: 최애 번호 TOP 6 */}
                <div className="order-5 md:order-4 md:col-span-7">
                  <FavoriteNumbersCard
                    stats={profileStats}
                    loading={loadingStats}
                    filterScope={statsFilter}
                  />
                </div>

                {/* Row 3 Left: 구독 상태 */}
                <div className="order-3 md:order-5 md:col-span-5">
                  <div className="h-full p-4 sm:p-5 rounded-2xl bg-surface border border-primary-purple/25 flex flex-col justify-between relative overflow-hidden">
                    <div className="pointer-events-none absolute -top-6 -right-6 w-24 h-24 bg-primary-purple blur-2xl opacity-15" />
                    <div className="flex items-baseline justify-between gap-2 mb-1.5">
                      <span className="text-[0.82rem] text-primary-purple font-bold">
                        구독 상태
                      </span>
                      <span className="text-[1.15rem] font-extrabold text-main leading-tight">
                        {isSubscribed
                          ? isYearly
                            ? '연간 무제한'
                            : '월간 무제한'
                          : '미구독'}
                      </span>
                    </div>
                    <div className="text-[0.78rem] text-dim mb-3.5 leading-relaxed">
                      {isSubscribed && subscription?.endsAt ? (
                        <>
                          만료일:{' '}
                          {new Date(subscription.endsAt).toLocaleDateString()}
                        </>
                      ) : (
                        <>구독 시 HON 소모 없이 모든 기능을 무제한 이용</>
                      )}
                    </div>
                    <button
                      onClick={() => openPaymentModal('SUBSCRIPTION')}
                      className="mt-auto w-full py-2.5 px-3 bg-primary-purple/12 hover:bg-primary-purple/22 text-primary-purple border border-primary-purple/30 rounded-xl text-[0.84rem] font-bold cursor-pointer transition-all duration-200"
                    >
                      {isSubscribed ? '구독 관리' : '무제한 구독하기'}
                    </button>
                  </div>
                </div>

                {/* Row 3 Right: 커뮤니티 & 아카이빙 */}
                <div className="order-6 md:order-6 md:col-span-7">
                  <CommunitySummaryCard
                    stats={profileStats}
                    loading={loadingStats}
                    onNavigateToPosts={() =>
                      handleQuickNavigate('/board?myPosts=true')
                    }
                    onNavigateToArchive={() => handleQuickNavigate('/history')}
                  />
                </div>

                {/* Row 4 Full Width: 내 업적 & 대표 배지 요약 */}
                <div className="order-7 md:order-7 md:col-span-12">
                  <div className="p-4 sm:p-5 rounded-2xl bg-surface border border-glass-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex flex-col gap-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[0.82rem] font-bold text-main">
                          내 활동 업적 & 대표 배지
                        </span>
                        {achievements?.equippedBadgeKey ? (
                          <EquippedBadgeChip
                            badgeKey={achievements.equippedBadgeKey}
                            compact
                          />
                        ) : (
                          <span className="text-[0.72rem] text-dim">
                            대표 배지 미장착
                          </span>
                        )}
                      </div>
                      <p className="m-0 text-[0.76rem] text-muted">
                        {achievements
                          ? `총 ${achievements.totalStagesUnlocked} / ${achievements.totalStagesCount} 단계 달성 (해금 주제 ${achievements.unlockedCount}/${achievements.totalCount})`
                          : loadingAchievements
                            ? '업적 정보를 불러오는 중...'
                            : '업적을 달성하고 대표 배지를 장착해 보세요.'}
                      </p>
                      {achievements && achievements.unlockedCount > 0 && (
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          {achievements.items
                            .filter((i) => i.isUnlocked)
                            .map((i) => {
                              const t =
                                i.currentTier === 'LOCKED'
                                  ? 'BRONZE'
                                  : i.currentTier;
                              const s = TIER_STYLES[t];
                              return (
                                <span
                                  key={i.key}
                                  title={`${i.title} (${s.label})`}
                                  className={`inline-flex h-7 w-7 items-center justify-center rounded-lg border ${s.circleClass}`}
                                >
                                  <BadgeEmblemIcon badgeKey={i.key} size={14} />
                                </span>
                              );
                            })}
                        </div>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('ACHIEVEMENTS')}
                      className="shrink-0 whitespace-nowrap cursor-pointer rounded-xl border border-primary-purple/35 bg-primary-purple/12 hover:bg-primary-purple/20 px-3.5 py-2 text-xs font-bold text-primary-purple transition-colors"
                    >
                      업적 · 배지 관리 →
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="max-w-[520px] mx-auto flex flex-col gap-5">
                <section>
                  <div className="py-6 px-4 sm:py-8 sm:px-6 w-full bg-surface rounded-2xl border border-glass-border shadow-glass flex flex-col justify-center items-center">
                    <div className="mb-6 text-[0.8rem] sm:text-[0.85rem] text-dim bg-canvas/70 px-3.5 py-2 rounded-full flex gap-2 items-center max-w-full">
                      <span className="text-primary-cyan font-bold shrink-0">
                        고유 식별자
                      </span>
                      <span className="truncate font-mono">{userId}</span>
                      <button
                        onClick={handleCopyId}
                        title="복사하기"
                        className="bg-transparent border-none text-dim cursor-pointer px-1 flex items-center"
                      >
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <rect
                            x="9"
                            y="9"
                            width="13"
                            height="13"
                            rx="2"
                            ry="2"
                          ></rect>
                          <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                        </svg>
                      </button>
                    </div>
                    <p className="m-0 mb-5 text-[0.92rem] text-dim leading-[1.6] text-center">
                      아직 닉네임을 설정하지 않으셨습니다.
                      <br />
                      닉네임은{' '}
                      <strong className="text-error">
                        최초 1회만 설정 가능
                      </strong>
                      하며, 이후 변경이 불가능합니다.
                    </p>
                    <div className="relative w-full">
                      <input
                        type="text"
                        className="input-glow w-full pr-[100px] h-12 text-base"
                        placeholder="2자 이상 20자 이하로 입력"
                        value={nicknameInput}
                        onChange={(e) => setNicknameInput(e.target.value)}
                      />
                      <button
                        className={`btn-submit absolute right-1 top-1 bottom-1 px-4 py-0 rounded-md text-[0.9rem] border-none ${
                          isAvailable
                            ? 'bg-primary-cyan text-white cursor-pointer'
                            : 'bg-surface text-dim cursor-not-allowed'
                        }`}
                        disabled={!isAvailable || isChecking}
                        onClick={() => setShowConfirmModal(true)}
                      >
                        설정하기
                      </button>
                    </div>
                    <div className="mt-3 min-h-[20px]">
                      {errorMsg && (
                        <div className="text-error text-[0.85rem]">
                          {errorMsg}
                        </div>
                      )}
                      {isAvailable && !errorMsg && (
                        <div className="text-primary-cyan text-[0.85rem]">
                          사용 가능한 닉네임입니다.
                        </div>
                      )}
                    </div>
                  </div>
                </section>

                <section className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="p-4 rounded-2xl bg-surface border border-primary-cyan/25 flex flex-col relative overflow-hidden">
                    <div className="text-[0.8rem] text-primary-cyan font-bold mb-1">
                      보유 HON
                    </div>
                    <div className="text-[1.65rem] font-extrabold text-main tabular-nums mb-3">
                      {totalHon.toLocaleString()}
                    </div>
                    <button
                      onClick={() => openPaymentModal('HON')}
                      className="mt-auto w-full py-2 px-3 bg-primary-cyan/12 hover:bg-primary-cyan/22 text-primary-cyan border border-primary-cyan/30 rounded-xl text-[0.84rem] font-bold cursor-pointer transition-all"
                    >
                      HON 충전하기
                    </button>
                  </div>
                  <div className="p-4 rounded-2xl bg-surface border border-primary-purple/25 flex flex-col relative overflow-hidden">
                    <div className="text-[0.8rem] text-primary-purple font-bold mb-1">
                      구독 상태
                    </div>
                    <div className="text-[1.2rem] font-extrabold text-main mb-3">
                      {isSubscribed
                        ? isYearly
                          ? '연간 무제한'
                          : '월간 무제한'
                        : '미구독'}
                    </div>
                    <button
                      onClick={() => openPaymentModal('SUBSCRIPTION')}
                      className="mt-auto w-full py-2 px-3 bg-primary-purple/12 hover:bg-primary-purple/22 text-primary-purple border border-primary-purple/30 rounded-xl text-[0.84rem] font-bold cursor-pointer transition-all"
                    >
                      {isSubscribed ? '구독 관리' : '무제한 구독하기'}
                    </button>
                  </div>
                </section>
              </div>
            ))}

          {activeTab === 'ACHIEVEMENTS' && (
            <div className="flex flex-col gap-3.5">
              <div className="p-4 rounded-2xl bg-surface border border-glass-border flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="m-0 text-sm font-bold text-main">
                      10대 진화형 활동 업적
                    </h3>
                    {achievements?.equippedBadgeKey && (
                      <EquippedBadgeChip
                        badgeKey={achievements.equippedBadgeKey}
                        compact
                      />
                    )}
                  </div>
                  <p className="mt-1 mb-0 text-xs text-muted">
                    대표 배지를 장착하면 홈 대시보드·로또 가계부·LIVE 토론방에
                    표시됩니다.
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {achievements && (
                    <div className="text-right">
                      <div className="font-display text-lg font-extrabold text-primary-purple tabular-nums">
                        {achievements.totalStagesUnlocked} /{' '}
                        {achievements.totalStagesCount} 단계
                      </div>
                      <div className="text-[0.7rem] text-muted">
                        해금 주제 {achievements.unlockedCount} /{' '}
                        {achievements.totalCount}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { key: 'ALL', label: '전체' },
                    { key: 'WEEKLY', label: '가계부·주간' },
                    { key: 'MINIGAME', label: '미니게임' },
                    { key: 'EXPLORE', label: '백테스트' },
                    { key: 'RECAP', label: '당첨 복기' },
                  ] as const
                ).map((cat) => (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setAchievementFilter(cat.key)}
                    className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold transition-colors ${
                      achievementFilter === cat.key
                        ? 'border-primary-cyan bg-primary-cyan text-white'
                        : 'border-glass-border bg-surface text-muted hover:text-main'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {loadingAchievements && !achievements ? (
                <div className="py-12 text-center text-xs text-dim">
                  업적 정보를 불러오는 중...
                </div>
              ) : achievements ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {achievements.items
                    .filter(
                      (ach) =>
                        achievementFilter === 'ALL' ||
                        ach.category === achievementFilter,
                    )
                    .map((ach) => {
                      const displayTier =
                        ach.currentTier === 'LOCKED'
                          ? 'BRONZE'
                          : ach.currentTier;
                      const style = TIER_STYLES[displayTier];
                      const isGrandSlam = ach.key === GRAND_SLAM_BADGE_KEY;
                      const pct = Math.min(
                        100,
                        Math.round(
                          (ach.progress / Math.max(1, ach.nextTarget)) * 100,
                        ),
                      );
                      return (
                        <div
                          key={ach.key}
                          className={`p-4 rounded-2xl bg-surface border flex flex-col justify-between gap-3 ${
                            isGrandSlam
                              ? ach.isUnlocked
                                ? 'border-amber-400/75 bg-linear-to-br from-amber-500/12 via-fuchsia-500/8 to-sky-500/10 ring-1 ring-amber-400/40 shadow-[0_0_20px_rgba(245,158,11,0.18)]'
                                : 'border-amber-400/40 bg-linear-to-br from-amber-500/5 via-surface to-sky-500/5'
                              : ach.isUnlocked
                                ? style.cardClass
                                : 'border-glass-border opacity-90'
                          }`}
                        >
                          <div className="flex items-start gap-2.5">
                            <div
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border ${
                                isGrandSlam && ach.isUnlocked
                                  ? 'border-amber-400/80 bg-linear-to-br from-amber-400/25 via-fuchsia-500/20 to-sky-400/25 text-amber-500 shadow-[0_0_12px_rgba(245,158,11,0.4)] dark:text-amber-200'
                                  : ach.isUnlocked
                                    ? style.circleClass
                                    : 'border-glass-border bg-canvas/60 text-dim'
                              }`}
                            >
                              <BadgeEmblemIcon
                                badgeKey={ach.key}
                                size={isGrandSlam ? 22 : 19}
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-1">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className={`text-[0.65rem] font-extrabold uppercase ${
                                      ach.isUnlocked ? style.text : 'text-dim'
                                    }`}
                                  >
                                    {ach.currentTier === 'LOCKED'
                                      ? '미달성'
                                      : `${style.label}`}
                                  </span>
                                  {isGrandSlam && (
                                    <span className="rounded-full bg-amber-500/20 px-1.5 py-0.2 text-[0.58rem] font-black tracking-wider text-amber-600 dark:text-amber-300">
                                      ALL CLEAR
                                    </span>
                                  )}
                                </div>
                                <span className="text-[0.72rem] font-bold text-muted tabular-nums">
                                  {ach.progress} / {ach.nextTarget}
                                  {ach.unitLabel}
                                </span>
                              </div>
                              <div className="mt-0.5 text-[0.84rem] font-bold text-main truncate">
                                {ach.title}
                              </div>
                              <p className="mt-0.5 mb-0 text-[0.72rem] text-muted leading-snug">
                                {ach.description}
                              </p>
                            </div>
                          </div>

                          <div className="grid grid-cols-4 gap-1">
                            {TIER_ORDER.map((tier) => {
                              const threshold = ach.tiers[tier];
                              const reached = ach.progress >= threshold;
                              const isNext = ach.nextTier === tier;
                              const tStyle = TIER_STYLES[tier];
                              return (
                                <div
                                  key={tier}
                                  className={`rounded-md border px-1 py-1 text-center ${
                                    reached
                                      ? tStyle.badgeClass
                                      : isNext
                                        ? 'border-primary-cyan/45 bg-primary-cyan/8 text-main'
                                        : 'border-glass-border bg-canvas/40 text-dim'
                                  }`}
                                >
                                  <div className="text-[0.58rem] font-extrabold uppercase">
                                    {tStyle.shortLabel}
                                  </div>
                                  <div className="text-[0.66rem] font-bold tabular-nums">
                                    {threshold}
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          <div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-canvas/70">
                              <div
                                className={`h-full rounded-full ${
                                  ach.isMaxTier
                                    ? style.progressClass
                                    : 'bg-linear-to-r from-primary-cyan to-primary-purple'
                                }`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                            <div className="mt-2.5 flex items-center justify-between gap-2">
                              {ach.isUnlocked ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleEquipProfileBadge(
                                      ach.key,
                                      ach.isEquipped,
                                    )
                                  }
                                  className={`shrink-0 whitespace-nowrap cursor-pointer rounded-lg border px-2.5 py-1 text-[0.72rem] font-bold ${
                                    ach.isEquipped
                                      ? 'border-primary-purple bg-primary-purple text-white'
                                      : 'border-glass-border bg-canvas/70 text-main hover:bg-surface-hover'
                                  }`}
                                >
                                  {ach.isEquipped ? '대표 장착됨' : '대표 장착'}
                                </button>
                              ) : (
                                <span className="text-[0.7rem] text-dim">
                                  진행 중
                                </span>
                              )}
                              {!ach.isMaxTier && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleQuickNavigate(ach.ctaPath)
                                  }
                                  className="shrink-0 whitespace-nowrap cursor-pointer rounded-lg border border-glass-border bg-canvas/70 px-2.5 py-1 text-[0.72rem] font-semibold text-primary-cyan hover:bg-surface-hover"
                                >
                                  {ach.ctaLabel} →
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                </div>
              ) : null}
            </div>
          )}

          {activeTab === 'VISIBILITY' && (
            <ProfileVisibilityPanel
              settings={visibilitySettings}
              loading={loadingVisibility}
              savingKey={savingVisibilityKey}
              onToggle={handleToggleVisibility}
              onSetAll={handleSetAllVisibility}
            />
          )}

          {activeTab === 'HISTORY' && (
            <div className="flex flex-1 min-h-0 flex-col gap-3">
              <div className="flex shrink-0 gap-2">
                {['ALL', 'FREE', 'PAID'].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setHistoryTab(tab as HistoryTabType)}
                    className={`px-3 py-1.5 text-[0.8rem] rounded-full border-none cursor-pointer whitespace-nowrap shrink-0 ${
                      historyTab === tab
                        ? 'bg-primary-cyan text-white font-bold'
                        : 'bg-surface text-dim font-normal'
                    }`}
                  >
                    {tab === 'ALL'
                      ? '전체 내역'
                      : tab === 'FREE'
                        ? '무료 HON'
                        : '유료 HON'}
                  </button>
                ))}
              </div>

              {loadingHistory ? (
                <div className="p-10 text-center text-dim">불러오는 중...</div>
              ) : filteredEvents.length === 0 ? (
                <div className="p-10 text-center text-dim bg-surface rounded-xl">
                  해당 HON 내역이 없습니다.
                </div>
              ) : (
                <div className="flex flex-1 min-h-0 flex-col gap-3 overflow-y-auto pr-1">
                  {filteredEvents.map((event) => (
                    <div
                      key={event.id}
                      className="p-4 bg-surface rounded-xl border border-glass-border flex flex-col gap-2"
                    >
                      <div className="flex justify-start items-baseline gap-3">
                        <div
                          className={`text-[1.1rem] font-bold ${
                            event.amount > 0
                              ? 'text-primary-cyan'
                              : 'text-error'
                          }`}
                        >
                          {event.amount > 0 ? '+' : ''}
                          {event.amount} HON
                        </div>
                        <div className="text-[0.9rem] text-main text-left break-keep wrap-break-word">
                          {event.description || event.type}
                        </div>
                      </div>
                      <div className="flex justify-start gap-3 text-[0.8rem] text-dim">
                        <div>잔액: {event.balance}</div>
                        <div>|</div>
                        <div>{new Date(event.createdAt).toLocaleString()}</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'NOTIFICATIONS' && (
            <div className="flex flex-1 min-h-0 flex-col gap-3 overflow-y-auto pr-1">
              {loadingNoti ? (
                <div className="p-10 text-center text-dim">불러오는 중...</div>
              ) : notifications.length === 0 ? (
                <div className="p-10 text-center text-dim bg-surface rounded-xl">
                  도착한 알림이 없습니다.
                </div>
              ) : (
                notifications.map((noti) => (
                  <div
                    key={noti.id}
                    onClick={() => {
                      if (!noti.isRead) markAsRead(noti.id);
                      setExpandedNotiId(
                        expandedNotiId === noti.id ? null : noti.id,
                      );
                    }}
                    className={`p-4 rounded-xl cursor-pointer transition-all duration-200 ${
                      noti.isRead
                        ? 'bg-surface border border-glass-border'
                        : 'bg-primary-cyan/10 border border-primary-cyan/25'
                    }`}
                  >
                    <div className="flex justify-between items-center gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {!noti.isRead && (
                          <div className="w-2 h-2 bg-primary-cyan rounded-full shrink-0" />
                        )}
                        <div
                          className={`text-[0.95rem] text-main min-w-0 break-words ${
                            noti.isRead ? 'font-normal' : 'font-bold'
                          }`}
                        >
                          {noti.title}
                        </div>
                      </div>
                      <div className="text-xs text-dim whitespace-nowrap shrink-0">
                        {new Date(noti.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    {expandedNotiId === noti.id && (
                      <div className="mt-3 pt-3 border-t border-glass-border">
                        {renderNotificationContent(noti.content)}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      {/* Nickname Confirm Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 w-full h-full bg-overlay backdrop-blur-xs flex items-center justify-center z-999999">
          <div className="glass-card p-6 max-w-[360px] w-[90%] rounded-2xl overflow-hidden">
            <h3 className="m-0 mb-4 text-error">주의</h3>
            <p className="m-0 mb-6 text-[0.9rem] text-main leading-[1.5]">
              닉네임을{' '}
              <strong className="text-primary-cyan">{nicknameInput}</strong>
              (으)로 설정하시겠습니까?
              <br />
              <br />
              설정 후에는 변경할 수 없습니다.
            </p>
            <div className="flex gap-2.5">
              <button
                onClick={() => setShowConfirmModal(false)}
                className="flex-1 p-2.5 bg-transparent border border-glass-border text-main rounded-lg cursor-pointer"
              >
                취소
              </button>
              <button
                onClick={handleSubmitNickname}
                className="flex-1 p-2.5 bg-primary-cyan text-white border-none rounded-lg cursor-pointer font-bold"
              >
                {isSubmittingNickname ? '처리중...' : '확인'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
