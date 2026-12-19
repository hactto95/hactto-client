import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useApp } from '../../../../context/AppContext';
import { CustomSelect } from '../../../../components/CustomSelect';
import { AdminDatePicker } from '../components/AdminDatePicker';
import {
  ArchiveBoxIcon,
  ChatBubbleIcon,
  FlagIcon,
} from '../../../../components/Lounge/LoungeIcons';
import {
  createAdminChatArchive,
  createAdminChatRoom,
  deleteAdminChatArchive,
  deleteAdminChatRoom,
  fetchAdminChatArchiveDetail,
  fetchAdminChatArchives,
  fetchAdminChatConfig,
  fetchAdminChatOverview,
  fetchAdminChatReports,
  fetchAdminChatRooms,
  fetchAdminChatSanctions,
  fetchAdminChatSummaries,
  fetchAdminDailySummaryJob,
  fetchLatestAdminDailySummaryJob,
  resolveAdminChatReport,
  revokeAdminChatSanction,
  runAdminChatPurge,
  triggerAdminDailySummary,
  triggerAdminWeeklyBriefing,
  updateAdminChatConfig,
  updateAdminChatRoom,
  updateAdminChatSummary,
  type DailySummaryJobState,
  type FailedDailySummaryRoom,
} from '../../../../services/chatLoungeApi';
import type {
  AdminChatArchiveDetail,
  AdminChatArchiveItem,
  AdminChatLoungeConfig,
  AdminChatOverview,
  AdminChatReportItem,
  AdminChatSanctionItem,
  ChatAiSummaryItem,
  ChatReportReason,
  ChatRoomItem,
} from '../../../../types/chatLounge';

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function getKstYesterdayDateString(): string {
  const kstMs = Date.now() + 9 * 60 * 60 * 1000 - 24 * 60 * 60 * 1000;
  const d = new Date(kstMs);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('ko-KR', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const REPORT_REASON_LABELS: Record<ChatReportReason, string> = {
  SPAM: '스팸/도배',
  ABUSE: '욕설/비방',
  ILLEGAL_TIPSTER: '불법 픽/유료방 홍보',
  PRIVACY: '개인정보 노출',
  OTHER: '기타',
};

interface ResolveDraft {
  action: 'BLIND' | 'DELETE' | 'NONE';
  sanctionType: 'NONE' | 'MUTE' | 'BAN';
  sanctionHours: number;
  sanctionReason: string;
}

const DEFAULT_RESOLVE_DRAFT: ResolveDraft = {
  action: 'BLIND',
  sanctionType: 'NONE',
  sanctionHours: 24,
  sanctionReason: '',
};

interface ChatLoungeTabProps {
  focusSanctionUserId?: string | null;
  onClearFocusSanction?: () => void;
}

export function ChatLoungeTab({
  focusSanctionUserId = null,
  onClearFocusSanction,
}: ChatLoungeTabProps) {
  const { showAlert, showConfirm } = useApp();
  const activeSanctionsSectionRef = useRef<HTMLDivElement>(null);

  // Section 1: Overview & Storage
  const [overview, setOverview] = useState<AdminChatOverview | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(true);
  const [purging, setPurging] = useState(false);

  // Section 2: Rooms & Archives
  const [rooms, setRooms] = useState<ChatRoomItem[]>([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [showCreateRoom, setShowCreateRoom] = useState(false);
  const [creatingRoom, setCreatingRoom] = useState(false);
  const [newRoom, setNewRoom] = useState({
    slug: '',
    title: '',
    description: '',
    topicTag: '',
    sortOrder: 10,
    isActive: true,
  });

  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [editRoomForm, setEditRoomForm] = useState({
    title: '',
    description: '',
    topicTag: '',
    sortOrder: 0,
  });
  const [savingRoomId, setSavingRoomId] = useState<string | null>(null);

  const [archives, setArchives] = useState<AdminChatArchiveItem[]>([]);
  const [loadingArchives, setLoadingArchives] = useState(false);
  const [archivingRoomId, setArchivingRoomId] = useState<string | null>(null);
  const [selectedArchive, setSelectedArchive] =
    useState<AdminChatArchiveDetail | null>(null);
  const [loadingArchiveDetail, setLoadingArchiveDetail] = useState(false);

  // Section 3: Reports & Sanctions
  const [reportFilter, setReportFilter] = useState<
    'PENDING' | 'RESOLVED' | 'DISMISSED' | 'ALL'
  >('PENDING');
  const [reports, setReports] = useState<AdminChatReportItem[]>([]);
  const [loadingReports, setLoadingReports] = useState(true);
  const [expandedReportIds, setExpandedReportIds] = useState<
    Record<string, boolean>
  >({});
  const [expandedSanctionHistoryIds, setExpandedSanctionHistoryIds] = useState<
    Record<string, boolean>
  >({});
  const [resolveDrafts, setResolveDrafts] = useState<
    Record<string, ResolveDraft>
  >({});
  const [resolvingReportId, setResolvingReportId] = useState<string | null>(
    null,
  );
  const [sanctions, setSanctions] = useState<AdminChatSanctionItem[]>([]);
  const [loadingSanctions, setLoadingSanctions] = useState(true);
  const [revokingSanctionId, setRevokingSanctionId] = useState<string | null>(
    null,
  );

  // Section 4: AI Config & Summaries
  const [config, setConfig] = useState<AdminChatLoungeConfig | null>(null);
  const [configForm, setConfigForm] = useState({
    geminiModel: 'gemini-4-hydrogen',
    thinkingLevel: 'LOW',
    minSummaryMessages: 5,
    messageRetentionDays: 14,
    bannedKeywordsText: '',
    systemPromptOverride: '',
  });
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [savingConfig, setSavingConfig] = useState(false);
  const [dailyTargetDate, setDailyTargetDate] = useState<string>(() =>
    getKstYesterdayDateString(),
  );
  const [activeDailyJob, setActiveDailyJob] =
    useState<DailySummaryJobState | null>(null);
  const [triggeringDaily, setTriggeringDaily] = useState(false);
  const [triggeringRoomId, setTriggeringRoomId] = useState<string | null>(null);
  const [failedDailyRooms, setFailedDailyRooms] = useState<
    FailedDailySummaryRoom[]
  >([]);
  const [triggeringWeekly, setTriggeringWeekly] = useState(false);

  const [summaryScopeFilter, setSummaryScopeFilter] = useState<
    'ALL' | 'ROOM_DAILY' | 'GLOBAL_PRE_DRAW'
  >('ALL');
  const [summaries, setSummaries] = useState<ChatAiSummaryItem[]>([]);
  const [loadingSummaries, setLoadingSummaries] = useState(true);
  const [editingSummaryId, setEditingSummaryId] = useState<string | null>(null);
  const [editingSummaryTitle, setEditingSummaryTitle] = useState('');
  const [updatingSummaryId, setUpdatingSummaryId] = useState<string | null>(
    null,
  );

  // ===========================================================================
  // Data Loaders
  // ===========================================================================
  const loadOverview = useCallback(async () => {
    setLoadingOverview(true);
    try {
      const res = await fetchAdminChatOverview();
      setOverview(res);
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error
          ? err.message
          : '토론방 현황을 불러오지 못했습니다.',
      );
    } finally {
      setLoadingOverview(false);
    }
  }, [showAlert]);

  const loadRooms = useCallback(async () => {
    setLoadingRooms(true);
    try {
      const res = await fetchAdminChatRooms();
      setRooms(res);
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error
          ? err.message
          : '주제방 목록을 불러오지 못했습니다.',
      );
    } finally {
      setLoadingRooms(false);
    }
  }, [showAlert]);

  const loadArchives = useCallback(async () => {
    setLoadingArchives(true);
    try {
      const res = await fetchAdminChatArchives();
      setArchives(res);
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error
          ? err.message
          : '아카이브 목록을 불러오지 못했습니다.',
      );
    } finally {
      setLoadingArchives(false);
    }
  }, [showAlert]);

  const loadReports = useCallback(
    async (status: 'PENDING' | 'RESOLVED' | 'DISMISSED' | 'ALL') => {
      setLoadingReports(true);
      try {
        const res = await fetchAdminChatReports(status);
        setReports(res);
      } catch (err) {
        showAlert(
          'error',
          err instanceof Error
            ? err.message
            : '신고 목록을 불러오지 못했습니다.',
        );
      } finally {
        setLoadingReports(false);
      }
    },
    [showAlert],
  );

  const loadSanctions = useCallback(async () => {
    setLoadingSanctions(true);
    try {
      const res = await fetchAdminChatSanctions(true);
      setSanctions(res);
    } catch {
      // ignore sanction list failure
    } finally {
      setLoadingSanctions(false);
    }
  }, []);

  const loadConfig = useCallback(async () => {
    setLoadingConfig(true);
    try {
      const res = await fetchAdminChatConfig();
      setConfig(res);
      setConfigForm({
        geminiModel: res.geminiModel || 'gemini-4-hydrogen',
        thinkingLevel: res.thinkingLevel || 'LOW',
        minSummaryMessages: res.minSummaryMessages ?? 5,
        messageRetentionDays: res.messageRetentionDays ?? 14,
        bannedKeywordsText: Array.isArray(res.bannedKeywordsJson)
          ? res.bannedKeywordsJson.join(', ')
          : '',
        systemPromptOverride: res.systemPromptOverride || '',
      });
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error
          ? err.message
          : 'AI 사회자 설정을 불러오지 못했습니다.',
      );
    } finally {
      setLoadingConfig(false);
    }
  }, [showAlert]);

  const loadSummaries = useCallback(
    async (scope: 'ALL' | 'ROOM_DAILY' | 'GLOBAL_PRE_DRAW') => {
      setLoadingSummaries(true);
      try {
        const res = await fetchAdminChatSummaries(scope, 20);
        setSummaries(res);
      } catch (err) {
        showAlert(
          'error',
          err instanceof Error
            ? err.message
            : 'AI 요약 목록을 불러오지 못했습니다.',
        );
      } finally {
        setLoadingSummaries(false);
      }
    },
    [showAlert],
  );

  const refreshAll = useCallback(async () => {
    await Promise.all([
      loadOverview(),
      loadRooms(),
      loadArchives(),
      loadReports(reportFilter),
      loadSanctions(),
      loadConfig(),
      loadSummaries(summaryScopeFilter),
    ]);
  }, [
    loadOverview,
    loadRooms,
    loadArchives,
    loadReports,
    loadSanctions,
    reportFilter,
    loadConfig,
    loadSummaries,
    summaryScopeFilter,
  ]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const [ovRes, roomsRes, archivesRes, configRes, sanctionsRes] =
          await Promise.all([
            fetchAdminChatOverview(),
            fetchAdminChatRooms(),
            fetchAdminChatArchives(),
            fetchAdminChatConfig(),
            fetchAdminChatSanctions(true),
          ]);
        if (cancelled) return;
        setOverview(ovRes);
        setRooms(roomsRes);
        setArchives(archivesRes);
        setSanctions(sanctionsRes);
        setConfig(configRes);
        setConfigForm({
          geminiModel: configRes.geminiModel || 'gemini-4-hydrogen',
          thinkingLevel: configRes.thinkingLevel || 'LOW',
          minSummaryMessages: configRes.minSummaryMessages ?? 5,
          messageRetentionDays: configRes.messageRetentionDays ?? 14,
          bannedKeywordsText: Array.isArray(configRes.bannedKeywordsJson)
            ? configRes.bannedKeywordsJson.join(', ')
            : '',
          systemPromptOverride: configRes.systemPromptOverride || '',
        });
      } catch (err) {
        if (!cancelled) {
          showAlert(
            'error',
            err instanceof Error
              ? err.message
              : '토론방 초기 데이터를 불러오지 못했습니다.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingOverview(false);
          setLoadingRooms(false);
          setLoadingArchives(false);
          setLoadingSanctions(false);
          setLoadingConfig(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [showAlert]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetchAdminChatReports(reportFilter);
        if (!cancelled) {
          setReports(res);
        }
      } catch (err) {
        if (!cancelled) {
          showAlert(
            'error',
            err instanceof Error
              ? err.message
              : '신고 목록을 불러오지 못했습니다.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingReports(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reportFilter, showAlert]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetchAdminChatSummaries(summaryScopeFilter, 20);
        if (!cancelled) {
          setSummaries(res);
        }
      } catch (err) {
        if (!cancelled) {
          showAlert(
            'error',
            err instanceof Error
              ? err.message
              : 'AI 요약 목록을 불러오지 못했습니다.',
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingSummaries(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [summaryScopeFilter, showAlert]);

  // ===========================================================================
  // Handlers: Section 1 (Purge)
  // ===========================================================================
  const handleManualPurge = async () => {
    const confirmed = await showConfirm({
      title: '14일 경과 메시지 수동 Purge',
      message:
        '보관 기간(기본 14일)이 지난 ChatMessage를 즉시 영구 삭제합니다. 계속하시겠습니까?',
      confirmLabel: 'Purge 실행',
      variant: 'danger',
    });
    if (!confirmed) return;

    setPurging(true);
    try {
      const res = await runAdminChatPurge();
      showAlert(
        'success',
        `Purge 완료: ${res.deletedCount.toLocaleString()}건 삭제 (기준일: ${formatDateTime(res.cutoffDate)})`,
      );
      await loadOverview();
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : 'Purge 실행에 실패했습니다.',
      );
    } finally {
      setPurging(false);
    }
  };

  // ===========================================================================
  // Handlers: Section 2 (Rooms & Archives)
  // ===========================================================================
  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !newRoom.slug.trim() ||
      !newRoom.title.trim() ||
      !newRoom.topicTag.trim()
    ) {
      showAlert('error', '슬러그, 방 제목, 주제 태그를 모두 입력해 주세요.');
      return;
    }
    setCreatingRoom(true);
    try {
      await createAdminChatRoom({
        slug: newRoom.slug.trim().toLowerCase(),
        title: newRoom.title.trim(),
        description: newRoom.description.trim(),
        topicTag: newRoom.topicTag.trim(),
        sortOrder: Number(newRoom.sortOrder) || 0,
        isActive: newRoom.isActive,
      });
      showAlert('success', '새 주제방이 추가되었습니다.');
      setNewRoom({
        slug: '',
        title: '',
        description: '',
        topicTag: '',
        sortOrder: 10,
        isActive: true,
      });
      setShowCreateRoom(false);
      await Promise.all([loadRooms(), loadOverview()]);
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : '주제방 생성에 실패했습니다.',
      );
    } finally {
      setCreatingRoom(false);
    }
  };

  const handleToggleRoomActive = async (room: ChatRoomItem) => {
    setSavingRoomId(room.id);
    try {
      await updateAdminChatRoom(room.id, { isActive: !room.isActive });
      showAlert(
        'success',
        `'${room.title}' 상태가 ${!room.isActive ? '활성' : '비활성'}으로 변경되었습니다.`,
      );
      await Promise.all([loadRooms(), loadOverview()]);
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : '방 상태 변경에 실패했습니다.',
      );
    } finally {
      setSavingRoomId(null);
    }
  };

  const startEditRoom = (room: ChatRoomItem) => {
    setEditingRoomId(room.id);
    setEditRoomForm({
      title: room.title,
      description: room.description,
      topicTag: room.topicTag,
      sortOrder: room.sortOrder,
    });
  };

  const handleSaveRoomEdit = async (roomId: string) => {
    if (!editRoomForm.title.trim() || !editRoomForm.topicTag.trim()) {
      showAlert('error', '방 제목과 주제 태그는 필수입니다.');
      return;
    }
    setSavingRoomId(roomId);
    try {
      await updateAdminChatRoom(roomId, {
        title: editRoomForm.title.trim(),
        description: editRoomForm.description.trim(),
        topicTag: editRoomForm.topicTag.trim(),
        sortOrder: Number(editRoomForm.sortOrder) || 0,
      });
      showAlert('success', '주제방 정보가 수정되었습니다.');
      setEditingRoomId(null);
      await loadRooms();
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : '주제방 수정에 실패했습니다.',
      );
    } finally {
      setSavingRoomId(null);
    }
  };

  const handleDeleteRoom = async (room: ChatRoomItem) => {
    const confirmed = await showConfirm({
      title: '주제방 삭제',
      message: `'${room.title}' 주제방을 삭제하시겠습니까? 관련 메시지 및 설정에 영향을 줄 수 있습니다.`,
      confirmLabel: '삭제',
      variant: 'danger',
    });
    if (!confirmed) return;

    setSavingRoomId(room.id);
    try {
      await deleteAdminChatRoom(room.id);
      showAlert('success', `'${room.title}' 주제방이 삭제되었습니다.`);
      await Promise.all([loadRooms(), loadOverview()]);
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : '주제방 삭제에 실패했습니다.',
      );
    } finally {
      setSavingRoomId(null);
    }
  };

  const handleCreateArchive = async (room: ChatRoomItem) => {
    setArchivingRoomId(room.id);
    try {
      const created = await createAdminChatArchive(room.id);
      showAlert(
        'success',
        `'${room.title}' gzip 아카이브 생성 완료 (${created.messageCount}건 · ${formatBytes(created.byteSize)})`,
      );
      await Promise.all([loadArchives(), loadOverview()]);
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : '아카이브 생성에 실패했습니다.',
      );
    } finally {
      setArchivingRoomId(null);
    }
  };

  const handleViewArchive = async (archiveId: string) => {
    setLoadingArchiveDetail(true);
    try {
      const detail = await fetchAdminChatArchiveDetail(archiveId);
      setSelectedArchive(detail);
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error
          ? err.message
          : '아카이브 상세 내용을 불러오지 못했습니다.',
      );
    } finally {
      setLoadingArchiveDetail(false);
    }
  };

  const handleDeleteArchive = async (archive: AdminChatArchiveItem) => {
    const confirmed = await showConfirm({
      title: '아카이브 삭제',
      message: `'${archive.roomTitle}' 아카이브(${archive.messageCount}건)를 영구 삭제하시겠습니까?`,
      confirmLabel: '삭제',
      variant: 'danger',
    });
    if (!confirmed) return;

    try {
      await deleteAdminChatArchive(archive.id);
      showAlert('success', '아카이브가 삭제되었습니다.');
      if (selectedArchive?.id === archive.id) {
        setSelectedArchive(null);
      }
      await Promise.all([loadArchives(), loadOverview()]);
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : '아카이브 삭제에 실패했습니다.',
      );
    }
  };

  // ===========================================================================
  // Handlers: Section 3 (Reports & Sanctions)
  // ===========================================================================
  const getDraft = (reportId: string): ResolveDraft =>
    resolveDrafts[reportId] ?? DEFAULT_RESOLVE_DRAFT;

  const updateDraft = (reportId: string, patch: Partial<ResolveDraft>) => {
    setResolveDrafts((prev) => ({
      ...prev,
      [reportId]: { ...(prev[reportId] ?? DEFAULT_RESOLVE_DRAFT), ...patch },
    }));
  };

  const handleResolveReport = async (
    report: AdminChatReportItem,
    status: 'RESOLVED' | 'DISMISSED',
  ) => {
    const draft = getDraft(report.id);
    setResolvingReportId(report.id);
    try {
      await resolveAdminChatReport(report.id, {
        status,
        action: status === 'RESOLVED' ? draft.action : 'NONE',
        sanctionType:
          status === 'RESOLVED' && draft.sanctionType !== 'NONE'
            ? draft.sanctionType
            : undefined,
        sanctionHours:
          status === 'RESOLVED' && draft.sanctionType !== 'NONE'
            ? Number(draft.sanctionHours) || 24
            : undefined,
        sanctionReason:
          status === 'RESOLVED' && draft.sanctionType !== 'NONE'
            ? draft.sanctionReason.trim() || '커뮤니티 운영 정책 위반'
            : undefined,
      });
      showAlert(
        'success',
        status === 'RESOLVED'
          ? '신고 조치가 완료되었습니다.'
          : '신고가 반려 처리되었습니다.',
      );
      await Promise.all([
        loadReports(reportFilter),
        loadSanctions(),
        loadOverview(),
      ]);
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : '신고 처리에 실패했습니다.',
      );
    } finally {
      setResolvingReportId(null);
    }
  };

  useEffect(() => {
    if (!focusSanctionUserId || loadingSanctions) return;
    activeSanctionsSectionRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  }, [focusSanctionUserId, loadingSanctions]);

  const handleRevokeSanction = async (sanction: AdminChatSanctionItem) => {
    const label = sanction.nickname || sanction.userId;
    if (
      !window.confirm(
        `"${label}" 사용자의 ${sanction.type === 'BAN' ? '이용 정지' : '채팅 금지'} 제재를 즉시 해제할까요?`,
      )
    ) {
      return;
    }
    setRevokingSanctionId(sanction.id);
    try {
      const res = await revokeAdminChatSanction(sanction.id);
      const answeredCount = res.autoAnsweredInquiriesCount ?? 0;
      showAlert(
        'success',
        answeredCount > 0
          ? `${label} 사용자의 제재를 즉시 해제하고 대기 중인 1:1 소명 문의 ${answeredCount}건에 자동 답변을 발송했습니다.`
          : `${label} 사용자의 제재를 즉시 해제하고 알림을 발송했습니다.`,
      );
      if (focusSanctionUserId === sanction.userId) {
        onClearFocusSanction?.();
      }
      await loadSanctions();
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : '제재 해제에 실패했습니다.',
      );
    } finally {
      setRevokingSanctionId(null);
    }
  };

  // ===========================================================================
  // Handlers: Section 4 (AI Config & Summaries)
  // ===========================================================================
  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingConfig(true);
    try {
      const keywords = configForm.bannedKeywordsText
        .split(/[,\n]/)
        .map((k) => k.trim())
        .filter(Boolean);
      const updated = await updateAdminChatConfig({
        geminiModel: configForm.geminiModel.trim() || 'gemini-4-hydrogen',
        thinkingLevel: configForm.thinkingLevel.trim() || 'LOW',
        minSummaryMessages: Math.max(1, Number(configForm.minSummaryMessages)),
        messageRetentionDays: Math.max(
          1,
          Number(configForm.messageRetentionDays),
        ),
        bannedKeywordsJson: keywords,
        systemPromptOverride: configForm.systemPromptOverride.trim() || null,
      });
      setConfig(updated);
      showAlert('success', 'AI 사회자 및 토론방 설정이 저장되었습니다.');
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : '설정 저장에 실패했습니다.',
      );
    } finally {
      setSavingConfig(false);
    }
  };

  const activeJobId = activeDailyJob?.jobId ?? null;
  const activeJobStatus = activeDailyJob?.status ?? null;

  useEffect(() => {
    let cancelled = false;
    void fetchLatestAdminDailySummaryJob()
      .then((latest) => {
        if (cancelled || !latest) return;
        if (latest.status === 'RUNNING') {
          setActiveDailyJob(latest);
          if (latest.roomId) {
            setTriggeringRoomId(latest.roomId);
          } else {
            setTriggeringDaily(true);
          }
        } else if (latest.failedRooms?.length > 0) {
          setFailedDailyRooms(latest.failedRooms);
        }
      })
      .catch(() => {
        // Ignore initial job state restore errors
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!activeJobId || activeJobStatus !== 'RUNNING') return;

    let cancelled = false;
    const poll = async () => {
      try {
        const job = await fetchAdminDailySummaryJob(activeJobId);
        if (cancelled) return;
        setActiveDailyJob(job);

        if (job.status === 'RUNNING') {
          return;
        }

        setTriggeringDaily(false);
        setTriggeringRoomId(null);

        const failed = job.failedRooms ?? [];
        if (job.roomId) {
          const roomLabel =
            rooms.find((r) => r.id === job.roomId)?.title ?? '선택 방';
          if (job.status === 'FAILED') {
            showAlert(
              'error',
              `[${roomLabel}] (${job.summaryDate}) AI 요약 실패: ${job.error || '알 수 없는 오류'}`,
            );
          } else if (failed.length > 0) {
            setFailedDailyRooms((prev) => [
              ...prev.filter((r) => r.roomId !== job.roomId),
              ...failed,
            ]);
            showAlert(
              'error',
              `[${roomLabel}] (${job.summaryDate}) AI 요약 실패: ${failed[0].error}`,
            );
          } else if (job.processedRooms > 0) {
            setFailedDailyRooms((prev) =>
              prev.filter((r) => r.roomId !== job.roomId),
            );
            showAlert(
              'success',
              `[${roomLabel}] (${job.summaryDate}) 일일 AI 요약 생성 완료${job.round ? ` (제 ${job.round}회)` : ''}`,
            );
          } else {
            setFailedDailyRooms((prev) =>
              prev.filter((r) => r.roomId !== job.roomId),
            );
            showAlert(
              'success',
              `[${roomLabel}] (${job.summaryDate}) 주제 관련 대화가 부족해 요약이 스킵되었습니다.`,
            );
          }
        } else {
          setFailedDailyRooms(failed);
          if (job.status === 'FAILED') {
            showAlert(
              'error',
              `(${job.summaryDate}) 일일 요약 작업 중단: ${job.error || '알 수 없는 오류'}`,
            );
          } else if (failed.length > 0) {
            showAlert(
              'error',
              `(${job.summaryDate}) 일일 요약 일부 실패: 성공 ${job.processedRooms}개 / 스킵 ${job.skippedRooms}개 / 실패 ${failed.length}개 (Slack 알림 발송됨)`,
            );
          } else {
            showAlert(
              'success',
              `(${job.summaryDate}) 일일 요약 완료: ${job.processedRooms}개 방 생성 (스킵 ${job.skippedRooms}개${job.round ? `, 제 ${job.round}회` : ''})`,
            );
          }
        }

        await Promise.all([loadSummaries(summaryScopeFilter), loadOverview()]);
      } catch {
        // Retry on next polling interval
      }
    };

    const timer = window.setInterval(() => {
      void poll();
    }, 3000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [
    activeJobId,
    activeJobStatus,
    loadOverview,
    loadSummaries,
    rooms,
    showAlert,
    summaryScopeFilter,
  ]);

  const handleTriggerDailySummary = async () => {
    setTriggeringDaily(true);
    try {
      const targetDate = dailyTargetDate || getKstYesterdayDateString();
      const job = await triggerAdminDailySummary({ targetDate });
      setActiveDailyJob(job);
      if (job.alreadyRunning) {
        showAlert(
          'success',
          `(${job.summaryDate}) 일일 요약이 이미 백그라운드에서 실행 중입니다. 진행 상태를 계속 추적합니다.`,
        );
      } else {
        showAlert(
          'success',
          `(${job.summaryDate}) 일일 요약을 백그라운드에서 시작했습니다. (이미 생성된 방은 자동 스킵)`,
        );
      }
    } catch (err) {
      setTriggeringDaily(false);
      showAlert(
        'error',
        err instanceof Error ? err.message : '일일 요약 수동 실행 실패',
      );
    }
  };

  const handleTriggerRoomDailySummary = async (
    roomId: string,
    roomTitle: string,
  ) => {
    setTriggeringRoomId(roomId);
    try {
      const targetDate = dailyTargetDate || getKstYesterdayDateString();
      const job = await triggerAdminDailySummary({ roomId, targetDate });
      setActiveDailyJob(job);
      if (job.alreadyRunning) {
        showAlert(
          'success',
          `[${roomTitle}] (${job.summaryDate}) 요약이 이미 백그라운드에서 실행 중입니다.`,
        );
      } else {
        showAlert(
          'success',
          `[${roomTitle}] (${job.summaryDate}) AI 요약을 백그라운드에서 시작했습니다.`,
        );
      }
    } catch (err) {
      setTriggeringRoomId(null);
      showAlert(
        'error',
        err instanceof Error
          ? err.message
          : `[${roomTitle}] AI 요약 수동 실행 실패`,
      );
    }
  };

  const handleTriggerWeeklyBriefing = async () => {
    setTriggeringWeekly(true);
    try {
      const res = await triggerAdminWeeklyBriefing();
      if (!res) {
        showAlert(
          'error',
          '종합 브리핑 생성 대상 메시지가 부족하거나 이미 스킵되었습니다.',
        );
      } else {
        showAlert(
          'success',
          `토요일 18시 종합 브리핑 생성 완료: 제 ${res.round}회 (${res.title})`,
        );
      }
      await Promise.all([loadSummaries(summaryScopeFilter), loadOverview()]);
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : '종합 브리핑 수동 실행 실패',
      );
    } finally {
      setTriggeringWeekly(false);
    }
  };

  const handleToggleSummaryPublished = async (summary: ChatAiSummaryItem) => {
    setUpdatingSummaryId(summary.id);
    try {
      await updateAdminChatSummary(summary.id, {
        isPublished: !summary.isPublished,
      });
      showAlert(
        'success',
        `AI 요약이 ${!summary.isPublished ? '공개' : '비공개'}로 전환되었습니다.`,
      );
      await loadSummaries(summaryScopeFilter);
    } catch (err) {
      showAlert(
        'error',
        err instanceof Error ? err.message : '공개 상태 변경 실패',
      );
    } finally {
      setUpdatingSummaryId(null);
    }
  };

  const handleSaveSummaryTitle = async (summaryId: string) => {
    if (!editingSummaryTitle.trim()) {
      showAlert('error', '요약 제목을 입력해 주세요.');
      return;
    }
    setUpdatingSummaryId(summaryId);
    try {
      await updateAdminChatSummary(summaryId, {
        title: editingSummaryTitle.trim(),
      });
      showAlert('success', 'AI 요약 제목이 수정되었습니다.');
      setEditingSummaryId(null);
      await loadSummaries(summaryScopeFilter);
    } catch (err) {
      showAlert('error', err instanceof Error ? err.message : '제목 수정 실패');
    } finally {
      setUpdatingSummaryId(null);
    }
  };

  // ===========================================================================
  // Render
  // ===========================================================================
  return (
    <div className="flex flex-col gap-5 text-left pb-6">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="m-0 flex items-center gap-2 text-base font-extrabold text-main">
            <ChatBubbleIcon className="h-4 w-4 text-primary-cyan" />
            <span>로또 토론방 통합 관리 콘솔</span>
          </h3>
          <p className="m-0 mt-0.5 text-xs text-dim">
            실시간 접속 현황, DB 용량·Purge, 주제방 CRUD·gzip 아카이브, 신고
            제재, AI 사회자 설정을 한곳에서 제어합니다.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void refreshAll()}
          className="px-3 py-1.5 rounded-lg bg-surface hover:bg-surface-hover border border-glass-border text-xs font-semibold text-main cursor-pointer"
        >
          전체 새로고침
        </button>
      </div>

      {/* =================================================================== */}
      {/* SECTION 1: 실시간 현황 & DB 용량 카드                               */}
      {/* =================================================================== */}
      <section className="bg-surface border border-glass-border rounded-xl p-4 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="m-0 text-sm font-bold text-main">
              1. 실시간 현황 & DB 용량
            </h4>
            <p className="m-0 text-[0.72rem] text-dim mt-0.5">
              현재 접속자, 메시지 누적 용량, 아카이브 크기를 모니터링하고 14일
              경과 메시지를 수동 정리합니다.
            </p>
          </div>
          <button
            type="button"
            disabled={purging}
            onClick={() => void handleManualPurge()}
            className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/40 text-rose-400 text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            {purging ? 'Purge 실행 중...' : '수동 14일 Purge 실행'}
          </button>
        </div>

        {loadingOverview && !overview ? (
          <div className="py-6 text-center text-xs text-dim">
            현황 지표를 불러오는 중...
          </div>
        ) : overview ? (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="bg-card border border-glass-border rounded-xl p-3.5">
                <div className="text-[0.72rem] text-muted">실시간 참여자</div>
                <div className="text-2xl font-extrabold text-emerald-400 mt-1 tabular-nums">
                  {overview.totalOnlineCount.toLocaleString()}
                  <span className="text-xs font-normal text-dim ml-1">명</span>
                </div>
              </div>
              <div className="bg-card border border-glass-border rounded-xl p-3.5">
                <div className="text-[0.72rem] text-muted">활성 / 전체 방</div>
                <div className="text-2xl font-extrabold text-primary-cyan mt-1 tabular-nums">
                  {overview.activeRoomsCount}
                  <span className="text-sm font-semibold text-dim">
                    {' '}
                    / {overview.totalRoomsCount}
                  </span>
                </div>
              </div>
              <div className="bg-card border border-glass-border rounded-xl p-3.5">
                <div className="text-[0.72rem] text-muted">오늘 메시지</div>
                <div className="text-2xl font-extrabold text-main mt-1 tabular-nums">
                  {overview.todayMessagesCount.toLocaleString()}
                  <span className="text-xs font-normal text-dim ml-1">건</span>
                </div>
              </div>
              <div className="bg-card border border-glass-border rounded-xl p-3.5">
                <div className="text-[0.72rem] text-muted">미처리 신고</div>
                <div
                  className={`text-2xl font-extrabold mt-1 tabular-nums ${
                    overview.pendingReportsCount > 0
                      ? 'text-rose-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {overview.pendingReportsCount.toLocaleString()}
                  <span className="text-xs font-normal text-dim ml-1">건</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="bg-card/70 border border-glass-border rounded-xl px-3.5 py-2.5 flex items-center justify-between">
                <div>
                  <div className="text-[0.7rem] text-dim">ChatMessage 누적</div>
                  <div className="text-sm font-bold text-main tabular-nums">
                    {overview.storageStats.totalMessages.toLocaleString()}건
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-primary-cyan/10 text-primary-cyan text-xs font-bold tabular-nums">
                  ≈ {formatBytes(overview.storageStats.estimatedMessageBytes)}
                </span>
              </div>

              <div className="bg-card/70 border border-glass-border rounded-xl px-3.5 py-2.5 flex items-center justify-between">
                <div>
                  <div className="text-[0.7rem] text-dim">
                    ChatRoomArchive (gzip)
                  </div>
                  <div className="text-sm font-bold text-main tabular-nums">
                    {overview.storageStats.totalArchives.toLocaleString()}개
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-primary-purple/10 text-primary-purple text-xs font-bold tabular-nums">
                  {formatBytes(overview.storageStats.totalArchiveBytes)}
                </span>
              </div>

              <div className="bg-card/70 border border-glass-border rounded-xl px-3.5 py-2.5 flex items-center justify-between">
                <div>
                  <div className="text-[0.7rem] text-dim">
                    AI 요약 누적 / 최근 일일 요약
                  </div>
                  <div className="text-sm font-bold text-main tabular-nums">
                    {overview.storageStats.totalSummaries.toLocaleString()}건
                  </div>
                </div>
                <span className="text-[0.7rem] text-dim tabular-nums">
                  {formatDateTime(overview.latestDailySummaryAt)}
                </span>
              </div>
            </div>
          </>
        ) : (
          <div className="py-4 text-center text-xs text-dim">
            현황 데이터를 불러오지 못했습니다.
          </div>
        )}
      </section>

      {/* =================================================================== */}
      {/* SECTION 2: 주제방 관리 (CRUD + 아카이빙)                            */}
      {/* =================================================================== */}
      <section className="bg-surface border border-glass-border rounded-xl p-4 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="m-0 text-sm font-bold text-main">
              2. 주제방 관리 (CRUD + gzip 아카이빙)
            </h4>
            <p className="m-0 text-[0.72rem] text-dim mt-0.5">
              기본 5개 주제방 및 추가 생성된 토론방을 활성화·수정·아카이빙할 수
              있습니다.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCreateRoom((v) => !v)}
            className="px-3 py-1.5 rounded-lg bg-primary-cyan/15 hover:bg-primary-cyan/25 border border-primary-cyan/40 text-primary-cyan text-xs font-bold cursor-pointer"
          >
            {showCreateRoom ? '닫기' : '+ 새 주제방 추가'}
          </button>
        </div>

        {/* Create Room Form */}
        {showCreateRoom && (
          <form
            onSubmit={handleCreateRoom}
            className="bg-card border border-primary-cyan/30 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3"
          >
            <div className="flex flex-col gap-1">
              <label className="text-[0.7rem] font-semibold text-muted">
                슬러그 (영문/하이픈)
              </label>
              <input
                type="text"
                value={newRoom.slug}
                onChange={(e) =>
                  setNewRoom((prev) => ({ ...prev, slug: e.target.value }))
                }
                placeholder="e.g. bonus-number-talk"
                className="input-glow px-3 py-1.5 text-xs"
                required
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[0.7rem] font-semibold text-muted">
                주제방 제목
              </label>
              <input
                type="text"
                value={newRoom.title}
                onChange={(e) =>
                  setNewRoom((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder="예: 보너스볼 집중 분석방"
                className="input-glow px-3 py-1.5 text-xs"
                required
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[0.7rem] font-semibold text-muted">
                주제 태그 (topicTag)
              </label>
              <input
                type="text"
                value={newRoom.topicTag}
                onChange={(e) =>
                  setNewRoom((prev) => ({ ...prev, topicTag: e.target.value }))
                }
                placeholder="예: 보너스볼"
                className="input-glow px-3 py-1.5 text-xs"
                required
              />
            </div>
            <div className="flex flex-col gap-1 sm:col-span-2">
              <label className="text-[0.7rem] font-semibold text-muted">
                설명
              </label>
              <input
                type="text"
                value={newRoom.description}
                onChange={(e) =>
                  setNewRoom((prev) => ({
                    ...prev,
                    description: e.target.value,
                  }))
                }
                placeholder="주제방에 대한 간단한 안내 문구"
                className="input-glow px-3 py-1.5 text-xs"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[0.7rem] font-semibold text-muted">
                정렬 순서 (sortOrder)
              </label>
              <input
                type="number"
                value={newRoom.sortOrder}
                onChange={(e) =>
                  setNewRoom((prev) => ({
                    ...prev,
                    sortOrder: Number(e.target.value),
                  }))
                }
                className="input-glow px-3 py-1.5 text-xs"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3 flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-main cursor-pointer">
                <input
                  type="checkbox"
                  checked={newRoom.isActive}
                  onChange={(e) =>
                    setNewRoom((prev) => ({
                      ...prev,
                      isActive: e.target.checked,
                    }))
                  }
                />
                생성 즉시 활성화
              </label>
              <button
                type="submit"
                disabled={creatingRoom}
                className="px-4 py-1.5 rounded-lg bg-primary-cyan text-white border-none text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {creatingRoom ? '추가 중...' : '주제방 생성'}
              </button>
            </div>
          </form>
        )}

        {/* Rooms Table */}
        {loadingRooms ? (
          <div className="py-6 text-center text-xs text-dim">
            주제방 목록을 불러오는 중...
          </div>
        ) : rooms.length === 0 ? (
          <div className="py-6 text-center text-xs text-dim">
            등록된 주제방이 없습니다.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-xs">
              <thead>
                <tr className="border-b border-glass-border text-dim text-left">
                  <th className="py-2 px-2">순서</th>
                  <th className="py-2 px-2">주제방 / 태그</th>
                  <th className="py-2 px-2">접속 / 오늘</th>
                  <th className="py-2 px-2">활성</th>
                  <th className="py-2 px-2 text-right">관리</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-glass-border/60">
                {rooms.map((room) => {
                  const isEditing = editingRoomId === room.id;
                  const busy = savingRoomId === room.id;

                  return (
                    <React.Fragment key={room.id}>
                      <tr className="hover:bg-card/40">
                        <td className="py-2.5 px-2 tabular-nums text-dim">
                          {room.sortOrder}
                        </td>
                        <td className="py-2.5 px-2">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="px-1.5 py-0.5 rounded bg-primary-cyan/10 text-primary-cyan text-[10px] font-bold">
                              #{room.topicTag}
                            </span>
                            <span className="font-bold text-main">
                              {room.title}
                            </span>
                            <span className="text-[10px] text-dim font-mono">
                              ({room.slug})
                            </span>
                          </div>
                          <div className="text-[11px] text-muted mt-0.5 line-clamp-1">
                            {room.description}
                          </div>
                        </td>
                        <td className="py-2.5 px-2 whitespace-nowrap tabular-nums">
                          <span className="text-emerald-400 font-bold">
                            ● {room.onlineCount}명
                          </span>
                          <span className="text-dim ml-2">
                            오늘 {room.messageCountToday}건
                          </span>
                        </td>
                        <td className="py-2.5 px-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleToggleRoomActive(room)}
                            className={`px-2 py-0.5 rounded-full text-[11px] font-bold border cursor-pointer disabled:opacity-50 ${
                              room.isActive
                                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                : 'bg-surface-hover text-dim border-glass-border'
                            }`}
                          >
                            {room.isActive ? '활성' : '비활성'}
                          </button>
                        </td>
                        <td className="py-2.5 px-2 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                isEditing
                                  ? setEditingRoomId(null)
                                  : startEditRoom(room)
                              }
                              className="px-2 py-1 rounded bg-card hover:bg-surface-hover border border-glass-border text-main text-[11px] cursor-pointer"
                            >
                              {isEditing ? '취소' : '수정'}
                            </button>
                            <button
                              type="button"
                              disabled={
                                triggeringDaily || triggeringRoomId === room.id
                              }
                              onClick={() =>
                                void handleTriggerRoomDailySummary(
                                  room.id,
                                  room.title,
                                )
                              }
                              className="px-2 py-1 rounded bg-primary-cyan/15 hover:bg-primary-cyan/25 border border-primary-cyan/30 text-primary-cyan text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                            >
                              {triggeringRoomId === room.id
                                ? '요약 중...'
                                : 'AI 요약'}
                            </button>
                            <button
                              type="button"
                              disabled={archivingRoomId === room.id}
                              onClick={() => void handleCreateArchive(room)}
                              className="px-2 py-1 rounded bg-primary-purple/15 hover:bg-primary-purple/25 border border-primary-purple/30 text-primary-purple text-[11px] font-semibold cursor-pointer disabled:opacity-50"
                            >
                              {archivingRoomId === room.id
                                ? '압축 중...'
                                : 'gzip 아카이브 생성'}
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleDeleteRoom(room)}
                              className="px-2 py-1 rounded bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 text-[11px] cursor-pointer disabled:opacity-50"
                            >
                              삭제
                            </button>
                          </div>
                        </td>
                      </tr>

                      {isEditing && (
                        <tr className="bg-card/80">
                          <td colSpan={5} className="p-3">
                            <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5 items-end">
                              <label className="flex flex-col gap-1">
                                <span className="text-[11px] font-semibold text-dim">
                                  방 제목
                                </span>
                                <input
                                  type="text"
                                  value={editRoomForm.title}
                                  onChange={(e) =>
                                    setEditRoomForm((prev) => ({
                                      ...prev,
                                      title: e.target.value,
                                    }))
                                  }
                                  placeholder="방 제목"
                                  className="input-glow px-2.5 py-1.5 text-xs"
                                />
                              </label>
                              <label className="flex flex-col gap-1">
                                <span className="text-[11px] font-semibold text-dim">
                                  주제 태그
                                </span>
                                <input
                                  type="text"
                                  value={editRoomForm.topicTag}
                                  onChange={(e) =>
                                    setEditRoomForm((prev) => ({
                                      ...prev,
                                      topicTag: e.target.value,
                                    }))
                                  }
                                  placeholder="주제 태그"
                                  className="input-glow px-2.5 py-1.5 text-xs"
                                />
                              </label>
                              <label className="flex flex-col gap-1">
                                <span className="text-[11px] font-semibold text-dim">
                                  정렬 순서 (낮을수록 상단)
                                </span>
                                <input
                                  type="number"
                                  value={editRoomForm.sortOrder}
                                  onChange={(e) =>
                                    setEditRoomForm((prev) => ({
                                      ...prev,
                                      sortOrder: Number(e.target.value),
                                    }))
                                  }
                                  placeholder="정렬 순서"
                                  className="input-glow px-2.5 py-1.5 text-xs"
                                />
                              </label>
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => void handleSaveRoomEdit(room.id)}
                                className="h-[34px] px-3 py-1.5 rounded-lg bg-primary-cyan text-white border-none text-xs font-bold cursor-pointer disabled:opacity-50"
                              >
                                변경 저장
                              </button>
                              <label className="flex flex-col gap-1 sm:col-span-4">
                                <span className="text-[11px] font-semibold text-dim">
                                  방 설명
                                </span>
                                <input
                                  type="text"
                                  value={editRoomForm.description}
                                  onChange={(e) =>
                                    setEditRoomForm((prev) => ({
                                      ...prev,
                                      description: e.target.value,
                                    }))
                                  }
                                  placeholder="방 설명"
                                  className="input-glow px-2.5 py-1.5 text-xs"
                                />
                              </label>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Saved gzip Archives List */}
        <div className="border-t border-glass-border pt-3.5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-main">
              저장된 gzip 아카이브 ({archives.length}개)
            </span>
            <button
              type="button"
              onClick={() => void loadArchives()}
              className="text-[11px] text-primary-cyan bg-transparent border-none cursor-pointer hover:underline"
            >
              목록 갱신
            </button>
          </div>
          {loadingArchives ? (
            <div className="text-xs text-dim py-3 text-center">
              아카이브 불러오는 중...
            </div>
          ) : archives.length === 0 ? (
            <div className="text-xs text-dim py-3 text-center bg-card/40 rounded-lg border border-glass-border/60">
              생성된 아카이브가 없습니다. 위 주제방에서 [gzip 아카이브 생성]을
              눌러 스냅샷을 보관할 수 있습니다.
            </div>
          ) : (
            <div className="flex flex-col gap-1.5">
              {archives.map((arc) => (
                <div
                  key={arc.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-card border border-glass-border px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="px-1.5 py-0.5 rounded bg-primary-purple/15 text-primary-purple text-[10px] font-bold">
                      #{arc.topicTag}
                    </span>
                    <span className="font-bold text-main">{arc.roomTitle}</span>
                    {arc.round && (
                      <span className="text-[11px] text-dim">
                        제 {arc.round}회
                      </span>
                    )}
                    <span className="text-[11px] text-muted tabular-nums">
                      {arc.messageCount.toLocaleString()}건 ·{' '}
                      {formatBytes(arc.byteSize)}
                    </span>
                    <span className="text-[11px] text-dim tabular-nums">
                      {formatDateTime(arc.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={loadingArchiveDetail}
                      onClick={() => void handleViewArchive(arc.id)}
                      className="px-2.5 py-1 rounded bg-surface hover:bg-surface-hover border border-glass-border text-main text-[11px] cursor-pointer"
                    >
                      내용 보기
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteArchive(arc)}
                      className="px-2.5 py-1 rounded bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-rose-400 text-[11px] cursor-pointer"
                    >
                      삭제
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* =================================================================== */}
      {/* SECTION 3: 신고 큐 & 제재 관리                                      */}
      {/* =================================================================== */}
      <section className="bg-surface border border-glass-border rounded-xl p-4 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="m-0 text-sm font-bold text-main">
              3. 신고 큐 & 제재 관리
            </h4>
            <p className="m-0 text-[0.72rem] text-dim mt-0.5">
              신고된 메시지의 전후 문맥(±5개)을 확인하고 블라인드·삭제 및
              채팅금지(MUTE)/차단(BAN) 제재를 적용합니다.
            </p>
          </div>
          <div className="inline-flex items-center gap-1 bg-card border border-glass-border rounded-lg p-0.5">
            {(
              [
                { key: 'PENDING', label: '미처리' },
                { key: 'RESOLVED', label: '처리됨' },
                { key: 'DISMISSED', label: '반려됨' },
                { key: 'ALL', label: '전체' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => setReportFilter(opt.key)}
                className={`px-2.5 py-1 rounded-md text-xs font-bold border-none cursor-pointer ${
                  reportFilter === opt.key
                    ? 'bg-primary-cyan text-white'
                    : 'bg-transparent text-muted hover:text-main'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {loadingReports ? (
          <div className="py-6 text-center text-xs text-dim">
            신고 목록을 불러오는 중...
          </div>
        ) : reports.length === 0 ? (
          <div className="py-6 text-center text-xs text-dim bg-card/40 rounded-lg border border-glass-border/60">
            해당 상태의 신고 내역이 없습니다.
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {reports.map((rep) => {
              const isExpanded = Boolean(expandedReportIds[rep.id]);
              const isHistoryExpanded = Boolean(
                expandedSanctionHistoryIds[rep.id],
              );
              const sanctionHistory = rep.reportedUserSanctionHistory ?? [];
              const draft = getDraft(rep.id);
              const busy = resolvingReportId === rep.id;
              const contextList = Array.isArray(rep.contextSnapshot)
                ? rep.contextSnapshot
                : [];

              return (
                <div
                  key={rep.id}
                  className="bg-card border border-glass-border rounded-xl p-3.5 flex flex-col gap-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap text-xs">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          rep.status === 'PENDING'
                            ? 'bg-amber-500/20 text-amber-300'
                            : rep.status === 'RESOLVED'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : 'bg-surface-hover text-dim'
                        }`}
                      >
                        {rep.status}
                      </span>
                      <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-400 text-[10px] font-bold">
                        {REPORT_REASON_LABELS[rep.reason] || rep.reason}
                      </span>
                      {rep.room && (
                        <span className="text-primary-cyan font-semibold">
                          [{rep.room.title}]
                        </span>
                      )}
                      <span className="text-muted">
                        신고자:{' '}
                        <strong className="text-main">
                          {rep.reporterNickname || rep.reporterId.slice(0, 8)}
                        </strong>
                      </span>
                      <span className="text-muted">
                        대상:{' '}
                        <strong className="text-rose-300">
                          {rep.reportedUserNickname ||
                            rep.reportedUserId?.slice(0, 8) ||
                            '알 수 없음'}
                        </strong>
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                          sanctionHistory.length > 0
                            ? 'bg-amber-500/15 text-amber-400 border-amber-500/35'
                            : 'bg-surface text-dim border-glass-border'
                        }`}
                      >
                        {sanctionHistory.length > 0
                          ? `과거 제재 ${sanctionHistory.length}건`
                          : '과거 제재 없음'}
                      </span>
                      <span className="text-[11px] text-dim tabular-nums">
                        {formatDateTime(rep.createdAt)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {sanctionHistory.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSanctionHistoryIds((prev) => ({
                              ...prev,
                              [rep.id]: !prev[rep.id],
                            }))
                          }
                          className="px-2.5 py-1 rounded bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-[11px] font-semibold text-amber-400 cursor-pointer"
                        >
                          {isHistoryExpanded
                            ? '제재 이력 닫기 ▲'
                            : `과거 제재 이력 (${sanctionHistory.length}건) ▼`}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedReportIds((prev) => ({
                            ...prev,
                            [rep.id]: !prev[rep.id],
                          }))
                        }
                        className="px-2.5 py-1 rounded bg-surface hover:bg-surface-hover border border-glass-border text-[11px] font-semibold text-main cursor-pointer"
                      >
                        {isExpanded
                          ? '전후 문맥 닫기 ▲'
                          : `전후 문맥 보기 (${contextList.length}건) ▼`}
                      </button>
                    </div>
                  </div>

                  {isHistoryExpanded && sanctionHistory.length > 0 && (
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/[0.06] p-2.5 flex flex-col gap-1.5">
                      <div className="text-[11px] font-bold text-amber-400">
                        대상 이용자 과거 제재 이력 ({sanctionHistory.length}건)
                      </div>
                      {sanctionHistory.map((h) => (
                        <div
                          key={h.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-glass-border/70 bg-card/70 px-2.5 py-1.5 text-[11px]"
                        >
                          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                h.type === 'BAN'
                                  ? 'bg-rose-500/15 text-rose-400'
                                  : 'bg-amber-500/15 text-amber-400'
                              }`}
                            >
                              {h.type === 'BAN' ? '이용 정지' : '채팅 금지'}
                            </span>
                            <span
                              className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                                h.isActive
                                  ? 'bg-rose-500/20 text-rose-300'
                                  : 'bg-surface text-dim'
                              }`}
                            >
                              {h.isActive ? '적용 중' : '만료/해제'}
                            </span>
                            <span className="text-main/90 truncate">
                              {h.reason}
                            </span>
                          </div>
                          <span className="text-[10px] text-dim tabular-nums shrink-0">
                            {formatDateTime(h.createdAt)}
                            {h.expiresAt
                              ? ` ~ ${formatDateTime(h.expiresAt)}`
                              : ' (영구)'}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {rep.detail && (
                    <div className="text-xs text-muted bg-surface/60 rounded-lg px-3 py-2 border border-glass-border/60">
                      신고 사유 상세: {rep.detail}
                    </div>
                  )}

                  {/* Context Snapshot Viewer (±5 messages) */}
                  {isExpanded && (
                    <div className="rounded-lg bg-surface border border-glass-border p-3 flex flex-col gap-1.5">
                      <div className="text-[11px] font-bold text-dim mb-1">
                        신고 시점 전후 문맥 스냅샷 (±5 메시지)
                      </div>
                      {contextList.length === 0 ? (
                        <div className="text-xs text-dim">
                          저장된 문맥 스냅샷이 없습니다.
                        </div>
                      ) : (
                        contextList.map((msg) => (
                          <div
                            key={msg.id}
                            className={`rounded-lg px-2.5 py-1.5 text-xs border ${
                              msg.isTarget
                                ? 'bg-rose-500/15 border-rose-500/40 text-main'
                                : 'bg-card/60 border-glass-border/50 text-muted'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2 text-[10px] mb-0.5">
                              <span className="inline-flex items-center gap-1 font-bold">
                                {msg.isTarget && (
                                  <span className="inline-flex items-center gap-1 text-rose-500">
                                    <FlagIcon className="h-3 w-3" />
                                    <span>신고 대상 메시지 ·</span>
                                  </span>
                                )}
                                {msg.senderType} (
                                {msg.userId ? msg.userId.slice(0, 8) : 'SYSTEM'}
                                )
                              </span>
                              <span className="text-dim tabular-nums">
                                {formatDateTime(msg.createdAt)}
                              </span>
                            </div>
                            <div className="whitespace-pre-wrap break-words">
                              {msg.content}
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  )}

                  {/* Resolve Controls for PENDING reports */}
                  {rep.status === 'PENDING' && (
                    <div className="pt-2 border-t border-glass-border/70 flex flex-wrap items-center gap-2 text-xs">
                      <CustomSelect
                        value={draft.action}
                        onChange={(val) =>
                          updateDraft(rep.id, {
                            action: val as 'BLIND' | 'DELETE' | 'NONE',
                          })
                        }
                        minWidth={170}
                        options={[
                          {
                            value: 'BLIND',
                            label: '메시지 블라인드 (BLIND)',
                            labelClassName: 'text-amber-400',
                          },
                          {
                            value: 'DELETE',
                            label: '메시지 삭제 (DELETE)',
                            labelClassName: 'text-rose-400',
                          },
                          { value: 'NONE', label: '메시지 유지 (NONE)' },
                        ]}
                      />

                      <CustomSelect
                        value={draft.sanctionType}
                        onChange={(val) =>
                          updateDraft(rep.id, {
                            sanctionType: val as 'NONE' | 'MUTE' | 'BAN',
                          })
                        }
                        minWidth={150}
                        options={[
                          { value: 'NONE', label: '제재 없음' },
                          {
                            value: 'MUTE',
                            label: '채팅 금지 (MUTE)',
                            labelClassName: 'text-amber-400',
                          },
                          {
                            value: 'BAN',
                            label: '라운지 차단 (BAN)',
                            labelClassName: 'text-rose-400',
                          },
                        ]}
                      />

                      {draft.sanctionType !== 'NONE' && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {(
                            [
                              { label: '1시간', hours: 1 },
                              { label: '24시간', hours: 24 },
                              { label: '7일', hours: 168 },
                              { label: '30일', hours: 720 },
                            ] as const
                          ).map((preset) => (
                            <button
                              key={preset.hours}
                              type="button"
                              onClick={() =>
                                updateDraft(rep.id, {
                                  sanctionHours: preset.hours,
                                })
                              }
                              className={`h-8 px-2.5 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors ${
                                draft.sanctionHours === preset.hours
                                  ? 'border-primary-cyan/60 bg-primary-cyan/15 text-primary-cyan'
                                  : 'border-glass-border bg-surface text-muted hover:text-main hover:bg-surface-hover'
                              }`}
                            >
                              {preset.label}
                            </button>
                          ))}
                          <div className="inline-flex h-8 items-center rounded-lg border border-glass-border bg-input px-2.5 focus-within:border-primary-cyan">
                            <input
                              type="number"
                              min={1}
                              max={8760}
                              aria-label="제재 시간 직접 입력"
                              value={draft.sanctionHours}
                              onChange={(e) =>
                                updateDraft(rep.id, {
                                  sanctionHours: Math.max(
                                    1,
                                    Number(e.target.value) || 1,
                                  ),
                                })
                              }
                              className="w-12 border-none bg-transparent p-0 text-right font-mono text-xs text-main focus:outline-none"
                            />
                            <span className="ml-1 shrink-0 text-[11px] text-dim">
                              시간
                            </span>
                          </div>
                        </div>
                      )}

                      <div className="flex w-full flex-wrap items-center gap-2 pt-1">
                        {draft.sanctionType !== 'NONE' && (
                          <input
                            type="text"
                            value={draft.sanctionReason}
                            onChange={(e) =>
                              updateDraft(rep.id, {
                                sanctionReason: e.target.value,
                              })
                            }
                            placeholder="제재 사유 입력 (미입력 시 '신고 처리에 따른 제재')..."
                            className="input-glow !w-auto flex-1 min-w-[200px] px-3 py-1.5 text-xs"
                          />
                        )}
                        <div className="flex items-center gap-1.5 ml-auto shrink-0">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void handleResolveReport(rep, 'RESOLVED')
                            }
                            className="px-3.5 py-1.5 rounded-lg bg-rose-500 text-white border-none text-xs font-bold cursor-pointer disabled:opacity-50"
                          >
                            {busy ? '처리 중...' : '조치 완료'}
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              void handleResolveReport(rep, 'DISMISSED')
                            }
                            className="px-3 py-1.5 rounded-lg bg-surface hover:bg-surface-hover border border-glass-border text-main text-xs cursor-pointer disabled:opacity-50"
                          >
                            신고 반려
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Active Sanctions Sub-Panel (1:1 문의 소명 시 즉시 해제) */}
        <div
          ref={activeSanctionsSectionRef}
          className="pt-3 border-t border-glass-border flex flex-col gap-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h5 className="m-0 text-xs font-bold text-main">
                현재 활성 제재 목록 ({sanctions.length}명)
              </h5>
              <p className="m-0 text-[0.7rem] text-dim mt-0.5">
                1:1 문의 소명 확인 후 즉시 해제하면 대상 이용자에게 해제 알림이
                발송되고 토론방 입력창이 바로 열립니다.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void loadSanctions()}
              className="px-2.5 py-1 rounded-lg bg-card hover:bg-surface-hover border border-glass-border text-[11px] font-semibold text-muted hover:text-main cursor-pointer"
            >
              목록 새로고침
            </button>
          </div>

          {loadingSanctions ? (
            <div className="text-xs text-dim py-3 text-center">
              제재 목록을 불러오는 중...
            </div>
          ) : sanctions.length === 0 ? (
            <div className="rounded-lg border border-glass-border bg-card/40 py-4 text-center text-xs text-dim">
              현재 활성화된 채팅 제재가 없습니다.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {sanctions.map((s) => {
                const isFocused = Boolean(
                  focusSanctionUserId && s.userId === focusSanctionUserId,
                );
                return (
                  <div
                    key={s.id}
                    className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-xs transition-all ${
                      isFocused
                        ? 'border-primary-cyan bg-primary-cyan/10 ring-1 ring-primary-cyan/40'
                        : 'border-glass-border bg-card/60'
                    }`}
                  >
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                            s.type === 'BAN'
                              ? 'bg-rose-500/15 text-rose-400 border-rose-500/35'
                              : 'bg-amber-500/15 text-amber-400 border-amber-500/35'
                          }`}
                        >
                          {s.type === 'BAN'
                            ? '이용 정지 (BAN)'
                            : '채팅 금지 (MUTE)'}
                        </span>
                        <span className="font-bold text-main">
                          {s.nickname || '닉네임 없음'}
                        </span>
                        <span className="font-mono text-[11px] text-dim">
                          ({s.userId})
                        </span>
                        <span className="text-[11px] text-dim">
                          ·{' '}
                          {s.expiresAt
                            ? `${formatDateTime(s.expiresAt)} 해제 예정`
                            : '영구 제재'}
                        </span>
                      </div>
                      <div className="text-[11px] text-muted truncate">
                        사유: {s.reason}
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={revokingSanctionId === s.id}
                      onClick={() => void handleRevokeSanction(s)}
                      className="shrink-0 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-400 text-[11px] font-bold cursor-pointer disabled:opacity-50 transition-colors"
                    >
                      {revokingSanctionId === s.id
                        ? '해제 중...'
                        : '제재 즉시 해제'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* =================================================================== */}
      {/* SECTION 4: AI 사회자 설정 & 공지 제어                               */}
      {/* =================================================================== */}
      <section className="bg-surface border border-glass-border rounded-xl p-4 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="m-0 text-sm font-bold text-main">
              4. AI 사회자 설정 & 요약 제어
            </h4>
            <p className="m-0 text-[0.72rem] text-dim mt-0.5">
              Gemini 모델·금칙어·시스템 프롬프트를 조정하고, 일일 23시 요약 및
              토요일 18시 종합 브리핑을 수동 실행·공개 제어합니다.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <AdminDatePicker
              label="기준일(KST)"
              value={dailyTargetDate}
              onChange={setDailyTargetDate}
              disabled={triggeringDaily || Boolean(triggeringRoomId)}
            />
            <button
              type="button"
              disabled={triggeringDaily || Boolean(triggeringRoomId)}
              onClick={() => void handleTriggerDailySummary()}
              className="px-3 py-1.5 rounded-lg bg-primary-cyan/15 hover:bg-primary-cyan/25 border border-primary-cyan/40 text-primary-cyan text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {triggeringDaily
                ? '백그라운드 실행 중...'
                : '일일 요약 수동 실행'}
            </button>
            <button
              type="button"
              disabled={triggeringWeekly}
              onClick={() => void handleTriggerWeeklyBriefing()}
              className="px-3 py-1.5 rounded-lg bg-primary-purple/15 hover:bg-primary-purple/25 border border-primary-purple/40 text-primary-purple text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {triggeringWeekly
                ? '실행 중...'
                : '토요일 18시 종합 브리핑 수동 실행'}
            </button>
          </div>
        </div>

        {/* Active Async Daily Summary Job Progress Banner */}
        {activeDailyJob?.status === 'RUNNING' && (
          <div className="rounded-xl border border-primary-cyan/35 bg-primary-cyan/10 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-primary-cyan font-semibold">
              <span className="inline-block w-2 h-2 rounded-full bg-primary-cyan animate-pulse" />
              <span>
                [{activeDailyJob.summaryDate}] AI 일일 요약 백그라운드 실행 중
                {activeDailyJob.totalRooms > 0
                  ? ` (${activeDailyJob.completedRooms}/${activeDailyJob.totalRooms}방 처리)`
                  : ' (방 목록 준비 중...)'}
              </span>
            </div>
            <div className="text-[11px] text-dim font-mono">
              생성 {activeDailyJob.processedRooms} · 스킵{' '}
              {activeDailyJob.skippedRooms} · 실패{' '}
              {activeDailyJob.failedRooms.length}
            </div>
          </div>
        )}

        {/* Failed Rooms Retry Banner */}
        {failedDailyRooms.length > 0 && (
          <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3.5 flex flex-col gap-2">
            <div className="text-xs font-bold text-rose-400">
              일일 AI 요약 실패 방 ({failedDailyRooms.length}건) — 아래 방만
              개별 재실행할 수 있습니다
            </div>
            <div className="flex flex-col gap-1.5">
              {failedDailyRooms.map((f) => (
                <div
                  key={f.roomId}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-500/25 bg-card/70 px-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <span className="font-bold text-main">{f.roomTitle}</span>{' '}
                    <span className="font-mono text-[11px] text-dim">
                      ({f.roomSlug})
                    </span>
                    <div className="text-[11px] text-rose-300/90 truncate">
                      {f.error}
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={triggeringDaily || triggeringRoomId === f.roomId}
                    onClick={() =>
                      void handleTriggerRoomDailySummary(f.roomId, f.roomTitle)
                    }
                    className="shrink-0 px-3 py-1 rounded-lg bg-rose-500 hover:brightness-105 border-none text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                  >
                    {triggeringRoomId === f.roomId ? '재실행 중...' : '재실행'}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Per-Room Manual Daily Summary Trigger Bar */}
        {rooms.length > 0 && (
          <div className="rounded-xl border border-glass-border bg-card/60 px-3.5 py-2.5 flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold text-dim mr-1">
              방별 개별 수동 실행:
            </span>
            {rooms
              .filter((r) => r.isActive)
              .map((room) => {
                const isFailed = failedDailyRooms.some(
                  (f) => f.roomId === room.id,
                );
                const isRunning = triggeringRoomId === room.id;
                return (
                  <button
                    key={room.id}
                    type="button"
                    disabled={triggeringDaily || isRunning}
                    onClick={() =>
                      void handleTriggerRoomDailySummary(room.id, room.title)
                    }
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition-colors disabled:opacity-50 ${
                      isFailed
                        ? 'border-rose-500/45 bg-rose-500/15 text-rose-400 hover:bg-rose-500/25'
                        : 'border-glass-border bg-surface text-muted hover:border-primary-cyan/40 hover:text-primary-cyan'
                    }`}
                  >
                    {isRunning
                      ? `${room.title} 실행 중...`
                      : isFailed
                        ? `${room.title} (실패 · 재실행)`
                        : room.title}
                  </button>
                );
              })}
          </div>
        )}

        {/* AI Config Form */}
        {loadingConfig && !config ? (
          <div className="py-4 text-center text-xs text-dim">
            AI 사회자 설정을 불러오는 중...
          </div>
        ) : (
          <form
            onSubmit={handleSaveConfig}
            className="bg-card border border-glass-border rounded-xl p-4 flex flex-col gap-3"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[0.7rem] font-semibold text-muted">
                  Gemini 모델 (geminiModel)
                </label>
                <input
                  type="text"
                  value={configForm.geminiModel}
                  onChange={(e) =>
                    setConfigForm((prev) => ({
                      ...prev,
                      geminiModel: e.target.value,
                    }))
                  }
                  placeholder="gemini-4-hydrogen"
                  className="input-glow px-2.5 py-1.5 text-xs"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[0.7rem] font-semibold text-muted">
                  Thinking Level
                </label>
                <CustomSelect
                  value={configForm.thinkingLevel}
                  onChange={(val) =>
                    setConfigForm((prev) => ({
                      ...prev,
                      thinkingLevel: val,
                    }))
                  }
                  className="w-full"
                  buttonClassName="w-full"
                  options={[
                    { value: 'MINIMAL', label: 'MINIMAL' },
                    { value: 'LOW', label: 'LOW' },
                    { value: 'MEDIUM', label: 'MEDIUM' },
                    { value: 'HIGH', label: 'HIGH' },
                  ]}
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[0.7rem] font-semibold text-muted">
                  최소 요약 메시지 수
                </label>
                <input
                  type="number"
                  min={1}
                  value={configForm.minSummaryMessages}
                  onChange={(e) =>
                    setConfigForm((prev) => ({
                      ...prev,
                      minSummaryMessages: Number(e.target.value),
                    }))
                  }
                  className="input-glow px-2.5 py-1.5 text-xs"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[0.7rem] font-semibold text-muted">
                  메시지 보관 일수 (일)
                </label>
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={configForm.messageRetentionDays}
                  onChange={(e) =>
                    setConfigForm((prev) => ({
                      ...prev,
                      messageRetentionDays: Number(e.target.value),
                    }))
                  }
                  className="input-glow px-2.5 py-1.5 text-xs"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-[0.7rem] font-semibold text-muted">
                  금칙어 목록 (쉼표 또는 줄바꿈 구분)
                </label>
                <textarea
                  rows={3}
                  value={configForm.bannedKeywordsText}
                  onChange={(e) =>
                    setConfigForm((prev) => ({
                      ...prev,
                      bannedKeywordsText: e.target.value,
                    }))
                  }
                  placeholder="유료픽, 100%당첨, 카톡문의..."
                  className="input-glow px-2.5 py-1.5 text-xs resize-y"
                />
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-[0.7rem] font-semibold text-muted">
                  시스템 프롬프트 오버라이드 (비워두면 기본 프롬프트 사용)
                </label>
                <textarea
                  rows={3}
                  value={configForm.systemPromptOverride}
                  onChange={(e) =>
                    setConfigForm((prev) => ({
                      ...prev,
                      systemPromptOverride: e.target.value,
                    }))
                  }
                  placeholder="AI 사회자 요약 톤/규칙을 커스터마이징하려면 입력..."
                  className="input-glow px-2.5 py-1.5 text-xs resize-y"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-dim">
                {config?.updatedAt
                  ? `마지막 수정: ${formatDateTime(config.updatedAt)}`
                  : ''}
              </span>
              <button
                type="submit"
                disabled={savingConfig}
                className="px-4 py-1.5 rounded-lg bg-primary-cyan text-white border-none text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {savingConfig ? '저장 중...' : 'AI 사회자 설정 저장'}
              </button>
            </div>
          </form>
        )}

        {/* Recent AI Summaries List */}
        <div className="border-t border-glass-border pt-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="text-xs font-bold text-main">
              최근 AI 요약 및 브리핑 ({summaries.length}건)
            </span>
            <div className="inline-flex items-center gap-1 bg-card border border-glass-border rounded-lg p-0.5">
              {(
                [
                  { key: 'ALL', label: '전체' },
                  { key: 'ROOM_DAILY', label: '일일 방 요약' },
                  { key: 'GLOBAL_PRE_DRAW', label: '토요일 종합' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setSummaryScopeFilter(opt.key)}
                  className={`px-2 py-1 rounded text-[11px] font-bold border-none cursor-pointer ${
                    summaryScopeFilter === opt.key
                      ? 'bg-primary-purple text-white'
                      : 'bg-transparent text-muted hover:text-main'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {loadingSummaries ? (
            <div className="py-4 text-center text-xs text-dim">
              AI 요약 목록을 불러오는 중...
            </div>
          ) : summaries.length === 0 ? (
            <div className="py-4 text-center text-xs text-dim bg-card/40 rounded-lg border border-glass-border/60">
              생성된 AI 요약이 아직 없습니다.
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              {summaries.map((item) => {
                const isEditing = editingSummaryId === item.id;
                const busy = updatingSummaryId === item.id;
                return (
                  <div
                    key={item.id}
                    className="bg-card border border-glass-border rounded-xl p-3 flex flex-col gap-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap text-xs">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            item.scope === 'GLOBAL_PRE_DRAW'
                              ? 'bg-primary-purple/20 text-primary-purple'
                              : 'bg-primary-cyan/15 text-primary-cyan'
                          }`}
                        >
                          {item.scope === 'GLOBAL_PRE_DRAW'
                            ? '토요일 종합'
                            : '일일 요약'}
                        </span>
                        <span className="font-bold text-main">
                          제 {item.round}회
                        </span>
                        {item.room && (
                          <span className="text-[11px] text-muted">
                            [{item.room.title}]
                          </span>
                        )}
                        <span className="text-[11px] text-dim tabular-nums">
                          {item.summaryDate} · 원문 {item.sourceMessageCount}건
                          · {item.modelName}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void handleToggleSummaryPublished(item)
                          }
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border cursor-pointer disabled:opacity-50 ${
                            item.isPublished
                              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                              : 'bg-surface-hover text-dim border-glass-border'
                          }`}
                        >
                          {item.isPublished ? '공개 중' : '비공개'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (isEditing) {
                              setEditingSummaryId(null);
                            } else {
                              setEditingSummaryId(item.id);
                              setEditingSummaryTitle(item.title);
                            }
                          }}
                          className="px-2 py-0.5 rounded bg-surface hover:bg-surface-hover border border-glass-border text-[11px] text-main cursor-pointer"
                        >
                          {isEditing ? '취소' : '제목 수정'}
                        </button>
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="flex items-center gap-2">
                        <input
                          type="text"
                          value={editingSummaryTitle}
                          onChange={(e) =>
                            setEditingSummaryTitle(e.target.value)
                          }
                          className="input-glow flex-1 px-2.5 py-1 text-xs"
                        />
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleSaveSummaryTitle(item.id)}
                          className="px-3 py-1 rounded bg-primary-cyan text-white border-none text-xs font-bold cursor-pointer disabled:opacity-50"
                        >
                          저장
                        </button>
                      </div>
                    ) : (
                      <div className="text-xs font-bold text-main">
                        {item.title}
                      </div>
                    )}

                    {item.content?.headline && (
                      <div className="text-[11px] text-muted">
                        {item.content.headline}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* =================================================================== */}
      {/* Archive Detail Viewer Modal                                         */}
      {/* =================================================================== */}
      {selectedArchive && (
        <div
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-overlay backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="아카이브 상세 뷰어"
        >
          <div className="bg-modal border border-glass-border rounded-2xl w-full max-w-2xl max-h-[82vh] flex flex-col overflow-hidden shadow-2xl">
            <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-b border-glass-border">
              <div>
                <h4 className="m-0 flex items-center gap-1.5 text-sm font-extrabold text-main">
                  <ArchiveBoxIcon className="h-4 w-4 text-primary-cyan" />
                  <span>
                    {selectedArchive.roomTitle} 아카이브 (
                    {selectedArchive.messageCount}건)
                  </span>
                </h4>
                <p className="m-0 mt-0.5 text-[11px] text-dim">
                  #{selectedArchive.topicTag} ·{' '}
                  {formatBytes(selectedArchive.byteSize)} · 생성{' '}
                  {formatDateTime(selectedArchive.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedArchive(null)}
                className="px-2.5 py-1 rounded-lg bg-surface hover:bg-surface-hover border border-glass-border text-xs text-main cursor-pointer"
              >
                닫기 ✕
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-2">
              {selectedArchive.messages.length === 0 ? (
                <div className="text-center text-xs text-dim py-8">
                  아카이브된 메시지가 없습니다.
                </div>
              ) : (
                selectedArchive.messages.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-lg bg-surface/80 border border-glass-border/60 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 text-[10px] text-dim mb-0.5">
                      <span>
                        {m.senderType} ({m.messageType})
                        {m.isBlinded ? ' · [블라인드]' : ''}
                      </span>
                      <span className="tabular-nums">
                        {formatDateTime(m.createdAt)}
                      </span>
                    </div>
                    <div className="text-main whitespace-pre-wrap break-words">
                      {m.content}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
