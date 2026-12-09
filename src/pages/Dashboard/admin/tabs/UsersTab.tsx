import React, { useCallback, useEffect, useState } from 'react';
import type { AdminUserRow } from '../types';
import { useAdminApi } from '../hooks/useAdminApi';
import { useApp } from '../../../../context/AppContext';
import { UserDetailDrawer } from './UserDetailDrawer';
import { CustomSelect } from '../../../../components/CustomSelect';
import { AdminDateTimePicker } from '../components/AdminDateTimePicker';

const COMPACT_INPUT_CLS =
  'h-9 px-3 rounded-lg bg-card border border-glass-border text-xs text-main outline-none focus:border-primary-cyan transition-colors';

const STATUS_OPTIONS = [
  { value: 'ALL', label: '상태: 전체' },
  { value: 'ACTIVE', label: '정상' },
  { value: 'BLOCKED', label: '차단됨' },
  { value: 'DELETED', label: '탈퇴' },
];

const SUBSCRIPTION_OPTIONS = [
  { value: 'ALL', label: '구독: 전체' },
  { value: 'ACTIVE', label: '활성 구독' },
  { value: 'NONE', label: '미구독' },
];

const PROVIDER_OPTIONS = [
  { value: 'ALL', label: '경로: 전체' },
  { value: 'local', label: 'local' },
  { value: 'kakao', label: 'kakao' },
  { value: 'google', label: 'google' },
  { value: 'naver', label: 'naver' },
];

const SORT_OPTIONS = [
  { value: 'createdAt:desc', label: '최신 가입순' },
  { value: 'updatedAt:desc', label: '최근 활동순' },
  { value: 'hon:desc', label: 'HON 많은순' },
  { value: 'predictions:desc', label: '예측 많은순' },
  { value: 'createdAt:asc', label: '오래된 가입순' },
];

const BLOCK_PERIOD_OPTIONS = [
  { value: '0', label: '영구 차단' },
  { value: '24', label: '24시간' },
  { value: '72', label: '3일' },
  { value: '168', label: '7일' },
  { value: '720', label: '30일' },
];

interface UsersTabProps {
  onJumpBlockIp?: (ip: string) => void;
}

type QuickModalState =
  | { type: 'hon'; user: AdminUserRow }
  | { type: 'subscription'; user: AdminUserRow }
  | { type: 'block'; user: AdminUserRow }
  | { type: 'notify'; user: AdminUserRow }
  | null;

interface ContextMenuState {
  x: number;
  y: number;
  user: AdminUserRow;
}

function fmtShortDate(val: string | null | undefined): string {
  if (!val) return '-';
  return new Date(val).toLocaleDateString('ko-KR', {
    year: '2-digit',
    month: '2-digit',
    day: '2-digit',
  });
}

export function UsersTab({ onJumpBlockIp }: UsersTabProps) {
  const { request } = useAdminApi();
  const { showAlert, showConfirm } = useApp();

  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [loading, setLoading] = useState(false);

  // Filters
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<
    'ALL' | 'ACTIVE' | 'BLOCKED' | 'DELETED'
  >('ALL');
  const [subscription, setSubscription] = useState<'ALL' | 'ACTIVE' | 'NONE'>(
    'ALL',
  );
  const [provider, setProvider] = useState('ALL');
  const [sortBy, setSortBy] = useState<
    'createdAt' | 'updatedAt' | 'hon' | 'predictions'
  >('createdAt');
  const [order, setOrder] = useState<'desc' | 'asc'>('desc');

  // Bulk HON collapsible
  const [showBulkHon, setShowBulkHon] = useState(false);
  const [bulkHonAmount, setBulkHonAmount] = useState('');
  const [processingBulk, setProcessingBulk] = useState(false);

  // Detail Drawer
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);

  // Right-click / Kebab Context Menu
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);

  // Quick Action Modal
  const [quickModal, setQuickModal] = useState<QuickModalState>(null);
  const [modalHonAmount, setModalHonAmount] = useState('');
  const [modalSubEndsAt, setModalSubEndsAt] = useState('');
  const [modalBlockReason, setModalBlockReason] = useState('');
  const [modalBlockPeriod, setModalBlockPeriod] = useState('0');
  const [modalNotiTitle, setModalNotiTitle] = useState('');
  const [modalNotiContent, setModalNotiContent] = useState('');
  const [submittingModal, setSubmittingModal] = useState(false);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        page: String(page),
        limit: String(limit),
        status,
        subscription,
        provider,
        sortBy,
        order,
      });
      if (search.trim()) qs.set('search', search.trim());

      const res = await request<AdminUserRow[]>(
        `/manager/users?${qs.toString()}`,
      );
      const raw = res.raw as {
        data?: {
          data?: AdminUserRow[];
          meta?: { total: number; totalPages: number };
        };
        meta?: { total: number; totalPages: number };
      };
      const meta = raw?.data?.meta || raw?.meta;
      setUsers(Array.isArray(res.data) ? res.data : []);
      setTotal(meta?.total ?? (Array.isArray(res.data) ? res.data.length : 0));
      setTotalPages(meta?.totalPages ?? 1);
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : '사용자 목록 조회 실패',
      );
    } finally {
      setLoading(false);
    }
  }, [
    page,
    limit,
    search,
    status,
    subscription,
    provider,
    sortBy,
    order,
    request,
    showAlert,
  ]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const qs = new URLSearchParams({
          page: String(page),
          limit: String(limit),
          status,
          subscription,
          provider,
          sortBy,
          order,
        });
        if (search.trim()) qs.set('search', search.trim());
        const res = await request<AdminUserRow[]>(
          `/manager/users?${qs.toString()}`,
        );
        if (cancelled) return;
        const raw = res.raw as {
          data?: {
            data?: AdminUserRow[];
            meta?: { total: number; totalPages: number };
          };
          meta?: { total: number; totalPages: number };
        };
        const meta = raw?.data?.meta || raw?.meta;
        setUsers(Array.isArray(res.data) ? res.data : []);
        setTotal(
          meta?.total ?? (Array.isArray(res.data) ? res.data.length : 0),
        );
        setTotalPages(meta?.totalPages ?? 1);
      } catch (err) {
        if (!cancelled) {
          showAlert(
            'error',
            err instanceof Error ? err.message : '사용자 목록 조회 실패',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    page,
    limit,
    search,
    status,
    subscription,
    provider,
    sortBy,
    order,
    request,
    showAlert,
  ]);

  // Close quick modal on ESC
  useEffect(() => {
    if (!quickModal) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setQuickModal(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [quickModal]);

  // Close context menu on outside click or ESC
  useEffect(() => {
    if (!contextMenu) return;
    const close = () => setContextMenu(null);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('click', close);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('click', close);
      window.removeEventListener('keydown', onKey);
    };
  }, [contextMenu]);

  const openContextMenu = (e: React.MouseEvent, user: AdminUserRow) => {
    e.preventDefault();
    e.stopPropagation();
    const menuWidth = 210;
    const menuHeight = 290;
    const x = Math.min(e.clientX, window.innerWidth - menuWidth - 12);
    const y = Math.min(e.clientY, window.innerHeight - menuHeight - 12);
    setContextMenu({ x: Math.max(8, x), y: Math.max(8, y), user });
  };

  const handleCopyText = async (
    e: React.MouseEvent,
    label: string,
    text: string,
  ) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(text);
      showAlert('success', `${label}(${text})가 복사되었습니다.`);
    } catch {
      showAlert('error', '클립보드 복사에 실패했습니다.');
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    setSearch(searchInput);
  };

  const handleBulkHon = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseInt(bulkHonAmount, 10);
    if (isNaN(amount) || amount === 0) {
      showAlert('error', '0이 아닌 HON 수량을 입력해 주세요.');
      return;
    }
    const ok = await showConfirm(
      `모든 사용자에게 ${amount > 0 ? `+${amount}` : amount} HON을 일괄 적용하시겠습니까?`,
    );
    if (!ok) return;
    setProcessingBulk(true);
    try {
      await request('/manager/users/bulk-hon', {
        method: 'POST',
        body: JSON.stringify({ amount }),
      });
      showAlert('success', '일괄 HON 적용이 완료되었습니다.');
      setBulkHonAmount('');
      await fetchUsers();
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : '일괄 HON 처리 실패',
      );
    } finally {
      setProcessingBulk(false);
    }
  };

  const handleQuickUnblock = async (user: AdminUserRow) => {
    try {
      await request(`/manager/users/${encodeURIComponent(user.id)}/unblock`, {
        method: 'POST',
      });
      showAlert('success', `${user.nickname || user.id} 차단을 해제했습니다.`);
      await fetchUsers();
    } catch (err) {
      showAlert('error', err instanceof Error ? err.message : '차단 해제 실패');
    }
  };

  const handleQuickResetNickname = async (user: AdminUserRow) => {
    const ok = await showConfirm(
      `${user.nickname || user.id} 사용자의 닉네임을 초기화하시겠습니까?`,
    );
    if (!ok) return;
    try {
      await request(
        `/manager/users/${encodeURIComponent(user.id)}/reset-nickname`,
        { method: 'POST' },
      );
      showAlert('success', '닉네임이 초기화되었습니다.');
      await fetchUsers();
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : '닉네임 초기화 실패',
      );
    }
  };

  const handleQuickModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickModal) return;
    setSubmittingModal(true);
    try {
      if (quickModal.type === 'hon') {
        const amount = parseInt(modalHonAmount, 10);
        if (isNaN(amount) || amount === 0) {
          showAlert('error', '0이 아닌 숫자를 입력해 주세요.');
          return;
        }
        await request(
          `/manager/users/${encodeURIComponent(quickModal.user.id)}/hon`,
          { method: 'POST', body: JSON.stringify({ amount }) },
        );
        showAlert('success', 'HON이 반영되었습니다.');
      } else if (quickModal.type === 'subscription') {
        if (!modalSubEndsAt) {
          showAlert('error', '만료 일시를 선택해 주세요.');
          return;
        }
        await request(
          `/manager/users/${encodeURIComponent(quickModal.user.id)}/subscription/unlimited`,
          {
            method: 'POST',
            body: JSON.stringify({
              endsAt: new Date(modalSubEndsAt).toISOString(),
            }),
          },
        );
        showAlert('success', '무제한 구독이 부여되었습니다.');
      } else if (quickModal.type === 'block') {
        const periodNum = parseInt(modalBlockPeriod, 10);
        await request(
          `/manager/users/${encodeURIComponent(quickModal.user.id)}/block`,
          {
            method: 'POST',
            body: JSON.stringify({
              description: modalBlockReason.trim() || '관리자 차단',
              period: periodNum > 0 ? periodNum : undefined,
            }),
          },
        );
        showAlert('success', '사용자를 차단했습니다.');
      } else if (quickModal.type === 'notify') {
        if (!modalNotiTitle.trim() || !modalNotiContent.trim()) {
          showAlert('error', '제목과 내용을 모두 입력해 주세요.');
          return;
        }
        await request('/manager/notifications', {
          method: 'POST',
          body: JSON.stringify({
            targetType: 'USER_ID',
            target: quickModal.user.id,
            title: modalNotiTitle.trim(),
            content: modalNotiContent.trim(),
          }),
        });
        showAlert('success', '개별 알림을 발송했습니다.');
      }
      setQuickModal(null);
      setModalHonAmount('');
      setModalSubEndsAt('');
      setModalBlockReason('');
      setModalNotiTitle('');
      setModalNotiContent('');
      await fetchUsers();
    } catch (err) {
      showAlert('error', err instanceof Error ? err.message : '요청 처리 실패');
    } finally {
      setSubmittingModal(false);
    }
  };

  return (
    <div className="flex flex-col gap-4 text-left h-full">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="m-0 text-base font-bold text-main">
            전체 사용자 관리 ({total.toLocaleString()}명)
          </h3>
          <p className="m-0 mt-0.5 text-xs text-dim">
            행을 클릭하면 4대 사용 현황 상세가 열리고, <strong>우클릭</strong>{' '}
            또는 <strong>⋮ 버튼</strong>으로 HON·구독·차단 등을 즉시 실행할 수
            있습니다.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowBulkHon((v) => !v)}
            className="px-3 py-1.5 rounded-lg bg-primary-purple/15 hover:bg-primary-purple/25 border border-primary-purple/40 text-primary-purple text-xs font-bold cursor-pointer"
          >
            일괄 HON {showBulkHon ? '닫기' : '지급/차감'}
          </button>
          <button
            type="button"
            onClick={() => void fetchUsers()}
            disabled={loading}
            className="px-3 py-1.5 rounded-lg bg-surface hover:bg-surface-hover border border-glass-border text-xs text-main cursor-pointer"
          >
            새로고침
          </button>
        </div>
      </div>

      {/* Collapsible Bulk HON */}
      {showBulkHon && (
        <form
          onSubmit={handleBulkHon}
          className="bg-surface border border-primary-purple/30 rounded-xl p-3.5 flex flex-wrap items-center gap-2"
        >
          <span className="text-xs text-dim mr-1">
            전체 가입자 일괄 HON 지급(+)/차감(-):
          </span>
          <input
            type="number"
            value={bulkHonAmount}
            onChange={(e) => setBulkHonAmount(e.target.value)}
            placeholder="예: 50 또는 -20"
            className={`${COMPACT_INPUT_CLS} w-44`}
          />
          <button
            type="submit"
            disabled={processingBulk}
            className="px-4 h-9 rounded-lg bg-primary-purple text-white border-none text-xs font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {processingBulk ? '적용 중...' : '일괄 적용'}
          </button>
        </form>
      )}

      {/* Search & Filters */}
      <div className="bg-surface border border-glass-border rounded-xl p-3 flex flex-wrap items-center gap-2">
        <form
          onSubmit={handleSearchSubmit}
          className="flex gap-2 flex-1 min-w-[220px]"
        >
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="ID, 닉네임, 이메일, IP 검색"
            className={`${COMPACT_INPUT_CLS} flex-1 min-w-0`}
          />
          <button
            type="submit"
            className="px-4 h-9 rounded-lg bg-primary-cyan text-white border-none text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
          >
            검색
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2">
          <CustomSelect
            value={status}
            onChange={(val) => {
              setStatus(val as typeof status);
              setPage(1);
            }}
            options={STATUS_OPTIONS}
            minWidth={112}
            buttonClassName="!h-9 !py-0 !px-3 !text-xs !rounded-lg"
          />

          <CustomSelect
            value={subscription}
            onChange={(val) => {
              setSubscription(val as typeof subscription);
              setPage(1);
            }}
            options={SUBSCRIPTION_OPTIONS}
            minWidth={112}
            buttonClassName="!h-9 !py-0 !px-3 !text-xs !rounded-lg"
          />

          <CustomSelect
            value={provider}
            onChange={(val) => {
              setProvider(val);
              setPage(1);
            }}
            options={PROVIDER_OPTIONS}
            minWidth={112}
            buttonClassName="!h-9 !py-0 !px-3 !text-xs !rounded-lg"
          />

          <CustomSelect
            value={`${sortBy}:${order}`}
            onChange={(val) => {
              const [nextSort, nextOrder] = val.split(':') as [
                typeof sortBy,
                typeof order,
              ];
              setSortBy(nextSort);
              setOrder(nextOrder);
              setPage(1);
            }}
            options={SORT_OPTIONS}
            minWidth={128}
            buttonClassName="!h-9 !py-0 !px-3 !text-xs !rounded-lg"
          />
        </div>
      </div>

      {/* Users Data Table */}
      <div className="bg-surface border border-glass-border rounded-xl overflow-hidden flex-1 flex flex-col min-h-[320px]">
        <div className="overflow-x-auto flex-1">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b border-glass-border bg-card/60 text-muted">
                <th className="py-2.5 px-3 text-left font-semibold">사용자</th>
                <th className="py-2.5 px-2 text-left font-semibold">경로</th>
                <th className="py-2.5 px-2 text-left font-semibold">상태</th>
                <th className="py-2.5 px-2 text-right font-semibold">
                  구독 / HON
                </th>
                <th className="py-2.5 px-2 text-right font-semibold">
                  예측 / 활동
                </th>
                <th className="py-2.5 px-2 text-left font-semibold">
                  가입 / 최근활동
                </th>
                <th className="py-2.5 px-2 text-center font-semibold">관리</th>
              </tr>
            </thead>
            <tbody>
              {loading && users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-dim">
                    사용자 목록을 불러오는 중...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-dim">
                    조건에 맞는 사용자가 없습니다.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr
                    key={u.id}
                    onClick={() => setSelectedUserId(u.id)}
                    onContextMenu={(e) => openContextMenu(e, u)}
                    className="border-b border-glass-border/60 hover:bg-surface-hover/80 cursor-pointer transition-colors"
                  >
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="inline-flex items-center gap-1">
                          <span className="font-mono font-bold text-primary-cyan">
                            {u.id}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => void handleCopyText(e, 'ID', u.id)}
                            title="ID 복사"
                            aria-label="ID 복사"
                            className="p-0.5 rounded bg-transparent hover:bg-surface-hover border-none text-muted hover:text-primary-cyan cursor-pointer inline-flex items-center"
                          >
                            <svg
                              className="w-3 h-3"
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
                              />
                              <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                            </svg>
                          </button>
                        </span>
                        {u.nickname && (
                          <span className="inline-flex items-center gap-1">
                            <span className="font-semibold text-main">
                              {u.nickname}
                            </span>
                            <button
                              type="button"
                              onClick={(e) =>
                                void handleCopyText(e, '닉네임', u.nickname!)
                              }
                              title="닉네임 복사"
                              aria-label="닉네임 복사"
                              className="p-0.5 rounded bg-transparent hover:bg-surface-hover border-none text-muted hover:text-main cursor-pointer inline-flex items-center"
                            >
                              <svg
                                className="w-3 h-3"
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
                                />
                                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                              </svg>
                            </button>
                          </span>
                        )}
                      </div>
                      <div className="text-[0.68rem] text-dim truncate max-w-[210px]">
                        {u.email || u.ip || '-'}
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-dim">{u.provider}</td>
                    <td className="py-2.5 px-2">
                      {u.deletedAt ? (
                        <span className="px-2 py-0.5 rounded-full text-[0.66rem] font-bold bg-surface text-dim border border-glass-border">
                          탈퇴
                        </span>
                      ) : u.isBlocked ? (
                        <span className="px-2 py-0.5 rounded-full text-[0.66rem] font-bold bg-error/20 text-error border border-error/30">
                          차단
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[0.66rem] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                          정상
                        </span>
                      )}
                    </td>
                    <td className="py-2.5 px-2 text-right whitespace-nowrap">
                      <div className="font-bold text-main">
                        {u.honCount.toLocaleString()} HON
                      </div>
                      <div className="text-[0.68rem] text-primary-purple">
                        {u.isSubscriptionActive ? u.subscriptionPlan : '미구독'}
                      </div>
                    </td>
                    <td className="py-2.5 px-2 text-right whitespace-nowrap">
                      <div className="font-semibold text-main">
                        예측 {u.totalPredictionCount}회
                      </div>
                      <div className="text-[0.68rem] text-dim">
                        글 {u.postCount} · 댓글 {u.commentCount} · 문의{' '}
                        {u.inquiryCount}
                      </div>
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap text-dim">
                      <div>{fmtShortDate(u.createdAt)}</div>
                      <div className="text-[0.68rem]">
                        {fmtShortDate(u.updatedAt)}
                      </div>
                    </td>
                    <td
                      className="py-2.5 px-2 text-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={(e) => openContextMenu(e, u)}
                        aria-label="빠른 관리 메뉴"
                        className="px-2 py-1 rounded bg-card hover:bg-surface-hover border border-glass-border text-main font-bold cursor-pointer"
                      >
                        ⋮
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between px-3 py-2.5 border-t border-glass-border bg-card/40 text-xs">
          <span className="text-dim">
            {page} / {totalPages} 페이지 (총 {total.toLocaleString()}명)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-2.5 py-1 rounded bg-surface border border-glass-border text-main disabled:opacity-40 cursor-pointer"
            >
              이전
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-2.5 py-1 rounded bg-surface border border-glass-border text-main disabled:opacity-40 cursor-pointer"
            >
              다음
            </button>
          </div>
        </div>
      </div>

      {/* Right-click / Kebab Context Menu */}
      {contextMenu && (
        <div
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(e) => e.stopPropagation()}
          className="fixed z-50 w-[210px] bg-card border border-primary-cyan/40 rounded-xl shadow-2xl py-1.5 flex flex-col text-xs"
        >
          <div className="px-3 py-1.5 border-b border-glass-border text-[0.7rem] text-muted truncate">
            <strong className="text-primary-cyan font-mono">
              {contextMenu.user.id}
            </strong>{' '}
            {contextMenu.user.nickname || ''}
          </div>
          <button
            type="button"
            onClick={() => {
              setSelectedUserId(contextMenu.user.id);
              setContextMenu(null);
            }}
            className="px-3 py-2 text-left bg-transparent border-none text-main hover:bg-surface-hover cursor-pointer"
          >
            상세 사용 현황 보기
          </button>
          <button
            type="button"
            onClick={() => {
              setQuickModal({ type: 'hon', user: contextMenu.user });
              setContextMenu(null);
            }}
            className="px-3 py-2 text-left bg-transparent border-none text-main hover:bg-surface-hover cursor-pointer"
          >
            HON 지급 / 차감
          </button>
          <button
            type="button"
            onClick={() => {
              setQuickModal({ type: 'subscription', user: contextMenu.user });
              setContextMenu(null);
            }}
            className="px-3 py-2 text-left bg-transparent border-none text-main hover:bg-surface-hover cursor-pointer"
          >
            무제한 구독 부여
          </button>
          <button
            type="button"
            onClick={() => {
              setQuickModal({ type: 'notify', user: contextMenu.user });
              setContextMenu(null);
            }}
            className="px-3 py-2 text-left bg-transparent border-none text-main hover:bg-surface-hover cursor-pointer"
          >
            개별 알림 발송
          </button>
          <button
            type="button"
            onClick={() => {
              const target = contextMenu.user;
              setContextMenu(null);
              handleQuickResetNickname(target);
            }}
            className="px-3 py-2 text-left bg-transparent border-none text-main hover:bg-surface-hover cursor-pointer"
          >
            닉네임 초기화
          </button>
          <div className="my-1 border-t border-glass-border" />
          {contextMenu.user.isBlocked ? (
            <button
              type="button"
              onClick={() => {
                const target = contextMenu.user;
                setContextMenu(null);
                void handleQuickUnblock(target);
              }}
              className="px-3 py-2 text-left bg-transparent border-none text-emerald-400 font-semibold hover:bg-surface-hover cursor-pointer"
            >
              계정 차단 해제
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setQuickModal({ type: 'block', user: contextMenu.user });
                setContextMenu(null);
              }}
              className="px-3 py-2 text-left bg-transparent border-none text-error font-semibold hover:bg-surface-hover cursor-pointer"
            >
              계정 차단
            </button>
          )}
          {contextMenu.user.ip && onJumpBlockIp && (
            <button
              type="button"
              onClick={() => {
                const ip = contextMenu.user.ip!;
                setContextMenu(null);
                onJumpBlockIp(ip);
              }}
              className="px-3 py-2 text-left bg-transparent border-none text-amber-400 hover:bg-surface-hover cursor-pointer"
            >
              IP 차단 ({contextMenu.user.ip})
            </button>
          )}
        </div>
      )}

      {/* Quick Action Modal */}
      {quickModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={() => setQuickModal(null)}
          />
          <form
            onSubmit={handleQuickModalSubmit}
            className="relative z-10 w-full max-w-[380px] bg-card border border-primary-cyan/40 rounded-2xl p-5 flex flex-col gap-3 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h4 className="m-0 text-sm font-bold text-main">
                {quickModal.type === 'hon' && 'HON 지급 / 차감'}
                {quickModal.type === 'subscription' && '무제한 구독 부여'}
                {quickModal.type === 'block' && '계정 차단'}
                {quickModal.type === 'notify' && '개별 알림 발송'}
              </h4>
              <button
                type="button"
                onClick={() => setQuickModal(null)}
                className="bg-transparent border-none text-dim hover:text-main cursor-pointer"
              >
                ✕
              </button>
            </div>
            <div className="text-xs text-dim">
              대상:{' '}
              <strong className="font-mono text-primary-cyan">
                {quickModal.user.id}
              </strong>{' '}
              {quickModal.user.nickname ? `(${quickModal.user.nickname})` : ''}
            </div>

            {quickModal.type === 'hon' && (
              <input
                type="number"
                autoFocus
                value={modalHonAmount}
                onChange={(e) => setModalHonAmount(e.target.value)}
                placeholder="지급(+50) 또는 차감(-20)"
                className={`${COMPACT_INPUT_CLS} w-full`}
              />
            )}
            {quickModal.type === 'subscription' && (
              <AdminDateTimePicker
                value={modalSubEndsAt}
                onChange={setModalSubEndsAt}
                presets={[
                  { label: '+7일', addHours: 24 * 7 },
                  { label: '+30일', addHours: 24 * 30 },
                  { label: '+90일', addHours: 24 * 90 },
                  { label: '+1년', addHours: 24 * 365 },
                ]}
                placeholder="만료 일시를 선택해 주세요"
              />
            )}
            {quickModal.type === 'block' && (
              <div className="flex flex-col gap-2.5">
                <input
                  type="text"
                  autoFocus
                  value={modalBlockReason}
                  onChange={(e) => setModalBlockReason(e.target.value)}
                  placeholder="차단 사유 입력"
                  className={`${COMPACT_INPUT_CLS} w-full`}
                />
                <CustomSelect
                  value={modalBlockPeriod}
                  onChange={setModalBlockPeriod}
                  options={BLOCK_PERIOD_OPTIONS}
                  className="w-full"
                  buttonClassName="w-full !h-9 !py-0 !px-3 !text-xs !rounded-lg"
                />
              </div>
            )}
            {quickModal.type === 'notify' && (
              <>
                <input
                  type="text"
                  autoFocus
                  value={modalNotiTitle}
                  onChange={(e) => setModalNotiTitle(e.target.value)}
                  placeholder="알림 제목"
                  className={`${COMPACT_INPUT_CLS} w-full`}
                />
                <textarea
                  rows={3}
                  value={modalNotiContent}
                  onChange={(e) => setModalNotiContent(e.target.value)}
                  placeholder="알림 내용"
                  className="w-full rounded-lg bg-card border border-glass-border text-xs text-main p-2.5 outline-none focus:border-primary-cyan resize-none"
                />
              </>
            )}

            <div className="flex justify-end gap-2 mt-1">
              <button
                type="button"
                onClick={() => setQuickModal(null)}
                className="px-3.5 py-1.5 rounded-lg bg-surface border border-glass-border text-xs text-dim cursor-pointer"
              >
                취소
              </button>
              <button
                type="submit"
                disabled={submittingModal}
                className="px-4 py-1.5 rounded-lg bg-primary-cyan text-white border-none text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {submittingModal ? '처리 중...' : '적용'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 4-Pillar User Detail Slide-Over Drawer */}
      <UserDetailDrawer
        key={selectedUserId || 'none'}
        userId={selectedUserId}
        onClose={() => setSelectedUserId(null)}
        onUserUpdated={() => void fetchUsers()}
        onRequestBlockIp={onJumpBlockIp}
      />
    </div>
  );
}
