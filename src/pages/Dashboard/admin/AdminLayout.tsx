import React, { useLayoutEffect, useRef, useState } from 'react';
import { ADMIN_MENU_GROUPS, type AdminTab } from './types';

interface AdminLayoutProps {
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  onClose: () => void;
  badges?: {
    inquiries?: number;
    reports?: number;
  };
  maintenanceEnabled?: boolean;
  connectedSockets?: number;
  healthStatus?: 'HEALTHY' | 'DEGRADED' | null;
  children: React.ReactNode;
}

function AdminTabIcon({ tab }: { tab: AdminTab }) {
  const cls = 'w-4 h-4 shrink-0';
  switch (tab) {
    case 'overview':
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
      );
    case 'users':
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      );
    case 'inquiries':
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      );
    case 'NICKNAME_REPORTS':
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
          <line x1="4" y1="22" x2="4" y2="15" />
        </svg>
      );
    case 'BANNED_WORDS':
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
        </svg>
      );
    case 'AI_POSTS':
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z" />
        </svg>
      );
    case 'CHAT_LOUNGE':
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
      );
    case 'YOUTUBE_SHORTS':
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polygon points="5 3 19 12 5 21 5 3" />
        </svg>
      );
    case 'notices':
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
        </svg>
      );
    case 'HON_EVENTS':
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="20 12 20 22 4 22 4 12" />
          <rect x="2" y="7" width="20" height="5" />
          <line x1="12" y1="22" x2="12" y2="7" />
          <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
          <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
        </svg>
      );
    case 'algo':
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="4" y1="21" x2="4" y2="14" />
          <line x1="4" y1="10" x2="4" y2="3" />
          <line x1="12" y1="21" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12" y2="3" />
          <line x1="20" y1="21" x2="20" y2="16" />
          <line x1="20" y1="12" x2="20" y2="3" />
          <line x1="1" y1="14" x2="7" y2="14" />
          <line x1="9" y1="8" x2="15" y2="8" />
          <line x1="17" y1="16" x2="23" y2="16" />
        </svg>
      );
    case 'system':
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="2" y="2" width="20" height="8" rx="2" />
          <rect x="2" y="14" width="20" height="8" rx="2" />
          <line x1="6" y1="6" x2="6.01" y2="6" />
          <line x1="6" y1="18" x2="6.01" y2="18" />
        </svg>
      );
    case 'traffic':
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
        </svg>
      );
    case 'AD_SLOTS':
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="3" y="3" width="18" height="18" rx="2" />
          <path d="M3 9h18" />
          <path d="M9 21V9" />
        </svg>
      );
    case 'POLICIES':
      return (
        <svg
          className={cls}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        </svg>
      );
  }
}

export function AdminLayout({
  activeTab,
  onSelectTab,
  onClose,
  badges,
  maintenanceEnabled,
  connectedSockets,
  healthStatus,
  children,
}: AdminLayoutProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<
    Record<string, boolean>
  >({});
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [viewportHeightPx, setViewportHeightPx] = useState<number | null>(null);

  useLayoutEffect(() => {
    const updateHeight = () => {
      if (!rootRef.current) return;
      const rect = rootRef.current.getBoundingClientRect();
      // Document-relative top is invariant to page scroll so height never grows on scroll
      const docTop = Math.max(0, rect.top + window.scrollY);
      const footerEl = document.querySelector('footer');
      const footerHeight = footerEl
        ? Math.ceil(footerEl.getBoundingClientRect().height)
        : 0;
      const available = Math.floor(
        window.innerHeight - docTop - footerHeight - 36,
      );
      const maxViewportHeight = Math.max(
        380,
        window.innerHeight - footerHeight - 96,
      );
      setViewportHeightPx(
        Math.min(maxViewportHeight, Math.max(380, available)),
      );
    };

    updateHeight();
    window.addEventListener('resize', updateHeight);
    const timer = window.setTimeout(updateHeight, 150);
    return () => {
      window.removeEventListener('resize', updateHeight);
      window.clearTimeout(timer);
    };
  }, []);

  const toggleGroup = (title: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [title]: !prev[title] }));
  };

  const expandAllGroups = () => {
    setCollapsedGroups({});
  };

  const collapseAllGroups = () => {
    const next: Record<string, boolean> = {};
    ADMIN_MENU_GROUPS.forEach((g) => {
      next[g.title] = true;
    });
    setCollapsedGroups(next);
  };

  const currentItem = ADMIN_MENU_GROUPS.flatMap((g) => g.items).find(
    (item) => item.id === activeTab,
  );

  const handleSelect = (tab: AdminTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
  };

  const renderNavItems = (compact: boolean) => (
    <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
      {!compact && (
        <div className="flex items-center justify-end gap-1 px-2 pb-1.5 shrink-0">
          <button
            type="button"
            onClick={expandAllGroups}
            title="모두 펼치기"
            aria-label="모두 펼치기"
            className="p-1.5 rounded-md bg-surface/80 hover:bg-surface-hover border border-glass-border text-dim hover:text-primary-cyan cursor-pointer transition-colors flex items-center justify-center"
          >
            <svg
              className="w-3.5 h-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M8 6V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-2" />
              <rect x="2" y="8" width="14" height="14" rx="2" />
              <line x1="9" y1="12" x2="9" y2="18" />
              <line x1="6" y1="15" x2="12" y2="15" />
            </svg>
          </button>
          <button
            type="button"
            onClick={collapseAllGroups}
            title="모두 접기"
            aria-label="모두 접기"
            className="p-1.5 rounded-md bg-surface/80 hover:bg-surface-hover border border-glass-border text-dim hover:text-primary-cyan cursor-pointer transition-colors flex items-center justify-center"
          >
            <svg
              className="w-3.5 h-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M8 6V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-2" />
              <rect x="2" y="8" width="14" height="14" rx="2" />
              <line x1="6" y1="15" x2="12" y2="15" />
            </svg>
          </button>
        </div>
      )}

      <nav className="flex flex-col gap-2.5 py-1 pr-1 overflow-y-auto flex-1 min-h-0">
        {ADMIN_MENU_GROUPS.map((group) => {
          const isGroupCollapsed =
            !compact && Boolean(collapsedGroups[group.title]);
          const groupBadgeSum = group.items.reduce((sum, item) => {
            if (item.badgeKey === 'inquiries')
              return sum + (badges?.inquiries || 0);
            if (item.badgeKey === 'reports')
              return sum + (badges?.reports || 0);
            return sum;
          }, 0);

          return (
            <div key={group.title} className="flex flex-col gap-1">
              {!compact && (
                <button
                  type="button"
                  onClick={() => toggleGroup(group.title)}
                  className="w-full flex items-center justify-between px-2.5 py-1 rounded-md bg-transparent hover:bg-surface-hover/60 border-none text-[0.7rem] font-bold uppercase tracking-wider text-muted hover:text-main cursor-pointer transition-colors"
                >
                  <span className="flex items-center gap-1.5 truncate">
                    <span>{group.title}</span>
                    {isGroupCollapsed && groupBadgeSum > 0 && (
                      <span className="px-1.5 py-0 text-[0.62rem] rounded-full bg-error/20 text-error">
                        {groupBadgeSum}
                      </span>
                    )}
                  </span>
                  <svg
                    className={`w-3 h-3 shrink-0 transition-transform duration-150 ${
                      isGroupCollapsed ? '-rotate-90' : ''
                    }`}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </button>
              )}

              {!isGroupCollapsed &&
                group.items.map((item) => {
                  const isActive = activeTab === item.id;
                  const badgeCount =
                    item.badgeKey === 'inquiries'
                      ? badges?.inquiries || 0
                      : item.badgeKey === 'reports'
                        ? badges?.reports || 0
                        : 0;

                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelect(item.id)}
                      title={item.label}
                      className={`relative w-full flex items-center ${
                        compact
                          ? 'justify-center px-0 py-2.5'
                          : 'justify-between px-3 py-2'
                      } gap-2 rounded-lg border text-left text-[0.82rem] transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-primary-cyan/15 border-primary-cyan/40 text-primary-cyan font-semibold'
                          : 'bg-transparent border-transparent text-dim hover:bg-surface-hover hover:text-main'
                      }`}
                    >
                      <span
                        className={`flex items-center ${
                          compact ? 'justify-center' : 'gap-2.5 min-w-0'
                        }`}
                      >
                        <AdminTabIcon tab={item.id} />
                        {!compact && (
                          <span className="truncate">{item.label}</span>
                        )}
                      </span>

                      {!compact && badgeCount > 0 && (
                        <span className="px-1.5 py-0.5 text-[0.68rem] font-bold rounded-full bg-error/20 text-error border border-error/30 shrink-0">
                          {badgeCount > 99 ? '99+' : badgeCount}
                        </span>
                      )}

                      {compact && badgeCount > 0 && (
                        <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-error" />
                      )}
                    </button>
                  );
                })}
            </div>
          );
        })}
      </nav>
    </div>
  );

  return (
    <div
      ref={rootRef}
      style={viewportHeightPx ? { height: `${viewportHeightPx}px` } : undefined}
      className="flex flex-col h-[calc(100dvh-200px)] min-h-[420px] overflow-hidden"
    >
      <div className="bg-primary-cyan/5 border border-primary-cyan/30 rounded-2xl shadow-[0_8px_32px_0_rgba(0,240,255,0.1)] flex flex-1 min-h-0 overflow-hidden">
        {/* Desktop Collapsible Sidebar */}
        <aside
          className={`hidden lg:flex flex-col border-r border-glass-border bg-card/70 shrink-0 min-h-0 transition-all duration-200 ${
            sidebarCollapsed ? 'w-[64px]' : 'w-[228px]'
          }`}
        >
          <div
            className={`flex items-center ${
              sidebarCollapsed ? 'justify-center px-2' : 'justify-between px-3'
            } py-3 border-b border-glass-border shrink-0`}
          >
            {!sidebarCollapsed && (
              <div className="flex flex-col">
                <span className="text-[0.65rem] font-bold uppercase tracking-wider text-primary-cyan">
                  Hactto Console
                </span>
                <span className="text-sm font-extrabold text-main">
                  관리자 제어판
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((v) => !v)}
              aria-label={
                sidebarCollapsed ? '사이드바 펼치기' : '사이드바 접기'
              }
              title={sidebarCollapsed ? '사이드바 펼치기' : '사이드바 간소화'}
              className="p-1.5 rounded-lg bg-surface hover:bg-surface-hover border border-glass-border text-dim hover:text-main cursor-pointer text-xs"
            >
              {sidebarCollapsed ? '»' : '«'}
            </button>
          </div>
          <div className="px-2 py-2 flex-1 min-h-0 flex flex-col overflow-hidden">
            {renderNavItems(sidebarCollapsed)}
          </div>
        </aside>

        {/* Mobile Drawer Backdrop & Panel */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative z-10 w-[260px] max-w-[80vw] bg-card border-r border-glass-border flex flex-col h-full p-3 shadow-2xl">
              <div className="flex items-center justify-between pb-3 mb-2 border-b border-glass-border shrink-0">
                <span className="text-sm font-extrabold text-primary-cyan">
                  관리자 메뉴
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="bg-transparent border-none text-dim hover:text-main text-lg cursor-pointer"
                >
                  ✕
                </button>
              </div>
              {renderNavItems(false)}
            </aside>
          </div>
        )}

        {/* Right Main Content Column */}
        <div className="flex flex-col flex-1 min-w-0 min-h-0 overflow-hidden">
          {/* Top Status Header */}
          <header className="flex items-center justify-between gap-2 px-3 sm:px-5 py-3 border-b border-glass-border bg-card/40 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="메뉴 열기"
                className="lg:hidden px-2.5 py-1.5 rounded-lg bg-surface border border-glass-border text-main text-xs font-bold cursor-pointer"
              >
                ☰
              </button>
              <h2 className="m-0 text-sm sm:text-base font-extrabold text-main truncate">
                {currentItem?.label || '관리자 제어판'}
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {maintenanceEnabled && (
                <button
                  type="button"
                  onClick={() => handleSelect('traffic')}
                  className="px-2.5 py-1 rounded-full text-[0.7rem] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 cursor-pointer"
                >
                  점검 모드 ON
                </button>
              )}
              {healthStatus && (
                <button
                  type="button"
                  onClick={() => handleSelect('system')}
                  className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[0.7rem] font-semibold border cursor-pointer ${
                    healthStatus === 'HEALTHY'
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : 'bg-error/15 text-error border-error/30'
                  }`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      healthStatus === 'HEALTHY' ? 'bg-emerald-400' : 'bg-error'
                    }`}
                  />
                  {healthStatus === 'HEALTHY' ? '정상' : '주의'}
                </button>
              )}
              {typeof connectedSockets === 'number' && (
                <button
                  type="button"
                  onClick={() => handleSelect('traffic')}
                  className="hidden md:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[0.7rem] bg-surface border border-glass-border text-dim hover:text-main cursor-pointer"
                >
                  동시접속{' '}
                  <strong className="text-primary-cyan">
                    {connectedSockets}
                  </strong>
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                title="관리자 모드 종료"
                className="px-2.5 py-1 rounded-lg bg-surface hover:bg-surface-hover border border-glass-border text-dim hover:text-main text-xs cursor-pointer"
              >
                종료 ✕
              </button>
            </div>
          </header>

          {/* Active Tab Body */}
          <main className="flex-1 min-h-0 flex flex-col overflow-y-auto p-3 sm:p-5">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
