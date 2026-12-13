import React, { useEffect, useRef, useState } from 'react';
import { API_BASE_URL } from '../utils';
import { useApp } from '../context/AppContext';
import { CustomSelect } from './CustomSelect';
import { HacttoShortsPlayer } from '../remotion/HacttoShortsPlayer';
import { ShortsThumbnailCanvas } from '../remotion/components/ShortsThumbnailCanvas';
import { SHORTS_HIGHLIGHT_COLOR_PRESETS } from '../remotion/utils/shorts-thumbnail-copy';
import {
  isTriviaDayType,
  type ShortsDayType,
  type ShortsHighlightColorPreset,
  type ShortsManifest,
  type ShortsSceneManifest,
  type ShortsThumbnailConfig,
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
    label: '수 18:00 · 속설 O/X 팩트체크 (구)',
    badgeClass: 'bg-teal-500/20 text-teal-300 border border-teal-400/40',
    desc: '로또 속설을 역대 전체 회차 DB 통계로 직접 검증하여 O/X 판정과 실제 비율을 공개합니다.',
  },
  WED_EVENING_ANOMALY: {
    label: '수 18:00 · 정량 이상 감지',
    badgeClass: 'bg-rose-500/20 text-rose-200 border border-rose-400/50',
    desc: '역대 전체 회차 DB 기반 Z-Score·마코프 전이·Hazard 구간별 금주 이상 발생 확률을 정량 분석합니다.',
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
  const [replacingThumbnailId, setReplacingThumbnailId] = useState<
    string | null
  >(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [editTitle, setEditTitle] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editThumbnail, setEditThumbnail] = useState<ShortsThumbnailConfig>({});
  const [newHighlightKeyword, setNewHighlightKeyword] = useState('');
  const [newHighlightColor, setNewHighlightColor] =
    useState<ShortsHighlightColorPreset>('yellow');
  const [weeklyIntroEnabled, setWeeklyIntroEnabled] = useState(false);
  const [updatingIntroSetting, setUpdatingIntroSetting] = useState(false);
  const [editManifest, setEditManifest] = useState<ShortsManifest | null>(null);
  const [editorModalTab, setEditorModalTab] = useState<
    'META_THUMBNAIL' | 'SCRIPT_SCENES' | null
  >(null);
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
        setEditThumbnail(
          detail.manifest?.thumbnail
            ? JSON.parse(JSON.stringify(detail.manifest.thumbnail))
            : {},
        );
        setNewHighlightKeyword('');
        setEditManifest(
          detail.manifest ? JSON.parse(JSON.stringify(detail.manifest)) : null,
        );
        setSelectedTtsVoice(detail.manifest?.ttsVoice || 'ko-KR-Neural2-C');
        setRegenerateTtsOnSave(false);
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

  const fetchShortsSettings = async () => {
    try {
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/manager/youtube-shorts/settings`),
      );
      const data = await res.json();
      if (res.ok && typeof data?.data?.weeklyIntroEnabled === 'boolean') {
        setWeeklyIntroEnabled(data.data.weeklyIntroEnabled);
      }
    } catch {
      // Keep default false
    }
  };

  const handleToggleWeeklyIntro = async () => {
    const nextValue = !weeklyIntroEnabled;
    setUpdatingIntroSetting(true);
    try {
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/manager/youtube-shorts/settings`),
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ weeklyIntroEnabled: nextValue }),
        },
      );
      const data = await res.json();
      if (res.ok && typeof data?.data?.weeklyIntroEnabled === 'boolean') {
        setWeeklyIntroEnabled(data.data.weeklyIntroEnabled);
        showAlert(
          'success',
          data.data.weeklyIntroEnabled
            ? '0~2초 편성표 인트로가 활성화되었습니다. (신규 생성 잡부터 적용)'
            : '0~2초 편성표 인트로가 비활성화되었습니다. (0.0초 즉발 훅 시작)',
        );
      } else {
        showAlert('error', data?.message || '인트로 설정 변경에 실패했습니다.');
      }
    } catch {
      showAlert('error', '인트로 설정 변경 중 네트워크 오류가 발생했습니다.');
    } finally {
      setUpdatingIntroSetting(false);
    }
  };

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void fetchShortsJobs();
    void fetchVoicePresets();
    void fetchShortsSettings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resetEditsFromSavedJob = (job: YoutubeShortsJobRecord | null) => {
    if (!job) return;
    setEditTitle(job.title || '');
    setEditDescription(job.description || '');
    setEditThumbnail(
      job.manifest?.thumbnail
        ? JSON.parse(JSON.stringify(job.manifest.thumbnail))
        : {},
    );
    setNewHighlightKeyword('');
    setEditManifest(
      job.manifest ? JSON.parse(JSON.stringify(job.manifest)) : null,
    );
    setSelectedTtsVoice(job.manifest?.ttsVoice || 'ko-KR-Neural2-C');
    setRegenerateTtsOnSave(false);
  };

  const handleCloseEditorModal = () => {
    resetEditsFromSavedJob(selectedJob);
    setEditorModalTab(null);
  };

  useEffect(() => {
    if (!editorModalTab) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleCloseEditorModal();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editorModalTab, selectedJob]);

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

  const buildThumbnailPayload = (): ShortsThumbnailConfig | null => {
    const cleaned: ShortsThumbnailConfig = {};
    if (editThumbnail.headline?.trim()) {
      cleaned.headline = editThumbnail.headline.trim();
    }
    const validHighlights = (editThumbnail.highlights || [])
      .filter((h) => Boolean(h?.keyword?.trim()))
      .slice(0, 4)
      .map((h) => ({
        keyword: h.keyword.trim(),
        color: h.color || ('yellow' as ShortsHighlightColorPreset),
      }));
    if (validHighlights.length > 0) {
      cleaned.highlights = validHighlights;
      cleaned.highlightKeyword = validHighlights[0].keyword;
    } else if (editThumbnail.highlightKeyword?.trim()) {
      cleaned.highlightKeyword = editThumbnail.highlightKeyword.trim();
    }
    if (editThumbnail.topBadge?.trim()) {
      cleaned.topBadge = editThumbnail.topBadge.trim();
    }
    if (editThumbnail.subCaption?.trim()) {
      cleaned.subCaption = editThumbnail.subCaption.trim();
    }
    return Object.keys(cleaned).length > 0 ? cleaned : null;
  };

  const handleSaveEdits = async () => {
    if (!selectedJob || !editManifest) return;
    setSavingEdits(true);
    try {
      const isReviewEditable = selectedJob.status === 'READY_FOR_REVIEW';
      const currentManifestVoice = editManifest.ttsVoice || 'ko-KR-Neural2-C';
      const hasVoiceChanged = Boolean(
        selectedTtsVoice && selectedTtsVoice !== currentManifestVoice,
      );

      const payload: Record<string, unknown> = {
        title: editTitle,
        description: editDescription,
        thumbnail: buildThumbnailPayload(),
      };

      if (isReviewEditable) {
        if (hasVoiceChanged) {
          payload.ttsVoice = selectedTtsVoice;
        }
        payload.regenerateTts = regenerateTtsOnSave;
        payload.trivia = editManifest.trivia;
        payload.recommendation = editManifest.recommendation;
        payload.review = editManifest.review;
        payload.weather = editManifest.weather;
        payload.scenes = editManifest.scenes.map((s) => ({
          id: s.id,
          subtitle: s.subtitle,
          narration: s.narration,
          durationInFrames: s.durationInFrames,
          postSpeechHoldMs: s.postSpeechHoldMs,
          visualData: s.visualData,
        }));
      }

      const res = await fetch(
        appendAuth(`${API_BASE_URL}/manager/youtube-shorts/${selectedJob.id}`),
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        },
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || '숏츠 수정 저장에 실패했습니다.');
      }
      const updated: YoutubeShortsJobRecord = data.data || data;
      setSelectedJob(updated);
      setRegenerateTtsOnSave(false);
      setEditTitle(updated.title || '');
      setEditDescription(updated.description || '');
      if (updated.manifest) {
        setEditManifest(JSON.parse(JSON.stringify(updated.manifest)));
        setEditThumbnail(
          updated.manifest.thumbnail
            ? JSON.parse(JSON.stringify(updated.manifest.thumbnail))
            : {},
        );
        setSelectedTtsVoice(updated.manifest.ttsVoice || 'ko-KR-Neural2-C');
      }
      showAlert(
        'success',
        isReviewEditable
          ? '제목·썸네일 설정, 씬 프레임 및 자막 수정이 저장되었습니다.'
          : '제목·설명·썸네일 문구가 저장되었습니다. (이미 업로드된 YouTube 영상의 썸네일 반영은 "이 썸네일로 YouTube 즉시 교체"를 사용해 주세요.)',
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

  const handleReplaceThumbnail = async () => {
    if (!selectedJob || !editManifest) return;
    if (!selectedJob.youtubeVideoId) {
      showAlert(
        'error',
        'YouTube에 업로드 완료된 영상만 썸네일을 교체할 수 있습니다.',
      );
      return;
    }

    setReplacingThumbnailId(selectedJob.id);
    try {
      // 1. 먼저 현재 제목 및 썸네일 문구 수정사항을 DB에 저장해 워커가 최신 상태를 렌더링하도록 보장
      const saveRes = await fetch(
        appendAuth(`${API_BASE_URL}/manager/youtube-shorts/${selectedJob.id}`),
        {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: editTitle,
            description: editDescription,
            thumbnail: buildThumbnailPayload(),
          }),
        },
      );
      const saveData = await saveRes.json();
      if (!saveRes.ok) {
        throw new Error(
          saveData.message || '썸네일 교체 전 수정사항 저장에 실패했습니다.',
        );
      }

      // 2. GitHub Actions thumbnail_only 워커 디스패치
      const res = await fetch(
        appendAuth(
          `${API_BASE_URL}/manager/youtube-shorts/${selectedJob.id}/thumbnail-replace`,
        ),
        { method: 'POST' },
      );
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.message || '썸네일 교체 워커 호출에 실패했습니다.',
        );
      }
      const result = data.data || data;
      showAlert(
        'success',
        result.message ||
          '썸네일 단독 교체 워커가 시작되었습니다. (약 40~60초 후 YouTube에 반영됩니다)',
      );
      await handleSelectJob(selectedJob.id);
    } catch (err: unknown) {
      showAlert(
        'error',
        err instanceof Error
          ? err.message
          : '썸네일 교체 요청 중 오류가 발생했습니다.',
      );
    } finally {
      setReplacingThumbnailId(null);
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
      {/* 상단 생성 폼 (Compact) */}
      <div className="bg-surface p-3.5 rounded-[10px] border border-primary-cyan/30 shrink-0">
        <div className="flex flex-wrap justify-between items-center gap-2 mb-2.5">
          <div className="flex items-center gap-2 flex-wrap">
            <h4 className="text-[0.9rem] text-primary-cyan m-0 font-bold">
              AI YouTube 숏츠 생성기
            </h4>
            <span className="text-[0.72rem] text-dim">
              원하는 회차·슬롯을 선택해 즉시 생성 후 타임라인에서 편집·업로드
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleToggleWeeklyIntro}
              disabled={updatingIntroSetting}
              className={`px-2.5 py-1 rounded-full text-[0.7rem] font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                weeklyIntroEnabled
                  ? 'bg-amber-500/20 text-amber-200 border-amber-400/50 hover:bg-amber-500/30'
                  : 'bg-emerald-500/15 text-emerald-300 border-emerald-400/40 hover:bg-emerald-500/25'
              }`}
              title="신규 생성되는 모든 숏츠 영상의 0~2초 편성표 인트로 삽입 여부를 런타임 제어합니다."
            >
              {updatingIntroSetting
                ? '저장 중...'
                : weeklyIntroEnabled
                  ? '편성표 인트로: ON (2초)'
                  : '편성표 인트로: OFF (0.0초 훅)'}
            </button>
            {latestDrawnEpisode && (
              <span className="text-[0.7rem] bg-primary-cyan/10 text-primary-cyan border border-primary-cyan/30 px-2.5 py-0.5 rounded-full font-semibold whitespace-nowrap">
                최신 추첨: 제 {latestDrawnEpisode}회 · 다음: 제{' '}
                {latestDrawnEpisode + 1}회
              </span>
            )}
          </div>
        </div>

        <form onSubmit={handleGenerateShorts} className="flex flex-col gap-2.5">
          {(() => {
            const WEEKDAY_SLOTS: Array<{
              dayKey: string;
              dayLabel: string;
              slots: Array<{ value: ShortsDayType; label: string }>;
            }> = [
              {
                dayKey: 'MON',
                dayLabel: '월요일',
                slots: [
                  { value: 'MON_TRIVIA', label: '07:00 · 국내로또 퀴즈' },
                  {
                    value: 'MON_EVENING_TREND',
                    label: '18:00 · 주간 번호 시그널',
                  },
                ],
              },
              {
                dayKey: 'TUE',
                dayLabel: '화요일',
                slots: [
                  { value: 'TUE_TRIVIA', label: '07:00 · 수학 퀴즈' },
                  {
                    value: 'TUE_EVENING_BACKTEST',
                    label: '18:00 · 극한 조합 백테스트',
                  },
                ],
              },
              {
                dayKey: 'WED',
                dayLabel: '수요일',
                slots: [
                  { value: 'WED_TRIVIA', label: '07:00 · 해외로또 퀴즈' },
                  {
                    value: 'WED_EVENING_ANOMALY',
                    label: '18:00 · 정량 이상 감지 리포트',
                  },
                ],
              },
              {
                dayKey: 'THU',
                dayLabel: '목요일',
                slots: [
                  { value: 'THU_TRIVIA', label: '07:00 · 과학 퀴즈' },
                  {
                    value: 'THU_EVENING_SIGNAL',
                    label: '18:00 · AI 알고리즘 예고',
                  },
                ],
              },
              {
                dayKey: 'FRI',
                dayLabel: '금요일',
                slots: [
                  { value: 'FRI_RECOMMEND', label: '07:00 · AI 5조합 추천' },
                  {
                    value: 'FRI_PREMIUM_ANALYSIS',
                    label: '18:00 · 게임 E PREMIUM 해부',
                  },
                ],
              },
              {
                dayKey: 'SAT',
                dayLabel: '토요일',
                slots: [
                  {
                    value: 'SAT_WEATHER',
                    label: '12:00 · 날씨 비교 & AI 원픽 대결',
                  },
                  {
                    value: 'SAT_USER_WINNERS',
                    label: '22:00 · 이용자 당첨 리포트',
                  },
                ],
              },
              {
                dayKey: 'SUN',
                dayLabel: '일요일',
                slots: [
                  {
                    value: 'SUN_REVIEW',
                    label: '12:00 · 추천 적중 복기 & 당첨번호 분석',
                  },
                  {
                    value: 'SUN_WINNING_PREMIUM',
                    label: '20:00 · 1등 번호 PREMIUM 역해부',
                  },
                ],
              },
            ];

            const currentDayEntry =
              WEEKDAY_SLOTS.find((d) =>
                d.slots.some((s) => s.value === selectedDayType),
              ) || WEEKDAY_SLOTS[4];
            const currentSlotIdx = Math.max(
              0,
              currentDayEntry.slots.findIndex(
                (s) => s.value === selectedDayType,
              ),
            );

            return (
              <div className="flex flex-wrap items-center gap-2">
                <CustomSelect
                  value={currentDayEntry.dayKey}
                  onChange={(nextDayKey) => {
                    const targetDay = WEEKDAY_SLOTS.find(
                      (d) => d.dayKey === nextDayKey,
                    );
                    if (targetDay) {
                      const nextSlot =
                        targetDay.slots[currentSlotIdx] || targetDay.slots[0];
                      setSelectedDayType(nextSlot.value);
                    }
                  }}
                  options={WEEKDAY_SLOTS.map((d) => ({
                    value: d.dayKey,
                    label: d.dayLabel,
                  }))}
                  minWidth={100}
                  buttonClassName="!h-9 !py-0 !px-3 !text-xs !rounded-lg"
                />

                <CustomSelect
                  value={selectedDayType}
                  onChange={(val) => setSelectedDayType(val as ShortsDayType)}
                  options={currentDayEntry.slots}
                  minWidth={240}
                  buttonClassName="!h-9 !py-0 !px-3 !text-xs !rounded-lg"
                />

                <input
                  type="number"
                  min="1"
                  className="h-9 w-[200px] px-3 rounded-lg bg-card border border-glass-border text-xs text-main outline-none focus:border-primary-cyan transition-colors"
                  placeholder={
                    defaultTargetEpisode
                      ? `대상 회차 (기본 제 ${defaultTargetEpisode}회)`
                      : '대상 회차 (미입력 시 자동)'
                  }
                  value={episodeInput}
                  onChange={(e) => setEpisodeInput(e.target.value)}
                  disabled={generating}
                />

                <label className="flex items-center gap-1.5 text-xs text-muted cursor-pointer select-none whitespace-nowrap">
                  <input
                    type="checkbox"
                    checked={forceGenerate}
                    onChange={(e) => setForceGenerate(e.target.checked)}
                    disabled={generating}
                    className="accent-primary-cyan cursor-pointer"
                  />
                  강제 재생성
                </label>

                <button
                  type="submit"
                  disabled={generating}
                  className="ml-auto h-9 px-4 text-xs bg-primary-cyan text-white border-none font-bold rounded-lg cursor-pointer hover:opacity-90 disabled:opacity-50 whitespace-nowrap shrink-0"
                >
                  {generating
                    ? 'Gemini 대본 + Google TTS 합성 중...'
                    : 'AI 숏츠 즉시 생성'}
                </button>
              </div>
            );
          })()}

          {/* 선택된 슬롯 설명 1줄 요약 */}
          <div className="px-3 py-1.5 rounded-lg bg-primary-cyan/5 border border-primary-cyan/20 text-[11px] text-dim flex flex-wrap items-center gap-1.5">
            <span className="font-bold text-primary-cyan shrink-0">
              [{DAY_TYPE_LABELS[selectedDayType].label}]
            </span>
            <span>{DAY_TYPE_LABELS[selectedDayType].desc}</span>
          </div>
        </form>
      </div>

      {/* 에피소드 목록 (풀폭) */}
      <div className="bg-surface p-3.5 rounded-[10px] border border-glass-border">
        <div className="flex flex-wrap justify-between items-center gap-2 mb-2.5">
          <h5 className="text-[0.88rem] font-bold text-main m-0">
            생성된 YouTube 숏츠 에피소드 ({filteredJobs.length} / {jobs.length}
            건)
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
                        dispatchingId === job.id || job.status === 'RENDERING'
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

      {/* 메인 프리뷰 스테이지: 썸네일 미리보기 + 9:16 실시간 영상 프리뷰 중심 */}
      <div className="bg-surface p-4 rounded-[10px] border border-glass-border flex flex-col gap-4">
        {loadingDetail ? (
          <div className="py-16 text-center text-xs text-dim">
            프리뷰 매니페스트 로딩 중...
          </div>
        ) : selectedJob && editManifest ? (
          <>
            {/* 상단 에피소드 요약 & 모달 편집 / 업로드 액션 바 */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 mb-1">
                  <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-200">
                    제 {selectedJob.episode}회
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                      DAY_TYPE_LABELS[selectedJob.dayType]?.badgeClass || ''
                    }`}
                  >
                    {DAY_TYPE_LABELS[selectedJob.dayType]?.label ||
                      selectedJob.dayType}
                  </span>
                  <span
                    className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                      (
                        STATUS_LABELS[selectedJob.status] ||
                        STATUS_LABELS.READY_FOR_REVIEW
                      ).className
                    }`}
                  >
                    {
                      (
                        STATUS_LABELS[selectedJob.status] ||
                        STATUS_LABELS.READY_FOR_REVIEW
                      ).text
                    }
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">
                    총 {(editManifest.totalFrames / 30).toFixed(1)}초 (
                    {editManifest.totalFrames}f)
                  </span>
                </div>
                <div className="text-sm font-bold text-white truncate">
                  {editTitle || selectedJob.title}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setEditorModalTab('META_THUMBNAIL')}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 text-cyan-300 border border-cyan-500/40 hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                >
                  제목 · 썸네일 편집
                </button>
                <button
                  type="button"
                  onClick={() => setEditorModalTab('SCRIPT_SCENES')}
                  className="px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-800 text-indigo-300 border border-indigo-500/40 hover:bg-slate-700 cursor-pointer whitespace-nowrap"
                >
                  대본 · 씬 · 카드 편집
                </button>
                {selectedJob.youtubeVideoId ? (
                  <button
                    type="button"
                    disabled={
                      replacingThumbnailId === selectedJob.id ||
                      editManifest.thumbnailSync?.status === 'SYNCING'
                    }
                    onClick={handleReplaceThumbnail}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-gradient-to-r from-cyan-500 to-blue-600 text-white border-none hover:brightness-110 disabled:opacity-50 cursor-pointer shadow whitespace-nowrap"
                  >
                    {replacingThumbnailId === selectedJob.id ||
                    editManifest.thumbnailSync?.status === 'SYNCING'
                      ? '썸네일 교체 중...'
                      : '이 썸네일로 YouTube 즉시 교체'}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={dispatchingId === selectedJob.id}
                    onClick={() => handleDispatchUpload(selectedJob.id)}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-bold bg-primary-purple text-white border-none cursor-pointer hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
                  >
                    {dispatchingId === selectedJob.id
                      ? '워커 호출 중...'
                      : '검수 승인 & YouTube 업로드 실행'}
                  </button>
                )}
              </div>
            </div>

            {/* 2단 메인 프리뷰: 좌측 커스텀 썸네일 / 우측 9:16 실시간 영상 플레이어 */}
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              {/* 좌측 (6칸): 커스텀 썸네일 미리보기 */}
              <div className="xl:col-span-6 p-4 rounded-xl bg-slate-900/65 border border-cyan-500/25 flex flex-col items-center gap-3">
                <div className="w-full flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-cyan-300">
                      커스텀 썸네일 미리보기 (1080×1920)
                    </div>
                    <div className="text-[11px] text-slate-400">
                      실제 YouTube에 업로드될 전용 썸네일과 모바일 피드 가독성
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {editManifest.thumbnailSync && (
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                          editManifest.thumbnailSync.status === 'APPLIED'
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                            : editManifest.thumbnailSync.status === 'SYNCING'
                              ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                              : editManifest.thumbnailSync.status === 'FAILED'
                                ? 'bg-rose-500/20 text-rose-300 border-rose-400/40'
                                : 'bg-slate-800 text-slate-300 border-slate-700'
                        }`}
                      >
                        썸네일: {editManifest.thumbnailSync.status}
                      </span>
                    )}
                    {editManifest.thumbnailSync?.status === 'SYNCING' && (
                      <button
                        type="button"
                        onClick={() => handleSelectJob(selectedJob.id)}
                        className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-800 text-amber-300 border border-amber-400/40 hover:bg-slate-700 cursor-pointer"
                      >
                        새로고침
                      </button>
                    )}
                  </div>
                </div>

                {editManifest.thumbnailSync?.status === 'FAILED' &&
                  editManifest.thumbnailSync.error && (
                    <div className="w-full text-[11px] text-rose-300 bg-rose-950/50 border border-rose-500/40 rounded px-2.5 py-1.5">
                      최근 썸네일 교체 오류: {editManifest.thumbnailSync.error}
                    </div>
                  )}

                <div className="flex flex-wrap items-end justify-center gap-4 py-1">
                  <div className="flex flex-col items-center gap-1.5">
                    <span className="text-[10px] text-slate-400 font-semibold">
                      표준 미리보기 (270×480)
                    </span>
                    <div
                      className="rounded-xl overflow-hidden border border-cyan-400/40 shadow-xl bg-slate-950"
                      style={{ width: 270, height: 480, position: 'relative' }}
                    >
                      <div
                        style={{
                          width: 1080,
                          height: 1920,
                          transform: 'scale(0.25)',
                          transformOrigin: 'top left',
                          pointerEvents: 'none',
                        }}
                      >
                        <ShortsThumbnailCanvas
                          manifest={editManifest}
                          titleOverride={editTitle}
                          thumbnailOverride={editThumbnail}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col items-center gap-1.5">
                    <span className="text-[10px] text-amber-300 font-semibold">
                      모바일 피드 크기 (160px)
                    </span>
                    <div
                      className="rounded-lg overflow-hidden border border-amber-400/40 shadow-md bg-slate-950"
                      style={{ width: 160, height: 284, position: 'relative' }}
                    >
                      <div
                        style={{
                          width: 1080,
                          height: 1920,
                          transform: 'scale(0.14815)',
                          transformOrigin: 'top left',
                          pointerEvents: 'none',
                        }}
                      >
                        <ShortsThumbnailCanvas
                          manifest={editManifest}
                          titleOverride={editTitle}
                          thumbnailOverride={editThumbnail}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* 우측 (6칸): 9:16 실시간 영상 프리뷰 플레이어 */}
              <div className="xl:col-span-6 p-4 rounded-xl bg-slate-900/65 border border-slate-800 flex flex-col items-center gap-3">
                <div className="w-full flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-indigo-300">
                      9:16 실시간 영상 프리뷰
                    </div>
                    <div className="text-[11px] text-slate-400">
                      TTS 음성 · 자막 · 씬 전환을 실시간으로 재생 확인
                    </div>
                  </div>
                </div>
                <HacttoShortsPlayer
                  manifest={editManifest}
                  scale={0.31}
                  seekSignal={seekSignal}
                />
              </div>
            </div>
          </>
        ) : (
          <p className="text-xs text-dim text-center py-14 m-0">
            위 목록에서 에피소드를 선택하거나 새로 생성하면
            <br />
            여기에 커스텀 썸네일과 9:16 실시간 영상 프리뷰가 표시됩니다.
          </p>
        )}
      </div>

      {/* 편집 모달: 제목/설명/썸네일 문구 & 대본/씬/화면 카드 */}
      {editorModalTab && selectedJob && editManifest && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={handleCloseEditorModal}
        >
          <div
            className="w-full max-w-5xl h-[90vh] max-h-[90vh] bg-slate-950 border border-cyan-500/40 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* 모달 헤더 + 탭 */}
            <div className="px-5 py-3.5 border-b border-slate-800 bg-slate-900/80 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <h5 className="text-sm font-bold text-white m-0">
                  제 {selectedJob.episode}회 숏츠 편집
                </h5>
                <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setEditorModalTab('META_THUMBNAIL')}
                    className={`px-3 py-1 rounded-md text-xs font-bold border-none cursor-pointer transition ${
                      editorModalTab === 'META_THUMBNAIL'
                        ? 'bg-cyan-500/20 text-cyan-300'
                        : 'bg-transparent text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    제목 · 설명 · 썸네일 문구
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditorModalTab('SCRIPT_SCENES')}
                    className={`px-3 py-1 rounded-md text-xs font-bold border-none cursor-pointer transition ${
                      editorModalTab === 'SCRIPT_SCENES'
                        ? 'bg-indigo-500/20 text-indigo-300'
                        : 'bg-transparent text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    대본 · 씬(Frame) · 화면 카드 · 보이스
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseEditorModal}
                className="w-8 h-8 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700 flex items-center justify-center cursor-pointer text-sm font-bold"
                aria-label="편집 모달 닫기"
              >
                ✕
              </button>
            </div>

            {/* 모달 본문 */}
            <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
              {editorModalTab === 'META_THUMBNAIL' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                  {/* 좌측: 실시간 썸네일 미리보기 */}
                  <div className="lg:col-span-5 flex flex-col items-center gap-3 p-3.5 rounded-xl bg-slate-900/70 border border-slate-800">
                    <div className="text-xs font-bold text-cyan-300 self-start">
                      실시간 썸네일 미리보기
                    </div>
                    <div className="flex flex-wrap items-end justify-center gap-3">
                      <div className="flex flex-col items-center gap-1">
                        <span className="text-[10px] text-slate-400 font-semibold">
                          표준 (216×384)
                        </span>
                        <div
                          className="rounded-lg overflow-hidden border border-cyan-400/40 shadow-lg bg-slate-950"
                          style={{
                            width: 216,
                            height: 384,
                            position: 'relative',
                          }}
                        >
                          <div
                            style={{
                              width: 1080,
                              height: 1920,
                              transform: 'scale(0.2)',
                              transformOrigin: 'top left',
                              pointerEvents: 'none',
                            }}
                          >
                            <ShortsThumbnailCanvas
                              manifest={editManifest}
                              titleOverride={editTitle}
                              thumbnailOverride={editThumbnail}
                            />
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col items-center gap-1">
                        <span className="text-[10px] text-amber-300 font-semibold">
                          모바일 (140px)
                        </span>
                        <div
                          className="rounded-lg overflow-hidden border border-amber-400/40 shadow-md bg-slate-950"
                          style={{
                            width: 140,
                            height: 249,
                            position: 'relative',
                          }}
                        >
                          <div
                            style={{
                              width: 1080,
                              height: 1920,
                              transform: 'scale(0.12963)',
                              transformOrigin: 'top left',
                              pointerEvents: 'none',
                            }}
                          >
                            <ShortsThumbnailCanvas
                              manifest={editManifest}
                              titleOverride={editTitle}
                              thumbnailOverride={editThumbnail}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 우측: 제목 / 설명 / 썸네일 Override 폼 */}
                  <div className="lg:col-span-7 flex flex-col gap-3">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs text-slate-300 font-bold">
                        YouTube 숏츠 제목
                      </label>
                      <input
                        type="text"
                        className="input-glow h-9 text-xs px-3 w-full"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                      />
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs text-slate-300 font-bold">
                        YouTube 설명란 (hactto.com 링크 및 법적 면책 조항 자동
                        포함)
                      </label>
                      <textarea
                        className="input-glow min-h-[76px] text-xs p-2.5 resize-y w-full"
                        value={editDescription}
                        onChange={(e) => setEditDescription(e.target.value)}
                      />
                    </div>

                    <div className="p-3.5 rounded-xl bg-slate-900/70 border border-cyan-500/25 flex flex-col gap-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-cyan-300">
                          썸네일 문구 커스터마이징 (비워두면 제목에서 자동 생성)
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditThumbnail({})}
                          className="px-2.5 py-1 rounded-md text-[11px] font-semibold bg-slate-800 text-slate-300 border border-slate-700 hover:bg-slate-700 cursor-pointer"
                        >
                          제목 기준 자동 초기화
                        </button>
                      </div>

                      <div>
                        <label className="text-[11px] text-slate-400">
                          썸네일 헤드라인 직접 지정 (엔터로 2~3줄 조절)
                        </label>
                        <textarea
                          className="input-glow min-h-[58px] text-xs p-2.5 w-full resize-y mt-1"
                          placeholder="예: 1215회 1등 번호 (엔터로 줄바꿈)"
                          value={editThumbnail.headline || ''}
                          onChange={(e) =>
                            setEditThumbnail((prev) => ({
                              ...prev,
                              headline: e.target.value,
                            }))
                          }
                        />
                      </div>

                      <div className="flex flex-col gap-2 p-2.5 rounded-lg bg-slate-900/70 border border-slate-700/70">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-[11px] font-semibold text-slate-300">
                            멀티 하이라이트 키워드 (최대 4개 · 권장 2~3개)
                          </label>
                          <div className="flex items-center gap-1.5">
                            {SHORTS_HIGHLIGHT_COLOR_PRESETS.map((preset) => (
                              <button
                                key={preset.id}
                                type="button"
                                onClick={() => setNewHighlightColor(preset.id)}
                                title={preset.label}
                                className={`w-4 h-4 rounded-full border-2 cursor-pointer transition-transform ${
                                  newHighlightColor === preset.id
                                    ? 'border-white scale-115'
                                    : 'border-slate-700 opacity-75 hover:opacity-100'
                                }`}
                                style={{ backgroundColor: preset.hex }}
                              />
                            ))}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <input
                            type="text"
                            className="input-glow h-8 text-xs px-2.5 flex-1"
                            placeholder="강조할 단어 입력 (예: 12.5%, 4주째)"
                            value={newHighlightKeyword}
                            onChange={(e) =>
                              setNewHighlightKeyword(e.target.value)
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                const kw = newHighlightKeyword.trim();
                                if (!kw) return;
                                setEditThumbnail((prev) => {
                                  const existing = prev.highlights || [];
                                  if (
                                    existing.length >= 4 ||
                                    existing.some(
                                      (h) =>
                                        h.keyword.toLowerCase() ===
                                        kw.toLowerCase(),
                                    )
                                  ) {
                                    return prev;
                                  }
                                  const next = [
                                    ...existing,
                                    { keyword: kw, color: newHighlightColor },
                                  ];
                                  return {
                                    ...prev,
                                    highlights: next,
                                    highlightKeyword: next[0].keyword,
                                  };
                                });
                                setNewHighlightKeyword('');
                              }
                            }}
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const kw = newHighlightKeyword.trim();
                              if (!kw) return;
                              setEditThumbnail((prev) => {
                                const existing = prev.highlights || [];
                                if (
                                  existing.length >= 4 ||
                                  existing.some(
                                    (h) =>
                                      h.keyword.toLowerCase() ===
                                      kw.toLowerCase(),
                                  )
                                ) {
                                  return prev;
                                }
                                const next = [
                                  ...existing,
                                  { keyword: kw, color: newHighlightColor },
                                ];
                                return {
                                  ...prev,
                                  highlights: next,
                                  highlightKeyword: next[0].keyword,
                                };
                              });
                              setNewHighlightKeyword('');
                            }}
                            disabled={
                              (editThumbnail.highlights || []).length >= 4
                            }
                            className="px-2.5 h-8 rounded-md text-[11px] font-bold bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 hover:bg-cyan-500/30 disabled:opacity-40 cursor-pointer whitespace-nowrap"
                          >
                            + 추가
                          </button>
                        </div>

                        {(editThumbnail.highlights || []).length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {(editThumbnail.highlights || []).map(
                              (item, idx) => {
                                const swatch =
                                  SHORTS_HIGHLIGHT_COLOR_PRESETS.find(
                                    (p) => p.id === item.color,
                                  ) || SHORTS_HIGHLIGHT_COLOR_PRESETS[0];
                                return (
                                  <span
                                    key={`${item.keyword}-${idx}`}
                                    className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-800 border border-slate-600"
                                    style={{ color: swatch.hex }}
                                  >
                                    <span
                                      className="w-2.5 h-2.5 rounded-full shrink-0"
                                      style={{ backgroundColor: swatch.hex }}
                                    />
                                    {item.keyword}
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setEditThumbnail((prev) => {
                                          const next = (
                                            prev.highlights || []
                                          ).filter((_, i) => i !== idx);
                                          return {
                                            ...prev,
                                            highlights: next,
                                            highlightKeyword:
                                              next[0]?.keyword || '',
                                          };
                                        })
                                      }
                                      className="text-slate-400 hover:text-white cursor-pointer ml-0.5"
                                    >
                                      ×
                                    </button>
                                  </span>
                                );
                              },
                            )}
                          </div>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="text-[11px] text-slate-400">
                            단일 강조 키워드 (하위 호환 폴백)
                          </label>
                          <input
                            type="text"
                            className="input-glow h-8 text-xs px-2.5 w-full mt-1"
                            placeholder="예: 1등, 814만, O/X"
                            value={editThumbnail.highlightKeyword || ''}
                            onChange={(e) =>
                              setEditThumbnail((prev) => ({
                                ...prev,
                                highlightKeyword: e.target.value,
                              }))
                            }
                          />
                        </div>

                        <div>
                          <label className="text-[11px] text-slate-400">
                            상단 호기심 배지
                          </label>
                          <input
                            type="text"
                            className="input-glow h-8 text-xs px-2.5 w-full mt-1"
                            placeholder="예: 충격 팩트체크"
                            value={editThumbnail.topBadge || ''}
                            onChange={(e) =>
                              setEditThumbnail((prev) => ({
                                ...prev,
                                topBadge: e.target.value,
                              }))
                            }
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[11px] text-slate-400">
                          하단 서브 문구
                        </label>
                        <input
                          type="text"
                          className="input-glow h-8 text-xs px-2.5 w-full mt-1"
                          placeholder="예: 정답은 영상 끝에서 공개됩니다"
                          value={editThumbnail.subCaption || ''}
                          onChange={(e) =>
                            setEditThumbnail((prev) => ({
                              ...prev,
                              subCaption: e.target.value,
                            }))
                          }
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {editorModalTab === 'SCRIPT_SCENES' && (
                <div className="flex flex-col gap-3">
                  {/* 2. 화면 중앙 카드 텍스트(Visual Data) 직접 편집 — 월/화/수/목 퀴즈 */}
                  {isTriviaDayType(editManifest.dayType) &&
                    editManifest.trivia && (
                      <div className="p-3 rounded-lg bg-indigo-950/35 border border-indigo-500/30 flex flex-col gap-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs font-bold text-indigo-300">
                            화면 중앙 퀴즈 & 해설 카드 텍스트 편집 (Dual-Write
                            실시간 반영)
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
                            {(editManifest.trivia.options || []).map(
                              (opt, oIdx) => (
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
                              ),
                            )}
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
                                      .filter(
                                        (n) => !isNaN(n) && n >= 1 && n <= 45,
                                      )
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
                                {
                                  editManifest.weather.todayWeather
                                    .conditionLabel
                                }
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-300 font-mono">
                              최저{' '}
                              {editManifest.weather.todayWeather.minTemp.toFixed(
                                1,
                              )}
                              °C · 최고{' '}
                              {editManifest.weather.todayWeather.maxTemp.toFixed(
                                1,
                              )}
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
                                {
                                  editManifest.weather.matchedWeather
                                    .conditionLabel
                                }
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
                          {editManifest.weather.overlappingNumbers.length >
                          0 ? (
                            <span className="text-amber-300 font-mono">
                              ✨{' '}
                              {editManifest.weather.overlappingNumbers.join(
                                ', ',
                              )}
                              번 (
                              {editManifest.weather.overlappingNumbers.length}개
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
                  <div className="flex flex-col gap-2">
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
                            savingEdits ||
                            selectedJob.status !== 'READY_FOR_REVIEW'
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

                    <label
                      className={`flex items-center gap-1.5 text-xs ${
                        selectedJob.status !== 'READY_FOR_REVIEW'
                          ? 'text-slate-500 cursor-not-allowed'
                          : 'text-slate-300 cursor-pointer'
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={regenerateTtsOnSave}
                        disabled={
                          savingEdits ||
                          selectedJob.status !== 'READY_FOR_REVIEW'
                        }
                        onChange={(e) =>
                          setRegenerateTtsOnSave(e.target.checked)
                        }
                        className="accent-primary-cyan disabled:opacity-50"
                      />
                      성우 대사 변경 시 Google TTS 음성 다시 합성 (변경된 씬만
                      재합성)
                    </label>
                    {selectedJob.status !== 'READY_FOR_REVIEW' && (
                      <p className="text-[11px] text-slate-400">
                        검수 대기(READY_FOR_REVIEW) 상태에서만 보이스 변경·TTS
                        재합성·씬 수정이 가능합니다. 제목·설명·썸네일 문구는
                        저장할 수 있습니다.
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* 모달 하단 고정 푸터 */}
            <div className="px-5 py-3 border-t border-slate-800 bg-slate-900/80 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={handleCloseEditorModal}
                className="px-3.5 py-1.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-bold border border-slate-700 cursor-pointer hover:bg-slate-700"
              >
                닫기
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={savingEdits}
                  onClick={handleSaveEdits}
                  className="px-4 py-1.5 rounded-lg bg-primary-cyan text-white text-xs font-bold border-none cursor-pointer hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
                >
                  {savingEdits ? '저장 중...' : '수정사항 저장'}
                </button>
                {selectedJob.youtubeVideoId ? (
                  <button
                    type="button"
                    disabled={
                      replacingThumbnailId === selectedJob.id ||
                      editManifest.thumbnailSync?.status === 'SYNCING'
                    }
                    onClick={handleReplaceThumbnail}
                    className="px-4 py-1.5 rounded-lg bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-xs font-bold border-none cursor-pointer hover:brightness-110 disabled:opacity-50 whitespace-nowrap shadow"
                  >
                    {replacingThumbnailId === selectedJob.id ||
                    editManifest.thumbnailSync?.status === 'SYNCING'
                      ? '썸네일 교체 중...'
                      : '이 썸네일로 YouTube 즉시 교체'}
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={dispatchingId === selectedJob.id}
                    onClick={() => handleDispatchUpload(selectedJob.id)}
                    className="px-4 py-1.5 rounded-lg bg-primary-purple text-white text-xs font-bold border-none cursor-pointer hover:opacity-90 disabled:opacity-50 whitespace-nowrap"
                  >
                    {dispatchingId === selectedJob.id
                      ? '워커 호출 중...'
                      : '검수 승인 & YouTube 업로드 실행'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
