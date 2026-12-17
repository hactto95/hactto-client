/* eslint-disable */
import React, { useState, useEffect, useCallback } from 'react';
import { useApp } from '../../context/AppContext';
import { API_BASE_URL, parseAlgorithmName } from '../../utils';
import { Alert } from '../../components/Alert';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { SEO } from '../../components/SEO';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AdminPolicyManagement } from '../../components/AdminPolicyManagement';
import { AdminYoutubeShortsTab } from '../../components/AdminYoutubeShortsTab';
import { AdminAdSlotSection } from '../../components/AdminAdSlotSection';
import {
  ALLOWED_ADMIN_TABS,
  type AdminOverviewData,
  type AdminTab,
} from './admin/types';
import { AdminLayout } from './admin/AdminLayout';
import { OverviewTab } from './admin/tabs/OverviewTab';
import { UsersTab } from './admin/tabs/UsersTab';
import { TrafficControlTab } from './admin/tabs/TrafficControlTab';
import { ChatLoungeTab } from './admin/tabs/ChatLoungeTab';
import {
  SystemHealthSection,
  SystemSchedulersSection,
} from './admin/tabs/SystemHealthSection';
import { AdminDateTimePicker } from './admin/components/AdminDateTimePicker';

function resolveWhitelistedTab(rawTab: string | null): AdminTab {
  if (rawTab === 'NOTIFICATIONS') {
    return 'users';
  }
  if (rawTab && (ALLOWED_ADMIN_TABS as readonly string[]).includes(rawTab)) {
    return rawTab as AdminTab;
  }
  return 'overview';
}

function AdminMobileOtpGate() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { loadAdminData, adminError, setAdminError, showAlert } = useApp();
  const [otpInput, setOtpInput] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const requestedTab = searchParams.get('tab');
  const validTab =
    requestedTab &&
    (ALLOWED_ADMIN_TABS as readonly string[]).includes(requestedTab)
      ? requestedTab
      : null;

  const handleOtpChange = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, '').slice(0, 6);
    setOtpInput(digitsOnly);
    if (adminError) setAdminError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otpInput.length !== 6) {
      setAdminError('6자리 OTP 숫자를 입력해 주세요.');
      return;
    }
    setSubmitting(true);
    try {
      await loadAdminData(otpInput);
      showAlert('success', '관리자 OTP 인증에 성공했습니다.');
    } catch {
      // Error state is handled by loadAdminData
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[70vh] w-full flex items-center justify-center px-4 py-8">
      <SEO title="관리자 인증" noIndex />
      <div className="glass-card w-full max-w-[380px] p-6 bg-card border border-primary-cyan/30 rounded-2xl flex flex-col gap-4 shadow-[0_8px_32px_0_rgba(0,240,255,0.1)]">
        <div className="flex flex-col gap-1 text-left">
          <span className="text-[0.72rem] font-bold text-primary-cyan uppercase tracking-wider">
            Hactto Admin Access
          </span>
          <h2 className="m-0 text-xl font-extrabold text-main">
            관리자 OTP 인증
          </h2>
          <p className="m-0 text-xs text-dim leading-relaxed">
            Authenticator 앱의 6자리 OTP 코드를 입력하면 모바일에서도 바로
            관리자 제어판에 진입할 수 있습니다.
          </p>
          {validTab && (
            <div className="mt-1 text-[0.72rem] text-primary-cyan bg-primary-cyan/10 border border-primary-cyan/25 rounded-lg px-2.5 py-1.5">
              인증 후 이동할 탭: <strong>{validTab}</strong>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div>
            <input
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              autoFocus
              value={otpInput}
              onChange={(e) => handleOtpChange(e.target.value)}
              placeholder="000000"
              disabled={submitting}
              className="input-glow w-full box-border text-center text-2xl tracking-[0.45em] font-mono py-3"
              aria-label="6자리 관리자 OTP"
            />
            {adminError && (
              <div className="text-error text-xs mt-1.5 text-left">
                {adminError}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting || otpInput.length !== 6}
            className="w-full py-3 bg-primary-cyan text-white border-none rounded-xl cursor-pointer font-bold text-sm hover:opacity-90 disabled:opacity-50 transition-opacity"
          >
            {submitting ? '인증 확인 중...' : 'OTP 인증 및 관리자 진입'}
          </button>

          <button
            type="button"
            onClick={() => navigate('/home')}
            className="w-full py-2.5 bg-surface hover:bg-surface-hover border border-glass-border text-dim hover:text-main rounded-xl cursor-pointer text-xs transition-colors"
          >
            홈으로 돌아가기
          </button>
        </form>
      </div>
    </div>
  );
}

export function AdminPage() {
  const { isAdminMode } = useApp();
  if (!isAdminMode) {
    return <AdminMobileOtpGate />;
  }
  return <AdminDashboardContent />;
}

function AdminDashboardContent() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    showAlert,
    showConfirm,
    appendAuth,
    alert,
    setIsSystemAnalyzing,
    handleAdminLogout,
  } = useApp();

  const handleClose = () => {
    handleAdminLogout();
    navigate('/home');
  };

  const [activeTab, setActiveTabState] = useState<AdminTab>(() =>
    resolveWhitelistedTab(searchParams.get('tab')),
  );

  const [headerBadges, setHeaderBadges] = useState<{
    inquiries: number;
    reports: number;
  }>({ inquiries: 0, reports: 0 });
  const [maintenanceEnabled, setMaintenanceEnabled] = useState(false);
  const [connectedSockets, setConnectedSockets] = useState<number | undefined>(
    undefined,
  );
  const [healthStatus, setHealthStatus] = useState<
    'HEALTHY' | 'DEGRADED' | null
  >(null);
  const [prefillBlockIp, setPrefillBlockIp] = useState<string>('');

  const handleOverviewLoaded = useCallback((ov: AdminOverviewData) => {
    setHeaderBadges({
      inquiries: ov.pendingQueue.inquiries,
      reports: ov.pendingQueue.nicknameReports + ov.pendingQueue.postReports,
    });
    setConnectedSockets(ov.realtime.connectedSockets);
  }, []);

  useEffect(() => {
    const loadTopStatus = async () => {
      try {
        const [mRes, hRes] = await Promise.all([
          fetch(appendAuth(`${API_BASE_URL}/manager/site-control/maintenance`)),
          fetch(appendAuth(`${API_BASE_URL}/manager/system/health`)),
        ]);
        if (mRes.ok) {
          const mJson = await mRes.json();
          const mData = mJson?.data?.data ?? mJson?.data ?? mJson;
          if (typeof mData?.enabled === 'boolean') {
            setMaintenanceEnabled(mData.enabled);
          }
        }
        if (hRes.ok) {
          const hJson = await hRes.json();
          const hData = hJson?.data?.data ?? hJson?.data ?? hJson;
          if (hData?.status === 'HEALTHY' || hData?.status === 'DEGRADED') {
            setHealthStatus(hData.status);
          }
          if (typeof hData?.socket?.connectedSockets === 'number') {
            setConnectedSockets(hData.socket.connectedSockets);
          }
        }
      } catch {
        // Non-blocking status indicators
      }
    };
    void loadTopStatus();
  }, [appendAuth]);

  const handleJumpBlockIp = (ip: string) => {
    setPrefillBlockIp(ip);
    setActiveTab('traffic');
  };

  const setActiveTab = (tab: AdminTab) => {
    setActiveTabState(tab);
    setSearchParams({ tab }, { replace: true });
  };

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab) {
      const resolved = resolveWhitelistedTab(paramTab);
      if (resolved !== activeTab) {
        setActiveTabState(resolved);
      }
    }
  }, [searchParams]);

  const [algorithms, setAlgorithms] = useState<
    {
      type: string;
      name?: string;
      complexity: number;
      tier?: 'STANDARD' | 'PREMIUM' | 'ULTRA_PREMIUM';
      description?: string;
    }[]
  >([]);
  const [loadingAlgos, setLoadingAlgos] = useState(false);
  const [updatingAlgo, setUpdatingAlgo] = useState<string | null>(null);

  // Edit states for algorithms
  const [editingAlgoType, setEditingAlgoType] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editComplexity, setEditComplexity] = useState(1);
  const [editTier, setEditTier] = useState<
    'STANDARD' | 'PREMIUM' | 'ULTRA_PREMIUM'
  >('STANDARD');
  const [editDescription, setEditDescription] = useState('');

  // System Tab States
  const [fetchingWinningNumbers, setFetchingWinningNumbers] = useState(false);
  const [analyzingReliability, setAnalyzingReliability] = useState(false);
  const [fetchEpisodeInput, setFetchEpisodeInput] = useState('');
  const [syncingAlgos, setSyncingAlgos] = useState(false);
  const [syncingShops, setSyncingShops] = useState(false);

  // HON_EVENTS Tab States

  const [honEvents, setHonEvents] = useState<any[]>([]);
  const [loadingHonEvents, setLoadingHonEvents] = useState(false);
  const [newHonEventType, setNewHonEventType] = useState<
    'RESET' | 'ADD' | 'SUBSCRIPTION'
  >('RESET');
  const [newHonEventAmount, setNewHonEventAmount] = useState(50);
  const [newHonEventStartsAt, setNewHonEventStartsAt] = useState('');
  const [newHonEventEndsAt, setNewHonEventEndsAt] = useState('');
  const [newHonEventIsPermanent, setNewHonEventIsPermanent] = useState(true);

  // --- New Admin States ---
  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  // Notice management states

  const [nicknameReports, setNicknameReports] = useState<any[]>([]);
  const [bannedWords, setBannedWords] = useState<string[]>([]);
  const [newBannedWord, setNewBannedWord] = useState('');
  const [adminNotices, setAdminNotices] = useState<any[]>([]);
  const [loadingAdminNotices, setLoadingAdminNotices] = useState(false);
  const [newNoticeTitle, setNewNoticeTitle] = useState('');
  const [newNoticeContent, setNewNoticeContent] = useState('');
  const [newNoticeEndsAt, setNewNoticeEndsAt] = useState('');

  // Inquiry answering states

  const [adminInquiries, setAdminInquiries] = useState<any[]>([]);
  const [loadingAdminInquiries, setLoadingAdminInquiries] = useState(false);
  const [inquiryFilter, setInquiryFilter] = useState<
    'ALL' | 'PENDING' | 'ANSWERED'
  >('ALL');
  const [inquiryBlockFilter, setInquiryBlockFilter] = useState<
    'ALL' | 'NORMAL' | 'BLOCK' | 'REFUND' | 'CHAT_SANCTION'
  >('ALL');
  const [focusSanctionUserId, setFocusSanctionUserId] = useState<string | null>(
    null,
  );
  const [inquiryAnswers, setInquiryAnswers] = useState<Record<string, string>>(
    {},
  );
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectingInqId, setRejectingInqId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Fetch algorithms on load if authenticated locally
  const fetchAlgorithms = async () => {
    setLoadingAlgos(true);
    try {
      const res = await fetch(appendAuth(`${API_BASE_URL}/algorithms`));
      if (!res.ok) throw new Error('알고리즘 목록 로드 실패');
      const data = await res.json();
      const result = data.data || data;

      if (Array.isArray(result)) {
        setAlgorithms(result);
      } else if (result && Array.isArray(result.types)) {
        setAlgorithms(
          result.types.map((t: string) => ({ type: t, complexity: 0 })),
        );
      }
    } catch (err) {
      console.error(err);
      showAlert('error', '알고리즘 목록을 불러오지 못했습니다.');
    } finally {
      setLoadingAlgos(false);
    }
  };

  const handleFetchAlgorithms = async () => {
    setSyncingAlgos(true);
    try {
      const res = await fetch(appendAuth(`${API_BASE_URL}/algorithms/fetch`), {
        method: 'POST',
      });
      if (!res.ok) throw new Error('알고리즘 동기화 실패');
      showAlert('success', '알고리즘 목록이 정상적으로 동기화되었습니다.');
      await fetchAlgorithms();
    } catch (err) {
      console.error(err);
      showAlert('error', '알고리즘 동기화에 실패했습니다.');
    } finally {
      setSyncingAlgos(false);
    }
  };

  const fetchNicknameReports = async () => {
    try {
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/manager/nickname-reports`),
      );
      const data = await res.json();
      if (res.ok) setNicknameReports(data.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchBannedWords = async () => {
    try {
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/manager/banned-words`),
      );
      const data = await res.json();
      if (res.ok) setBannedWords(data.data || []);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchHonEvents = async () => {
    setLoadingHonEvents(true);
    try {
      const res = await fetch(appendAuth(`${API_BASE_URL}/manager/hon-events`));
      const data = await res.json();
      if (res.ok) setHonEvents(data.data || []);
    } catch (e) {
      console.error(e);
      showAlert('error', 'HON 이벤트 목록을 불러오지 못했습니다.');
    } finally {
      setLoadingHonEvents(false);
    }
  };

  const handleCreateHonEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHonEventStartsAt) {
      showAlert('error', '이벤트 시작 일시를 입력해주세요.');
      return;
    }
    if (!newHonEventIsPermanent && !newHonEventEndsAt) {
      showAlert('error', '이벤트 종료 일시를 입력해주세요.');
      return;
    }
    try {
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/manager/hon-events`),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            type: newHonEventType,
            amount: Number(newHonEventAmount),
            startsAt: new Date(newHonEventStartsAt).toISOString(),
            endsAt: newHonEventIsPermanent
              ? undefined
              : new Date(newHonEventEndsAt).toISOString(),
            isActive: true,
          }),
        },
      );
      if (!res.ok) throw new Error('이벤트 생성 실패');
      showAlert('success', '새로운 HON 이벤트가 생성되었습니다.');
      setNewHonEventType('RESET');
      setNewHonEventAmount(50);
      setNewHonEventStartsAt('');
      setNewHonEventEndsAt('');
      setNewHonEventIsPermanent(true);
      fetchHonEvents();
    } catch (err) {
      console.error(err);
      showAlert('error', '이벤트 생성에 실패했습니다.');
    }
  };

  const handleTerminateHonEvent = async (id: string) => {
    try {
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/manager/hon-events/${id}/terminate`),
        {
          method: 'PATCH',
        },
      );
      if (!res.ok) throw new Error('이벤트 종료 실패');
      showAlert('success', '이벤트가 수동 종료되었습니다.');
      fetchHonEvents();
    } catch (err) {
      console.error(err);
      showAlert('error', '이벤트 종료 처리에 실패했습니다.');
    }
  };

  const handleDeleteHonEvent = async (id: string) => {
    try {
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/manager/hon-events/${id}`),
        {
          method: 'DELETE',
        },
      );
      if (!res.ok) throw new Error('이벤트 삭제 실패');
      showAlert('success', '이벤트가 삭제되었습니다.');
      fetchHonEvents();
    } catch (err) {
      console.error(err);
      showAlert('error', '이벤트 삭제 처리에 실패했습니다.');
    }
  };

  // AI Posts Management States
  const [aiPosts, setAiPosts] = useState<any[]>([]);
  const [aiLatestRound, setAiLatestRound] = useState<number | null>(null);
  const [loadingAiPosts, setLoadingAiPosts] = useState(false);
  const [aiTargetRoundInput, setAiTargetRoundInput] = useState('');
  const [aiForceGenerate, setAiForceGenerate] = useState(false);
  const [aiGenerateType, setAiGenerateType] = useState<
    'WEEKLY_KNOWHOW' | 'QUANT_ANALYSIS'
  >('WEEKLY_KNOWHOW');
  const [aiModelOverride, setAiModelOverride] = useState('');
  const [generatingAiPost, setGeneratingAiPost] = useState(false);
  const [manualAiRound, setManualAiRound] = useState('');
  const [manualAiTitle, setManualAiTitle] = useState('');
  const [manualAiContent, setManualAiContent] = useState('');
  const [submittingManualAi, setSubmittingManualAi] = useState(false);
  const [showManualAiForm, setShowManualAiForm] = useState(false);

  const fetchAiPosts = async () => {
    setLoadingAiPosts(true);
    try {
      const res = await fetch(appendAuth(`${API_BASE_URL}/manager/ai-posts`));
      const data = await res.json();
      if (res.ok) {
        const result = data.data || data;
        setAiPosts(result.posts || []);
        if (result.latestRound) {
          setAiLatestRound(result.latestRound);
          setManualAiRound((prev) => prev || String(result.latestRound));
        }
      }
    } catch (e) {
      console.error(e);
      showAlert('error', 'AI 게시글 목록을 불러오지 못했습니다.');
    } finally {
      setLoadingAiPosts(false);
    }
  };

  const handleGenerateAiPost = async (e: React.FormEvent) => {
    e.preventDefault();
    const roundVal = aiTargetRoundInput.trim()
      ? parseInt(aiTargetRoundInput.trim(), 10)
      : undefined;
    if (aiTargetRoundInput.trim() && (isNaN(roundVal!) || roundVal! <= 0)) {
      showAlert('error', '올바른 회차 번호를 입력해 주세요.');
      return;
    }

    setGeneratingAiPost(true);
    try {
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/manager/ai-posts/generate`),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            round: roundVal,
            force: aiForceGenerate,
            aiPostType: aiGenerateType,
            modelOverride: aiModelOverride.trim() || undefined,
          }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'AI 게시글 자동 생성에 실패했습니다.');
      }

      const result = data.data || data;
      if (result.skipped) {
        showAlert(
          'error',
          `제 ${result.round || roundVal || aiLatestRound}회차 AI 노하우 글이 이미 존재합니다 (게시글 #${result.postId}). 새로 작성하려면 [중복 회차 강제 재발행]을 체크해 주세요.`,
        );
      } else {
        showAlert(
          'success',
          `제 ${result.round || roundVal || aiLatestRound}회차 AI 노하우 게시글(#${result.postId})이 성공적으로 생성 및 발행되었습니다.`,
        );
        setAiTargetRoundInput('');
        setAiForceGenerate(false);
        await fetchAiPosts();
      }
    } catch (err: any) {
      showAlert(
        'error',
        err.message || 'AI 게시글 생성 중 오류가 발생했습니다.',
      );
    } finally {
      setGeneratingAiPost(false);
    }
  };

  const handleCreateManualAiPost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualAiTitle.trim() || !manualAiContent.trim()) {
      showAlert('error', '제목과 본문 내용을 모두 입력해 주세요.');
      return;
    }

    const roundVal = manualAiRound.trim()
      ? parseInt(manualAiRound.trim(), 10)
      : aiLatestRound || undefined;

    setSubmittingManualAi(true);
    try {
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/manager/ai-posts/manual`),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            round: roundVal,
            title: manualAiTitle.trim(),
            content: manualAiContent.trim(),
          }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'AI 수동 게시글 등록에 실패했습니다.');
      }
      showAlert(
        'success',
        '핵또 AI 분석관 명의로 노하우 게시글이 등록되었습니다.',
      );
      setManualAiTitle('');
      setManualAiContent('');
      setShowManualAiForm(false);
      await fetchAiPosts();
    } catch (err: any) {
      showAlert('error', err.message || '게시글 등록 중 오류가 발생했습니다.');
    } finally {
      setSubmittingManualAi(false);
    }
  };

  const handleDeleteAiPost = (postId: number) => {
    setConfirmConfig({
      isOpen: true,
      message: `해당 AI 분석 게시글(#${postId})을 완전히 삭제하시겠습니까?`,
      onConfirm: async () => {
        try {
          const res = await fetch(
            appendAuth(`${API_BASE_URL}/manager/posts/${postId}`),
            { method: 'DELETE' },
          );
          if (!res.ok) throw new Error('삭제 실패');
          showAlert('success', 'AI 게시글이 삭제되었습니다.');
          await fetchAiPosts();
        } catch {
          showAlert('error', '게시글 삭제에 실패했습니다.');
        } finally {
          setConfirmConfig(null);
        }
      },
    });
  };

  useEffect(() => {
    if (true && activeTab === 'algo') {
      fetchAlgorithms();
    }
  }, [activeTab]);

  useEffect(() => {
    if (true) {
      if (activeTab === 'AI_POSTS') {
        fetchAiPosts();
      } else if (activeTab === 'notices') {
        fetchAdminNotices();
      } else if (activeTab === 'inquiries') {
        fetchAdminInquiries();
      } else if (activeTab === 'NICKNAME_REPORTS') {
        fetchNicknameReports();
      } else if (activeTab === 'BANNED_WORDS') {
        fetchBannedWords();
      } else if (activeTab === 'HON_EVENTS') {
        fetchHonEvents();
      }
    }
  }, [activeTab]);

  const blockNicknameReport = async (id: string) => {
    const confirmed = await showConfirm({
      title: '닉네임 금지어 등록',
      message:
        '이 닉네임을 금지어로 등록하고, 해당 유저의 닉네임을 초기화하시겠습니까?',
      confirmLabel: '차단 및 초기화',
      variant: 'danger',
    });
    if (!confirmed) return;
    try {
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/manager/nickname-reports/${id}/block`),
        {
          method: 'POST',
        },
      );
      if (res.ok) {
        showAlert('success', '처리되었습니다.');
        fetchNicknameReports();
      }
    } catch (e) {
      showAlert('error', '오류가 발생했습니다.');
    }
  };

  const rejectNicknameReport = async (id: string) => {
    const confirmed = await showConfirm({
      title: '신고 반려',
      message: '신고를 반려하시겠습니까?',
      confirmLabel: '반려',
      variant: 'warning',
    });
    if (!confirmed) return;
    try {
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/manager/nickname-reports/${id}/reject`),
        {
          method: 'POST',
        },
      );
      if (res.ok) {
        showAlert('success', '반려되었습니다.');
        fetchNicknameReports();
      }
    } catch (e) {
      showAlert('error', '오류가 발생했습니다.');
    }
  };

  const addBannedWord = async () => {
    if (!newBannedWord.trim()) return;
    try {
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/manager/banned-words`),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ word: newBannedWord.trim() }),
        },
      );
      if (res.ok) {
        setNewBannedWord('');
        fetchBannedWords();
      }
    } catch (e) {}
  };

  const removeBannedWord = async (word: string) => {
    const confirmed = await showConfirm({
      title: '금지어 삭제',
      message: `'${word}' 단어를 금지어에서 삭제하시겠습니까?`,
      confirmLabel: '삭제',
      variant: 'danger',
    });
    if (!confirmed) return;
    try {
      const res = await fetch(
        appendAuth(
          `${API_BASE_URL}/manager/banned-words/${encodeURIComponent(word)}`,
        ),
        {
          method: 'DELETE',
        },
      );
      if (res.ok) fetchBannedWords();
    } catch (e) {}
  };

  const handleUpdateAlgorithm = async (
    type: string,
    updates: {
      name?: string;
      complexity?: number;
      tier?: 'STANDARD' | 'PREMIUM' | 'ULTRA_PREMIUM';
      description?: string;
    },
  ) => {
    setUpdatingAlgo(type);
    try {
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/algorithms/${type}`),
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(updates),
        },
      );
      if (!res.ok) throw new Error('알고리즘 수정 실패');
      showAlert(
        'success',
        `${parseAlgorithmName(type)} 알고리즘을 성공적으로 수정했습니다.`,
      );
      setEditingAlgoType(null);
      fetchAlgorithms();
    } catch (err) {
      console.error(err);
      showAlert('error', '알고리즘 수정 중 오류가 발생했습니다.');
    } finally {
      setUpdatingAlgo(null);
    }
  };

  // System actions
  const handleAdminFetch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fetchEpisodeInput.trim() || isNaN(Number(fetchEpisodeInput))) {
      showAlert('error', '올바른 회차 번호를 입력해주세요.');
      return;
    }
    setFetchingWinningNumbers(true);
    try {
      const res = await fetch(
        appendAuth(
          `${API_BASE_URL}/winning-numbers/fetch?latestEpisode=${fetchEpisodeInput}`,
        ),
        { method: 'POST' },
      );
      if (!res.ok) throw new Error('당첨번호 동기화에 실패했습니다.');
      showAlert(
        'success',
        `${fetchEpisodeInput}회차까지 당첨번호가 성공적으로 동기화되었습니다.`,
      );
      setFetchEpisodeInput('');
      setIsSystemAnalyzing(true);
    } catch (err) {
      console.error(err);
      showAlert('error', '동기화 중 오류가 발생했습니다.');
    } finally {
      setFetchingWinningNumbers(false);
    }
  };

  const handleAdminSyncShops = async () => {
    setSyncingShops(true);
    try {
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/winning-numbers/shops/fetch`),
        { method: 'POST' },
      );
      if (!res.ok) throw new Error('당첨지점 동기화에 실패했습니다.');
      showAlert(
        'success',
        '모든 누락된 당첨지점 동기화가 성공적으로 완료되었습니다.',
      );
    } catch (err) {
      console.error(err);
      showAlert('error', '동기화 중 오류가 발생했습니다.');
    } finally {
      setSyncingShops(false);
    }
  };

  const handleAdminAnalyze = async () => {
    setAnalyzingReliability(true);
    try {
      const res = await fetch(appendAuth(`${API_BASE_URL}/Analysis/analyze`), {
        method: 'POST',
      });
      if (!res.ok) throw new Error('알고리즘 배치 분석에 실패했습니다.');
      showAlert('success', '알고리즘 배치 분석이 성공적으로 실행되었습니다.');
      setIsSystemAnalyzing(true);
    } catch (err) {
      console.error(err);
      showAlert('error', '분석 실행 중 오류가 발생했습니다.');
    } finally {
      setAnalyzingReliability(false);
    }
  };

  async function fetchAdminNotices() {
    setLoadingAdminNotices(true);
    try {
      const res = await fetch(appendAuth(`${API_BASE_URL}/manager/notices`));
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data.data)
          ? data.data
          : Array.isArray(data)
            ? data
            : [];
        setAdminNotices(list);
      }
    } catch (err) {
      console.error(err);
      showAlert('error', '공지 목록을 불러오지 못했습니다.');
    } finally {
      setLoadingAdminNotices(false);
    }
  }

  const handleCreateNotice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !newNoticeTitle.trim() ||
      !newNoticeContent.trim() ||
      !newNoticeEndsAt
    ) {
      showAlert('error', '모든 필드를 입력해 주세요.');
      return;
    }
    try {
      const res = await fetch(appendAuth(`${API_BASE_URL}/manager/notices`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: newNoticeTitle,
          content: newNoticeContent,
          endsAt: new Date(newNoticeEndsAt).toISOString(),
        }),
      });
      if (res.ok) {
        showAlert('success', '공지가 등록되었습니다.');
        setNewNoticeTitle('');
        setNewNoticeContent('');
        setNewNoticeEndsAt('');
        fetchAdminNotices();
        window.dispatchEvent(new Event('refresh-notices'));
      } else {
        throw new Error('공지 등록 실패');
      }
    } catch {
      showAlert('error', '공지 등록 중 오류가 발생했습니다.');
    }
  };

  const handleDeleteNotice = (id: string) => {
    setConfirmConfig({
      isOpen: true,
      message: '정말 이 공지를 삭제하시겠습니까?',
      onConfirm: async () => {
        try {
          const res = await fetch(
            appendAuth(`${API_BASE_URL}/manager/notices/${id}`),
            {
              method: 'DELETE',
            },
          );
          if (res.ok) {
            showAlert('success', '공지가 삭제되었습니다.');
            fetchAdminNotices();
            window.dispatchEvent(new Event('refresh-notices'));
          } else {
            throw new Error('공지 삭제 실패');
          }
        } catch {
          showAlert('error', '공지 삭제 중 오류가 발생했습니다.');
        } finally {
          setConfirmConfig(null);
        }
      },
    });
  };

  async function fetchAdminInquiries(
    blockFilter?: 'ALL' | 'NORMAL' | 'BLOCK' | 'REFUND' | 'CHAT_SANCTION',
  ) {
    setLoadingAdminInquiries(true);
    const activeBlockFilter = blockFilter ?? inquiryBlockFilter;
    try {
      const params = new URLSearchParams();
      if (activeBlockFilter === 'NORMAL') params.set('type', 'GENERAL');
      else if (activeBlockFilter === 'BLOCK') params.set('type', 'BLOCK');
      else if (activeBlockFilter === 'REFUND') params.set('type', 'REFUND');
      else if (activeBlockFilter === 'CHAT_SANCTION')
        params.set('type', 'CHAT_SANCTION');
      const query = params.toString() ? `?${params.toString()}` : '';
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/manager/inquiries${query}`),
      );
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data.data)
          ? data.data
          : Array.isArray(data)
            ? data
            : [];
        setAdminInquiries(list);
      }
    } catch (err) {
      console.error(err);
      showAlert('error', '문의 내역을 불러오지 못했습니다.');
    } finally {
      setLoadingAdminInquiries(false);
    }
  }

  const handleAnswerSubmit = async (id: string) => {
    const answer = inquiryAnswers[id];
    if (!answer || !answer.trim()) {
      showAlert('error', '답변 내용을 입력해 주세요.');
      return;
    }
    try {
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/manager/inquiries/${id}/answer`),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ answer }),
        },
      );
      if (res.ok) {
        showAlert('success', '답변이 등록되었습니다.');
        setInquiryAnswers((prev) => ({ ...prev, [id]: '' }));
        fetchAdminInquiries();
      } else {
        throw new Error('답변 등록 실패');
      }
    } catch {
      showAlert('error', '답변 등록 중 오류가 발생했습니다.');
    }
  };

  const handleProposeRefund = async (inqId: string) => {
    try {
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/manager/inquiries/${inqId}/propose-refund`),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
        },
      );
      if (res.ok) {
        showAlert('success', '환불 승인 제안이 완료되었습니다.');
        fetchAdminInquiries();
      } else {
        const data = await res.json();
        showAlert('error', data.message || '환불 제안 실패');
      }
    } catch {
      showAlert('error', '오류가 발생했습니다.');
    }
  };

  const handleRejectRefundSubmit = async () => {
    if (!rejectingInqId || !rejectReason.trim()) {
      showAlert('error', '거절 사유를 입력해 주세요.');
      return;
    }
    try {
      const res = await fetch(
        appendAuth(
          `${API_BASE_URL}/manager/inquiries/${rejectingInqId}/reject-refund`,
        ),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ reason: rejectReason }),
        },
      );
      if (res.ok) {
        showAlert('success', '환불이 거절되었습니다.');
        setRejectModalOpen(false);
        setRejectingInqId(null);
        setRejectReason('');
        fetchAdminInquiries();
      } else {
        const data = await res.json();
        showAlert('error', data.message || '환불 거절 실패');
      }
    } catch {
      showAlert('error', '오류가 발생했습니다.');
    }
  };

  return (
    <>
      <SEO title="관리자 대시보드" noIndex />
      <AdminLayout
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onClose={handleClose}
        badges={headerBadges}
        maintenanceEnabled={maintenanceEnabled}
        connectedSockets={connectedSockets}
        healthStatus={healthStatus}
      >
        <div className="flex flex-col h-full min-h-0">
          {activeTab === 'overview' && (
            <OverviewTab
              onNavigateTab={setActiveTab}
              onOverviewLoaded={handleOverviewLoaded}
            />
          )}

          {activeTab === 'traffic' && (
            <TrafficControlTab
              prefillBlockIp={prefillBlockIp}
              onMaintenanceChanged={setMaintenanceEnabled}
            />
          )}

          {activeTab === 'algo' && (
            /* Algorithm Management Tab */

            <div className="flex flex-col flex-1 min-h-0 h-full">
              <p className="text-[0.82rem] text-dim m-0 mb-3 leading-[1.4]">
                각 분석 알고리즘의 세부 정보(이름, 복잡도, 설명)를 실시간으로
                조율하고 관리할 수 있습니다.
              </p>
              <div className="flex justify-end mb-4 shrink-0">
                <button
                  onClick={handleFetchAlgorithms}
                  disabled={syncingAlgos || loadingAlgos}
                  className="btn-neon btn-outline text-[0.78rem] px-3.5 h-8 whitespace-nowrap w-auto font-medium"
                >
                  {syncingAlgos ? '동기화 중...' : '알고리즘 가져오기'}
                </button>
              </div>

              {loadingAlgos ? (
                <p className="text-dim text-[0.85rem]">목록 불러오는 중...</p>
              ) : (
                <div className="ip-list-container flex flex-col gap-3 min-h-0 overflow-y-auto flex-1 pr-1.5">
                  {algorithms.map((algo) => {
                    const isEditing = editingAlgoType === algo.type;

                    if (isEditing) {
                      return (
                        <div
                          key={algo.type}
                          className="flex flex-col gap-2.5 bg-surface p-4 rounded-xl border border-primary-cyan/20 shrink-0"
                        >
                          <div className="flex justify-between items-center">
                            <span className="text-[0.78rem] font-bold text-primary-cyan">
                              [{algo.type}] 수정 중
                            </span>
                            <span className="text-[0.72rem] text-dim">
                              (타입 변경 불가)
                            </span>
                          </div>

                          <div className="flex flex-col gap-1">
                            <label className="text-xs text-dim text-left">
                              알고리즘 이름
                            </label>
                            <input
                              type="text"
                              className="input-glow h-9 px-2.5 text-[0.85rem]"
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              placeholder="이름 입력"
                            />
                          </div>

                          <div className="flex gap-2.5">
                            <div className="flex flex-col gap-1 w-[95px]">
                              <label className="text-xs text-dim text-left">
                                복잡도 (1-30)
                              </label>
                              <input
                                type="number"
                                className="input-glow h-9 text-[0.85rem] text-center"
                                value={editComplexity}
                                min="1"
                                max="50"
                                onChange={(e) => {
                                  let val = parseInt(e.target.value, 10);
                                  if (isNaN(val)) val = 1;
                                  setEditComplexity(
                                    Math.max(1, Math.min(50, val)),
                                  );
                                }}
                              />
                            </div>

                            <div className="flex flex-col gap-1 w-[110px]">
                              <label className="text-xs text-dim text-left">
                                등급 (Tier)
                              </label>
                              <select
                                className="input-glow h-9 px-2 text-[0.8rem]"
                                value={editTier}
                                onChange={(e) =>
                                  setEditTier(
                                    e.target.value as
                                      | 'STANDARD'
                                      | 'PREMIUM'
                                      | 'ULTRA_PREMIUM',
                                  )
                                }
                              >
                                <option value="STANDARD">STANDARD</option>
                                <option value="PREMIUM">PREMIUM</option>
                                <option value="ULTRA_PREMIUM">
                                  U · PREMIUM
                                </option>
                              </select>
                            </div>

                            <div className="flex flex-col gap-1 flex-1">
                              <label className="text-xs text-dim text-left">
                                설명
                              </label>
                              <textarea
                                className="input-glow min-h-[36px] h-9 py-1.5 px-2.5 text-[0.85rem] resize-none"
                                value={editDescription}
                                onChange={(e) =>
                                  setEditDescription(e.target.value)
                                }
                                placeholder="알고리즘 상세 설명"
                              />
                            </div>
                          </div>

                          <div className="flex justify-end gap-2 mt-1">
                            <button
                              className="btn-neon btn-outline h-[30px] w-auto px-3.5 text-[0.78rem]"
                              onClick={() => setEditingAlgoType(null)}
                            >
                              취소
                            </button>
                            <button
                              className="btn-submit h-[30px] px-3.5 text-[0.78rem] bg-primary-cyan text-white font-bold"
                              disabled={updatingAlgo === algo.type}
                              onClick={() =>
                                handleUpdateAlgorithm(algo.type, {
                                  name: editName,
                                  complexity: editComplexity,
                                  tier: editTier,
                                  description: editDescription,
                                })
                              }
                            >
                              {updatingAlgo === algo.type ? '저장중' : '저장'}
                            </button>
                          </div>
                        </div>
                      );
                    } else {
                      const isUltra =
                        algo.tier === 'ULTRA_PREMIUM' ||
                        algo.type.endsWith('_ULTRA_PREMIUM');
                      const isPrem =
                        !isUltra &&
                        (algo.tier === 'PREMIUM' ||
                          algo.type.endsWith('_PREMIUM'));
                      return (
                        <div
                          key={algo.type}
                          className="flex flex-col bg-surface py-3 px-4 rounded-[10px] border border-glass-border shrink-0"
                        >
                          <div className="flex justify-between items-center">
                            <div className="flex flex-col items-start gap-0.5">
                              <span className="text-[0.88rem] font-bold text-main flex items-center gap-1.5 flex-wrap">
                                {isUltra && (
                                  <span className="ultra-premium-badge inline-flex items-center justify-center gap-1 px-2 py-1 rounded-full text-[0.62rem] font-extrabold leading-none">
                                    <svg
                                      width="10"
                                      height="10"
                                      viewBox="0 0 24 24"
                                      fill="currentColor"
                                      className="shrink-0"
                                      aria-hidden="true"
                                    >
                                      <path d="M12 1.8l2.55 6.45L21 10.8l-6.45 2.55L12 19.8l-2.55-6.45L3 10.8l6.45-2.55L12 1.8zm7.2 13.7l1.1 2.4 2.4 1.1-2.4 1.1-1.1 2.4-1.1-2.4-2.4-1.1 2.4-1.1 1.1-2.4z" />
                                    </svg>
                                    <span className="leading-none translate-y-[0.5px]">
                                      U · PREMIUM
                                    </span>
                                  </span>
                                )}
                                {isPrem && (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[0.62rem] font-extrabold bg-amber-500/20 text-amber-400 border border-amber-400/40">
                                    <svg
                                      width="10"
                                      height="10"
                                      viewBox="0 0 24 24"
                                      fill="currentColor"
                                      className="text-amber-400 shrink-0"
                                      aria-hidden="true"
                                    >
                                      <path d="M5 16L3 5l5.5 5L12 4l3.5 6L21 5l-2 11H5zm14 3c0 .6-.4 1-1 1H6c-.6 0-1-.4-1-1v-1h14v1z" />
                                    </svg>
                                    PREMIUM
                                  </span>
                                )}
                                {algo.name || parseAlgorithmName(algo.type)}
                              </span>
                              <div className="flex gap-1.5 items-center">
                                <span className="text-[0.68rem] text-dim font-mono bg-surface-hover py-0.5 px-1 rounded-[3px]">
                                  {algo.type}
                                </span>
                                <span className="text-[0.7rem] text-primary-purple">
                                  복잡도: {algo.complexity} HON
                                </span>
                              </div>
                            </div>
                            <button
                              className="btn-submit h-[30px] px-3 text-xs bg-primary-cyan text-white font-bold"
                              onClick={() => {
                                setEditingAlgoType(algo.type);
                                setEditName(algo.name || '');
                                setEditComplexity(algo.complexity);
                                setEditTier(isPrem ? 'PREMIUM' : 'STANDARD');
                                setEditDescription(algo.description || '');
                              }}
                            >
                              수정
                            </button>
                          </div>

                          <p className="text-[0.76rem] text-muted mt-2 mb-0 mx-0 text-left whitespace-nowrap overflow-hidden text-ellipsis">
                            {algo.description ||
                              '설명이 등록되어 있지 않습니다.'}
                          </p>
                        </div>
                      );
                    }
                  })}
                </div>
              )}
            </div>
          )}

          {activeTab === 'system' && (
            /* System Management Tab */

            <div className="flex flex-col gap-4 overflow-y-auto h-full pr-1.5">
              <SystemHealthSection />
              {/* Sync Winning Numbers */}
              <div className="bg-surface p-4 rounded-[10px] border border-glass-border shrink-0">
                <h4 className="text-[0.9rem] text-primary-cyan m-0 mb-1.5">
                  당첨번호 동기화 (Fetch)
                </h4>
                <p className="text-xs text-dim m-0 mb-3">
                  동행복권 최신 회차를 긁어와 로컬 데이터베이스를 동기화합니다.
                </p>
                <form onSubmit={handleAdminFetch} className="flex gap-2">
                  <input
                    type="text"
                    className="input-glow flex-1 h-9 text-[0.82rem]"
                    placeholder="최신 회차 번호 (예: 1220)"
                    value={fetchEpisodeInput}
                    onChange={(e) => setFetchEpisodeInput(e.target.value)}
                    disabled={fetchingWinningNumbers}
                  />
                  <button
                    className="btn-neon btn-outline text-[0.78rem] px-3.5 h-8 whitespace-nowrap w-auto font-medium"
                    type="submit"
                    disabled={fetchingWinningNumbers}
                  >
                    {fetchingWinningNumbers ? '동기화중' : '실행'}
                  </button>
                </form>
              </div>

              {/* Sync Winning Shops */}
              <div className="bg-surface p-4 rounded-[10px] border border-glass-border shrink-0">
                <h4 className="text-[0.9rem] text-primary-cyan m-0 mb-1.5">
                  당첨지점 동기화 (Sync Shops)
                </h4>
                <p className="text-xs text-dim m-0 mb-3">
                  1회차부터 최근 회차까지 데이터베이스에 누락된 당첨지점 정보를
                  동행복권에서 가져와 동기화합니다.
                </p>
                <button
                  className="btn-neon btn-outline text-[0.78rem] px-3.5 h-8 whitespace-nowrap w-auto font-medium"
                  onClick={handleAdminSyncShops}
                  disabled={syncingShops}
                >
                  {syncingShops ? '동기화 중...' : '당첨지점 동기화 실행'}
                </button>
              </div>

              {/* Batch analysis */}
              <div className="bg-surface p-4 rounded-[10px] border border-glass-border shrink-0">
                <h4 className="text-[0.9rem] text-primary-purple m-0 mb-1.5">
                  예측번호 분석
                </h4>
                <p className="text-xs text-dim m-0 mb-3">
                  예측번호를 알고리즘별로 분석하는 배치를 실행합니다.
                </p>
                <button
                  className="btn-neon btn-outline text-[0.78rem] px-3.5 h-8 whitespace-nowrap w-auto font-medium"
                  onClick={handleAdminAnalyze}
                  disabled={analyzingReliability}
                >
                  {analyzingReliability ? '분석 중...' : '예측번호 분석 실행'}
                </button>
              </div>

              <SystemSchedulersSection />
            </div>
          )}

          {activeTab === 'YOUTUBE_SHORTS' && (
            <AdminYoutubeShortsTab
              appendAuth={appendAuth}
              showAlert={showAlert}
              initialJobId={searchParams.get('jobId') || undefined}
            />
          )}

          {activeTab === 'AI_POSTS' && (
            /* AI Posts Management Tab */
            <div className="flex flex-col gap-4 h-full overflow-y-auto pr-1">
              {/* 1. Gemini AI 자동 생성 및 발행 */}
              <div className="bg-surface p-4 rounded-[10px] border border-primary-cyan/30 shrink-0">
                <div className="flex justify-between items-center mb-1.5">
                  <h4 className="text-[0.92rem] text-primary-cyan m-0 flex items-center gap-1.5">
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
                      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z" />
                    </svg>
                    Gemini AI 주간 노하우 게시글 자동 생성 및 발행
                  </h4>
                  {aiLatestRound && (
                    <span className="text-[0.72rem] bg-primary-cyan/10 text-primary-cyan border border-primary-cyan/30 px-2 py-0.5 rounded-full font-semibold">
                      최신 당첨 회차: 제 {aiLatestRound}회
                    </span>
                  )}
                </div>
                <p className="text-xs text-dim m-0 mb-3 text-left leading-relaxed">
                  주간 스케줄러 자동 발행이 실패했거나 특정 회차의 AI 분석글을
                  수동으로 즉시 생성할 때 실행합니다. 회차를 비워두면 최신 당첨
                  회차(
                  {aiLatestRound ? `${aiLatestRound}회` : '최신'}) 기준으로
                  파워블로거 칼럼을 작성하여 노하우 게시판에 등록하고 Slack으로
                  알림을 보냅니다.
                </p>
                <form
                  onSubmit={handleGenerateAiPost}
                  className="flex flex-col gap-3"
                >
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setAiGenerateType('WEEKLY_KNOWHOW')}
                      disabled={generatingAiPost}
                      className={`flex-1 min-w-[140px] py-2 px-3 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                        aiGenerateType === 'WEEKLY_KNOWHOW'
                          ? 'bg-primary-cyan/20 text-primary-cyan border-primary-cyan'
                          : 'bg-bg/50 text-dim border-glass-border hover:text-main'
                      }`}
                    >
                      토요일 AI 노하우 (원픽+날씨)
                    </button>
                    <button
                      type="button"
                      onClick={() => setAiGenerateType('QUANT_ANALYSIS')}
                      disabled={generatingAiPost}
                      className={`flex-1 min-w-[140px] py-2 px-3 rounded-lg text-xs font-bold border cursor-pointer transition-colors ${
                        aiGenerateType === 'QUANT_ANALYSIS'
                          ? 'bg-primary-purple/20 text-primary-purple border-primary-purple'
                          : 'bg-bg/50 text-dim border-glass-border hover:text-main'
                      }`}
                    >
                      일요일 정량 분석 (AC·홀짝·차트)
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      type="number"
                      min="1"
                      className="input-glow h-9 w-full sm:w-[220px] text-[0.82rem] px-3"
                      placeholder={
                        aiLatestRound
                          ? `회차 번호 (미입력 시 자동)`
                          : '회차 번호 (미입력 시 자동)'
                      }
                      value={aiTargetRoundInput}
                      onChange={(e) => setAiTargetRoundInput(e.target.value)}
                      disabled={generatingAiPost}
                    />
                    <input
                      type="text"
                      className="input-glow h-9 w-full sm:w-[200px] text-[0.82rem] px-3"
                      placeholder="모델 오버라이드 (선택, 기본 gemini-4-hydrogen)"
                      value={aiModelOverride}
                      onChange={(e) => setAiModelOverride(e.target.value)}
                      disabled={generatingAiPost}
                    />
                    <label className="flex items-center gap-1.5 text-[0.78rem] text-muted cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={aiForceGenerate}
                        onChange={(e) => setAiForceGenerate(e.target.checked)}
                        disabled={generatingAiPost}
                        className="accent-primary-cyan cursor-pointer"
                      />
                      이미 해당 회차 글이 있어도 새로 생성 (강제 재발행)
                    </label>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={generatingAiPost}
                      className="btn-submit w-full sm:w-auto h-10 sm:h-9 px-4 text-[0.82rem] bg-primary-cyan text-white border-none font-bold rounded-lg cursor-pointer hover:opacity-90 disabled:opacity-50"
                    >
                      {generatingAiPost
                        ? 'Gemini AI가 분석글 작성 중... (최대 3회 시도)'
                        : aiGenerateType === 'QUANT_ANALYSIS'
                          ? '일요일 정량 분석 리포트 생성 및 발행'
                          : '토요일 AI 노하우 글 생성 및 발행'}
                    </button>
                  </div>
                </form>
              </div>

              {/* 2. 수동 직접 작성 (Fallback) */}
              <div className="bg-surface p-4 rounded-[10px] border border-glass-border shrink-0">
                <div className="flex justify-between items-center gap-4">
                  <div className="text-left min-w-0">
                    <h4 className="text-[0.9rem] text-primary-purple m-0 mb-1 flex items-center gap-1.5">
                      <svg
                        width="14"
                        height="14"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <path d="M12 20h9" />
                        <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                      </svg>
                      [핵또 AI 분석관] 명의로 직접 원고 작성 및 발행
                    </h4>
                    <p className="text-xs text-dim m-0">
                      Gemini API 장애 시 또는 직접 작성/편집한 분석글을 AI
                      분석관 계정으로 등록합니다.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowManualAiForm((prev) => !prev)}
                    className="btn-neon btn-outline text-[0.76rem] px-3.5 h-8 whitespace-nowrap w-auto shrink-0"
                  >
                    {showManualAiForm ? '입력창 접기' : '직접 작성 열기'}
                  </button>
                </div>

                {showManualAiForm && (
                  <form
                    onSubmit={handleCreateManualAiPost}
                    className="flex flex-col gap-2.5 mt-3 pt-3 border-t border-glass-border"
                  >
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min="1"
                        className="input-glow h-9 w-[140px] text-[0.82rem] px-3"
                        placeholder="회차 (예: 1150)"
                        value={manualAiRound}
                        onChange={(e) => setManualAiRound(e.target.value)}
                        disabled={submittingManualAi}
                      />
                      <input
                        type="text"
                        className="input-glow h-9 flex-1 text-[0.82rem] px-3"
                        placeholder="게시글 제목 (예: [1150회 분석] 직전 당첨번호와 가장 닮은 이번 주 원픽!)"
                        value={manualAiTitle}
                        onChange={(e) => setManualAiTitle(e.target.value)}
                        disabled={submittingManualAi}
                      />
                    </div>
                    <textarea
                      className="input-glow min-h-[160px] text-[0.82rem] p-3 resize-y leading-relaxed"
                      placeholder="게시글 본문 내용을 입력해 주세요..."
                      value={manualAiContent}
                      onChange={(e) => setManualAiContent(e.target.value)}
                      disabled={submittingManualAi}
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={submittingManualAi}
                        className="btn-submit h-9 px-4 text-[0.82rem] bg-primary-purple text-white border-none font-bold rounded-lg cursor-pointer hover:opacity-90 disabled:opacity-50"
                      >
                        {submittingManualAi
                          ? '등록 중...'
                          : 'AI 분석관 명의로 게시글 등록'}
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* 3. 발행된 AI 게시글 이력 */}
              <div className="flex flex-col gap-2.5">
                <div className="flex justify-between items-center">
                  <h4 className="text-[0.9rem] text-main m-0 text-left">
                    발행된 AI 분석 게시글 목록 ({aiPosts.length}건)
                  </h4>
                  <button
                    type="button"
                    onClick={fetchAiPosts}
                    disabled={loadingAiPosts}
                    className="text-xs text-primary-cyan bg-transparent border border-primary-cyan/30 rounded px-2.5 py-1 cursor-pointer hover:bg-primary-cyan/10"
                  >
                    {loadingAiPosts ? '새로고침 중...' : '새로고침'}
                  </button>
                </div>

                {loadingAiPosts ? (
                  <p className="text-[0.82rem] text-dim">불러오는 중...</p>
                ) : aiPosts.length === 0 ? (
                  <p className="text-[0.82rem] text-dim text-center py-6 bg-surface rounded-lg border border-glass-border">
                    아직 발행된 AI 분석 게시글이 없습니다.
                  </p>
                ) : (
                  aiPosts.map((post) => (
                    <div
                      key={post.id}
                      className="bg-surface p-3 rounded-lg border border-glass-border flex justify-between items-center gap-3"
                    >
                      <div className="text-left flex-1 overflow-hidden">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[0.7rem] font-bold px-2 py-0.5 rounded bg-primary-cyan/15 text-primary-cyan border border-primary-cyan/30">
                            {post.lottoRound
                              ? `제 ${post.lottoRound}회`
                              : 'AI 칼럼'}
                          </span>
                          <span className="text-[0.7rem] text-dim">
                            #{post.id} ·{' '}
                            {new Date(post.createdAt).toLocaleString()}
                          </span>
                          <span className="text-[0.7rem] text-dim">
                            조회 {post.views ?? 0}
                          </span>
                        </div>
                        <strong className="block text-[0.85rem] text-main truncate">
                          {post.title}
                        </strong>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => navigate(`/board?postId=${post.id}`)}
                          className="bg-primary-cyan/10 border border-primary-cyan/30 text-primary-cyan text-xs py-1 px-2.5 rounded cursor-pointer hover:bg-primary-cyan/20"
                        >
                          보기
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteAiPost(post.id)}
                          className="bg-error/10 border border-error/30 text-error text-xs py-1 px-2.5 rounded cursor-pointer hover:bg-error/20"
                        >
                          삭제
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'notices' && (
            /* Notice Management Tab */
            <div className="flex flex-col gap-4 h-full overflow-y-auto pr-1">
              <div className="bg-surface p-4 rounded-[10px] border border-glass-border">
                <h4 className="text-[0.9rem] text-primary-cyan m-0 mb-3">
                  새 공지사항 등록
                </h4>
                <form
                  onSubmit={handleCreateNotice}
                  className="flex flex-col gap-2.5"
                >
                  <input
                    type="text"
                    className="input-glow h-9 text-[0.82rem]"
                    placeholder="공지 제목"
                    value={newNoticeTitle}
                    onChange={(e) => setNewNoticeTitle(e.target.value)}
                  />
                  <textarea
                    className="input-glow min-h-[80px] text-[0.82rem] p-2 resize-none"
                    placeholder="공지 내용"
                    value={newNoticeContent}
                    onChange={(e) => setNewNoticeContent(e.target.value)}
                  />
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[0.72rem] text-dim text-left">
                      공지 노출 종료 시점
                    </label>
                    <AdminDateTimePicker
                      value={newNoticeEndsAt}
                      onChange={setNewNoticeEndsAt}
                      presets={[
                        { label: '+24시간', addHours: 24 },
                        { label: '+3일', addHours: 24 * 3 },
                        { label: '+7일', addHours: 24 * 7 },
                        { label: '+30일', addHours: 24 * 30 },
                      ]}
                      placeholder="노출 종료 시점을 선택해 주세요"
                    />
                  </div>
                  <button
                    type="submit"
                    className="btn-submit h-9 px-4 text-[0.82rem] bg-primary-cyan text-white border-none font-medium"
                  >
                    공지 등록
                  </button>
                </form>
              </div>

              <div className="flex flex-col gap-2.5">
                <h4 className="text-[0.9rem] text-main m-0 mb-1 text-left">
                  현재 공지사항 목록
                </h4>
                {loadingAdminNotices ? (
                  <p className="text-[0.82rem] text-dim">불러오는 중...</p>
                ) : adminNotices.length === 0 ? (
                  <p className="text-[0.82rem] text-dim text-center">
                    등록된 공지가 없습니다.
                  </p>
                ) : (
                  adminNotices.map((notice) => (
                    <div
                      key={notice.id}
                      className="bg-surface p-3 rounded-lg border border-glass-border flex justify-between items-start gap-2.5"
                    >
                      <div className="text-left flex-1 overflow-hidden">
                        <strong className="block text-[0.85rem] text-main">
                          {notice.title}
                        </strong>
                        <p className="text-[0.78rem] text-muted my-1">
                          {notice.content}
                        </p>
                        <span className="text-[0.68rem] text-dim">
                          노출 기한: {new Date(notice.endsAt).toLocaleString()}
                        </span>
                      </div>
                      <button
                        onClick={() => handleDeleteNotice(notice.id)}
                        className="bg-error/10 border border-error/30 text-error text-xs py-0.5 px-2 rounded cursor-pointer"
                      >
                        삭제
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'inquiries' &&
            (() => {
              const filteredInquiries = adminInquiries.filter((inq) =>
                inquiryFilter === 'ALL' ? true : inq.status === inquiryFilter,
              );
              const pendingCount = adminInquiries.filter(
                (i) => i.status === 'PENDING',
              ).length;
              const answeredCount = adminInquiries.filter(
                (i) => i.status === 'ANSWERED',
              ).length;
              const normalCount = adminInquiries.filter(
                (i) => i.type === 'GENERAL',
              ).length;
              const blockCount = adminInquiries.filter(
                (i) => i.type === 'BLOCK',
              ).length;
              const refundCount = adminInquiries.filter(
                (i) => i.type === 'REFUND',
              ).length;
              const chatSanctionCount = adminInquiries.filter(
                (i) => i.type === 'CHAT_SANCTION',
              ).length;

              const emptyMsg =
                inquiryBlockFilter === 'BLOCK'
                  ? '차단 소명 문의가 없습니다.'
                  : inquiryBlockFilter === 'CHAT_SANCTION'
                    ? '채팅 제재 해제 문의가 없습니다.'
                    : inquiryBlockFilter === 'NORMAL'
                      ? '일반 문의가 없습니다.'
                      : inquiryBlockFilter === 'REFUND'
                        ? '환불 문의가 없습니다.'
                        : inquiryFilter === 'PENDING'
                          ? '미답변 문의가 없습니다.'
                          : inquiryFilter === 'ANSWERED'
                            ? '답변 완료된 문의가 없습니다.'
                            : '등록된 문의가 없습니다.';

              return (
                /* Inquiry Answering Tab */
                <div className="flex flex-col gap-2.5 h-full overflow-y-auto pr-1">
                  {/* Header */}
                  <h4 className="text-[0.9rem] text-main m-0 text-left">
                    사용자 문의 리스트
                  </h4>

                  {/* 유형 필터 row */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[0.68rem] text-dim shrink-0">
                      유형
                    </span>
                    {[
                      {
                        key: 'ALL' as const,
                        label: `전체 (${adminInquiries.length})`,
                        activeClass:
                          'border-glass-border-strong bg-surface-hover text-main',
                      },
                      {
                        key: 'NORMAL' as const,
                        label: `일반 문의 (${normalCount})`,
                        activeClass:
                          'border-primary-cyan/50 bg-primary-cyan/10 text-primary-cyan',
                      },
                      {
                        key: 'BLOCK' as const,
                        label: `차단 소명 (${blockCount})`,
                        activeClass:
                          'border-amber-500/60 bg-amber-500/10 text-amber-500',
                      },
                      {
                        key: 'CHAT_SANCTION' as const,
                        label: `채팅 제재 해제 (${chatSanctionCount})`,
                        activeClass:
                          'border-orange-400/60 bg-orange-400/10 text-orange-400',
                      },
                      {
                        key: 'REFUND' as const,
                        label: `환불 문의 (${refundCount})`,
                        activeClass: 'border-error/60 bg-error/10 text-error',
                      },
                    ].map(({ key, label, activeClass }) => {
                      const isActive = inquiryBlockFilter === key;
                      return (
                        <button
                          key={key}
                          onClick={() => {
                            setInquiryBlockFilter(key);
                            setInquiryFilter('ALL');
                            fetchAdminInquiries(key);
                          }}
                          className={`text-[0.72rem] py-[3px] px-2.5 rounded-[20px] cursor-pointer transition-all duration-150 border ${
                            isActive
                              ? `${activeClass} font-bold`
                              : 'border-glass-border bg-transparent text-dim font-normal'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  {/* 답변 필터 row */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[0.68rem] text-dim shrink-0">
                      답변
                    </span>
                    {(['ALL', 'PENDING', 'ANSWERED'] as const).map((f) => {
                      const label =
                        f === 'ALL'
                          ? '전체'
                          : f === 'PENDING'
                            ? `미답변 (${pendingCount})`
                            : `답변완료 (${answeredCount})`;
                      const isActive = inquiryFilter === f;
                      return (
                        <button
                          key={f}
                          onClick={() => setInquiryFilter(f)}
                          className={`text-[0.72rem] py-[3px] px-2.5 rounded-[20px] cursor-pointer transition-all duration-150 border ${
                            isActive
                              ? f === 'PENDING'
                                ? 'border-error/60 bg-error/12 text-error font-bold'
                                : f === 'ANSWERED'
                                  ? 'border-primary-cyan/50 bg-primary-cyan/10 text-primary-cyan font-bold'
                                  : 'border-glass-border-strong bg-surface-hover text-main font-bold'
                              : 'border-glass-border bg-transparent text-dim font-normal'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>

                  {loadingAdminInquiries ? (
                    <p className="text-[0.82rem] text-dim">불러오는 중...</p>
                  ) : filteredInquiries.length === 0 ? (
                    <p className="text-[0.82rem] text-dim text-center pt-5">
                      {emptyMsg}
                    </p>
                  ) : (
                    filteredInquiries.map((inq) => (
                      <div
                        key={inq.id}
                        className={`bg-surface p-3.5 rounded-lg text-left border ${
                          inq.status === 'PENDING'
                            ? 'border-error/20'
                            : 'border-glass-border'
                        }`}
                      >
                        <div className="flex justify-between items-center mb-2">
                          <div className="flex items-center gap-1.5">
                            <span className="text-[0.7rem] text-dim font-mono">
                              ID: {inq.userId}
                            </span>
                            <span
                              className={`text-[0.65rem] font-bold py-[1px] px-[5px] rounded-[3px] border ${
                                inq.type === 'REFUND'
                                  ? 'bg-error/15 text-error border-error/30'
                                  : inq.type === 'CHAT_SANCTION'
                                    ? 'bg-amber-500/15 text-amber-400 border-amber-500/35'
                                    : inq.type === 'BLOCK'
                                      ? 'bg-amber-500/12 text-amber-500 border-amber-500/30'
                                      : 'bg-surface-hover text-dim border-glass-border'
                              }`}
                            >
                              {inq.type === 'REFUND'
                                ? '환불 문의'
                                : inq.type === 'CHAT_SANCTION'
                                  ? '채팅 제재 해제'
                                  : inq.type === 'BLOCK'
                                    ? '차단 소명'
                                    : '일반 문의'}
                            </span>
                            {inq.type === 'CHAT_SANCTION' && (
                              <button
                                type="button"
                                onClick={() => {
                                  setFocusSanctionUserId(inq.userId);
                                  setActiveTab('CHAT_LOUNGE');
                                }}
                                className="px-2 py-0.5 rounded bg-primary-cyan/15 hover:bg-primary-cyan/25 border border-primary-cyan/40 text-primary-cyan text-[0.68rem] font-bold cursor-pointer transition-colors"
                              >
                                활성 제재로 이동 →
                              </button>
                            )}
                          </div>
                          <span
                            className={`text-[0.7rem] font-bold py-0.5 px-1.5 rounded ${
                              inq.refundStatus === 'CONFIRMED'
                                ? 'bg-primary-cyan/12 text-primary-cyan'
                                : inq.refundStatus === 'PROPOSED'
                                  ? 'bg-amber-500/15 text-amber-500'
                                  : inq.status === 'ANSWERED'
                                    ? 'bg-primary-cyan/10 text-primary-cyan'
                                    : 'bg-error/10 text-error'
                            }`}
                          >
                            {inq.refundStatus === 'CONFIRMED'
                              ? '환불 완료'
                              : inq.refundStatus === 'PROPOSED'
                                ? '승인 대기'
                                : inq.refundStatus === 'CANCELLED'
                                  ? '취소 완료'
                                  : inq.refundStatus === 'REJECTED'
                                    ? '환불 거절'
                                    : inq.status === 'ANSWERED'
                                      ? '답변 완료'
                                      : '미답변'}
                          </span>
                        </div>
                        <strong className="text-[0.85rem] text-main block mb-1">
                          {inq.title}
                        </strong>
                        <p className="text-[0.8rem] text-muted m-0 mb-2.5 whitespace-pre-wrap">
                          {inq.content}
                        </p>

                        {inq.type === 'REFUND' && inq.paymentInfo && (
                          <div className="bg-surface border border-glass-border rounded-lg p-3 mb-2.5 text-xs flex flex-col gap-2">
                            {inq.paymentInfo.noRefundReason ? (
                              <>
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <span className="inline-flex items-center rounded-full border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-[0.68rem] font-bold text-amber-500 dark:text-amber-300">
                                    환불 대상 없음
                                  </span>
                                  <span className="text-[0.72rem] text-dim">
                                    보유 HON: 유료{' '}
                                    {(
                                      inq.paymentInfo.currentPaidHon ?? 0
                                    ).toLocaleString()}{' '}
                                    / 무료{' '}
                                    {(
                                      inq.paymentInfo.currentFreeHon ?? 0
                                    ).toLocaleString()}
                                  </span>
                                </div>
                                <div className="text-amber-500 dark:text-amber-300 font-semibold">
                                  {inq.paymentInfo.noRefundReason}
                                </div>
                              </>
                            ) : (
                              <>
                                {/* 상단 헤더: 환불 유형 + 상품명 + 결제일 */}
                                <div className="flex items-center justify-between gap-2 flex-wrap border-b border-glass-border/70 pb-1.5">
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <span
                                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-[0.68rem] font-bold border ${
                                        inq.paymentInfo.refundType ===
                                        'SUBSCRIPTION'
                                          ? 'bg-primary-purple/15 text-primary-purple border-primary-purple/35'
                                          : 'bg-primary-cyan/15 text-primary-cyan border-primary-cyan/35'
                                      }`}
                                    >
                                      {inq.paymentInfo.refundType ===
                                      'SUBSCRIPTION'
                                        ? '정기구독 환불'
                                        : 'HON 단건 환불'}
                                    </span>
                                    <strong className="text-main">
                                      {inq.paymentInfo.orderName ||
                                        inq.paymentInfo.productType ||
                                        '-'}
                                    </strong>
                                  </div>
                                  <span className="text-[0.7rem] text-dim font-mono">
                                    {inq.paymentInfo.createdAt
                                      ? new Date(
                                          inq.paymentInfo.createdAt,
                                        ).toLocaleDateString('ko-KR')
                                      : '-'}{' '}
                                    · ID: {inq.paymentInfo.paymentId}
                                  </span>
                                </div>

                                {/* 상세 산정 항목 그리드 */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-[0.75rem]">
                                  <div className="flex justify-between gap-2">
                                    <span className="text-dim">
                                      실제 현금 결제액
                                    </span>
                                    <span className="font-semibold text-main">
                                      {(
                                        inq.paymentInfo.amount ?? 0
                                      ).toLocaleString()}
                                      원
                                    </span>
                                  </div>

                                  {(inq.paymentInfo.discountAmount ?? 0) >
                                    0 && (
                                    <div className="flex justify-between gap-2">
                                      <span className="text-dim">
                                        전환 유료 HON 할인
                                      </span>
                                      <span className="font-semibold text-amber-400">
                                        {(
                                          inq.paymentInfo.discountAmount ?? 0
                                        ).toLocaleString()}
                                        원 (
                                        {(
                                          inq.paymentInfo.convertedPaidHon ?? 0
                                        ).toLocaleString()}{' '}
                                        HON)
                                      </span>
                                    </div>
                                  )}

                                  <div className="flex justify-between gap-2">
                                    <span className="text-dim">
                                      환불 산정 기준 원금
                                    </span>
                                    <span className="font-semibold text-main">
                                      {(
                                        inq.paymentInfo.baseAmount ??
                                        inq.paymentInfo.amount ??
                                        0
                                      ).toLocaleString()}
                                      원
                                    </span>
                                  </div>

                                  {inq.paymentInfo.refundType ===
                                    'SUBSCRIPTION' && (
                                    <div className="flex justify-between gap-2">
                                      <span className="text-dim">
                                        결제 경과일
                                      </span>
                                      <span className="font-semibold text-main">
                                        {inq.paymentInfo.daysSincePayment ?? 0}
                                        일 경과 (
                                        {inq.paymentInfo.isWithin7Days
                                          ? '7일 이내'
                                          : '7일 경과'}
                                        )
                                      </span>
                                    </div>
                                  )}

                                  <div className="flex justify-between gap-2">
                                    <span className="text-dim">
                                      위약금 공제 (10%)
                                    </span>
                                    <span className="font-semibold text-error">
                                      {(inq.paymentInfo.penaltyAmount ?? 0) ===
                                      0
                                        ? '0원 (면제)'
                                        : `-${(inq.paymentInfo.penaltyAmount ?? 0).toLocaleString()}원`}
                                    </span>
                                  </div>

                                  <div className="flex justify-between gap-2">
                                    <span className="text-dim">
                                      사용분 공제
                                    </span>
                                    <span className="font-semibold text-error">
                                      {(inq.paymentInfo.usedValue ?? 0) === 0
                                        ? '0원 (미사용)'
                                        : `-${(inq.paymentInfo.usedValue ?? 0).toLocaleString()}원`}
                                    </span>
                                  </div>

                                  {inq.paymentInfo.refundType ===
                                  'SUBSCRIPTION' ? (
                                    <div className="sm:col-span-2 text-[0.72rem] text-muted bg-canvas/50 rounded px-2 py-1">
                                      사용 내역: 알고리즘 예측{' '}
                                      {inq.paymentInfo.predictionCount ?? 0}건 (
                                      {(
                                        inq.paymentInfo.predictionUsedWon ?? 0
                                      ).toLocaleString()}
                                      원) · 개인 분석{' '}
                                      {inq.paymentInfo.personalAnalysisCount ??
                                        0}
                                      건 (
                                      {(
                                        inq.paymentInfo
                                          .personalAnalysisUsedWon ?? 0
                                      ).toLocaleString()}
                                      원)
                                    </div>
                                  ) : (
                                    <div className="sm:col-span-2 text-[0.72rem] text-muted bg-canvas/50 rounded px-2 py-1">
                                      활성 충전 로트:{' '}
                                      {(
                                        inq.paymentInfo.chargedHon ?? 0
                                      ).toLocaleString()}{' '}
                                      HON 중 사용{' '}
                                      {(
                                        inq.paymentInfo.usedHon ?? 0
                                      ).toLocaleString()}{' '}
                                      HON (× 50원) · 현재 보유 유료{' '}
                                      {(
                                        inq.paymentInfo.currentPaidHon ?? 0
                                      ).toLocaleString()}{' '}
                                      HON / 무료{' '}
                                      {(
                                        inq.paymentInfo.currentFreeHon ?? 0
                                      ).toLocaleString()}{' '}
                                      HON
                                    </div>
                                  )}
                                </div>

                                {/* 계산식 요약 */}
                                {inq.paymentInfo.formulaSummary && (
                                  <div className="rounded border border-glass-border/80 bg-canvas/70 px-2.5 py-1.5 text-[0.72rem] font-mono text-muted">
                                    {inq.paymentInfo.formulaSummary}
                                  </div>
                                )}

                                {/* 최종 예상 환불 결과 */}
                                <div className="flex items-center justify-between gap-2 flex-wrap pt-1 border-t border-glass-border/70">
                                  <div className="flex items-center gap-3 flex-wrap">
                                    <span className="text-primary-cyan font-extrabold text-[0.82rem]">
                                      예상 현금 환불:{' '}
                                      {(
                                        inq.paymentInfo
                                          .calculatedRefundAmount ?? 0
                                      ).toLocaleString()}
                                      원
                                    </span>
                                    {(inq.paymentInfo.restoredPaidHon ?? 0) >
                                      0 && (
                                      <span className="text-amber-400 font-extrabold text-[0.82rem]">
                                        + 유료 HON 복구:{' '}
                                        {(
                                          inq.paymentInfo.restoredPaidHon ?? 0
                                        ).toLocaleString()}{' '}
                                        HON
                                      </span>
                                    )}
                                  </div>
                                  {!inq.paymentInfo.refundable && (
                                    <span className="text-[0.7rem] font-bold text-error">
                                      ※ 환불 가능액 0원 (거절 처리 권장)
                                    </span>
                                  )}
                                </div>
                              </>
                            )}
                          </div>
                        )}

                        {inq.type === 'REFUND' &&
                        inq.refundStatus === 'PENDING' ? (
                          <div className="flex gap-2 mt-2.5">
                            <button
                              onClick={() => handleProposeRefund(inq.id)}
                              className="btn-submit flex-1 h-8 text-[0.78rem] bg-primary-cyan text-white border-none font-bold cursor-pointer"
                            >
                              승인 제안
                            </button>
                            <button
                              onClick={() => {
                                setRejectingInqId(inq.id);
                                setRejectReason('');
                                setRejectModalOpen(true);
                              }}
                              className="flex-1 h-8 text-[0.78rem] bg-error/15 text-error border border-error/30 font-bold rounded cursor-pointer"
                            >
                              환불 거절
                            </button>
                          </div>
                        ) : inq.status === 'PENDING' ? (
                          <div className="flex flex-col gap-2 mt-2.5">
                            <textarea
                              className="input-glow min-h-[60px] text-[0.8rem] p-1.5 resize-none"
                              placeholder="여기에 답변을 작성하세요..."
                              value={inquiryAnswers[inq.id] || ''}
                              onChange={(e) =>
                                setInquiryAnswers((prev) => ({
                                  ...prev,
                                  [inq.id]: e.target.value,
                                }))
                              }
                            />
                            <button
                              onClick={() => handleAnswerSubmit(inq.id)}
                              className="btn-submit h-[30px] text-[0.78rem] bg-primary-purple text-white border-none font-bold"
                            >
                              답변 등록
                            </button>
                          </div>
                        ) : (
                          <div className="py-2 px-3 bg-primary-purple/5 border-l-2 border-primary-purple rounded text-[0.8rem] text-main">
                            <strong className="text-primary-purple text-[0.7rem] block mb-0.5">
                              관리자 답변:
                            </strong>
                            <div className="whitespace-pre-wrap">
                              {inq.answer}
                            </div>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              );
            })()}

          {activeTab === 'users' && (
            <UsersTab onJumpBlockIp={handleJumpBlockIp} />
          )}

          {activeTab === 'NICKNAME_REPORTS' && (
            <div className="px-2">
              <h3 className="mt-0 text-[0.95rem] text-main">
                닉네임 신고 목록
              </h3>
              {nicknameReports.length === 0 ? (
                <p className="text-dim text-[0.85rem]">
                  접수된 신고가 없습니다.
                </p>
              ) : (
                nicknameReports.map((r) => (
                  <div
                    key={r.id}
                    className="bg-surface p-3 rounded-lg mb-3 border border-glass-border"
                  >
                    <div className="flex justify-between mb-2">
                      <span className="font-bold text-[0.85rem] text-main">
                        대상: {r.targetNickname}
                      </span>
                      <span className="text-xs text-dim">
                        상태:{' '}
                        {r.status === 'PENDING'
                          ? '대기 중'
                          : r.status === 'BLOCKED'
                            ? '차단 완료'
                            : '반려됨'}
                      </span>
                    </div>
                    <p className="my-2 text-[0.85rem] text-main">
                      사유: {r.reason || '사유 없음'}
                    </p>
                    {r.status === 'PENDING' && (
                      <div className="flex gap-2 mt-2.5">
                        <button
                          className="btn-submit h-7 px-2.5 text-xs bg-error text-white border-none font-medium"
                          onClick={() => blockNicknameReport(r.id)}
                        >
                          차단
                        </button>
                        <button
                          className="btn-neon btn-outline h-7 px-2.5 text-xs w-auto font-medium"
                          onClick={() => rejectNicknameReport(r.id)}
                        >
                          반려
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {activeTab === 'BANNED_WORDS' && (
            <div className="px-2">
              <h3 className="mt-0 text-[0.95rem] text-main">금지어 관리</h3>
              <div className="flex gap-2 mb-4">
                <input
                  type="text"
                  value={newBannedWord}
                  onChange={(e) => setNewBannedWord(e.target.value)}
                  placeholder="추가할 금지어 입력"
                  className="input-glow flex-1 h-9 text-[0.82rem]"
                />
                <button
                  className="btn-submit h-9 px-3.5 text-[0.82rem] font-medium"
                  onClick={addBannedWord}
                >
                  추가
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {bannedWords.map((word) => (
                  <div
                    key={word}
                    className="bg-surface-hover py-1.5 px-3 rounded-2xl flex items-center gap-2 text-[0.8rem] text-main border border-glass-border"
                  >
                    <span>{word}</span>
                    <span
                      className="cursor-pointer text-error font-bold"
                      onClick={() => removeBannedWord(word)}
                    >
                      ✕
                    </span>
                  </div>
                ))}
                {bannedWords.length === 0 && (
                  <p className="text-dim text-[0.85rem]">
                    등록된 금지어가 없습니다.
                  </p>
                )}
              </div>
            </div>
          )}

          {activeTab === 'HON_EVENTS' && (
            <div className="px-2 flex flex-col gap-6">
              {/* Event Creation Form */}
              <div className="bg-surface border border-glass-border rounded-lg p-4">
                <h3 className="mt-0 text-[0.95rem] text-primary-purple">
                  새 이벤트 생성
                </h3>
                <form
                  onSubmit={handleCreateHonEvent}
                  className="flex flex-col gap-4"
                >
                  {/* Row 1: Event Type + Amount/Days */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-4">
                      <label className="flex items-center gap-2 text-[0.82rem] text-main cursor-pointer">
                        <input
                          type="radio"
                          name="eventType"
                          checked={newHonEventType === 'RESET'}
                          onChange={() => setNewHonEventType('RESET')}
                        />
                        수량 맞춤 (RESET)
                      </label>
                      <label className="flex items-center gap-2 text-[0.82rem] text-main cursor-pointer">
                        <input
                          type="radio"
                          name="eventType"
                          checked={newHonEventType === 'ADD'}
                          onChange={() => setNewHonEventType('ADD')}
                        />
                        수량 추가 (ADD)
                      </label>
                      <label className="flex items-center gap-2 text-[0.82rem] text-primary-cyan font-semibold cursor-pointer">
                        <input
                          type="radio"
                          name="eventType"
                          checked={newHonEventType === 'SUBSCRIPTION'}
                          onChange={() => {
                            setNewHonEventType('SUBSCRIPTION');
                            if (newHonEventAmount > 365) {
                              setNewHonEventAmount(7);
                            }
                          }}
                        />
                        구독권 지급 (SUBSCRIPTION)
                      </label>
                    </div>

                    <div className="flex items-center gap-2">
                      <label className="text-xs text-dim whitespace-nowrap">
                        {newHonEventType === 'SUBSCRIPTION'
                          ? '구독권 부여/연장 일수'
                          : '지급/초기화 개수'}
                      </label>
                      <input
                        type="number"
                        className="h-9 w-28 px-3 rounded-lg bg-card border border-glass-border text-xs text-main outline-none focus:border-primary-cyan transition-colors"
                        value={newHonEventAmount}
                        onChange={(e) =>
                          setNewHonEventAmount(Number(e.target.value))
                        }
                        min={1}
                      />
                      <span className="text-xs font-bold text-primary-cyan">
                        {newHonEventType === 'SUBSCRIPTION' ? '일' : 'HON'}
                      </span>
                    </div>
                  </div>

                  {/* Row 2: Start Date & End Date Side by Side */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-2 border-t border-glass-border/60">
                    <div>
                      <div className="text-[0.8rem] text-dim mb-1.5 font-medium">
                        시작 일시 (KST)
                      </div>
                      <AdminDateTimePicker
                        value={newHonEventStartsAt}
                        onChange={setNewHonEventStartsAt}
                        presets={[
                          { label: '지금', addHours: 0 },
                          { label: '+1시간', addHours: 1 },
                          { label: '+24시간', addHours: 24 },
                          { label: '+7일', addHours: 24 * 7 },
                        ]}
                        placeholder="시작 일시를 선택해 주세요"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between items-center text-[0.8rem] text-dim mb-1.5 font-medium">
                        <span>종료 일시 (KST)</span>
                        <label className="flex items-center gap-1.5 cursor-pointer text-xs">
                          <input
                            type="checkbox"
                            checked={newHonEventIsPermanent}
                            onChange={(e) =>
                              setNewHonEventIsPermanent(e.target.checked)
                            }
                          />
                          영구 이벤트
                        </label>
                      </div>
                      <AdminDateTimePicker
                        value={newHonEventEndsAt}
                        onChange={setNewHonEventEndsAt}
                        disabled={newHonEventIsPermanent}
                        presets={[
                          { label: '+24시간', addHours: 24 },
                          { label: '+7일', addHours: 24 * 7 },
                          { label: '+30일', addHours: 24 * 30 },
                          { label: '+90일', addHours: 24 * 90 },
                        ]}
                        placeholder={
                          newHonEventIsPermanent
                            ? '영구 이벤트 (종료 없음)'
                            : '종료 일시를 선택해 주세요'
                        }
                      />
                    </div>
                  </div>

                  {/* Row 3: Submit */}
                  <div className="flex justify-end pt-1">
                    <button
                      type="submit"
                      className="btn-submit h-9 px-6 text-xs font-bold whitespace-nowrap shrink-0"
                    >
                      이벤트 생성
                    </button>
                  </div>
                </form>
              </div>

              {/* Event List */}
              <div>
                <h3 className="mt-0 text-[0.95rem] text-primary-cyan mb-3">
                  등록된 이벤트 목록
                </h3>
                {loadingHonEvents ? (
                  <p className="text-[0.85rem] text-dim">로딩 중...</p>
                ) : honEvents.length === 0 ? (
                  <p className="text-[0.85rem] text-dim">
                    등록된 이벤트가 없습니다.
                  </p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {honEvents.map((ev) => {
                      const isExpired =
                        ev.endsAt && new Date(ev.endsAt) <= new Date();
                      const isPending = new Date(ev.startsAt) > new Date();

                      let statusText = '진행 중';
                      let statusColorClass = 'text-success';
                      if (!ev.isActive) {
                        statusText = '수동 종료됨';
                        statusColorClass = 'text-error';
                      } else if (isExpired) {
                        statusText = '기간 만료됨';
                        statusColorClass = 'text-dim';
                      } else if (isPending) {
                        statusText = '대기 중';
                        statusColorClass = 'text-primary-cyan';
                      }

                      return (
                        <div
                          key={ev.id}
                          className={`bg-surface rounded-lg py-3 px-4 flex justify-between items-center border ${
                            ev.isActive
                              ? 'border-glass-border'
                              : 'border-error/20'
                          }`}
                        >
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-2">
                              <span
                                className={`py-0.5 px-1.5 rounded text-[0.7rem] font-bold ${
                                  ev.type === 'RESET'
                                    ? 'bg-primary-cyan/10 text-primary-cyan'
                                    : ev.type === 'SUBSCRIPTION'
                                      ? 'bg-emerald-500/15 text-emerald-300'
                                      : 'bg-primary-purple/10 text-primary-purple'
                                }`}
                              >
                                {ev.type === 'RESET'
                                  ? '맞춤(RESET)'
                                  : ev.type === 'SUBSCRIPTION'
                                    ? '구독권(SUBSCRIPTION)'
                                    : '추가(ADD)'}
                              </span>
                              <span className="font-bold text-[0.9rem] text-main">
                                {ev.type === 'SUBSCRIPTION'
                                  ? `+${ev.amount}일 구독권`
                                  : `${ev.amount} HON`}
                              </span>
                              <span
                                className={`text-xs font-bold ${statusColorClass}`}
                              >
                                • {statusText}
                              </span>
                            </div>
                            <div className="text-[0.8rem] text-dim">
                              시작:{' '}
                              {new Date(ev.startsAt).toLocaleString('ko-KR')}
                              {ev.endsAt
                                ? ` ~ 종료: ${new Date(ev.endsAt).toLocaleString('ko-KR')}`
                                : ' ~ (영구)'}
                            </div>
                          </div>
                          <div className="flex gap-2">
                            {ev.isActive && (
                              <button
                                className="btn-submit h-[30px] px-3 text-[0.8rem] bg-error border-error text-white font-medium"
                                onClick={() =>
                                  setConfirmConfig({
                                    isOpen: true,
                                    message:
                                      '이 이벤트를 즉시 종료하시겠습니까? (더 이상 적용되지 않습니다)',
                                    onConfirm: () =>
                                      handleTerminateHonEvent(ev.id),
                                  })
                                }
                              >
                                종료
                              </button>
                            )}
                            <button
                              className="btn-submit h-[30px] px-3 text-[0.8rem] bg-transparent border border-dim text-main font-medium"
                              onClick={() =>
                                setConfirmConfig({
                                  isOpen: true,
                                  message:
                                    '이 이벤트를 완전히 삭제하시겠습니까? (내역에서 사라집니다)',
                                  onConfirm: () => handleDeleteHonEvent(ev.id),
                                })
                              }
                            >
                              삭제
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
          {activeTab === 'CHAT_LOUNGE' && (
            <ChatLoungeTab
              focusSanctionUserId={focusSanctionUserId}
              onClearFocusSanction={() => setFocusSanctionUserId(null)}
            />
          )}

          {activeTab === 'AD_SLOTS' && (
            <div className="flex flex-col gap-4 overflow-y-auto h-full pr-1.5">
              <AdminAdSlotSection />
            </div>
          )}

          {activeTab === 'POLICIES' && <AdminPolicyManagement />}
        </div>
        <Alert alert={alert} />
      </AdminLayout>

      {rejectModalOpen && (
        <div className="fixed inset-0 bg-overlay backdrop-blur-xs flex items-center justify-center z-[9999]">
          <div className="glass-card max-w-[400px] w-[90%] p-6 border border-error/20 bg-modal rounded-xl text-left overflow-hidden">
            <h4 className="text-error m-0 mb-3 text-base">
              환불 거절 사유 입력
            </h4>
            <textarea
              className="input-glow w-full min-h-[100px] text-[0.82rem] p-2 box-border mb-4 resize-none"
              placeholder="거절 사유를 작성해 주세요..."
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
            <div className="flex gap-2 justify-end">
              <button
                onClick={() => {
                  setRejectModalOpen(false);
                  setRejectingInqId(null);
                  setRejectReason('');
                }}
                className="bg-transparent border border-glass-border text-main h-8 px-3 rounded text-[0.78rem] cursor-pointer hover:bg-surface-hover inline-flex items-center justify-center leading-none"
              >
                취소
              </button>
              <button
                onClick={handleRejectRefundSubmit}
                className="bg-primary-purple border-none text-white h-8 px-3 rounded text-[0.78rem] font-bold cursor-pointer inline-flex items-center justify-center leading-none"
              >
                거절 완료
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmConfig && (
        <ConfirmDialog
          isOpen={confirmConfig.isOpen}
          message={confirmConfig.message}
          onConfirm={confirmConfig.onConfirm}
          onCancel={() => setConfirmConfig(null)}
        />
      )}
    </>
  );
}
