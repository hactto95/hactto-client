import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCorners,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { SEO } from '../../components/SEO';
import { GuestPreviewGate } from '../../components/GuestPreviewGate';
import { LottoBall, LottoBalls } from '../../components/LottoBall';
import {
  LottoScanModal,
  type ScannedLottoResult,
} from '../../components/LottoScanModal';
import {
  addPortfolioItem,
  deletePortfolioItem,
  fetchMyReport,
  fetchPortfolio,
  reorderPortfolioItems,
  updatePortfolioItem,
  updateWeeklyBudget,
  type MyReportResponse,
  type PortfolioItem,
  type PortfolioResponse,
} from '../../services/workspaceApi';
import { formatKrwCompact } from '../../utils/lottoRoiCalculator';

type ColumnId = 'candidates' | 'purchased';

const SOURCE_BADGE: Record<string, string> = {
  GENERATE: 'AI 생성',
  ANALYZE: '패턴 분석',
  BACKTEST: '백테스트',
  SCAN: '용지 스캔',
  MANUAL: '직접 입력',
};

const BUDGET_PRESETS = [5000, 10000, 20000, 50000];

function TrendArrowIcon({
  direction,
  className = 'h-3.5 w-3.5',
}: {
  direction: 'up' | 'down' | 'flat';
  className?: string;
}) {
  if (direction === 'up') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
      >
        <path d="m18 15-6-6-6 6" />
      </svg>
    );
  }
  if (direction === 'down') {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        className={className}
      >
        <path d="m6 9 6 6 6-6" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M5 12h14" />
    </svg>
  );
}

function GripHandleIcon({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="9" cy="6" r="1" />
      <circle cx="9" cy="12" r="1" />
      <circle cx="9" cy="18" r="1" />
      <circle cx="15" cy="6" r="1" />
      <circle cx="15" cy="12" r="1" />
      <circle cx="15" cy="18" r="1" />
    </svg>
  );
}

function getStockDeltaTone(value: number): {
  textClass: string;
  badgeClass: string;
  cardBorderClass: string;
  direction: 'up' | 'down' | 'flat';
} {
  if (value > 0) {
    return {
      textClass: 'text-rose-500 dark:text-rose-400',
      badgeClass:
        'border-rose-500/35 bg-rose-500/12 text-rose-600 dark:text-rose-300',
      cardBorderClass: 'border-rose-500/35 bg-rose-500/[0.04]',
      direction: 'up',
    };
  }
  if (value < 0) {
    return {
      textClass: 'text-blue-600 dark:text-blue-400',
      badgeClass:
        'border-blue-500/35 bg-blue-500/12 text-blue-600 dark:text-blue-300',
      cardBorderClass: 'border-blue-500/30 bg-blue-500/[0.04]',
      direction: 'down',
    };
  }
  return {
    textClass: 'text-muted',
    badgeClass: 'border-glass-border bg-surface text-muted',
    cardBorderClass: 'border-glass-border bg-surface/70',
    direction: 'flat',
  };
}

function KanbanColumnContainer({
  id,
  title,
  subtitle,
  count,
  accentClass,
  children,
}: {
  id: ColumnId;
  title: string;
  subtitle: string;
  count: number;
  accentClass: string;
  children: React.ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <div
      ref={setNodeRef}
      className={`flex min-h-[260px] flex-col rounded-2xl border p-4 transition-colors ${
        isOver
          ? 'border-primary-cyan bg-primary-cyan/[0.06] ring-2 ring-primary-cyan/25'
          : 'border-glass-border bg-surface/65'
      }`}
    >
      <div className="mb-3 flex items-center justify-between gap-2 border-b border-glass-border/70 pb-3">
        <div>
          <div className="flex items-center gap-2">
            <span className={`h-2.5 w-2.5 rounded-full ${accentClass}`} />
            <h3 className="m-0 text-sm font-extrabold text-main">{title}</h3>
          </div>
          <p className="mt-0.5 mb-0 text-[0.72rem] text-muted">{subtitle}</p>
        </div>
        <span className="rounded-full border border-glass-border bg-card px-2.5 py-0.5 text-xs font-extrabold text-main tabular-nums">
          {count}게임
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2.5">{children}</div>
    </div>
  );
}

function SortableCombinationCard({
  item,
  onTogglePurchased,
  onDelete,
}: {
  item: PortfolioItem;
  onTogglePurchased: (item: PortfolioItem) => void;
  onDelete: (id: number) => void;
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: item.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`group rounded-2xl border bg-card/95 p-3.5 shadow-xs transition-all ${
        isDragging
          ? 'opacity-40 ring-2 ring-primary-cyan/50'
          : item.isPurchased
            ? 'border-emerald-500/35 hover:border-emerald-500/55'
            : 'border-glass-border hover:border-primary-cyan/45'
      }`}
    >
      <div className="flex items-center gap-2.5">
        {/* Dedicated Drag Handle (prevents mobile scroll conflicts) */}
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label="조합 카드 드래그 이동"
          style={{ touchAction: 'none' }}
          className="flex h-8 w-6 shrink-0 cursor-grab items-center justify-center rounded-lg border-none bg-transparent text-dim transition-colors hover:bg-surface-hover hover:text-main active:cursor-grabbing"
        >
          <GripHandleIcon className="h-4 w-4" />
        </button>

        <div className="min-w-0 flex-1">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
            <div className="flex items-center gap-1.5">
              <span className="rounded-md border border-glass-border bg-surface px-1.5 py-0.5 text-[0.65rem] font-bold text-muted">
                {SOURCE_BADGE[item.source] ?? item.source}
              </span>
              {item.isPurchased && (
                <span className="rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[0.65rem] font-extrabold text-emerald-600 dark:text-emerald-400">
                  1,000원 지출
                </span>
              )}
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onTogglePurchased(item)}
                className={`cursor-pointer rounded-lg border px-2 py-0.5 text-[0.68rem] font-bold transition-colors ${
                  item.isPurchased
                    ? 'border-glass-border bg-surface text-muted hover:text-main'
                    : 'border-emerald-500/40 bg-emerald-500/12 text-emerald-600 hover:bg-emerald-500/20 dark:text-emerald-400'
                }`}
              >
                {item.isPurchased ? '후보로 이동' : '구매 완료'}
              </button>
              <button
                type="button"
                onClick={() => onDelete(item.id)}
                aria-label="조합 삭제"
                className="cursor-pointer rounded-lg border-none bg-transparent p-1 text-dim transition-colors hover:bg-rose-500/12 hover:text-rose-500"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M3 6h18" />
                  <path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6" />
                  <path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2" />
                </svg>
              </button>
            </div>
          </div>

          <LottoBalls numbers={item.numbers} size="sm" />

          {item.memo && (
            <p className="mt-2 mb-0 truncate text-[0.72rem] text-muted">
              메모: {item.memo}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function Ledger() {
  const { isAuthenticated } = useAuth();
  const { showAlert } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const [activeTab, setActiveTab] = useState<'combinations' | 'recap'>(() =>
    searchParams.get('tab') === 'recap' ? 'recap' : 'combinations',
  );
  const [range, setRange] = useState<'all' | '10w' | '3m'>('all');

  const [portfolio, setPortfolio] = useState<PortfolioResponse | null>(null);
  const [items, setItems] = useState<PortfolioItem[]>([]);
  const [report, setReport] = useState<MyReportResponse | null>(null);
  const [loading, setLoading] = useState(true);

  // Budget editing
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState('');
  const [savingBudget, setSavingBudget] = useState(false);

  // Manual combination drawer, Slip Scan modal & Balance toggle
  const [showAddForm, setShowAddForm] = useState(false);
  const [showScanModal, setShowScanModal] = useState(false);
  const [showBalanceDetail, setShowBalanceDetail] = useState(false);
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [manualMemo, setManualMemo] = useState('');
  const [addAsPurchased, setAddAsPurchased] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Recap expanded episode rows
  const [expandedEpisodes, setExpandedEpisodes] = useState<Set<number>>(
    new Set(),
  );

  // Active dragged item for DragOverlay
  const [activeDragId, setActiveDragId] = useState<number | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 180, tolerance: 5 },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  const loadData = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const [portRes, repRes] = await Promise.all([
        fetchPortfolio(),
        fetchMyReport(range),
      ]);
      setPortfolio(portRes);
      setItems(portRes.items);
      setReport(repRes);
      setBudgetInput(repRes.weeklyBudget ? String(repRes.weeklyBudget) : '');
    } catch (err) {
      showAlert('error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, range, showAlert]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    Promise.all([fetchPortfolio(), fetchMyReport(range)])
      .then(([portRes, repRes]) => {
        if (cancelled) return;
        setPortfolio(portRes);
        setItems(portRes.items);
        setReport(repRes);
        setBudgetInput(repRes.weeklyBudget ? String(repRes.weeklyBudget) : '');
      })
      .catch((err) => {
        if (!cancelled) showAlert('error', (err as Error).message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, range, showAlert]);

  const handleTabSwitch = (next: 'combinations' | 'recap') => {
    setActiveTab(next);
    setSearchParams(next === 'recap' ? { tab: 'recap' } : {}, {
      replace: true,
    });
  };

  const candidateItems = useMemo(
    () => items.filter((i) => !i.isPurchased),
    [items],
  );
  const purchasedItems = useMemo(
    () => items.filter((i) => i.isPurchased),
    [items],
  );
  const activeDragItem = useMemo(
    () => items.find((i) => i.id === activeDragId) ?? null,
    [items, activeDragId],
  );

  const weeklySpent = purchasedItems.length * 1000;
  const weeklyBudget = report?.weeklyBudget ?? null;
  const budgetPercent =
    weeklyBudget && weeklyBudget > 0
      ? Math.round((weeklySpent / weeklyBudget) * 100)
      : 0;
  const isOverBudget = weeklyBudget !== null && weeklySpent > weeklyBudget;

  // Ledger summary metrics (purchased-based, falling back to all games if 0 purchased)
  const ledgerSummary = useMemo(() => {
    const raw = report?.optInLedger;
    if (!raw) {
      return {
        totalCost: weeklySpent,
        totalPrize: 0,
        netProfit: -weeklySpent,
        roiPercent: weeklySpent > 0 ? -100 : 0,
        totalWins: 0,
        bestRank: null as number | null,
      };
    }
    const usePurchased = raw.purchasedGamesCount > 0;
    const cost = usePurchased ? raw.purchasedTotalCost : raw.allTotalCost;
    const prize = usePurchased ? raw.purchasedTotalPrize : raw.allTotalPrize;
    const netProfit = prize - cost;
    const roiPercent =
      cost > 0 ? Math.round(((prize - cost) / cost) * 1000) / 10 : 0;

    return {
      totalCost: cost,
      totalPrize: prize,
      netProfit,
      roiPercent,
      totalWins: raw.totalWins,
      bestRank: raw.bestRank,
    };
  }, [report, weeklySpent]);

  const netProfitTone = getStockDeltaTone(ledgerSummary.netProfit);
  const roiTone = getStockDeltaTone(ledgerSummary.roiPercent);

  const findColumnOfId = useCallback(
    (id: string | number): ColumnId | null => {
      if (id === 'candidates' || id === 'purchased') return id;
      const numId = Number(id);
      const found = items.find((item) => item.id === numId);
      if (!found) return null;
      return found.isPurchased ? 'purchased' : 'candidates';
    },
    [items],
  );

  const persistKanbanOrder = useCallback(
    async (nextItems: PortfolioItem[]) => {
      const candidates = nextItems.filter((i) => !i.isPurchased);
      const purchased = nextItems.filter((i) => i.isPurchased);
      const payload = [
        ...candidates.map((item, idx) => ({
          id: item.id,
          isPurchased: false,
          sortOrder: idx,
        })),
        ...purchased.map((item, idx) => ({
          id: item.id,
          isPurchased: true,
          sortOrder: idx,
        })),
      ];
      if (payload.length === 0) return;
      try {
        await reorderPortfolioItems(payload);
      } catch (err) {
        showAlert('error', (err as Error).message);
        void loadData();
      }
    },
    [showAlert, loadData],
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDragId(Number(event.active.id));
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;
    const activeId = Number(active.id);
    const activeCol = findColumnOfId(activeId);
    const overCol = findColumnOfId(over.id);

    if (!activeCol || !overCol || activeCol === overCol) return;

    setItems((prev) =>
      prev.map((item) =>
        item.id === activeId
          ? { ...item, isPurchased: overCol === 'purchased' }
          : item,
      ),
    );
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragId(null);
    if (!over) return;

    const activeId = Number(active.id);
    const overId = over.id;
    const activeCol = findColumnOfId(activeId);
    const overCol = findColumnOfId(overId);
    if (!activeCol || !overCol) return;

    let nextItems = items;

    if (
      activeCol === overCol &&
      overId !== 'candidates' &&
      overId !== 'purchased'
    ) {
      const colList = items.filter((i) =>
        activeCol === 'purchased' ? i.isPurchased : !i.isPurchased,
      );
      const otherList = items.filter((i) =>
        activeCol === 'purchased' ? !i.isPurchased : i.isPurchased,
      );
      const oldIdx = colList.findIndex((i) => i.id === activeId);
      const newIdx = colList.findIndex((i) => i.id === Number(overId));
      if (oldIdx !== -1 && newIdx !== -1 && oldIdx !== newIdx) {
        const reordered = arrayMove(colList, oldIdx, newIdx);
        nextItems =
          activeCol === 'purchased'
            ? [...otherList, ...reordered]
            : [...reordered, ...otherList];
        setItems(nextItems);
      }
    } else if (activeCol !== overCol) {
      nextItems = items.map((item) =>
        item.id === activeId
          ? { ...item, isPurchased: overCol === 'purchased' }
          : item,
      );
      setItems(nextItems);
    }

    void persistKanbanOrder(nextItems);
  };

  const handleTogglePurchased = async (item: PortfolioItem) => {
    const nextPurchased = !item.isPurchased;
    const nextItems = items.map((i) =>
      i.id === item.id ? { ...i, isPurchased: nextPurchased } : i,
    );
    setItems(nextItems);
    try {
      await updatePortfolioItem(item.id, { isPurchased: nextPurchased });
    } catch (err) {
      showAlert('error', (err as Error).message);
      void loadData();
    }
  };

  const handleDeleteItem = async (id: number) => {
    const prev = items;
    setItems((list) => list.filter((i) => i.id !== id));
    try {
      await deletePortfolioItem(id);
      showAlert('success', '조합을 가계부에서 삭제했습니다.');
    } catch (err) {
      setItems(prev);
      showAlert('error', (err as Error).message);
    }
  };

  const handleSaveBudget = async (overrideValue?: number | null) => {
    const valueToSave =
      overrideValue !== undefined
        ? overrideValue
        : budgetInput.trim() === ''
          ? null
          : Number(budgetInput.trim());

    if (
      valueToSave !== null &&
      (!Number.isInteger(valueToSave) ||
        valueToSave < 1000 ||
        valueToSave > 1000000)
    ) {
      showAlert(
        'error',
        '주간 예산은 1,000원 ~ 1,000,000원 사이 정수로 입력해 주세요.',
      );
      return;
    }
    setSavingBudget(true);
    try {
      const res = await updateWeeklyBudget(valueToSave);
      setReport((prev) =>
        prev ? { ...prev, weeklyBudget: res.weeklyBudget } : prev,
      );
      setBudgetInput(res.weeklyBudget ? String(res.weeklyBudget) : '');
      setEditingBudget(false);
      showAlert('success', '주간 예산 한도를 저장했습니다.');
    } catch (err) {
      showAlert('error', (err as Error).message);
    } finally {
      setSavingBudget(false);
    }
  };

  const toggleNumber = (num: number) => {
    setSelectedNumbers((prev) => {
      if (prev.includes(num)) return prev.filter((n) => n !== num);
      if (prev.length >= 6) return prev;
      return [...prev, num].sort((a, b) => a - b);
    });
  };

  const handleRandomPick = () => {
    const pool = Array.from({ length: 45 }, (_, i) => i + 1);
    const picked: number[] = [];
    while (picked.length < 6) {
      const idx = Math.floor(Math.random() * pool.length);
      picked.push(pool.splice(idx, 1)[0]);
    }
    setSelectedNumbers(picked.sort((a, b) => a - b));
  };

  const handleAddManual = async () => {
    if (selectedNumbers.length !== 6) {
      showAlert('error', '번호 6개를 모두 선택해 주세요.');
      return;
    }
    setSubmitting(true);
    try {
      await addPortfolioItem({
        numbers: selectedNumbers,
        source: 'MANUAL',
        memo: manualMemo.trim() || undefined,
        isPurchased: addAsPurchased,
      });
      setSelectedNumbers([]);
      setManualMemo('');
      setShowAddForm(false);
      showAlert('success', '가계부에 새 조합을 추가했습니다.');
      await loadData();
    } catch (err) {
      showAlert('error', (err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSlipScanned = async (scanned: ScannedLottoResult) => {
    const targetEpisode = portfolio?.targetEpisode;
    if (
      scanned.episode !== null &&
      targetEpisode &&
      scanned.episode !== targetEpisode
    ) {
      showAlert(
        'error',
        `제 ${scanned.episode}회 용지입니다. 이번 주 추첨 회차(제 ${targetEpisode}회) 용지만 가계부에 등록할 수 있어요.`,
      );
      return;
    }

    const memoLabel =
      scanned.verificationType === 'ONLINE_OCR'
        ? '온라인 구매용지 등록'
        : 'QR 용지 등록';

    let addedCount = 0;
    let duplicateCount = 0;

    for (const numbers of scanned.games) {
      try {
        await addPortfolioItem({
          numbers,
          targetEpisode,
          source: 'SCAN',
          isPurchased: true,
          memo: memoLabel,
        });
        addedCount += 1;
      } catch (err) {
        const msg = err instanceof Error ? err.message : '';
        if (msg.includes('이미 동일한 번호')) {
          duplicateCount += 1;
        } else {
          showAlert('error', msg || '조합 등록 중 오류가 발생했습니다.');
        }
      }
    }

    if (addedCount > 0) {
      showAlert(
        'success',
        duplicateCount > 0
          ? `${addedCount}게임을 실제 구매 목록에 자동 등록했습니다. (중복 ${duplicateCount}게임 제외)`
          : `${addedCount}게임을 실제 구매 목록에 자동 등록했습니다.`,
      );
      await loadData();
    } else if (duplicateCount > 0) {
      showAlert(
        'error',
        '스캔한 모든 조합이 이미 이번 주 가계부에 등록되어 있습니다.',
      );
    }
  };

  const toggleEpisodeExpand = (ep: number) => {
    setExpandedEpisodes((prev) => {
      const next = new Set(prev);
      if (next.has(ep)) next.delete(ep);
      else next.add(ep);
      return next;
    });
  };

  if (!isAuthenticated) {
    return (
      <>
        <SEO
          title="로또 가계부 | Hactto"
          description="이번 주 내 조합을 드래그 앤 드롭으로 관리하고, 주간 예산 한도와 회차별 당첨 수지·복기 장부를 한눈에 확인하세요."
          canonical="https://hactto.com/ledger"
        />
        <GuestPreviewGate
          pageKey="ledger"
          badge="통합 로또 가계부"
          title="조합 관리부터 예산·수지 복기까지 한 권의 장부로"
          description="후보 조합을 드래그 앤 드롭으로 실제 구매 목록에 옮기면 이번 주 지출과 예산 한도가 실시간 반영되고, 토요일 추첨 직후 자동 채점 복기와 누적 수지 리포트까지 자동으로 기록됩니다."
          highlights={[
            {
              badge: 'D&D 칸반 보드',
              title: '드래그로 후보 ↔ 구매 관리',
              description:
                '준비한 조합을 구매 완료 영역으로 끌어다 놓으면 이번 주 지출액과 예산 게이지가 즉시 반영됩니다.',
            },
            {
              badge: '실시간 수지 장부',
              title: '주간 예산 한도 & 회수율 시각화',
              description:
                '지출과 당첨 수지를 직관적인 상승/하락 컬러로 한눈에 파악하고 계획적으로 로또를 즐기세요.',
            },
            {
              badge: '자동 채점 복기',
              title: '회차별 수지 내역 & ±1 아차상',
              description:
                '토요일 추첨 발표 후 담아둔 조합을 자동 채점해 당첨금과 아차상 번호까지 기록해 드립니다.',
            },
          ]}
        />
      </>
    );
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 pb-16">
      <SEO
        title="로또 가계부 | Hactto"
        description="이번 주 내 조합 칸반 D&D 관리, 주간 예산 한도 설정, 회차별 당첨 수지 및 자동 채점 복기 장부."
        canonical="https://hactto.com/ledger"
      />

      {/* Ledger Book Top Header */}
      <section className="relative overflow-hidden rounded-3xl border border-glass-border bg-card/90 p-5 sm:p-6 shadow-sm backdrop-blur-md">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-primary-cyan/35 bg-primary-cyan/12 px-2.5 py-0.5 text-[0.7rem] font-extrabold text-primary-cyan">
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />
                </svg>
                제 {portfolio?.targetEpisode ?? '-'}회 로또 가계부
              </span>
              <span className="text-xs font-medium text-muted">
                조합 관리 · 주간 예산 · 회차별 수지 복기
              </span>
            </div>
            <h1 className="mt-1.5 mb-0 text-xl sm:text-2xl font-extrabold tracking-tight text-main">
              나의 로또 여가 가계부
            </h1>
          </div>

          {/* Range Filter */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-glass-border bg-surface p-0.5">
              {(
                [
                  { id: 'all', label: '전체' },
                  { id: '10w', label: '최근 10주' },
                  { id: '3m', label: '최근 3개월' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRange(opt.id)}
                  className={`cursor-pointer rounded-lg border-none px-2.5 py-1 text-xs font-bold transition-colors ${
                    range === opt.id
                      ? 'bg-primary-cyan text-white'
                      : 'bg-transparent text-muted hover:text-main'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Weekly Budget Gauge Strip */}
        <div className="mt-5 rounded-2xl border border-glass-border bg-surface/80 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold text-main">
                이번 주 예산 한도
              </span>
              <span className="text-xs font-bold text-muted tabular-nums">
                실제 구매 {purchasedItems.length}게임 (
                {weeklySpent.toLocaleString()}원)
                {weeklyBudget
                  ? ` / 한도 ${weeklyBudget.toLocaleString()}원`
                  : ' · 한도 미설정'}
              </span>
              {isOverBudget && (
                <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[0.68rem] font-extrabold text-rose-500">
                  예산 초과
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={() => setEditingBudget((v) => !v)}
              className="cursor-pointer rounded-lg border border-glass-border bg-card px-2.5 py-1 text-xs font-bold text-primary-cyan hover:border-primary-cyan/50"
            >
              {editingBudget
                ? '닫기'
                : weeklyBudget
                  ? '한도 수정'
                  : '한도 설정'}
            </button>
          </div>

          {weeklyBudget && (
            <div className="mt-2.5">
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-canvas/80">
                <div
                  style={{ width: `${Math.min(100, budgetPercent)}%` }}
                  className={`h-full rounded-full transition-all duration-300 ${
                    isOverBudget
                      ? 'bg-rose-500'
                      : budgetPercent >= 80
                        ? 'bg-amber-500'
                        : 'bg-emerald-500'
                  }`}
                />
              </div>
              <div className="mt-1 flex justify-between text-[0.68rem] text-muted tabular-nums">
                <span>예산 사용률 {budgetPercent}%</span>
                <span>
                  {isOverBudget
                    ? `${(weeklySpent - weeklyBudget).toLocaleString()}원 초과`
                    : `잔여 ${(weeklyBudget - weeklySpent).toLocaleString()}원`}
                </span>
              </div>
            </div>
          )}

          {editingBudget && (
            <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-glass-border/70 pt-3">
              {BUDGET_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  disabled={savingBudget}
                  onClick={() => void handleSaveBudget(preset)}
                  className="cursor-pointer rounded-lg border border-glass-border bg-card px-2.5 py-1 text-xs font-bold text-main tabular-nums hover:border-primary-cyan/50 hover:text-primary-cyan"
                >
                  {preset.toLocaleString()}원
                </button>
              ))}
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={1000}
                  max={1000000}
                  step={1000}
                  value={budgetInput}
                  onChange={(e) => setBudgetInput(e.target.value)}
                  placeholder="직접 입력 (원)"
                  className="no-spin w-32 rounded-lg border border-glass-border bg-card px-2.5 py-1 text-xs font-semibold text-main outline-none focus:border-primary-cyan"
                />
                <button
                  type="button"
                  disabled={savingBudget}
                  onClick={() => void handleSaveBudget()}
                  className="cursor-pointer rounded-lg border-none bg-primary-cyan px-3 py-1 text-xs font-bold text-white"
                >
                  저장
                </button>
                {weeklyBudget && (
                  <button
                    type="button"
                    disabled={savingBudget}
                    onClick={() => void handleSaveBudget(null)}
                    className="cursor-pointer rounded-lg border border-glass-border bg-transparent px-2 py-1 text-xs text-muted hover:text-rose-500"
                  >
                    해제
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 4-KPI Stock-Style Ledger Summary Cards */}
        <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-2xl border border-glass-border bg-surface/70 p-4">
            <div className="text-[0.72rem] font-semibold text-muted">
              누적 지출
            </div>
            <div className="mt-1 font-display text-lg sm:text-xl font-extrabold text-main tabular-nums">
              {formatKrwCompact(ledgerSummary.totalCost)}
            </div>
            <div className="mt-0.5 text-[0.68rem] text-dim">
              실제 구매 기록 기준
            </div>
          </div>

          <div className="rounded-2xl border border-glass-border bg-surface/70 p-4">
            <div className="text-[0.72rem] font-semibold text-muted">
              누적 당첨금
            </div>
            <div className="mt-1 font-display text-lg sm:text-xl font-extrabold text-main tabular-nums">
              {formatKrwCompact(ledgerSummary.totalPrize)}
            </div>
            <div className="mt-0.5 text-[0.68rem] text-dim tabular-nums">
              당첨 {ledgerSummary.totalWins}건
              {ledgerSummary.bestRank
                ? ` · 최고 ${ledgerSummary.bestRank}등`
                : ''}
            </div>
          </div>

          <div
            className={`rounded-2xl border p-4 transition-colors ${netProfitTone.cardBorderClass}`}
          >
            <div className="flex items-center justify-between text-[0.72rem] font-semibold text-muted">
              <span>누적 순수지</span>
              <span
                className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.2 text-[0.62rem] font-extrabold ${netProfitTone.badgeClass}`}
              >
                <TrendArrowIcon
                  direction={netProfitTone.direction}
                  className="h-3 w-3"
                />
                {ledgerSummary.netProfit > 0
                  ? '플러스'
                  : ledgerSummary.netProfit < 0
                    ? '마이너스'
                    : '보합'}
              </span>
            </div>
            <div
              className={`mt-1 font-display text-lg sm:text-xl font-extrabold tabular-nums ${netProfitTone.textClass}`}
            >
              {ledgerSummary.netProfit > 0 ? '+' : ''}
              {formatKrwCompact(ledgerSummary.netProfit)}
            </div>
            <div className="mt-0.5 text-[0.68rem] text-dim">
              당첨금 − 지출 차액
            </div>
          </div>

          <div
            className={`rounded-2xl border p-4 transition-colors ${roiTone.cardBorderClass}`}
          >
            <div className="flex items-center justify-between text-[0.72rem] font-semibold text-muted">
              <span>누적 수익률 (회수율)</span>
              <span
                className={`inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.2 text-[0.62rem] font-extrabold ${roiTone.badgeClass}`}
              >
                <TrendArrowIcon
                  direction={roiTone.direction}
                  className="h-3 w-3"
                />
                {ledgerSummary.roiPercent > 0
                  ? '상승'
                  : ledgerSummary.roiPercent < 0
                    ? '하락'
                    : '0%'}
              </span>
            </div>
            <div
              className={`mt-1 font-display text-lg sm:text-xl font-extrabold tabular-nums ${roiTone.textClass}`}
            >
              {ledgerSummary.roiPercent > 0 ? '+' : ''}
              {ledgerSummary.roiPercent.toFixed(1)}%
            </div>
            <div className="mt-0.5 text-[0.68rem] text-dim">
              목표 예산 내 회차별 수지 지표
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-Tab Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-2xl border border-glass-border bg-card p-1">
          <button
            type="button"
            onClick={() => handleTabSwitch('combinations')}
            className={`cursor-pointer rounded-xl border-none px-4 py-2 text-xs sm:text-sm font-extrabold transition-colors ${
              activeTab === 'combinations'
                ? 'bg-primary-cyan text-white shadow-xs'
                : 'bg-transparent text-muted hover:text-main'
            }`}
          >
            이번 주 조합 보드 ({items.length})
          </button>
          <button
            type="button"
            onClick={() => handleTabSwitch('recap')}
            className={`cursor-pointer rounded-xl border-none px-4 py-2 text-xs sm:text-sm font-extrabold transition-colors ${
              activeTab === 'recap'
                ? 'bg-primary-cyan text-white shadow-xs'
                : 'bg-transparent text-muted hover:text-main'
            }`}
          >
            회차별 수지·복기 장부 ({report?.episodes.length ?? 0})
          </button>
        </div>

        {activeTab === 'combinations' && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowBalanceDetail((v) => !v)}
              className="cursor-pointer rounded-xl border border-glass-border bg-card px-3 py-2 text-xs font-bold text-main hover:border-primary-cyan/50"
            >
              균형 점수 {portfolio?.balance.balanceScore ?? 0}점{' '}
              {showBalanceDetail ? '접기' : '진단'}
            </button>
            <button
              type="button"
              onClick={() => setShowScanModal(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-500/45 bg-emerald-500/12 px-3.5 py-2 text-xs font-extrabold text-emerald-600 transition-colors hover:bg-emerald-500/20 dark:text-emerald-400"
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
                <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
                <circle cx="12" cy="13" r="3" />
              </svg>
              <span>용지 사진 등록</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="cursor-pointer rounded-xl border-none bg-primary-cyan px-3.5 py-2 text-xs font-extrabold text-white shadow-xs hover:opacity-95"
            >
              {showAddForm ? '입력 닫기' : '+ 조합 직접 추가'}
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-glass-border bg-card/80 py-20 text-muted">
          <div className="spinner !m-0" />
          <span className="text-sm font-medium">
            가계부를 불러오고 있어요...
          </span>
        </div>
      ) : activeTab === 'combinations' ? (
        <div className="space-y-5">
          {/* Manual Combination Input Drawer */}
          {showAddForm && (
            <section className="rounded-3xl border border-primary-cyan/40 bg-card/95 p-5 shadow-sm">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="m-0 text-sm font-extrabold text-main">
                    새 조합 직접 등록 (6개 선택)
                  </h2>
                  <p className="mt-0.5 mb-0 text-xs text-muted">
                    선택한 번호 ({selectedNumbers.length}/6)
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleRandomPick}
                    className="cursor-pointer rounded-lg border border-glass-border bg-surface px-2.5 py-1 text-xs font-bold text-main hover:border-primary-cyan/50"
                  >
                    자동 6구
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedNumbers([])}
                    className="cursor-pointer rounded-lg border border-glass-border bg-surface px-2.5 py-1 text-xs text-muted hover:text-main"
                  >
                    초기화
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-9 gap-1.5 sm:grid-cols-15">
                {Array.from({ length: 45 }, (_, idx) => idx + 1).map((num) => {
                  const selected = selectedNumbers.includes(num);
                  return (
                    <button
                      key={num}
                      type="button"
                      onClick={() => toggleNumber(num)}
                      className={`flex h-8 cursor-pointer items-center justify-center rounded-lg border text-xs font-extrabold tabular-nums transition-all ${
                        selected
                          ? 'border-primary-cyan bg-primary-cyan text-white scale-105'
                          : 'border-glass-border bg-surface text-main hover:border-primary-cyan/50'
                      }`}
                    >
                      {num}
                    </button>
                  );
                })}
              </div>

              <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
                <input
                  type="text"
                  maxLength={120}
                  value={manualMemo}
                  onChange={(e) => setManualMemo(e.target.value)}
                  placeholder="메모 (예: 직관 픽, 3번대 집중)"
                  className="flex-1 rounded-xl border border-glass-border bg-surface px-3 py-2 text-xs text-main outline-none focus:border-primary-cyan"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-bold text-main">
                  <input
                    type="checkbox"
                    checked={addAsPurchased}
                    onChange={(e) => setAddAsPurchased(e.target.checked)}
                  />
                  실제 구매 완료로 바로 등록
                </label>
                <button
                  type="button"
                  disabled={submitting || selectedNumbers.length !== 6}
                  onClick={() => void handleAddManual()}
                  className="cursor-pointer rounded-xl border-none bg-primary-cyan px-4 py-2 text-xs font-extrabold text-white disabled:opacity-45"
                >
                  {submitting ? '등록 중...' : '가계부에 저장'}
                </button>
              </div>
            </section>
          )}

          {/* Collapsible 1~45 Coverage & Balance Diagnostic */}
          {showBalanceDetail && portfolio && (
            <section className="rounded-3xl border border-glass-border bg-card/90 p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="m-0 text-sm font-extrabold text-main">
                  1~45 번호 커버리지 ({portfolio.balance.uniqueCoverageCount}
                  /45 · {portfolio.balance.coveragePercent}%)
                </h2>
                <span className="text-xs font-bold text-primary-cyan">
                  균형 점수 {portfolio.balance.balanceScore}점
                </span>
              </div>
              <div className="grid grid-cols-9 gap-1.5 sm:grid-cols-15">
                {Array.from({ length: 45 }, (_, idx) => idx + 1).map((num) => {
                  const count = portfolio.balance.numberFrequency[num] ?? 0;
                  const isOverheated =
                    portfolio.balance.overheatedNumbers.includes(num);
                  return (
                    <div
                      key={num}
                      title={`${num}번: ${count}회 포함`}
                      className={`flex flex-col items-center justify-center rounded-lg border py-1 text-[0.7rem] font-bold tabular-nums ${
                        isOverheated
                          ? 'border-amber-500/60 bg-amber-500/15 text-amber-600 dark:text-amber-300'
                          : count > 0
                            ? 'border-primary-cyan/45 bg-primary-cyan/12 text-primary-cyan'
                            : 'border-glass-border/60 bg-surface/40 text-dim'
                      }`}
                    >
                      <span>{num}</span>
                      <span className="text-[0.58rem] opacity-80">
                        {count > 0 ? `${count}회` : '-'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* 2-Column D&D Kanban Board */}
          <div className="rounded-2xl border border-glass-border/70 bg-card/60 px-4 py-2.5 text-xs text-muted">
            왼쪽 <strong className="text-main">후보 조합</strong> 카드를 오른쪽{' '}
            <strong className="text-emerald-600 dark:text-emerald-400">
              실제 구매 완료
            </strong>
            로 드래그(또는 버튼 클릭)하면 이번 주 지출액과 예산 게이지가 즉시
            반영됩니다.
          </div>

          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
          >
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              <KanbanColumnContainer
                id="candidates"
                title="후보 조합 (미구매)"
                subtitle="고민 중인 번호 조합 · 아직 지출에 포함되지 않음"
                count={candidateItems.length}
                accentClass="bg-sky-400"
              >
                <SortableContext
                  items={candidateItems.map((i) => i.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {candidateItems.length === 0 ? (
                    <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-glass-border py-10 text-center text-xs text-muted">
                      후보 조합이 없습니다. 위에서 조합을 추가하거나 구매
                      목록에서 끌어오세요.
                    </div>
                  ) : (
                    candidateItems.map((item) => (
                      <SortableCombinationCard
                        key={item.id}
                        item={item}
                        onTogglePurchased={handleTogglePurchased}
                        onDelete={handleDeleteItem}
                      />
                    ))
                  )}
                </SortableContext>
              </KanbanColumnContainer>

              <KanbanColumnContainer
                id="purchased"
                title="실제 구매 완료 (지출 반영)"
                subtitle={`이번 주 확정 지출: ${weeklySpent.toLocaleString()}원 · 토요일 자동 채점`}
                count={purchasedItems.length}
                accentClass="bg-emerald-500"
              >
                <SortableContext
                  items={purchasedItems.map((i) => i.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {purchasedItems.length === 0 ? (
                    <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-emerald-500/35 py-10 text-center text-xs text-muted">
                      실제 구매한 조합을 여기로 드래그해 놓으면 이번 주 가계부
                      지출에 반영됩니다.
                    </div>
                  ) : (
                    purchasedItems.map((item) => (
                      <SortableCombinationCard
                        key={item.id}
                        item={item}
                        onTogglePurchased={handleTogglePurchased}
                        onDelete={handleDeleteItem}
                      />
                    ))
                  )}
                </SortableContext>
              </KanbanColumnContainer>
            </div>

            <DragOverlay>
              {activeDragItem ? (
                <div className="rounded-2xl border-2 border-primary-cyan bg-card p-3.5 shadow-2xl">
                  <LottoBalls numbers={activeDragItem.numbers} size="sm" />
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>
        </div>
      ) : (
        /* Tab 2: Recap & Episode Ledger Table */
        <div className="space-y-4">
          {report && report.episodes.length > 0 ? (
            report.episodes.map((ep) => {
              const cost =
                ep.purchasedGames > 0 ? ep.purchasedCost : ep.totalCost;
              const net = ep.totalPrize - cost;
              const tone = getStockDeltaTone(net);
              const isExpanded = expandedEpisodes.has(ep.episode);

              return (
                <div
                  key={ep.episode}
                  className="overflow-hidden rounded-2xl border border-glass-border bg-card/90 shadow-xs"
                >
                  <button
                    type="button"
                    onClick={() => toggleEpisodeExpand(ep.episode)}
                    className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-3 border-none bg-transparent p-4 text-left transition-colors hover:bg-surface/60"
                  >
                    <div className="flex items-center gap-3">
                      <span className="rounded-xl border border-glass-border bg-surface px-2.5 py-1 font-display text-sm font-extrabold text-main tabular-nums">
                        제 {ep.episode}회
                      </span>
                      <div>
                        <div className="text-xs font-bold text-main">
                          {ep.status === 'PENDING'
                            ? '추첨 대기 중'
                            : ep.winCount > 0
                              ? `당첨 ${ep.winCount}건`
                              : '낙첨 복기 완료'}
                        </div>
                        <div className="text-[0.7rem] text-muted tabular-nums">
                          {ep.drawDate ?? '추첨일 예정'} · 총 {ep.totalGames}
                          게임 (구매 {ep.purchasedGames}게임)
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-4 tabular-nums">
                      <div className="text-right">
                        <div className="text-[0.68rem] text-muted">
                          지출 {formatKrwCompact(cost)} / 당첨{' '}
                          {formatKrwCompact(ep.totalPrize)}
                        </div>
                        <div
                          className={`text-sm font-extrabold ${tone.textClass}`}
                        >
                          {net > 0 ? '+' : ''}
                          {formatKrwCompact(net)}
                        </div>
                      </div>
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                        className={`text-muted transition-transform ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                      >
                        <path d="m6 9 6 6 6-6" />
                      </svg>
                    </div>
                  </button>

                  {isExpanded && (
                    <div className="border-t border-glass-border/70 bg-surface/45 p-4 space-y-3">
                      {ep.winningNumbers.length > 0 && (
                        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-glass-border bg-card px-3 py-2">
                          <span className="text-xs font-bold text-muted">
                            당첨번호
                          </span>
                          <LottoBalls numbers={ep.winningNumbers} size="sm" />
                          {ep.bonus !== null && (
                            <>
                              <span className="text-xs font-bold text-dim">
                                +
                              </span>
                              <LottoBall number={ep.bonus} size="sm" />
                            </>
                          )}
                        </div>
                      )}

                      <div className="space-y-2">
                        {ep.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-glass-border bg-card px-3 py-2.5"
                          >
                            <div className="flex flex-wrap items-center gap-2">
                              <LottoBalls numbers={item.numbers} size="sm" />
                              {item.nearMissNumbers.length > 0 && (
                                <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[0.66rem] font-bold text-amber-600 dark:text-amber-300">
                                  ±1 아차상: {item.nearMissNumbers.join(', ')}
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 text-xs font-bold tabular-nums">
                              {item.matchedRank ? (
                                <span className="rounded-lg bg-rose-500/15 px-2 py-0.5 text-rose-600 dark:text-rose-300">
                                  {item.matchedRank}등 (+
                                  {(item.prizeAmount ?? 0).toLocaleString()}원)
                                </span>
                              ) : (
                                <span className="text-muted">
                                  {item.matchedCount ?? 0}개 일치
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <div className="rounded-3xl border border-glass-border bg-card/80 py-16 text-center text-sm text-muted">
              아직 자동 채점된 회차 복기 내역이 없습니다. 이번 주 조합을
              담아두면 토요일 추첨 후 자동으로 기록됩니다.
            </div>
          )}
        </div>
      )}

      {/* Responsible Leisure Ledger Footer Note */}
      <p className="m-0 text-center text-[0.72rem] text-dim">
        로또 추첨은 매 회차 완전한 독립 시행입니다. 가계부 수지 지표는 건전한
        여가 예산 관리와 회차별 복기를 돕기 위한 개인 참고용 기록입니다.
      </p>

      <LottoScanModal
        isOpen={showScanModal}
        onClose={() => setShowScanModal(false)}
        onScanned={(scanned) => void handleSlipScanned(scanned)}
        confirmLabel="실제 구매 목록에 자동 등록"
      />
    </div>
  );
}
