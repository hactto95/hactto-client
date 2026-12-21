import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { useApp } from '../../context/AppContext';
import { useAuth, authFetch } from '../../context/AuthContext';
import { API_BASE_URL } from '../../utils';
import {
  clearGuestTrialToken,
  getGuestTrialToken,
  markGuestTrialUsed,
  PREMIUM_TRIAL_BLOCKED_MODAL,
  setGuestTrialToken,
} from '../../utils/guestTrial';
import { PersonalAnalysisCard } from '../../components/PersonalAnalysisCard';
import { PremiumBadge } from '../../components/PremiumBadge';
import { UltraPremiumBadge } from '../../components/UltraPremiumBadge';
import { PremiumSlipAnalysisSection } from '../../components/PremiumSlipAnalysisModal';
import {
  UltraPremiumSlipAnalysisSection,
  type UltraSlipAnalysisData,
} from '../../components/UltraPremiumSlipAnalysisSection';
import { PaymentModal } from '../../components/PaymentModal';
import { WinningNumberPickerModal } from '../../components/Analyze/WinningNumberPickerModal';
import {
  MyPredictionPickerModal,
  type PickedSourceTier,
} from '../../components/Analyze/MyPredictionPickerModal';
import {
  AlertCircleIcon,
  ArchiveBoxIcon,
  CheckIcon,
  CloseIcon,
  HistoryClockIcon,
} from '../../components/Archive/ArchiveIcons';
import { fetchArchive } from '../../services/archiveApi';
import { addPortfolioItem } from '../../services/workspaceApi';
import { SEO } from '../../components/SEO';
import { LottoScanModal } from '../../components/LottoScanModal';
import {
  normalizeComboKey,
  type ArchiveFolder,
  type ArchiveItemSummary,
} from '../../types/archive';

const NORMAL_HON_COST = 5;
const DEFAULT_PREMIUM_HON_COST = 10;
const PREMIUM_UPGRADE_HON_COST = 5;

type GameAnalysisTier = 'NORMAL' | 'PREMIUM' | 'ULTRA_PREMIUM';

type SlotStatus =
  | 'INCOMPLETE'
  | 'NEW'
  | 'NORMAL_DONE_BLOCKED'
  | 'NORMAL_DONE_UPGRADE'
  | 'NORMAL_DONE_UPGRADE_ULTRA'
  | 'PREMIUM_DONE_BLOCKED'
  | 'PREMIUM_DONE_UPGRADE_ULTRA'
  | 'ULTRA_PREMIUM_DONE_BLOCKED'
  | 'INTRA_DUPLICATE';

interface AnalyzedEntry {
  id: number;
  episode: number;
  numbers: number[];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  analysis: any;
  isPremium: boolean;
  isUltraPremium?: boolean;
  upgraded?: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  geometry?: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  insight?: any;
  ultraAnalysis?: UltraSlipAnalysisData;
  originalIndex: number;
}

export function Analyze() {
  const { showAlert, checkIpStatus, freeHon, paidHon, subscription } = useApp();
  const { isAuthenticated, requireAuthAction } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const navState = location.state as {
    prefillGameA?: number[];
    prefillSourceLabel?: string;
    scannedGames?: number[][];
    scannedEpisode?: number | null;
    trialToken?: string;
  } | null;

  const [guestTrialToken, setGuestTrialTokenState] = useState<string | null>(
    () => {
      if (navState?.trialToken) {
        setGuestTrialToken('analyze', navState.trialToken);
        return navState.trialToken;
      }
      return getGuestTrialToken('analyze');
    },
  );

  const [activeMobileGameIdx, setActiveMobileGameIdx] = useState<number>(0);
  const [selectedGames, setSelectedGames] = useState<number[][]>(() => {
    if (
      Array.isArray(navState?.scannedGames) &&
      navState.scannedGames.length > 0
    ) {
      return Array.from({ length: 5 }, (_, idx) => {
        const g = navState.scannedGames?.[idx];
        return Array.isArray(g) && g.length === 6
          ? [...g].sort((a, b) => a - b)
          : [];
      });
    }
    if (
      Array.isArray(navState?.prefillGameA) &&
      navState.prefillGameA.length === 6
    ) {
      return [[...navState.prefillGameA].sort((a, b) => a - b), [], [], [], []];
    }
    return [[], [], [], [], []];
  });
  const [gameSourceLabels, setGameSourceLabels] = useState<(string | null)[]>(
    () => {
      if (
        Array.isArray(navState?.scannedGames) &&
        navState.scannedGames.length > 0
      ) {
        const prefix = navState.scannedEpisode
          ? `제 ${navState.scannedEpisode}회 QR 스캔`
          : 'QR 용지 스캔';
        return Array.from({ length: 5 }, (_, idx) =>
          navState.scannedGames?.[idx]?.length === 6 ? prefix : null,
        );
      }
      return [navState?.prefillSourceLabel ?? null, null, null, null, null];
    },
  );
  const [gameTiers, setGameTiers] = useState<GameAnalysisTier[]>([
    'NORMAL',
    'NORMAL',
    'NORMAL',
    'NORMAL',
    'NORMAL',
  ]);

  const [premiumAccess, setPremiumAccess] = useState<{
    isSubscriber: boolean;
    slipAnalysisHon?: number;
  } | null>(null);

  const [archiveItems, setArchiveItems] = useState<ArchiveItemSummary[]>([]);
  const [archiveFolders, setArchiveFolders] = useState<ArchiveFolder[]>([]);
  const [currentEpisode, setCurrentEpisode] = useState<number>(0);
  const [archiveLoading, setArchiveLoading] = useState<boolean>(false);

  const [pickerTargetIdx, setPickerTargetIdx] = useState<number | null>(null);
  const [showWinningPicker, setShowWinningPicker] = useState(false);
  const [showMyPredictionPicker, setShowMyPredictionPicker] = useState(false);
  const [showScanModal, setShowScanModal] = useState(false);

  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzedResults, setAnalyzedResults] = useState<AnalyzedEntry[]>([]);
  const [currentAnalysisIndex, setCurrentAnalysisIndex] = useState<number>(0);

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentModalHighlight, setPaymentModalHighlight] = useState<
    'HON' | 'SUBSCRIPTION' | undefined
  >(undefined);

  const totalHon = (freeHon || 0) + (paidHon || 0);
  const slipAnalysisHonCost =
    premiumAccess?.slipAnalysisHon ?? DEFAULT_PREMIUM_HON_COST;

  useEffect(() => {
    if (
      Array.isArray(navState?.prefillGameA) &&
      navState.prefillGameA.length === 6
    ) {
      showAlert('success', '선택한 번호가 GAME A에 입력되었습니다.');
    }
  }, [navState, showAlert]);

  const refreshPremiumAccess = useCallback(async () => {
    if (!isAuthenticated) {
      setPremiumAccess(null);
      return;
    }
    try {
      const res = await authFetch(`${API_BASE_URL}/algorithms/premium/access`);
      if (res.ok) {
        const data = await res.json();
        setPremiumAccess(data.data ?? data);
      }
    } catch {
      // ignore
    }
  }, [isAuthenticated]);

  const refreshArchiveContext = useCallback(async () => {
    if (!isAuthenticated) {
      setArchiveItems([]);
      setArchiveFolders([]);
      return;
    }
    setArchiveLoading(true);
    try {
      const data = await fetchArchive();
      setCurrentEpisode(data.currentEpisode);
      setArchiveFolders(data.folders);
      setArchiveItems(data.items);
    } catch {
      // ignore
    } finally {
      setArchiveLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refreshPremiumAccess();
      void refreshArchiveContext();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refreshPremiumAccess, refreshArchiveContext]);

  // Map of combinations already analyzed in currentEpisode
  const currentEpisodeAnalyzedMap = useMemo(() => {
    const map = new Map<
      string,
      { id: number; isPremium: boolean; isUltraPremium: boolean }
    >();
    if (!currentEpisode) return map;
    for (const item of archiveItems) {
      if (item.itemType === 'PERSONAL' && item.episode === currentEpisode) {
        const key = normalizeComboKey(item.numbers);
        const existing = map.get(key);
        const itemUltra = Boolean(item.isUltraPremium);
        if (
          !existing ||
          itemUltra ||
          (item.isPremium && !existing.isUltraPremium)
        ) {
          map.set(key, {
            id: item.id,
            isPremium: item.isPremium || itemUltra,
            isUltraPremium: itemUltra,
          });
        }
      }
    }
    return map;
  }, [archiveItems, currentEpisode]);

  // Compute per-slot duplicate / upgrade status
  const slotMeta = useMemo(() => {
    const keyCounts = new Map<string, number>();
    selectedGames.forEach((nums) => {
      if (nums.length === 6) {
        const key = normalizeComboKey(nums);
        keyCounts.set(key, (keyCounts.get(key) ?? 0) + 1);
      }
    });

    return selectedGames.map((nums, idx) => {
      if (nums.length !== 6) {
        return { status: 'INCOMPLETE' as SlotStatus, existing: null };
      }
      const key = normalizeComboKey(nums);
      if ((keyCounts.get(key) ?? 0) > 1) {
        return { status: 'INTRA_DUPLICATE' as SlotStatus, existing: null };
      }
      const existing = currentEpisodeAnalyzedMap.get(key) ?? null;
      if (!existing) {
        return { status: 'NEW' as SlotStatus, existing: null };
      }
      const tier = gameTiers[idx];
      if (existing.isUltraPremium) {
        return {
          status: 'ULTRA_PREMIUM_DONE_BLOCKED' as SlotStatus,
          existing,
        };
      }
      if (existing.isPremium) {
        if (tier === 'ULTRA_PREMIUM') {
          return {
            status: 'PREMIUM_DONE_UPGRADE_ULTRA' as SlotStatus,
            existing,
          };
        }
        return { status: 'PREMIUM_DONE_BLOCKED' as SlotStatus, existing };
      }
      if (tier === 'ULTRA_PREMIUM') {
        return {
          status: 'NORMAL_DONE_UPGRADE_ULTRA' as SlotStatus,
          existing,
        };
      }
      if (tier === 'PREMIUM') {
        return { status: 'NORMAL_DONE_UPGRADE' as SlotStatus, existing };
      }
      return { status: 'NORMAL_DONE_BLOCKED' as SlotStatus, existing };
    });
  }, [selectedGames, gameTiers, currentEpisodeAnalyzedMap]);

  // Auto-reset tier to NORMAL if slot is already ULTRA_PREMIUM_DONE
  useEffect(() => {
    slotMeta.forEach((m, idx) => {
      if (
        m.status === 'ULTRA_PREMIUM_DONE_BLOCKED' &&
        gameTiers[idx] !== 'NORMAL'
      ) {
        setGameTiers((prev) => {
          const next = [...prev];
          next[idx] = 'NORMAL';
          return next;
        });
      }
    });
  }, [slotMeta, gameTiers]);

  const handleCloseResultsModal = useCallback(() => {
    setAnalyzedResults([]);
    setCurrentAnalysisIndex(0);
  }, []);

  // ESC key support
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (showConfirmModal) {
          setShowConfirmModal(false);
        } else if (analyzedResults.length > 0) {
          handleCloseResultsModal();
        }
      }
    };
    if (showConfirmModal || analyzedResults.length > 0) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showConfirmModal, analyzedResults.length, handleCloseResultsModal]);

  const completedEntries = useMemo(
    () =>
      selectedGames
        .map((numbers, idx) => ({
          numbers,
          idx,
          label: `GAME ${String.fromCharCode(65 + idx)}`,
          tier: gameTiers[idx],
          isPremium: gameTiers[idx] === 'PREMIUM',
          isUltraPremium: gameTiers[idx] === 'ULTRA_PREMIUM',
          meta: slotMeta[idx],
        }))
        .filter((e) => e.numbers.length === 6),
    [selectedGames, gameTiers, slotMeta],
  );

  const blockedEntries = useMemo(
    () =>
      completedEntries.filter(
        (e) =>
          e.meta.status === 'NORMAL_DONE_BLOCKED' ||
          e.meta.status === 'PREMIUM_DONE_BLOCKED' ||
          e.meta.status === 'ULTRA_PREMIUM_DONE_BLOCKED' ||
          e.meta.status === 'INTRA_DUPLICATE',
      ),
    [completedEntries],
  );

  const basicNewEntries = useMemo(
    () =>
      completedEntries.filter(
        (e) => e.meta.status === 'NEW' && e.tier === 'NORMAL',
      ),
    [completedEntries],
  );

  const premiumNewEntries = useMemo(
    () =>
      completedEntries.filter(
        (e) => e.meta.status === 'NEW' && e.tier === 'PREMIUM',
      ),
    [completedEntries],
  );

  const premiumUpgradeEntries = useMemo(
    () =>
      completedEntries.filter(
        (e) => e.meta.status === 'NORMAL_DONE_UPGRADE' && e.tier === 'PREMIUM',
      ),
    [completedEntries],
  );

  const ultraEntries = useMemo(
    () =>
      completedEntries.filter(
        (e) =>
          e.tier === 'ULTRA_PREMIUM' &&
          (e.meta.status === 'NEW' ||
            e.meta.status === 'NORMAL_DONE_UPGRADE_ULTRA' ||
            e.meta.status === 'PREMIUM_DONE_UPGRADE_ULTRA'),
      ),
    [completedEntries],
  );

  const hasEffectiveContextSubscription = Boolean(
    subscription && subscription.status === 'ACTIVE',
  );
  const isSubscriber =
    premiumAccess !== null
      ? Boolean(premiumAccess.isSubscriber)
      : hasEffectiveContextSubscription;
  const requiredHon = isSubscriber
    ? 0
    : basicNewEntries.length * NORMAL_HON_COST +
      premiumNewEntries.length * slipAnalysisHonCost +
      premiumUpgradeEntries.length * PREMIUM_UPGRADE_HON_COST;

  const analyzeDisabledReason = useMemo(() => {
    if (completedEntries.length === 0) return null;
    if (blockedEntries.length > 0) {
      const first = blockedEntries[0];
      if (first.meta.status === 'NORMAL_DONE_BLOCKED') {
        return `${first.label}은(는) 이번 회차에 이미 분석한 조합입니다. PREMIUM(${PREMIUM_UPGRADE_HON_COST} HON) 또는 U · PREMIUM(구독자)으로 업그레이드하거나 초기화해 주세요.`;
      }
      if (first.meta.status === 'PREMIUM_DONE_BLOCKED') {
        return `${first.label}은(는) 이번 회차에 이미 PREMIUM 분석을 완료한 조합입니다. U · PREMIUM(구독자)으로 업그레이드하거나 초기화해 주세요.`;
      }
      if (first.meta.status === 'ULTRA_PREMIUM_DONE_BLOCKED') {
        return `${first.label}은(는) 이번 회차에 이미 U · PREMIUM 초고도화 분석까지 완료한 조합입니다.`;
      }
      if (first.meta.status === 'INTRA_DUPLICATE') {
        return `${first.label}에 다른 게임과 동일한 번호 조합이 중복 입력되었습니다.`;
      }
    }
    return null;
  }, [completedEntries.length, blockedEntries]);

  const isAnalyzeButtonDisabled =
    analyzing || completedEntries.length === 0 || blockedEntries.length > 0;

  const resolvePickerTargetSlot = (explicitIdx?: number): number => {
    if (typeof explicitIdx === 'number') return explicitIdx;
    const firstEmpty = selectedGames.findIndex((g) => g.length === 0);
    if (firstEmpty !== -1) return firstEmpty;
    return activeMobileGameIdx;
  };

  const openWinningPicker = (slotIdx?: number) => {
    setPickerTargetIdx(resolvePickerTargetSlot(slotIdx));
    setShowWinningPicker(true);
  };

  const openMyPredictionPicker = (slotIdx?: number) => {
    if (!isAuthenticated) {
      requireAuthAction(() => undefined);
      return;
    }
    setPickerTargetIdx(resolvePickerTargetSlot(slotIdx));
    setShowMyPredictionPicker(true);
  };

  const formatLoadedAlias = (sourceLabel: string): string => {
    const cleaned = sourceLabel.replace(/\s*\(불러옴\)\s*$/, '').trim();
    const suffix = ' (불러옴)';
    const maxBase = 40 - suffix.length;
    const base =
      cleaned.length > maxBase ? `${cleaned.slice(0, maxBase - 1)}…` : cleaned;
    return `${base}${suffix}`;
  };

  const handleApplyPickedNumbers = (
    numbers: number[],
    sourceLabel: string,
    sourceTier: PickedSourceTier = 'NORMAL',
  ) => {
    const target = pickerTargetIdx ?? resolvePickerTargetSlot();
    const sorted = [...numbers].slice(0, 6).sort((a, b) => a - b);
    const aliasLabel = formatLoadedAlias(sourceLabel);
    setSelectedGames((prev) => {
      const next = [...prev];
      next[target] = sorted;
      return next;
    });
    setGameSourceLabels((prev) => {
      const next = [...prev];
      next[target] = aliasLabel;
      return next;
    });
    const effectiveTier: GameAnalysisTier = isAuthenticated
      ? sourceTier
      : 'NORMAL';
    setGameTiers((prev) => {
      const next = [...prev];
      next[target] = effectiveTier;
      return next;
    });
    setActiveMobileGameIdx(target);
    const tierNote =
      effectiveTier === 'ULTRA_PREMIUM'
        ? ' (U · PREMIUM 초고도화 분석 자동 적용)'
        : effectiveTier === 'PREMIUM'
          ? ' (PREMIUM 심층 분석 자동 적용)'
          : '';
    showAlert(
      'success',
      `${sourceLabel} 번호가 GAME ${String.fromCharCode(65 + target)}에 입력되었습니다.${tierNote}`,
    );
  };

  const handleNumberToggleForGame = (gameIndex: number, num: number) => {
    setSelectedGames((prev) => {
      const next = [...prev];
      const current = next[gameIndex];
      if (current.includes(num)) {
        next[gameIndex] = current.filter((n) => n !== num);
      } else if (current.length < 6) {
        next[gameIndex] = [...current, num].sort((a, b) => a - b);
      }
      return next;
    });
    setGameSourceLabels((prev) => {
      if (!prev[gameIndex]) return prev;
      const next = [...prev];
      next[gameIndex] = null;
      return next;
    });
  };

  const handleSemiAutoForGame = (gameIndex: number) => {
    setSelectedGames((prev) => {
      const next = [...prev];
      const current = [...next[gameIndex]];
      if (current.length >= 6) return prev;
      while (current.length < 6) {
        const rand = Math.floor(Math.random() * 45) + 1;
        if (!current.includes(rand)) current.push(rand);
      }
      next[gameIndex] = current.sort((a, b) => a - b);
      return next;
    });
    setGameSourceLabels((prev) => {
      if (!prev[gameIndex]) return prev;
      const next = [...prev];
      next[gameIndex] = null;
      return next;
    });
  };

  const handleSetTierForGame = (
    gameIndex: number,
    nextTier: GameAnalysisTier,
  ) => {
    if (!isAuthenticated && nextTier !== 'NORMAL') return;
    if (slotMeta[gameIndex]?.status === 'ULTRA_PREMIUM_DONE_BLOCKED') return;
    setGameTiers((prev) => {
      const next = [...prev];
      next[gameIndex] = nextTier;
      return next;
    });
  };

  const handleResetForGame = (gameIndex: number) => {
    setSelectedGames((prev) => {
      const next = [...prev];
      next[gameIndex] = [];
      return next;
    });
    setGameTiers((prev) => {
      const next = [...prev];
      next[gameIndex] = 'NORMAL';
      return next;
    });
    setGameSourceLabels((prev) => {
      if (!prev[gameIndex]) return prev;
      const next = [...prev];
      next[gameIndex] = null;
      return next;
    });
  };

  const handleAnalyzeClick = () => {
    if (completedEntries.length === 0) {
      showAlert('error', '최소 1개 이상의 게임에 6개 번호를 선택해 주세요.');
      return;
    }
    if (blockedEntries.length > 0) {
      showAlert(
        'error',
        analyzeDisabledReason || '중복된 조합을 먼저 정리해 주세요.',
      );
      return;
    }
    if (!isAuthenticated) {
      if (
        completedEntries.some(
          (entry) => entry.isPremium || entry.isUltraPremium,
        )
      ) {
        requireAuthAction(() => undefined, PREMIUM_TRIAL_BLOCKED_MODAL);
        return;
      }
      setShowConfirmModal(true);
      return;
    }
    requireAuthAction(() => {
      // Fail-fast subscription check BEFORE submitting any game (prevents partial HON deduction)
      if (ultraEntries.length > 0 && !isSubscriber) {
        showAlert(
          'error',
          'U · PREMIUM 초고도화 분석은 정기 구독자 전용 기능입니다. 구독 후 이용하거나 일반/PREMIUM으로 전환해 주세요.',
        );
        setPaymentModalHighlight('SUBSCRIPTION');
        setShowPaymentModal(true);
        return;
      }
      refreshPremiumAccess();
      setShowConfirmModal(true);
    });
  };

  const handlePerformAnalysis = async () => {
    setShowConfirmModal(false);
    setAnalyzing(true);
    setAnalyzedResults([]);
    setCurrentAnalysisIndex(0);

    const results: AnalyzedEntry[] = [];
    const analyzedIndices = new Set<number>();

    const useGuestTrial = !isAuthenticated;
    const targetEntries = completedEntries;

    try {
      for (const entry of targetEntries) {
        const endpoint = useGuestTrial
          ? `${API_BASE_URL}/personal-analysis/trial`
          : entry.isUltraPremium
            ? `${API_BASE_URL}/personal-analysis/ultra-premium`
            : entry.isPremium
              ? `${API_BASE_URL}/personal-analysis/premium`
              : `${API_BASE_URL}/personal-analysis`;

        const sourceAlias = gameSourceLabels[entry.idx] ?? undefined;
        const res = useGuestTrial
          ? await fetch(endpoint, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'x-guest-trial-token': guestTrialToken || '',
              },
              body: JSON.stringify({
                prediction: entry.numbers,
              }),
            })
          : await authFetch(endpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                prediction: entry.numbers,
                ...(sourceAlias ? { alias: sourceAlias } : {}),
              }),
            });
        const data = await res.json();

        if (!res.ok) {
          if (useGuestTrial && res.status === 401) {
            clearGuestTrialToken('analyze');
            markGuestTrialUsed('analyze');
            setGuestTrialTokenState(null);
          }
          if (
            data.code === 'ULTRA_PREMIUM_SUBSCRIPTION_REQUIRED' ||
            data.code === 'PREMIUM_SUBSCRIPTION_REQUIRED'
          ) {
            setPaymentModalHighlight('SUBSCRIPTION');
            setShowPaymentModal(true);
          } else if (data.code === 'INSUFFICIENT_HON') {
            setPaymentModalHighlight('HON');
            setShowPaymentModal(true);
          } else if (
            res.status === 409 ||
            data.code === 'ALREADY_ANALYZED_COMBINATION' ||
            data.code === 'ALREADY_PREMIUM_ANALYZED' ||
            data.code === 'ALREADY_ULTRA_PREMIUM_ANALYZED'
          ) {
            await refreshArchiveContext();
          }
          showAlert(
            'error',
            data.message || `${entry.label} 분석 중 오류가 발생했습니다.`,
          );
          break;
        }

        const payload = data.data ?? data;
        analyzedIndices.add(entry.idx);

        if (useGuestTrial) {
          results.push({
            id: 0,
            episode: payload.episode,
            numbers: payload.numbers || entry.numbers,
            analysis: payload,
            isPremium: false,
            isUltraPremium: false,
            originalIndex: entry.idx,
          });
        } else if (entry.isUltraPremium) {
          results.push({
            id: payload.id,
            episode: payload.episode,
            numbers: payload.numbers || entry.numbers,
            analysis: payload.analysis,
            isPremium: true,
            isUltraPremium: true,
            upgraded: Boolean(payload.upgraded),
            geometry: payload.geometry,
            insight: payload.insight,
            ultraAnalysis: payload.ultraAnalysis,
            originalIndex: entry.idx,
          });
          if (payload.premiumAccess) {
            setPremiumAccess(payload.premiumAccess);
          }
        } else if (entry.isPremium) {
          results.push({
            id: payload.id,
            episode: payload.episode,
            numbers: payload.numbers || entry.numbers,
            analysis: payload.analysis,
            isPremium: true,
            isUltraPremium: false,
            upgraded: Boolean(payload.upgraded),
            geometry: payload.geometry,
            insight: payload.insight,
            originalIndex: entry.idx,
          });
          if (payload.premiumAccess) {
            setPremiumAccess(payload.premiumAccess);
          }
        } else {
          results.push({
            id: payload.id,
            episode: payload.episode,
            numbers: payload.numbers || entry.numbers,
            analysis: payload,
            isPremium: false,
            isUltraPremium: false,
            upgraded: false,
            originalIndex: entry.idx,
          });
        }
      }

      if (results.length > 0) {
        setAnalyzedResults(results);
        setSelectedGames((prev) =>
          prev.map((g, idx) => (analyzedIndices.has(idx) ? [] : g)),
        );
        setGameTiers((prev) =>
          prev.map((tier, idx) => (analyzedIndices.has(idx) ? 'NORMAL' : tier)),
        );
        setGameSourceLabels((prev) =>
          prev.map((label, idx) => (analyzedIndices.has(idx) ? null : label)),
        );
        checkIpStatus(true);
        refreshPremiumAccess();
        refreshArchiveContext();
        showAlert(
          'success',
          `${results.length}개 게임 분석이 완료되어 보관함에 자동 저장되었습니다.`,
        );
      }
    } catch {
      showAlert('error', '분석 서버 통신에 실패했습니다.');
    } finally {
      setAnalyzing(false);
    }
  };

  const activeTargetLabel = `GAME ${String.fromCharCode(
    65 + (pickerTargetIdx ?? resolvePickerTargetSlot()),
  )}`;

  return (
    <div className="flex flex-col">
      <SEO
        title="로또 예측번호 패턴 분석"
        description="직접 선택한 6개 로또 번호(최대 5게임)의 합계·AC·홀짝·구간 밸런스 및 프리미엄 심층 패턴을 분석합니다."
        canonical="https://hactto.com/analyze"
      />
      {/* Page Header */}
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-purple/12 border border-primary-purple/25 text-primary-purple text-xs font-bold mb-2">
            예측 시스템 · 분석
          </span>
          <h1 className="m-0 text-2xl sm:text-3xl font-extrabold text-main tracking-tight">
            예측번호 분석
          </h1>
          <p className="mt-1.5 mb-0 text-sm text-muted">
            직접 번호를 선택하거나 로또 용지 QR을 스캔해 최대 5게임을 한 번에
            분석하세요. 분석 완료 즉시 보관함에 자동 저장됩니다.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowScanModal(true)}
          className="btn-submit inline-flex shrink-0 cursor-pointer items-center gap-2 self-start rounded-xl px-4 py-2.5 text-xs font-bold whitespace-nowrap sm:self-auto"
        >
          <svg
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <rect x="3" y="3" width="7" height="7" />
            <rect x="14" y="3" width="7" height="7" />
            <rect x="3" y="14" width="7" height="7" />
            <path d="M14 14h3v3h-3z" />
            <path d="M17 17h4v4h-4z" />
          </svg>
          <span>용지·온라인 사진 스캔으로 채우기</span>
        </button>
      </div>

      {/* Main Slip Card */}
      <div className="bento-card p-4 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-glass-border">
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-muted">
            {currentEpisode > 0 && (
              <span className="shrink-0 whitespace-nowrap px-2.5 py-0.5 rounded-full bg-primary-cyan/10 border border-primary-cyan/25 text-primary-cyan font-bold text-xs tabular-nums">
                제 {currentEpisode}회차 기준
              </span>
            )}
            <span>최대 5게임(GAME A~E)까지 동시 분석 가능합니다.</span>
          </div>
          <span className="text-xs text-dim">
            기본 5 HON · PREMIUM 10 HON · 업그레이드{' '}
            <strong className="text-amber-500">5 HON</strong> ·{' '}
            <strong className="text-slate-600 dark:text-slate-200">
              U · PREMIUM 구독자 무료
            </strong>
          </span>
        </div>

        {/* Mobile GAME A~E Switcher */}
        <div className="flex md:hidden items-center gap-1.5 mb-3 overflow-x-auto pb-1">
          {selectedGames.map((nums, idx) => {
            const isActive = idx === activeMobileGameIdx;
            const isComplete = nums.length === 6;
            const status = slotMeta[idx].status;
            const isBlocked =
              status === 'NORMAL_DONE_BLOCKED' ||
              status === 'PREMIUM_DONE_BLOCKED' ||
              status === 'ULTRA_PREMIUM_DONE_BLOCKED' ||
              status === 'INTRA_DUPLICATE';
            const isUpgrade =
              status === 'NORMAL_DONE_UPGRADE' ||
              status === 'NORMAL_DONE_UPGRADE_ULTRA' ||
              status === 'PREMIUM_DONE_UPGRADE_ULTRA';

            return (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveMobileGameIdx(idx)}
                className={`relative flex-1 min-w-[60px] py-2 px-2 rounded-xl border text-center transition-all cursor-pointer ${
                  isActive
                    ? 'bg-primary-cyan/15 border-primary-cyan text-main'
                    : 'bg-surface border-glass-border text-muted'
                }`}
              >
                {isBlocked && (
                  <span
                    className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-error"
                    title="확인 필요"
                  />
                )}
                {isUpgrade && (
                  <span
                    className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-amber-500"
                    title="업그레이드"
                  />
                )}
                <div className="text-[0.72rem] font-extrabold">
                  {String.fromCharCode(65 + idx)}
                </div>
                <div
                  className={`text-[0.65rem] font-bold tabular-nums ${
                    isComplete ? 'text-primary-cyan' : 'text-dim'
                  }`}
                >
                  {nums.length}/6
                </div>
              </button>
            );
          })}
        </div>

        {/* 5 Paper Slips */}
        <div className="flex justify-center items-stretch gap-3 py-2 w-full flex-wrap">
          {selectedGames.map((selectedNumbers, gameIndex) => {
            const isMobileActive = gameIndex === activeMobileGameIdx;
            const currentTier = gameTiers[gameIndex];
            const isPremiumOn = currentTier === 'PREMIUM';
            const isUltraOn = currentTier === 'ULTRA_PREMIUM';
            const meta = slotMeta[gameIndex];
            const isNormalDoneBlocked = meta.status === 'NORMAL_DONE_BLOCKED';
            const isNormalDoneUpgrade = meta.status === 'NORMAL_DONE_UPGRADE';
            const isNormalDoneUpgradeUltra =
              meta.status === 'NORMAL_DONE_UPGRADE_ULTRA';
            const isPremiumDoneBlocked = meta.status === 'PREMIUM_DONE_BLOCKED';
            const isPremiumDoneUpgradeUltra =
              meta.status === 'PREMIUM_DONE_UPGRADE_ULTRA';
            const isUltraDoneBlocked =
              meta.status === 'ULTRA_PREMIUM_DONE_BLOCKED';
            const isIntraDup = meta.status === 'INTRA_DUPLICATE';

            return (
              <div
                key={gameIndex}
                style={
                  isUltraOn && !isUltraDoneBlocked && !isIntraDup
                    ? {
                        background:
                          'linear-gradient(155deg, #f8fafc 0%, #e2e8f0 48%, #f1f5f9 100%)',
                        boxShadow:
                          '0 8px 22px rgba(99, 102, 241, 0.22), 0 0 0 1.5px rgba(148, 163, 184, 0.75)',
                      }
                    : undefined
                }
                className={`${
                  isMobileActive ? 'flex' : 'hidden md:flex'
                } w-full max-w-[310px] md:w-[196px] border ${
                  isUltraDoneBlocked || isIntraDup
                    ? 'bg-[#faf8f2] border-red-500/70 ring-2 ring-red-500/25 border-t-[6px] border-t-red-600'
                    : isUltraOn
                      ? 'border-slate-300 ring-2 ring-cyan-400/40 pt-4'
                      : isPremiumDoneBlocked
                        ? 'bg-[#faf8f2] border-red-500/70 ring-2 ring-red-500/25 border-t-[6px] border-t-red-600'
                        : isPremiumOn
                          ? 'bg-[#faf8f2] border-[#d97706] ring-2 ring-[#f59e0b]/45 border-t-[6px] border-t-[#d97706]'
                          : isNormalDoneBlocked
                            ? 'bg-[#faf8f2] border-amber-500/70 ring-2 ring-amber-500/25 border-t-[6px] border-t-amber-600'
                            : 'bg-[#faf8f2] border-[#e0d9c3] border-t-[6px] border-t-[#c62828]'
                } rounded-[4px] pt-3.5 px-3.5 pb-3 md:px-3 md:pb-2.5 shadow-[0_6px_15px_rgba(0,0,0,0.22)] text-[#3e2723] font-mono relative overflow-hidden shrink-0 flex-col justify-between transition-all`}
              >
                {/* Rainbow silver prism top bar for ULTRA_PREMIUM */}
                {isUltraOn && !isUltraDoneBlocked && !isIntraDup && (
                  <div
                    className="absolute top-0 left-0 right-0 h-[6px]"
                    style={{
                      background:
                        'linear-gradient(90deg, #38bdf8, #818cf8, #c084fc, #f472b6, #fbbf24, #34d399, #38bdf8)',
                    }}
                  />
                )}
                <div
                  className={`absolute left-1 top-0 bottom-0 border-l border-dashed ${
                    isUltraOn ? 'border-indigo-400/25' : 'border-[#c62828]/15'
                  }`}
                />
                <div
                  className={`absolute right-1 top-0 bottom-0 border-l border-dashed ${
                    isUltraOn ? 'border-indigo-400/25' : 'border-[#c62828]/15'
                  }`}
                />

                <div>
                  {/* Slip Header */}
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className={`text-[0.8rem] md:text-[0.72rem] font-bold tracking-[0.3px] flex items-center gap-1 ${
                        isUltraOn ? 'text-slate-800' : 'text-[#c62828]'
                      }`}
                    >
                      <span>GAME {String.fromCharCode(65 + gameIndex)}</span>
                      {isUltraOn && (
                        <span className="ultra-premium-badge px-1.5 py-0.5 rounded-[3px] text-[0.52rem] font-extrabold leading-none">
                          U·PRO
                        </span>
                      )}
                      {isPremiumOn && (
                        <span className="px-1 py-0.5 rounded-[2px] bg-[#d97706] text-white text-[0.55rem] font-extrabold leading-none">
                          PRO
                        </span>
                      )}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openWinningPicker(gameIndex)}
                        title="이전 당첨 회차 불러오기"
                        className="p-1 rounded bg-white/80 hover:bg-white border border-[#c62828]/25 text-[#c62828] cursor-pointer"
                      >
                        <HistoryClockIcon size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => openMyPredictionPicker(gameIndex)}
                        title="내 예측번호 불러오기"
                        className="p-1 rounded bg-white/80 hover:bg-white border border-[#7c3aed]/25 text-[#7c3aed] cursor-pointer"
                      >
                        <ArchiveBoxIcon size={12} />
                      </button>
                    </div>
                  </div>

                  {/* Loaded Source Pill */}
                  {gameSourceLabels[gameIndex] && (
                    <div
                      title={gameSourceLabels[gameIndex] ?? undefined}
                      className={`mb-1.5 px-2 py-0.5 rounded text-[0.62rem] font-sans font-bold truncate border ${
                        isUltraOn
                          ? 'bg-white/75 border-indigo-300/60 text-slate-800'
                          : 'bg-[#7c3aed]/10 border-[#7c3aed]/25 text-[#5b21b6]'
                      }`}
                    >
                      {gameSourceLabels[gameIndex]}
                    </div>
                  )}

                  {/* 7x7 Grid */}
                  <div className="grid grid-cols-7 gap-y-1.5 gap-x-2 md:gap-y-1 md:gap-x-1.5 mb-0 p-0.5">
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
                          className={`flex flex-col items-center justify-center h-9 md:h-7 relative select-none ${
                            isDisabled
                              ? 'cursor-not-allowed opacity-35'
                              : 'cursor-pointer opacity-100'
                          }`}
                        >
                          <div
                            className={`w-[22px] h-[28px] md:w-[15px] md:h-[24px] border-t border-b relative flex items-center justify-center text-[0.74rem] md:text-[0.6rem] font-bold ${
                              isUltraOn
                                ? 'border-slate-500/45 text-slate-700 bg-white/60'
                                : 'border-[#c62828]/40 text-[#c62828] bg-[#c62828]/[0.02]'
                            }`}
                          >
                            {num}
                          </div>
                          {isSelected && (
                            <div
                              className={`absolute w-[3.5px] h-[29px] md:w-[3px] md:h-[25px] rounded-[1px] rotate-12 opacity-90 pointer-events-none ${
                                isUltraOn
                                  ? 'bg-gradient-to-b from-cyan-500 via-indigo-600 to-fuchsia-500'
                                  : 'bg-[#1c1c1c]'
                              }`}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Duplicate / Upgrade Inline Notice */}
                  {(isNormalDoneBlocked ||
                    isNormalDoneUpgrade ||
                    isNormalDoneUpgradeUltra ||
                    isPremiumDoneBlocked ||
                    isPremiumDoneUpgradeUltra ||
                    isUltraDoneBlocked ||
                    isIntraDup) && (
                    <div
                      className={`mt-2 rounded px-2 py-1.5 text-[0.66rem] leading-snug font-sans font-semibold border ${
                        isNormalDoneUpgrade ||
                        isNormalDoneUpgradeUltra ||
                        isPremiumDoneUpgradeUltra
                          ? 'bg-amber-50 border-amber-400 text-amber-800'
                          : isNormalDoneBlocked || isPremiumDoneBlocked
                            ? 'bg-amber-50/90 border-amber-300 text-amber-900'
                            : 'bg-red-50 border-red-300 text-red-700'
                      }`}
                    >
                      {isNormalDoneBlocked &&
                        '이번 회차에 이미 분석한 조합입니다. PRO(5 HON) 또는 U·PRO(구독자)로 업그레이드할 수 있습니다.'}
                      {isNormalDoneUpgrade &&
                        '기존 일반 분석을 PREMIUM으로 업그레이드합니다 (5 HON 차감).'}
                      {isNormalDoneUpgradeUltra &&
                        '기존 일반 분석을 U · PREMIUM 초고도화 분석으로 업그레이드합니다 (구독자 무료).'}
                      {isPremiumDoneBlocked &&
                        '이번 회차에 이미 PREMIUM 분석을 완료한 조합입니다. U·PRO(구독자)로 업그레이드할 수 있습니다.'}
                      {isPremiumDoneUpgradeUltra &&
                        '기존 PREMIUM 분석을 U · PREMIUM 초고도화 분석으로 업그레이드합니다 (구독자 무료).'}
                      {isUltraDoneBlocked &&
                        '이번 회차에 이미 U · PREMIUM 초고도화 분석까지 완료한 조합입니다.'}
                      {isIntraDup && '다른 게임 슬립과 번호 조합이 중복됩니다.'}
                    </div>
                  )}
                </div>

                {/* Slip Footer Controls */}
                <div className="border-t border-dashed border-black/12 pt-2 flex flex-col gap-1.5 mt-2">
                  <div className="flex justify-between items-center">
                    <span
                      className={`text-[0.72rem] md:text-[0.65rem] font-bold ${
                        isUltraOn ? 'text-slate-700' : 'text-[#c62828]'
                      }`}
                    >
                      반자동 채우기
                    </span>
                    <button
                      type="button"
                      onClick={() => handleSemiAutoForGame(gameIndex)}
                      disabled={selectedNumbers.length === 6 || analyzing}
                      className={`text-white border-none rounded-[3px] px-2 py-0.5 text-[0.68rem] md:text-[0.6rem] font-bold ${
                        selectedNumbers.length === 6
                          ? 'bg-[#ccc] cursor-not-allowed'
                          : isUltraOn
                            ? 'bg-slate-700 cursor-pointer'
                            : 'bg-[#c62828] cursor-pointer'
                      }`}
                    >
                      자동
                    </button>
                  </div>

                  {/* 3-Tier Mode Switcher */}
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[0.66rem] md:text-[0.6rem] font-extrabold text-slate-600">
                        분석 등급
                      </span>
                      {!isAuthenticated && (
                        <span className="text-[0.58rem] font-semibold text-slate-400">
                          PRO 이상 로그인 필요
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {(
                        [
                          { id: 'NORMAL', label: '일반' },
                          { id: 'PREMIUM', label: 'PRO' },
                          { id: 'ULTRA_PREMIUM', label: 'U·PRO' },
                        ] as const
                      ).map((opt) => {
                        const active = currentTier === opt.id;
                        const lockedForGuest =
                          !isAuthenticated && opt.id !== 'NORMAL';
                        const disabledOpt =
                          analyzing ||
                          lockedForGuest ||
                          isUltraDoneBlocked ||
                          (isPremiumDoneBlocked && opt.id === 'NORMAL');
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            disabled={disabledOpt}
                            title={
                              lockedForGuest
                                ? '로그인 후 PREMIUM 이상 분석을 이용할 수 있습니다.'
                                : undefined
                            }
                            onClick={() =>
                              handleSetTierForGame(gameIndex, opt.id)
                            }
                            className={`rounded-[3px] py-1 text-[0.62rem] md:text-[0.56rem] font-extrabold tracking-tight border transition-all ${
                              disabledOpt
                                ? 'bg-[#e5e5e5] border-[#ccc] text-[#999] cursor-not-allowed'
                                : active
                                  ? opt.id === 'ULTRA_PREMIUM'
                                    ? 'ultra-premium-badge border-slate-400 shadow-xs cursor-pointer'
                                    : opt.id === 'PREMIUM'
                                      ? 'bg-linear-to-r from-[#d97706] to-[#f59e0b] border-[#b45309] text-white shadow-xs cursor-pointer'
                                      : 'bg-[#3e2723] border-[#3e2723] text-white cursor-pointer'
                                  : 'bg-white/90 border-slate-300 text-slate-600 hover:bg-white cursor-pointer'
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="flex justify-between items-center">
                    <span className="text-[0.72rem] md:text-[0.65rem] font-bold text-[#555]">
                      초기화
                    </span>
                    <button
                      type="button"
                      onClick={() => handleResetForGame(gameIndex)}
                      disabled={selectedNumbers.length === 0 || analyzing}
                      className={`text-white border-none rounded-[3px] px-2 py-0.5 text-[0.68rem] md:text-[0.6rem] font-bold ${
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

        {/* Bottom CTA & Blocked Reason */}
        <div className="mt-5 pt-4 border-t border-glass-border flex flex-col items-center gap-2.5">
          {analyzeDisabledReason && (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-600 dark:text-amber-400 text-xs sm:text-sm font-semibold text-center">
              <AlertCircleIcon size={16} className="shrink-0" />
              <span>{analyzeDisabledReason}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleAnalyzeClick}
            disabled={isAnalyzeButtonDisabled}
            className={`btn-neon btn-cyan px-8 py-3 text-sm sm:text-base font-bold rounded-xl ${
              isAnalyzeButtonDisabled
                ? 'opacity-50 cursor-not-allowed pointer-events-none'
                : 'cursor-pointer'
            }`}
          >
            {analyzing
              ? '번호 정밀 분석 중...'
              : completedEntries.length > 0 && blockedEntries.length === 0
                ? !isAuthenticated
                  ? `선택 번호 무료 체험 분석하기 (${completedEntries.length}게임)`
                  : `선택 번호 분석하기 (${completedEntries.length}게임 · ${
                      isSubscriber ? '구독 무료' : `${requiredHon} HON`
                    })`
                : '선택 번호 분석하기'}
          </button>
        </div>
      </div>

      {/* Confirm Modal */}
      {showConfirmModal &&
        createPortal(
          <div className="admin-modal-overlay z-[1100]!">
            <div className="glass-card admin-modal-content max-w-[440px]! text-center overflow-hidden">
              <h3 className="m-0 text-lg font-bold text-main mb-2">
                {!isAuthenticated
                  ? '무료 체험 번호 분석'
                  : '예측번호 분석 확인'}
              </h3>
              {!isAuthenticated ? (
                <>
                  <p className="m-0 text-xs sm:text-sm text-muted mb-4">
                    선택하신 {completedEntries.length}개 게임의 번호 패턴을
                    무료로 분석합니다.
                  </p>
                  <div className="rounded-2xl bg-surface border border-primary-cyan/30 p-4 text-left mb-4">
                    <p className="m-0 text-xs sm:text-sm font-semibold text-main leading-[1.6]">
                      무료 체험으로 분석한 결과는 보관함에 저장되지 않습니다.
                    </p>
                    <p className="mt-1.5 mb-0 text-xs text-muted leading-[1.5]">
                      분석 결과를 저장하고 회차별 당첨 여부를 계속 확인하려면
                      로그인해 주세요.
                    </p>
                  </div>
                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => {
                        setShowConfirmModal(false);
                        requireAuthAction(() => undefined);
                      }}
                      className="btn-neon btn-outline flex-1 py-2.5 text-sm cursor-pointer"
                    >
                      로그인하기
                    </button>
                    <button
                      type="button"
                      onClick={handlePerformAnalysis}
                      className="btn-neon btn-cyan flex-1 py-2.5 text-sm cursor-pointer"
                    >
                      체험 분석 시작
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <p className="m-0 text-xs sm:text-sm text-muted mb-4">
                    분석이 완료되면 결과가 보관함에 자동으로 저장됩니다.
                  </p>

                  <div className="rounded-2xl bg-surface border border-glass-border p-4 text-left flex flex-col gap-2 text-xs sm:text-sm mb-4">
                    {basicNewEntries.length > 0 && (
                      <div className="flex justify-between">
                        <span className="text-muted">
                          기본 분석 ({basicNewEntries.length}게임)
                        </span>
                        <span className="font-bold text-main tabular-nums">
                          {isSubscriber
                            ? '0 HON'
                            : `${basicNewEntries.length * NORMAL_HON_COST} HON`}
                        </span>
                      </div>
                    )}
                    {premiumNewEntries.length > 0 && (
                      <div className="flex justify-between">
                        <span className="text-amber-500 font-semibold">
                          PREMIUM 신규 분석 ({premiumNewEntries.length}게임)
                        </span>
                        <span className="font-bold text-amber-500 tabular-nums">
                          {isSubscriber
                            ? '0 HON'
                            : `${premiumNewEntries.length * slipAnalysisHonCost} HON`}
                        </span>
                      </div>
                    )}
                    {premiumUpgradeEntries.length > 0 && (
                      <div className="flex justify-between">
                        <span className="text-amber-500 font-semibold">
                          PREMIUM 업그레이드 ({premiumUpgradeEntries.length}게임
                          × {PREMIUM_UPGRADE_HON_COST} HON)
                        </span>
                        <span className="font-bold text-amber-500 tabular-nums">
                          {isSubscriber
                            ? '0 HON'
                            : `${premiumUpgradeEntries.length * PREMIUM_UPGRADE_HON_COST} HON`}
                        </span>
                      </div>
                    )}
                    {ultraEntries.length > 0 && (
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-main inline-flex items-center gap-1.5">
                          <span className="ultra-premium-badge px-1.5 py-0.5 rounded-full text-[0.62rem]">
                            U · PREMIUM
                          </span>
                          <span>초고도화 분석 ({ultraEntries.length}게임)</span>
                        </span>
                        <span className="font-bold text-primary-cyan tabular-nums">
                          0 HON (구독자 전용)
                        </span>
                      </div>
                    )}

                    <div className="border-t border-glass-border my-1" />

                    <div className="flex justify-between">
                      <span className="text-muted">현재 보유 HON</span>
                      <span className="font-bold text-main tabular-nums">
                        {totalHon} HON
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted">차감 예정 HON</span>
                      <span className="font-extrabold text-primary-cyan tabular-nums">
                        {isSubscriber
                          ? '0 HON (구독자 무료)'
                          : `${requiredHon} HON`}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2.5">
                    <button
                      type="button"
                      onClick={() => setShowConfirmModal(false)}
                      className="btn-neon btn-outline flex-1 py-2.5 text-sm cursor-pointer"
                    >
                      취소
                    </button>
                    <button
                      type="button"
                      onClick={handlePerformAnalysis}
                      className="btn-neon btn-cyan flex-1 py-2.5 text-sm cursor-pointer"
                    >
                      분석 시작
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>,
          document.body,
        )}

      {/* Paginated Results Modal (Auto-Saved, No Manual Save Button) */}
      {analyzedResults.length > 0 &&
        createPortal(
          <div
            className="admin-modal-overlay z-[1100]! items-start! overflow-y-auto py-8!"
            onClick={(e) => {
              if (e.target === e.currentTarget) handleCloseResultsModal();
            }}
          >
            <div className="glass-card admin-modal-content max-w-[820px]! w-full text-left! relative">
              {/* Top Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-glass-border">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-1.5 px-2.5 py-1 rounded-full bg-success/12 border border-success/30 text-success text-xs font-bold">
                    <CheckIcon size={13} />
                    <span>
                      {!isAuthenticated
                        ? '체험 결과는 저장되지 않습니다 · 저장하려면 로그인'
                        : analyzedResults[currentAnalysisIndex]?.upgraded
                          ? analyzedResults[currentAnalysisIndex]
                              ?.isUltraPremium
                            ? 'U · PREMIUM 업그레이드 자동 저장됨'
                            : 'PREMIUM 업그레이드 자동 저장됨'
                          : '보관함에 자동 저장됨'}
                    </span>
                  </span>
                  {analyzedResults[currentAnalysisIndex]?.isUltraPremium ? (
                    <UltraPremiumBadge />
                  ) : (
                    analyzedResults[currentAnalysisIndex]?.isPremium && (
                      <PremiumBadge />
                    )
                  )}
                </div>

                <div className="flex items-center gap-2">
                  {analyzedResults.length > 1 && (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-muted">
                      <button
                        type="button"
                        disabled={currentAnalysisIndex === 0}
                        onClick={() =>
                          setCurrentAnalysisIndex((i) => Math.max(0, i - 1))
                        }
                        className="shrink-0 whitespace-nowrap px-2 py-1 rounded-lg bg-surface border border-glass-border disabled:opacity-40 cursor-pointer"
                      >
                        이전
                      </button>
                      <span className="shrink-0 whitespace-nowrap tabular-nums">
                        {currentAnalysisIndex + 1} / {analyzedResults.length}
                      </span>
                      <button
                        type="button"
                        disabled={
                          currentAnalysisIndex === analyzedResults.length - 1
                        }
                        onClick={() =>
                          setCurrentAnalysisIndex((i) =>
                            Math.min(analyzedResults.length - 1, i + 1),
                          )
                        }
                        className="shrink-0 whitespace-nowrap px-2 py-1 rounded-lg bg-surface border border-glass-border disabled:opacity-40 cursor-pointer"
                      >
                        다음
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    onClick={handleCloseResultsModal}
                    aria-label="닫기"
                    className="p-1.5 rounded-lg text-dim hover:text-main hover:bg-surface-hover cursor-pointer bg-transparent border-none"
                  >
                    <CloseIcon size={18} />
                  </button>
                </div>
              </div>

              {/* Result Body */}
              {(() => {
                const current = analyzedResults[currentAnalysisIndex];
                if (!current) return null;
                return (
                  <div className="flex flex-col gap-5">
                    {current.isUltraPremium && current.ultraAnalysis && (
                      <UltraPremiumSlipAnalysisSection
                        gameLabel={`GAME ${String.fromCharCode(65 + current.originalIndex)}`}
                        ultraAnalysis={current.ultraAnalysis}
                      />
                    )}
                    {current.isPremium &&
                      current.geometry &&
                      current.insight && (
                        <PremiumSlipAnalysisSection
                          gameLabel={`GAME ${String.fromCharCode(65 + current.originalIndex)}`}
                          numbers={current.numbers}
                          geometry={current.geometry}
                          insight={current.insight}
                          tier={
                            current.isUltraPremium ? 'ULTRA_PREMIUM' : 'PREMIUM'
                          }
                        />
                      )}
                    <PersonalAnalysisCard
                      numbers={current.numbers}
                      analysis={current.analysis}
                    />
                  </div>
                );
              })()}

              {/* Footer Actions */}
              <div className="mt-5 pt-4 border-t border-glass-border flex flex-col gap-2.5">
                {(() => {
                  const activeRes =
                    analyzedResults[currentAnalysisIndex] || analyzedResults[0];
                  const hasValidNums = Boolean(
                    activeRes?.numbers && activeRes.numbers.length >= 6,
                  );
                  return (
                    <div
                      className={`grid grid-cols-1 gap-2 ${
                        hasValidNums ? 'sm:grid-cols-3' : 'sm:grid-cols-1'
                      }`}
                    >
                      {hasValidNums && (
                        <>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!isAuthenticated) {
                                handleCloseResultsModal();
                                showAlert(
                                  'error',
                                  '가계부에 조합을 담으려면 로그인이 필요합니다.',
                                );
                                navigate('/login', {
                                  state: { from: '/ledger' },
                                });
                                return;
                              }
                              try {
                                await addPortfolioItem({
                                  numbers: activeRes.numbers.slice(0, 6),
                                  source: 'ANALYZE',
                                });
                                showAlert(
                                  'success',
                                  '로또 가계부에 조합을 담았습니다.',
                                );
                              } catch (err) {
                                showAlert('error', (err as Error).message);
                              }
                            }}
                            className="h-10 rounded-xl border border-primary-cyan/40 bg-primary-cyan/10 hover:bg-primary-cyan/18 text-primary-cyan text-xs sm:text-[0.82rem] font-bold cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors"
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
                            onClick={() => {
                              const nums = activeRes.numbers.slice(0, 6);
                              handleCloseResultsModal();
                              navigate('/backtest', {
                                state: { numbers: nums },
                              });
                            }}
                            className="h-10 rounded-xl border border-glass-border bg-surface hover:border-primary-cyan/45 hover:bg-surface-hover text-main text-xs sm:text-[0.82rem] font-bold cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors"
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
                        </>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          handleCloseResultsModal();
                          navigate('/history');
                        }}
                        className="h-10 rounded-xl border border-glass-border bg-surface hover:border-primary-cyan/45 hover:bg-surface-hover text-main text-xs sm:text-[0.82rem] font-bold cursor-pointer inline-flex items-center justify-center gap-1.5 transition-colors"
                      >
                        <ArchiveBoxIcon size={14} />
                        <span>보관함 이동</span>
                      </button>
                    </div>
                  );
                })()}
                <button
                  type="button"
                  onClick={handleCloseResultsModal}
                  className="btn-neon btn-cyan w-full h-11 text-sm font-bold rounded-xl cursor-pointer"
                >
                  확인
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {/* Pickers */}
      <WinningNumberPickerModal
        isOpen={showWinningPicker}
        targetGameLabel={activeTargetLabel}
        onClose={() => setShowWinningPicker(false)}
        onSelect={(nums, ep) =>
          handleApplyPickedNumbers(nums, `제 ${ep}회 당첨`)
        }
      />
      <MyPredictionPickerModal
        isOpen={showMyPredictionPicker}
        targetGameLabel={activeTargetLabel}
        items={archiveItems}
        folders={archiveFolders}
        loading={archiveLoading}
        onClose={() => setShowMyPredictionPicker(false)}
        onSelect={(nums, label, sourceTier) =>
          handleApplyPickedNumbers(nums, label, sourceTier)
        }
      />

      <LottoScanModal
        isOpen={showScanModal}
        onClose={() => setShowScanModal(false)}
        confirmLabel="GAME A~E에 자동 입력"
        onScanned={({ episode, games }) => {
          const padded = Array.from({ length: 5 }, (_, idx) =>
            games[idx] ? [...games[idx]].sort((a, b) => a - b) : [],
          );
          const prefix = episode ? `제 ${episode}회 QR 스캔` : 'QR 용지 스캔';
          const labels = Array.from({ length: 5 }, (_, idx) =>
            games[idx] ? prefix : null,
          );
          setSelectedGames(padded);
          setGameSourceLabels(labels);
          setActiveMobileGameIdx(0);
          showAlert(
            'success',
            `${games.length}개 게임이 GAME A~${String.fromCharCode(64 + games.length)}에 자동 입력되었습니다.`,
          );
        }}
      />

      <PaymentModal
        isOpen={showPaymentModal}
        onClose={() => {
          setShowPaymentModal(false);
          setPaymentModalHighlight(undefined);
        }}
        onSuccess={() => {
          checkIpStatus(true);
          refreshPremiumAccess();
        }}
        initialHighlight={paymentModalHighlight}
      />
    </div>
  );
}
