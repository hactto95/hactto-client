import React, { useCallback, useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  BlockedIpEntry,
  MaintenanceConfig,
  PaymentModeConfig,
  RateLimitConfig,
  RevokeEventPaymentsResult,
  TrafficMetricsData,
} from '../types';
import { useAdminApi } from '../hooks/useAdminApi';
import { useApp } from '../../../../context/AppContext';
import { CustomSelect } from '../../../../components/CustomSelect';
import { AdminDateTimePicker } from '../components/AdminDateTimePicker';

const COMPACT_INPUT_CLS =
  'h-9 px-3 rounded-lg bg-card border border-glass-border text-xs text-main outline-none focus:border-primary-cyan transition-colors';

const IP_DURATION_OPTIONS = [
  { value: '24', label: '24시간' },
  { value: '72', label: '3일' },
  { value: '168', label: '7일' },
  { value: '720', label: '30일' },
  { value: '0', label: '영구' },
];

interface TrafficControlTabProps {
  prefillBlockIp?: string;
  onMaintenanceChanged?: (enabled: boolean) => void;
}

function fmtTime(iso: string, range: '1h' | '6h' | '24h'): string {
  const d = new Date(iso);
  if (range === '24h') {
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function TrafficControlTab({
  prefillBlockIp,
  onMaintenanceChanged,
}: TrafficControlTabProps) {
  const { request } = useAdminApi();
  const { showAlert, showConfirm } = useApp();

  const [range, setRange] = useState<'1h' | '6h' | '24h'>('1h');
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [metrics, setMetrics] = useState<TrafficMetricsData | null>(null);
  const [loadingMetrics, setLoadingMetrics] = useState(true);

  // Site Control states
  const [maintenance, setMaintenance] = useState<MaintenanceConfig>({
    enabled: false,
    message: '시스템 점검 중입니다. 잠시 후 다시 이용해 주세요.',
    endsAt: null,
  });
  const [savingMaintenance, setSavingMaintenance] = useState(false);

  const [rateLimit, setRateLimit] = useState<RateLimitConfig>({
    enabled: false,
    windowSec: 60,
    maxRequests: 120,
    adminMaxRequests: 240,
    routeOverrides: [],
  });
  const [newOverridePath, setNewOverridePath] = useState('');
  const [newOverrideWindow, setNewOverrideWindow] = useState('60');
  const [newOverrideMax, setNewOverrideMax] = useState('30');
  const [savingRateLimit, setSavingRateLimit] = useState(false);

  const [blockedIps, setBlockedIps] = useState<BlockedIpEntry[]>([]);
  const [ipInput, setIpInput] = useState(prefillBlockIp || '');
  const [prevPrefillIp, setPrevPrefillIp] = useState(prefillBlockIp || '');
  if (prefillBlockIp && prefillBlockIp !== prevPrefillIp) {
    setPrevPrefillIp(prefillBlockIp);
    setIpInput(prefillBlockIp);
  }
  const [ipReason, setIpReason] = useState('');
  const [ipDurationHours, setIpDurationHours] = useState('24');
  const [blockingIp, setBlockingIp] = useState(false);

  const [paymentMode, setPaymentMode] = useState<PaymentModeConfig>({
    mode: 'EVENT',
    updatedAt: null,
    lastRevokeResult: null,
  });
  const [savingPaymentMode, setSavingPaymentMode] = useState(false);
  const [revokingEventGrants, setRevokingEventGrants] = useState(false);

  const fetchMetrics = useCallback(async () => {
    try {
      const res = await request<TrafficMetricsData>(
        `/manager/traffic/metrics?range=${range}`,
      );
      setMetrics(res.data);
    } catch {
      // Keep last metrics on transient poll failure
    } finally {
      setLoadingMetrics(false);
    }
  }, [range, request]);

  const fetchControls = useCallback(async () => {
    try {
      const [mRes, rRes, ipRes, pmRes] = await Promise.all([
        request<MaintenanceConfig>('/manager/site-control/maintenance'),
        request<RateLimitConfig>('/manager/site-control/rate-limit'),
        request<BlockedIpEntry[]>('/manager/site-control/blocked-ips'),
        request<PaymentModeConfig>('/manager/site-control/payment-mode'),
      ]);
      if (mRes.data) {
        setMaintenance(mRes.data);
        onMaintenanceChanged?.(mRes.data.enabled);
      }
      if (rRes.data) setRateLimit(rRes.data);
      if (Array.isArray(ipRes.data)) setBlockedIps(ipRes.data);
      if (pmRes.data) setPaymentMode(pmRes.data);
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error
          ? err.message
          : '운영 제어 설정을 불러오지 못했습니다.',
      );
    }
  }, [request, showAlert, onMaintenanceChanged]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await request<TrafficMetricsData>(
          `/manager/traffic/metrics?range=${range}`,
        );
        if (!cancelled) setMetrics(res.data);
      } catch {
        // Keep last metrics
      } finally {
        if (!cancelled) setLoadingMetrics(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [range, request]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const [mRes, rRes, ipRes] = await Promise.all([
          request<MaintenanceConfig>('/manager/site-control/maintenance'),
          request<RateLimitConfig>('/manager/site-control/rate-limit'),
          request<BlockedIpEntry[]>('/manager/site-control/blocked-ips'),
        ]);
        if (cancelled) return;
        if (mRes.data) {
          setMaintenance(mRes.data);
          onMaintenanceChanged?.(mRes.data.enabled);
        }
        if (rRes.data) setRateLimit(rRes.data);
        if (Array.isArray(ipRes.data)) setBlockedIps(ipRes.data);
      } catch (err) {
        if (!cancelled) {
          showAlert(
            'error',
            err instanceof Error
              ? err.message
              : '운영 제어 설정을 불러오지 못했습니다.',
          );
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [request, showAlert, onMaintenanceChanged]);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(() => {
      void fetchMetrics();
    }, 10_000);
    return () => clearInterval(timer);
  }, [autoRefresh, fetchMetrics]);

  const handleSaveMaintenance = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMaintenance(true);
    try {
      const res = await request<MaintenanceConfig>(
        '/manager/site-control/maintenance',
        {
          method: 'PUT',
          body: JSON.stringify(maintenance),
        },
      );
      setMaintenance(res.data);
      onMaintenanceChanged?.(res.data.enabled);
      showAlert(
        'success',
        res.data.enabled
          ? '점검 모드가 활성화되었습니다. (관리자 경로는 예외 유지)'
          : '점검 모드가 해제되었습니다.',
      );
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : '점검 모드 저장 실패',
      );
    } finally {
      setSavingMaintenance(false);
    }
  };

  const handleSaveRateLimit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingRateLimit(true);
    try {
      const res = await request<RateLimitConfig>(
        '/manager/site-control/rate-limit',
        {
          method: 'PUT',
          body: JSON.stringify(rateLimit),
        },
      );
      setRateLimit(res.data);
      showAlert('success', 'Rate Limit 설정이 저장되었습니다.');
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : 'Rate Limit 저장 실패',
      );
    } finally {
      setSavingRateLimit(false);
    }
  };

  const handleAddRouteOverride = () => {
    if (!newOverridePath.trim()) return;
    setRateLimit((prev) => ({
      ...prev,
      routeOverrides: [
        ...prev.routeOverrides.filter(
          (r) => r.pathPrefix !== newOverridePath.trim(),
        ),
        {
          pathPrefix: newOverridePath.trim(),
          windowSec: Math.max(5, parseInt(newOverrideWindow, 10) || 60),
          maxRequests: Math.max(5, parseInt(newOverrideMax, 10) || 30),
        },
      ],
    }));
    setNewOverridePath('');
  };

  const handleBlockIp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ipInput.trim()) {
      showAlert('error', '차단할 IP 주소를 입력해 주세요.');
      return;
    }
    setBlockingIp(true);
    try {
      const hours = parseInt(ipDurationHours, 10);
      await request('/manager/site-control/blocked-ips', {
        method: 'POST',
        body: JSON.stringify({
          ip: ipInput.trim(),
          reason: ipReason.trim() || '관리자 IP 차단',
          durationHours: hours > 0 ? hours : null,
        }),
      });
      showAlert('success', `IP(${ipInput.trim()}) 차단이 적용되었습니다.`);
      setIpInput('');
      setIpReason('');
      await fetchControls();
    } catch (err) {
      showAlert('error', err instanceof Error ? err.message : 'IP 차단 실패');
    } finally {
      setBlockingIp(false);
    }
  };

  const handleUnblockIp = async (entry: BlockedIpEntry) => {
    const ok = await showConfirm(`IP(${entry.ip}) 차단을 해제하시겠습니까?`);
    if (!ok) return;
    try {
      await request(`/manager/site-control/blocked-ips/${entry.id}`, {
        method: 'DELETE',
      });
      showAlert('success', `IP(${entry.ip}) 차단이 해제되었습니다.`);
      await fetchControls();
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : 'IP 차단 해제 실패',
      );
    }
  };

  return (
    <div className="flex flex-col gap-5 text-left">
      {/* Header & Controls */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="m-0 text-base font-bold text-main">
            실시간 서버 트래픽 · 사이트 운영 제어
          </h3>
          <p className="m-0 mt-0.5 text-xs text-dim">
            Redis 5초 배치 시계열 상황실(최근 24시간) 및 무중단 점검·Rate
            Limit·IP 차단 제어
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className="inline-flex rounded-lg border border-glass-border overflow-hidden">
            {(['1h', '6h', '24h'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-2.5 py-1 text-xs border-none cursor-pointer ${
                  range === r
                    ? 'bg-primary-cyan text-white font-bold'
                    : 'bg-surface text-dim hover:text-main'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
          <label className="inline-flex items-center gap-1.5 text-xs text-dim cursor-pointer select-none">
            <input
              type="checkbox"
              checked={autoRefresh}
              onChange={(e) => setAutoRefresh(e.target.checked)}
            />
            10초 자동갱신
          </label>
          <button
            type="button"
            onClick={() => void fetchMetrics()}
            className="px-3 py-1 rounded-lg bg-surface hover:bg-surface-hover border border-glass-border text-xs text-main cursor-pointer"
          >
            새로고침
          </button>
        </div>
      </div>

      {/* Resource & Traffic Summary Cards */}
      {metrics && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="bg-surface border border-glass-border rounded-xl p-3.5">
            <div className="text-[0.7rem] text-muted">현재 RPM (피크)</div>
            <div className="text-xl font-extrabold text-primary-cyan mt-0.5">
              {metrics.summary.currentRpm}
              <span className="text-xs font-normal text-dim ml-1">
                / {metrics.summary.peakRpm}
              </span>
            </div>
          </div>
          <div className="bg-surface border border-glass-border rounded-xl p-3.5">
            <div className="text-[0.7rem] text-muted">평균 응답시간</div>
            <div className="text-xl font-extrabold text-main mt-0.5">
              {metrics.summary.avgLatencyMs}
              <span className="text-xs font-normal text-dim ml-1">ms</span>
            </div>
          </div>
          <div className="bg-surface border border-glass-border rounded-xl p-3.5">
            <div className="text-[0.7rem] text-muted">에러율 (4xx+5xx)</div>
            <div
              className={`text-xl font-extrabold mt-0.5 ${
                metrics.summary.errorRate >= 5
                  ? 'text-error'
                  : 'text-emerald-400'
              }`}
            >
              {metrics.summary.errorRate}%
            </div>
          </div>
          <div className="bg-surface border border-glass-border rounded-xl p-3.5">
            <div className="text-[0.7rem] text-muted">CPU Load / RSS</div>
            <div className="text-base font-extrabold text-main mt-1">
              {metrics.resources.loadAvg1m} / {metrics.resources.processRssMb}MB
            </div>
            <div className="text-[0.68rem] text-dim">
              Heap {metrics.resources.processHeapUsedMb}MB (
              {metrics.resources.cpuCount}코어)
            </div>
          </div>
          <div className="bg-surface border border-glass-border rounded-xl p-3.5">
            <div className="text-[0.7rem] text-muted">동시 접속자</div>
            <div className="text-xl font-extrabold text-primary-purple mt-0.5">
              {metrics.resources.connectedSockets}
              <span className="text-xs font-normal text-dim ml-1">
                (인증 {metrics.resources.authenticatedSockets})
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-surface border border-glass-border rounded-xl p-4">
          <h4 className="m-0 mb-3 text-xs font-bold text-main">
            분당 요청 수 (RPM)
          </h4>
          <div className="w-full h-[200px]">
            {loadingMetrics && !metrics ? (
              <div className="h-full flex items-center justify-center text-xs text-dim">
                불러오는 중...
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={metrics?.series || []}
                  margin={{ top: 5, right: 8, left: -18, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.08)"
                  />
                  <XAxis
                    dataKey="timestamp"
                    tickFormatter={(v: string) => fmtTime(v, range)}
                    stroke="#94a3b8"
                    fontSize={10}
                  />
                  <YAxis stroke="#94a3b8" fontSize={10} />
                  <Tooltip
                    labelFormatter={(v) =>
                      new Date(String(v)).toLocaleTimeString('ko-KR')
                    }
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      border: '1px solid rgba(255,255,255,0.15)',
                      borderRadius: 8,
                      fontSize: 11,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="rpm"
                    name="RPM"
                    stroke="#00f0ff"
                    fill="rgba(0,240,255,0.2)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="bg-surface border border-glass-border rounded-xl p-4">
          <h4 className="m-0 mb-3 text-xs font-bold text-main">
            평균 응답시간 (ms) & 에러율 (%)
          </h4>
          <div className="w-full h-[200px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={metrics?.series || []}
                margin={{ top: 5, right: 8, left: -18, bottom: 0 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.08)"
                />
                <XAxis
                  dataKey="timestamp"
                  tickFormatter={(v: string) => fmtTime(v, range)}
                  stroke="#94a3b8"
                  fontSize={10}
                />
                <YAxis stroke="#94a3b8" fontSize={10} />
                <Tooltip
                  labelFormatter={(v) =>
                    new Date(String(v)).toLocaleTimeString('ko-KR')
                  }
                  contentStyle={{
                    backgroundColor: '#0f172a',
                    border: '1px solid rgba(255,255,255,0.15)',
                    borderRadius: 8,
                    fontSize: 11,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="avgLatencyMs"
                  name="응답시간(ms)"
                  stroke="#a855f7"
                  dot={false}
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="errorRate"
                  name="에러율(%)"
                  stroke="#ef4444"
                  dot={false}
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Site Operational Control Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Maintenance Mode */}
        <form
          onSubmit={handleSaveMaintenance}
          className="bg-surface border border-glass-border rounded-xl p-4 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between">
            <div>
              <h4 className="m-0 text-sm font-bold text-main">
                서비스 점검 모드
              </h4>
              <p className="m-0 text-[0.72rem] text-dim mt-0.5">
                활성화 시 일반 API에 503 점검 응답을 반환합니다. (관리자 경로
                예외)
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer">
              <input
                type="checkbox"
                checked={maintenance.enabled}
                onChange={(e) =>
                  setMaintenance((prev) => ({
                    ...prev,
                    enabled: e.target.checked,
                  }))
                }
              />
              <span
                className={maintenance.enabled ? 'text-amber-400' : 'text-dim'}
              >
                {maintenance.enabled ? '점검 ON' : '정상 운영'}
              </span>
            </label>
          </div>

          <input
            type="text"
            value={maintenance.message}
            onChange={(e) =>
              setMaintenance((prev) => ({ ...prev, message: e.target.value }))
            }
            placeholder="사용자에게 표시할 점검 안내 문구"
            className={`${COMPACT_INPUT_CLS} w-full`}
          />

          <div className="flex flex-col gap-2">
            <div className="text-[0.7rem] text-muted">
              점검 종료 예정 시각 (선택)
            </div>
            <AdminDateTimePicker
              value={maintenance.endsAt || ''}
              onChange={(iso) =>
                setMaintenance((prev) => ({
                  ...prev,
                  endsAt: iso || null,
                }))
              }
              presets={[
                { label: '+30분', addHours: 0.5 },
                { label: '+1시간', addHours: 1 },
                { label: '+2시간', addHours: 2 },
                { label: '+6시간', addHours: 6 },
              ]}
              placeholder="종료 시각 미지정 (수동 해제)"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingMaintenance}
              className="px-4 h-9 rounded-lg bg-amber-500 text-slate-950 border-none text-xs font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              {savingMaintenance ? '저장 중...' : '점검 설정 저장'}
            </button>
          </div>
        </form>

        {/* Dynamic Rate Limit */}
        <form
          onSubmit={handleSaveRateLimit}
          className="bg-surface border border-glass-border rounded-xl p-4 flex flex-col gap-3"
        >
          <div className="flex items-center justify-between">
            <div>
              <h4 className="m-0 text-sm font-bold text-main">
                요청 속도 제한 (Rate Limit)
              </h4>
              <p className="m-0 text-[0.72rem] text-dim mt-0.5">
                짧은 시간 내 과도한 API 호출(매크로·어뷰징)을 IP 단위로 자동
                차단합니다.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer whitespace-nowrap">
              <input
                type="checkbox"
                checked={rateLimit.enabled}
                onChange={(e) =>
                  setRateLimit((prev) => ({
                    ...prev,
                    enabled: e.target.checked,
                  }))
                }
              />
              <span
                className={rateLimit.enabled ? 'text-primary-cyan' : 'text-dim'}
              >
                {rateLimit.enabled ? '활성' : '비활성'}
              </span>
            </label>
          </div>

          {/* Live Human-Readable Rule Summary */}
          <div className="px-3 py-2 rounded-lg bg-primary-cyan/5 border border-primary-cyan/20 text-[0.72rem] text-dim leading-relaxed">
            현재 규칙: 일반 사용자 동일 IP당{' '}
            <strong className="text-main">{rateLimit.windowSec}초</strong> 동안
            최대{' '}
            <strong className="text-primary-cyan">
              {rateLimit.maxRequests}회
            </strong>
            까지 허용 (초과 시 <code className="text-error">429</code> 차단 ·{' '}
            <span className="text-emerald-400">관리자 세션은 자동 예외</span>)
          </div>

          <div className="grid grid-cols-2 gap-2">
            <label className="flex flex-col gap-1 text-[0.7rem] text-muted">
              기준 시간 (초)
              <input
                type="number"
                value={rateLimit.windowSec}
                onChange={(e) =>
                  setRateLimit((prev) => ({
                    ...prev,
                    windowSec: parseInt(e.target.value, 10) || 60,
                  }))
                }
                className={`${COMPACT_INPUT_CLS} w-full`}
              />
            </label>
            <label className="flex flex-col gap-1 text-[0.7rem] text-muted">
              일반 허용 횟수 (회)
              <input
                type="number"
                value={rateLimit.maxRequests}
                onChange={(e) =>
                  setRateLimit((prev) => ({
                    ...prev,
                    maxRequests: parseInt(e.target.value, 10) || 120,
                  }))
                }
                className={`${COMPACT_INPUT_CLS} w-full`}
              />
            </label>
          </div>

          {/* Route Override Adder */}
          <div className="pt-2 border-t border-glass-border/60 flex flex-col gap-1.5">
            <div className="text-[0.7rem] text-muted font-semibold">
              특정 API 경로별 별도 제한 추가 (선택)
            </div>
            <div className="flex flex-wrap items-end gap-2">
              <label className="flex flex-col gap-1 text-[0.68rem] text-dim flex-1 min-w-[140px]">
                API 경로 접두사
                <input
                  type="text"
                  value={newOverridePath}
                  onChange={(e) => setNewOverridePath(e.target.value)}
                  placeholder="예: /prediction"
                  className={`${COMPACT_INPUT_CLS} w-full`}
                />
              </label>
              <label className="flex flex-col gap-1 text-[0.68rem] text-dim w-20">
                기준(초)
                <input
                  type="number"
                  value={newOverrideWindow}
                  onChange={(e) => setNewOverrideWindow(e.target.value)}
                  placeholder="60"
                  className={`${COMPACT_INPUT_CLS} w-full`}
                />
              </label>
              <label className="flex flex-col gap-1 text-[0.68rem] text-dim w-20">
                허용(회)
                <input
                  type="number"
                  value={newOverrideMax}
                  onChange={(e) => setNewOverrideMax(e.target.value)}
                  placeholder="30"
                  className={`${COMPACT_INPUT_CLS} w-full`}
                />
              </label>
              <button
                type="button"
                onClick={handleAddRouteOverride}
                className="px-3.5 h-9 rounded-lg bg-card hover:bg-surface-hover border border-glass-border text-xs font-semibold text-main cursor-pointer whitespace-nowrap shrink-0"
              >
                + 추가
              </button>
            </div>
          </div>

          {rateLimit.routeOverrides.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {rateLimit.routeOverrides.map((ov) => (
                <span
                  key={ov.pathPrefix}
                  className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-card border border-glass-border text-[0.7rem] text-main"
                >
                  <code>{ov.pathPrefix}</code> ({ov.maxRequests}/{ov.windowSec}
                  s)
                  <button
                    type="button"
                    onClick={() =>
                      setRateLimit((prev) => ({
                        ...prev,
                        routeOverrides: prev.routeOverrides.filter(
                          (x) => x.pathPrefix !== ov.pathPrefix,
                        ),
                      }))
                    }
                    className="bg-transparent border-none text-error cursor-pointer p-0 text-xs"
                  >
                    ✕
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={savingRateLimit}
              className="px-4 h-8 rounded-lg bg-primary-cyan text-white border-none text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {savingRateLimit ? '저장 중...' : 'Rate Limit 저장'}
            </button>
          </div>
        </form>
      </div>

      {/* Payment Mode Control (EVENT <-> LIVE) */}
      <div className="bg-surface border border-glass-border rounded-xl p-4 flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h4 className="m-0 text-sm font-bold text-main">
                결제 모드 제어 (PAYMENT_MODE)
              </h4>
              <span
                className={`px-2 py-0.5 rounded-full text-[0.68rem] font-extrabold ${
                  paymentMode.mode === 'LIVE'
                    ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/30'
                    : 'bg-amber-500/15 text-amber-500 border border-amber-500/30'
                }`}
              >
                {paymentMode.mode === 'LIVE'
                  ? 'LIVE (정식 결제)'
                  : 'EVENT (무료 체험 이벤트)'}
              </span>
            </div>
            <p className="m-0 text-[0.72rem] text-dim mt-1">
              EVENT 모드에서는 무료 체험 결제로 PREMIUM 기능을 제공하며, LIVE
              모드로 전환 시 이벤트 지급 HON 및 구독권이 자동으로 멱등
              회수됩니다.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={savingPaymentMode}
              onClick={async () => {
                const nextMode =
                  paymentMode.mode === 'EVENT' ? 'LIVE' : 'EVENT';
                const ok = await showConfirm({
                  title:
                    nextMode === 'LIVE'
                      ? '정식 결제(LIVE) 모드로 전환할까요?'
                      : '무료 체험 이벤트(EVENT) 모드로 전환할까요?',
                  message:
                    nextMode === 'LIVE'
                      ? 'LIVE 모드로 전환하면 이벤트 기간 중 지급된 모든 무료 체험 HON과 구독권이 자동으로 회수되며 대상 사용자에게 알림이 발송됩니다.'
                      : 'EVENT 모드로 전환하면 실제 청구 없이 무료 체험 결제 흐름으로 동작합니다.',
                });
                if (!ok) return;

                setSavingPaymentMode(true);
                try {
                  const res = await request<PaymentModeConfig>(
                    '/manager/site-control/payment-mode',
                    {
                      method: 'PUT',
                      body: JSON.stringify({ mode: nextMode }),
                    },
                  );
                  if (res.data) {
                    setPaymentMode(res.data);
                    const r = res.data.lastRevokeResult;
                    if (nextMode === 'LIVE' && r) {
                      showAlert(
                        'success',
                        `LIVE 모드 전환 완료 (회수: 구독 ${r.revokedSubscriptions}건, 유저 ${r.revokedUsers}명, HON ${r.revokedHonTotal}개)`,
                      );
                    } else {
                      showAlert(
                        'success',
                        `결제 모드가 ${nextMode} 모드로 변경되었습니다.`,
                      );
                    }
                  }
                } catch (err) {
                  showAlert(
                    'error',
                    err instanceof Error
                      ? err.message
                      : '결제 모드 변경에 실패했습니다.',
                  );
                } finally {
                  setSavingPaymentMode(false);
                }
              }}
              className={`px-4 h-9 rounded-lg border-none text-xs font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap ${
                paymentMode.mode === 'EVENT'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'bg-amber-500 text-slate-950'
              }`}
            >
              {savingPaymentMode
                ? '전환 중...'
                : paymentMode.mode === 'EVENT'
                  ? 'LIVE 모드로 전환 (자동 회수)'
                  : 'EVENT 모드로 되돌리기'}
            </button>

            <button
              type="button"
              disabled={revokingEventGrants}
              onClick={async () => {
                const ok = await showConfirm({
                  title: '이벤트 지급분 수동 회수',
                  message:
                    '현재 남아 있는 event-free- 체험 HON 및 구독권을 즉시 회수합니다. (이미 회수된 내역은 중복 차감되지 않습니다.)',
                });
                if (!ok) return;

                setRevokingEventGrants(true);
                try {
                  const res = await request<RevokeEventPaymentsResult>(
                    '/manager/payments/revoke-event-grants',
                    { method: 'POST' },
                  );
                  const r = res.data;
                  if (r) {
                    setPaymentMode((prev) => ({
                      ...prev,
                      lastRevokeResult: r,
                    }));
                    showAlert(
                      'success',
                      `회수 완료: 구독 ${r.revokedSubscriptions}건, 유저 ${r.revokedUsers}명, HON ${r.revokedHonTotal}개`,
                    );
                  }
                } catch (err) {
                  showAlert(
                    'error',
                    err instanceof Error
                      ? err.message
                      : '이벤트 지급분 회수에 실패했습니다.',
                  );
                } finally {
                  setRevokingEventGrants(false);
                }
              }}
              className="px-3 h-9 rounded-lg bg-card border border-glass-border text-xs font-semibold text-main cursor-pointer hover:bg-surface-hover disabled:opacity-50 whitespace-nowrap"
            >
              {revokingEventGrants ? '회수 중...' : '수동 회수'}
            </button>
          </div>
        </div>

        {(paymentMode.updatedAt || paymentMode.lastRevokeResult) && (
          <div className="px-3 py-2 rounded-lg bg-card/70 border border-glass-border text-[0.72rem] text-dim flex flex-wrap items-center justify-between gap-2">
            {paymentMode.lastRevokeResult ? (
              <span>
                최근 회수 결과: 구독{' '}
                <strong className="text-main">
                  {paymentMode.lastRevokeResult.revokedSubscriptions}건
                </strong>{' '}
                · 대상 유저{' '}
                <strong className="text-main">
                  {paymentMode.lastRevokeResult.revokedUsers}명
                </strong>{' '}
                · 회수 HON{' '}
                <strong className="text-primary-cyan">
                  {paymentMode.lastRevokeResult.revokedHonTotal.toLocaleString()}
                </strong>
              </span>
            ) : (
              <span>아직 실행된 자동 회수 이력이 없습니다.</span>
            )}
            {paymentMode.updatedAt && (
              <span>
                마지막 변경:{' '}
                {new Date(paymentMode.updatedAt).toLocaleString('ko-KR')}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Dynamic IP Block Management */}
      <div className="bg-surface border border-glass-border rounded-xl p-4 flex flex-col gap-3">
        <div>
          <h4 className="m-0 text-sm font-bold text-main">
            실시간 IP 차단 관리 ({blockedIps.length}건)
          </h4>
          <p className="m-0 text-[0.72rem] text-dim mt-0.5">
            악성 어뷰저 IP를 즉시 차단합니다. (관리자 경로 `/manager/*`는
            Lockout 방지를 위해 자동 예외)
          </p>
        </div>

        <form
          onSubmit={handleBlockIp}
          className="flex flex-wrap items-center gap-2"
        >
          <input
            type="text"
            value={ipInput}
            onChange={(e) => setIpInput(e.target.value)}
            placeholder="차단할 IP (예: 203.0.113.10)"
            className={`${COMPACT_INPUT_CLS} w-48 font-mono`}
          />
          <input
            type="text"
            value={ipReason}
            onChange={(e) => setIpReason(e.target.value)}
            placeholder="차단 사유"
            className={`${COMPACT_INPUT_CLS} flex-1 min-w-[160px]`}
          />
          <CustomSelect
            value={ipDurationHours}
            onChange={setIpDurationHours}
            options={IP_DURATION_OPTIONS}
            minWidth={96}
            buttonClassName="!h-9 !py-0 !px-3 !text-xs !rounded-lg"
          />
          <button
            type="submit"
            disabled={blockingIp}
            className="px-4 h-9 rounded-lg bg-error text-white border-none text-xs font-bold cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {blockingIp ? '차단 중...' : 'IP 차단 추가'}
          </button>
        </form>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs">
            <thead>
              <tr className="border-b border-glass-border text-muted">
                <th className="py-2 px-2 text-left">IP 주소</th>
                <th className="py-2 px-2 text-left">사유</th>
                <th className="py-2 px-2 text-left">만료 시각</th>
                <th className="py-2 px-2 text-right">해제</th>
              </tr>
            </thead>
            <tbody>
              {blockedIps.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-4 text-center text-dim">
                    현재 차단된 IP가 없습니다.
                  </td>
                </tr>
              ) : (
                blockedIps.map((item) => (
                  <tr key={item.id} className="border-b border-glass-border/50">
                    <td className="py-2 px-2 font-mono font-bold text-error">
                      {item.ip}
                    </td>
                    <td className="py-2 px-2 text-main">
                      {item.reason || '-'}
                    </td>
                    <td className="py-2 px-2 text-dim">
                      {item.expiresAt
                        ? new Date(item.expiresAt).toLocaleString('ko-KR')
                        : '영구'}
                    </td>
                    <td className="py-2 px-2 text-right">
                      <button
                        type="button"
                        onClick={() => handleUnblockIp(item)}
                        className="px-2.5 py-1 rounded bg-card hover:bg-surface-hover border border-glass-border text-xs text-main cursor-pointer"
                      >
                        해제
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
