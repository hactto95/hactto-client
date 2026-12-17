/* eslint-disable */
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
} from 'react';
import type { ReactNode } from 'react';
import type { AlertState, SubscriptionStatus, LotteryBallStat } from '../types';
import {
  ConfirmDialog,
  type ConfirmDialogOptions,
} from '../components/ConfirmDialog';
import { API_BASE_URL, fetchAndCacheAlgorithms } from '../utils';
import { DEFAULT_AD_SLOT_FLAGS, type AdSlotFlags } from '../config/adSlots';
import { isTokenExpired, refreshAccessToken, useAuth } from './AuthContext';

// Google Crawler Bot Detection to bypass access blocking
const isGoogleBot =
  typeof navigator !== 'undefined' &&
  /googlebot|mediapartners-google|adsbot-google/i.test(navigator.userAgent);

const SERVER_DOWN_STATUS_CODES = new Set([502, 503, 504]);
const DEFAULT_API_TIMEOUT_MS = 10000;
const HEALTH_CHECK_TIMEOUT_MS = 5000;
const HEALTH_CHECK_COOLDOWN_MS = 5000;
const CONSECUTIVE_FAILURE_THRESHOLD = 3;

const isClientOffline = (): boolean =>
  typeof navigator !== 'undefined' && navigator.onLine === false;

const LONG_RUNNING_ENDPOINT_PATTERNS = [
  '/shorts',
  '/upload',
  '/ai-posts/generate',
  '/winning-numbers/fetch',
  '/winning-numbers/shops/fetch',
  '/analysis/analyze',
  '/algorithms/fetch',
  '/generate',
  '/personal-analysis',
  '/analyze-lotto',
  '/payments/confirm',
  '/upgrade',
  '/manager/chat/ai/',
  '/manager/chat/purge/run',
];

const shouldBypassDefaultTimeout = (
  urlString: string,
  init?: RequestInit,
): boolean => {
  if (init?.body instanceof FormData) return true;
  const normalizedUrl = urlString.toLowerCase();
  return LONG_RUNNING_ENDPOINT_PATTERNS.some((pattern) =>
    normalizedUrl.includes(pattern),
  );
};

interface AppContextType {
  loading: boolean;
  allowed: boolean | null;
  pending: boolean;
  clientIp: string;
  isAdminMode: boolean;
  setIsAdminMode: (val: boolean) => void;
  showAdminModal: boolean;
  setShowAdminModal: (val: boolean) => void;
  adminKey: string;
  setAdminKey: (val: string) => void;
  adminError: string;
  setAdminError: (val: string) => void;
  alert: AlertState | null;
  setAlert: (alert: AlertState | null) => void;
  showAlert: (type: 'success' | 'error', text: string) => void;
  showConfirm: (options: ConfirmDialogOptions | string) => Promise<boolean>;
  submitting: boolean;
  setSubmitting: (val: boolean) => void;
  checkIpStatus: (silent?: boolean) => Promise<void>;
  handleMasterKeySubmit: (key: string) => Promise<boolean>;
  loadAdminData: (key: string) => Promise<{
    pendingIps: string[];
    allowedIps: string[];
    masterKeys: string[];
  }>;
  handleAdminLogout: () => void;
  appendAuth: (url: string) => string;
  hasUnsavedWeights: boolean;
  setHasUnsavedWeights: (val: boolean) => void;
  isDrawingInProgress: boolean;
  setIsDrawingInProgress: (val: boolean) => void;
  showUnsavedModal: boolean;
  setShowUnsavedModal: (val: boolean) => void;
  unsavedActionTarget: (() => void) | null;
  setUnsavedActionTarget: (val: (() => void) | null) => void;
  isSystemAnalyzing: boolean;
  setIsSystemAnalyzing: (val: boolean) => void;
  systemAnalysisProgress: {
    progress: number;
    message: string;
    estimatedCompletionTime?: string;
  } | null;
  freeHon: number;
  paidHon: number;
  subscription: SubscriptionStatus | null;
  nickname: string | null;
  setNickname: (name: string | null) => void;
  isBlockedUser: boolean;
  setIsBlockedUser: (val: boolean) => void;
  blockedUserId: string;
  ballStatsList: LotteryBallStat[];
  ballStatsMap: Record<number, LotteryBallStat>;
  refreshBallStats: () => Promise<void>;
  isServerDown: boolean;
  setIsServerDown: (val: boolean) => void;
  isCheckingServer: boolean;
  recoveryKey: number;
  retryServerConnection: () => Promise<boolean>;
  adSlotFlags: AdSlotFlags;
  refreshAdSlotFlags: () => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [loading, setLoading] = useState<boolean>(true);
  const [isSystemAnalyzing, setIsSystemAnalyzing] = useState<boolean>(false);
  const [systemAnalysisProgress, setSystemAnalysisProgress] = useState<{
    progress: number;
    message: string;
    estimatedCompletionTime?: string;
  } | null>(null);
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [pending, setPending] = useState<boolean>(false);
  const [clientIp, setClientIp] = useState<string>('');

  // Unsaved weights warning states
  const [hasUnsavedWeights, setHasUnsavedWeights] = useState<boolean>(false);
  const [isDrawingInProgress, setIsDrawingInProgress] =
    useState<boolean>(false);
  const [showUnsavedModal, setShowUnsavedModal] = useState<boolean>(false);
  const [unsavedActionTarget, setUnsavedActionTarget] = useState<
    (() => void) | null
  >(null);

  // Admin states
  const [isAdminMode, setIsAdminMode] = useState<boolean>(false);
  const [showAdminModal, setShowAdminModal] = useState<boolean>(false);
  const [adminKey, setAdminKey] = useState<string>('');
  const [adminError, setAdminError] = useState<string>('');

  // UI state
  const [alert, setAlert] = useState<AlertState | null>(null);
  const [confirmState, setConfirmState] = useState<
    (ConfirmDialogOptions & { isOpen: boolean }) | null
  >(null);
  const confirmResolverRef = useRef<((result: boolean) => void) | null>(null);

  const showConfirm = useCallback(
    (options: ConfirmDialogOptions | string): Promise<boolean> => {
      const normalized: ConfirmDialogOptions =
        typeof options === 'string' ? { message: options } : options;
      return new Promise<boolean>((resolve) => {
        confirmResolverRef.current = resolve;
        setConfirmState({ ...normalized, isOpen: true });
      });
    },
    [],
  );

  const handleConfirmResolve = useCallback((result: boolean) => {
    setConfirmState(null);
    const resolver = confirmResolverRef.current;
    confirmResolverRef.current = null;
    resolver?.(result);
  }, []);
  const [submitting, setSubmitting] = useState<boolean>(false);

  // HON / Billing status states
  const [freeHon, setFreeHon] = useState<number>(0);
  const [paidHon, setPaidHon] = useState<number>(0);
  const [subscription, setSubscription] = useState<SubscriptionStatus | null>(
    null,
  );
  const [nickname, setNickname] = useState<string | null>(null);
  const [isBlockedUser, setIsBlockedUser] = useState<boolean>(false);
  const [blockedUserId, setBlockedUserId] = useState<string>('');
  const [ballStatsList, setBallStatsList] = useState<LotteryBallStat[]>([]);
  const [ballStatsMap, setBallStatsMap] = useState<
    Record<number, LotteryBallStat>
  >({});
  const [adSlotFlags, setAdSlotFlags] = useState<AdSlotFlags>(() => ({
    ...DEFAULT_AD_SLOT_FLAGS,
  }));

  const refreshAdSlotFlags = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/system/status/ad-slots`);
      if (res.ok) {
        const json = await res.json();
        const data = json.data || json;
        if (data && typeof data === 'object') {
          setAdSlotFlags({ ...DEFAULT_AD_SLOT_FLAGS, ...data });
        }
      }
    } catch {
      // Keep default ad slot flags on network error
    }
  }, []);

  useEffect(() => {
    void refreshAdSlotFlags();
  }, [refreshAdSlotFlags]);

  // Server Down / Maintenance detection & auto-recovery states
  const [isServerDown, setIsServerDown] = useState<boolean>(false);
  const [isCheckingServer, setIsCheckingServer] = useState<boolean>(false);
  const [recoveryKey, setRecoveryKey] = useState<number>(0);

  const isServerDownRef = useRef<boolean>(false);
  const recoveryEpochRef = useRef<number>(0);
  const consecutiveFailuresRef = useRef<number>(0);
  const verificationPromiseRef = useRef<Promise<boolean> | null>(null);
  const lastHealthCheckTimeRef = useRef<number>(0);
  const lastHealthCheckResultRef = useRef<boolean>(true);
  const originalFetchRef = useRef<typeof window.fetch | null>(null);

  useEffect(() => {
    isServerDownRef.current = isServerDown;
  }, [isServerDown]);

  const markServerDown = useCallback(() => {
    if (isGoogleBot || isClientOffline()) return;
    if (!isServerDownRef.current) {
      isServerDownRef.current = true;
      setIsServerDown(true);
      setLoading(false);
    }
  }, []);

  const performDirectHealthCheck = useCallback(
    async (bypassCooldown = false): Promise<boolean> => {
      if (isGoogleBot) return true;
      if (isClientOffline()) return false;

      if (verificationPromiseRef.current) {
        return verificationPromiseRef.current;
      }

      const now = Date.now();
      if (
        !bypassCooldown &&
        now - lastHealthCheckTimeRef.current < HEALTH_CHECK_COOLDOWN_MS
      ) {
        return lastHealthCheckResultRef.current;
      }

      const fetchFn = originalFetchRef.current || window.fetch.bind(window);
      const promise = (async () => {
        const controller = new AbortController();
        const timer = setTimeout(
          () => controller.abort(),
          HEALTH_CHECK_TIMEOUT_MS,
        );
        try {
          const res = await fetchFn(`${API_BASE_URL}/system/status`, {
            method: 'GET',
            signal: controller.signal,
            cache: 'no-store',
          });
          clearTimeout(timer);

          if (SERVER_DOWN_STATUS_CODES.has(res.status)) {
            lastHealthCheckTimeRef.current = Date.now();
            lastHealthCheckResultRef.current = false;
            return false;
          }

          if (res.ok) {
            try {
              const data = await res.json();
              const result = data.data || data;
              setIsSystemAnalyzing(!!result.inProgress);
              if (result.inProgress) {
                setSystemAnalysisProgress({
                  progress: result.progress || 0,
                  message: result.message || '',
                  estimatedCompletionTime: result.estimatedCompletionTime,
                });
              } else {
                setSystemAnalysisProgress(null);
              }
            } catch {
              // Ignore body parse issues if status is 200
            }
          }

          lastHealthCheckTimeRef.current = Date.now();
          lastHealthCheckResultRef.current = true;
          return true;
        } catch {
          clearTimeout(timer);
          lastHealthCheckTimeRef.current = Date.now();
          lastHealthCheckResultRef.current = false;
          return false;
        } finally {
          verificationPromiseRef.current = null;
        }
      })();

      verificationPromiseRef.current = promise;
      return promise;
    },
    [],
  );

  const refreshBallStats = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/winning-numbers/lottery-balls`);
      if (res.ok) {
        const data = await res.json();
        const list = (data.data || data || []) as LotteryBallStat[];
        if (Array.isArray(list)) {
          setBallStatsList(list);
          const map: Record<number, LotteryBallStat> = {};
          list.forEach((item) => {
            if (item && typeof item.ball === 'number') {
              map[item.ball] = item;
            }
          });
          setBallStatsMap(map);
        }
      }
    } catch (err) {
      console.error('Failed to fetch lottery ball stats:', err);
    }
  }, []);

  useEffect(() => {
    refreshBallStats();
  }, [refreshBallStats]);

  // Show auto-dismiss alerts
  const showAlert = useCallback((type: 'success' | 'error', text: string) => {
    setAlert({ type, text });
    setTimeout(() => {
      setAlert((prev) => (prev?.text === text ? null : prev));
    }, 6000);
  }, []);

  // Helper to append Master Key if present (No-op now since headers handle auth)
  const appendAuth = useCallback((url: string) => {
    return url;
  }, []);

  // Global Fetch Interceptor to inject x-visitor-id and x-master-key headers + detect server down
  useEffect(() => {
    const originalFetch = window.fetch.bind(window);
    originalFetchRef.current = originalFetch;

    window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
      let urlString = '';
      if (typeof input === 'string') {
        urlString = input;
      } else if (input instanceof URL) {
        urlString = input.href;
      } else if (input && typeof input === 'object' && 'url' in input) {
        urlString = (input as Request).url;
      }

      const isInternalApi =
        urlString.startsWith(API_BASE_URL) ||
        !/^(?:https?:)?\/\//i.test(urlString);

      if (!isInternalApi) {
        return originalFetch(input, init);
      }

      const requestEpoch = recoveryEpochRef.current;
      const isHealthCheckEndpoint = urlString.includes('/system/status');

      const mk = sessionStorage.getItem('mk') || localStorage.getItem('mk');
      let token = localStorage.getItem('accessToken');
      if (
        token &&
        isTokenExpired(token) &&
        !urlString.includes('/auth/login') &&
        !urlString.includes('/auth/refresh')
      ) {
        token = await refreshAccessToken();
      }

      const newInit: RequestInit = { ...init };
      const headers = new Headers(init?.headers);

      if (mk) {
        headers.set('x-master-key', mk);
      }
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      } else if (headers.has('Authorization')) {
        headers.delete('Authorization');
      }

      newInit.headers = headers;

      const callerSignal =
        init?.signal ||
        (input && typeof input === 'object' && 'signal' in input
          ? (input as Request).signal
          : undefined);

      let didTimeout = false;
      let timeoutId: ReturnType<typeof setTimeout> | null = null;
      const timeoutController = new AbortController();
      let onCallerAbort: (() => void) | null = null;

      if (!shouldBypassDefaultTimeout(urlString, init)) {
        timeoutId = setTimeout(() => {
          didTimeout = true;
          timeoutController.abort();
        }, DEFAULT_API_TIMEOUT_MS);

        if (callerSignal) {
          if (callerSignal.aborted) {
            timeoutController.abort();
          } else if (typeof AbortSignal.any === 'function') {
            newInit.signal = AbortSignal.any([
              callerSignal,
              timeoutController.signal,
            ]);
          } else {
            onCallerAbort = () => timeoutController.abort();
            callerSignal.addEventListener('abort', onCallerAbort, {
              once: true,
            });
            newInit.signal = timeoutController.signal;
          }
        } else {
          newInit.signal = timeoutController.signal;
        }
      }

      const cleanupTimeout = () => {
        if (timeoutId) {
          clearTimeout(timeoutId);
          timeoutId = null;
        }
        if (callerSignal && onCallerAbort) {
          callerSignal.removeEventListener('abort', onCallerAbort);
        }
      };

      const handlePotentialServerFailure = async (forceImmediate = false) => {
        if (isGoogleBot || isClientOffline()) return;
        if (requestEpoch !== recoveryEpochRef.current) return;

        consecutiveFailuresRef.current += 1;

        if (
          forceImmediate ||
          isHealthCheckEndpoint ||
          urlString.includes('/check-ip') ||
          consecutiveFailuresRef.current >= CONSECUTIVE_FAILURE_THRESHOLD
        ) {
          markServerDown();
          return;
        }

        const isAlive = await performDirectHealthCheck(false);
        if (!isAlive && requestEpoch === recoveryEpochRef.current) {
          markServerDown();
        }
      };

      let response: Response;
      try {
        response = await originalFetch(input, newInit);
      } catch (err) {
        cleanupTimeout();

        // Ignore caller-initiated aborts (e.g. component unmount / navigation)
        if (callerSignal?.aborted && !didTimeout) {
          throw err;
        }

        await handlePotentialServerFailure(false);
        throw err;
      }

      cleanupTimeout();

      if (SERVER_DOWN_STATUS_CODES.has(response.status)) {
        await handlePotentialServerFailure(false);
        return response;
      }

      // Healthy response from backend resets consecutive failure counter
      consecutiveFailuresRef.current = 0;

      if (
        response.status === 401 &&
        token &&
        !urlString.includes('/auth/login') &&
        !urlString.includes('/auth/refresh')
      ) {
        const newToken = await refreshAccessToken();
        if (newToken) {
          headers.set('Authorization', `Bearer ${newToken}`);
          newInit.headers = headers;
          response = await originalFetch(input, newInit);
        }
      }

      if (response.status === 403) {
        try {
          const clone = response.clone();
          const errData = await clone.json();
          if (
            errData.message === '차단된 사용자입니다.' ||
            errData.message?.includes('차단된')
          ) {
            if (!isGoogleBot) {
              setIsBlockedUser(true);
            }
            if (errData.ip) setClientIp(errData.ip);
            if (errData.userId) setBlockedUserId(errData.userId);
          }
        } catch {
          // Ignore
        }
      }

      return response;
    };

    return () => {
      window.fetch = originalFetch;
    };
  }, [markServerDown, performDirectHealthCheck]);

  const checkIpStatus = useCallback(
    async (silent = false) => {
      try {
        await Promise.resolve();
        if (!silent) setLoading(true);

        // Bypass IP block fetch for Google Crawler bots
        if (isGoogleBot) {
          setIsBlockedUser(false);
          setAllowed(true);
          setLoading(false);
          return;
        }

        const savedMk = localStorage.getItem('mk');
        let token = localStorage.getItem('accessToken');
        if (token && isTokenExpired(token)) {
          token = await refreshAccessToken();
        }
        const authHeaders: HeadersInit | undefined = token
          ? { Authorization: `Bearer ${token}` }
          : undefined;

        // If a Master Key is saved locally, verify it
        if (savedMk) {
          const adminRes = await fetch(
            `${API_BASE_URL}/check-ip?mk=${encodeURIComponent(savedMk)}`,
            { headers: authHeaders },
          );
          const adminData = await adminRes.json();
          const adminResult = adminData.data || adminData;

          if (adminRes.ok && adminResult.allowed) {
            const fHon = adminResult.hon?.freeBalance || 0;
            const pHon = adminResult.hon?.paidBalance || 0;
            setFreeHon(fHon);
            setPaidHon(pHon);
            setSubscription(adminResult.subscription || null);
            setAllowed(true);
            setPending(false);
            setClientIp(adminResult.ip || 'unknown');
            setIsBlockedUser(false);
            setLoading(false);
            return;
          } else {
            localStorage.removeItem('mk');
          }
        }

        // Default IP check (always allowed now)
        const res = await fetch(`${API_BASE_URL}/check-ip`, {
          credentials: 'include',
          headers: authHeaders,
        });

        if (!res.ok) {
          if (res.status === 403) {
            try {
              const errData = await res.json();
              if (
                errData.message === '차단된 사용자입니다.' ||
                errData.message?.includes('차단된')
              ) {
                setIsBlockedUser(true);
                if (errData.ip) setClientIp(errData.ip);
                if (errData.userId) setBlockedUserId(errData.userId);
                setLoading(false);
                return;
              }
            } catch {
              // Ignore
            }
          }
          throw new Error('IP 상태를 조회하는 중 오류가 발생했습니다.');
        }

        const data = await res.json();
        const result = data.data || data;

        const fHon = result.hon?.freeBalance || 0;
        const pHon = result.hon?.paidBalance || 0;
        setFreeHon(fHon);
        setPaidHon(pHon);
        setSubscription(result.subscription || null);
        setAllowed(true);
        setPending(false);
        setIsBlockedUser(false);
        setBlockedUserId('');
        if (result.ip) setClientIp(result.ip);
      } catch (err: unknown) {
        console.error(err);
        setAllowed(true);
        setPending(false);
        setClientIp('알 수 없음');
        if (!isServerDownRef.current) {
          const error = err as Error;
          showAlert('error', error.message || '서버 연결에 실패했습니다.');
        }
      } finally {
        setLoading(false);
      }
    },
    [showAlert],
  );

  const retryServerConnection = useCallback(async (): Promise<boolean> => {
    if (isClientOffline()) return false;
    setIsCheckingServer(true);
    const startTime = Date.now();
    try {
      const isAlive = await performDirectHealthCheck(true);
      const elapsed = Date.now() - startTime;
      if (elapsed < 600) {
        await new Promise((resolve) => setTimeout(resolve, 600 - elapsed));
      }

      if (isAlive) {
        recoveryEpochRef.current += 1;
        consecutiveFailuresRef.current = 0;
        isServerDownRef.current = false;
        setIsServerDown(false);
        setRecoveryKey((prev) => prev + 1);
        void checkIpStatus(true);
        void refreshBallStats();
        void fetchAndCacheAlgorithms();
        return true;
      }
      return false;
    } finally {
      setIsCheckingServer(false);
    }
  }, [checkIpStatus, performDirectHealthCheck, refreshBallStats]);

  // Background jittered auto-recovery polling while isServerDown === true
  useEffect(() => {
    if (!isServerDown) return;

    let timerId: ReturnType<typeof setTimeout> | null = null;
    let isCancelled = false;

    const scheduleNextPoll = () => {
      if (isCancelled) return;
      const jitteredDelay = 10000 + Math.floor(Math.random() * 5000);
      timerId = setTimeout(async () => {
        if (isCancelled) return;
        if (typeof document === 'undefined' || !document.hidden) {
          const recovered = await retryServerConnection();
          if (recovered || isCancelled) return;
        }
        scheduleNextPoll();
      }, jitteredDelay);
    };

    scheduleNextPoll();

    const handleVisibilityOrFocus = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      void retryServerConnection();
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      isCancelled = true;
      if (timerId) clearTimeout(timerId);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [isServerDown, retryServerConnection]);

  // Register/Verify Master Key
  const handleMasterKeySubmit = useCallback(
    async (key: string): Promise<boolean> => {
      if (!key.trim()) {
        showAlert('error', 'Master key를 입력해주세요.');
        return false;
      }

      try {
        setSubmitting(true);
        setAlert(null);

        const res = await fetch(
          `${API_BASE_URL}/check-ip?mk=${encodeURIComponent(key)}`,
        );
        const data = await res.json();
        const result = data.data || data;

        if (!res.ok || !result.allowed) {
          throw new Error(
            '올바르지 않은 Master key이거나 인증에 실패했습니다.',
          );
        }

        localStorage.setItem('mk', key);
        showAlert(
          'success',
          'Master key 인증 성공! 플랫폼 접근 권한이 부여되었습니다.',
        );

        // Reload states
        await checkIpStatus();
        return true;
      } catch (err: unknown) {
        console.error(err);
        const error = err as Error;
        showAlert(
          'error',
          error.message || 'Master key 검증 중 오류가 발생했습니다.',
        );
        return false;
      } finally {
        setSubmitting(false);
      }
    },
    [checkIpStatus, showAlert],
  );

  // Load administrative data from Redis (Simplifying to only verify Master Key)
  const loadAdminData = useCallback(async (key: string) => {
    try {
      setAdminError('');

      const res = await fetch(
        `${API_BASE_URL}/check-ip?mk=${encodeURIComponent(key)}`,
      );
      if (!res.ok) throw new Error('마스터키 인증 실패');
      const data = await res.json();
      const result = data.data || data;

      if (!result.allowed) {
        throw new Error('올바르지 않은 마스터키입니다.');
      }

      sessionStorage.setItem('mk', key);
      setIsAdminMode(true);
      setIsBlockedUser(false);

      return {
        pendingIps: [],
        allowedIps: [],
        masterKeys: [],
      };
    } catch (err: unknown) {
      console.error(err);
      const errMsg = '관리자 키 인증 실패 또는 데이터를 불러오지 못했습니다.';
      setAdminError(errMsg);
      sessionStorage.removeItem('mk');
      setIsAdminMode(false);
      throw err;
    }
  }, []);

  // Logout from Admin
  const handleAdminLogout = useCallback(() => {
    sessionStorage.removeItem('mk');
    setIsAdminMode(false);
    setAdminKey('');
    checkIpStatus();
  }, [checkIpStatus]);

  useEffect(() => {
    checkIpStatus();
    fetchAndCacheAlgorithms();

    const savedKey = sessionStorage.getItem('mk');
    if (savedKey) {
      setIsAdminMode(true);
      loadAdminData(savedKey).catch(() => {});
    }
  }, [checkIpStatus, loadAdminData]);

  useEffect(() => {
    checkIpStatus(true);
  }, [user?.id, checkIpStatus]);

  // Handle system status check (REST) & real-time updates (WebSocket)
  useEffect(() => {
    if (isBlockedUser) return;

    let socket: import('socket.io-client').Socket | null = null;

    const checkSystemStatus = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/system/status`);
        if (res.ok) {
          const data = await res.json();
          const result = data.data || data;
          setIsSystemAnalyzing(!!result.inProgress);
          if (result.inProgress) {
            setSystemAnalysisProgress({
              progress: result.progress || 0,
              message: result.message || '',
              estimatedCompletionTime: result.estimatedCompletionTime,
            });
          } else {
            setSystemAnalysisProgress(null);
          }
        }
      } catch (err) {
        console.error('시스템 상태 조회 실패:', err);
      }
    };

    const connectWebSocket = async () => {
      if (socket) {
        socket.disconnect();
      }

      // dynamically import socket.io-client so we don't break SSR or bundle unnecessarily if possible,
      // though top level import is fine too. Let's do dynamic import to be safe if it's not imported at top.
      const { io } = await import('socket.io-client');

      const url = new URL(API_BASE_URL);
      socket = io(url.origin, {
        reconnection: true,
        reconnectionDelay: 5000,
        reconnectionDelayMax: 10000,
        transports: ['websocket'], // Force websocket
      });

      socket.on('connect', () => {
        if (isServerDownRef.current) {
          void retryServerConnection();
        }
      });

      socket.on('system-status', (data) => {
        try {
          if (isServerDownRef.current) {
            void retryServerConnection();
          }
          setIsSystemAnalyzing(!!data.inProgress);
          if (data.inProgress) {
            setSystemAnalysisProgress({
              progress: data.progress || 0,
              message: data.message || '',
              estimatedCompletionTime: data.estimatedCompletionTime,
            });
          } else {
            setSystemAnalysisProgress(null);
          }
        } catch (err) {
          console.error('시스템 상태 WebSocket 처리 실패:', err);
        }
      });

      socket.on('connect_error', (err) => {
        console.error('시스템 상태 WebSocket 연결 에러:', err);
        if (!isServerDownRef.current && !isClientOffline()) {
          void performDirectHealthCheck(false).then((isAlive) => {
            if (!isAlive) {
              markServerDown();
            }
          });
        }
      });

      socket.on('disconnect', (reason) => {
        if (
          reason !== 'io client disconnect' &&
          !isServerDownRef.current &&
          !isClientOffline()
        ) {
          void performDirectHealthCheck(false).then((isAlive) => {
            if (!isAlive) {
              markServerDown();
            }
          });
        }
      });
    };

    checkSystemStatus();
    connectWebSocket();

    // Re-check on window focus for extra robustness
    const handleFocus = () => {
      checkSystemStatus();
    };
    window.addEventListener('focus', handleFocus);

    return () => {
      if (socket) socket.disconnect();
      window.removeEventListener('focus', handleFocus);
    };
  }, [
    isBlockedUser,
    markServerDown,
    performDirectHealthCheck,
    retryServerConnection,
  ]);

  return (
    <AppContext.Provider
      value={{
        loading,
        allowed,
        pending,
        clientIp,
        isAdminMode,
        setIsAdminMode,
        showAdminModal,
        setShowAdminModal,
        adminKey,
        setAdminKey,
        adminError,
        setAdminError,
        alert,
        setAlert,
        showAlert,
        showConfirm,
        submitting,
        setSubmitting,
        checkIpStatus,
        handleMasterKeySubmit,
        loadAdminData,
        handleAdminLogout,
        appendAuth,
        hasUnsavedWeights,
        setHasUnsavedWeights,
        isDrawingInProgress,
        setIsDrawingInProgress,
        showUnsavedModal,
        setShowUnsavedModal,
        unsavedActionTarget,
        setUnsavedActionTarget,
        isSystemAnalyzing,
        setIsSystemAnalyzing,
        systemAnalysisProgress,
        freeHon,
        paidHon,
        subscription,
        nickname,
        setNickname,
        isBlockedUser,
        setIsBlockedUser,
        blockedUserId,
        ballStatsList,
        ballStatsMap,
        refreshBallStats,
        isServerDown,
        setIsServerDown,
        isCheckingServer,
        recoveryKey,
        retryServerConnection,
        adSlotFlags,
        refreshAdSlotFlags,
      }}
    >
      {children}
      <ConfirmDialog
        isOpen={Boolean(confirmState?.isOpen)}
        title={confirmState?.title}
        message={confirmState?.message ?? ''}
        confirmLabel={confirmState?.confirmLabel}
        cancelLabel={confirmState?.cancelLabel}
        variant={confirmState?.variant}
        onConfirm={() => handleConfirmResolve(true)}
        onCancel={() => handleConfirmResolve(false)}
      />
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
export default AppProvider;
