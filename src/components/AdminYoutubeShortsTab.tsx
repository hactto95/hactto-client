import React, { useEffect, useRef, useState } from 'react';
import { API_BASE_URL } from '../utils';
import { useApp } from '../context/AppContext';
import { HacttoShortsPlayer } from '../remotion/HacttoShortsPlayer';
import {
  isTriviaDayType,
  type ShortsDayType,
  type ShortsManifest,
  type ShortsSceneManifest,
  type YoutubeShortsJobRecord,
} from '../remotion/types/shorts-manifest.types';

interface DropdownOption {
  value: string;
  label: string;
}

const ShortsFilterDropdown: React.FC<{
  value: string;
  options: DropdownOption[];
  onChange: (val: string) => void;
  minWidth?: number;
}> = ({ value, options, onChange, minWidth = 124 }) => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [open]);

  const currentLabel =
    options.find((o) => o.value === value)?.label || options[0]?.label || '';

  return (
    <div
      ref={containerRef}
      className="relative shrink-0 select-none"
      style={{ minWidth }}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className={`h-7 w-full px-2.5 rounded-lg bg-slate-900/90 border text-xs font-semibold flex items-center justify-between gap-2 cursor-pointer transition-all ${
          open
            ? 'border-primary-cyan text-primary-cyan shadow-[0_0_12px_rgba(6,182,212,0.25)]'
            : 'border-slate-700/80 text-slate-200 hover:border-primary-cyan/50'
        }`}
      >
        <span className="truncate">{currentLabel}</span>
        <svg
          className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180 text-primary-cyan' : 'text-slate-400'
          }`}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="6 9 12 15 18 9" />
        </svg>
      </button>

      {open && (
        <div className="absolute right-0 top-[calc(100%+6px)] z-50 w-full min-w-[148px] max-h-[220px] overflow-y-auto rounded-xl bg-slate-900/95 backdrop-blur-md border border-primary-cyan/40 shadow-[0_14px_34px_rgba(0,0,0,0.7)] p-1 flex flex-col gap-0.5">
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                className={`w-full px-2.5 py-1.5 rounded-lg text-xs text-left flex items-center justify-between gap-2 cursor-pointer border-none transition-colors ${
                  isSelected
                    ? 'bg-primary-cyan/20 text-primary-cyan font-bold'
                    : 'bg-transparent text-slate-300 font-medium hover:bg-slate-800/90 hover:text-white'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && (
                  <svg
                    className="w-3.5 h-3.5 text-primary-cyan shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface AdminYoutubeShortsTabProps {
  appendAuth: (url: string) => string;
  showAlert: (type: 'success' | 'error', message: string) => void;
  initialJobId?: string;
}

const DAY_TYPE_LABELS: Record<
  ShortsDayType,
  { label: string; badgeClass: string; desc: string }
> = {
  MON_TRIVIA: {
    label: '월 07:00 · 국내로또 퀴즈',
    badgeClass: 'bg-indigo-500/20 text-indigo-300 border border-indigo-400/40',
    desc: '한국 로또 6/45 역사·규칙·통계 상식 문항을 추첨해 국내 로또 퀴즈+해설 영상을 생성합니다. (일 14시 사전 생성 → 월 07시 업로드)',
  },
  MON_EVENING_TREND: {
    label: '월 18:00 · 주간 번호 시그널',
    badgeClass: 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40',
    desc: '최근 10회 HOT TOP 5·최장기 미출현 COLD TOP 5·구간별 쏠림 흐름을 DB 실데이터로 시각화합니다.',
  },
  TUE_TRIVIA: {
    label: '화 07:00 · 수학 퀴즈',
    badgeClass: 'bg-violet-500/20 text-violet-300 border border-violet-400/40',
    desc: '숫자의 유래·수학적 신비·패턴 상식 문항을 추첨해 수학 퀴즈+해설 영상을 생성합니다. (월 14시 사전 생성 → 화 07시 업로드)',
  },
  TUE_EVENING_BACKTEST: {
    label: '화 18:00 · 극한 조합 백테스트',
    badgeClass:
      'bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-400/40',
    desc: '흥미로운 극한/인기 조합을 역대 전체 당첨번호에 대입해 1~5등 당첨 이력을 공개합니다.',
  },
  WED_TRIVIA: {
    label: '수 07:00 · 해외로또 퀴즈',
    badgeClass: 'bg-blue-500/20 text-blue-300 border border-blue-400/40',
    desc: '미국 파워볼·유로밀리언 등 세계·역사 로또 상식 문항을 추첨해 해외 로또 퀴즈+해설 영상을 생성합니다. (화 14시 사전 생성 → 수 07시 업로드)',
  },
  WED_EVENING_FACTCHECK: {
    label: '수 18:00 · 속설 O/X 팩트체크',
    badgeClass: 'bg-teal-500/20 text-teal-300 border border-teal-400/40',
    desc: '로또 속설을 역대 전체 회차 DB 통계로 직접 검증하여 O/X 판정과 실제 비율을 공개합니다.',
  },
  THU_TRIVIA: {
    label: '목 07:00 · 과학 퀴즈',
    badgeClass:
      'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40',
    desc: '추첨기 물리·확률·통계 과학 상식 문항을 추첨해 사이언스 퀴즈+해설 영상을 생성합니다. (수 14시 사전 생성 → 목 07시 업로드)',
  },
  THU_EVENING_SIGNAL: {
    label: '목 18:00 · AI 알고리즘 예고',
    badgeClass: 'bg-rose-500/20 text-rose-300 border border-rose-400/40',
    desc: '직전 회차 최고 적중 AI 알고리즘 MVP를 소개하고 내일 금요일 07시 5게임 추천번호를 예고합니다.',
  },
  FRI_RECOMMEND: {
    label: '금 07:00 · AI 5조합 추천',
    badgeClass: 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40',
    desc: '다가올 추첨 회차를 대상으로 핵또 알고리즘 5조합(게임 A~E)과 AI 원픽 번호를 생성합니다. (목 14시 사전 생성 → 금 07시 업로드)',
  },
  FRI_PREMIUM_ANALYSIS: {
    label: '금 18:00 · 게임 E PREMIUM 해부',
    badgeClass: 'bg-yellow-500/25 text-yellow-200 border border-yellow-400/50',
    desc: '금 07시 추천번호 게임 E의 7×7 용지 기하학·동반 출현·역대 시뮬레이션을 PREMIUM 분석하고 07시 영상 링크를 연동합니다.',
  },
  SAT_WEATHER: {
    label: '토 12:00 · 날씨 비교 & AI 원픽 대결',
    badgeClass: 'bg-sky-500/20 text-sky-300 border border-sky-400/40',
    desc: '오늘 서울 날씨와 가장 닮은 역대 추첨일 1등 당첨번호를 찾아 금요일 AI 원픽 조합과 정면 비교하는 토요일 12시 숏츠를 생성합니다.',
  },
  SAT_USER_WINNERS: {
    label: '토 22:00 · 이용자 당첨 리포트',
    badgeClass: 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40',
    desc: '토요일 추첨 직후 실제 사이트 이용자 생성 번호(AI + 직접 저장)의 당첨 리스트(0건 시 아차상·회차 리포트)를 자동 집계합니다.',
  },
  SUN_REVIEW: {
    label: '일 12:00 · 추천 적중 복기 & 당첨번호 분석',
    badgeClass: 'bg-amber-500/20 text-amber-300 border border-amber-400/40',
    desc: '토요일 추첨된 실제 1등 당첨번호 통계(홀짝·총합·고저·AC값)와 금요일 추천 5조합의 적중 결과를 정밀 비교합니다.',
  },
  SUN_WINNING_PREMIUM: {
    label: '일 20:00 · 1등 번호 PREMIUM 역해부',
    badgeClass: 'bg-yellow-500/25 text-yellow-200 border border-yellow-400/50',
    desc: '어제(토요일) 추첨된 실제 1등 당첨번호를 핵또 PREMIUM 7×7 용지 기하학·동반출현·역대 분포 프로파일링 엔진으로 역해부합니다.',
  },
};

const STATUS_LABELS: Record<string, { text: string; className: string }> = {
  READY_FOR_REVIEW: {
    text: '검수 대기 (프리뷰 준비 완료)',
    className:
      'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40',
  },
  DISPATCHED: {
    text: 'GitHub 워커 호출됨',
    className: 'bg-sky-500/20 text-sky-300 border border-sky-400/40',
  },
  RENDERING: {
    text: 'MP4 렌더링 & 업로드 중...',
    className: 'bg-amber-500/20 text-amber-300 border border-amber-400/40',
  },
  UPLOADED: {
    text: 'YouTube 업로드 완료',
    className: 'bg-purple-500/20 text-purple-300 border border-purple-400/40',
  },
  FAILED: {
    text: '오류 발생',
    className: 'bg-rose-500/20 text-rose-300 border border-rose-400/40',
  },
};

/**
 * 한 씬의 durationInFrames가 변경될 때 모든 씬의 startFrame과 전체 totalFrames를 자동 리플(Ripple) 재계산
 */
function recalculateSceneTimeline(scenes: ShortsSceneManifest[]): {
  scenes: ShortsSceneManifest[];
  totalFrames: number;
} {
  let cursor = 0;
  const nextScenes = scenes.map((s) => {
    const isQuizQuestion =
      s.id === 'mon-intro' ||
      s.id === 'tue-intro' ||
      s.id === 'wed-intro' ||
      s.id === 'thu-intro' ||
      s.visualData?.phase === 'QUESTION';
    const minFrames = s.type === 'OUTRO' ? 90 : isQuizQuestion ? 120 : 30;
    const clampedFrames = Math.max(
      Math.round(Number(s.durationInFrames) || 90),
      minFrames,
    );
    const updated: ShortsSceneManifest = {
      ...s,
      startFrame: cursor,
      durationInFrames: clampedFrames,
      durationMs: Math.round((clampedFrames / 30) * 1000),
    };
    cursor += clampedFrames;
    return updated;
  });

  return {
    scenes: nextScenes,
    totalFrames: cursor,
  };
}

export const AdminYoutubeShortsTab: React.FC<AdminYoutubeShortsTabProps> = ({
  appendAuth,
  showAlert,
  initialJobId,
}) => {
  const { showConfirm } = useApp();
  const [jobs, setJobs] = useState<YoutubeShortsJobRecord[]>([]);
  const [latestDrawnEpisode, setLatestDrawnEpisode] = useState<number | null>(
    null,
  );
  const [loadingList, setLoadingList] = useState(false);

  const [selectedDayType, setSelectedDayType] =
    useState<ShortsDayType>('FRI_RECOMMEND');
  const [episodeInput, setEpisodeInput] = useState('');
  const [forceGenerate, setForceGenerate] = useState(false);
  const [generating, setGenerating] = useState(false);

  const [selectedJob, setSelectedJob] = useState<YoutubeShortsJobRecord | null>(
    null,
  );
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [savingEdits, setSavingEdits] = useState(false);
  const [regenerateTtsOnSave, setRegenerateTtsOnSave] = useState(false);
  const [dispatchingId, setDispatchingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editManifest, setEditManifest] = useState<ShortsManifest | null>(null);
  const [voicePresets, setVoicePresets] = useState<
    Array<{
      id: string;
      label: string;
      gender: 'MALE' | 'FEMALE';
      tone: string;
      engine: 'CHIRP3_HD' | 'NEURAL2';
    }>
  >([
    {
      id: 'ko-KR-Chirp3-HD-Puck',
      label: '퍽 (유쾌·발랄 남성)',
      gender: 'MALE',
      tone: '에너지 넘치는 퀴즈 진행자 톤',
      engine: 'CHIRP3_HD',
    },
    {
      id: 'ko-KR-Chirp3-HD-Zephyr',
      label: '제퍼 (통통 튀는 여성)',
      gender: 'FEMALE',
      tone: '경쾌하고 호기심 자극하는 퀴즈 톤',
      engine: 'CHIRP3_HD',
    },
    {
      id: 'ko-KR-Chirp3-HD-Fenrir',
      label: '펜리르 (텐션업 남성)',
      gender: 'MALE',
      tone: '강렬하고 임팩트 있는 번호 추천 톤',
      engine: 'CHIRP3_HD',
    },
    {
      id: 'ko-KR-Chirp3-HD-Aoede',
      label: '아오이데 (상큼·친근 여성)',
      gender: 'FEMALE',
      tone: '밝고 부드러운 날씨 캐스터 톤',
      engine: 'CHIRP3_HD',
    },
    {
      id: 'ko-KR-Chirp3-HD-Charon',
      label: '카론 (신뢰·차분 남성)',
      gender: 'MALE',
      tone: '안정감 있는 주간 리포트/리뷰 톤',
      engine: 'CHIRP3_HD',
    },
    {
      id: 'ko-KR-Chirp3-HD-Kore',
      label: '코레 (또렷·명랑 여성)',
      gender: 'FEMALE',
      tone: '명확한 전달력의 아나운서 톤',
      engine: 'CHIRP3_HD',
    },
    {
      id: 'ko-KR-Neural2-C',
      label: 'Neural2-C (기본 안정 남성)',
      gender: 'MALE',
      tone: '기존 기본 음성 (폴백용)',
      engine: 'NEURAL2',
    },
    {
      id: 'ko-KR-Neural2-A',
      label: 'Neural2-A (기본 차분 여성)',
      gender: 'FEMALE',
      tone: '부드러운 기본 여성 음성',
      engine: 'NEURAL2',
    },
  ]);
  const [selectedTtsVoice, setSelectedTtsVoice] = useState<string>('');
  const [activeSceneId, setActiveSceneId] = useState<string | null>(null);
  const [seekSignal, setSeekSignal] = useState<{
    frame: number;
    seq: number;
  } | null>(null);

  // 에피소드 목록 필터 상태 (회차별 / 업로드 여부별)
  const [filterEpisode, setFilterEpisode] = useState<string>('ALL');
  const [filterUploadStatus, setFilterUploadStatus] = useState<
    'ALL' | 'UNUPLOADED' | 'UPLOADED' | 'FAILED'
  >('ALL');

  const fetchShortsJobs = async () => {
    setLoadingList(true);
    try {
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/manager/youtube-shorts`),
      );
      const data = await res.json();
      if (res.ok) {
        const payload = data.data || data;
        const jobList: YoutubeShortsJobRecord[] = payload.jobs || [];
        setJobs(jobList);
        if (payload.latestDrawnEpisode) {
          setLatestDrawnEpisode(payload.latestDrawnEpisode);
        }
        if (!selectedJob && jobList.length > 0) {
          const targetId = initialJobId || jobList[0].id;
          await handleSelectJob(targetId);
        }
      }
    } catch {
      showAlert('error', 'YouTube 숏츠 목록을 불러오지 못했습니다.');
    } finally {
      setLoadingList(false);
    }
  };

  const handleSelectJob = async (jobId: string) => {
    setLoadingDetail(true);
    try {
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/manager/youtube-shorts/${jobId}`),
      );
      const data = await res.json();
      if (res.ok) {
        const detail: YoutubeShortsJobRecord = data.data || data;
        setSelectedJob(detail);
        setEditTitle(detail.title || '');
        setEditDescription(detail.description || '');
        setEditManifest(detail.manifest || null);
        setSelectedTtsVoice(detail.manifest?.ttsVoice || 'ko-KR-Neural2-C');
        setActiveSceneId(detail.manifest?.scenes?.[0]?.id || null);
      }
    } catch {
      showAlert('error', '숏츠 상세 매니페스트를 불러오지 못했습니다.');
    } finally {
      setLoadingDetail(false);
    }
  };

  const fetchVoicePresets = async () => {
    try {
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/manager/youtube-shorts/voices`),
      );
      const data = await res.json();
      if (res.ok && Array.isArray(data.data) && data.data.length > 0) {
        setVoicePresets(data.data);
      }
    } catch {
      // Keep built-in fallback voice presets
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchShortsJobs();
    void fetchVoicePresets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleGenerateShorts = async (e: React.FormEvent) => {
    e.preventDefault();
    const epNum = episodeInput.trim()
      ? parseInt(episodeInput.trim(), 10)
      : undefined;
    if (episodeInput.trim() && (isNaN(epNum!) || epNum! <= 0)) {
      showAlert('error', '올바른 회차 번호를 입력해 주세요.');
      return;
    }

    setGenerating(true);
    try {
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/manager/youtube-shorts/generate`),
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            dayType: selectedDayType,
            episode: epNum,
            force: forceGenerate,
          }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || '숏츠 생성에 실패했습니다.');
      }

      const result = data.data || data;
      const createdJob = result.job;
      if (result.skipped) {
        showAlert(
          'error',
          `이미 해당 회차/요일의 숏츠가 존재합니다. 새로 만들려면 [강제 재생성]을 체크해 주세요.`,
        );
      } else {
        showAlert(
          'success',
          `AI 숏츠 대본 및 TTS 음성 합성이 완료되었습니다! 우측 플레이어에서 바로 미리보기할 수 있습니다.`,
        );
      }
      await fetchShortsJobs();
      if (createdJob?.id) {
        await handleSelectJob(createdJob.id);
      }
    } catch (err: unknown) {
      showAlert(
        'error',
        err instanceof Error
          ? err.message
          : '숏츠 생성 중 오류가 발생했습니다.',
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleDeleteJob = async (jobId: string, title: string) => {
    const confirmed = await showConfirm({
      title: '숏츠 에피소드 삭제',
      message: `정말 이 숏츠 에피소드를 삭제하시겠습니까?\n[${title}]`,
      confirmLabel: '삭제',
      variant: 'danger',
    });
    if (!confirmed) {
      return;
    }

    setDeletingId(jobId);
    try {
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/manager/youtube-shorts/${jobId}`),
        {
          method: 'DELETE',
        },
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || '숏츠 에피소드 삭제에 실패했습니다.');
      }

      const remaining = jobs.filter((j) => j.id !== jobId);
      setJobs(remaining);
      showAlert('success', '숏츠 에피소드가 삭제되었습니다.');

      if (selectedJob?.id === jobId) {
        if (remaining.length > 0) {
          await handleSelectJob(remaining[0].id);
        } else {
          setSelectedJob(null);
          setEditManifest(null);
          setEditTitle('');
          setEditDescription('');
          setActiveSceneId(null);
        }
      }
    } catch (err: unknown) {
      showAlert(
        'error',
        err instanceof Error
          ? err.message
          : '에피소드 삭제 중 오류가 발생했습니다.',
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleUpdateSceneFrames = (sceneId: string, nextFrames: number) => {
    setEditManifest((prev) => {
      if (!prev) return prev;
      const updatedRaw = prev.scenes.map((s) =>
        s.id === sceneId ? { ...s, durationInFrames: nextFrames } : s,
      );
      const { scenes, totalFrames } = recalculateSceneTimeline(updatedRaw);
      return {
        ...prev,
        scenes,
        totalFrames,
      };
    });
  };

  const handleSeekToScene = (scene: ShortsSceneManifest) => {
    setActiveSceneId(scene.id);
    setSeekSignal((prev) => ({
      frame: scene.startFrame,
      seq: (prev?.seq || 0) + 1,
    }));
  };

  const handleSaveEdits = async () => {
    if (!selectedJob || !editManifest) return;
    setSavingEdits(true);
    try {
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/manager/youtube-shorts/${selectedJob.id}`),
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: editTitle,
            description: editDescription,
            ttsVoice: selectedTtsVoice || undefined,
            regenerateTts: regenerateTtsOnSave,
            trivia: editManifest.trivia,
            recommendation: editManifest.recommendation,
            review: editManifest.review,
            weather: editManifest.weather,
            scenes: editManifest.scenes.map((s) => ({
              id: s.id,
              subtitle: s.subtitle,
              narration: s.narration,
              durationInFrames: s.durationInFrames,
              postSpeechHoldMs: s.postSpeechHoldMs,
              visualData: s.visualData,
            })),
          }),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || '숏츠 수정 저장에 실패했습니다.');
      }
      const updated: YoutubeShortsJobRecord = data.data || data;
      setSelectedJob(updated);
      if (updated.manifest) {
        setEditManifest(updated.manifest);
        setSelectedTtsVoice(updated.manifest.ttsVoice || 'ko-KR-Neural2-C');
      }
      showAlert(
        'success',
        '씬 프레임, 화면 카드 텍스트 및 자막 수정이 저장되었습니다.',
      );
      await fetchShortsJobs();
    } catch (err: unknown) {
      showAlert(
        'error',
        err instanceof Error ? err.message : '저장 중 오류가 발생했습니다.',
      );
    } finally {
      setSavingEdits(false);
    }
  };

  const handleDispatchUpload = async (jobId: string) => {
    setDispatchingId(jobId);
    try {
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/manager/youtube-shorts/${jobId}/dispatch`),
        {
          method: 'POST',
        },
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.message || 'GitHub Actions 렌더링 워커 호출에 실패했습니다.',
        );
      }
      const result = data.data || data;
      showAlert(
        'success',
        result.message || 'YouTube 업로드 워커가 시작되었습니다.',
      );
      await fetchShortsJobs();
      await handleSelectJob(jobId);
    } catch (err: unknown) {
      showAlert(
        'error',
        err instanceof Error
          ? err.message
          : '워커 호출 중 오류가 발생했습니다.',
      );
    } finally {
      setDispatchingId(null);
    }
  };

  const defaultTargetEpisode =
    latestDrawnEpisode !== null
      ? selectedDayType === 'SUN_REVIEW' ||
        selectedDayType === 'SAT_USER_WINNERS' ||
        selectedDayType === 'SUN_WINNING_PREMIUM'
        ? latestDrawnEpisode
        : latestDrawnEpisode + 1
      : null;

  const availableEpisodes = Array.from(
    new Set(jobs.map((j) => j.episode)),
  ).sort((a, b) => b - a);

  const filteredJobs = jobs.filter((job) => {
    if (filterEpisode !== 'ALL' && String(job.episode) !== filterEpisode) {
      return false;
    }
    if (filterUploadStatus === 'UPLOADED') {
      return job.status === 'UPLOADED' || Boolean(job.youtubeVideoId);
    }
    if (filterUploadStatus === 'UNUPLOADED') {
      return job.status !== 'UPLOADED' && !job.youtubeVideoId;
    }
    if (filterUploadStatus === 'FAILED') {
      return job.status === 'FAILED';
    }
    return true;
  });

  return (
    <div className="flex flex-col gap-4 h-full overflow-y-auto pr-1 text-left">
      {/* 상단 생성 폼 */}
      <div className="bg-surface p-4 rounded-[10px] border border-primary-cyan/30 shrink-0">
        <div className="flex flex-wrap justify-between items-center gap-2 mb-2">
          <h4 className="text-[0.94rem] text-primary-cyan m-0 font-bold">
            월·화·수·목·금·토·일 AI YouTube 숏츠 자동 생성 및 씬/프레임 타임라인
            편집기
          </h4>
          {latestDrawnEpisode && (
            <span className="text-[0.72rem] bg-primary-cyan/10 text-primary-cyan border border-primary-cyan/30 px-2.5 py-0.5 rounded-full font-semibold">
              최신 추첨 완료: 제 {latestDrawnEpisode}회 · 다음 추첨: 제{' '}
              {latestDrawnEpisode + 1}회
            </span>
          )}
        </div>
        <p className="text-xs text-dim m-0 mb-3 leading-relaxed">
          정기 스케줄(평일 07:00 출근길: 전날 14:00 생성 / 평일 18:00 퇴근길:
          당일 09:00 생성 / 주말 12:00: 당일 09:30 생성 / 토 22:00: 추첨 직후
          자동 생성 / 일 20:00: 일 15:00 생성) 외에 원하는 회차·요일·슬롯의
          숏츠를 즉시 생성하고, 우측{' '}
          <strong className="text-primary-cyan">실시간 9:16 플레이어</strong>
          에서 씬별 재생 시간(Frame/초), 화면 중앙 카드 텍스트, 자막을 편집한 뒤
          YouTube에 업로드합니다.
        </p>

        <form onSubmit={handleGenerateShorts} className="flex flex-col gap-3">
          {(
            [
              {
                groupTitle: '07:00 출근길 슬롯 (전날 14:00 자동 생성)',
                types: [
                  'MON_TRIVIA',
                  'TUE_TRIVIA',
                  'WED_TRIVIA',
                  'THU_TRIVIA',
                  'FRI_RECOMMEND',
                ] as ShortsDayType[],
              },
              {
                groupTitle: '18:00 퇴근길 슬롯 (당일 09:00 자동 생성)',
                types: [
                  'MON_EVENING_TREND',
                  'TUE_EVENING_BACKTEST',
                  'WED_EVENING_FACTCHECK',
                  'THU_EVENING_SIGNAL',
                  'FRI_PREMIUM_ANALYSIS',
                ] as ShortsDayType[],
              },
              {
                groupTitle: '12:00 주말 낮 슬롯 (당일 09:30 자동 생성)',
                types: ['SAT_WEATHER', 'SUN_REVIEW'] as ShortsDayType[],
              },
              {
                groupTitle:
                  '주말 저녁 슬롯 (토 22:00 추첨 직후 자동 생성 / 일 20:00 당일 15:00 생성)',
                types: [
                  'SAT_USER_WINNERS',
                  'SUN_WINNING_PREMIUM',
                ] as ShortsDayType[],
              },
            ] as const
          ).map((group) => (
            <div key={group.groupTitle} className="flex flex-col gap-1.5">
              <div className="text-[11px] font-bold text-slate-400">
                {group.groupTitle}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {group.types.map((dt) => {
                  const info = DAY_TYPE_LABELS[dt];
                  const isSelected = selectedDayType === dt;
                  return (
                    <button
                      key={dt}
                      type="button"
                      onClick={() => setSelectedDayType(dt)}
                      className={`p-3 rounded-lg border text-left transition cursor-pointer ${
                        isSelected
                          ? 'bg-indigo-950/70 border-primary-cyan shadow-md'
                          : 'bg-slate-900/50 border-slate-700/60 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <div className="text-xs font-extrabold text-white mb-1">
                        {info.label}
                      </div>
                      <div className="text-[11px] text-slate-400 leading-snug">
                        {info.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="number"
                min="1"
                className="input-glow h-9 w-[230px] text-[0.82rem] px-3"
                placeholder={
                  defaultTargetEpisode
                    ? `대상 회차 (미입력 시 제 ${defaultTargetEpisode}회)`
                    : '대상 회차 (미입력 시 자동)'
                }
                value={episodeInput}
                onChange={(e) => setEpisodeInput(e.target.value)}
                disabled={generating}
              />
              <label className="flex items-center gap-1.5 text-[0.78rem] text-muted cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={forceGenerate}
                  onChange={(e) => setForceGenerate(e.target.checked)}
                  disabled={generating}
                  className="accent-primary-cyan cursor-pointer"
                />
                동일 회차·요일 에피소드가 있어도 새로 생성 (강제 재생성)
              </label>
            </div>

            <button
              type="submit"
              disabled={generating}
              className="btn-submit h-9 px-4 text-[0.82rem] bg-primary-cyan text-white border-none font-bold rounded-lg cursor-pointer hover:opacity-90 disabled:opacity-50"
            >
              {generating
                ? 'Gemini 대본 + Google TTS 합성 중...'
                : 'AI 숏츠 에피소드 즉시 생성'}
            </button>
          </div>
        </form>
      </div>

      {/* 하단 2단 레이아웃: 좌측 목록 & 씬/프레임/카드 편집 / 우측 실시간 9:16 프리뷰 플레이어 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* 좌측 (7칸): 에피소드 목록 + 선택된 에피소드 편집 */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          {/* 에피소드 목록 */}
          <div className="bg-surface p-3.5 rounded-[10px] border border-glass-border">
            <div className="flex flex-wrap justify-between items-center gap-2 mb-2.5">
              <h5 className="text-[0.88rem] font-bold text-main m-0">
                생성된 YouTube 숏츠 에피소드 ({filteredJobs.length} /{' '}
                {jobs.length}건)
              </h5>

              <div className="flex flex-wrap items-center gap-1.5">
                {/* 회차별 커스텀 드롭다운 */}
                <ShortsFilterDropdown
                  value={filterEpisode}
                  minWidth={116}
                  onChange={(val) => setFilterEpisode(val)}
                  options={[
                    { value: 'ALL', label: '전체 회차' },
                    ...availableEpisodes.map((ep) => ({
                      value: String(ep),
                      label: `제 ${ep}회`,
                    })),
                  ]}
                />

                {/* 업로드 여부별 커스텀 드롭다운 */}
                <ShortsFilterDropdown
                  value={filterUploadStatus}
                  minWidth={146}
                  onChange={(val) =>
                    setFilterUploadStatus(
                      val as 'ALL' | 'UNUPLOADED' | 'UPLOADED' | 'FAILED',
                    )
                  }
                  options={[
                    { value: 'ALL', label: '전체 상태' },
                    { value: 'UNUPLOADED', label: '미업로드 (검수 대기)' },
                    { value: 'UPLOADED', label: '업로드 완료' },
                    { value: 'FAILED', label: '오류 발생' },
                  ]}
                />

                <button
                  type="button"
                  onClick={fetchShortsJobs}
                  disabled={loadingList}
                  className="h-7 text-xs text-primary-cyan bg-transparent border border-primary-cyan/30 rounded-lg px-2.5 cursor-pointer hover:bg-primary-cyan/10 whitespace-nowrap"
                >
                  {loadingList ? '새로고침 중...' : '새로고침'}
                </button>
              </div>
            </div>

            {filteredJobs.length === 0 ? (
              <p className="text-xs text-dim text-center py-6 m-0">
                {jobs.length === 0
                  ? '아직 생성된 YouTube 숏츠 에피소드가 없습니다. 위에서 [AI 숏츠 에피소드 즉시 생성]을 눌러보세요!'
                  : '선택한 필터(회차/업로드 상태)에 해당하는 에피소드가 없습니다.'}
              </p>
            ) : (
              <div className="flex flex-col gap-2 max-h-[240px] overflow-y-auto pr-1">
                {filteredJobs.map((job) => {
                  const dayMeta = DAY_TYPE_LABELS[job.dayType];
                  const stMeta =
                    STATUS_LABELS[job.status] || STATUS_LABELS.READY_FOR_REVIEW;
                  const isSelected = selectedJob?.id === job.id;

                  return (
                    <div
                      key={job.id}
                      onClick={() => handleSelectJob(job.id)}
                      className={`p-2.5 rounded-lg border transition cursor-pointer flex items-center justify-between gap-2 ${
                        isSelected
                          ? 'bg-indigo-950/60 border-primary-cyan'
                          : 'bg-slate-900/50 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-200">
                            제 {job.episode}회
                          </span>
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded ${dayMeta?.badgeClass || ''}`}
                          >
                            {dayMeta?.label || job.dayType}
                          </span>
                          {isTriviaDayType(job.dayType) && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-800/90 text-amber-300 border border-amber-400/30">
                              {job.triviaCycle || 1}번째 순회
                              {job.triviaId ? ` · ${job.triviaId}` : ''}
                            </span>
                          )}
                          <span
                            className={`text-[11px] font-bold px-2 py-0.5 rounded ${stMeta.className}`}
                          >
                            {stMeta.text}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-white truncate">
                          {job.title}
                        </div>
                        {job.errorMessage && (
                          <div className="text-[11px] text-rose-400 truncate mt-0.5">
                            오류: {job.errorMessage}
                          </div>
                        )}
                      </div>

                      <div
                        className="flex items-center gap-1.5 shrink-0"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {job.dayType === 'FRI_PREMIUM_ANALYSIS' &&
                          (() => {
                            const linkedMorning = jobs.find(
                              (j) =>
                                (job.sourceJobId && j.id === job.sourceJobId) ||
                                (j.episode === job.episode &&
                                  j.dayType === 'FRI_RECOMMEND' &&
                                  Boolean(j.youtubeVideoId)),
                            );
                            if (!linkedMorning?.youtubeVideoId) {
                              return (
                                <span className="px-2 py-1 rounded bg-slate-800 text-slate-400 text-[10px] font-semibold whitespace-nowrap">
                                  07시 미업로드
                                </span>
                              );
                            }
                            const morningUrl = `https://youtube.com/shorts/${linkedMorning.youtubeVideoId}`;
                            return (
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard
                                    ?.writeText(morningUrl)
                                    .then(() =>
                                      showAlert(
                                        'success',
                                        '금요일 07시 영상 링크를 복사했습니다. YouTube Studio 관련 동영상에 붙여넣으세요.',
                                      ),
                                    )
                                    .catch(() =>
                                      showAlert(
                                        'error',
                                        '클립보드 복사에 실패했습니다.',
                                      ),
                                    );
                                }}
                                className="px-2 py-1 rounded bg-amber-500/20 text-amber-200 border border-amber-400/40 text-[11px] font-bold cursor-pointer hover:bg-amber-500/30 whitespace-nowrap"
                              >
                                07시 링크 복사
                              </button>
                            );
                          })()}
                        {job.youtubeVideoId && (
                          <a
                            href={`https://www.youtube.com/shorts/${job.youtubeVideoId}`}
                            target="_blank"
                            rel="noreferrer"
                            className="px-2.5 py-1 rounded bg-rose-600 text-white text-[11px] font-bold no-underline hover:bg-rose-500 whitespace-nowrap"
                          >
                            YouTube 보기
                          </a>
                        )}
                        <button
                          type="button"
                          disabled={
                            dispatchingId === job.id ||
                            job.status === 'RENDERING'
                          }
                          onClick={() => handleDispatchUpload(job.id)}
                          className="px-2.5 py-1 rounded bg-primary-purple text-white text-[11px] font-bold border-none cursor-pointer hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
                        >
                          {dispatchingId === job.id
                            ? '호출 중...'
                            : job.status === 'UPLOADED'
                              ? '재업로드'
                              : 'YouTube 업로드'}
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === job.id}
                          onClick={() => handleDeleteJob(job.id, job.title)}
                          className="px-2.5 py-1 rounded bg-rose-500/20 border border-rose-500/40 text-rose-300 text-[11px] font-bold cursor-pointer hover:bg-rose-500/30 disabled:opacity-50 whitespace-nowrap"
                        >
                          {deletingId === job.id ? '삭제 중...' : '삭제'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 선택된 에피소드 비선형(Non-linear) 씬/프레임 & 화면 카드 편집기 */}
          {selectedJob && editManifest && (
            <div className="bg-surface p-3.5 rounded-[10px] border border-glass-border flex flex-col gap-3">
              <div className="flex flex-wrap justify-between items-center gap-2">
                <h5 className="text-[0.88rem] font-bold text-primary-cyan m-0">
                  영상 씬(Frame)·화면 카드·자막 편집기 (제 {selectedJob.episode}
                  회 · 총 {(editManifest.totalFrames / 30).toFixed(1)}초 /{' '}
                  {editManifest.totalFrames}f)
                </h5>
                <span className="text-[11px] text-slate-400">
                  씬 카드를 클릭하면 우측 플레이어가 해당 구간으로 즉시
                  이동합니다
                </span>
              </div>

              {/* 1. YouTube 제목 & 설명 */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[11px] text-slate-400 font-semibold">
                  YouTube 숏츠 제목
                </label>
                <input
                  type="text"
                  className="input-glow h-8 text-xs px-2.5"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                />

                <label className="text-[11px] text-slate-400 font-semibold">
                  YouTube 설명란 (hactto.com 링크 및 법적 면책 조항 자동 포함)
                </label>
                <textarea
                  className="input-glow min-h-[68px] text-xs p-2.5 resize-y"
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                />
              </div>

              {/* 2. 화면 중앙 카드 텍스트(Visual Data) 직접 편집 — 월/화/수/목 퀴즈 */}
              {isTriviaDayType(editManifest.dayType) && editManifest.trivia && (
                <div className="p-3 rounded-lg bg-indigo-950/35 border border-indigo-500/30 flex flex-col gap-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-bold text-indigo-300">
                      화면 중앙 퀴즈 & 해설 카드 텍스트 편집 (Dual-Write 실시간
                      반영)
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-900/90 text-amber-300 border border-amber-400/30">
                      {selectedJob.triviaCycle ||
                        editManifest.trivia.triviaCycle ||
                        1}
                      번째 순회 · ID: {editManifest.trivia.id}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                    <div>
                      <label className="text-[10px] text-slate-400">
                        상단 카테고리 배지
                      </label>
                      <input
                        type="text"
                        className="input-glow h-7 text-xs px-2 w-full"
                        value={editManifest.trivia.categoryLabel}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditManifest((prev) =>
                            prev && prev.trivia
                              ? {
                                  ...prev,
                                  trivia: {
                                    ...prev.trivia,
                                    categoryLabel: val,
                                  },
                                }
                              : prev,
                          );
                        }}
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-slate-400">
                        정답 텍스트 (보기와 일치하면 노란색 하이라이트)
                      </label>
                      <input
                        type="text"
                        className="input-glow h-7 text-xs px-2 w-full"
                        value={editManifest.trivia.answer}
                        onChange={(e) => {
                          const val = e.target.value;
                          setEditManifest((prev) =>
                            prev && prev.trivia
                              ? {
                                  ...prev,
                                  trivia: { ...prev.trivia, answer: val },
                                }
                              : prev,
                          );
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] text-slate-400">
                      퀴즈 질문 본문
                    </label>
                    <input
                      type="text"
                      className="input-glow h-7 text-xs px-2 w-full"
                      value={editManifest.trivia.question}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEditManifest((prev) =>
                          prev && prev.trivia
                            ? {
                                ...prev,
                                trivia: { ...prev.trivia, question: val },
                              }
                            : prev,
                        );
                      }}
                    />
                  </div>

                  <div>
                    <label className="text-[10px] text-slate-400">
                      4지선다 보기 (1~4번)
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(editManifest.trivia.options || []).map((opt, oIdx) => (
                        <input
                          key={oIdx}
                          type="text"
                          className="input-glow h-7 text-xs px-2"
                          value={opt}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEditManifest((prev) => {
                              if (!prev || !prev.trivia) return prev;
                              const nextOpts = [...prev.trivia.options];
                              nextOpts[oIdx] = val;
                              return {
                                ...prev,
                                trivia: {
                                  ...prev.trivia,
                                  options: nextOpts,
                                },
                              };
                            });
                          }}
                        />
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] text-slate-400">
                      해설 카드 노란색 제목 (핵심 팩트)
                    </label>
                    <input
                      type="text"
                      className="input-glow h-7 text-xs px-2 w-full"
                      value={editManifest.trivia.funFactTitle}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEditManifest((prev) =>
                          prev && prev.trivia
                            ? {
                                ...prev,
                                trivia: {
                                  ...prev.trivia,
                                  funFactTitle: val,
                                },
                              }
                            : prev,
                        );
                      }}
                    />
                  </div>

                  <div>
                    <label className="text-[10px] text-slate-400">
                      해설 카드 본문 설명
                    </label>
                    <textarea
                      className="input-glow min-h-[52px] text-xs p-2 w-full resize-y"
                      value={editManifest.trivia.explanation}
                      onChange={(e) => {
                        const val = e.target.value;
                        setEditManifest((prev) =>
                          prev && prev.trivia
                            ? {
                                ...prev,
                                trivia: {
                                  ...prev.trivia,
                                  explanation: val,
                                },
                              }
                            : prev,
                        );
                      }}
                    />
                  </div>
                </div>
              )}

              {/* 2-B. 화면 중앙 카드 텍스트 편집 — 금요일 추천 5조합 */}
              {editManifest.dayType === 'FRI_RECOMMEND' &&
                editManifest.recommendation && (
                  <div className="p-3 rounded-lg bg-cyan-950/30 border border-cyan-500/30 flex flex-col gap-2">
                    <div className="text-xs font-bold text-cyan-300">
                      화면 중앙 추천 5조합(게임 A~E) 번호 및 알고리즘명 편집
                    </div>
                    <div className="flex flex-col gap-1.5">
                      {editManifest.recommendation.recommendedGames.map(
                        (game, gIdx) => (
                          <div
                            key={game.label}
                            className="flex flex-wrap items-center gap-1.5"
                          >
                            <span className="text-[11px] font-bold text-amber-300 w-14 shrink-0">
                              {game.label}
                            </span>
                            <input
                              type="text"
                              className="input-glow h-7 text-xs px-2 w-[160px]"
                              placeholder="알고리즘명"
                              value={game.sourceName}
                              onChange={(e) => {
                                const val = e.target.value;
                                setEditManifest((prev) => {
                                  if (!prev || !prev.recommendation)
                                    return prev;
                                  const nextGames =
                                    prev.recommendation.recommendedGames.map(
                                      (g, idx) =>
                                        idx === gIdx
                                          ? { ...g, sourceName: val }
                                          : g,
                                    );
                                  return {
                                    ...prev,
                                    recommendation: {
                                      ...prev.recommendation,
                                      recommendedGames: nextGames,
                                    },
                                  };
                                });
                              }}
                            />
                            <input
                              type="text"
                              className="input-glow h-7 text-xs px-2 flex-1 font-mono"
                              placeholder="6개 번호 (쉼표 구분, 예: 3, 11, 19, 25, 34, 42)"
                              value={game.numbers.join(', ')}
                              onChange={(e) => {
                                const parsed = e.target.value
                                  .split(',')
                                  .map((n) => parseInt(n.trim(), 10))
                                  .filter((n) => !isNaN(n) && n >= 1 && n <= 45)
                                  .slice(0, 6);
                                if (parsed.length === 6) {
                                  setEditManifest((prev) => {
                                    if (!prev || !prev.recommendation)
                                      return prev;
                                    const nextGames =
                                      prev.recommendation.recommendedGames.map(
                                        (g, idx) =>
                                          idx === gIdx
                                            ? { ...g, numbers: parsed }
                                            : g,
                                      );
                                    return {
                                      ...prev,
                                      recommendation: {
                                        ...prev.recommendation,
                                        recommendedGames: nextGames,
                                      },
                                    };
                                  });
                                }
                              }}
                            />
                          </div>
                        ),
                      )}
                    </div>
                  </div>
                )}

              {/* 2-C. 토요일 날씨 비교 요약 카드 */}
              {editManifest.dayType === 'SAT_WEATHER' &&
                editManifest.weather && (
                  <div className="p-3 rounded-lg bg-sky-950/35 border border-sky-500/35 flex flex-col gap-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs font-bold text-sky-300">
                        토요일 서울 날씨 매칭 & 금요일 AI ONE-PICK 비교 요약
                      </div>
                      <span className="text-[11px] font-extrabold px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/40">
                        날씨 유사도{' '}
                        {editManifest.weather.similarityPercent.toFixed(1)}%
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                      <div className="p-2.5 rounded-lg bg-slate-900/75 border border-sky-500/25 flex flex-col gap-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-sky-300">
                            오늘 서울 ({editManifest.weather.todayDate})
                          </span>
                          <span className="text-slate-200 font-semibold">
                            {editManifest.weather.todayWeather.conditionLabel}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-300 font-mono">
                          최저{' '}
                          {editManifest.weather.todayWeather.minTemp.toFixed(1)}
                          °C · 최고{' '}
                          {editManifest.weather.todayWeather.maxTemp.toFixed(1)}
                          °C · 습도{' '}
                          {Math.round(
                            editManifest.weather.todayWeather.avgHumidity,
                          )}
                          %
                        </div>
                      </div>

                      <div className="p-2.5 rounded-lg bg-slate-900/75 border border-amber-400/25 flex flex-col gap-1">
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-bold text-amber-300">
                            제 {editManifest.weather.matchedEpisode}회 (
                            {editManifest.weather.matchedDate})
                          </span>
                          <span className="text-slate-200 font-semibold">
                            {editManifest.weather.matchedWeather.conditionLabel}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-300 font-mono">
                          최저{' '}
                          {editManifest.weather.matchedWeather.minTemp.toFixed(
                            1,
                          )}
                          °C · 최고{' '}
                          {editManifest.weather.matchedWeather.maxTemp.toFixed(
                            1,
                          )}
                          °C · 습도{' '}
                          {Math.round(
                            editManifest.weather.matchedWeather.avgHumidity,
                          )}
                          %
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
                      <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800 flex flex-col gap-1">
                        <span className="text-slate-400 font-semibold">
                          역대 유사 날씨 당첨번호 (제{' '}
                          {editManifest.weather.matchedEpisode}회)
                        </span>
                        <span className="font-mono font-bold text-sky-200">
                          {editManifest.weather.matchedWinningNumbers.join(
                            ', ',
                          )}{' '}
                          + 보너스 {editManifest.weather.matchedBonusNumber}
                        </span>
                      </div>

                      <div className="p-2 rounded-lg bg-slate-900/60 border border-slate-800 flex flex-col gap-1">
                        <span className="text-slate-400 font-semibold">
                          금요일 AI ONE-PICK (
                          {editManifest.weather.fridayOnePick.label} ·{' '}
                          {editManifest.weather.fridayOnePick.sourceName})
                        </span>
                        <span className="font-mono font-bold text-amber-200">
                          {editManifest.weather.fridayOnePick.numbers.join(
                            ', ',
                          )}
                        </span>
                      </div>
                    </div>

                    <div className="text-[11px] font-bold px-2.5 py-1.5 rounded bg-slate-900/80 border border-slate-700/70 flex items-center justify-between">
                      <span className="text-slate-300">
                        교집합(겹치는 번호)
                      </span>
                      {editManifest.weather.overlappingNumbers.length > 0 ? (
                        <span className="text-amber-300 font-mono">
                          ✨{' '}
                          {editManifest.weather.overlappingNumbers.join(', ')}번
                          ({editManifest.weather.overlappingNumbers.length}개
                          일치)
                        </span>
                      ) : (
                        <span className="text-purple-300">
                          ⚡ 완전 새로운 조합 대결 (0개 일치)
                        </span>
                      )}
                    </div>
                  </div>
                )}

              {/* 3. 씬(Scene)별 Frame(재생 시간) 조절 & 자막/나레이션 타임라인 편집 */}
              <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-1">
                {editManifest.scenes.map((scene, idx) => {
                  const isSceneActive = activeSceneId === scene.id;
                  const isQuizQuestion =
                    scene.id === 'mon-intro' ||
                    scene.id === 'tue-intro' ||
                    scene.id === 'wed-intro' ||
                    scene.id === 'thu-intro' ||
                    scene.visualData?.phase === 'QUESTION';
                  const speechFrames =
                    scene.speechDurationFrames ||
                    Math.max(
                      30,
                      scene.durationInFrames - (isQuizQuestion ? 90 : 0),
                    );

                  return (
                    <div
                      key={scene.id}
                      onClick={() => handleSeekToScene(scene)}
                      className={`p-2.5 rounded-lg border transition cursor-pointer flex flex-col gap-2 ${
                        isSceneActive
                          ? 'bg-indigo-950/60 border-primary-cyan'
                          : 'bg-slate-900/70 border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 flex-nowrap">
                        <div className="flex items-center gap-2 min-w-0 overflow-hidden">
                          <span className="text-[11px] font-bold text-indigo-300 whitespace-nowrap shrink-0">
                            씬 #{idx + 1} ({scene.type})
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono whitespace-nowrap shrink-0">
                            {scene.startFrame}f ~{' '}
                            {scene.startFrame + scene.durationInFrames}f (
                            {(scene.durationInFrames / 30).toFixed(1)}초)
                          </span>
                          {isQuizQuestion && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 font-semibold whitespace-nowrap truncate">
                              발화 {speechFrames}f + 90f(3초) 카운트
                            </span>
                          )}
                        </div>

                        {/* 씬별 Frame / 초 조절 버튼 — 모든 씬 카드에서 우측 끝 고정 정렬 */}
                        <div
                          className="flex items-center gap-1 shrink-0 flex-nowrap"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateSceneFrames(
                                scene.id,
                                scene.durationInFrames - 15,
                              )
                            }
                            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold border border-slate-700 cursor-pointer whitespace-nowrap shrink-0"
                            title="0.5초 (15프레임) 줄이기"
                          >
                            -0.5s (-15f)
                          </button>
                          <input
                            type="number"
                            min={isQuizQuestion ? 120 : 30}
                            step={5}
                            value={scene.durationInFrames}
                            onChange={(e) =>
                              handleUpdateSceneFrames(
                                scene.id,
                                Number(e.target.value),
                              )
                            }
                            style={{ width: 64 }}
                            className="input-glow !w-[64px] h-6 text-[11px] text-center font-mono px-1 shrink-0"
                            title="30프레임 = 1.0초"
                          />
                          <span className="text-[10px] text-slate-400 font-mono shrink-0">
                            f
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateSceneFrames(
                                scene.id,
                                scene.durationInFrames + 15,
                              )
                            }
                            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold border border-slate-700 cursor-pointer whitespace-nowrap shrink-0"
                            title="0.5초 (15프레임) 늘리기"
                          >
                            +0.5s (+15f)
                          </button>
                        </div>
                      </div>

                      <div
                        className="flex flex-col gap-1.5"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-amber-300 font-bold w-12 shrink-0">
                            화면 자막
                          </span>
                          <input
                            type="text"
                            className="input-glow h-7 text-xs px-2 flex-1"
                            placeholder="화면 하단 자막"
                            value={scene.subtitle}
                            onChange={(e) => {
                              const val = e.target.value;
                              setEditManifest((prev) => {
                                if (!prev) return prev;
                                const nextScenes = prev.scenes.map((s) =>
                                  s.id === scene.id
                                    ? { ...s, subtitle: val }
                                    : s,
                                );
                                return { ...prev, scenes: nextScenes };
                              });
                            }}
                          />
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] text-sky-300 font-bold w-12 shrink-0">
                            성우 대사
                          </span>
                          <input
                            type="text"
                            className="input-glow h-7 text-xs px-2 text-slate-300 flex-1"
                            placeholder="TTS 음성 나레이션 대본"
                            value={scene.narration}
                            onChange={(e) => {
                              const val = e.target.value;
                              setEditManifest((prev) => {
                                if (!prev) return prev;
                                const nextScenes = prev.scenes.map((s) =>
                                  s.id === scene.id
                                    ? { ...s, narration: val }
                                    : s,
                                );
                                return { ...prev, scenes: nextScenes };
                              });
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-col gap-2.5 pt-2 border-t border-slate-800">
                <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900/60 border border-slate-800 rounded-lg px-3 py-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-300 whitespace-nowrap">
                      🎙️ 성우 보이스
                    </span>
                    <select
                      value={selectedTtsVoice}
                      disabled={
                        savingEdits || selectedJob.status !== 'READY_FOR_REVIEW'
                      }
                      onChange={(e) => setSelectedTtsVoice(e.target.value)}
                      className="bg-slate-950 border border-slate-700 rounded-md px-2.5 py-1 text-xs text-slate-100 disabled:opacity-50"
                    >
                      {voicePresets.map((preset) => (
                        <option key={preset.id} value={preset.id}>
                          {preset.label} — {preset.tone}
                        </option>
                      ))}
                    </select>
                  </div>
                  {selectedTtsVoice &&
                    selectedTtsVoice !==
                      (editManifest.ttsVoice || 'ko-KR-Neural2-C') && (
                      <span className="text-[11px] text-amber-300 font-semibold">
                        보이스 변경됨 · 저장 시 전체 씬이 일괄 재합성됩니다
                      </span>
                    )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-1.5 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={regenerateTtsOnSave}
                      onChange={(e) => setRegenerateTtsOnSave(e.target.checked)}
                      className="accent-primary-cyan"
                    />
                    성우 대사 변경 시 Google TTS 음성 다시 합성 (변경된 씬만
                    재합성)
                  </label>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={savingEdits}
                      onClick={handleSaveEdits}
                      className="px-3.5 py-1.5 rounded-lg bg-primary-cyan text-white text-xs font-bold border-none cursor-pointer hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
                    >
                      {savingEdits ? '저장 중...' : '수정사항 저장'}
                    </button>
                    <button
                      type="button"
                      disabled={dispatchingId === selectedJob.id}
                      onClick={() => handleDispatchUpload(selectedJob.id)}
                      className="px-3.5 py-1.5 rounded-lg bg-primary-purple text-white text-xs font-bold border-none cursor-pointer hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
                    >
                      {dispatchingId === selectedJob.id
                        ? '워커 호출 중...'
                        : '검수 승인 & YouTube 업로드 실행'}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* 우측 (5칸): 9:16 실시간 프리뷰 플레이어 */}
        <div className="lg:col-span-5 bg-surface p-4 rounded-[10px] border border-glass-border flex flex-col items-center justify-center min-h-[540px]">
          {loadingDetail ? (
            <p className="text-xs text-dim">프리뷰 매니페스트 로딩 중...</p>
          ) : editManifest ? (
            <HacttoShortsPlayer
              manifest={editManifest}
              scale={0.31}
              seekSignal={seekSignal}
            />
          ) : (
            <p className="text-xs text-dim text-center">
              좌측에서 에피소드를 선택하거나 새로 생성하면
              <br />
              여기에 9:16 실시간 프리뷰 영상이 표시됩니다.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};
