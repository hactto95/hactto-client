import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import {
  API_BASE_URL,
  getAlgorithmDescription,
  isPremiumAlgorithm,
  parseAlgorithmName,
} from '../../utils';

import { LottoAnalysisCard } from '../../components/LottoAnalysisCard';
import { PersonalAnalysisCard } from '../../components/PersonalAnalysisCard';
import { PremiumBadge } from '../../components/PremiumBadge';
import {
  PremiumInsightCard,
  type PremiumInsightData,
} from '../../components/PremiumInsightCard';
import { PremiumSlipAnalysisSection } from '../../components/PremiumSlipAnalysisModal';
import { PaymentModal } from '../../components/PaymentModal';
import type { LottoAnalysis } from '../../types';

const DEFAULT_WEIGHTS = [25, 20, 18, 15, 12, 10];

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
    paidHon,
  } = useApp();
  const { user } = useAuth();
  const userId = user?.id;
  const { requireAuthAction } = useAuth();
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
    gateEnabled: boolean;
    isSubscriber: boolean;
    monthlyUsed?: number;
    monthlyRemaining?: number;
    monthlyLimit?: number;
    slipAnalysisHon?: number;
    freeTrialUsed: number;
    freeTrialRemaining: number;
    freeTrialTotal: number;
  } | null>(null);
  const [premiumGameFlags, setPremiumGameFlags] = useState<boolean[]>([
    false,
    false,
    false,
    false,
    false,
  ]);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentModalHighlight, setPaymentModalHighlight] = useState<
    'HON' | 'SUBSCRIPTION' | undefined
  >(undefined);
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [showGenerateConfirmModal, setShowGenerateConfirmModal] =
    useState(false);

  const location = useLocation();
  const navState = location.state as {
    tab?: string;
    prefillGameA?: number[];
  } | null;

  // New states for personal prediction analysis
  const [activeSubTab, setActiveSubTab] = useState<'generate' | 'analyze'>(
    () => (navState?.tab === 'analyze' ? 'analyze' : 'generate'),
  );
  const [activeMobileGameIdx, setActiveMobileGameIdx] = useState<number>(0);
  const [selectedGames, setSelectedGames] = useState<number[][]>(() => {
    if (
      navState?.tab === 'analyze' &&
      Array.isArray(navState.prefillGameA) &&
      navState.prefillGameA.length === 6
    ) {
      return [[...navState.prefillGameA], [], [], [], []];
    }
    return [[], [], [], [], []];
  });
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [analyzedResults, setAnalyzedResults] = useState<any[]>([]);
  const [currentAnalysisIndex, setCurrentAnalysisIndex] = useState<number>(0);
  const [savedPredictionIds, setSavedPredictionIds] = useState<
    Record<number, number>
  >({});
  const [analyzing, setAnalyzing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [latestEpisode, setLatestEpisode] = useState<number>(0);
  const [showWarningModal, setShowWarningModal] = useState(false);
  const totalHon = (freeHon || 0) + (paidHon || 0);

  // 3D 추첨기에서 넘어온 경우 피드백 토스트 알림
  useEffect(() => {
    if (
      navState?.tab === 'analyze' &&
      Array.isArray(navState.prefillGameA) &&
      navState.prefillGameA.length === 6
    ) {
      showAlert('success', '추첨된 번호가 GAME A에 입력되었습니다.');
    }
  }, [navState, showAlert]);

  // Prevent body scroll when modal is open and add ESC key support
  useEffect(() => {
    const scrollContainer = document.querySelector(
      '.scroll-y-container',
    ) as HTMLElement;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showWarningModal) {
          setShowWarningModal(false);
        } else if (showConfirmModal) {
          setShowConfirmModal(false);
        } else if (showGenerateConfirmModal) {
          setShowGenerateConfirmModal(false);
        } else if (analyzedResults.length > 0) {
          if (
            Object.keys(savedPredictionIds).length === analyzedResults.length
          ) {
            setAnalyzedResults([]);
          } else {
            setShowWarningModal(true);
          }
        } else if (generatedNumbers) {
          setGeneratedNumbers(null);
        }
      }
    };

    if (
      generatedNumbers ||
      analyzedResults.length > 0 ||
      showWarningModal ||
      showConfirmModal ||
      showGenerateConfirmModal
    ) {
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
  }, [
    generatedNumbers,
    analyzedResults.length,
    showWarningModal,
    showConfirmModal,
    showGenerateConfirmModal,
    savedPredictionIds,
  ]);

  // Fetch the latest episode on mount
  useEffect(() => {
    fetch(appendAuth(`${API_BASE_URL}/winning-numbers/latest`))
      .then((r) => r.json())
      .then((d) => {
        const episode = (d.data || d).episode;
        if (episode) {
          setLatestEpisode(episode);
        }
      })
      .catch((err) => console.error('최신 회차 조회 실패', err));
  }, [appendAuth]);

  // 알고리즘 유형 그룹화를 위한 헬퍼 함수 및 가공
  const getGroupKey = (type: string) => {
    const parts = type.split('_');
    return parts[parts.length - 1]; // 마지막 인덱스 (WEIGHTS, FREQUENCY 등)
  };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rawGroupedAlgorithms: Record<string, any[]> = {};
  algorithmTypes.forEach((algo) => {
    const type = typeof algo === 'object' ? algo.type : algo;
    const groupKey = isPremiumAlgorithm(algo) ? 'PREMIUM' : getGroupKey(type);
    if (!rawGroupedAlgorithms[groupKey]) {
      rawGroupedAlgorithms[groupKey] = [];
    }
    rawGroupedAlgorithms[groupKey].push(algo);
  });

  const GROUP_ORDER = ['PREMIUM', 'WEIGHTS', 'FREQUENCY', 'BALANCE'];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const groupedAlgorithms: Record<string, any[]> = {};
  GROUP_ORDER.forEach((key) => {
    if (rawGroupedAlgorithms[key]) {
      groupedAlgorithms[key] = rawGroupedAlgorithms[key];
    }
  });
  Object.keys(rawGroupedAlgorithms).forEach((key) => {
    if (!groupedAlgorithms[key]) {
      groupedAlgorithms[key] = rawGroupedAlgorithms[key];
    }
  });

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
          const firstType =
            typeof types[0] === 'object' ? types[0].type : types[0];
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
  }, [appendAuth, showAlert]);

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
      const target = e.target as HTMLElement;
      if (!target.closest('.custom-select-container')) {
        setIsDropdownOpen(false);
      }
    };
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, []);

  const handleGeneratePrediction = async () => {
    requireAuthAction(async () => {
      setGenerating(true);
      setGeneratedNumbers(null);
      setGeneratedAnalysis(null);
      setGeneratedInsight(null);
      try {
        const isWeightsAlgo = generatingAlgo.endsWith('WEIGHTS');
        const res = await fetch(
          appendAuth(`${API_BASE_URL}/algorithms/${generatingAlgo}/generate`),
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(
              isWeightsAlgo
                ? {
                    weights: weights,
                  }
                : {},
            ),
          },
        );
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
          if (errorCode === 'PREMIUM_SUBSCRIPTION_REQUIRED') {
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
        showAlert('success', '새로운 당첨 예측 번호가 생성되었습니다.');
        checkIpStatus(true);
        fetchPremiumAccessStatus();
      } catch (err) {
        const error = err as Error;
        showAlert('error', error.message);
      } finally {
        setGenerating(false);
      }
    });
  };

  const handleNumberToggleForGame = (gameIndex: number, num: number) => {
    if (isSaving || analyzing) return;
    setSelectedGames((prev) => {
      const next = [...prev];
      const current = next[gameIndex] || [];
      if (current.includes(num)) {
        next[gameIndex] = current.filter((n) => n !== num);
      } else if (current.length < 6) {
        next[gameIndex] = [...current, num].sort((a, b) => a - b);
      }
      return next;
    });
  };

  const handleSemiAutoForGame = (gameIndex: number) => {
    const currentSel = selectedGames[gameIndex] || [];
    const remaining = 6 - currentSel.length;
    if (remaining <= 0) return;

    const pool = Array.from({ length: 45 }, (_, i) => i + 1).filter(
      (n) => !currentSel.includes(n),
    );

    for (let i = pool.length - 1; i > 0; i--) {
      // eslint-disable-next-line react-hooks/purity
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }

    const completed = [...currentSel, ...pool.slice(0, remaining)].sort(
      (a, b) => a - b,
    );
    setSelectedGames((prev) => {
      const next = [...prev];
      next[gameIndex] = completed;
      return next;
    });
  };

  const handleResetForGame = (gameIndex: number) => {
    setSelectedGames((prev) => {
      const next = [...prev];
      next[gameIndex] = [];
      return next;
    });
    setPremiumGameFlags((prev) => {
      const next = [...prev];
      next[gameIndex] = false;
      return next;
    });
  };

  const handleTogglePremiumForGame = (gameIndex: number) => {
    setPremiumGameFlags((prev) => {
      const next = [...prev];
      next[gameIndex] = !next[gameIndex];
      return next;
    });
  };

  const monthlyRemainingCount =
    premiumAccess?.monthlyRemaining ?? premiumAccess?.freeTrialRemaining ?? 10;
  const monthlyLimitCount =
    premiumAccess?.monthlyLimit ?? premiumAccess?.freeTrialTotal ?? 10;
  const slipAnalysisHonCost = premiumAccess?.slipAnalysisHon ?? 10;

  const handleAnalyzeClick = () => {
    const validGamesCount = selectedGames.filter(
      (game) => game.length === 6,
    ).length;
    if (validGamesCount === 0) {
      showAlert(
        'error',
        '최소 1개 이상의 게임에 6개 번호를 채워야 분석할 수 있습니다.',
      );
      return;
    }
    setShowConfirmModal(true);
  };

  const handlePerformAnalysis = async () => {
    requireAuthAction(async () => {
      setShowConfirmModal(false);
      setAnalyzing(true);
      setAnalyzedResults([]);
      setSavedPredictionIds({});
      setCurrentAnalysisIndex(0);

      try {
        const results = [];

        for (let i = 0; i < selectedGames.length; i++) {
          const prediction = selectedGames[i];
          if (prediction.length !== 6) continue;

          const isPremium = Boolean(premiumGameFlags[i]);
          const endpoint = isPremium
            ? `${API_BASE_URL}/personal-analysis/premium`
            : `${API_BASE_URL}/personal-analysis`;

          const res = await fetch(appendAuth(endpoint), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ prediction }),
          });
          const body = await res.json().catch(() => ({}));
          if (!res.ok) {
            const errCode = body?.code || body?.error?.code;
            if (errCode === 'PREMIUM_SUBSCRIPTION_REQUIRED') {
              setPaymentModalHighlight('SUBSCRIPTION');
              setShowPaymentModal(true);
            } else if (errCode === 'INSUFFICIENT_HON') {
              setPaymentModalHighlight('HON');
              setShowPaymentModal(true);
            }
            throw new Error(body.message || '번호 분석에 실패했습니다.');
          }
          const payload = body.data || body;
          if (isPremium) {
            if (payload.premiumAccess) {
              setPremiumAccess(payload.premiumAccess);
            }
            results.push({
              originalIndex: i,
              isPremium: true,
              numbers: payload.numbers || [...prediction].sort((a, b) => a - b),
              analysis: payload.analysis,
              geometry: payload.geometry,
              insight: payload.insight,
              chargedHon: payload.chargedHon ?? 0,
            });
          } else {
            results.push({
              originalIndex: i,
              isPremium: false,
              numbers: [...prediction].sort((a, b) => a - b),
              analysis: payload,
            });
          }
        }

        setAnalyzedResults(results);
        showAlert(
          'success',
          `${results.length}개의 예측 번호 분석이 완료되었습니다.`,
        );
        fetchPremiumAccessStatus();
        checkIpStatus(true);
      } catch (err) {
        const error = err as Error;
        showAlert('error', error.message);
      } finally {
        setAnalyzing(false);
      }
    });
  };

  const handleSaveCurrent = async () => {
    requireAuthAction(async () => {
      const current = analyzedResults[currentAnalysisIndex];
      if (!current) return;
      setIsSaving(true);
      try {
        const res = await fetch(
          appendAuth(`${API_BASE_URL}/personal-predictions`),
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              episode: latestEpisode + 1,
              prediction: current.numbers,
              ...(current.isPremium
                ? {
                    isPremium: true,
                    geometry: current.geometry,
                    insight: current.insight,
                  }
                : {}),
            }),
          },
        );
        if (!res.ok) {
          const errData = await res.json();
          throw new Error(errData.message || '예측 번호 저장에 실패했습니다.');
        }
        const data = await res.json();
        const savedId = (data.data || data).id || 9999;
        setSavedPredictionIds((prev) => ({
          ...prev,
          [currentAnalysisIndex]: savedId,
        }));

        // Initialize/clear the original game paper that was saved
        if (typeof current.originalIndex === 'number') {
          setSelectedGames((prev) => {
            const next = [...prev];
            next[current.originalIndex] = [];
            return next;
          });
          setPremiumGameFlags((prev) => {
            const next = [...prev];
            next[current.originalIndex] = false;
            return next;
          });
        }

        showAlert(
          'success',
          `${currentAnalysisIndex + 1}번째 예측번호가 저장되었습니다!`,
        );
      } catch (err) {
        const error = err as Error;
        showAlert('error', error.message);
      } finally {
        setIsSaving(false);
      }
    });
  };

  const renderSubTabs = () => {
    const tabs = [
      { id: 'generate', label: '예측번호 생성' },
      { id: 'analyze', label: '예측번호 분석' },
    ] as const;

    const validGamesCount = selectedGames.filter(
      (game) => game.length === 6,
    ).length;

    return (
      <div className="flex justify-between items-center mb-4 w-full flex-wrap gap-3">
        <div className="inline-flex bg-surface border border-glass-border p-1 rounded-xl gap-1">
          {tabs.map((tab) => {
            const isActive = activeSubTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveSubTab(tab.id)}
                className={`border-none font-sans text-xs sm:text-sm px-4 py-2 rounded-lg cursor-pointer transition-all duration-150 ${
                  isActive
                    ? 'bg-card text-primary-cyan font-bold shadow-xs'
                    : 'bg-transparent text-muted font-semibold hover:text-main'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {activeSubTab === 'analyze' && (
          <button
            onClick={handleAnalyzeClick}
            disabled={validGamesCount === 0 || analyzing || isSaving}
            className={`px-5 h-10 text-sm rounded-xl border-none font-bold flex items-center justify-center transition-all duration-200 ${
              validGamesCount === 0
                ? 'bg-surface text-dim shadow-none cursor-not-allowed border border-glass-border'
                : 'bg-primary-cyan hover:bg-primary-cyan/90 text-white shadow-sm cursor-pointer hover:-translate-y-0.5 active:translate-y-0'
            }`}
          >
            {analyzing ? '분석 중...' : '선택 번호 분석하기'}
          </button>
        )}
      </div>
    );
  };

  const renderAnalyze = () => {
    return (
      <div className="flex flex-col items-center w-full">
        {/* 모바일 전용 GAME A ~ E 단일 슬립 전환 탭 바 (< md) */}
        <div className="grid grid-cols-5 gap-1.5 w-full max-w-[320px] mb-3 p-1.5 rounded-2xl bg-surface border border-glass-border md:hidden">
          {selectedGames.map((nums, idx) => {
            const isTabActive = activeMobileGameIdx === idx;
            const isComplete = nums.length === 6;
            const isPartial = nums.length > 0 && nums.length < 6;
            const gameLetter = String.fromCharCode(65 + idx);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveMobileGameIdx(idx)}
                className={`relative flex flex-col items-center justify-center py-2 px-1 rounded-xl border text-center cursor-pointer transition-all ${
                  isTabActive
                    ? 'bg-card border-primary-cyan text-primary-cyan shadow-xs font-bold'
                    : isComplete
                      ? 'bg-primary-cyan/10 border-primary-cyan/30 text-main font-semibold'
                      : 'bg-transparent border-transparent text-muted hover:text-main font-medium'
                }`}
              >
                <span className="text-[0.72rem] leading-tight">
                  GAME {gameLetter}
                </span>
                <span
                  className={`mt-0.5 text-[0.62rem] font-mono font-bold leading-none ${
                    isComplete
                      ? 'text-primary-cyan'
                      : isPartial
                        ? 'text-amber-500'
                        : 'text-dim'
                  }`}
                >
                  {isComplete ? '● 6/6' : `${nums.length}/6`}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex justify-center items-stretch gap-2.5 py-2.5 w-full flex-wrap">
          {selectedGames.map((selectedNumbers, gameIndex) => {
            const isMobileActive = gameIndex === activeMobileGameIdx;
            const isPremiumOn = Boolean(premiumGameFlags[gameIndex]);
            return (
              <div
                key={gameIndex}
                className={`${
                  isMobileActive ? 'flex' : 'hidden md:flex'
                } w-full max-w-[300px] md:w-[180px] bg-[#faf8f2] border ${
                  isPremiumOn
                    ? 'border-[#d97706] ring-2 ring-[#f59e0b]/45 border-t-[6px] border-t-[#d97706]'
                    : 'border-[#e0d9c3] border-t-[6px] border-t-[#c62828]'
                } rounded-[4px] pt-4 px-4 pb-3.5 md:px-3 md:pb-3 shadow-[0_6px_15px_rgba(0,0,0,0.35)] text-[#3e2723] font-mono relative overflow-hidden shrink-0 flex-col justify-between transition-all`}
              >
                {/* Pink sidebar line pattern */}
                <div className="absolute left-1 top-0 bottom-0 border-l border-dashed border-[#c62828]/15" />
                <div className="absolute right-1 top-0 bottom-0 border-l border-dashed border-[#c62828]/15" />

                <div>
                  {/* Header Text */}
                  <div className="text-center mb-2.5 text-[0.88rem] md:text-[0.78rem] font-bold text-[#c62828] tracking-[0.5px] flex items-center justify-center gap-1">
                    <span>
                      HACTTO - GAME {String.fromCharCode(65 + gameIndex)}
                    </span>
                    {isPremiumOn && (
                      <span className="px-1 py-0.5 rounded-[2px] bg-[#d97706] text-white text-[0.55rem] font-extrabold leading-none">
                        PRO
                      </span>
                    )}
                  </div>

                  {/* Numbers Grid */}
                  <div className="grid grid-cols-7 gap-y-1.5 gap-x-2 md:gap-y-1 md:gap-x-2 mb-0 p-0.5">
                    {Array.from({ length: 45 }, (_, i) => i + 1).map((num) => {
                      const isSelected = selectedNumbers.includes(num);
                      const isDisabled =
                        !isSelected && selectedNumbers.length >= 6;
                      return (
                        <div
                          key={num}
                          onClick={() =>
                            !isDisabled &&
                            handleNumberToggleForGame(gameIndex, num)
                          }
                          className={`flex flex-col items-center justify-center h-9 md:h-8 relative select-none ${
                            isDisabled
                              ? 'cursor-not-allowed opacity-35'
                              : 'cursor-pointer opacity-100'
                          }`}
                        >
                          {/* Number Box */}
                          <div className="w-[22px] h-[30px] md:w-[14px] md:h-[26px] border-t border-b border-[#c62828]/40 relative flex items-center justify-center text-[0.76rem] md:text-[0.62rem] font-bold text-[#c62828] bg-[#c62828]/[0.02]">
                            <div className="absolute top-0 left-0 w-px h-0.5 bg-[#c62828]/40" />
                            <div className="absolute top-0 right-0 w-px h-0.5 bg-[#c62828]/40" />
                            <div className="absolute bottom-0 left-0 w-px h-0.5 bg-[#c62828]/40" />
                            <div className="absolute bottom-0 right-0 w-px h-0.5 bg-[#c62828]/40" />
                            {num}
                          </div>

                          {/* Computer Sign Pen Stroke */}
                          {isSelected && (
                            <div className="absolute w-[3.5px] h-[31px] md:w-[3px] md:h-[27px] bg-[#1c1c1c] rounded-[1px] rotate-12 opacity-90 pointer-events-none" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Bottom Section inside the Ticket */}
                <div className="border-t border-dashed border-black/12 pt-2.5 md:pt-2 flex flex-col gap-2 md:gap-1.5 mt-2.5 md:mt-2">
                  {/* Auto / Semi-Auto Section */}
                  <div className="flex justify-between items-center">
                    <span className="text-[0.76rem] md:text-[0.68rem] font-bold text-[#c62828]">
                      반자동 채우기
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSemiAutoForGame(gameIndex)}
                      disabled={
                        selectedNumbers.length === 6 || isSaving || analyzing
                      }
                      className={`text-white border-none rounded-[3px] md:rounded-[2px] px-2.5 py-1 md:px-1.5 md:py-0.5 text-[0.72rem] md:text-[0.62rem] font-bold ${
                        selectedNumbers.length === 6
                          ? 'bg-[#ccc] cursor-not-allowed'
                          : 'bg-[#c62828] cursor-pointer'
                      }`}
                    >
                      자동
                    </button>
                  </div>

                  {/* PREMIUM Slip Analysis Toggle Section */}
                  <div className="flex justify-between items-center">
                    <span className="text-[0.74rem] md:text-[0.65rem] font-extrabold text-[#b45309]">
                      PREMIUM
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={isPremiumOn}
                      onClick={() => handleTogglePremiumForGame(gameIndex)}
                      disabled={isSaving || analyzing}
                      title="ON 시 선택번호 분석하기에서 용지 선 연결 판독 + PREMIUM 정량 분석을 함께 실행합니다."
                      className={`border rounded-[3px] md:rounded-[2px] px-2 py-1 md:px-1.5 md:py-0.5 text-[0.68rem] md:text-[0.58rem] font-extrabold tracking-tight transition-all cursor-pointer ${
                        isPremiumOn
                          ? 'bg-linear-to-r from-[#d97706] to-[#f59e0b] border-[#b45309] text-white shadow-sm'
                          : 'bg-white border-[#d97706]/50 text-[#b45309] hover:bg-[#fef3c7]'
                      }`}
                    >
                      {isPremiumOn ? 'ON' : 'OFF'}
                    </button>
                  </div>

                  {/* Reset Section */}
                  <div className="flex justify-between items-center">
                    <span className="text-[0.76rem] md:text-[0.68rem] font-bold text-[#555]">
                      초기화
                    </span>
                    <button
                      type="button"
                      onClick={() => handleResetForGame(gameIndex)}
                      disabled={selectedNumbers.length === 0}
                      className={`text-white border-none rounded-[3px] md:rounded-[2px] px-2.5 py-1 md:px-1.5 md:py-0.5 text-[0.72rem] md:text-[0.62rem] font-bold ${
                        selectedNumbers.length === 0
                          ? 'bg-[#ccc] cursor-not-allowed'
                          : 'bg-[#3e2723] cursor-pointer'
                      }`}
                    >
                      리셋
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Portals for modals */}
        {showConfirmModal &&
          createPortal(
            <div className="admin-modal-overlay z-[1100]!">
              <div className="glass-card admin-modal-content max-w-[440px]! text-center overflow-hidden">
                <div className="status-icon bg-primary-purple/10! border! border-primary-purple/40! text-primary-purple! mb-5! inline-flex! w-14! h-14! rounded-full items-center justify-center">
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
                    <circle cx="12" cy="12" r="10" />
                    <line x1="12" y1="16" x2="12" y2="12" />
                    <line x1="12" y1="8" x2="12.01" y2="8" />
                  </svg>
                </div>

                <h2 className="access-title text-[1.35rem]! mb-2! text-main font-bold">
                  예측 번호 분석
                </h2>

                <p className="access-desc text-[0.88rem]! mb-4! leading-[1.6] text-muted">
                  선택하신{' '}
                  <strong className="text-main font-bold">
                    {selectedGames.filter((game) => game.length === 6).length}개
                  </strong>{' '}
                  게임의 번호를 심층 분석하시겠습니까?
                </p>

                {/* HON Status Card */}
                {(() => {
                  const completedEntries = selectedGames
                    .map((g, idx) =>
                      g.length === 6
                        ? {
                            label: `GAME ${String.fromCharCode(65 + idx)}`,
                            isPremium: Boolean(premiumGameFlags[idx]),
                          }
                        : null,
                    )
                    .filter(
                      (item): item is { label: string; isPremium: boolean } =>
                        item !== null,
                    );

                  const premiumEntries = completedEntries.filter(
                    (e) => e.isPremium,
                  );
                  const basicEntries = completedEntries.filter(
                    (e) => !e.isPremium,
                  );
                  const isSubscriber = Boolean(premiumAccess?.isSubscriber);
                  const requiredHon = isSubscriber
                    ? 0
                    : basicEntries.length * 5 +
                      premiumEntries.length * slipAnalysisHonCost;
                  const remainingHon = totalHon - requiredHon;
                  const isInsufficient =
                    !isSubscriber && totalHon < requiredHon;
                  const isMonthlyExceeded =
                    Boolean(premiumAccess?.gateEnabled) &&
                    !isSubscriber &&
                    premiumEntries.length > monthlyRemainingCount;

                  return (
                    <>
                      <div className="bg-surface/80 rounded-xl p-3.5 mb-6 border border-glass-border flex flex-col gap-2 text-left">
                        {premiumEntries.length > 0 && (
                          <div className="flex justify-between items-center text-[0.82rem] gap-2">
                            <span className="text-amber-400 font-bold flex items-center gap-1.5">
                              <PremiumBadge />
                              <span>분석 ({premiumEntries.length}게임)</span>
                            </span>
                            <span className="font-bold text-amber-400 text-right">
                              {premiumEntries.map((e) => e.label).join(', ')}
                            </span>
                          </div>
                        )}
                        {basicEntries.length > 0 && (
                          <div className="flex justify-between items-center text-[0.82rem] gap-2">
                            <span className="text-muted font-semibold">
                              기본 분석 ({basicEntries.length}게임)
                            </span>
                            <span className="font-bold text-primary-cyan text-right">
                              {basicEntries.map((e) => e.label).join(', ')}
                            </span>
                          </div>
                        )}
                        <div className="flex justify-between items-center text-[0.85rem] border-t border-glass-border/40 pt-2">
                          <span className="text-muted">현재 보유 HON</span>
                          <span className="font-semibold text-main">
                            {totalHon.toLocaleString()} HON
                          </span>
                        </div>
                        <div className="flex justify-between items-center text-[0.85rem]">
                          <span className="text-muted">차감 예정 HON</span>
                          <span
                            className={`font-bold ${
                              isSubscriber
                                ? 'text-amber-400'
                                : 'text-primary-purple'
                            }`}
                          >
                            {isSubscriber
                              ? '0 HON (구독자 무료)'
                              : `-${requiredHon} HON`}
                          </span>
                        </div>
                        {!isSubscriber && (
                          <div className="flex justify-between items-center text-[0.85rem] border-t border-glass-border/40 pt-2">
                            <span className="text-muted">차감 후 잔여 HON</span>
                            <span
                              className={`font-bold ${
                                isInsufficient ? 'text-error' : 'text-main'
                              }`}
                            >
                              {Math.max(0, remainingHon).toLocaleString()} HON
                            </span>
                          </div>
                        )}
                        {premiumAccess?.gateEnabled &&
                          !isSubscriber &&
                          premiumEntries.length > 0 && (
                            <div className="flex justify-between items-center text-[0.76rem] pt-1">
                              <span className="text-dim">
                                이번 달 PREMIUM 잔여 한도
                              </span>
                              <span
                                className={`font-bold ${
                                  isMonthlyExceeded
                                    ? 'text-error'
                                    : 'text-amber-400'
                                }`}
                              >
                                {monthlyRemainingCount} / {monthlyLimitCount}회
                              </span>
                            </div>
                          )}
                        {isInsufficient && (
                          <p className="text-[0.75rem] text-error font-medium mt-1 mb-0 text-center">
                            ※ 보유 HON이 부족합니다.
                          </p>
                        )}
                        {isMonthlyExceeded && (
                          <p className="text-[0.75rem] text-error font-medium mt-1 mb-0 text-center">
                            ※ 선택한 PREMIUM 게임 수({premiumEntries.length}
                            개)가 이번 달 잔여 한도({monthlyRemainingCount}회)를
                            초과했습니다.
                          </p>
                        )}
                      </div>

                      <div className="flex gap-2.5 w-full">
                        {isMonthlyExceeded ? (
                          <button
                            type="button"
                            className="flex-1 h-[42px] flex items-center justify-center bg-linear-to-r from-amber-500 to-yellow-500 text-slate-950 font-extrabold border-none rounded-lg cursor-pointer transition-all hover:brightness-105"
                            onClick={() => {
                              setShowConfirmModal(false);
                              setPaymentModalHighlight('SUBSCRIPTION');
                              setShowPaymentModal(true);
                            }}
                          >
                            구독하고 무제한 이용하기
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="flex-1 h-[42px] flex items-center justify-center bg-linear-to-br from-primary-purple to-[#7c3aed] text-white shadow-[0_4px_15px_var(--primary-purple-glow)] font-semibold border-none rounded-lg cursor-pointer transition-all duration-300 hover:-translate-y-0.5"
                            onClick={handlePerformAnalysis}
                          >
                            분석하기
                          </button>
                        )}
                        <button
                          type="button"
                          className="btn-neon btn-outline flex-1 p-0! h-[42px] flex items-center justify-center m-0 rounded-lg! cursor-pointer"
                          onClick={() => setShowConfirmModal(false)}
                        >
                          취소
                        </button>
                      </div>
                    </>
                  );
                })()}
              </div>
            </div>,
            document.body,
          )}

        {analyzedResults.length > 0 &&
          createPortal(
            <div className="admin-modal-overlay overflow-hidden flex items-center justify-center fixed inset-0 z-[1000]">
              {/* Desktop Floating Pagination Left Button */}
              <button
                type="button"
                onClick={() =>
                  setCurrentAnalysisIndex((prev) => Math.max(0, prev - 1))
                }
                disabled={currentAnalysisIndex === 0}
                className={`hidden md:flex absolute left-[calc(50%-460px)] top-1/2 -translate-y-1/2 w-14 h-14 rounded-full border border-glass-border text-[1.2rem] font-bold items-center justify-center z-[1010] transition-all duration-200 ${
                  currentAnalysisIndex === 0
                    ? 'bg-surface text-dim/40 cursor-not-allowed shadow-none'
                    : 'bg-surface-hover text-main cursor-pointer shadow-glass hover:bg-surface-elevated'
                }`}
              >
                &lt;
              </button>

              {/* Main Content Box */}
              <div className="max-w-[780px] w-[94%] sm:w-[90%] max-h-[88dvh] overflow-y-auto relative mx-auto z-[1005] py-4 px-1">
                {/* Header Row: Contains Inline Mobile Pagination + Result Indicator (Center) and Close Button (Right) */}
                <div className="flex justify-between sm:justify-center items-center relative mb-3 px-1 w-full">
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentAnalysisIndex((prev) => Math.max(0, prev - 1))
                      }
                      disabled={currentAnalysisIndex === 0}
                      className={`md:hidden flex h-8 w-8 items-center justify-center rounded-lg border border-glass-border text-sm font-bold transition-colors ${
                        currentAnalysisIndex === 0
                          ? 'bg-surface text-dim/40 cursor-not-allowed'
                          : 'bg-card text-main cursor-pointer hover:bg-surface-hover'
                      }`}
                      aria-label="이전 결과"
                    >
                      &lt;
                    </button>
                    <div className="flex items-center gap-2 text-muted text-[0.9rem] sm:text-[0.95rem] font-semibold">
                      <span>
                        결과 {currentAnalysisIndex + 1} /{' '}
                        {analyzedResults.length}
                      </span>
                      <span className="text-xs font-bold text-main">
                        GAME{' '}
                        {String.fromCharCode(
                          65 +
                            (analyzedResults[currentAnalysisIndex]
                              ?.originalIndex ?? currentAnalysisIndex),
                        )}
                      </span>
                      {analyzedResults[currentAnalysisIndex]?.isPremium ? (
                        <PremiumBadge />
                      ) : (
                        <span className="px-2 py-0.5 rounded-full text-[0.68rem] font-bold bg-surface border border-glass-border text-muted">
                          기본 분석
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setCurrentAnalysisIndex((prev) =>
                          Math.min(analyzedResults.length - 1, prev + 1),
                        )
                      }
                      disabled={
                        currentAnalysisIndex === analyzedResults.length - 1
                      }
                      className={`md:hidden flex h-8 w-8 items-center justify-center rounded-lg border border-glass-border text-sm font-bold transition-colors ${
                        currentAnalysisIndex === analyzedResults.length - 1
                          ? 'bg-surface text-dim/40 cursor-not-allowed'
                          : 'bg-card text-main cursor-pointer hover:bg-surface-hover'
                      }`}
                      aria-label="다음 결과"
                    >
                      &gt;
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const totalCount = analyzedResults.length;
                      const savedCount = Object.keys(savedPredictionIds).length;
                      if (savedCount < totalCount) {
                        setShowWarningModal(true);
                      } else {
                        setAnalyzedResults([]);
                      }
                    }}
                    className="sm:absolute sm:right-0 bg-card/90 sm:bg-transparent border border-glass-border sm:border-none rounded-lg px-2.5 py-1 sm:p-1 text-muted hover:text-main cursor-pointer flex items-center gap-1.5 transition-colors duration-200 z-[110] text-[0.85rem] sm:text-[0.9rem] font-bold"
                  >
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
                      <line x1="18" y1="6" x2="6" y2="18"></line>
                      <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                    <span>닫기</span>
                  </button>
                </div>

                {analyzedResults[currentAnalysisIndex]?.isPremium &&
                  analyzedResults[currentAnalysisIndex]?.geometry &&
                  analyzedResults[currentAnalysisIndex]?.insight && (
                    <PremiumSlipAnalysisSection
                      gameLabel={`GAME ${String.fromCharCode(
                        65 +
                          (analyzedResults[currentAnalysisIndex]
                            ?.originalIndex ?? currentAnalysisIndex),
                      )}`}
                      numbers={analyzedResults[currentAnalysisIndex].numbers}
                      geometry={analyzedResults[currentAnalysisIndex].geometry}
                      insight={analyzedResults[currentAnalysisIndex].insight}
                    />
                  )}

                <PersonalAnalysisCard
                  numbers={analyzedResults[currentAnalysisIndex].numbers}
                  analysis={analyzedResults[currentAnalysisIndex].analysis}
                  onSave={handleSaveCurrent}
                  isSaving={isSaving}
                  isSaved={
                    savedPredictionIds[currentAnalysisIndex] !== undefined
                  }
                />
              </div>

              {/* Desktop Floating Pagination Right Button */}
              <button
                type="button"
                onClick={() =>
                  setCurrentAnalysisIndex((prev) =>
                    Math.min(analyzedResults.length - 1, prev + 1),
                  )
                }
                disabled={currentAnalysisIndex === analyzedResults.length - 1}
                className={`hidden md:flex absolute right-[calc(50%-460px)] top-1/2 -translate-y-1/2 w-14 h-14 rounded-full border border-glass-border text-[1.2rem] font-bold items-center justify-center z-[1010] transition-all duration-200 ${
                  currentAnalysisIndex === analyzedResults.length - 1
                    ? 'bg-surface text-dim/40 cursor-not-allowed shadow-none'
                    : 'bg-surface-hover text-main cursor-pointer shadow-glass hover:bg-surface-elevated'
                }`}
              >
                &gt;
              </button>
            </div>,
            document.body,
          )}

        {showWarningModal &&
          createPortal(
            <div className="admin-modal-overlay z-[1100]!">
              <div className="glass-card admin-modal-content max-w-[440px]! text-center overflow-hidden">
                {/* Warning Icon */}
                <div className="status-icon bg-error/10! border! border-error! text-error! mb-5! inline-flex! w-14! h-14! rounded-full items-center justify-center">
                  <svg
                    width="32"
                    height="32"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                  </svg>
                </div>

                <h2 className="access-title text-[1.35rem]! mb-2! text-main font-bold">
                  저장하지 않고 종료하시겠습니까?
                </h2>

                <p className="access-desc text-[0.88rem]! mb-6! leading-[1.6] text-muted">
                  저장하지 않고 종료하시면 분석 혼만 사용되고 예측번호가
                  보관되지 않습니다. 정말 종료하시겠습니까?
                </p>

                {/* Action Buttons */}
                <div className="flex gap-2.5 w-full">
                  <button
                    type="button"
                    className="flex-1 h-[42px] flex items-center justify-center bg-linear-to-br from-error to-[#b91c1c] text-white shadow-[0_4px_15px_rgba(239,68,68,0.3)] font-semibold border-none rounded-lg cursor-pointer transition-all duration-300 hover:-translate-y-0.5"
                    onClick={() => {
                      setShowWarningModal(false);
                      setAnalyzedResults([]);
                    }}
                  >
                    종료하기 (저장 안 함)
                  </button>
                  <button
                    type="button"
                    className="btn-neon btn-outline flex-1 p-0! h-[42px] flex items-center justify-center m-0 rounded-lg! cursor-pointer"
                    onClick={() => setShowWarningModal(false)}
                  >
                    머무르기
                  </button>
                </div>
              </div>
            </div>,
            document.body,
          )}
      </div>
    );
  };

  const selectedAlgoObj = algorithmTypes.find(
    (a) => (typeof a === 'object' ? a.type : a) === generatingAlgo,
  );
  const currentAlgoComplexity = selectedAlgoObj?.complexity || 0;
  const currentAlgoName =
    selectedAlgoObj?.name ||
    (typeof selectedAlgoObj === 'object'
      ? parseAlgorithmName(selectedAlgoObj.type)
      : parseAlgorithmName(generatingAlgo));

  return (
    <div className="flex flex-col">
      <div className="mb-4">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-main tracking-tight m-0">
          AI 예측번호 분석기
        </h1>
      </div>

      {renderSubTabs()}

      {activeSubTab === 'generate' && (
        <>
          <p className="text-sm text-dim mb-5">
            사용하고자 하는 하이퍼-파라미터 알고리즘을 선택한 후 번호를
            생성해주십시오. 결과는 내 계정에 즉시 아카이빙되며, 언제든지
            마이페이지에서 확인할 수 있습니다.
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
                      {isPremiumAlgorithm(
                        selectedAlgoObj || generatingAlgo,
                      ) && <PremiumBadge />}
                      {parseAlgorithmName(
                        algorithmTypes.find(
                          (a) =>
                            (typeof a === 'object' ? a.type : a) ===
                            generatingAlgo,
                        ) || generatingAlgo,
                      )}
                      {generatingAlgo && (
                        <span className="text-[0.68rem] font-bold px-1.5 py-0.5 rounded bg-surface-hover text-muted border border-glass-border-strong">
                          {currentAlgoComplexity > 0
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
                              groupName === 'PREMIUM'
                                ? 'text-amber-400'
                                : 'text-primary-cyan'
                            }`}
                          >
                            <span className="inline-flex items-center gap-1.5">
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
                              {groupName === 'PREMIUM'
                                ? 'PREMIUM 고도화 수학·연결성 분석형'
                                : groupName === 'WEIGHTS'
                                  ? '가중치 분석형'
                                  : groupName === 'FREQUENCY'
                                    ? '빈도 분석형'
                                    : '균형 분석형'}
                            </span>
                            {groupName === 'PREMIUM' && (
                              <span className="text-[0.65rem] text-amber-400/80 font-semibold">
                                10~30 HON
                              </span>
                            )}
                          </div>
                          {/* 그룹 내 아이템 */}
                          {types.map((algo) => {
                            const type =
                              typeof algo === 'object' ? algo.type : algo;
                            const badge = getBadgeDetails(type);
                            const isSelected = generatingAlgo === type;
                            const isPrem = isPremiumAlgorithm(algo);
                            const algoHon =
                              typeof algo === 'object' && algo.complexity
                                ? `${algo.complexity} HON`
                                : badge.text;
                            return (
                              <div
                                key={type}
                                className={`custom-select-option ${isSelected ? 'selected' : ''} px-3.5 py-2.5 rounded-lg cursor-pointer transition-all duration-150 flex justify-between items-center text-left border-l-[3px] ${
                                  isSelected
                                    ? 'border-l-yellow-400 bg-yellow-400/10'
                                    : 'border-l-transparent bg-transparent hover:bg-surface-hover hover:border-l-glass-border-strong'
                                }`}
                                onClick={() => {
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
                                      ? 'text-yellow-600 dark:text-yellow-400'
                                      : 'text-main'
                                  }`}
                                >
                                  {isPrem && (
                                    <PremiumBadge showTooltip={false} />
                                  )}
                                  {parseAlgorithmName(algo)}
                                </span>
                                <span
                                  className={`text-[0.65rem] font-bold px-1.5 py-0.5 rounded whitespace-nowrap border ${
                                    isPrem
                                      ? 'bg-amber-500/15 text-amber-400 border-amber-400/35'
                                      : 'bg-surface-hover text-muted border-glass-border-strong'
                                  }`}
                                >
                                  {algoHon}
                                </span>
                              </div>
                            );
                          })}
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
                      <div className="text-right">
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
                              className="flex items-center gap-3 bg-surface-hover px-3 py-2 rounded-lg"
                            >
                              <span className="text-[0.78rem] font-semibold text-muted w-[60px]">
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
                                className={`flex-1 cursor-pointer ${
                                  currentWeightsSum === 100
                                    ? 'accent-success'
                                    : 'accent-primary-cyan'
                                }`}
                              />
                              <span className="text-[0.8rem] font-bold text-main w-[35px] text-right">
                                {weight}%
                              </span>
                            </div>
                          ))}
                        </div>

                        {/* Save / Reset Actions */}
                        <div className="flex gap-2.5 mt-4 border-t border-glass-border pt-3.5">
                          <button
                            type="button"
                            className="btn-neon btn-outline flex-1 h-9 px-3! py-0! text-[0.8rem]!"
                            onClick={handleResetWeights}
                          >
                            기본값 재설정
                          </button>
                          <button
                            type="button"
                            onClick={handleSaveWeights}
                            disabled={
                              savingWeights || currentWeightsSum !== 100
                            }
                            className={`flex-[2] h-9 px-3 text-[0.8rem] font-semibold rounded-[10px] border-none transition-all duration-300 ${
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

              {isPremiumAlgorithm(selectedAlgoObj || generatingAlgo) && (
                <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-4 py-3 mb-4 text-left flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <PremiumBadge />
                    <span className="text-xs font-bold text-amber-400">
                      {premiumAccess?.isSubscriber
                        ? '정기 구독 혜택 적용 중 · 모든 PREMIUM 알고리즘 무제한 무료 이용 가능'
                        : premiumAccess?.gateEnabled
                          ? monthlyRemainingCount > 0
                            ? `비구독자 월간 PREMIUM 한도 ${monthlyRemainingCount}/${monthlyLimitCount}회 남음 (매월 1일 초기화)`
                            : `이번 달 PREMIUM 이용 한도(${monthlyLimitCount}회)를 모두 사용하셨습니다 · 정기 구독 시 무제한 무료`
                          : '고도화 수학·연결성 심층 분석 알고리즘 (5~15 HON)'}
                    </span>
                  </div>
                  <span className="text-[0.68rem] text-dim">
                    ※ 통계적 연결 구조 분석 기반이며 당첨을 보장하지 않습니다.
                  </span>
                </div>
              )}

              <p className="text-[0.8rem] text-dim text-center mb-3 mt-2">
                {premiumAccess?.isSubscriber ? (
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
                    {isPremiumAlgorithm(selectedAlgoObj || generatingAlgo) &&
                      premiumAccess?.gateEnabled &&
                      monthlyRemainingCount > 0 && (
                        <span className="text-amber-400 font-semibold ml-1.5">
                          (이번 달 잔여 {monthlyRemainingCount}/
                          {monthlyLimitCount}회)
                        </span>
                      )}
                  </>
                )}
              </p>

              {isPremiumAlgorithm(selectedAlgoObj || generatingAlgo) &&
              premiumAccess?.gateEnabled &&
              !premiumAccess.isSubscriber &&
              monthlyRemainingCount === 0 ? (
                <button
                  className="btn-neon btn-cyan h-12"
                  onClick={() => {
                    requireAuthAction(() => {
                      setPaymentModalHighlight('SUBSCRIPTION');
                      setShowPaymentModal(true);
                    });
                  }}
                >
                  월간/연간 구독하고 무제한 이용하기
                </button>
              ) : (
                <button
                  className="btn-neon btn-cyan h-12"
                  onClick={() => {
                    requireAuthAction(() => {
                      setShowGenerateConfirmModal(true);
                    });
                  }}
                  disabled={generating || algorithmTypes.length === 0}
                >
                  {generating ? '최적 조합 연산 중...' : '예측번호 생성하기'}
                </button>
              )}
            </div>
          )}
        </>
      )}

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
                예측 번호 생성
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
                    -{currentAlgoComplexity} HON
                  </span>
                </div>
                <div className="flex justify-between items-center text-[0.85rem] border-t border-glass-border/40 pt-2">
                  <span className="text-muted">차감 후 잔여 HON</span>
                  <span
                    className={`font-bold ${
                      totalHon < currentAlgoComplexity
                        ? 'text-error'
                        : 'text-main'
                    }`}
                  >
                    {Math.max(
                      0,
                      totalHon - currentAlgoComplexity,
                    ).toLocaleString()}{' '}
                    HON
                  </span>
                </div>
                {totalHon < currentAlgoComplexity && (
                  <p className="text-[0.75rem] text-error font-medium mt-1 mb-0 text-center">
                    ※ 보유 HON이 부족합니다.
                  </p>
                )}
              </div>

              <div className="flex gap-2.5 w-full">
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
              </div>
            </div>
          </div>,
          document.body,
        )}

      {activeSubTab === 'analyze' && (
        <>
          <p className="access-desc text-[0.88rem]! mb-4!">
            직접 원하는 예측 번호 조합을 수동으로 입력하여 분석하고 저장할 수
            있습니다. 반자동 기능을 사용하여 일부만 정하고 나머지를 무작위로
            채울 수도 있습니다.
          </p>
          {renderAnalyze()}
        </>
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

              <div className="px-8 pb-8 pt-0 shrink-0">
                <button
                  type="button"
                  className="w-full h-[42px] flex items-center justify-center bg-linear-to-br from-primary-purple to-[#7c3aed] shadow-[0_4px_15px_var(--primary-purple-glow)] text-white font-semibold text-[0.9rem] rounded-[10px] border-none cursor-pointer transition-all duration-300 hover:-translate-y-0.5"
                  onClick={() => setGeneratedNumbers(null)}
                >
                  확인
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      <PaymentModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        onSuccess={() => {
          checkIpStatus(true);
          fetchPremiumAccessStatus();
        }}
        initialHighlight={paymentModalHighlight}
      />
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
