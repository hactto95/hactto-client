import React, { Suspense, useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { RouteErrorBoundary, RouteLoadingFallback } from './RouteErrorBoundary';
import { useApp } from '../context/AppContext';
import { useAuth, authFetch } from '../context/AuthContext';
import { Alert } from './Alert';
import { UnsavedChangesModal } from './UnsavedChangesModal';
import { HelpModal } from './HelpModal';
import { PaymentModal } from './PaymentModal';
import { NoticeBanner } from './NoticeBanner';
import { AdSenseBanner } from './AdSenseBanner';
import { shouldHideAdsForSubscriber } from '../config/adSlots';
import { PrivacyModal } from './PrivacyModal';
import { TermsModal } from './TermsModal';
import { RefundPolicyModal } from './RefundPolicyModal';
import { UserDetailModal } from './UserDetailModal';
import { FloatingLoungeWidget } from './Lounge/FloatingLoungeWidget';
import { ThemeToggle } from './ThemeToggle';
import { HacttoLogo } from './HacttoLogo';
import { UltraBadgeIcon } from './Archive/ArchiveIcons';

import { API_BASE_URL } from '../utils';
import { trackFunnelEvent } from '../utils/funnel';

const MENU_GROUPS: Array<{
  title: string;
  items: Array<{ path: string; label: string; isLive?: boolean }>;
}> = [
  {
    title: '나의 로또',
    items: [
      { path: '/home', label: '대시보드' },
      { path: '/ledger', label: '로또 가계부' },
      { path: '/backtest', label: '역대 회차 백테스트' },
    ],
  },
  {
    title: '예측 시스템',
    items: [
      { path: '/generate', label: '예측번호 생성' },
      { path: '/analyze', label: '예측번호 분석' },
      { path: '/draw', label: '예측번호 추첨기' },
      { path: '/history', label: '내 보관함' },
    ],
  },
  {
    title: '당첨 결과',
    items: [
      { path: '/search', label: '당첨번호 조회' },
      { path: '/locations', label: '당첨지점 조회' },
      { path: '/ball-analysis', label: '추첨 번호 분석' },
    ],
  },
  {
    title: '통계 및 분석',
    items: [
      { path: '/stats', label: '알고리즘 통계' },
      { path: '/analysis-charts', label: '당첨통계 차트' },
      { path: '/anomaly-detection', label: '이상 감지' },
      { path: '/weather-patterns', label: '날씨·계절 패턴' },
    ],
  },
  {
    title: '커뮤니티',
    items: [
      { path: '/board', label: '게시판' },
      { path: '/minigame', label: '일일 로또 미니게임' },
      { path: '/support', label: '1:1 문의' },
    ],
  },
];

export function Layout() {
  const {
    alert,
    showAlert,
    hasUnsavedWeights,
    isDrawingInProgress,
    showUnsavedModal,
    setShowUnsavedModal,
    setUnsavedActionTarget,
    setShowAdminModal,
    subscription,
    freeHon,
    paidHon,
    checkIpStatus,
    isAdminMode,
  } = useApp();

  const { isAuthenticated, user } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [mobileMenuOpenPath, setMobileMenuOpenPath] = useState<string | null>(
    null,
  );
  const isMobileMenuOpen = mobileMenuOpenPath === location.pathname;
  const setIsMobileMenuOpen = (open: boolean) =>
    setMobileMenuOpenPath(open ? location.pathname : null);
  const [expandedMenu, setExpandedMenu] = useState<string | null>(null);
  const [previewState, setPreviewState] = useState<{
    title: string;
    pathname: string;
  } | null>(null);
  const previewGroupTitle =
    previewState?.pathname === location.pathname ? previewState.title : null;
  const setPreviewGroupTitle = (
    updater: string | null | ((prev: string | null) => string | null),
  ) => {
    setPreviewState((curr) => {
      const currentTitle =
        curr?.pathname === location.pathname ? curr.title : null;
      const nextTitle =
        typeof updater === 'function' ? updater(currentTitle) : updater;
      return nextTitle
        ? { title: nextTitle, pathname: location.pathname }
        : null;
    });
  };
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentTarget, setPaymentTarget] = useState<
    'HON' | 'SUBSCRIPTION' | undefined
  >();
  const [showPrivacyModal, setShowPrivacyModal] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showRefundModal, setShowRefundModal] = useState(false);
  const [showUserDetailModal, setShowUserDetailModal] = useState(false);
  const [profileInitialTab, setProfileInitialTab] = useState<
    'PROFILE' | 'ACHIEVEMENTS' | 'VISIBILITY' | 'HISTORY' | 'NOTIFICATIONS'
  >('PROFILE');

  useEffect(() => {
    const handleOpenAchievements = () => {
      if (!isAuthenticated) {
        navigate('/login');
        return;
      }
      setProfileInitialTab('ACHIEVEMENTS');
      setShowUserDetailModal(true);
    };
    window.addEventListener(
      'hactto:open-profile-achievements',
      handleOpenAchievements,
    );
    return () =>
      window.removeEventListener(
        'hactto:open-profile-achievements',
        handleOpenAchievements,
      );
  }, [isAuthenticated, navigate]);

  const [unreadNotiCount, setUnreadNotiCount] = useState(0);

  const headerRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const hamburgerRef = useRef<HTMLButtonElement>(null);

  // Close desktop submenu preview on outside click or Escape
  useEffect(() => {
    if (!previewGroupTitle) return;
    const handleOutside = (event: MouseEvent | TouchEvent) => {
      if (
        headerRef.current &&
        !headerRef.current.contains(event.target as Node)
      ) {
        setPreviewState(null);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setPreviewState(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [previewGroupTitle]);

  // Lock body scroll while mobile menu drawer is open
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isMobileMenuOpen]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (
        isMobileMenuOpen &&
        menuRef.current &&
        !menuRef.current.contains(event.target as Node) &&
        hamburgerRef.current &&
        !hamburgerRef.current.contains(event.target as Node)
      ) {
        setMobileMenuOpenPath(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('touchstart', handleClickOutside);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
    };
  }, [isMobileMenuOpen]);

  useEffect(() => {
    let socket: import('socket.io-client').Socket | null = null;

    const fetchUnreadCount = async () => {
      if (isAuthenticated) {
        try {
          const res = await authFetch(
            `${API_BASE_URL}/user/notifications/unread-count?t=${Date.now()}`,
            { cache: 'no-store' },
          );
          if (res.ok) {
            const data = await res.json();
            if (data.data && typeof data.data.count === 'number') {
              setUnreadNotiCount(data.data.count);
            }
          }
        } catch (error) {
          console.error(error);
        }
      }
    };

    const setupWebSocket = async () => {
      if (!isAuthenticated) return;
      const token = localStorage.getItem('accessToken');
      if (!token) return;

      try {
        const { io } = await import('socket.io-client');
        const url = new URL(API_BASE_URL);
        socket = io(url.origin, {
          reconnection: true,
          auth: { token },
          transports: ['websocket'],
        });

        socket.on('new-notification', () => {
          fetchUnreadCount();
        });
      } catch (e) {
        console.error('Failed to setup WebSocket', e);
      }
    };

    fetchUnreadCount();
    setupWebSocket();
    window.addEventListener('notification-sent', fetchUnreadCount);

    return () => {
      if (socket) {
        socket.disconnect();
      }
      window.removeEventListener('notification-sent', fetchUnreadCount);
    };
  }, [isAuthenticated, showUserDetailModal]);

  const [isMobileOrTablet, setIsMobileOrTablet] = useState(false);

  useEffect(() => {
    const handleResize = () => {
      setIsMobileOrTablet(window.innerWidth <= 1024);
    };
    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const hasAdminAccess = !!(
    localStorage.getItem('mk') || sessionStorage.getItem('mk')
  );

  const handleTabClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    path: string,
  ) => {
    setPreviewGroupTitle(null);
    if (isMobileOrTablet) {
      setIsMobileMenuOpen(false);
    }

    if (isDrawingInProgress && path !== location.pathname) {
      e.preventDefault();
      showAlert(
        'error',
        '추첨이 진행 중입니다. 모든 번호(6구+보너스) 추첨을 완료한 후 이동해 주세요.',
      );
      return;
    }

    if (path === '/system' && !hasAdminAccess) {
      e.preventDefault();
      setShowAdminModal(true);
      return;
    }

    if (hasUnsavedWeights) {
      e.preventDefault();
      setUnsavedActionTarget(() => () => {
        navigate(path);
      });
      setShowUnsavedModal(true);
    }
  };

  const handleSafeNavigate = (path: string) => {
    if (isDrawingInProgress && path !== location.pathname) {
      showAlert(
        'error',
        '추첨이 진행 중입니다. 모든 번호(6구+보너스) 추첨을 완료한 후 이동해 주세요.',
      );
      return;
    }

    if (hasUnsavedWeights && path !== location.pathname) {
      setUnsavedActionTarget(() => () => {
        navigate(path);
      });
      setShowUnsavedModal(true);
      return;
    }

    navigate(path);
  };

  const isYearlySubscribed = Boolean(
    subscription &&
    (subscription.status === 'ACTIVE' ||
      (subscription.status === 'CANCELLED' &&
        subscription.endsAt &&
        new Date(subscription.endsAt) > new Date())) &&
    subscription.plan === 'YEARLY',
  );
  const hideAds = shouldHideAdsForSubscriber(isYearlySubscribed);

  // Active sub-items for current group (for inline sub-navigation bar)
  const isMenuPathActive = (targetPath: string) =>
    location.pathname === targetPath ||
    (targetPath === '/home' && location.pathname === '/');

  const filterGroupItems = (
    items: Array<{ path: string; label: string; isLive?: boolean }>,
  ) =>
    isAdminMode
      ? items.filter(
          (item) =>
            item.path !== '/generate' &&
            item.path !== '/minigame' &&
            item.path !== '/history' &&
            item.path !== '/support',
        )
      : items;

  const activeGroup = MENU_GROUPS.find((g) =>
    g.items.some((item) => isMenuPathActive(item.path)),
  );
  const previewGroup = previewGroupTitle
    ? MENU_GROUPS.find((g) => g.title === previewGroupTitle)
    : undefined;
  const displayedGroup = previewGroup ?? activeGroup;
  const displayedSubItems = displayedGroup
    ? filterGroupItems(displayedGroup.items)
    : [];
  const isPreviewingOtherGroup = Boolean(
    previewGroup && previewGroup.title !== activeGroup?.title,
  );
  const hasSubNav =
    displayedSubItems.length > 1 ||
    (isPreviewingOtherGroup && displayedSubItems.length > 0);
  const adStickyStyle = {
    '--ad-sticky-top': hasSubNav ? '132px' : '88px',
  } as React.CSSProperties;

  return (
    <div className="flex min-h-dvh w-full flex-col">
      {/* =====================================================================
          STICKY GLOBAL NAVIGATION BAR (TOSS / LINEAR STYLE)
         ===================================================================== */}
      <header
        ref={headerRef}
        className="sticky top-0 z-40 w-full border-b border-glass-border bg-card/85 backdrop-blur-xl transition-colors"
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-1.5 sm:gap-2 px-3 sm:px-6 lg:px-8">
          {/* Left: Brand Logo & Desktop Navigation */}
          <div className="flex shrink-0 items-center gap-4 sm:gap-8">
            <button
              type="button"
              onClick={() => handleSafeNavigate('/')}
              className="group flex shrink-0 cursor-pointer items-center gap-1.5 sm:gap-2.5 border-none bg-transparent p-0 focus:outline-none"
            >
              <HacttoLogo
                size={30}
                className="shrink-0 transition-transform group-hover:scale-105"
              />
              <span className="font-display text-lg sm:text-xl font-extrabold tracking-tight text-main whitespace-nowrap">
                Hactto
              </span>
              <span className="hidden rounded-md bg-primary-cyan/10 px-1.5 py-0.5 text-[0.65rem] font-bold tracking-wide text-primary-cyan whitespace-nowrap sm:inline-block">
                AI ANALYTICS
              </span>
            </button>

            {/* Desktop Horizontal Navigation */}
            {!isMobileOrTablet && (
              <nav className="flex items-center gap-1" aria-label="주 메뉴">
                {MENU_GROUPS.map((group) => {
                  const filteredItems = filterGroupItems(group.items);

                  if (filteredItems.length === 0) return null;

                  const isCurrentRouteGroup = filteredItems.some((item) =>
                    isMenuPathActive(item.path),
                  );
                  const isDisplayedGroup =
                    displayedGroup?.title === group.title;

                  // Single-item group: direct NavLink
                  if (filteredItems.length === 1) {
                    const single = filteredItems[0];
                    return (
                      <NavLink
                        key={single.path}
                        to={single.path}
                        onClick={(e) => handleTabClick(e, single.path)}
                        className={`rounded-xl px-3.5 py-2 text-[0.9rem] font-semibold no-underline transition-all ${
                          isCurrentRouteGroup
                            ? 'bg-primary-cyan/10 text-primary-cyan'
                            : 'text-muted hover:bg-surface-hover hover:text-main'
                        }`}
                      >
                        {group.title}
                      </NavLink>
                    );
                  }

                  // Multi-item group: inline sub-nav bar switcher (no dropdown)
                  return (
                    <button
                      key={group.title}
                      type="button"
                      aria-expanded={isDisplayedGroup}
                      onClick={() =>
                        setPreviewGroupTitle((prev) => {
                          if (prev === group.title) return null;
                          if (group.title === activeGroup?.title) return null;
                          return group.title;
                        })
                      }
                      className={`relative flex cursor-pointer items-center gap-1.5 rounded-xl border-none px-3.5 py-2 text-[0.9rem] font-semibold transition-all ${
                        isDisplayedGroup && isPreviewingOtherGroup
                          ? 'bg-cyan-500/14 text-cyan-700 ring-1 ring-cyan-500/45 dark:bg-cyan-400/14 dark:text-cyan-300 dark:ring-cyan-400/45'
                          : isCurrentRouteGroup
                            ? 'bg-primary-cyan/12 text-primary-cyan'
                            : 'bg-transparent text-muted hover:bg-surface-hover hover:text-main'
                      }`}
                    >
                      <span>{group.title}</span>
                      {isCurrentRouteGroup && isPreviewingOtherGroup && (
                        <span
                          aria-label="현재 위치"
                          className="h-1.5 w-1.5 rounded-full bg-primary-cyan"
                        />
                      )}
                      {isDisplayedGroup && (
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute inset-x-3 -bottom-[11px] h-[2.5px] rounded-full ${
                            isPreviewingOtherGroup
                              ? 'bg-cyan-500 dark:bg-cyan-400'
                              : 'bg-primary-cyan'
                          }`}
                        />
                      )}
                    </button>
                  );
                })}

                {isAdminMode && (
                  <NavLink
                    to="/system"
                    onClick={(e) => handleTabClick(e, '/system')}
                    className={({ isActive }) =>
                      `rounded-xl px-3.5 py-2 text-[0.9rem] font-bold no-underline transition-all ${
                        isActive
                          ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                          : 'text-amber-600 hover:bg-amber-500/10 dark:text-amber-400'
                      }`
                    }
                  >
                    관리자 대시보드
                  </NavLink>
                )}
              </nav>
            )}
          </div>

          {/* Right: User Profile, Theme Toggle, Help, Mobile Menu Trigger */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2.5">
            {!isAdminMode &&
              (isAuthenticated ? (
                <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                  {(() => {
                    const isSubActive = subscription?.status === 'ACTIVE';
                    const isSubCancelScheduled = Boolean(
                      subscription?.status === 'CANCELLED' &&
                      (!subscription.endsAt ||
                        new Date(subscription.endsAt) > new Date()),
                    );
                    const hasSub = isSubActive || isSubCancelScheduled;
                    const isYearly =
                      subscription?.plan === 'YEARLY' ||
                      subscription?.plan === 'UNLIMITED';
                    const expiryLabel = subscription?.endsAt
                      ? new Date(subscription.endsAt).toLocaleDateString(
                          'ko-KR',
                        )
                      : '';

                    const badgeTitle = isSubActive
                      ? isYearly
                        ? 'YEAR PRO 연간 구독중 · 관리 열기'
                        : 'PRO 월간 구독중 · 관리 열기'
                      : isSubCancelScheduled
                        ? `${isYearly ? 'YEAR PRO' : 'PRO'} 해지 예약됨${expiryLabel ? ` (${expiryLabel} 만료)` : ''} · 관리 열기`
                        : 'HON 잔액 및 무료 체험 구독 상점 열기';

                    // 월간(PRO) = 알고리즘 PREMIUM 배지(골드 크라운), 연간(YEAR PRO) = 알고리즘 ULTRA_PREMIUM 배지(홀로그램 프리즘)
                    const badgeClass = isSubActive
                      ? isYearly
                        ? 'ultra-premium-badge hover:brightness-105'
                        : 'bg-gradient-to-r from-amber-500/18 via-yellow-400/18 to-amber-500/18 text-amber-800 dark:text-amber-400 border-amber-500/45 dark:border-amber-400/40 shadow-xs hover:border-amber-500/75 dark:hover:border-amber-400/70 hover:from-amber-500/28 hover:to-amber-500/28'
                      : isSubCancelScheduled
                        ? isYearly
                          ? 'ultra-premium-badge border-dashed opacity-90 hover:brightness-105'
                          : 'border-dashed bg-gradient-to-r from-amber-500/15 via-yellow-400/15 to-amber-500/15 text-amber-800/90 dark:text-amber-400/90 border-amber-500/45 dark:border-amber-400/45 hover:border-amber-500/75 dark:hover:border-amber-400/75'
                        : 'border-primary-cyan/30 bg-primary-cyan/10 text-primary-cyan hover:bg-primary-cyan/20';

                    return (
                      <button
                        type="button"
                        onClick={() => {
                          trackFunnelEvent('header_hon_badge_click', {
                            hasSubscription: hasSub,
                            totalHon: freeHon + paidHon,
                          });
                          setPaymentTarget(undefined);
                          setShowPaymentModal(true);
                        }}
                        title={badgeTitle}
                        className={`flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[0.76rem] sm:text-[0.8rem] font-extrabold tracking-wide whitespace-nowrap transition-all duration-200 ${badgeClass}`}
                      >
                        {hasSub ? (
                          <>
                            {isYearly ? (
                              <UltraBadgeIcon
                                size={12}
                                className="shrink-0 opacity-95"
                              />
                            ) : (
                              <svg
                                width="12"
                                height="12"
                                viewBox="0 0 24 24"
                                fill="currentColor"
                                className="text-amber-600 dark:text-amber-400 shrink-0"
                                aria-hidden="true"
                              >
                                <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
                              </svg>
                            )}
                            <span className="leading-none translate-y-[0.5px]">
                              {isYearly ? 'YEAR PRO' : 'PRO'}
                            </span>
                            {isSubCancelScheduled && (
                              <span className="rounded-full bg-error/15 border border-error/35 px-1.5 py-0.5 text-[10px] font-bold leading-none text-error">
                                해지예약
                              </span>
                            )}
                          </>
                        ) : (
                          <>
                            <span className="text-[0.72rem] font-extrabold">
                              H
                            </span>
                            <span>{(freeHon + paidHon).toLocaleString()}</span>
                            <span className="hidden sm:inline text-[0.7rem] opacity-80">
                              충전
                            </span>
                          </>
                        )}
                      </button>
                    );
                  })()}

                  <button
                    type="button"
                    onClick={() => setShowUserDetailModal(true)}
                    title="프로필 및 알림 보기"
                    className="flex shrink-0 cursor-pointer items-center gap-1.5 sm:gap-2 rounded-full border border-glass-border bg-surface px-2.5 sm:px-3.5 py-1.5 text-[0.82rem] sm:text-[0.85rem] font-medium text-main whitespace-nowrap transition-all hover:border-primary-cyan/40 hover:bg-surface-hover"
                  >
                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-cyan/15 text-[0.7rem] font-bold text-primary-cyan">
                      {(user?.nickname || user?.email || 'U')[0].toUpperCase()}
                    </span>
                    <span className="max-w-[56px] sm:max-w-[72px] md:max-w-[110px] truncate font-semibold">
                      {user?.nickname || user?.email?.split('@')[0]}
                    </span>
                    {unreadNotiCount > 0 && (
                      <span className="shrink-0 whitespace-nowrap rounded-full bg-error px-1.5 py-0.5 text-[0.68rem] leading-none font-bold text-white">
                        {unreadNotiCount}
                      </span>
                    )}
                  </button>
                </div>
              ) : (
                <div className="flex shrink-0 items-center gap-1 sm:gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      navigate('/login', {
                        state: { from: location.pathname },
                      })
                    }
                    className="shrink-0 cursor-pointer rounded-xl border-none bg-transparent px-2 sm:px-3 py-1.5 text-[0.8rem] sm:text-[0.88rem] font-semibold text-muted whitespace-nowrap transition-colors hover:bg-surface-hover hover:text-main"
                  >
                    로그인
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/signup')}
                    className="shrink-0 cursor-pointer rounded-xl border-none bg-primary-cyan px-2.5 sm:px-3.5 py-1.5 text-[0.8rem] sm:text-[0.85rem] font-semibold text-white whitespace-nowrap shadow-sm transition-all hover:brightness-105"
                  >
                    시작하기
                  </button>
                </div>
              ))}

            <ThemeToggle className="h-8 w-8 sm:h-9 sm:w-9 shrink-0" />

            <button
              type="button"
              onClick={() => setShowHelpModal(true)}
              className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-glass-border bg-surface text-[0.85rem] sm:text-[0.88rem] font-bold text-muted transition-all hover:border-primary-cyan/40 hover:bg-surface-hover hover:text-primary-cyan focus:outline-none"
              title="로또 분석 용어 사전"
            >
              ?
            </button>

            {isMobileOrTablet && (
              <button
                ref={hamburgerRef}
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-glass-border bg-surface text-main transition-colors hover:bg-surface-hover focus:outline-none"
                aria-label="메뉴 열기"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  {isMobileMenuOpen ? (
                    <>
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </>
                  ) : (
                    <>
                      <line x1="3" y1="12" x2="21" y2="12" />
                      <line x1="3" y1="6" x2="21" y2="6" />
                      <line x1="3" y1="18" x2="21" y2="18" />
                    </>
                  )}
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Sub-navigation Pill Bar (inline submenu line below top nav) */}
        {hasSubNav && displayedGroup && (
          <div
            className={`border-t transition-colors ${
              isPreviewingOtherGroup
                ? 'border-cyan-500/30 bg-cyan-500/[0.06] dark:border-cyan-400/25 dark:bg-cyan-400/[0.06]'
                : 'border-glass-border bg-surface/60'
            }`}
          >
            <div className="mx-auto flex max-w-7xl items-center gap-1.5 overflow-x-auto px-4 py-2 sm:px-6 lg:px-8">
              {displayedSubItems.map((sub) => (
                <NavLink
                  key={sub.path}
                  to={sub.path}
                  onClick={(e) => handleTabClick(e, sub.path)}
                  className={({ isActive }) => {
                    const showSelected =
                      !isPreviewingOtherGroup &&
                      (isActive || isMenuPathActive(sub.path));
                    return `inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1 text-[0.82rem] font-semibold no-underline transition-all ${
                      showSelected
                        ? 'bg-card text-primary-cyan shadow-xs ring-1 ring-glass-border'
                        : isPreviewingOtherGroup
                          ? 'text-muted hover:bg-cyan-500/12 hover:text-cyan-700 dark:hover:bg-cyan-400/12 dark:hover:text-cyan-300'
                          : 'text-muted hover:bg-card/70 hover:text-main'
                    }`;
                  }}
                >
                  <span>{sub.label}</span>
                  {'isLive' in sub && sub.isLive && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[9px] font-extrabold leading-none text-emerald-700 dark:text-emerald-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      LIVE
                    </span>
                  )}
                </NavLink>
              ))}
            </div>
          </div>
        )}

        {/* Mobile / Tablet Slide-Down Drawer (scrollable within viewport) */}
        {isMobileOrTablet && isMobileMenuOpen && (
          <div
            ref={menuRef}
            className="max-h-[calc(100dvh-4rem)] overflow-y-auto overscroll-contain border-t border-glass-border bg-card px-4 py-4 pb-8 shadow-xl"
          >
            <div className="mx-auto flex max-w-7xl flex-col gap-2">
              {MENU_GROUPS.map((group) => {
                const filteredItems = isAdminMode
                  ? group.items.filter(
                      (item) =>
                        item.path !== '/generate' &&
                        item.path !== '/minigame' &&
                        item.path !== '/history' &&
                        item.path !== '/support',
                    )
                  : group.items;

                if (filteredItems.length === 0) return null;

                const isActive = filteredItems.some(
                  (item) => location.pathname === item.path,
                );

                return (
                  <div
                    key={group.title}
                    className="rounded-2xl border border-glass-border bg-surface/50 p-2"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedMenu(
                          expandedMenu === group.title ? null : group.title,
                        )
                      }
                      className={`flex w-full cursor-pointer items-center justify-between rounded-xl border-none bg-transparent px-3 py-2 text-left text-[0.92rem] font-bold ${
                        isActive ? 'text-primary-cyan' : 'text-main'
                      }`}
                    >
                      <span>{group.title}</span>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className={`transition-transform duration-200 ${
                          expandedMenu === group.title || isActive
                            ? 'rotate-180'
                            : 'rotate-0'
                        }`}
                      >
                        <polyline points="6 9 12 15 18 9" />
                      </svg>
                    </button>
                    {(expandedMenu === group.title || isActive) && (
                      <div className="mt-1 flex flex-col gap-1 pl-2">
                        {filteredItems.map((item) => (
                          <NavLink
                            key={item.path}
                            to={item.path}
                            onClick={(e) => handleTabClick(e, item.path)}
                            className={({ isActive }) =>
                              `flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-[0.88rem] font-medium no-underline transition-colors ${
                                isActive
                                  ? 'bg-primary-cyan/10 font-bold text-primary-cyan'
                                  : 'text-muted hover:bg-surface-hover hover:text-main'
                              }`
                            }
                          >
                            <span>{item.label}</span>
                            {'isLive' in item && item.isLive && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-extrabold leading-none text-emerald-600 dark:text-emerald-400">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                                LIVE
                              </span>
                            )}
                          </NavLink>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}

              {isAdminMode && (
                <NavLink
                  to="/system"
                  onClick={(e) => handleTabClick(e, '/system')}
                  className="rounded-2xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-[0.92rem] font-bold text-amber-600 no-underline dark:text-amber-400"
                >
                  관리자 대시보드
                </NavLink>
              )}
            </div>
          </div>
        )}
      </header>

      {/* =====================================================================
          MAIN FULL-SCREEN WORKSPACE (BENTO CONTAINER + SIDE AD RAILS)
         ===================================================================== */}
      <div className="mx-auto flex w-full max-w-[1600px] flex-1 justify-center gap-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Left Ad Rail (Desktop XL+) */}
        {!hideAds && !isMobileOrTablet && (
          <aside
            className="google-ad-sidebar left-ad hidden xl:flex"
            style={adStickyStyle}
          >
            <AdSenseBanner
              slotKey="desktop_rail_left"
              format="vertical"
              isYearlySubscribed={isYearlySubscribed}
              showHouseFallbackInReview
            />
          </aside>
        )}

        {/* Center Main Content Area */}
        <main className="flex min-w-0 flex-1 flex-col max-w-6xl">
          <NoticeBanner />

          {/* Mobile/Tablet Horizontal Ad (320x100 policy-safe fixed slot) */}
          {!hideAds && isMobileOrTablet && (
            <div className="google-ad-horizontal-wrapper">
              <AdSenseBanner
                slotKey="mobile_top_banner"
                format="horizontal"
                responsive="false"
                isYearlySubscribed={isYearlySubscribed}
              />
            </div>
          )}

          {/* Page Content */}
          <div className="flex-1">
            <RouteErrorBoundary resetKey={location.pathname}>
              <Suspense fallback={<RouteLoadingFallback />}>
                <Outlet />
              </Suspense>
            </RouteErrorBoundary>
          </div>
        </main>

        {/* Right Ad Rail (Desktop XL+) */}
        {!hideAds && !isMobileOrTablet && (
          <aside
            className="google-ad-sidebar right-ad hidden xl:flex"
            style={adStickyStyle}
          >
            <AdSenseBanner
              slotKey="desktop_rail_right"
              format="vertical"
              fallbackVariant="minigame"
              isYearlySubscribed={isYearlySubscribed}
              showHouseFallbackInReview
            />
          </aside>
        )}
      </div>

      <Alert alert={alert} />

      {/* =====================================================================
          CLEAN MODERN SAAS FOOTER
         ===================================================================== */}
      <footer className="mt-auto border-t border-glass-border bg-card/60 py-8 text-[0.78rem] text-dim">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-6 px-4 sm:flex-row sm:items-start sm:px-6 lg:px-8">
          <div className="flex flex-col items-center gap-1.5 text-center sm:items-start sm:text-left">
            <div className="flex items-center gap-2 font-display text-sm font-extrabold text-main">
              <span>Hactto</span>
              <span className="shrink-0 whitespace-nowrap text-xs font-normal text-dim">
                © {new Date().getFullYear()} All rights reserved.
              </span>
            </div>
            <p className="leading-relaxed text-dim">
              상호명: 핵또 · 대표자명: 김수완 · 사업자등록번호: 519-18-02415 ·
              통신판매업신고번호: 없음
              <br />
              사업장 소재지: 서울특별시 마포구 와우산로 105, 5층 261A호(서교동)
              · 고객센터: 070-8110-8128 · 이메일: hactto95@gmail.com
            </p>
          </div>

          <nav
            aria-label="푸터 바로가기"
            className="flex shrink-0 flex-col items-center gap-2.5 sm:items-end"
          >
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 font-medium sm:justify-end">
              <NavLink
                to="/about"
                className="shrink-0 whitespace-nowrap text-[0.8rem] text-muted transition-colors hover:text-primary-cyan"
              >
                플랫폼 소개
              </NavLink>
              <NavLink
                to="/algorithms"
                className="shrink-0 whitespace-nowrap text-[0.8rem] text-muted transition-colors hover:text-primary-cyan"
              >
                알고리즘 백서
              </NavLink>
              <NavLink
                to="/guide"
                className="shrink-0 whitespace-nowrap text-[0.8rem] text-muted transition-colors hover:text-primary-cyan"
              >
                분석 가이드
              </NavLink>
              <NavLink
                to="/faq"
                className="shrink-0 whitespace-nowrap text-[0.8rem] text-muted transition-colors hover:text-primary-cyan"
              >
                FAQ
              </NavLink>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[0.74rem] text-dim sm:justify-end">
              <NavLink
                to="/privacy"
                className="shrink-0 whitespace-nowrap transition-colors hover:text-main"
              >
                개인정보처리방침
              </NavLink>
              <NavLink
                to="/terms"
                className="shrink-0 whitespace-nowrap transition-colors hover:text-main"
              >
                이용약관
              </NavLink>
              <NavLink
                to="/refund"
                className="shrink-0 whitespace-nowrap transition-colors hover:text-main"
              >
                환불 규정
              </NavLink>
            </div>
          </nav>
        </div>
      </footer>

      {/* Modals */}
      <UnsavedChangesModal
        isOpen={showUnsavedModal}
        onClose={() => setShowUnsavedModal(false)}
      />
      <HelpModal
        isOpen={showHelpModal}
        onClose={() => setShowHelpModal(false)}
      />
      <PaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        onSuccess={checkIpStatus}
        initialHighlight={paymentTarget}
      />
      <PrivacyModal
        isOpen={showPrivacyModal}
        onClose={() => setShowPrivacyModal(false)}
      />
      <TermsModal
        isOpen={showTermsModal}
        onClose={() => setShowTermsModal(false)}
      />
      <RefundPolicyModal
        isOpen={showRefundModal}
        onClose={() => setShowRefundModal(false)}
      />
      <UserDetailModal
        isOpen={showUserDetailModal}
        initialTab={profileInitialTab}
        onClose={() => {
          setShowUserDetailModal(false);
          setProfileInitialTab('PROFILE');
        }}
        openPaymentModal={(target) => {
          setPaymentTarget(target);
          setShowPaymentModal(true);
        }}
      />

      {/* Global Bottom-Right Floating Live Lounge Radial Widget */}
      <FloatingLoungeWidget />
    </div>
  );
}
