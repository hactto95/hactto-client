import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AdminOverviewData, AdminTab } from '../types';
import { useAdminApi } from '../hooks/useAdminApi';
import { useApp } from '../../../../context/AppContext';
import { fetchAdminChatOverview } from '../../../../services/chatLoungeApi';
import { ChatBubbleIcon } from '../../../../components/Lounge/LoungeIcons';
import type { AdminChatOverview } from '../../../../types/chatLounge';

interface OverviewTabProps {
  onNavigateTab: (tab: AdminTab) => void;
  onOverviewLoaded?: (data: AdminOverviewData) => void;
}

function formatUptime(sec: number): string {
  const days = Math.floor(sec / 86400);
  const hours = Math.floor((sec % 86400) / 3600);
  const mins = Math.floor((sec % 3600) / 60);
  if (days > 0) return `${days}일 ${hours}시간`;
  if (hours > 0) return `${hours}시간 ${mins}분`;
  return `${mins}분`;
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function OverviewTab({
  onNavigateTab,
  onOverviewLoaded,
}: OverviewTabProps) {
  const { request } = useAdminApi();
  const { showAlert } = useApp();
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [chatOverview, setChatOverview] = useState<AdminChatOverview | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const onOverviewLoadedRef = useRef(onOverviewLoaded);
  useEffect(() => {
    onOverviewLoadedRef.current = onOverviewLoaded;
  }, [onOverviewLoaded]);

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    try {
      const [res, chatRes] = await Promise.all([
        request<AdminOverviewData>('/manager/overview'),
        fetchAdminChatOverview().catch(() => null),
      ]);
      setData(res.data);
      setChatOverview(chatRes);
      onOverviewLoadedRef.current?.(res.data);
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error
          ? err.message
          : '개요 데이터를 불러오지 못했습니다.',
      );
    } finally {
      setLoading(false);
    }
  }, [request, showAlert]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [res, chatRes] = await Promise.all([
          request<AdminOverviewData>('/manager/overview'),
          fetchAdminChatOverview().catch(() => null),
        ]);
        if (!cancelled) {
          setData(res.data);
          setChatOverview(chatRes);
          onOverviewLoadedRef.current?.(res.data);
        }
      } catch (err) {
        if (!cancelled) {
          showAlert(
            'error',
            err instanceof Error
              ? err.message
              : '개요 데이터를 불러오지 못했습니다.',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [request, showAlert]);

  if (loading && !data) {
    return (
      <div className="py-12 text-center text-sm text-dim">
        대시보드 지표를 불러오는 중...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="py-12 text-center text-sm text-dim flex flex-col items-center gap-3">
        <span>대시보드 데이터를 불러오지 못했습니다.</span>
        <button
          type="button"
          onClick={() => void fetchOverview()}
          className="px-4 py-1.5 rounded-lg bg-surface border border-glass-border text-main text-xs cursor-pointer"
        >
          다시 시도
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 text-left">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h3 className="m-0 text-base font-bold text-main">
            서비스 운영 현황
          </h3>
          <p className="m-0 mt-0.5 text-xs text-dim">
            핵심 이용 지표, 미처리 운영 큐, 실시간 서버 리소스를 한눈에
            확인합니다.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void fetchOverview()}
          disabled={loading}
          className="px-3 py-1.5 rounded-lg bg-surface hover:bg-surface-hover border border-glass-border text-xs text-main cursor-pointer disabled:opacity-50"
        >
          {loading ? '갱신 중...' : '새로고침'}
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={() => onNavigateTab('users')}
          className="bg-surface hover:bg-surface-hover border border-glass-border rounded-xl p-4 text-left cursor-pointer transition-colors"
        >
          <div className="text-xs text-muted">총 가입자</div>
          <div className="text-2xl font-extrabold text-main mt-1">
            {data.kpis.totalUsers.toLocaleString()}
            <span className="text-xs font-normal text-dim ml-1">명</span>
          </div>
          <div className="text-[0.72rem] text-primary-cyan mt-1.5">
            오늘 신규 +{data.kpis.todayNewUsers.toLocaleString()}명 · 차단{' '}
            {data.kpis.activeBlocks}명
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('users')}
          className="bg-surface hover:bg-surface-hover border border-glass-border rounded-xl p-4 text-left cursor-pointer transition-colors"
        >
          <div className="text-xs text-muted">활성 구독 / 24h 예측</div>
          <div className="text-2xl font-extrabold text-primary-purple mt-1">
            {data.kpis.activeSubscribers.toLocaleString()}
            <span className="text-xs font-normal text-dim ml-1">구독</span>
          </div>
          <div className="text-[0.72rem] text-dim mt-1.5">
            24h 예측 {data.kpis.predictions24h.toLocaleString()}건 (알고{' '}
            {data.kpis.algoPredictions24h} / 개인{' '}
            {data.kpis.personalPredictions24h})
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            onNavigateTab(
              data.pendingQueue.inquiries > 0
                ? 'inquiries'
                : 'NICKNAME_REPORTS',
            )
          }
          className="bg-surface hover:bg-surface-hover border border-glass-border rounded-xl p-4 text-left cursor-pointer transition-colors"
        >
          <div className="text-xs text-muted">미처리 운영 큐</div>
          <div
            className={`text-2xl font-extrabold mt-1 ${
              data.pendingQueue.total > 0
                ? 'text-amber-400'
                : 'text-emerald-400'
            }`}
          >
            {data.pendingQueue.total.toLocaleString()}
            <span className="text-xs font-normal text-dim ml-1">건</span>
          </div>
          <div className="text-[0.72rem] text-dim mt-1.5">
            문의 {data.pendingQueue.inquiries} · 글신고{' '}
            {data.pendingQueue.postReports} · 닉네임{' '}
            {data.pendingQueue.nicknameReports}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('traffic')}
          className="bg-surface hover:bg-surface-hover border border-glass-border rounded-xl p-4 text-left cursor-pointer transition-colors"
        >
          <div className="text-xs text-muted">실시간 서버 · 동시 접속</div>
          <div className="text-2xl font-extrabold text-emerald-400 mt-1">
            {data.realtime.connectedSockets.toLocaleString()}
            <span className="text-xs font-normal text-dim ml-1">소켓</span>
          </div>
          <div className="text-[0.72rem] text-dim mt-1.5">
            RSS {data.realtime.memoryRssMb}MB · 가동{' '}
            {formatUptime(data.realtime.uptimeSeconds)}
          </div>
        </button>
      </div>

      {/* Chat Lounge Compact Summary Card */}
      {chatOverview && (
        <div className="bg-surface border border-glass-border rounded-xl p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h4 className="m-0 flex items-center gap-1.5 text-sm font-bold text-main">
                <ChatBubbleIcon className="h-4 w-4 text-primary-cyan" />
                <span>로또 토론방 현황</span>
              </h4>
              <p className="m-0 text-[0.72rem] text-dim mt-0.5">
                실시간 참여자, 미처리 신고, 메시지 DB 용량을 요약 표시합니다.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('CHAT_LOUNGE')}
              className="px-3 py-1.5 rounded-lg bg-primary-cyan/15 hover:bg-primary-cyan/25 border border-primary-cyan/40 text-primary-cyan text-xs font-bold cursor-pointer transition-colors"
            >
              토론방 관리 →
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <div className="bg-card border border-glass-border rounded-lg p-3">
              <div className="text-[0.7rem] text-muted">실시간 참여</div>
              <div className="text-lg font-extrabold text-emerald-400 mt-0.5 tabular-nums">
                {chatOverview.totalOnlineCount.toLocaleString()}명
              </div>
            </div>
            <div className="bg-card border border-glass-border rounded-lg p-3">
              <div className="text-[0.7rem] text-muted">활성 주제방</div>
              <div className="text-lg font-extrabold text-primary-cyan mt-0.5 tabular-nums">
                {chatOverview.activeRoomsCount} / {chatOverview.totalRoomsCount}
              </div>
            </div>
            <div className="bg-card border border-glass-border rounded-lg p-3">
              <div className="text-[0.7rem] text-muted">오늘 메시지</div>
              <div className="text-lg font-extrabold text-main mt-0.5 tabular-nums">
                {chatOverview.todayMessagesCount.toLocaleString()}건
              </div>
            </div>
            <div
              className={`bg-card rounded-lg p-3 border ${
                chatOverview.pendingReportsCount > 0
                  ? 'border-rose-500/40 bg-rose-500/5'
                  : 'border-glass-border'
              }`}
            >
              <div className="text-[0.7rem] text-muted">미처리 신고</div>
              <div
                className={`text-lg font-extrabold mt-0.5 tabular-nums ${
                  chatOverview.pendingReportsCount > 0
                    ? 'text-rose-400'
                    : 'text-emerald-400'
                }`}
              >
                {chatOverview.pendingReportsCount.toLocaleString()}건
              </div>
            </div>
            <div className="bg-card border border-glass-border rounded-lg p-3 col-span-2 sm:col-span-1">
              <div className="text-[0.7rem] text-muted">DB 메시지 용량</div>
              <div className="text-sm font-extrabold text-main mt-1 tabular-nums">
                {chatOverview.storageStats.totalMessages.toLocaleString()}건
              </div>
              <div className="text-[0.68rem] text-dim tabular-nums">
                ≈ {formatBytes(chatOverview.storageStats.estimatedMessageBytes)}{' '}
                · 아카이브 {chatOverview.storageStats.totalArchives}개
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7-day Trend Chart */}
      <div className="bg-surface border border-glass-border rounded-xl p-4">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h4 className="m-0 text-sm font-bold text-main">
              최근 7일 신규 가입 & 예측 생성 추이
            </h4>
            <p className="m-0 text-[0.72rem] text-dim mt-0.5">
              일별 가입자 수와 알고리즘/개인 예측 실행 합계
            </p>
          </div>
        </div>
        <div className="w-full h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart
              data={data.dailyTrend}
              margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255,255,255,0.08)"
              />
              <XAxis
                dataKey="date"
                tickFormatter={(v: string) => v.slice(5)}
                stroke="#94a3b8"
                fontSize={11}
              />
              <YAxis stroke="#94a3b8" fontSize={11} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  border: '1px solid rgba(255,255,255,0.15)',
                  borderRadius: 8,
                  fontSize: 12,
                }}
              />
              <Area
                type="monotone"
                dataKey="predictions"
                name="예측 실행"
                stroke="#a855f7"
                fill="rgba(168,85,247,0.22)"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="newUsers"
                name="신규 가입"
                stroke="#00f0ff"
                fill="rgba(0,240,255,0.22)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="bg-surface border border-glass-border rounded-xl p-4">
        <h4 className="m-0 text-sm font-bold text-main mb-3">빠른 운영 이동</h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {[
            { label: '전체 사용자 관리', tab: 'users' as AdminTab },
            { label: '트래픽 · 점검 제어', tab: 'traffic' as AdminTab },
            { label: '배치 · 헬스체크', tab: 'system' as AdminTab },
            { label: '1:1 문의 / 환불', tab: 'inquiries' as AdminTab },
          ].map((btn) => (
            <button
              key={btn.tab}
              type="button"
              onClick={() => onNavigateTab(btn.tab)}
              className="py-2.5 px-3 rounded-lg bg-card hover:bg-surface-hover border border-glass-border text-xs font-semibold text-main cursor-pointer transition-colors"
            >
              {btn.label} →
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
