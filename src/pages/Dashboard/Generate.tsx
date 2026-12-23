import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { useApp } from '../../context/AppContext';
import { authFetch, useAuth } from '../../context/AuthContext';
import { ToolSeoGuide } from '../../components/ToolSeoGuide';
import { TOOL_SEO_BY_PATH } from '../../data/toolSeoMeta';
import {
  API_BASE_URL,
  getAlgorithmDescription,
  getAlgorithmTier,
  isAnyPremiumAlgorithm,
  isPremiumAlgorithm,
  isUltraPremiumAlgorithm,
  parseAlgorithmName,
} from '../../utils';

import { LottoAnalysisCard } from '../../components/LottoAnalysisCard';
import { PremiumBadge } from '../../components/PremiumBadge';
import { UltraPremiumBadge } from '../../components/UltraPremiumBadge';
import {
  PremiumInsightCard,
  type PremiumInsightData,
} from '../../components/PremiumInsightCard';
import { PaymentModal } from '../../components/PaymentModal';
import { ScanChartIcon } from '../../components/Archive/ArchiveIcons';
import type { LottoAnalysis } from '../../types';
import { SEO } from '../../components/SEO';
import { AdSenseBanner } from '../../components/AdSenseBanner';
import { addPortfolioItem } from '../../services/workspaceApi';
import {
  clearGuestTrialToken,
  getGuestTrialToken,
  isGuestTrialUsed,
  markGuestTrialUsed,
  PREMIUM_TRIAL_BLOCKED_MODAL,
  setGuestTrialToken,
  TRIAL_EXHAUSTED_MODAL,
} from '../../utils/guestTrial';

const DEFAULT_WEIGHTS = [25, 20, 18, 15, 12, 10];
const FAVORITE_ALGORITHMS_STORAGE_KEY = 'hactto:favorite-algorithms';
const MAX_FAVORITE_ALGORITHMS = 50;

function normalizeFavoriteList(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
    if (out.length >= MAX_FAVORITE_ALGORITHMS) break;
  }
  return out;
}

function readLocalFavoriteAlgorithms(): string[] {
  try {
    const raw = localStorage.getItem(FAVORITE_ALGORITHMS_STORAGE_KEY);
    if (!raw) return [];
    return normalizeFavoriteList(JSON.parse(raw));
  } catch {
    return [];
  }
}

function writeLocalFavoriteAlgorithms(favorites: string[]): void {
  try {
    localStorage.setItem(
      FAVORITE_ALGORITHMS_STORAGE_KEY,
      JSON.stringify(normalizeFavoriteList(favorites)),
    );
  } catch {
    // Ignore storage quota or private mode errors
  }
}

function getAlgorithmGroupKey(type: string): string {
  const parts = type.split('_');
  return parts[parts.length - 1];
}

function groupAlgorithmsWithFavorites(
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  algorithmTypes: any[],
  favoriteAlgorithms: string[],
  isAuthenticated: boolean,
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
): Record<string, any[]> {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const algoByType = new Map<string, any>();
  algorithmTypes.forEach((algo) => {
    const type = typeof algo === 'object' ? algo.type : algo;
    algoByType.set(type, algo);
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const favoriteItems: any[] = [];
  const favoriteSet = new Set<string>();
  favoriteAlgorithms.forEach((type) => {
    const algo = algoByType.get(type);
    if (algo && !favoriteSet.has(type)) {
      favoriteSet.add(type);
      favoriteItems.push(algo);
    }
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rawGroupedAlgorithms: Record<string, any[]> = {};
  algorithmTypes.forEach((algo) => {
    const type = typeof algo === 'object' ? algo.type : algo;
    if (favoriteSet.has(type)) return;
    const tier = getAlgorithmTier(algo);
    const groupKey =
      tier === 'ULTRA_PREMIUM'
        ? 'ULTRA_PREMIUM'
        : tier === 'PREMIUM'
          ? 'PREMIUM'
          : getAlgorithmGroupKey(type);
    if (!rawGroupedAlgorithms[groupKey]) {
      rawGroupedAlgorithms[groupKey] = [];
    }
    rawGroupedAlgorithms[groupKey].push(algo);
  });

  const GROUP_ORDER = isAuthenticated
    ? ['ULTRA_PREMIUM', 'PREMIUM', 'WEIGHTS', 'FREQUENCY', 'BALANCE']
    : ['WEIGHTS', 'FREQUENCY', 'BALANCE', 'PREMIUM', 'ULTRA_PREMIUM'];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const groupedAlgorithms: Record<string, any[]> = {};
  if (favoriteItems.length > 0) {
    groupedAlgorithms['FAVORITES'] = favoriteItems;
  }
  GROUP_ORDER.forEach((key) => {
    if (rawGroupedAlgorithms[key] && rawGroupedAlgorithms[key].length > 0) {
      groupedAlgorithms[key] = rawGroupedAlgorithms[key];
    }
  });
  Object.keys(rawGroupedAlgorithms).forEach((key) => {
    if (
      !groupedAlgorithms[key] &&
      rawGroupedAlgorithms[key] &&
      rawGroupedAlgorithms[key].length > 0
    ) {
      groupedAlgorithms[key] = rawGroupedAlgorithms[key];
    }
  });
  return groupedAlgorithms;
}

export function Generate() {
  const {
    appendAuth,
    showAlert,
    hasUnsavedWeights,
    setHasUnsavedWeights,
    setShowUnsavedModal,
    setUnsavedActionTarget,
    checkIpStatus,
    freeHon,
    subscription,
    paidHon,
  } = useApp();
  const { user, requireAuthAction, isAuthenticated } = useAuth();
  const userId = user?.id;
  const location = useLocation();
  const [guestTrialToken, setGuestTrialTokenState] = useState<string | null>(
    () => {
      const stateToken = (location.state as { trialToken?: string } | null)
        ?.trialToken;
      if (stateToken) {
        setGuestTrialToken('generate', stateToken);
        return stateToken;
      }
      return getGuestTrialToken('generate');
    },
  );
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [algorithmTypes, setAlgorithmTypes] = useState<any[]>([]);
  const [generatingAlgo, setGeneratingAlgo] = useState('MIN_COUNT');
  const [generatedNumbers, setGeneratedNumbers] = useState<number[] | null>(
    null,
  );
  const [generatedAnalysis, setGeneratedAnalysis] =
    useState<LottoAnalysis | null>(null);
  const [generatedInsight, setGeneratedInsight] =
    useState<PremiumInsightData | null>(null);
  const [premiumAccess, setPremiumAccess] = useState<{
    isSubscriber: boolean;
    slipAnalysisHon?: number;
  } | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentModalHighlight, setPaymentModalHighlight] = useState<
    'HON' | 'SUBSCRIPTION' | undefined
  >(undefined);
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [showGenerateConfirmModal, setShowGenerateConfirmModal] =
    useState(false);

  const navigate = useNavigate();
  const navState = location.state as {
    tab?: string;
    prefillGameA?: number[];
  } | null;

  const totalHon = (freeHon || 0) + (paidHon || 0);

  // 하위 호환: 기존 /generate?state.tab=analyze 진입 시 /analyze 로 리다이렉트
  useEffect(() => {
    if (navState?.tab === 'analyze') {
      navigate('/analyze', {
        replace: true,
        state: navState.prefillGameA
          ? { prefillGameA: navState.prefillGameA }
          : undefined,
      });
    }
  }, [navState, navigate]);

  // Prevent body scroll when modal is open and add ESC key support
  useEffect(() => {
    const scrollContainer = document.querySelector(
      '.scroll-y-container',
    ) as HTMLElement;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showGenerateConfirmModal) {
          setShowGenerateConfirmModal(false);
        } else if (generatedNumbers) {
          setGeneratedNumbers(null);
        }
      }
    };

    if (generatedNumbers || showGenerateConfirmModal) {
      document.body.style.overflow = 'hidden';
      if (scrollContainer) scrollContainer.style.overflowY = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    } else {
      document.body.style.overflow = '';
      if (scrollContainer) scrollContainer.style.overflowY = 'auto';
    }
    return () => {
      document.body.style.overflow = '';
      if (scrollContainer) scrollContainer.style.overflowY = 'auto';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [generatedNumbers, showGenerateConfirmModal]);

  // Favorite algorithms state & serialized server sync
  const [guestFavorites, setGuestFavorites] = useState<string[]>(() =>
    readLocalFavoriteAlgorithms(),
  );
  const [serverFavorites, setServerFavorites] = useState<string[]>([]);
  const favoriteAlgorithms = isAuthenticated ? serverFavorites : guestFavorites;
  const favoriteAlgorithmsRef = useRef<string[]>(favoriteAlgorithms);
  const lastConfirmedFavoritesRef = useRef<string[]>(favoriteAlgorithms);
  const favoriteSyncQueueRef = useRef<Promise<void>>(Promise.resolve());

  useEffect(() => {
    favoriteAlgorithmsRef.current = favoriteAlgorithms;
  }, [favoriteAlgorithms]);

  useEffect(() => {
    let cancelled = false;
    if (!isAuthenticated || !userId) {
      return;
    }

    const loadServerFavorites = async () => {
      try {
        const res = await authFetch(`${API_BASE_URL}/user/preferences`);
        if (!res.ok || cancelled) return;
        const json = await res.json();
        const remoteFavorites = json?.data?.favoriteAlgorithms as
          | string[]
          | null
          | undefined;

        if (cancelled) return;

        if (Array.isArray(remoteFavorites)) {
          const normalized = normalizeFavoriteList(remoteFavorites);
          setServerFavorites(normalized);
          lastConfirmedFavoritesRef.current = normalized;
        } else {
          // Server value is null (never configured): migrate guest localStorage once if present
          const localFavs = readLocalFavoriteAlgorithms();
          if (localFavs.length > 0) {
            setServerFavorites(localFavs);
            const patchRes = await authFetch(
              `${API_BASE_URL}/user/preferences`,
              {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ favoriteAlgorithms: localFavs }),
              },
            );
            if (!cancelled && patchRes.ok) {
              const patchJson = await patchRes.json();
              const synced = normalizeFavoriteList(
                patchJson?.data?.favoriteAlgorithms ?? localFavs,
              );
              setServerFavorites(synced);
              lastConfirmedFavoritesRef.current = synced;
            }
          } else {
            setServerFavorites([]);
            lastConfirmedFavoritesRef.current = [];
          }
        }
      } catch {
        // Keep current state on non-blocking preferences load error
      }
    };

    loadServerFavorites();
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, userId]);

  const toggleFavoriteAlgorithm = useCallback(
    (algoType: string) => {
      const current = favoriteAlgorithmsRef.current;
      const exists = current.includes(algoType);
      const nextFavorites = exists
        ? current.filter((t) => t !== algoType)
        : normalizeFavoriteList([...current, algoType]);

      favoriteAlgorithmsRef.current = nextFavorites;

      if (!isAuthenticated) {
        setGuestFavorites(nextFavorites);
        writeLocalFavoriteAlgorithms(nextFavorites);
        lastConfirmedFavoritesRef.current = nextFavorites;
        return;
      }

      setServerFavorites(nextFavorites);

      // Serialize server PATCH calls to prevent out-of-order overwrites on rapid clicks
      favoriteSyncQueueRef.current = favoriteSyncQueueRef.current
        .catch(() => undefined)
        .then(async () => {
          try {
            const res = await authFetch(`${API_BASE_URL}/user/preferences`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ favoriteAlgorithms: nextFavorites }),
            });
            if (!res.ok) throw new Error('Failed to save favorite algorithms');
            const json = await res.json();
            const confirmed = normalizeFavoriteList(
              json?.data?.favoriteAlgorithms ?? nextFavorites,
            );
            lastConfirmedFavoritesRef.current = confirmed;
          } catch {
            favoriteAlgorithmsRef.current = lastConfirmedFavoritesRef.current;
            setServerFavorites(lastConfirmedFavoritesRef.current);
            showAlert(
              'error',
              '즐겨찾기 저장에 실패했습니다. 잠시 후 다시 시도해 주세요.',
            );
          }
        });
    },
    [isAuthenticated, showAlert],
  );

  const favoriteAlgorithmSet = useMemo(
    () => new Set(favoriteAlgorithms),
    [favoriteAlgorithms],
  );

  const groupedAlgorithms = useMemo(
    () =>
      groupAlgorithmsWithFavorites(
        algorithmTypes,
        favoriteAlgorithms,
        isAuthenticated,
      ),
    [algorithmTypes, favoriteAlgorithms, isAuthenticated],
  );

  // Personal Weight States
  const [weights, setWeights] = useState<number[]>(DEFAULT_WEIGHTS);
  const [initialWeights, setInitialWeights] =
    useState<number[]>(DEFAULT_WEIGHTS);
  const [savingWeights, setSavingWeights] = useState(false);
  const [weightStatus, setWeightStatus] = useState<'default' | 'saved'>(
    'default',
  );
  const [isWeightsExpanded, setIsWeightsExpanded] = useState(false);

  // Fetch weights when algorithm or userId changes
  useEffect(() => {
    const fetchPersonalWeights = async () => {
      if (!generatingAlgo || !userId) return;

      // WEIGHTS로 끝나지 않는 알고리즘은 가중치 개인설정 조회를 생략
      if (!generatingAlgo.endsWith('WEIGHTS')) {
        setWeights(DEFAULT_WEIGHTS);
        setInitialWeights(DEFAULT_WEIGHTS);
        setWeightStatus('default');
        return;
      }

      try {
        const res = await fetch(
          appendAuth(
            `${API_BASE_URL}/personal-weights?algorithm=${generatingAlgo}`,
          ),
          {},
        );
        if (res.ok) {
          const data = await res.json();
          const result = data.data || data;
          if (Array.isArray(result) && result.length === 6) {
            setWeights(result);
            setInitialWeights(result);
            setWeightStatus('saved');
            return;
          }
        }
        // If not found or failed, reset to default
        setWeights(DEFAULT_WEIGHTS);
        setInitialWeights(DEFAULT_WEIGHTS);
        setWeightStatus('default');
      } catch (err) {
        console.error('가중치 조회 실패', err);
        setWeights(DEFAULT_WEIGHTS);
        setWeightStatus('default');
      }
    };
    fetchPersonalWeights();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [generatingAlgo, appendAuth]);

  const currentWeightsSum = weights.reduce((a, b) => a + b, 0);
  const remainingWeight = 100 - currentWeightsSum;

  const handleWeightChange = (index: number, val: number) => {
    const sumOfOthers = weights.reduce(
      (sum, w, idx) => (idx === index ? sum : sum + w),
      0,
    );
    const maxAllowed = 100 - sumOfOthers;
    const finalVal = Math.min(val, maxAllowed);

    const nextWeights = [...weights];
    nextWeights[index] = finalVal;
    setWeights(nextWeights);
  };

  const handleSaveWeights = async () => {
    requireAuthAction(async () => {
      if (currentWeightsSum !== 100) {
        showAlert('error', '가중치의 합계는 반드시 100이어야 합니다.');
        return;
      }
      setSavingWeights(true);
      try {
        const res = await fetch(
          appendAuth(`${API_BASE_URL}/personal-weights`),
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              algorithm: generatingAlgo,
              weights: weights,
            }),
          },
        );
        if (!res.ok) {
          const errData = await res.json();
          throw new Error(errData.message || '가중치 저장에 실패했습니다.');
        }
        showAlert(
          'success',
          '개인 가중치가 성공적으로 저장되었습니다. 번호 생성 시 이 가중치가 적용됩니다.',
        );
        setInitialWeights(weights);
        setWeightStatus('saved');
      } catch (err) {
        const error = err as Error;
        showAlert('error', error.message);
      } finally {
        setSavingWeights(false);
      }
    });
  };

  const handleResetWeights = () => {
    setWeights(DEFAULT_WEIGHTS);
    setWeightStatus('default');
  };

  useEffect(() => {
    if (!generatingAlgo || !generatingAlgo.endsWith('WEIGHTS')) {
      setHasUnsavedWeights(false);
      return;
    }
    const isDirty = JSON.stringify(weights) !== JSON.stringify(initialWeights);
    setHasUnsavedWeights(isDirty);
    return () => {
      setHasUnsavedWeights(false);
    };
  }, [weights, initialWeights, generatingAlgo, setHasUnsavedWeights]);

  useEffect(() => {
    const fetchAlgorithmTypes = async () => {
      try {
        const res = await fetch(appendAuth(`${API_BASE_URL}/algorithms`));
        if (!res.ok) throw new Error('알고리즘 목록을 가져오지 못했습니다.');
        const data = await res.json();
        const result = data.data || data;
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        let types: any[] = [];
        if (Array.isArray(result)) {
          types = result;
        } else if (result && Array.isArray(result.types)) {
          types = result.types.map((t: string) => ({ type: t, complexity: 0 }));
        }
        setAlgorithmTypes(types);
        if (types.length > 0) {
          const defaultAlgo = !isAuthenticated
            ? (types.find(
                (a: string | { type?: string; tier?: string }) =>
                  getAlgorithmTier(a) === 'STANDARD',
              ) ?? types[0])
            : types[0];
          const firstType =
            typeof defaultAlgo === 'object' ? defaultAlgo.type : defaultAlgo;
          setGeneratingAlgo(firstType);
        }
      } catch (err) {
        const error = err as Error;
        showAlert('error', error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchAlgorithmTypes();
  }, [appendAuth, showAlert, isAuthenticated]);

  const fetchPremiumAccessStatus = async () => {
    if (!userId) return;
    try {
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/algorithms/premium/access`),
      );
      if (res.ok) {
        const data = await res.json();
        setPremiumAccess(data.data || data);
      }
    } catch {
      // ignore non-critical access status fetch error
    }
  };

  useEffect(() => {
    let active = true;
    const loadAccess = async () => {
      if (!userId) {
        if (active) setPremiumAccess(null);
        return;
      }
      try {
        const res = await fetch(
          appendAuth(`${API_BASE_URL}/algorithms/premium/access`),
        );
        if (res.ok && active) {
          const data = await res.json();
          setPremiumAccess(data.data || data);
        }
      } catch {
        // ignore
      }
    };
    loadAccess();
    return () => {
      active = false;
    };
  }, [userId, appendAuth]);

  // Click outside to close custom select dropdown
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
      const clickedInside =
        path.some(
          (node) =>
            node instanceof HTMLElement &&
            node.classList.contains('custom-select-container'),
        ) ||
        Boolean(
          (e.target as HTMLElement | null)?.closest('.custom-select-container'),
        );
      if (!clickedInside) {
        setIsDropdownOpen(false);
      }
    };
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, []);

  const handleGeneratePrediction = async () => {
    const canUseGuestTrial =
      !isAuthenticated && !isAnyPremiumAlgorithm(generatingAlgo);

    const runGenerate = async () => {
      setGenerating(true);
      setGeneratedNumbers(null);
      setGeneratedAnalysis(null);
      setGeneratedInsight(null);
      try {
        const isWeightsAlgo = generatingAlgo.endsWith('WEIGHTS');
        const endpoint = canUseGuestTrial
          ? `${API_BASE_URL}/algorithms/${generatingAlgo}/generate-trial`
          : appendAuth(`${API_BASE_URL}/algorithms/${generatingAlgo}/generate`);
        const headers: Record<string, string> = {
          'Content-Type': 'application/json',
        };
        if (canUseGuestTrial && guestTrialToken) {
          headers['x-guest-trial-token'] = guestTrialToken;
        }
        const res = await fetch(endpoint, {
          method: 'POST',
          headers,
          body: JSON.stringify(
            isWeightsAlgo
              ? {
                  weights: weights,
                }
              : {},
          ),
        });
        if (!res.ok) {
          let errorMsg = '예측 번호 생성에 실패했습니다.';
          let errorCode: string | undefined;
          try {
            const errData = await res.json();
            if (errData && errData.message) {
              errorMsg = errData.message;
            }
            if (errData && errData.code) {
              errorCode = errData.code;
            } else if (errData?.response?.code) {
              errorCode = errData.response.code;
            }
          } catch {
            // ignore error
          }
          if (canUseGuestTrial && res.status === 401) {
            clearGuestTrialToken('generate');
            markGuestTrialUsed('generate');
            setGuestTrialTokenState(null);
          }
          if (
            errorCode === 'ULTRA_PREMIUM_SUBSCRIPTION_REQUIRED' ||
            errorCode === 'PREMIUM_SUBSCRIPTION_REQUIRED'
          ) {
            setPaymentModalHighlight('SUBSCRIPTION');
            setShowPaymentModal(true);
          } else if (errorCode === 'INSUFFICIENT_HON') {
            setPaymentModalHighlight('HON');
            setShowPaymentModal(true);
          }
          throw new Error(errorMsg);
        }
        const data = await res.json();
        const result = data.data || data;
        setGeneratedNumbers(result.numbers as number[]);
        setGeneratedAnalysis((result.analysis as LottoAnalysis) || null);
        setGeneratedInsight((result.insight as PremiumInsightData) || null);
        if (canUseGuestTrial) {
          showAlert(
            'success',
            '무료 체험 번호가 생성되었습니다. 체험 결과는 저장되지 않으며, 저장하고 보려면 로그인해 주세요.',
          );
        } else {
          showAlert('success', '새로운 당첨 예측 번호가 생성되었습니다.');
          checkIpStatus(true);
          fetchPremiumAccessStatus();
        }
      } catch (err) {
        const error = err as Error;
        showAlert('error', error.message);
      } finally {
        setGenerating(false);
      }
    };

    if (canUseGuestTrial) {
      await runGenerate();
      return;
    }

    const modalDetail =
      !isAuthenticated &&
      guestTrialToken &&
      isAnyPremiumAlgorithm(generatingAlgo)
        ? PREMIUM_TRIAL_BLOCKED_MODAL
        : !isAuthenticated && isGuestTrialUsed('generate')
          ? TRIAL_EXHAUSTED_MODAL
          : undefined;

    requireAuthAction(runGenerate, modalDetail);
  };

  const selectedAlgoObj = algorithmTypes.find(
    (a) => (typeof a === 'object' ? a.type : a) === generatingAlgo,
  );
  const selectedTier = getAlgorithmTier(selectedAlgoObj || generatingAlgo);
  const isUltraSelected = selectedTier === 'ULTRA_PREMIUM';
  const isPremiumSelected = selectedTier === 'PREMIUM';
  const isSubscriber = Boolean(premiumAccess?.isSubscriber);
  const currentAlgoComplexity = selectedAlgoObj?.complexity || 0;
  const currentAlgoName =
    selectedAlgoObj?.name ||
    (typeof selectedAlgoObj === 'object'
      ? parseAlgorithmName(selectedAlgoObj.type)
      : parseAlgorithmName(generatingAlgo));

  return (
    <div className="flex flex-col">
      <SEO
        title={TOOL_SEO_BY_PATH['/generate'].title}
        description={TOOL_SEO_BY_PATH['/generate'].description}
        canonical={TOOL_SEO_BY_PATH['/generate'].canonical}
      />
      <div className="mb-4">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-cyan/12 border border-primary-cyan/25 text-primary-cyan text-xs font-bold mb-2">
          예측 시스템 · 생성
        </span>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-main tracking-tight m-0">
          예측번호 생성
        </h1>
      </div>

      <>
        <p className="text-sm text-dim mb-5">
          사용하고자 하는 하이퍼-파라미터 알고리즘을 선택한 후 번호를
          생성해주십시오. 결과는 내 계정에 즉시 아카이빙되며, 언제든지
          보관함에서 확인할 수 있습니다.
        </p>

        {loading ? (
          <div className="bento-card p-10 text-center text-dim">
            알고리즘 목록을 불러오는 중...
          </div>
        ) : (
          <div className="bento-card p-6 sm:p-8 mb-6">
            <label className="form-label mb-2.5 block text-main font-bold text-sm">
              분석 예측 알고리즘 선택
            </label>

            {/* Premium Custom Dropdown */}
            <div className="custom-select-container relative mb-5">
              <div
                className={`custom-select-trigger ${isDropdownOpen ? 'active' : ''} flex justify-between items-center px-[18px] py-3 rounded-xl text-main transition-all duration-300 ${
                  generating
                    ? 'cursor-not-allowed opacity-60'
                    : 'cursor-pointer'
                } ${
                  isDropdownOpen
                    ? 'bg-surface border border-yellow-400/50 shadow-[0_0_20px_rgba(250,204,21,0.15)]'
                    : `bg-surface border border-glass-border ${!generating ? 'hover:border-yellow-400/25 hover:bg-surface-hover' : ''}`
                }`}
                onClick={() =>
                  !generating && setIsDropdownOpen(!isDropdownOpen)
                }
              >
                <div className="flex flex-col gap-0.5 text-left">
                  <span className="text-[0.72rem] text-dim uppercase tracking-[0.05em]">
                    선택된 알고리즘
                  </span>
                  <span className="font-semibold text-[0.95rem] text-main flex items-center gap-2 flex-wrap">
                    {isUltraSelected && <UltraPremiumBadge />}
                    {isPremiumSelected && <PremiumBadge />}
                    {parseAlgorithmName(
                      algorithmTypes.find(
                        (a) =>
                          (typeof a === 'object' ? a.type : a) ===
                          generatingAlgo,
                      ) || generatingAlgo,
                    )}
                    {generatingAlgo && (
                      <span
                        className={`shrink-0 whitespace-nowrap inline-flex items-center justify-center text-[0.68rem] font-bold leading-none px-2 py-1 rounded border ${
                          isUltraSelected
                            ? 'ultra-premium-badge border-slate-300/60'
                            : 'bg-surface-hover text-muted border-glass-border-strong'
                        }`}
                      >
                        {isUltraSelected
                          ? '구독자 전용'
                          : currentAlgoComplexity > 0
                            ? `${currentAlgoComplexity} HON`
                            : getBadgeDetails(generatingAlgo).text}
                      </span>
                    )}
                  </span>
                </div>
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={`transition-transform duration-250 ${
                    isDropdownOpen
                      ? 'rotate-180 text-yellow-500 dark:text-yellow-400'
                      : 'rotate-0 text-dim'
                  }`}
                >
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </div>

              {isDropdownOpen && (
                <div className="custom-select-options absolute top-[calc(100%+6px)] left-0 right-0 bg-modal backdrop-blur-xl border border-yellow-400/25 rounded-xl shadow-glass z-10 p-1.5 flex flex-col gap-1.5 max-h-[320px] overflow-y-auto animate-[slideDown_0.2s_ease-out]">
                  {Object.entries(groupedAlgorithms).map(
                    ([groupName, types], groupIdx) => (
                      <div
                        key={groupName}
                        className={`flex flex-col ${groupIdx > 0 ? 'mt-2' : 'mt-0'}`}
                      >
                        {/* 그룹 헤더 */}
                        <div
                          className={`pt-1.5 px-3.5 pb-1 text-[0.72rem] font-bold uppercase tracking-[0.05em] border-b border-glass-border mb-1 flex items-center justify-between ${
                            groupName === 'FAVORITES'
                              ? 'text-rose-500 dark:text-rose-400'
                              : groupName === 'ULTRA_PREMIUM'
                                ? 'text-slate-700 dark:text-slate-100'
                                : groupName === 'PREMIUM'
                                  ? 'text-amber-400'
                                  : 'text-primary-cyan'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1.5">
                            {groupName === 'FAVORITES' && (
                              <svg
                                width="12"
                                height="12"
                                viewBox="0 0 24 24"
                                fill="currentColor"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="text-rose-500 dark:text-rose-400 shrink-0"
                                aria-hidden="true"
                              >
                                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                              </svg>
                            )}
                            {groupName === 'ULTRA_PREMIUM' && (
                              <svg
                                width="12"
                                height="12"
                                viewBox="0 0 24 24"
                                fill="currentColor"
                                className="text-violet-400 shrink-0"
                                aria-hidden="true"
                              >
                                <path d="M12 1.8l2.55 6.45L21 10.8l-6.45 2.55L12 19.8l-2.55-6.45L3 10.8l6.45-2.55L12 1.8zm7.2 13.7l1.1 2.4 2.4 1.1-2.4 1.1-1.1 2.4-1.1-2.4-2.4-1.1 2.4-1.1 1.1-2.4z" />
                              </svg>
                            )}
                            {groupName === 'PREMIUM' && (
                              <svg
                                width="12"
                                height="12"
                                viewBox="0 0 24 24"
                                fill="currentColor"
                                className="text-amber-400 shrink-0"
                                aria-hidden="true"
                              >
                                <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
                              </svg>
                            )}
                            {groupName === 'FAVORITES'
                              ? '즐겨찾기'
                              : groupName === 'ULTRA_PREMIUM'
                                ? 'U · PREMIUM 구독자 전용 초고도화 분석형'
                                : groupName === 'PREMIUM'
                                  ? 'PREMIUM 고도화 수학·연결성 분석형'
                                  : groupName === 'WEIGHTS'
                                    ? '가중치 분석형'
                                    : groupName === 'FREQUENCY'
                                      ? '빈도 분석형'
                                      : '균형 분석형'}
                          </span>
                          {groupName === 'FAVORITES' && (
                            <span className="text-[0.65rem] text-rose-500/85 dark:text-rose-400/85 font-semibold">
                              {types.length}개
                            </span>
                          )}
                          {groupName === 'ULTRA_PREMIUM' && (
                            <span className="inline-flex items-center justify-center text-[0.65rem] font-extrabold leading-none px-2 py-1 rounded-full ultra-premium-badge">
                              구독자 전용
                            </span>
                          )}
                          {groupName === 'PREMIUM' && (
                            <span className="text-[0.65rem] text-amber-400/80 font-semibold">
                              5~15 HON
                            </span>
                          )}
                        </div>
                        {/* 그룹 내 아이템 */}
                        <ul className="list-none m-0 p-0 flex flex-col gap-0.5">
                          {types.map((algo) => {
                            const type =
                              typeof algo === 'object' ? algo.type : algo;
                            const algoDisplayName = parseAlgorithmName(algo);
                            const badge = getBadgeDetails(type);
                            const isSelected = generatingAlgo === type;
                            const isUltra = isUltraPremiumAlgorithm(algo);
                            const isPrem = isPremiumAlgorithm(algo);
                            const isLockedForGuest =
                              !isAuthenticated && (isUltra || isPrem);
                            const isFavorited = favoriteAlgorithmSet.has(type);
                            const canToggleFavorite =
                              !isLockedForGuest || isFavorited;
                            const algoHon = isLockedForGuest
                              ? '로그인 필요'
                              : isUltra
                                ? isSubscriber
                                  ? '구독 전용 · 무료'
                                  : '구독자 전용'
                                : typeof algo === 'object' && algo.complexity
                                  ? `${algo.complexity} HON`
                                  : badge.text;
                            return (
                              <li
                                key={type}
                                className={`custom-select-option ${isSelected ? 'selected' : ''} rounded-lg transition-all duration-150 flex items-center justify-between gap-1 border-l-[3px] ${
                                  isLockedForGuest
                                    ? 'border-l-transparent bg-transparent opacity-50'
                                    : isSelected
                                      ? isUltra
                                        ? 'border-l-violet-400 bg-violet-400/10'
                                        : 'border-l-yellow-400 bg-yellow-400/10'
                                      : 'border-l-transparent bg-transparent hover:bg-surface-hover hover:border-l-glass-border-strong'
                                }`}
                              >
                                <button
                                  type="button"
                                  disabled={isLockedForGuest}
                                  title={
                                    isLockedForGuest
                                      ? '로그인 후 PREMIUM 이상 알고리즘을 이용할 수 있습니다.'
                                      : undefined
                                  }
                                  className={`flex-1 min-w-0 bg-transparent border-none px-3.5 py-2.5 flex justify-between items-center gap-2 text-left ${
                                    isLockedForGuest
                                      ? 'cursor-not-allowed'
                                      : 'cursor-pointer'
                                  }`}
                                  onClick={() => {
                                    if (isLockedForGuest) return;
                                    if (hasUnsavedWeights) {
                                      setUnsavedActionTarget(() => () => {
                                        setGeneratingAlgo(type);
                                        setIsDropdownOpen(false);
                                      });
                                      setShowUnsavedModal(true);
                                    } else {
                                      setGeneratingAlgo(type);
                                      setIsDropdownOpen(false);
                                    }
                                  }}
                                >
                                  <span
                                    className={`font-semibold text-[0.9rem] flex items-center gap-2 flex-wrap ${
                                      isSelected
                                        ? isUltra
                                          ? 'text-violet-600 dark:text-slate-100'
                                          : 'text-yellow-600 dark:text-yellow-400'
                                        : 'text-main'
                                    }`}
                                  >
                                    {isUltra && (
                                      <UltraPremiumBadge showTooltip={false} />
                                    )}
                                    {isPrem && (
                                      <PremiumBadge showTooltip={false} />
                                    )}
                                    {algoDisplayName}
                                  </span>
                                  <span
                                    className={`inline-flex items-center justify-center text-[0.65rem] font-bold leading-none px-2 py-1 rounded whitespace-nowrap border shrink-0 ${
                                      isUltra
                                        ? 'ultra-premium-badge border-slate-300/60'
                                        : isPrem
                                          ? 'bg-amber-500/15 text-amber-400 border-amber-400/35'
                                          : 'bg-surface-hover text-muted border-glass-border-strong'
                                    }`}
                                  >
                                    {algoHon}
                                  </span>
                                </button>
                                {canToggleFavorite && (
                                  <button
                                    type="button"
                                    aria-pressed={isFavorited}
                                    aria-label={
                                      isFavorited
                                        ? `${algoDisplayName} 즐겨찾기 해제`
                                        : `${algoDisplayName} 즐겨찾기 추가`
                                    }
                                    title={
                                      isFavorited
                                        ? '즐겨찾기 해제'
                                        : '즐겨찾기 추가'
                                    }
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      toggleFavoriteAlgorithm(type);
                                    }}
                                    className={`shrink-0 mr-2 inline-flex h-7 w-7 items-center justify-center rounded-md border-none bg-transparent cursor-pointer transition-colors ${
                                      isFavorited
                                        ? 'text-rose-500 dark:text-rose-400 hover:bg-rose-400/15'
                                        : 'text-dim hover:text-rose-400 hover:bg-surface-hover'
                                    }`}
                                  >
                                    <svg
                                      width="15"
                                      height="15"
                                      viewBox="0 0 24 24"
                                      fill={
                                        isFavorited ? 'currentColor' : 'none'
                                      }
                                      stroke="currentColor"
                                      strokeWidth="2"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      aria-hidden="true"
                                    >
                                      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                                    </svg>
                                  </button>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ),
                  )}
                </div>
              )}
            </div>

            {/* Algorithm Mechanism Info Box */}
            {generatingAlgo && (
              <div className="bg-primary-cyan/[0.04] border border-primary-cyan/20 px-5 py-4 rounded-xl mb-5 flex gap-3 items-start animate-[fadeIn_0.3s_ease-out] shadow-[inset_0_0_15px_rgba(0,240,255,0.03)]">
                <div className="mt-0.5 text-primary-cyan flex items-center justify-center shrink-0">
                  <svg
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="16" x2="12" y2="12" />
                    <line x1="12" y1="8" x2="12.01" y2="8" />
                  </svg>
                </div>
                <div className="text-left">
                  <div className="text-[0.85rem] font-bold text-primary-cyan mb-1">
                    알고리즘 상세 메커니즘
                  </div>
                  <div className="text-[0.82rem] text-muted leading-[1.5]">
                    {getAlgorithmDescription(
                      algorithmTypes.find(
                        (a) =>
                          (typeof a === 'object' ? a.type : a) ===
                          generatingAlgo,
                      ) || generatingAlgo,
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Personal Weights Adjustment Section */}
            {generatingAlgo.endsWith('WEIGHTS') && (
              <>
                <div className="bg-surface border border-glass-border rounded-xl p-5 mb-5 transition-all duration-300">
                  {/* Accordion Header (Click to toggle) */}
                  <div
                    onClick={() => setIsWeightsExpanded(!isWeightsExpanded)}
                    className="flex justify-between items-center cursor-pointer select-none"
                  >
                    <div className="text-left">
                      <span className="text-[0.9rem] font-bold text-main flex items-center gap-2">
                        {/* Chevron Arrow Icon */}
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className={`transition-transform duration-200 ease-out ${
                            isWeightsExpanded
                              ? 'rotate-90 text-yellow-500 dark:text-yellow-400'
                              : 'rotate-0 text-dim'
                          }`}
                        >
                          <polyline points="9 18 15 12 9 6" />
                        </svg>
                        개인 분석 가중치 설정 (합계 100%)
                      </span>
                      <div className="text-xs text-muted mt-0.5 pl-6">
                        {weightStatus === 'saved' ? (
                          <span className="text-success">
                            ● 개인화 가중치 적용됨
                          </span>
                        ) : (
                          <span>기본 가중치 적용 중</span>
                        )}
                      </div>
                    </div>
                    <div className="shrink-0 whitespace-nowrap text-right">
                      <span
                        className={`text-[0.85rem] font-bold ${
                          currentWeightsSum === 100
                            ? 'text-success'
                            : remainingWeight < 0
                              ? 'text-error'
                              : 'text-primary-cyan'
                        }`}
                      >
                        합계: {currentWeightsSum}%
                      </span>
                      <div
                        className={`text-[0.72rem] mt-0.5 ${
                          remainingWeight === 0
                            ? 'text-success'
                            : remainingWeight < 0
                              ? 'text-error'
                              : 'text-muted'
                        }`}
                      >
                        {remainingWeight === 0
                          ? '완료'
                          : remainingWeight < 0
                            ? `${Math.abs(remainingWeight)}% 초과`
                            : `클릭하여 가중치 조절 (${remainingWeight}% 가능)`}
                      </div>
                    </div>
                  </div>

                  {/* Collapsible content (Sliders & Actions) */}
                  {isWeightsExpanded && (
                    <div className="mt-5 border-t border-glass-border pt-5 animate-[slideDown_0.25s_ease-out]">
                      {/* Weights Sliders */}
                      <div className="flex flex-col gap-2.5">
                        {weights.map((weight, index) => (
                          <div
                            key={index}
                            className="flex items-center gap-2 sm:gap-3 bg-surface-hover px-3 py-2 rounded-lg"
                          >
                            <span className="shrink-0 whitespace-nowrap text-[0.78rem] font-semibold text-muted w-[60px]">
                              {index + 1}번째 자리
                            </span>
                            <input
                              type="range"
                              min="0"
                              max="100"
                              value={weight}
                              onChange={(e) =>
                                handleWeightChange(
                                  index,
                                  Number(e.target.value),
                                )
                              }
                              className={`min-w-0 flex-1 cursor-pointer ${
                                currentWeightsSum === 100
                                  ? 'accent-success'
                                  : 'accent-primary-cyan'
                              }`}
                            />
                            <span className="shrink-0 whitespace-nowrap text-[0.8rem] font-bold text-main w-[35px] text-right">
                              {weight}%
                            </span>
                          </div>
                        ))}
                      </div>

                      {/* Save / Reset Actions */}
                      <div className="flex flex-col sm:flex-row gap-2.5 mt-4 border-t border-glass-border pt-3.5">
                        <button
                          type="button"
                          className="btn-neon btn-outline w-full sm:w-auto sm:flex-1 h-9 px-3! py-0! text-[0.8rem]! whitespace-nowrap"
                          onClick={handleResetWeights}
                        >
                          기본값 재설정
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveWeights}
                          disabled={savingWeights || currentWeightsSum !== 100}
                          className={`w-full sm:w-auto sm:flex-[2] h-9 px-3 text-[0.8rem] font-semibold whitespace-nowrap rounded-[10px] border-none transition-all duration-300 ${
                            currentWeightsSum !== 100
                              ? 'bg-input text-dim cursor-not-allowed shadow-none'
                              : 'bg-linear-to-br from-primary-purple to-[#7c3aed] text-white cursor-pointer shadow-[0_4px_15px_var(--primary-purple-glow)] hover:-translate-y-0.5'
                          }`}
                        >
                          {savingWeights
                            ? '저장 중...'
                            : '개인 가중치 저장 및 적용'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
                {isWeightsExpanded && (
                  <p className="text-xs text-muted text-left mb-5 leading-[1.4]">
                    ※ 설정한 가중치는 이번 예측번호 생성 시 적용되며, 이후
                    언제든 가중치를 다르게 조절하여 새로운 번호를 추출해 볼 수
                    있습니다.
                  </p>
                )}
              </>
            )}

            {isUltraSelected && (
              <div className="ultra-premium-card rounded-xl px-4 py-3 mb-4 text-left flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <UltraPremiumBadge />
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-100">
                    {isSubscriber
                      ? '정기 구독자 전용 혜택 · U · PREMIUM 알고리즘 무제한 이용 가능'
                      : 'U · PREMIUM은 정기 구독자 전용 알고리즘입니다 · 구독 후 무제한으로 이용해 보세요'}
                  </span>
                </div>
                <span className="text-[0.68rem] text-dim">
                  ※ 독립시행 기반 통계 탐색 도구이며 당첨을 보장하지 않습니다.
                </span>
              </div>
            )}

            {isPremiumSelected && (
              <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 mb-4 text-left flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <PremiumBadge />
                  <span className="text-xs font-bold text-amber-400">
                    {isSubscriber
                      ? '정기 구독 혜택 적용 중 · 모든 PREMIUM 알고리즘 무제한 무료 이용 가능'
                      : '고도화 수학·연결성 심층 분석 알고리즘 · 횟수 제한 없이 이용 가능'}
                  </span>
                </div>
                <span className="text-[0.68rem] text-dim">
                  ※ 통계적 연결 구조 분석 기반이며 당첨을 보장하지 않습니다.
                </span>
              </div>
            )}

            <p className="text-[0.8rem] text-dim text-center mb-3 mt-2">
              {isUltraSelected ? (
                isSubscriber ? (
                  <span className="text-slate-700 dark:text-slate-100 font-bold">
                    구독자 전용 U · PREMIUM 혜택이 적용됩니다. (무제한 · 0 HON)
                  </span>
                ) : (
                  <span className="text-violet-500 dark:text-violet-300 font-bold">
                    U · PREMIUM 알고리즘은 월간/연간 정기 구독 시 이용
                    가능합니다.
                  </span>
                )
              ) : isSubscriber ? (
                <span className="text-amber-400 font-bold">
                  구독자 무제한 무료 혜택이 적용됩니다. (0 HON)
                </span>
              ) : (
                <>
                  번호 생성 시{' '}
                  <span className="text-primary-cyan font-bold">
                    {currentAlgoComplexity} HON
                  </span>
                  이 차감됩니다.
                </>
              )}
            </p>

            {isUltraSelected && !isSubscriber ? (
              <button
                className="btn-neon btn-cyan h-12"
                onClick={() => {
                  requireAuthAction(() => {
                    setPaymentModalHighlight('SUBSCRIPTION');
                    setShowPaymentModal(true);
                  });
                }}
              >
                구독하고 U · PREMIUM 이용하기
              </button>
            ) : (
              <button
                className="btn-neon btn-cyan h-12"
                onClick={() => {
                  if (
                    !isAuthenticated &&
                    !isAnyPremiumAlgorithm(generatingAlgo)
                  ) {
                    setShowGenerateConfirmModal(true);
                    return;
                  }
                  const modalDetail =
                    !isAuthenticated && isAnyPremiumAlgorithm(generatingAlgo)
                      ? PREMIUM_TRIAL_BLOCKED_MODAL
                      : undefined;
                  requireAuthAction(() => {
                    setShowGenerateConfirmModal(true);
                  }, modalDetail);
                }}
                disabled={generating || algorithmTypes.length === 0}
              >
                {generating
                  ? '최적 조합 연산 중...'
                  : !isAuthenticated && !isAnyPremiumAlgorithm(generatingAlgo)
                    ? '무료 체험 번호 생성하기'
                    : '예측번호 생성하기'}
              </button>
            )}
          </div>
        )}
      </>

      {showGenerateConfirmModal &&
        createPortal(
          <div className="admin-modal-overlay z-[1100]!">
            <div className="glass-card admin-modal-content max-w-[440px]! text-center overflow-hidden">
              <div className="status-icon bg-primary-cyan/10! border! border-primary-cyan/40! text-primary-cyan! mb-5! inline-flex! w-14! h-14! rounded-full items-center justify-center">
                <svg
                  width="26"
                  height="26"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
              </div>

              <h2 className="access-title text-[1.35rem]! mb-2! text-main font-bold">
                {!isAuthenticated ? '무료 체험 번호 생성' : '예측 번호 생성'}
              </h2>

              <p className="access-desc text-[0.88rem]! mb-4! leading-[1.6] text-muted">
                선택하신{' '}
                <strong className="text-main font-bold">
                  [{currentAlgoName}]
                </strong>{' '}
                알고리즘으로
                <br />
                새로운 당첨 예측 번호를 생성하시겠습니까?
              </p>

              {!isAuthenticated ? (
                <div className="bg-surface/80 rounded-xl p-4 mb-6 border border-primary-cyan/30 text-left">
                  <p className="m-0 text-[0.85rem] font-semibold text-main leading-[1.6]">
                    무료 체험으로 생성된 번호는 보관함에 저장되지 않습니다.
                  </p>
                  <p className="mt-1.5 mb-0 text-[0.8rem] text-muted leading-[1.5]">
                    생성 결과를 저장하고 회차별 당첨 여부를 계속 확인하려면
                    로그인해 주세요.
                  </p>
                </div>
              ) : (
                <div className="bg-surface/80 rounded-xl p-3.5 mb-6 border border-glass-border flex flex-col gap-2 text-left">
                  <div className="flex justify-between items-center text-[0.85rem]">
                    <span className="text-muted">현재 보유 HON</span>
                    <span className="font-semibold text-main">
                      {totalHon.toLocaleString()} HON
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-[0.85rem]">
                    <span className="text-muted">차감 예정 HON</span>
                    <span className="font-bold text-primary-cyan">
                      {isSubscriber
                        ? isUltraSelected
                          ? '구독자 전용 (0 HON)'
                          : '0 HON (구독자 무료)'
                        : `-${currentAlgoComplexity} HON`}
                    </span>
                  </div>
                  <div className="flex justify-between items-center text-[0.85rem] border-t border-glass-border/40 pt-2">
                    <span className="text-muted">차감 후 잔여 HON</span>
                    <span
                      className={`font-bold ${
                        !isSubscriber && totalHon < currentAlgoComplexity
                          ? 'text-error'
                          : 'text-main'
                      }`}
                    >
                      {(isSubscriber
                        ? totalHon
                        : Math.max(0, totalHon - currentAlgoComplexity)
                      ).toLocaleString()}{' '}
                      HON
                    </span>
                  </div>
                  {!isSubscriber && totalHon < currentAlgoComplexity && (
                    <p className="text-[0.75rem] text-error font-medium mt-1 mb-0 text-center">
                      ※ 보유 HON이 부족합니다.
                    </p>
                  )}
                </div>
              )}

              <div className="flex gap-2.5 w-full">
                {!isAuthenticated ? (
                  <>
                    <button
                      type="button"
                      className="btn-neon btn-outline flex-1 p-0! h-[42px] flex items-center justify-center m-0 rounded-lg! cursor-pointer"
                      onClick={() => {
                        setShowGenerateConfirmModal(false);
                        requireAuthAction(() => undefined);
                      }}
                    >
                      로그인하기
                    </button>
                    <button
                      type="button"
                      className="flex-1 h-[42px] flex items-center justify-center bg-linear-to-br from-primary-cyan to-[#0284c7] text-white shadow-[0_4px_15px_var(--primary-cyan-glow)] font-semibold border-none rounded-lg cursor-pointer transition-all duration-300 hover:-translate-y-0.5"
                      onClick={() => {
                        setShowGenerateConfirmModal(false);
                        handleGeneratePrediction();
                      }}
                    >
                      체험 생성하기
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      className="btn-neon btn-outline flex-1 p-0! h-[42px] flex items-center justify-center m-0 rounded-lg! cursor-pointer"
                      onClick={() => setShowGenerateConfirmModal(false)}
                    >
                      취소
                    </button>
                    <button
                      type="button"
                      className="flex-1 h-[42px] flex items-center justify-center bg-linear-to-br from-primary-cyan to-[#0284c7] text-white shadow-[0_4px_15px_var(--primary-cyan-glow)] font-semibold border-none rounded-lg cursor-pointer transition-all duration-300 hover:-translate-y-0.5"
                      onClick={() => {
                        setShowGenerateConfirmModal(false);
                        handleGeneratePrediction();
                      }}
                    >
                      생성하기
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}

      {generatedNumbers &&
        createPortal(
          <div className="admin-modal-overlay overflow-y-auto px-4 py-8 items-start!">
            <div className="glass-card admin-modal-content max-w-[760px]! w-full! p-0! text-center relative border! border-primary-purple/25! shadow-glass my-auto flex flex-col overflow-hidden max-h-[calc(100vh-64px)]!">
              <div className="pt-8 px-5 sm:px-8 pb-0 overflow-y-auto flex flex-col items-center flex-1">
                {/* Close Button */}
                <button
                  onClick={() => setGeneratedNumbers(null)}
                  className="absolute top-5 right-5 bg-transparent border-none text-dim hover:text-main cursor-pointer p-1 flex items-center justify-center transition-colors duration-200 z-10"
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                </button>

                <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary-cyan/15 text-primary-cyan">
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                  </svg>
                </div>

                <h2 className="access-title text-[1.25rem]! font-bold text-main mb-2!">
                  [
                  {algorithmTypes.find((a) => a.key === generatingAlgo)?.name ||
                    parseAlgorithmName(generatingAlgo)}
                  ] 예측 조합 번호 생성 완료
                </h2>

                <p className="access-desc text-[0.85rem]! text-muted mb-2!">
                  알고리즘을 통해 최적의 번호 조합을 추출했습니다.
                </p>

                <div className="w-full text-left flex flex-col gap-4">
                  {generatedInsight && (
                    <PremiumInsightCard
                      insight={generatedInsight}
                      algorithmName={currentAlgoName}
                      tier={selectedTier}
                    />
                  )}
                  <LottoAnalysisCard
                    numbers={generatedNumbers}
                    analysis={generatedAnalysis}
                    title="예측 번호 심층 분석"
                  />
                </div>

                <p className="text-[0.78rem] text-muted my-5 leading-[1.5]">
                  ※ 생성된 번호 조합은 <strong>[내 당첨이력]</strong> 메뉴에서
                  <br />
                  실제 당첨결과와 대조해 보실 수 있습니다.
                </p>
              </div>

              <div className="border-t border-glass-border/80 bg-card/95 px-5 sm:px-8 py-4 shrink-0 flex flex-col gap-2.5">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    className="h-10 rounded-xl border border-primary-cyan/40 bg-primary-cyan/10 hover:bg-primary-cyan/18 text-primary-cyan font-bold text-xs sm:text-[0.82rem] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    onClick={async () => {
                      if (!generatedNumbers || generatedNumbers.length < 6)
                        return;
                      if (!isAuthenticated) {
                        setGeneratedNumbers(null);
                        showAlert(
                          'error',
                          '가계부에 조합을 담으려면 로그인이 필요합니다.',
                        );
                        navigate('/login', { state: { from: '/ledger' } });
                        return;
                      }
                      try {
                        await addPortfolioItem({
                          numbers: generatedNumbers.slice(0, 6),
                          source: 'GENERATE',
                          algorithmKey: currentAlgoName,
                        });
                        showAlert(
                          'success',
                          '로또 가계부에 조합을 담았습니다.',
                        );
                      } catch (err) {
                        showAlert('error', (err as Error).message);
                      }
                    }}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
                    </svg>
                    <span>가계부에 담기</span>
                  </button>
                  <button
                    type="button"
                    className="h-10 rounded-xl border border-glass-border bg-surface hover:border-primary-cyan/45 hover:bg-surface-hover text-main font-bold text-xs sm:text-[0.82rem] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    onClick={() => {
                      const nums = generatedNumbers;
                      setGeneratedNumbers(null);
                      if (nums && nums.length >= 6) {
                        navigate('/backtest', {
                          state: {
                            numbers: nums.slice(0, 6),
                            algorithmKey: currentAlgoName,
                          },
                        });
                      }
                    }}
                  >
                    <svg
                      width="14"
                      height="14"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                      <path d="M3 3v5h5" />
                      <path d="M12 7v5l3 2" />
                    </svg>
                    <span>역대 백테스트</span>
                  </button>
                  <button
                    type="button"
                    className="h-10 rounded-xl border border-glass-border bg-surface hover:border-primary-cyan/45 hover:bg-surface-hover text-main font-bold text-xs sm:text-[0.82rem] inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                    onClick={() => {
                      const nums = generatedNumbers;
                      setGeneratedNumbers(null);
                      if (nums && nums.length >= 6) {
                        navigate('/analyze', {
                          state: {
                            prefillGameA: nums.slice(0, 6),
                            prefillSourceLabel:
                              `${currentAlgoName} (불러옴)`.slice(0, 40),
                          },
                        });
                      }
                    }}
                  >
                    <ScanChartIcon size={14} />
                    <span>바로 분석하기</span>
                  </button>
                </div>
                <button
                  type="button"
                  className="w-full h-11 flex items-center justify-center bg-linear-to-br from-primary-purple to-[#7c3aed] shadow-[0_4px_15px_var(--primary-purple-glow)] text-white font-bold text-[0.9rem] rounded-xl border-none cursor-pointer transition-all duration-200 hover:brightness-105"
                  onClick={() => setGeneratedNumbers(null)}
                >
                  확인
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      <div className="mt-8">
        <AdSenseBanner
          slotKey="result_below_cta"
          format="horizontal"
          isYearlySubscribed={Boolean(
            subscription &&
            (subscription.status === 'ACTIVE' ||
              (subscription.status === 'CANCELLED' &&
                subscription.endsAt &&
                new Date(subscription.endsAt) > new Date())) &&
            subscription.plan === 'YEARLY',
          )}
        />
      </div>

      <PaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        onSuccess={() => {
          checkIpStatus(true);
          fetchPremiumAccessStatus();
        }}
        initialHighlight={paymentModalHighlight}
      />
      <ToolSeoGuide routePath="/generate" />
    </div>
  );
}

const getBadgeDetails = (type: string) => {
  switch (type) {
    case 'MIN_COUNT':
      return {
        text: '자리별 희소',
      };
    case 'TOTAL_MIN_COUNT':
      return {
        text: '누적 희소',
      };
    case 'MAX_COUNT':
      return {
        text: '최다 빈출',
      };
    default:
      return {
        text: '알고리즘',
      };
  }
};

export default Generate;
