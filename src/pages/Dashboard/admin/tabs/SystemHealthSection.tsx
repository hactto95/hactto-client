import { useCallback, useEffect, useState } from 'react';
import type { SchedulerJobItem, SystemHealthData } from '../types';
import { useAdminApi } from '../hooks/useAdminApi';

export function SystemHealthSection() {
  const { request } = useAdminApi();
  const [health, setHealth] = useState<SystemHealthData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const healthRes = await request<SystemHealthData>(
        '/manager/system/health',
      );
      setHealth(healthRes.data);
    } catch {
      // Handled gracefully
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const healthRes = await request<SystemHealthData>(
          '/manager/system/health',
        );
        if (!cancelled) {
          setHealth(healthRes.data);
        }
      } catch {
        // Handled gracefully
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [request]);

  return (
    <div className="flex flex-col gap-4 text-left shrink-0">
      <div className="flex items-center justify-between">
        <div>
          <h4 className="m-0 text-sm font-bold text-primary-cyan">
            인프라 헬스체크
          </h4>
          <p className="m-0 text-xs text-dim mt-0.5">
            MariaDB · Redis · Socket.IO 연결 상태 및 런타임 현황
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="px-3 py-1 rounded-lg bg-surface hover:bg-surface-hover border border-glass-border text-xs text-main cursor-pointer"
        >
          {loading ? '점검 중...' : '헬스 새로고침'}
        </button>
      </div>

      {health && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-surface border border-glass-border rounded-xl p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted">MariaDB</span>
              <span
                className={`text-[0.7rem] font-bold px-2 py-0.5 rounded-full ${
                  health.database.status === 'UP'
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-error/20 text-error'
                }`}
              >
                {health.database.status}
              </span>
            </div>
            <div className="text-base font-extrabold text-main mt-1">
              {health.database.latencyMs} ms
            </div>
          </div>

          <div className="bg-surface border border-glass-border rounded-xl p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted">Redis</span>
              <span
                className={`text-[0.7rem] font-bold px-2 py-0.5 rounded-full ${
                  health.redis.status === 'UP'
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'bg-error/20 text-error'
                }`}
              >
                {health.redis.status}
              </span>
            </div>
            <div className="text-base font-extrabold text-main mt-1">
              {health.redis.latencyMs} ms
              <span className="text-xs font-normal text-dim ml-2">
                ({health.redis.usedMemory})
              </span>
            </div>
          </div>

          <div className="bg-surface border border-glass-border rounded-xl p-3.5">
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted">Socket.IO / Runtime</span>
              <span className="text-[0.7rem] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300">
                UP
              </span>
            </div>
            <div className="text-base font-extrabold text-main mt-1">
              {health.socket.connectedSockets} 소켓
              <span className="text-xs font-normal text-dim ml-2">
                ({health.runtime.nodeVersion})
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export function SystemSchedulersSection() {
  const { request } = useAdminApi();
  const [jobs, setJobs] = useState<SchedulerJobItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const schedRes = await request<{
        total: number;
        jobs: SchedulerJobItem[];
      }>('/manager/system/schedulers');
      setJobs(schedRes.data?.jobs ?? []);
    } catch {
      // Handled gracefully
    } finally {
      setLoading(false);
    }
  }, [request]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const schedRes = await request<{
          total: number;
          jobs: SchedulerJobItem[];
        }>('/manager/system/schedulers');
        if (!cancelled) {
          setJobs(schedRes.data?.jobs ?? []);
        }
      } catch {
        // Handled gracefully
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [request]);

  return (
    <div className="bg-surface border border-glass-border rounded-xl overflow-hidden text-left shrink-0">
      <div className="flex items-center justify-between px-3.5 py-2.5 border-b border-glass-border">
        <span className="text-xs font-bold text-main">
          등록된 Cron 배치 스케줄러 ({jobs.length}개)
        </span>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="px-2.5 py-1 rounded-md bg-card hover:bg-surface-hover border border-glass-border text-[0.72rem] text-main cursor-pointer"
        >
          {loading ? '조회 중...' : '새로고침'}
        </button>
      </div>
      <div className="overflow-x-auto max-h-[360px] overflow-y-auto">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="border-b border-glass-border bg-card/50 text-muted">
              <th className="py-2 px-3 text-left">작업명</th>
              <th className="py-2 px-2 text-left">Cron 표현식</th>
              <th className="py-2 px-2 text-left">다음 실행 예정</th>
              <th className="py-2 px-2 text-left">최근 실행</th>
            </tr>
          </thead>
          <tbody>
            {jobs.length === 0 ? (
              <tr>
                <td colSpan={4} className="py-6 text-center text-dim">
                  등록된 스케줄러 정보가 없습니다.
                </td>
              </tr>
            ) : (
              jobs.map((job) => (
                <tr key={job.name} className="border-b border-glass-border/50">
                  <td className="py-2 px-3 font-mono text-main">{job.name}</td>
                  <td className="py-2 px-2 font-mono text-dim">
                    {job.cronTime}
                  </td>
                  <td className="py-2 px-2 text-primary-cyan whitespace-nowrap">
                    {job.nextDate
                      ? new Date(job.nextDate).toLocaleString('ko-KR')
                      : '-'}
                  </td>
                  <td className="py-2 px-2 text-dim whitespace-nowrap">
                    {job.lastDate
                      ? new Date(job.lastDate).toLocaleString('ko-KR')
                      : '대기 중'}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
