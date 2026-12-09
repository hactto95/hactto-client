import React, { useCallback, useEffect, useState } from 'react';
import type { AdminUserSummary } from '../types';
import { useAdminApi } from '../hooks/useAdminApi';
import { useApp } from '../../../../context/AppContext';
import { CustomSelect } from '../../../../components/CustomSelect';
import { PremiumBadge } from '../../../../components/PremiumBadge';
import { getBallStyle, parseAlgorithmName } from '../../../../utils';
import { AdminDateTimePicker } from '../components/AdminDateTimePicker';

const COMPACT_INPUT_CLS =
  'h-9 px-3 rounded-lg bg-card border border-glass-border text-xs text-main outline-none focus:border-primary-cyan transition-colors';

const BLOCK_PERIOD_OPTIONS = [
  { value: '0', label: '영구' },
  { value: '24', label: '24시간' },
  { value: '72', label: '3일' },
  { value: '168', label: '7일' },
  { value: '720', label: '30일' },
];

interface UserDetailDrawerProps {
  userId: string | null;
  onClose: () => void;
  onUserUpdated: () => void;
  onRequestBlockIp?: (ip: string) => void;
}

type DetailSubTab = 'usage' | 'billing' | 'community' | 'security';

function parsePredictionNumbers(raw: string): number[] {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.map((n) => Number(n)).filter((n) => !isNaN(n));
    }
    if (parsed && typeof parsed === 'object') {
      const obj = parsed as Record<string, unknown>;
      const orderedKeys = ['1st', '2nd', '3rd', '4th', '5th', '6th'];
      const ordered = orderedKeys
        .filter((k) => k in obj)
        .map((k) => Number(obj[k]))
        .filter((n) => !isNaN(n));
      if (ordered.length > 0) return ordered;
      return Object.values(obj)
        .map((v) => Number(v))
        .filter((n) => !isNaN(n));
    }
  } catch {
    // Fallback for comma-separated strings
    const nums = raw
      .split(/[,\s]+/)
      .map((s) => Number(s.trim()))
      .filter((n) => !isNaN(n) && n >= 0);
    if (nums.length > 0) return nums;
  }
  return [];
}

function fmtDate(val: string | null | undefined): string {
  if (!val) return '-';
  return new Date(val).toLocaleString('ko-KR', {
    year: '2-digit',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function UserDetailDrawer({
  userId,
  onClose,
  onUserUpdated,
  onRequestBlockIp,
}: UserDetailDrawerProps) {
  const { request } = useAdminApi();
  const { showAlert, showConfirm } = useApp();
  const [summary, setSummary] = useState<AdminUserSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [subTab, setSubTab] = useState<DetailSubTab>('usage');
  const [predFilter, setPredFilter] = useState<'ALL' | 'ALGO' | 'PERSONAL'>(
    'ALL',
  );

  // Inline quick action inputs
  const [honAmount, setHonAmount] = useState('');
  const [subEndsAt, setSubEndsAt] = useState('');
  const [blockReason, setBlockReason] = useState('');
  const [blockPeriod, setBlockPeriod] = useState('0');
  const [acting, setActing] = useState(false);

  const loadSummary = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const res = await request<AdminUserSummary>(
        `/manager/users/${encodeURIComponent(userId)}/summary`,
      );
      setSummary(res.data);
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : '사용자 상세 조회 실패',
      );
    } finally {
      setLoading(false);
    }
  }, [userId, request, showAlert]);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await request<AdminUserSummary>(
          `/manager/users/${encodeURIComponent(userId)}/summary`,
        );
        if (!cancelled) setSummary(res.data);
      } catch (err) {
        if (!cancelled) {
          showAlert(
            'error',
            err instanceof Error ? err.message : '사용자 상세 조회 실패',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [userId, request, showAlert]);

  useEffect(() => {
    if (!userId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [userId, onClose]);

  if (!userId) return null;

  const handleManageHon = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseInt(honAmount, 10);
    if (isNaN(amount) || amount === 0) {
      showAlert('error', '0이 아닌 숫자를 입력해 주세요.');
      return;
    }
    setActing(true);
    try {
      await request(`/manager/users/${encodeURIComponent(userId)}/hon`, {
        method: 'POST',
        body: JSON.stringify({ amount }),
      });
      showAlert(
        'success',
        `HON ${amount > 0 ? `+${amount}` : amount} 반영 완료`,
      );
      setHonAmount('');
      await loadSummary();
      onUserUpdated();
    } catch (err) {
      showAlert('error', err instanceof Error ? err.message : 'HON 반영 실패');
    } finally {
      setActing(false);
    }
  };

  const handleGrantUnlimited = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subEndsAt) {
      showAlert('error', '만료 일시를 선택해 주세요.');
      return;
    }
    setActing(true);
    try {
      await request(
        `/manager/users/${encodeURIComponent(userId)}/subscription/unlimited`,
        {
          method: 'POST',
          body: JSON.stringify({ endsAt: new Date(subEndsAt).toISOString() }),
        },
      );
      showAlert('success', '무제한 구독이 부여되었습니다.');
      setSubEndsAt('');
      await loadSummary();
      onUserUpdated();
    } catch (err) {
      showAlert('error', err instanceof Error ? err.message : '구독 부여 실패');
    } finally {
      setActing(false);
    }
  };

  const handleBlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setActing(true);
    try {
      const periodNum = parseInt(blockPeriod, 10);
      await request(`/manager/users/${encodeURIComponent(userId)}/block`, {
        method: 'POST',
        body: JSON.stringify({
          description: blockReason.trim() || '관리자 차단',
          period: periodNum > 0 ? periodNum : undefined,
        }),
      });
      showAlert('success', '계정을 차단했습니다.');
      setBlockReason('');
      await loadSummary();
      onUserUpdated();
    } catch (err) {
      showAlert('error', err instanceof Error ? err.message : '차단 실패');
    } finally {
      setActing(false);
    }
  };

  const handleUnblock = async () => {
    setActing(true);
    try {
      await request(`/manager/users/${encodeURIComponent(userId)}/unblock`, {
        method: 'POST',
      });
      showAlert('success', '차단을 해제했습니다.');
      await loadSummary();
      onUserUpdated();
    } catch (err) {
      showAlert('error', err instanceof Error ? err.message : '차단 해제 실패');
    } finally {
      setActing(false);
    }
  };

  const handleResetNickname = async () => {
    const ok = await showConfirm('이 사용자의 닉네임을 초기화하시겠습니까?');
    if (!ok) return;
    setActing(true);
    try {
      await request(
        `/manager/users/${encodeURIComponent(userId)}/reset-nickname`,
        { method: 'POST' },
      );
      showAlert('success', '닉네임이 초기화되었습니다.');
      await loadSummary();
      onUserUpdated();
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : '닉네임 초기화 실패',
      );
    } finally {
      setActing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-xs"
        onClick={onClose}
      />
      <aside className="relative z-10 w-full sm:w-[540px] max-w-full bg-card border-l border-glass-border h-full flex flex-col shadow-2xl text-left">
        {/* Header */}
        <div className="flex items-start justify-between gap-2 p-4 border-b border-glass-border shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-sm font-bold text-primary-cyan">
                {userId}
              </span>
              {summary?.profile.nickname && (
                <span className="text-sm font-bold text-main">
                  {summary.profile.nickname}
                </span>
              )}
              {summary?.security.isBlocked && (
                <span className="px-2 py-0.5 rounded-full text-[0.68rem] font-bold bg-error/20 text-error border border-error/30">
                  차단됨
                </span>
              )}
              {summary?.security.isDeleted && (
                <span className="px-2 py-0.5 rounded-full text-[0.68rem] font-bold bg-surface text-dim border border-glass-border">
                  탈퇴
                </span>
              )}
            </div>
            <div className="text-xs text-dim mt-1 truncate">
              {summary?.profile.email || '이메일 없음'} ·{' '}
              {summary?.profile.provider || '-'} · 가입{' '}
              {fmtDate(summary?.profile.createdAt)}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-surface hover:bg-surface-hover border border-glass-border text-dim hover:text-main cursor-pointer text-xs"
          >
            ✕
          </button>
        </div>

        {/* Sub Tabs */}
        <div className="flex border-b border-glass-border px-3 pt-2 gap-1 shrink-0 overflow-x-auto">
          {(
            [
              { id: 'usage', label: '서비스 이용' },
              { id: 'billing', label: '결제·구독·HON' },
              { id: 'community', label: '커뮤니티·CS' },
              { id: 'security', label: '접속·보안' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSubTab(t.id)}
              className={`px-3 py-2 text-xs font-semibold border-b-2 bg-transparent cursor-pointer whitespace-nowrap transition-colors ${
                subTab === t.id
                  ? 'border-primary-cyan text-primary-cyan'
                  : 'border-transparent text-dim hover:text-main'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4">
          {loading && !summary && (
            <div className="py-10 text-center text-xs text-dim">
              사용자 사용 현황을 불러오는 중...
            </div>
          )}

          {summary && subTab === 'usage' && (
            <>
              <div className="grid grid-cols-3 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPredFilter('ALL')}
                  className={`border rounded-lg p-3 text-left cursor-pointer transition-colors ${
                    predFilter === 'ALL'
                      ? 'bg-primary-cyan/10 border-primary-cyan'
                      : 'bg-surface border-glass-border hover:bg-surface-hover'
                  }`}
                >
                  <div className="text-[0.7rem] text-muted">총 예측 수</div>
                  <div className="text-lg font-extrabold text-primary-cyan mt-0.5">
                    {summary.serviceUsage.totalPredictionCount.toLocaleString()}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setPredFilter('ALGO')}
                  className={`border rounded-lg p-3 text-left cursor-pointer transition-colors ${
                    predFilter === 'ALGO'
                      ? 'bg-primary-cyan/10 border-primary-cyan'
                      : 'bg-surface border-glass-border hover:bg-surface-hover'
                  }`}
                >
                  <div className="text-[0.7rem] text-muted">알고리즘 예측</div>
                  <div className="text-lg font-extrabold text-main mt-0.5">
                    {summary.serviceUsage.algorithmPredictionCount.toLocaleString()}
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => setPredFilter('PERSONAL')}
                  className={`border rounded-lg p-3 text-left cursor-pointer transition-colors ${
                    predFilter === 'PERSONAL'
                      ? 'bg-primary-cyan/10 border-primary-cyan'
                      : 'bg-surface border-glass-border hover:bg-surface-hover'
                  }`}
                >
                  <div className="text-[0.7rem] text-muted">개인 예측</div>
                  <div className="text-lg font-extrabold text-main mt-0.5">
                    {summary.serviceUsage.personalPredictionCount.toLocaleString()}
                  </div>
                </button>
              </div>

              <div className="bg-surface border border-glass-border rounded-lg p-3 text-xs flex flex-col gap-1">
                <div>
                  <span className="text-muted">가입 경로:</span>{' '}
                  <strong className="text-main">
                    {summary.profile.provider}
                  </strong>
                </div>
                <div>
                  <span className="text-muted">최근 활동일:</span>{' '}
                  <strong className="text-main">
                    {fmtDate(summary.profile.updatedAt)}
                  </strong>
                </div>
              </div>

              {(() => {
                type UnifiedPred = {
                  key: string;
                  kind: 'ALGO' | 'PERSONAL';
                  episode: number;
                  label: string;
                  isPremium: boolean;
                  numbers: number[];
                  rawFallback?: string;
                  createdAt: string;
                };

                const algoItems: UnifiedPred[] =
                  summary.serviceUsage.recentAlgorithmPredictions.map((p) => ({
                    key: `algo-${p.id}`,
                    kind: 'ALGO',
                    episode: p.episode,
                    label: parseAlgorithmName(p.algorithmType),
                    isPremium: p.algorithmType.includes('PREMIUM'),
                    numbers: parsePredictionNumbers(p.numbers),
                    rawFallback: p.numbers,
                    createdAt: p.createdAt,
                  }));

                const personalItems: UnifiedPred[] =
                  summary.serviceUsage.recentPersonalPredictions.map((p) => ({
                    key: `personal-${p.id}`,
                    kind: 'PERSONAL',
                    episode: p.episode,
                    label: '개인 직접 입력',
                    isPremium: false,
                    numbers: p.numbers,
                    createdAt: p.createdAt,
                  }));

                const list: UnifiedPred[] =
                  predFilter === 'ALGO'
                    ? algoItems
                    : predFilter === 'PERSONAL'
                      ? personalItems
                      : [...algoItems, ...personalItems]
                          .sort(
                            (a, b) =>
                              new Date(b.createdAt).getTime() -
                              new Date(a.createdAt).getTime(),
                          )
                          .slice(0, 10);

                const title =
                  predFilter === 'ALGO'
                    ? '최근 알고리즘 예측 (최대 10건)'
                    : predFilter === 'PERSONAL'
                      ? '최근 개인 예측 (최대 10건)'
                      : '최근 전체 예측 (최대 10건)';

                return (
                  <div>
                    <h5 className="m-0 mb-2 text-xs font-bold text-main">
                      {title}
                    </h5>
                    {list.length === 0 ? (
                      <p className="text-xs text-dim m-0">기록 없음</p>
                    ) : (
                      <div className="flex flex-col gap-2">
                        {list.map((item) => (
                          <div
                            key={item.key}
                            className="bg-surface border border-glass-border rounded-lg px-3 py-2.5 text-xs flex flex-col gap-2"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                <span className="font-bold text-primary-cyan shrink-0">
                                  {item.episode}회
                                </span>
                                {item.isPremium && (
                                  <PremiumBadge
                                    showTooltip={false}
                                    label=""
                                    className="!px-1.5 !py-1"
                                  />
                                )}
                                {item.kind === 'PERSONAL' && (
                                  <span className="px-1.5 py-0.5 rounded-full text-[0.65rem] font-bold bg-primary-purple/15 text-primary-purple border border-primary-purple/30 shrink-0">
                                    개인
                                  </span>
                                )}
                                <span className="text-main font-semibold truncate">
                                  {item.label}
                                </span>
                              </div>
                              <span className="text-[0.68rem] text-muted shrink-0">
                                {fmtDate(item.createdAt)}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {item.numbers.length > 0 ? (
                                item.numbers.map((n, idx) => (
                                  <span
                                    key={`${item.key}-${idx}`}
                                    style={getBallStyle(n)}
                                    className="w-6 h-6 rounded-full inline-flex items-center justify-center text-[0.7rem] font-extrabold"
                                  >
                                    {n}
                                  </span>
                                ))
                              ) : (
                                <span className="text-[0.7rem] text-dim font-mono">
                                  {item.rawFallback}
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}
            </>
          )}

          {summary && subTab === 'billing' && (
            <>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="bg-surface border border-glass-border rounded-lg p-3">
                  <div className="text-[0.7rem] text-muted">총 HON</div>
                  <div className="text-lg font-extrabold text-primary-cyan mt-0.5">
                    {summary.billing.hon.balance.toLocaleString()}
                  </div>
                  <div className="text-[0.68rem] text-dim">
                    유료 {summary.billing.hon.paidBalance} / 무료{' '}
                    {summary.billing.hon.freeBalance}
                  </div>
                </div>
                <div className="bg-surface border border-glass-border rounded-lg p-3">
                  <div className="text-[0.7rem] text-muted">구독 상태</div>
                  <div className="text-sm font-bold text-primary-purple mt-1">
                    {summary.billing.subscription?.isActive
                      ? summary.billing.subscription.plan
                      : '미구독'}
                  </div>
                  <div className="text-[0.68rem] text-dim">
                    {summary.billing.subscription?.endsAt
                      ? `~${fmtDate(summary.billing.subscription.endsAt)}`
                      : '-'}
                  </div>
                </div>
                <div className="bg-surface border border-glass-border rounded-lg p-3">
                  <div className="text-[0.7rem] text-muted">누적 결제</div>
                  <div className="text-base font-extrabold text-main mt-1">
                    ₩{summary.billing.totalPaidAmount.toLocaleString()}
                  </div>
                  <div className="text-[0.68rem] text-dim">
                    {summary.billing.paidCount}건
                  </div>
                </div>
              </div>

              {/* Quick HON & Subscription Actions */}
              <div className="bg-surface border border-glass-border rounded-lg p-3.5 flex flex-col gap-3.5">
                <form onSubmit={handleManageHon} className="flex gap-2">
                  <input
                    type="number"
                    value={honAmount}
                    onChange={(e) => setHonAmount(e.target.value)}
                    placeholder="HON 지급(+50) / 차감(-20)"
                    className={`${COMPACT_INPUT_CLS} flex-1 min-w-0`}
                  />
                  <button
                    type="submit"
                    disabled={acting}
                    className="px-3.5 h-9 rounded-lg bg-primary-cyan text-white border-none text-xs font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    HON 반영
                  </button>
                </form>
                <form
                  onSubmit={handleGrantUnlimited}
                  className="flex flex-col gap-2 pt-2 border-t border-glass-border/60"
                >
                  <div className="text-[0.72rem] font-semibold text-dim">
                    무제한 구독 만료 일시
                  </div>
                  <AdminDateTimePicker
                    value={subEndsAt}
                    onChange={setSubEndsAt}
                    presets={[
                      { label: '+7일', addHours: 24 * 7 },
                      { label: '+30일', addHours: 24 * 30 },
                      { label: '+90일', addHours: 24 * 90 },
                      { label: '+1년', addHours: 24 * 365 },
                    ]}
                    placeholder="만료 일시를 선택해 주세요"
                  />
                  <button
                    type="submit"
                    disabled={acting || !subEndsAt}
                    className="w-full h-9 rounded-lg bg-primary-purple text-white border-none text-xs font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                  >
                    무제한 구독 부여
                  </button>
                </form>
              </div>

              <div>
                <h5 className="m-0 mb-2 text-xs font-bold text-main">
                  최근 HON 변동 이력
                </h5>
                {summary.billing.recentHonEvents.length === 0 ? (
                  <p className="text-xs text-dim m-0">변동 내역 없음</p>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {summary.billing.recentHonEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="bg-surface border border-glass-border rounded-lg px-3 py-2 text-xs flex justify-between items-center"
                      >
                        <div>
                          <span
                            className={`font-bold ${
                              ev.amount >= 0 ? 'text-emerald-400' : 'text-error'
                            }`}
                          >
                            {ev.amount >= 0 ? `+${ev.amount}` : ev.amount} HON
                          </span>{' '}
                          <span className="text-dim">
                            ({ev.description || ev.type})
                          </span>
                        </div>
                        <span className="text-[0.68rem] text-muted">
                          {fmtDate(ev.createdAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {summary && subTab === 'community' && (
            <>
              <div className="grid grid-cols-3 gap-2.5">
                <div className="bg-surface border border-glass-border rounded-lg p-3">
                  <div className="text-[0.7rem] text-muted">게시글 / 댓글</div>
                  <div className="text-base font-extrabold text-main mt-0.5">
                    {summary.community.postCount} /{' '}
                    {summary.community.commentCount}
                  </div>
                </div>
                <div className="bg-surface border border-glass-border rounded-lg p-3">
                  <div className="text-[0.7rem] text-muted">1:1 문의</div>
                  <div className="text-base font-extrabold text-primary-cyan mt-0.5">
                    {summary.community.inquiryCount}건
                  </div>
                </div>
                <div className="bg-surface border border-glass-border rounded-lg p-3">
                  <div className="text-[0.7rem] text-muted">신고 이력</div>
                  <div className="text-base font-extrabold text-amber-400 mt-0.5">
                    {summary.community.postReportCount +
                      summary.community.commentReportCount +
                      summary.community.nicknameReportCount}
                    건
                  </div>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleResetNickname}
                  disabled={acting}
                  className="px-3 py-1.5 rounded-lg bg-surface hover:bg-surface-hover border border-glass-border text-xs text-main cursor-pointer"
                >
                  닉네임 강제 초기화
                </button>
              </div>

              <div>
                <h5 className="m-0 mb-2 text-xs font-bold text-main">
                  최근 1:1 문의
                </h5>
                {summary.community.recentInquiries.length === 0 ? (
                  <p className="text-xs text-dim m-0">문의 내역 없음</p>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {summary.community.recentInquiries.map((inq) => (
                      <div
                        key={inq.id}
                        className="bg-surface border border-glass-border rounded-lg px-3 py-2 text-xs flex justify-between items-center gap-2"
                      >
                        <div className="min-w-0 truncate">
                          <span className="text-primary-purple font-bold mr-1.5">
                            [{inq.type}]
                          </span>
                          <span className="text-main">{inq.title}</span>
                        </div>
                        <span className="text-[0.68rem] text-muted shrink-0">
                          {inq.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {summary && subTab === 'security' && (
            <>
              <div className="bg-surface border border-glass-border rounded-lg p-3 text-xs flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span>
                    <span className="text-muted">최근 접속 IP:</span>{' '}
                    <strong className="font-mono text-main">
                      {summary.security.ip || '없음'}
                    </strong>
                  </span>
                  {summary.security.ip && onRequestBlockIp && (
                    <button
                      type="button"
                      onClick={() => onRequestBlockIp(summary.security.ip!)}
                      className="px-2.5 py-1 rounded bg-error/20 text-error border border-error/30 text-[0.7rem] font-bold cursor-pointer"
                    >
                      이 IP 차단
                    </button>
                  )}
                </div>
                <div>
                  <span className="text-muted">계정 상태:</span>{' '}
                  <strong className="text-main">
                    {summary.security.isDeleted
                      ? `탈퇴 (${fmtDate(summary.security.deletedAt)})`
                      : summary.security.isBlocked
                        ? '차단됨'
                        : '정상'}
                  </strong>
                </div>
                {summary.security.blockDetail && (
                  <div className="text-error">
                    사유: {summary.security.blockDetail.description || '-'}{' '}
                    (만료:{' '}
                    {summary.security.blockDetail.expiresAt
                      ? fmtDate(summary.security.blockDetail.expiresAt)
                      : '영구'}
                    )
                  </div>
                )}
              </div>

              {/* Block / Unblock Action */}
              <div className="bg-surface border border-glass-border rounded-lg p-3">
                {summary.security.isBlocked ? (
                  <button
                    type="button"
                    onClick={() => void handleUnblock()}
                    disabled={acting}
                    className="w-full py-2 rounded-lg bg-emerald-600 text-white border-none text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    계정 차단 해제
                  </button>
                ) : (
                  <form
                    onSubmit={handleBlock}
                    className="flex flex-col gap-2.5"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={blockReason}
                        onChange={(e) => setBlockReason(e.target.value)}
                        placeholder="차단 사유 입력"
                        className={`${COMPACT_INPUT_CLS} flex-1 min-w-0`}
                      />
                      <CustomSelect
                        value={blockPeriod}
                        onChange={setBlockPeriod}
                        options={BLOCK_PERIOD_OPTIONS}
                        minWidth={96}
                        buttonClassName="!h-9 !py-0 !px-3 !text-xs !rounded-lg"
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={acting}
                      className="w-full h-9 rounded-lg bg-error text-white border-none text-xs font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap"
                    >
                      계정 차단 적용
                    </button>
                  </form>
                )}
              </div>

              <div>
                <h5 className="m-0 mb-2 text-xs font-bold text-main">
                  최근 로그인 실패 이력
                </h5>
                {summary.security.loginFailLogs.length === 0 ? (
                  <p className="text-xs text-dim m-0">실패 이력 없음</p>
                ) : (
                  <div className="flex flex-col gap-1.5">
                    {summary.security.loginFailLogs.map((log) => (
                      <div
                        key={log.id}
                        className="bg-surface border border-glass-border rounded-lg px-3 py-2 text-xs flex justify-between items-center"
                      >
                        <div>
                          <span className="font-mono text-main">{log.ip}</span>{' '}
                          <span className="text-error font-bold">
                            실패 {log.failCount}회
                          </span>
                        </div>
                        <span className="text-[0.68rem] text-muted">
                          {fmtDate(log.updatedAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}
