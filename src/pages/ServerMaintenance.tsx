import { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext';
import { ThemeToggle } from '../components/ThemeToggle';
import { API_BASE_URL } from '../utils';

interface PublicMaintenanceInfo {
  enabled: boolean;
  message: string;
  endsAt: string | null;
}

export function ServerMaintenance() {
  const { isCheckingServer, retryServerConnection } = useApp();
  const [retryFeedback, setRetryFeedback] = useState<string | null>(null);
  const [maintenance, setMaintenance] = useState<PublicMaintenanceInfo | null>(
    null,
  );

  useEffect(() => {
    let cancelled = false;
    const fetchSiteStatus = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/site-status`);
        if (!res.ok) return;
        const json = await res.json();
        const raw = json?.data?.maintenance ?? json?.maintenance ?? null;
        if (!cancelled && raw && typeof raw.enabled === 'boolean') {
          setMaintenance(raw as PublicMaintenanceInfo);
        }
      } catch {
        // Server unreachable; keep default connection-delay copy
      }
    };
    void fetchSiteStatus();
    const timer = setInterval(() => void fetchSiteStatus(), 15_000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  const handleManualRetry = async () => {
    if (isCheckingServer) return;
    setRetryFeedback(null);
    const recovered = await retryServerConnection();
    if (!recovered) {
      setRetryFeedback(
        maintenance?.enabled
          ? '아직 서비스 점검이 진행 중입니다. 점검이 끝나면 자동으로 복구됩니다.'
          : '아직 서버와 연결할 수 없습니다. 잠시 후 자동으로 다시 확인합니다.',
      );
    }
  };

  return (
    <div className="flex min-h-dvh w-full items-center justify-center px-4 py-8">
      <div className="w-full max-w-[540px] text-center">
        {/* Theme Toggle */}
        <div className="fixed top-6 right-6 z-20">
          <ThemeToggle className="h-10 w-10" />
        </div>

        <div className="glass-card allowed-dashboard relative overflow-hidden">
          {/* Ambient background pulse */}
          <div
            className="
            pointer-events-none absolute -top-1/2 -left-1/2 z-0 h-[200%]
            w-[200%]
            bg-[radial-gradient(circle,var(--primary-cyan-glow)_0%,transparent_60%)]
            opacity-40
          "
          />

          <div className="relative z-10">
            {/* Server Maintenance Icon */}
            <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-cyan/15 text-primary-cyan">
              <svg
                className="h-7 w-7 animate-pulse"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="2" y="2" width="20" height="8" rx="2" ry="2" />
                <rect x="2" y="14" width="20" height="8" rx="2" ry="2" />
                <line x1="6" y1="6" x2="6.01" y2="6" />
                <line x1="6" y1="18" x2="6.01" y2="18" />
              </svg>
            </div>

            <span className="logo-glow block text-[2.5rem]">Hactto</span>

            <h1 className="access-title mt-4 text-main">
              {maintenance?.enabled
                ? '서비스 점검 안내'
                : '서버 점검 및 연결 지연 안내'}
            </h1>

            {maintenance?.enabled ? (
              <div className="mx-auto mt-5 mb-6 max-w-[480px] flex flex-col gap-3">
                <p className="access-desc m-0 leading-relaxed text-main whitespace-pre-line font-medium">
                  {maintenance.message}
                </p>
                {maintenance.endsAt && (
                  <div className="inline-flex items-center justify-center gap-1.5 mx-auto px-3.5 py-1.5 rounded-full bg-amber-500/15 border border-amber-500/35 text-amber-300 text-xs font-bold">
                    <span>점검 종료 예정:</span>
                    <span>
                      {new Date(maintenance.endsAt).toLocaleString('ko-KR', {
                        year: 'numeric',
                        month: '2-digit',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <p className="access-desc mx-auto mt-5 mb-6 max-w-[480px] leading-relaxed text-muted">
                현재 트래픽 급증 또는 시스템 점검으로 인해
                <br />
                일시적으로 서버와 연결할 수 없습니다.
                <br />
                신속하게 서비스를 복구 중이오니 잠시만 기다려 주세요.
              </p>
            )}

            {/* Auto-Recovery Status Box */}
            <div
              className="
              feature-item mb-5 rounded-xl border border-primary-cyan/20
              bg-primary-cyan/5 p-5 text-left
            "
            >
              <div className="mb-2 flex items-center gap-2.5 font-semibold text-primary-cyan">
                <span
                  className="
                  inline-block h-2 w-2 animate-pulse rounded-full
                  bg-primary-cyan shadow-[0_0_8px_var(--primary-cyan)]
                "
                />
                실시간 서버 상태 감지 중
              </div>
              <div className="feature-desc text-[0.9rem] text-muted">
                서버가 정상화되는 즉시 페이지 새로고침 없이 원래 화면으로 자동
                전환됩니다.
                <br />
                브라우저 창을 닫지 마시고 잠시만 기다려 주세요.
              </div>
            </div>

            {/* Manual Retry Action */}
            <div className="flex flex-col items-center gap-3">
              <button
                type="button"
                onClick={handleManualRetry}
                disabled={isCheckingServer}
                className="
                inline-flex w-full items-center justify-center gap-2.5
                rounded-xl bg-primary-cyan px-6 py-3.5 text-[0.95rem] font-bold
                text-white shadow-[0_4px_16px_var(--primary-cyan-glow)]
                transition-all duration-200
                hover:brightness-110
                disabled:cursor-not-allowed disabled:opacity-60
              "
              >
                <svg
                  className={`h-4 w-4 ${isCheckingServer ? 'animate-spin' : ''}`}
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
                </svg>
                {isCheckingServer
                  ? '서버 상태 확인 중...'
                  : '지금 다시 연결 시도'}
              </button>

              {retryFeedback && (
                <p className="text-[0.85rem] font-medium text-dim">
                  {retryFeedback}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ServerMaintenance;
