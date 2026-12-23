/* eslint-disable */
import React, {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import { useAuth, authFetch } from '../../context/AuthContext';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { SEO } from '../../components/SEO';
import { useApp } from '../../context/AppContext';
import { API_BASE_URL } from '../../utils';
import { UserProfileModal } from '../../components/UserProfileModal';
import { AiBadge } from '../../components/AiBadge';
import { AiKnowhowMetaCard } from '../../components/AiKnowhowMetaCard';
import { AiQuantReportView } from '../../components/AiQuantReportView';
import { parseAiPostMetadata } from '../../types/aiPostMetadata';
import type { ArchiveItemSummary } from '../../types/archive';
import type {
  BoardArchivePreview,
  BoardCategoryFilter,
  BoardContentFormat,
  BoardHighlightsData,
  BoardSort,
  BoardViewMode,
  PostArchiveLinkItem,
} from '../../types/board';
import { ArchiveLinkPickerModal } from '../../components/Board/ArchiveLinkPickerModal';
import { PostArchiveLinkCard } from '../../components/Board/PostArchiveLinkCard';
import BoardContentViewer from '../../components/Board/BoardContentViewer';
import { plainTextToBoardHtml } from '../../components/Board/boardSanitizer';
import { LottoBall } from '../../components/LottoBall';
import { BoardToolbar } from '../../components/Board/BoardToolbar';
import { BoardPostRow } from '../../components/Board/BoardPostRow';
import { BoardWinningGalleryCard } from '../../components/Board/BoardWinningGalleryCard';
import { BoardSidebar } from '../../components/Board/BoardSidebar';
import { BoardPagination } from '../../components/Board/BoardPagination';
import { ArchiveBoxIcon } from '../../components/Archive/ArchiveIcons';
import { AdSenseBanner } from '../../components/AdSenseBanner';
import {
  EquippedBadgeChip,
  EquippedBadgeIconOnly,
} from '../../components/Workspace/BadgeEmblem';
import { EQUIPPED_BADGE_CHANGED_EVENT } from '../../services/workspaceApi';

const BoardRichEditor = React.lazy(
  () => import('../../components/Board/BoardRichEditor'),
);

interface PostComment {
  id: number;
  postId: number;
  userId: string;
  content: string;
  createdAt: string;
  user?: {
    id?: string;
    nickname?: string | null;
    avatarUrl?: string | null;
    equippedBadgeKey?: string | null;
  };
  _count?: { likes: number };
  isLiked?: boolean;
  isAdmin?: boolean;
  replies?: PostComment[];
  parentId?: number | null;
}

interface Post {
  id: number;
  userId: string;
  category: 'FREE' | 'KNOWHOW' | 'WINNING';
  title: string;
  content: string;
  contentFormat?: BoardContentFormat;
  imageUrl: string | null;
  originalFileName?: string | null;
  lottoRank?: number;
  lottoRound?: number;
  verificationType?: 'QR' | 'ONLINE_OCR' | null;
  winningLines?: {
    numbers: number[];
    rank: number;
    matchedNumbers: number[];
    bonusMatched: boolean;
  }[];
  viewCount?: number;
  createdAt: string;
  user?: {
    id?: string;
    nickname?: string | null;
    avatarUrl?: string | null;
    equippedBadgeKey?: string | null;
  };
  _count?: { likes: number; comments: number; archiveLinks?: number };
  isLiked?: boolean;
  isAdmin?: boolean;
  isAi?: boolean;
  aiPostType?: 'WEEKLY_KNOWHOW' | 'QUANT_ANALYSIS' | null;
  aiMetadata?: string | null;
  comments?: PostComment[];
  archiveLinks?: PostArchiveLinkItem[];
  archivePreview?: BoardArchivePreview | null;
  attachments?: {
    id: number;
    imageUrl: string;
    originalFileName?: string | null;
  }[];
}

const hasNonEmptyBoardContent = (html: string): boolean => {
  if (!html) return false;
  if (/<img\b[^>]*src=/i.test(html)) return true;
  const plain = html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .trim();
  return plain.length > 0;
};

const cleanMarkdownSyntax = (text: string) => {
  return text
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*\*([^*]*)$/gm, '$1')
    .replace(/__([^_]+)__/g, '$1')
    .replace(/^>\s*\[!(?:NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/gim, '')
    .replace(/^>\s?/gm, '')
    .replace(/^-{3,}\s*$/gm, '');
};

const renderHighlightedDeltaText = (text: string) => {
  const tokens = text.split(/(▲\([^)]+\)|▼\([^)]+\))/g);
  return tokens.map((tok, i) => {
    if (tok.startsWith('▲(')) {
      return (
        <span key={i} className="text-red-500 font-bold">
          {tok}
        </span>
      );
    }
    if (tok.startsWith('▼(')) {
      return (
        <span key={i} className="text-blue-500 font-bold">
          {tok}
        </span>
      );
    }
    return <React.Fragment key={i}>{tok}</React.Fragment>;
  });
};

const renderContentWithImages = (content: string, highlightDeltas = false) => {
  const parts = content.split(/(!\[[^\]]*\]\([^)]+\))/g);
  return parts.map((part, index) => {
    const match = part.match(/^!\[([^\]]*)\]\(([^)]+)\)$/);
    if (match) {
      return (
        <img
          key={index}
          src={match[2]}
          alt={match[1]}
          className="block max-w-full max-h-[400px] my-2 rounded-lg"
        />
      );
    }
    const cleaned = cleanMarkdownSyntax(part);
    return (
      <span key={index}>
        {highlightDeltas ? renderHighlightedDeltaText(cleaned) : cleaned}
      </span>
    );
  });
};

export function Board() {
  const { showAlert, isAdminMode, adminKey, subscription } = useApp();
  const isYearlySubscribed = Boolean(
    subscription &&
    (subscription.status === 'ACTIVE' ||
      (subscription.status === 'CANCELLED' &&
        subscription.endsAt &&
        new Date(subscription.endsAt) > new Date())) &&
    subscription.plan === 'YEARLY',
  );
  const { user } = useAuth();
  const userId = user?.id;
  const { isAuthenticated } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialCategoryParam = searchParams.get('category');
  const initialCategory: BoardCategoryFilter =
    initialCategoryParam === 'FREE' ||
    initialCategoryParam === 'KNOWHOW' ||
    initialCategoryParam === 'WINNING' ||
    initialCategoryParam === 'ALL'
      ? initialCategoryParam
      : 'ALL';
  const initialSortParam = searchParams.get('sort');
  const initialSort: BoardSort =
    initialSortParam === 'likes' || initialSortParam === 'views'
      ? initialSortParam
      : 'latest';
  const initialPage = Math.max(
    1,
    parseInt(searchParams.get('page') || '1', 10) || 1,
  );
  const initialViewParam = searchParams.get('view');
  const initialView: BoardViewMode =
    initialViewParam === 'gallery'
      ? 'gallery'
      : initialViewParam === 'list'
        ? 'list'
        : initialCategory === 'WINNING'
          ? 'gallery'
          : 'list';

  const [posts, setPosts] = useState<Post[]>([]);
  const [category, setCategory] =
    useState<BoardCategoryFilter>(initialCategory);
  const [aiOnly, setAiOnly] = useState<boolean>(
    searchParams.get('aiOnly') === 'true',
  );
  const [sort, setSort] = useState<BoardSort>(initialSort);
  const [page, setPage] = useState<number>(initialPage);
  const PAGE_LIMIT = 9;
  const [totalPosts, setTotalPosts] = useState<number>(0);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('hactto_board_sidebar_open');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const sidebarRef = useRef<HTMLDivElement | null>(null);
  const [lockedBoardHeight, setLockedBoardHeight] = useState<number | null>(
    null,
  );
  const toggleSidebar = useCallback(() => {
    setSidebarOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('hactto_board_sidebar_open', String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);
  const [viewMode, setViewMode] = useState<BoardViewMode>(initialView);
  const [highlights, setHighlights] = useState<BoardHighlightsData | null>(
    null,
  );
  const [highlightsLoading, setHighlightsLoading] = useState<boolean>(false);

  useEffect(() => {
    const wrapper = sidebarRef.current;
    const aside = wrapper?.firstElementChild as HTMLElement | null;
    if (!sidebarOpen || !aside) return;
    const measure = () => {
      const h = Math.round(aside.getBoundingClientRect().height);
      if (h > 0) setLockedBoardHeight(h);
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(aside);
    return () => ro.disconnect();
  }, [sidebarOpen, highlights]);
  const [rankFilter, setRankFilter] = useState<string>('');
  const [roundFilter, setRoundFilter] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSearchQuery, setActiveSearchQuery] = useState('');
  const [searchTarget, setSearchTarget] = useState('all');
  const [activeSearchTarget, setActiveSearchTarget] = useState('all');
  const [loading, setLoading] = useState(false);

  // Form states
  const [isWriting, setIsWriting] = useState(false);
  const [editingPostId, setEditingPostId] = useState<number | null>(null);

  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [existingAttachments, setExistingAttachments] = useState<
    { id: number; imageUrl: string; originalFileName?: string | null }[]
  >([]);
  const [isArchivePickerOpen, setIsArchivePickerOpen] = useState(false);
  const [selectedArchiveLinks, setSelectedArchiveLinks] = useState<
    PostArchiveLinkItem[]
  >([]);
  const [submitting, setSubmitting] = useState(false);

  // Lotto OCR states
  const [winningImageUrl, setWinningImageUrl] = useState('');
  const [lottoAnalyzing, setLottoAnalyzing] = useState(false);
  const [lottoRank, setLottoRank] = useState<number | null>(null);
  const [lottoRound, setLottoRound] = useState<number | null>(null);
  const [lottoIdentifier, setLottoIdentifier] = useState<string | null>(null);
  const [verificationType, setVerificationType] = useState<
    'QR' | 'ONLINE_OCR' | null
  >(null);
  const [lottoError, setLottoError] = useState<string | null>(null);
  const [previewImageUrl, setPreviewImageUrl] = useState<string>('');
  // Tracks original filename returned by upload API
  const [uploadedFilename, setUploadedFilename] = useState<string>('');

  // Dialog State
  const [confirmConfig, setConfirmConfig] = useState<{
    isOpen: boolean;
    message: string;
    onConfirm: () => void;
  } | null>(null);

  // Detail view state
  const [activePost, setActivePost] = useState<Post | null>(null);

  // Sync own equipped achievement badge live across board list, highlights, detail, and comments
  useEffect(() => {
    if (!userId) return;
    const patchComments = (
      comments: PostComment[] | undefined,
      nextBadgeKey: string | null,
    ): PostComment[] | undefined =>
      comments?.map((c) => ({
        ...c,
        user:
          c.userId === userId && !c.isAdmin && c.user
            ? { ...c.user, equippedBadgeKey: nextBadgeKey }
            : c.user,
        replies: patchComments(c.replies, nextBadgeKey),
      }));

    const patchSummaryList = <
      T extends {
        userId?: string;
        isAi?: boolean;
        isAdmin?: boolean;
        user?: {
          id?: string;
          nickname?: string | null;
          avatarUrl?: string | null;
          equippedBadgeKey?: string | null;
        };
      },
    >(
      list: T[],
      nextBadgeKey: string | null,
    ): T[] =>
      list.map((item) => {
        const isMine = item.userId === userId || item.user?.id === userId;
        if (!isMine || item.isAi || item.isAdmin || !item.user) return item;
        return {
          ...item,
          user: { ...item.user, equippedBadgeKey: nextBadgeKey },
        };
      });

    const handleBadgeChange = (event: Event) => {
      const nextBadgeKey = (event as CustomEvent<string | null>).detail ?? null;
      setPosts((prev) => patchSummaryList(prev, nextBadgeKey));
      setHighlights((prev) =>
        prev
          ? {
              ...prev,
              hotPosts: patchSummaryList(prev.hotPosts, nextBadgeKey),
              latestAiPosts: patchSummaryList(prev.latestAiPosts, nextBadgeKey),
              recentWinnings: patchSummaryList(
                prev.recentWinnings,
                nextBadgeKey,
              ),
            }
          : prev,
      );
      setActivePost((prev) => {
        if (!prev) return prev;
        const isMine = prev.userId === userId || prev.user?.id === userId;
        return {
          ...prev,
          user:
            isMine && !prev.isAi && !prev.isAdmin && prev.user
              ? { ...prev.user, equippedBadgeKey: nextBadgeKey }
              : prev.user,
          comments: patchComments(prev.comments, nextBadgeKey),
        };
      });
    };

    window.addEventListener(EQUIPPED_BADGE_CHANGED_EVENT, handleBadgeChange);
    return () => {
      window.removeEventListener(
        EQUIPPED_BADGE_CHANGED_EVENT,
        handleBadgeChange,
      );
    };
  }, [userId]);
  const [showAttachmentDropdown, setShowAttachmentDropdown] = useState(false);
  const [modalPreviewImage, setModalPreviewImage] = useState<string | null>(
    null,
  );
  const [showPostPreviewModal, setShowPostPreviewModal] = useState(false);
  const [showPdfNotice, setShowPdfNotice] = useState(false);

  useEffect(() => {
    if (modalPreviewImage && /\.pdf$/i.test(modalPreviewImage.split('?')[0])) {
      setShowPdfNotice(true);
      const timer = setTimeout(() => setShowPdfNotice(false), 2000);
      return () => clearTimeout(timer);
    } else {
      setShowPdfNotice(false);
    }
  }, [modalPreviewImage]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setModalPreviewImage(null);
        setShowPostPreviewModal(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // My posts filter state (synced with ?myPosts=true)
  const [myPostsOnly, setMyPostsOnly] = useState<boolean>(
    searchParams.get('myPosts') === 'true',
  );
  const [selectedPostIds, setSelectedPostIds] = useState<number[]>([]);

  // Report state
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportReason, setReportReason] = useState('');

  // Comment state
  const [commentContent, setCommentContent] = useState('');
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [replyContent, setReplyContent] = useState('');

  const [commentToReport, setCommentToReport] = useState<number | null>(null);
  const [commentReportReason, setCommentReportReason] = useState('');
  const [nicknameToReport, setNicknameToReport] = useState<{
    nickname: string;
    id: string | number;
    isComment: boolean;
  } | null>(null);
  const [nicknameReportReason, setNicknameReportReason] = useState('');

  const [userProfileUserId, setUserProfileUserId] = useState<string | null>(
    null,
  );
  const [nicknameMenuTarget, setNicknameMenuTarget] = useState<{
    nickname: string;
    id: string | number;
    userId: string;
    isComment: boolean;
    x: number;
    y: number;
  } | null>(null);

  const submitNicknameReport = async () => {
    if (!nicknameToReport) return;
    try {
      const res = await authFetch(`${API_BASE_URL}/user/nickname-report`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          targetNickname: nicknameToReport.nickname,
          reason: nicknameReportReason.trim() || undefined,
        }),
      });
      if (res.ok) {
        showAlert('success', '닉네임 신고가 접수되었습니다.');
      } else {
        const data = await res.json();
        showAlert('error', `신고 실패: ${data.message}`);
      }
    } catch (e) {
      console.error(e);
      showAlert('error', '신고 중 오류가 발생했습니다.');
    } finally {
      setNicknameToReport(null);
      setNicknameReportReason('');
    }
  };

  const fetchHighlights = useCallback(async () => {
    setHighlightsLoading(true);
    try {
      const res = await authFetch(`${API_BASE_URL}/user/board/highlights`, {});
      if (res.ok) {
        const data = await res.json();
        setHighlights(data.data || null);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setHighlightsLoading(false);
    }
  }, []);

  const fetchPosts = async (
    cat = category,
    s = sort,
    r = rankFilter,
    rd = roundFilter,
    q = activeSearchQuery,
    t = activeSearchTarget,
    p = page,
    ai = aiOnly,
    mine = myPostsOnly,
  ) => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        sort: s,
        page: String(p),
        limit: String(PAGE_LIMIT),
      });
      if (cat && cat !== 'ALL') {
        params.append('category', cat);
      }
      if (ai) {
        params.append('aiOnly', 'true');
      }
      if (mine) {
        params.append('myPosts', 'true');
      }
      if (cat === 'WINNING') {
        if (r) params.append('rank', r);
        if (rd) params.append('round', rd);
      }
      if (q) {
        params.append('query', q);
        params.append('target', t);
      }

      const res = await authFetch(
        `${API_BASE_URL}/user/board?${params.toString()}`,
        {},
      );
      if (res.status === 401 && mine) {
        setMyPostsOnly(false);
        updateUrlParams({ myPosts: null, page: null }, { replace: true });
        showAlert('error', '내 게시글을 보려면 로그인이 필요합니다.');
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setPosts(data.data || []);
        const serverTotal = data.meta?.total;
        if (typeof serverTotal === 'number') {
          setTotalPosts(serverTotal);
        } else if (
          !q &&
          !ai &&
          !mine &&
          !r &&
          !rd &&
          highlights?.categoryCounts
        ) {
          setTotalPosts(
            highlights.categoryCounts[cat] ?? (data.data?.length || 0),
          );
        } else {
          setTotalPosts(data.data?.length || 0);
        }
      }
    } catch (e) {
      console.error(e);
      showAlert('error', '게시글 목록을 불러오지 못했습니다.');
    } finally {
      setLoading(false);
    }
  };

  const updateUrlParams = useCallback(
    (
      updates: Record<string, string | null | undefined>,
      options?: { replace?: boolean },
    ) => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          for (const [k, v] of Object.entries(updates)) {
            if (v === null || v === undefined || v === '') {
              next.delete(k);
            } else {
              next.set(k, v);
            }
          }
          return next;
        },
        { replace: options?.replace ?? false },
      );
    },
    [setSearchParams],
  );

  const fetchPostDetail = async (id: number, syncUrl = true) => {
    try {
      const localUserId = userId || localStorage.getItem('userId');
      const url = localUserId
        ? `${API_BASE_URL}/user/board/${id}?userId=${localUserId}`
        : `${API_BASE_URL}/user/board/${id}`;
      const res = await authFetch(url);
      if (res.ok) {
        const data = await res.json();
        setActivePost(data.data);
        if (syncUrl) {
          updateUrlParams({ post: String(id) });
        }
        if (data.data && typeof data.data.viewCount === 'number') {
          setPosts((prev) =>
            prev.map((p) =>
              p.id === id ? { ...p, viewCount: data.data.viewCount } : p,
            ),
          );
        }
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchHighlights();
  }, [fetchHighlights]);

  useEffect(() => {
    const postParam = searchParams.get('post');
    if (postParam) {
      const parsedId = parseInt(postParam, 10);
      if (!Number.isNaN(parsedId) && activePost?.id !== parsedId) {
        fetchPostDetail(parsedId, false);
      }
    } else if (activePost) {
      setActivePost(null);
    }

    const myPostsParam = searchParams.get('myPosts') === 'true';
    if (myPostsParam !== myPostsOnly) {
      setMyPostsOnly(myPostsParam);
      setSelectedPostIds([]);
      setPage(1);
      if (myPostsParam) {
        setIsWriting(false);
        setEditingPostId(null);
      }
    }

    const catParam = searchParams.get('category');
    const resolvedCat: BoardCategoryFilter =
      catParam === 'FREE' ||
      catParam === 'KNOWHOW' ||
      catParam === 'WINNING' ||
      catParam === 'ALL'
        ? catParam
        : 'ALL';
    if (resolvedCat !== category) {
      setCategory(resolvedCat);
      if (resolvedCat === 'WINNING' && !searchParams.get('view')) {
        setViewMode('gallery');
      }
    }
  }, [searchParams]);

  useEffect(() => {
    fetchPosts(
      category,
      sort,
      rankFilter,
      roundFilter,
      activeSearchQuery,
      activeSearchTarget,
      page,
      aiOnly,
      myPostsOnly,
    );
  }, [
    category,
    sort,
    rankFilter,
    roundFilter,
    activeSearchQuery,
    activeSearchTarget,
    page,
    aiOnly,
    myPostsOnly,
  ]);

  const handleImageUpload = async (
    file: File,
  ): Promise<{ imageUrl: string; originalFilename: string }> => {
    const MAX_UPLOAD_SIZE = 10 * 1024 * 1024; // 10MB
    if (file.size > MAX_UPLOAD_SIZE) {
      throw new Error(
        `"${file.name}" 파일 용량이 너무 큽니다. (${(file.size / (1024 * 1024)).toFixed(1)}MB)\n10MB 이하의 이미지만 업로드할 수 있습니다.`,
      );
    }

    const formData = new FormData();
    formData.append('file', file);
    formData.append('filename', file.name);

    const res = await authFetch(`${API_BASE_URL}/user/board/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!res.ok) {
      if (res.status === 413) {
        throw new Error(
          '파일 용량이 서버 허용 한도(10MB)를 초과했습니다. 더 작은 이미지를 업로드해 주세요.',
        );
      }
      const err = await res.json().catch(() => ({}));
      throw new Error(err?.message || '이미지 업로드에 실패했습니다.');
    }
    const { data } = await res.json();

    const originalFilename: string = data.originalFilename || file.name;
    // Also update state for UI display (existing file row)
    setUploadedFilename(originalFilename);

    return { imageUrl: data.imageUrl, originalFilename };
  };

  const uploadEditorImage = useCallback(
    async (file: File): Promise<string | null> => {
      try {
        const { imageUrl } = await handleImageUpload(file);
        return imageUrl;
      } catch (err: any) {
        showAlert('error', err?.message || '이미지 업로드에 실패했습니다.');
        return null;
      }
    },
    [showAlert],
  );

  const selectedArchiveKeys = useMemo(
    () =>
      selectedArchiveLinks
        .filter((l) => l.itemId !== null)
        .map((l) => `${l.itemType}:${l.itemId}`),
    [selectedArchiveLinks],
  );

  const detachedArchiveCount = useMemo(
    () => selectedArchiveLinks.filter((l) => l.itemId === null).length,
    [selectedArchiveLinks],
  );

  const handleConfirmArchiveLinks = useCallback(
    (pickedItems: ArchiveItemSummary[]) => {
      setSelectedArchiveLinks((prev) => {
        const existingByKey = new Map<string, PostArchiveLinkItem>();
        const detached: PostArchiveLinkItem[] = [];
        for (const link of prev) {
          if (link.itemId === null) {
            detached.push(link);
          } else {
            existingByKey.set(`${link.itemType}:${link.itemId}`, link);
          }
        }
        const mapped: PostArchiveLinkItem[] = pickedItems.map((item) => {
          const existing = existingByKey.get(item.itemKey);
          if (existing) {
            return existing;
          }
          return {
            itemType: item.itemType,
            itemId: item.id,
            episode: item.episode,
            numbers: item.numbers,
            alias: item.alias,
            algorithmName: item.algorithm?.name ?? null,
            algorithmTier: item.algorithm?.tier ?? null,
            isPremium: item.isPremium,
            matchResult: item.matchResult,
          };
        });
        return [...detached, ...mapped].slice(0, 5);
      });
    },
    [],
  );

  const handleWinningImageSelect = async (file: File) => {
    const MAX_UPLOAD_SIZE = 10 * 1024 * 1024; // 10MB
    if (file.size > MAX_UPLOAD_SIZE) {
      showAlert(
        'error',
        `당첨 인증 사진 용량이 너무 큽니다. (${(file.size / (1024 * 1024)).toFixed(1)}MB)\n10MB 이하의 이미지만 업로드 가능합니다.`,
      );
      return;
    }
    setLottoAnalyzing(true);
    setLottoRank(null);
    setLottoRound(null);
    setLottoIdentifier(null);
    setLottoError(null);
    setWinningImageUrl('');
    const objectUrl = URL.createObjectURL(file);
    setPreviewImageUrl(objectUrl);
    try {
      const { imageUrl: uploadedUrl } = await handleImageUpload(file);
      setWinningImageUrl(uploadedUrl);

      const res = await authFetch(`${API_BASE_URL}/user/board/analyze-lotto`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ imageUrl: uploadedUrl }),
      });

      if (res.ok) {
        const data = await res.json();
        setLottoRank(data.data.rank);
        if (data.data.episode) setLottoRound(parseInt(data.data.episode, 10));
        if (data.data.lottoIdentifier)
          setLottoIdentifier(data.data.lottoIdentifier);
        setVerificationType(data.data.verificationType ?? 'QR');
        setWinningImageUrl(`${uploadedUrl}?t=${Date.now()}`); // Bypass cache to show blurred image
      } else {
        const errData = await res.json();
        setLottoError(errData.message || '당첨 판독에 실패했습니다.');
        setPreviewImageUrl('');
      }
    } catch (e) {
      setLottoError((e as Error).message || '오류가 발생했습니다.');
      setPreviewImageUrl('');
    } finally {
      setLottoAnalyzing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (editingPostId) {
      if (!title.trim() || !hasNonEmptyBoardContent(content)) {
        showAlert('error', '제목과 내용을 모두 입력해주세요.');
        return;
      }
      setSubmitting(true);
      try {
        let finalImageUrl = winningImageUrl;
        let finalOriginalFilename: string | null | undefined = undefined;
        let finalAttachments:
          | { imageUrl: string; originalFileName?: string | null }[]
          | undefined = undefined;

        if (category !== 'WINNING') {
          const uploadedFiles = await Promise.all(
            imageFiles.map((file) => handleImageUpload(file)),
          );
          const newAttachments = uploadedFiles.map((up) => ({
            imageUrl: up.imageUrl,
            originalFileName: up.originalFilename,
          }));

          finalAttachments = [
            ...existingAttachments.map((att) => ({
              imageUrl: att.imageUrl,
              originalFileName: att.originalFileName,
            })),
            ...newAttachments,
          ];
        }

        const keepArchiveLinkIds = selectedArchiveLinks
          .filter((l) => typeof l.id === 'number')
          .map((l) => l.id as number);
        const addArchiveLinks = selectedArchiveLinks
          .filter((l) => typeof l.id !== 'number' && l.itemId !== null)
          .map((l) => ({ itemType: l.itemType, itemId: l.itemId as number }));

        const res = await authFetch(
          `${API_BASE_URL}/user/board/${editingPostId}`,
          {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',

              ...(isAdminMode && adminKey ? { 'x-master-key': adminKey } : {}),
            },
            body: JSON.stringify({
              title,
              content,
              contentFormat: 'HTML',
              imageUrl:
                finalImageUrl === '' ? null : finalImageUrl || undefined,
              originalFileName:
                finalImageUrl === '' ? null : finalOriginalFilename,
              attachments: finalAttachments,
              keepArchiveLinkIds,
              addArchiveLinks,
            }),
          },
        );

        if (res.ok) {
          const updated = await res.json();
          showAlert('success', '게시글이 성공적으로 수정되었습니다.');
          setIsWriting(false);
          setEditingPostId(null);
          setTitle('');
          setContent('');
          setImageFiles([]);
          setSelectedArchiveLinks([]);
          setIsArchivePickerOpen(false);
          setWinningImageUrl('');
          setLottoRank(null);
          setLottoRound(null);
          setLottoIdentifier(null);
          fetchPosts();
          fetchHighlights();
          // Stay on the updated post
          if (updated?.data) {
            setActivePost(updated.data);
          } else {
            setActivePost(null);
          }
        } else {
          const err = await res.json();
          showAlert('error', err.message || '게시글 수정에 실패했습니다.');
        }
      } catch (err: any) {
        showAlert('error', err.message || '오류가 발생했습니다.');
      } finally {
        setSubmitting(false);
      }
      return;
    }
    if (!title.trim() || !hasNonEmptyBoardContent(content)) {
      showAlert('error', '제목과 내용을 입력해주세요.');
      return;
    }

    if (category === 'WINNING' && !winningImageUrl) {
      showAlert('error', '당첨 인증 사진이 필수입니다.');
      return;
    }
    if (category === 'WINNING' && lottoRank === 6) {
      showAlert('error', '낙첨된 로또는 인증 게시글을 등록할 수 없습니다.');
      return;
    }

    setSubmitting(true);
    try {
      let imageUrl: string | undefined = undefined;
      let originalFileName: string | undefined = undefined;
      let attachments: {
        imageUrl: string;
        originalFileName?: string | null;
      }[] = [];
      if (category === 'WINNING') {
        imageUrl = winningImageUrl;
      } else if (imageFiles.length > 0) {
        const uploadedFiles = await Promise.all(
          imageFiles.map((file) => handleImageUpload(file)),
        );
        attachments = uploadedFiles.map((up) => ({
          imageUrl: up.imageUrl,
          originalFileName: up.originalFilename,
        }));
      }

      const archiveLinksPayload = selectedArchiveLinks
        .filter((l) => l.itemId !== null)
        .map((l) => ({ itemType: l.itemType, itemId: l.itemId as number }));

      const res = await authFetch(`${API_BASE_URL}/user/board`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',

          ...(isAdminMode && adminKey ? { 'x-master-key': adminKey } : {}),
        },
        body: JSON.stringify({
          category,
          title,
          content,
          contentFormat: 'HTML',
          imageUrl,
          originalFileName,
          attachments:
            category !== 'WINNING' && attachments.length > 0
              ? attachments
              : undefined,
          archiveLinks:
            archiveLinksPayload.length > 0 ? archiveLinksPayload : undefined,
          lottoRank: category === 'WINNING' ? lottoRank : undefined,
          lottoRound: category === 'WINNING' ? lottoRound : undefined,
          lottoIdentifier: category === 'WINNING' ? lottoIdentifier : undefined,
          verificationType:
            category === 'WINNING' ? (verificationType ?? 'QR') : undefined,
        }),
      });

      if (res.ok) {
        const created = await res.json();
        showAlert('success', '글이 성공적으로 등록되었습니다.');
        setTitle('');
        setContent('');
        setImageFiles([]);
        setExistingAttachments([]);
        setSelectedArchiveLinks([]);
        setIsArchivePickerOpen(false);
        setWinningImageUrl('');
        setLottoRank(null);
        setLottoRound(null);
        setLottoIdentifier(null);
        setVerificationType(null);
        setLottoIdentifier(null);
        setLottoError(null);
        setPreviewImageUrl('');
        setIsWriting(false);
        fetchPosts();
        fetchHighlights();
        // Navigate to the newly created post
        if (created?.data) {
          setActivePost(created.data);
        }
      } else {
        const data = await res.json();
        throw new Error(data.message || '글 등록에 실패했습니다.');
      }
    } catch (e) {
      showAlert('error', (e as Error).message || '오류가 발생했습니다.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePost || !reportReason.trim()) return;

    try {
      const res = await authFetch(
        `${API_BASE_URL}/user/board/${activePost.id}/report`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ reason: reportReason }),
        },
      );

      if (res.ok) {
        showAlert('success', '신고가 접수되었습니다.');
        setReportReason('');
        setShowReportModal(false);
      } else {
        const data = await res.json();
        showAlert('error', data.message || '신고에 실패했습니다.');
      }
    } catch {
      showAlert('error', '오류가 발생했습니다.');
    }
  };

  const handleDelete = (postId: number) => {
    setConfirmConfig({
      isOpen: true,
      message: '정말 이 게시글을 삭제하시겠습니까?',
      onConfirm: async () => {
        try {
          const res = await authFetch(`${API_BASE_URL}/user/board/${postId}`, {
            method: 'DELETE',
          });

          if (res.ok) {
            showAlert('success', '삭제되었습니다.');
            setActivePost(null);
            fetchPosts();
            fetchHighlights();
          } else {
            showAlert('error', '삭제 권한이 없거나 실패했습니다.');
          }
        } catch {
          showAlert('error', '오류가 발생했습니다.');
        } finally {
          setConfirmConfig(null);
        }
      },
    });
  };

  const handlePostLike = async () => {
    if (!activePost) return;
    try {
      const res = await authFetch(
        `${API_BASE_URL}/user/board/${activePost.id}/like`,
        {
          method: 'POST',
        },
      );
      if (res.ok) {
        fetchPostDetail(activePost.id);
        fetchPosts(category, sort, rankFilter);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCommentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePost || !commentContent.trim()) return;
    try {
      const res = await authFetch(
        `${API_BASE_URL}/user/board/${activePost.id}/comments`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',

            ...(isAdminMode && adminKey ? { 'x-master-key': adminKey } : {}),
          },
          body: JSON.stringify({ content: commentContent }),
        },
      );
      if (res.ok) {
        setCommentContent('');
        fetchPostDetail(activePost.id);
        fetchPosts(category, sort, rankFilter);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleReplySubmit = async (e: React.FormEvent, parentId: number) => {
    e.preventDefault();
    if (!activePost || !replyContent.trim()) return;
    try {
      const res = await authFetch(
        `${API_BASE_URL}/user/board/${activePost.id}/comments`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',

            ...(isAdminMode && adminKey ? { 'x-master-key': adminKey } : {}),
          },
          body: JSON.stringify({ content: replyContent, parentId }),
        },
      );
      if (res.ok) {
        setReplyContent('');
        setReplyingTo(null);
        fetchPostDetail(activePost.id);
        fetchPosts(category, sort, rankFilter);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCommentDelete = (commentId: number) => {
    if (!activePost) return;
    setConfirmConfig({
      isOpen: true,
      message: '댓글을 삭제하시겠습니까?',
      onConfirm: async () => {
        try {
          const res = await authFetch(
            `${API_BASE_URL}/user/board/${activePost.id}/comments/${commentId}`,
            {
              method: 'DELETE',
            },
          );
          if (res.ok) {
            showAlert('success', '댓글이 삭제되었습니다.');
            fetchPostDetail(activePost.id);
            fetchPosts(category, sort, rankFilter);
          }
        } catch {
          showAlert('error', '오류가 발생했습니다.');
        } finally {
          setConfirmConfig(null);
        }
      },
    });
  };

  const handleCommentLike = async (commentId: number) => {
    if (!activePost) return;
    try {
      const res = await authFetch(
        `${API_BASE_URL}/user/board/${activePost.id}/comments/${commentId}/like`,
        {
          method: 'POST',
        },
      );
      if (res.ok) {
        fetchPostDetail(activePost.id);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleCommentReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activePost || !commentToReport || !commentReportReason.trim()) return;
    try {
      const res = await authFetch(
        `${API_BASE_URL}/user/board/${activePost.id}/comments/${commentToReport}/report`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ reason: commentReportReason }),
        },
      );
      if (res.ok) {
        showAlert('success', '댓글 신고가 접수되었습니다.');
        setCommentToReport(null);
        setCommentReportReason('');
      } else {
        showAlert('error', '신고에 실패했습니다.');
      }
    } catch {
      showAlert('error', '오류가 발생했습니다.');
    }
  };

  const handleBulkDelete = () => {
    if (selectedPostIds.length === 0) return;
    setConfirmConfig({
      isOpen: true,
      message: `선택하신 ${selectedPostIds.length}개의 글을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다.`,
      onConfirm: async () => {
        try {
          const res = await authFetch(`${API_BASE_URL}/user/board/bulk`, {
            method: 'DELETE',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ postIds: selectedPostIds }),
          });

          if (res.ok) {
            showAlert('success', '선택한 글이 삭제되었습니다.');
            setSelectedPostIds([]);
            fetchPosts();
            fetchHighlights();
          } else {
            showAlert('error', '삭제 권한이 없거나 실패했습니다.');
          }
        } catch {
          showAlert('error', '오류가 발생했습니다.');
        } finally {
          setConfirmConfig(null);
        }
      },
    });
  };

  const filteredPosts = myPostsOnly
    ? posts.filter((p) => p.userId === userId)
    : posts;

  const uploadUI = (
    <div className="flex flex-col gap-2 text-left">
      {!(category === 'WINNING' && winningImageUrl) && (
        <label className="text-[0.78rem] text-dim font-semibold">
          {category === 'WINNING'
            ? '인증 사진 첨부 (한 번 첨부 후 수정 불가)'
            : '파일 첨부'}{' '}
          {category === 'WINNING' && <span className="text-error">(필수)</span>}
        </label>
      )}

      <div
        className={`rounded-lg flex flex-col items-center justify-center relative ${
          category === 'WINNING' && winningImageUrl
            ? 'border-none p-0 bg-transparent min-h-auto'
            : `border-2 border-dashed border-glass-border bg-surface ${
                category === 'WINNING'
                  ? 'p-5 min-h-[100px]'
                  : 'p-3 min-h-[60px]'
              }`
        }`}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (e.dataTransfer.files) {
            const files = Array.from(e.dataTransfer.files);
            const allowedExtensions =
              /\.(jpg|jpeg|png|gif|webp|pdf|doc|docx|xls|xlsx|ppt|pptx|txt)$/i;

            if (category === 'WINNING') {
              const file = files[0];
              if (!file.type.startsWith('image/')) {
                showAlert(
                  'error',
                  '당첨 인증 게시판에는 이미지 형식의 파일만 업로드할 수 있습니다.',
                );
                return;
              }
              if (file.size > 10 * 1024 * 1024) {
                showAlert(
                  'error',
                  `당첨 인증 사진 용량이 너무 큽니다. (${(file.size / (1024 * 1024)).toFixed(1)}MB)\n10MB 이하의 이미지만 업로드 가능합니다.`,
                );
                return;
              }
              handleWinningImageSelect(file);
            } else {
              const invalid = files.some(
                (f) => !allowedExtensions.test(f.name),
              );
              if (invalid) {
                showAlert(
                  'error',
                  '허용되지 않는 파일 형식입니다. (이미지, PDF, 오피스 문서 및 텍스트 파일만 업로드 가능)',
                );
                return;
              }
              const oversized = files.filter((f) => f.size > 10 * 1024 * 1024);
              if (oversized.length > 0) {
                showAlert(
                  'error',
                  `10MB를 초과하는 파일은 업로드할 수 없습니다:\n${oversized.map((f) => f.name).join(', ')}`,
                );
                return;
              }
              setImageFiles((prev) => [...prev, ...files]);
            }
          }
        }}
      >
        <input
          type="file"
          multiple
          accept={
            category === 'WINNING'
              ? 'image/png, image/jpeg, image/jpg, image/gif, image/webp'
              : '.jpg,.jpeg,.png,.gif,.webp,.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt'
          }
          onChange={(e) => {
            if (e.target.files) {
              const files = Array.from(e.target.files);
              const allowedExtensions =
                /\.(jpg|jpeg|png|gif|webp|pdf|doc|docx|xls|xlsx|ppt|pptx|txt)$/i;

              if (category === 'WINNING') {
                const file = files[0];
                if (!file.type.startsWith('image/')) {
                  showAlert(
                    'error',
                    '당첨 인증 게시판에는 이미지 형식의 파일만 업로드할 수 있습니다.',
                  );
                  e.target.value = '';
                  return;
                }
                if (file.size > 10 * 1024 * 1024) {
                  showAlert(
                    'error',
                    `당첨 인증 사진 용량이 너무 큽니다. (${(file.size / (1024 * 1024)).toFixed(1)}MB)\n10MB 이하의 이미지만 업로드 가능합니다.`,
                  );
                  e.target.value = '';
                  return;
                }
                handleWinningImageSelect(file);
              } else {
                const invalid = files.some(
                  (f) => !allowedExtensions.test(f.name),
                );
                if (invalid) {
                  showAlert(
                    'error',
                    '허용되지 않는 파일 형식입니다. (이미지, PDF, 오피스 문서 및 텍스트 파일만 업로드 가능)',
                  );
                  e.target.value = '';
                  return;
                }
                const oversized = files.filter(
                  (f) => f.size > 10 * 1024 * 1024,
                );
                if (oversized.length > 0) {
                  showAlert(
                    'error',
                    `10MB를 초과하는 파일은 업로드할 수 없습니다:\n${oversized.map((f) => f.name).join(', ')}`,
                  );
                  e.target.value = '';
                  return;
                }
                setImageFiles((prev) => [...prev, ...files]);
              }
            }
          }}
          className={`absolute top-0 left-0 w-full h-full opacity-0 cursor-pointer ${
            category === 'WINNING' && winningImageUrl ? 'hidden' : 'block'
          }`}
        />

        {lottoAnalyzing ? (
          <div className="p-[30px] bg-surface rounded-xl flex flex-col items-center relative overflow-hidden">
            <style>{`
                      @keyframes scanline {
                        0% { top: 0%; opacity: 0; }
                        10% { opacity: 1; }
                        90% { opacity: 1; }
                        100% { top: 100%; opacity: 0; }
                      }
                    `}</style>
            {previewImageUrl && (
              <div className="relative w-full max-w-[150px] mb-5">
                <img
                  src={previewImageUrl}
                  alt="scanning preview"
                  className="w-full rounded-lg opacity-60"
                />
                <div className="absolute left-0 right-0 h-[3px] bg-primary-cyan shadow-[0_0_12px_var(--primary-cyan)] animate-[scanline_1.5s_linear_infinite]" />
              </div>
            )}
            {!previewImageUrl && (
              <div className="mx-auto mb-4 w-9 h-9 border-[3px] border-primary-cyan/20 border-t-primary-cyan rounded-full animate-spin"></div>
            )}
            <div className="flex items-center gap-2 mb-1">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="var(--primary-cyan)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="drop-shadow-[0_0_4px_var(--primary-cyan)]"
              >
                <path d="M4 7V4h3" />
                <path d="M17 4h3v3" />
                <path d="M20 17v3h-3" />
                <path d="M7 20H4v-3" />
                <rect x="7" y="7" width="10" height="10" rx="2" />
                <line
                  x1="2"
                  y1="12"
                  x2="22"
                  y2="12"
                  className="animate-[scanline_1.5s_linear_infinite]"
                />
              </svg>
              <span className="text-[0.9rem] font-bold text-primary-cyan tracking-[0.5px]">
                AI가 로또 이미지를 스캔하고 있습니다
              </span>
            </div>
            <span className="text-xs text-dim">
              안전한 인증을 위해 당첨 번호와 식별자를 분석 중입니다...
            </span>
          </div>
        ) : category === 'WINNING' && winningImageUrl ? (
          <div className="text-center relative z-10 pointer-events-auto block w-full">
            <img
              src={winningImageUrl}
              alt="Uploaded"
              className="max-h-[150px] rounded-lg mb-3 mx-auto"
            />
          </div>
        ) : imageFiles.length > 0 ||
          existingAttachments.length > 0 ||
          (winningImageUrl && category !== 'WINNING') ? (
          <div className="flex flex-col gap-1.5 relative z-10 pointer-events-auto w-full">
            {winningImageUrl && category !== 'WINNING' && (
              <div className="flex items-center justify-between py-1 px-2 bg-surface rounded">
                <span className="text-[0.82rem] text-primary-cyan font-bold overflow-hidden text-ellipsis whitespace-nowrap max-w-[80%]">
                  {uploadedFilename ||
                    (() => {
                      // fallback: decode from URL
                      try {
                        const pathname = new URL(winningImageUrl).pathname;
                        const parts = pathname.split('/');
                        const raw = parts[parts.length - 1];
                        try {
                          return decodeURIComponent(raw);
                        } catch {
                          return raw;
                        }
                      } catch {
                        return '첨부파일';
                      }
                    })()}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    setWinningImageUrl(''); // 기존 파일 삭제 (상태 비우기)
                  }}
                  className="bg-error/20 border-none text-error py-0.5 px-1.5 rounded text-[0.7rem] cursor-pointer"
                >
                  삭제
                </button>
              </div>
            )}
            {existingAttachments.map((att) => (
              <div
                key={`existing-${att.id}`}
                className="flex items-center justify-between py-1 px-2 bg-surface rounded"
              >
                <span className="text-[0.82rem] text-primary-cyan font-bold overflow-hidden text-ellipsis whitespace-nowrap max-w-[80%]">
                  {att.originalFileName ||
                    (() => {
                      try {
                        const pathname = new URL(att.imageUrl).pathname;
                        const parts = pathname.split('/');
                        const raw = parts[parts.length - 1];
                        try {
                          return decodeURIComponent(raw);
                        } catch {
                          return raw;
                        }
                      } catch {
                        return '첨부파일';
                      }
                    })()}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    setExistingAttachments((prev) =>
                      prev.filter((item) => item.id !== att.id),
                    );
                  }}
                  className="bg-error/20 border-none text-error py-0.5 px-1.5 rounded text-[0.7rem] cursor-pointer"
                >
                  삭제
                </button>
              </div>
            ))}
            {imageFiles.map((file, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between py-1 px-2 bg-surface rounded"
              >
                <span className="text-[0.82rem] text-primary-cyan font-bold overflow-hidden text-ellipsis whitespace-nowrap max-w-[80%]">
                  {file.name}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    setImageFiles((prev) => prev.filter((_, i) => i !== idx));
                  }}
                  className="bg-error/20 border-none text-error py-0.5 px-1.5 rounded text-[0.7rem] cursor-pointer"
                >
                  삭제
                </button>
              </div>
            ))}
          </div>
        ) : (
          <div
            className={`text-center block w-full ${
              category === 'WINNING' && winningImageUrl ? 'mt-4' : 'mt-0'
            }`}
          >
            {category === 'WINNING' && winningImageUrl ? (
              <div className="p-5 bg-surface rounded-xl border border-glass-border">
                <h3 className="m-0 mb-2 text-primary-cyan">
                  {lottoRank}등 당첨! 축하합니다!
                </h3>
                {lottoRound && (
                  <p className="m-0 text-[0.9rem] text-dim">
                    제 {lottoRound}회차
                  </p>
                )}
              </div>
            ) : (
              <>
                <span className="flex justify-center mb-1.5 text-primary-cyan">
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="17 8 12 3 7 8" />
                    <line x1="12" x2="12" y1="3" y2="15" />
                  </svg>
                </span>
                <span className="text-[0.78rem] text-dim">
                  클릭하거나 파일을 여기로 드래그하여 업로드하세요
                </span>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-5 m-0 p-0">
      <SEO
        title="로또 분석 커뮤니티 게시판"
        description="AI 주간 브리핑, 퀀트 분석 리포트, 로또 노하우 및 당첨 인증을 사용자들과 공유하는 Hactto 커뮤니티."
        canonical="https://hactto.com/board"
      />
      <BoardToolbar
        category={category}
        categoryCounts={highlights?.categoryCounts}
        aiOnly={aiOnly}
        sort={sort}
        viewMode={viewMode}
        searchQuery={searchQuery}
        searchTarget={searchTarget}
        activeSearchQuery={activeSearchQuery}
        rankFilter={rankFilter}
        roundFilter={roundFilter}
        myPostsOnly={myPostsOnly}
        isAuthenticated={isAuthenticated}
        isWritingOrDetail={Boolean(isWriting || activePost)}
        filteredCount={filteredPosts.length}
        selectedPostIds={selectedPostIds}
        onSelectCategory={(cat) => {
          setCategory(cat);
          if (cat === 'WINNING') {
            setViewMode('gallery');
          }
          setPage(1);
          setIsWriting(false);
          setEditingPostId(null);
          setActivePost(null);
          setWinningImageUrl('');
          setLottoRank(null);
          setLottoRound(null);
          setLottoIdentifier(null);
          setLottoError(null);
          setPreviewImageUrl('');
          setImageFiles([]);
          setSelectedArchiveLinks([]);
          setIsArchivePickerOpen(false);
          setTitle('');
          setContent('');
          updateUrlParams(
            {
              category: cat === 'ALL' ? null : cat,
              view: cat === 'WINNING' ? null : null,
              page: null,
              post: null,
            },
            { replace: true },
          );
        }}
        onToggleAiOnly={() => {
          const next = !aiOnly;
          setAiOnly(next);
          setPage(1);
          updateUrlParams(
            { aiOnly: next ? 'true' : null, page: null },
            { replace: true },
          );
        }}
        onChangeSort={(nextSort) => {
          setSort(nextSort);
          setPage(1);
          updateUrlParams(
            { sort: nextSort === 'latest' ? null : nextSort, page: null },
            { replace: true },
          );
        }}
        onChangeViewMode={(mode) => {
          setViewMode(mode);
          updateUrlParams(
            {
              view:
                category === 'WINNING'
                  ? mode === 'gallery'
                    ? null
                    : mode
                  : mode === 'list'
                    ? null
                    : mode,
            },
            { replace: true },
          );
        }}
        onChangeSearchQuery={setSearchQuery}
        onChangeSearchTarget={setSearchTarget}
        onSubmitSearch={() => {
          setActiveSearchQuery(searchQuery);
          setActiveSearchTarget(searchTarget);
          setPage(1);
        }}
        onChangeRankFilter={(val) => {
          setRankFilter(val);
          setPage(1);
        }}
        onChangeRoundFilter={(val) => {
          setRoundFilter(val);
          setPage(1);
        }}
        onResetFilters={() => {
          setRoundFilter('');
          setRankFilter('');
          setSearchQuery('');
          setActiveSearchQuery('');
          setAiOnly(false);
          setMyPostsOnly(false);
          setSelectedPostIds([]);
          setPage(1);
          updateUrlParams(
            { aiOnly: null, myPosts: null, page: null },
            { replace: true },
          );
        }}
        onToggleMyPostsOnly={() => {
          const next = !myPostsOnly;
          setMyPostsOnly(next);
          setSelectedPostIds([]);
          setPage(1);
          updateUrlParams(
            { myPosts: next ? 'true' : null, page: null },
            { replace: true },
          );
        }}
        onToggleSelectAll={(checked) => {
          if (checked) {
            setSelectedPostIds(filteredPosts.map((p) => p.id));
          } else {
            setSelectedPostIds([]);
          }
        }}
        onBulkDelete={handleBulkDelete}
        sidebarOpen={sidebarOpen}
        onToggleSidebar={toggleSidebar}
        onStartWrite={() => {
          if (category === 'ALL') {
            setCategory('FREE');
          }
          setIsWriting(true);
          setEditingPostId(null);
          setTitle('');
          setContent('');
          setImageFiles([]);
          setExistingAttachments([]);
          setSelectedArchiveLinks([]);
          setIsArchivePickerOpen(false);
          setWinningImageUrl('');
          setLottoRank(null);
          setLottoRound(null);
          setLottoIdentifier(null);
          setLottoError(null);
          setPreviewImageUrl('');
        }}
      />

      {isWriting ? (
        <div className="bento-card p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h4 className="m-0 text-main text-left">
              {editingPostId ? '게시글 수정' : '새 글 작성'}
            </h4>
            {editingPostId && (
              <span className="inline-flex items-center rounded-full border border-glass-border bg-surface px-2.5 py-0.5 text-[0.76rem] font-semibold text-muted">
                {category === 'WINNING'
                  ? '당첨 인증'
                  : category === 'KNOWHOW'
                    ? '노하우 공유'
                    : '자유 게시판'}
              </span>
            )}
          </div>
          <form onSubmit={handleSubmit} className="flex flex-col gap-3">
            {!editingPostId && (
              <div className="flex flex-wrap items-center gap-2 text-left">
                <span className="text-[0.8rem] font-semibold text-dim shrink-0">
                  게시판 선택
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'FREE', label: '자유 게시판' },
                      { id: 'KNOWHOW', label: '노하우 공유' },
                      { id: 'WINNING', label: '당첨 인증' },
                    ] as const
                  ).map((opt) => {
                    const isSelected = category === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          if (category === opt.id) return;
                          setCategory(opt.id);
                          setWinningImageUrl('');
                          setLottoRank(null);
                          setLottoRound(null);
                          setLottoIdentifier(null);
                          setLottoError(null);
                          setPreviewImageUrl('');
                          setImageFiles([]);
                        }}
                        className={`cursor-pointer rounded-full border px-3 py-1 text-[0.78rem] font-bold transition-all ${
                          isSelected
                            ? opt.id === 'WINNING'
                              ? 'border-amber-400/60 bg-amber-500/15 text-amber-500 dark:text-amber-300'
                              : 'border-primary-cyan/60 bg-primary-cyan/15 text-primary-cyan'
                            : 'border-glass-border bg-surface text-muted hover:border-glass-border-strong hover:text-main'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
            {category === 'WINNING' && uploadUI}
            {category === 'WINNING' && (
              <p className="m-0 rounded-lg border border-glass-border bg-surface/50 px-3 py-2 text-left text-[0.76rem] leading-relaxed text-muted">
                종이 복권은 우측 상단 QR코드가 선명하게 보이도록 촬영하면
                <strong> 공식 QR 인증</strong> 배지가 부여됩니다. 동행복권
                온라인 구매 내역은 라이트모드에서 회차와 6개 번호가 모두 보이게
                전체 화면을 캡처해 올리면{' '}
                <strong>온라인 구매 공유 (비공식)</strong> 배지로 자동
                등록됩니다.
              </p>
            )}
            {category === 'WINNING' && (
              <div className="text-center mt-2">
                {lottoError ? (
                  <div className="inline-block py-2 px-4 bg-amber-500/10 border border-amber-500 rounded-lg text-amber-500 font-bold text-[0.9rem]">
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="mr-1.5 align-middle -mt-0.5 inline"
                    >
                      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                      <line x1="12" y1="9" x2="12" y2="13"></line>
                      <line x1="12" y1="17" x2="12.01" y2="17"></line>
                    </svg>
                    {lottoError}
                  </div>
                ) : lottoRank !== null ? (
                  lottoRank <= 5 ? (
                    <div className="inline-block py-2 px-4 bg-primary-cyan/10 border border-primary-cyan rounded-[20px] text-primary-cyan font-bold">
                      {lottoRank === 1 ? (
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="mr-1 align-middle -mt-0.5 inline"
                        >
                          <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path>
                          <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path>
                          <path d="M4 22h16"></path>
                          <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"></path>
                          <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"></path>
                          <path d="M18 2H6v7a6 6 0 0 0 12 0V2z"></path>
                        </svg>
                      ) : (
                        <svg
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="mr-1 align-middle -mt-0.5 inline"
                        >
                          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                        </svg>
                      )}
                      {lottoRank}등 당첨! 축하합니다!
                    </div>
                  ) : (
                    <div className="inline-block py-2 px-4 bg-error/10 border border-error rounded-[20px] text-error font-bold">
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="mr-1 align-middle -mt-0.5 inline"
                      >
                        <circle cx="12" cy="12" r="10"></circle>
                        <path d="M16 16s-1.5-2-4-2-4 2-4 2"></path>
                        <line x1="9" y1="9" x2="9.01" y2="9"></line>
                        <line x1="15" y1="9" x2="15.01" y2="9"></line>
                      </svg>
                      아쉽게도 낙첨입니다.
                    </div>
                  )
                ) : null}
              </div>
            )}

            {!(
              category === 'WINNING' &&
              (lottoRank === null || lottoRank > 5 || lottoError)
            ) && (
              <>
                <input
                  type="text"
                  className="input-glow h-9 text-left"
                  placeholder="제목을 입력하세요 (최대 100자)"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  maxLength={100}
                />
                <div className="flex flex-col gap-2.5 text-left">
                  <Suspense
                    fallback={
                      <div className="min-h-[260px] rounded-xl border border-glass-border bg-surface/50 animate-pulse" />
                    }
                  >
                    <BoardRichEditor
                      value={content}
                      onChange={setContent}
                      onUploadImage={uploadEditorImage}
                      placeholder={
                        category === 'WINNING'
                          ? '당첨 소감을 입력해주세요.'
                          : '내용을 작성해주세요. 사진 붙여넣기·드래그, 표, 강조 서식을 자유롭게 사용할 수 있어요.'
                      }
                      disabled={submitting}
                    />
                  </Suspense>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    {isAuthenticated ? (
                      <button
                        type="button"
                        onClick={() => setIsArchivePickerOpen(true)}
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold text-primary-cyan bg-primary-cyan/10 hover:bg-primary-cyan/20 border border-primary-cyan/30 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                      >
                        <ArchiveBoxIcon size={15} />
                        <span>보관함 번호 첨부 (최대 5개)</span>
                        {selectedArchiveLinks.length > 0 && (
                          <span className="ml-0.5 inline-flex items-center px-1.5 py-0.5 rounded-full text-[0.7rem] font-extrabold bg-primary-cyan/20 text-primary-cyan tabular-nums">
                            {selectedArchiveLinks.length}/5
                          </span>
                        )}
                      </button>
                    ) : (
                      <span />
                    )}

                    {(hasNonEmptyBoardContent(content) ||
                      selectedArchiveLinks.length > 0) && (
                      <button
                        type="button"
                        onClick={() => setShowPostPreviewModal(true)}
                        className="min-h-[40px] bg-primary-cyan/10 border border-primary-cyan/30 text-primary-cyan py-1.5 px-3 rounded-xl text-[0.8rem] font-bold cursor-pointer flex items-center gap-1.5 whitespace-nowrap shrink-0 hover:bg-primary-cyan/20 transition-colors"
                      >
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                          <circle cx="12" cy="12" r="3"></circle>
                        </svg>
                        미리보기
                      </button>
                    )}
                  </div>

                  {selectedArchiveLinks.length > 0 && (
                    <div className="flex flex-col gap-2 pt-1">
                      <div className="flex items-center justify-between text-xs text-muted font-semibold">
                        <span>
                          첨부된 보관함 번호 ({selectedArchiveLinks.length}/5)
                        </span>
                      </div>
                      <div className="flex flex-col gap-2">
                        {selectedArchiveLinks.map((item, idx) => (
                          <PostArchiveLinkCard
                            key={
                              item.id ??
                              `${item.itemType}-${item.itemId ?? idx}`
                            }
                            item={item}
                            removable
                            onRemove={() =>
                              setSelectedArchiveLinks((prev) =>
                                prev.filter((_, i) => i !== idx),
                              )
                            }
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {category !== 'WINNING' && uploadUI}

            <div className="flex gap-2.5 mt-3">
              <button
                type="button"
                onClick={() => {
                  setIsWriting(false);
                  setEditingPostId(null);
                  setTitle('');
                  setContent('');
                  setImageFiles([]);
                  setSelectedArchiveLinks([]);
                  setIsArchivePickerOpen(false);
                  setWinningImageUrl('');
                  setLottoRank(null);
                  setLottoRound(null);
                  setLottoIdentifier(null);
                  setLottoError(null);
                  setPreviewImageUrl('');
                }}
                className="flex-1 min-h-[40px] sm:min-h-[44px] bg-surface border border-glass-border text-main rounded-md cursor-pointer hover:bg-surface-hover whitespace-nowrap shrink-0"
              >
                취소
              </button>
              <button
                type="submit"
                disabled={
                  submitting ||
                  (category === 'WINNING' &&
                    (lottoRank === null ||
                      lottoRank > 5 ||
                      lottoError !== null))
                }
                className={`flex-1 min-h-[40px] sm:min-h-[44px] border-none font-bold rounded-md whitespace-nowrap shrink-0 ${
                  category === 'WINNING' &&
                  (lottoRank === null || lottoRank > 5 || lottoError !== null)
                    ? 'bg-surface-hover text-muted cursor-not-allowed'
                    : 'bg-primary-cyan text-white cursor-pointer'
                }`}
              >
                {submitting ? '등록 중...' : '등록'}
              </button>
            </div>
          </form>
        </div>
      ) : activePost ? (
        <div className="bento-card p-4 sm:p-6 text-left">
          <div className="flex justify-between items-start gap-3 mb-4">
            <div className="text-left min-w-0 flex-1">
              <h4 className="m-0 mb-1.5 text-lg sm:text-2xl font-bold text-main leading-snug break-keep min-w-0 flex-1 text-left flex flex-wrap items-center gap-2">
                {activePost.category === 'WINNING' &&
                  activePost.lottoRank &&
                  activePost.lottoRank <= 5 && (
                    <>
                      <span
                        className={`badge badge-rank-${activePost.lottoRank}`}
                      >
                        {activePost.lottoRound
                          ? `${activePost.lottoRound}회 `
                          : ''}
                        {activePost.lottoRank}등 당첨
                      </span>
                      {activePost.verificationType === 'ONLINE_OCR' ? (
                        <span
                          title="동행복권 온라인 구매 내역 OCR 판독 결과이며 공식 QR 인증 통계에는 포함되지 않습니다."
                          className="rounded-md border border-slate-400/35 bg-slate-500/15 px-2 py-0.5 text-[0.72rem] font-semibold text-muted"
                        >
                          온라인 구매 공유 (비공식)
                        </span>
                      ) : (
                        <span
                          title="동행복권 공식 QR코드로 검증된 당첨 인증입니다."
                          className="rounded-md border border-emerald-500/35 bg-emerald-500/15 px-2 py-0.5 text-[0.72rem] font-semibold text-emerald-500"
                        >
                          공식 QR 인증
                        </span>
                      )}
                    </>
                  )}
                {activePost.title}
              </h4>
              <div className="text-xs sm:text-[0.82rem] text-muted flex flex-wrap items-center gap-x-2 gap-y-1.5">
                <span
                  className={`whitespace-nowrap shrink-0 ${
                    activePost.isAdmin
                      ? 'cursor-default no-underline'
                      : 'cursor-pointer underline'
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (activePost.isAdmin) return;

                    const name = activePost.user?.nickname;
                    if (name) {
                      setNicknameMenuTarget({
                        nickname: name,
                        id: activePost.id,
                        userId: activePost.userId,
                        isComment: false,
                        x: e.clientX,
                        y: e.clientY,
                      });
                    }
                  }}
                >
                  {activePost.isAi ? (
                    <AiBadge className="mr-2" />
                  ) : activePost.isAdmin ? (
                    <span className="bg-gradient-to-br from-[#FFD700] to-[#F7931A] bg-clip-text text-transparent font-bold mr-1.5 text-[0.9em]">
                      [M] 관리자
                    </span>
                  ) : (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <div
                        className="w-6 h-6 rounded-full bg-cover bg-center bg-gradient-to-br from-primary-cyan/20 to-primary-purple/20 flex items-center justify-center text-xs shrink-0"
                        style={
                          activePost.user?.avatarUrl
                            ? {
                                backgroundImage: `url(${activePost.user.avatarUrl})`,
                              }
                            : undefined
                        }
                      >
                        {!activePost.user?.avatarUrl &&
                          (activePost.user?.nickname?.charAt(0) ||
                            activePost.userId.charAt(0))}
                      </div>
                      <span>
                        {activePost.user?.nickname ||
                          activePost.userId.substring(0, 8)}
                      </span>
                      <EquippedBadgeChip
                        badgeKey={activePost.user?.equippedBadgeKey}
                        compact
                      />
                    </div>
                  )}
                </span>
                <span>|</span>
                <span className="whitespace-nowrap shrink-0">
                  {new Date(activePost.createdAt).toLocaleDateString()}
                </span>
                <span>|</span>
                <span
                  className="flex items-center gap-1 text-muted whitespace-nowrap shrink-0"
                  title="조회수"
                >
                  <svg
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                    <circle cx="12" cy="12" r="3"></circle>
                  </svg>
                  {(activePost.viewCount ?? 0).toLocaleString()}
                </span>
                <span>|</span>
                <span className="flex items-center gap-1 text-primary-cyan whitespace-nowrap shrink-0">
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill={activePost.isLiked ? 'currentColor' : 'none'}
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                  </svg>
                  {activePost._count?.likes || 0}
                </span>
                <span>|</span>
                <span
                  className={`relative whitespace-nowrap shrink-0 ${
                    activePost.imageUrl ||
                    (activePost.attachments &&
                      activePost.attachments.length > 0)
                      ? 'cursor-pointer underline text-primary-cyan'
                      : 'cursor-default no-underline text-inherit'
                  }`}
                  onClick={() => {
                    if (
                      activePost.imageUrl ||
                      (activePost.attachments &&
                        activePost.attachments.length > 0)
                    ) {
                      setShowAttachmentDropdown(!showAttachmentDropdown);
                    }
                  }}
                >
                  첨부파일(
                  {(activePost.imageUrl ? 1 : 0) +
                    (activePost.attachments?.length || 0)}
                  )
                  {showAttachmentDropdown &&
                    (activePost.imageUrl ||
                      (activePost.attachments &&
                        activePost.attachments.length > 0)) &&
                    (() => {
                      const allAttachments = [];
                      if (activePost.imageUrl) {
                        allAttachments.push({
                          imageUrl: activePost.imageUrl,
                          originalFileName: activePost.originalFileName,
                        });
                      }
                      if (activePost.attachments) {
                        allAttachments.push(...activePost.attachments);
                      }

                      return (
                        <div
                          className="absolute top-full left-0 sm:left-auto sm:right-0 mt-2 bg-modal border border-glass-border rounded-md py-2.5 px-3.5 shadow-glass z-10 flex flex-col gap-3 max-w-[calc(100vw-2rem)] sm:whitespace-nowrap backdrop-blur-xl"
                          onClick={(e) => e.stopPropagation()}
                        >
                          {allAttachments.map((att, index) => {
                            const url = att.imageUrl;
                            const isImage =
                              /\.(jpg|jpeg|png|gif|webp|svg|heic)$/i.test(
                                url.split('?')[0],
                              );
                            const isPdf = /\.pdf$/i.test(url.split('?')[0]);
                            const imageSvg = (
                              <svg
                                width="20"
                                height="20"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="text-primary-cyan"
                              >
                                <rect
                                  x="3"
                                  y="3"
                                  width="18"
                                  height="18"
                                  rx="2"
                                  ry="2"
                                ></rect>
                                <circle cx="8.5" cy="8.5" r="1.5"></circle>
                                <polyline points="21 15 16 10 5 21"></polyline>
                              </svg>
                            );
                            const fileSvg = (
                              <svg
                                width="20"
                                height="20"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                className="text-primary-cyan"
                              >
                                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                                <polyline points="14 2 14 8 20 8"></polyline>
                                <line x1="16" y1="13" x2="8" y2="13"></line>
                                <line x1="16" y1="17" x2="8" y2="17"></line>
                                <polyline points="10 9 9 9 8 9"></polyline>
                              </svg>
                            );
                            const icon = isImage ? imageSvg : fileSvg;

                            let filename =
                              att.originalFileName || `첨부파일 ${index + 1}`;
                            if (!att.originalFileName) {
                              try {
                                const path = new URL(url).pathname;
                                const parts = path.split('/');
                                const raw = parts[parts.length - 1];
                                try {
                                  filename = decodeURIComponent(raw);
                                } catch {
                                  filename = raw;
                                }
                              } catch {}
                            }

                            const handleDownload = async (
                              e: React.MouseEvent,
                            ) => {
                              e.preventDefault();
                              try {
                                const response = await fetch(url);
                                const blob = await response.blob();
                                const blobUrl =
                                  window.URL.createObjectURL(blob);
                                const a = document.createElement('a');
                                a.href = blobUrl;
                                a.download = filename;
                                document.body.appendChild(a);
                                a.click();
                                a.remove();
                                window.URL.revokeObjectURL(blobUrl);
                              } catch {
                                showAlert('error', '다운로드에 실패했습니다.');
                              }
                            };

                            return (
                              <div
                                key={index}
                                className="flex items-center justify-between gap-3 sm:gap-5"
                              >
                                <div className="text-[0.85rem] text-main flex items-center gap-2 min-w-0">
                                  {icon}
                                  <span className="overflow-hidden text-ellipsis whitespace-nowrap max-w-[140px] sm:max-w-[250px]">
                                    {filename}
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted shrink-0">
                                  {(isImage || isPdf) && (
                                    <>
                                      <span
                                        onClick={(e) => {
                                          e.preventDefault();
                                          e.stopPropagation();
                                          setShowAttachmentDropdown(false);
                                          setModalPreviewImage(url);
                                        }}
                                        className="text-primary-cyan cursor-pointer whitespace-nowrap shrink-0"
                                      >
                                        미리보기
                                      </span>
                                      <span>|</span>
                                    </>
                                  )}
                                  <span
                                    onClick={handleDownload}
                                    className="text-primary-cyan cursor-pointer whitespace-nowrap shrink-0"
                                  >
                                    다운로드
                                  </span>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      );
                    })()}
                </span>
              </div>
            </div>
            <button
              onClick={() => {
                setShowAttachmentDropdown(false);
                setActivePost(null);
                updateUrlParams({ post: null });
              }}
              className="min-h-[40px] sm:min-h-[44px] bg-transparent border border-glass-border text-muted py-1.5 px-3 rounded-lg text-xs sm:text-sm font-medium cursor-pointer hover:text-main hover:bg-surface-hover whitespace-nowrap shrink-0 self-start"
            >
              목록으로
            </button>
          </div>

          {(() => {
            const parsedAiMeta = parseAiPostMetadata(activePost.aiMetadata);
            if (parsedAiMeta?.type === 'WEEKLY_KNOWHOW') {
              return <AiKnowhowMetaCard metadata={parsedAiMeta} />;
            }
            if (parsedAiMeta?.type === 'QUANT_ANALYSIS') {
              return <AiQuantReportView metadata={parsedAiMeta} />;
            }
            return null;
          })()}

          {activePost.category === 'WINNING' &&
            (activePost.imageUrl ||
              (activePost.winningLines &&
                activePost.winningLines.length > 0)) && (
              <div className="mb-6 rounded-2xl border border-glass-border bg-surface/75 overflow-hidden text-left">
                {activePost.imageUrl && (
                  <div className="flex flex-col">
                    <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-b border-glass-border/70 bg-canvas/45">
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-main">
                        <svg
                          width="14"
                          height="14"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                          className="text-primary-cyan shrink-0"
                        >
                          <rect
                            x="3"
                            y="3"
                            width="18"
                            height="18"
                            rx="2"
                            ry="2"
                          />
                          <circle cx="8.5" cy="8.5" r="1.5" />
                          <polyline points="21 15 16 10 5 21" />
                        </svg>
                        당첨 인증 사진
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setModalPreviewImage(activePost.imageUrl)
                        }
                        className="inline-flex items-center gap-1 text-[0.74rem] font-semibold text-primary-cyan hover:underline bg-transparent border-none p-0 cursor-pointer"
                      >
                        <svg
                          width="13"
                          height="13"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          aria-hidden="true"
                        >
                          <circle cx="11" cy="11" r="8" />
                          <line x1="21" y1="21" x2="16.65" y2="16.65" />
                          <line x1="11" y1="8" x2="11" y2="14" />
                          <line x1="8" y1="11" x2="14" y2="11" />
                        </svg>
                        크게 보기
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => setModalPreviewImage(activePost.imageUrl)}
                      className="block w-full bg-canvas/60 p-3 sm:p-4 border-none cursor-zoom-in text-center"
                      aria-label="당첨 인증 사진 확대 보기"
                    >
                      <img
                        src={activePost.imageUrl}
                        alt={activePost.title}
                        className="mx-auto max-h-[460px] w-auto max-w-full rounded-xl object-contain shadow-sm"
                      />
                    </button>
                  </div>
                )}

                {activePost.winningLines &&
                  activePost.winningLines.length > 0 && (
                    <div className="px-4 py-3.5 border-t border-glass-border/70 bg-canvas/35 flex flex-col gap-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-400">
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
                            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                            <polyline points="22 4 12 14.01 9 11.01" />
                          </svg>
                          QR 검증 당첨 번호
                          {activePost.lottoRound
                            ? ` (제 ${activePost.lottoRound}회)`
                            : ''}
                        </span>
                        <span className="text-[0.7rem] text-dim">
                          개인정보 보호를 위해 당첨된 번호 라인만 표시됩니다
                        </span>
                      </div>
                      <div className="flex flex-col gap-2">
                        {activePost.winningLines.map((line, idx) => {
                          const matchedSet = new Set(line.matchedNumbers);
                          return (
                            <div
                              key={idx}
                              className="flex flex-wrap items-center gap-2 rounded-xl border border-glass-border/80 bg-surface/85 px-3 py-2"
                            >
                              <span
                                className={`badge badge-rank-${line.rank} py-0.5 px-2 text-[11px] shrink-0`}
                              >
                                {line.rank}등
                              </span>
                              <div className="flex flex-wrap items-center gap-1.5">
                                {line.numbers.map((num) => {
                                  const isMatched = matchedSet.has(num);
                                  return (
                                    <div
                                      key={num}
                                      className={
                                        isMatched
                                          ? 'ring-2 ring-emerald-400/70 rounded-full'
                                          : 'opacity-65'
                                      }
                                    >
                                      <LottoBall
                                        number={num}
                                        size="sm"
                                        className="!w-7 !h-7 sm:!w-8 sm:!h-8 !text-[0.74rem]"
                                      />
                                    </div>
                                  );
                                })}
                              </div>
                              {line.bonusMatched && line.rank === 2 && (
                                <span className="text-[0.7rem] font-semibold text-amber-400 ml-auto">
                                  보너스 일치
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
              </div>
            )}

          <div className="text-left">
            <BoardContentViewer
              content={activePost.content}
              contentFormat={activePost.contentFormat}
              isAiQuant={
                Boolean(activePost.isAi) &&
                activePost.aiPostType === 'QUANT_ANALYSIS'
              }
              renderLegacyContent={(text) => (
                <p className="text-main whitespace-pre-wrap text-base sm:text-[1.05rem] leading-[1.8] tracking-[-0.01em] text-left">
                  {renderContentWithImages(
                    text,
                    Boolean(activePost.isAi) &&
                      activePost.aiPostType === 'QUANT_ANALYSIS',
                  )}
                </p>
              )}
            />
          </div>

          {activePost.archiveLinks && activePost.archiveLinks.length > 0 && (
            <div className="mt-6 pt-5 border-t border-glass-border flex flex-col gap-3 text-left">
              <div className="flex items-center gap-2">
                <ArchiveBoxIcon
                  size={16}
                  className="text-primary-cyan shrink-0"
                />
                <h5 className="m-0 text-sm sm:text-base font-bold text-main">
                  첨부된 보관함 번호
                </h5>
                <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-extrabold bg-primary-cyan/12 text-primary-cyan border border-primary-cyan/25 tabular-nums whitespace-nowrap shrink-0">
                  {activePost.archiveLinks.length}
                </span>
              </div>
              <div className="flex flex-col gap-2.5">
                {activePost.archiveLinks.map((link, idx) => (
                  <PostArchiveLinkCard
                    key={link.id ?? `${link.itemType}-${link.itemId ?? idx}`}
                    item={link}
                  />
                ))}
              </div>
            </div>
          )}

          {activePost.isAi && (
            <div className="mt-6 p-4 rounded-2xl bg-primary-cyan/5 border border-primary-cyan/20 text-xs text-muted leading-relaxed text-left">
              <div className="flex items-center gap-1.5 font-bold text-primary-cyan mb-1.5">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="8" x2="12" y2="12" />
                  <line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
                핵또 AI 데이터 분석관 안내 및 면책 고지
              </div>
              본 게시글은 핵또 내부 통계 알고리즘과 생성형 AI가 직전 회차 공공
              추첨 데이터를 바탕으로 작성한 순수 참고용 분석 칼럼입니다. 로또
              추첨은 매 회차 완벽한 독립 확률 시행이며, 어떠한 경우에도 당첨을
              보증하거나 투자/구매를 권유하지 않습니다.
            </div>
          )}

          <div className="flex flex-wrap justify-end gap-2 border-t border-glass-border pt-4 mt-6">
            {!activePost.isAdmin && (
              <button
                onClick={() => setShowReportModal(true)}
                className="min-h-[40px] sm:min-h-[44px] py-1.5 px-3 bg-error/10 border border-error/20 text-error rounded-lg text-xs sm:text-sm cursor-pointer inline-flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                신고하기
              </button>
            )}
            <button
              onClick={handlePostLike}
              disabled={!isAuthenticated}
              className={`min-h-[40px] sm:min-h-[44px] py-1.5 px-3 rounded-lg text-xs sm:text-sm flex items-center gap-1.5 border whitespace-nowrap shrink-0 ${
                activePost.isLiked
                  ? 'bg-pink-400/10 border-pink-400/30 text-pink-400'
                  : 'bg-surface border-glass-border text-muted'
              } ${
                isAuthenticated
                  ? 'cursor-pointer opacity-100'
                  : 'cursor-not-allowed opacity-50'
              }`}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill={activePost.isLiked ? 'currentColor' : 'none'}
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
              </svg>
              좋아요
            </button>
            {((activePost.userId ===
              (userId || localStorage.getItem('userId')) &&
              !activePost.isAdmin) ||
              isAdminMode) && (
              <div className="flex gap-2">
                <button
                  onClick={() => {
                    setEditingPostId(activePost.id);
                    setTitle(activePost.title);
                    setContent(
                      activePost.contentFormat === 'HTML'
                        ? activePost.content
                        : plainTextToBoardHtml(activePost.content),
                    );
                    setCategory(activePost.category);
                    setWinningImageUrl(activePost.imageUrl || '');
                    setImageFiles([]);
                    setExistingAttachments(activePost.attachments || []);
                    setUploadedFilename(activePost.originalFileName || '');
                    setSelectedArchiveLinks(activePost.archiveLinks ?? []);
                    setIsArchivePickerOpen(false);
                    setIsWriting(true);
                  }}
                  className="min-h-[40px] sm:min-h-[44px] py-1.5 px-3 bg-amber-500/10 border border-amber-500/30 text-amber-500 rounded-lg text-xs sm:text-sm cursor-pointer whitespace-nowrap shrink-0"
                >
                  수정
                </button>
                <button
                  onClick={() => handleDelete(activePost.id)}
                  className="min-h-[40px] sm:min-h-[44px] py-1.5 px-3 bg-error/10 border border-error/30 text-error rounded-lg text-xs sm:text-sm cursor-pointer whitespace-nowrap shrink-0"
                >
                  삭제
                </button>
              </div>
            )}
          </div>

          <div className="mt-6 pt-6 border-t border-glass-border">
            <h5 className="m-0 mb-4 text-main text-base">
              댓글{' '}
              <span className="text-primary-cyan">
                {activePost._count?.comments || 0}
              </span>
            </h5>

            <form onSubmit={handleCommentSubmit} className="flex gap-2 mb-6">
              <input
                type="text"
                className={`input-glow min-w-0 flex-1 min-h-[40px] sm:min-h-[44px] p-2.5 placeholder:text-muted/80 ${
                  isAuthenticated ? 'opacity-100' : 'opacity-50'
                }`}
                value={commentContent}
                onChange={(e) => setCommentContent(e.target.value)}
                placeholder={
                  isAuthenticated
                    ? '댓글을 남겨보세요...'
                    : '로그인 후 댓글을 작성할 수 있습니다.'
                }
                disabled={!isAuthenticated}
                maxLength={200}
              />
              <button
                type="submit"
                disabled={!commentContent.trim() || !isAuthenticated}
                className={`min-h-[40px] sm:min-h-[44px] px-4 sm:px-5 border-none rounded-md font-bold whitespace-nowrap shrink-0 ${
                  commentContent.trim() && isAuthenticated
                    ? 'bg-primary-cyan text-white cursor-pointer'
                    : 'bg-surface-hover text-muted cursor-not-allowed'
                }`}
              >
                등록
              </button>
            </form>

            <div className="flex flex-col gap-3">
              {activePost.comments?.map((comment) => (
                <div
                  key={comment.id}
                  className="p-3 sm:p-3.5 bg-surface rounded-lg border border-glass-border"
                >
                  <div className="flex flex-wrap justify-between items-start gap-2 mb-2">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 min-w-0">
                      <span className="font-bold text-[0.85rem] text-main min-w-0">
                        <span
                          className="cursor-pointer underline"
                          onClick={(e) => {
                            e.stopPropagation();
                            const name = comment.user?.nickname;
                            if (name) {
                              setNicknameMenuTarget({
                                nickname: name,
                                id: comment.id,
                                userId: comment.userId,
                                isComment: true,
                                x: e.clientX,
                                y: e.clientY,
                              });
                            }
                          }}
                        >
                          {comment.isAdmin ? (
                            <span className="bg-gradient-to-br from-[#FFD700] to-[#F7931A] bg-clip-text text-transparent font-bold mr-1.5 text-[0.9em]">
                              [M] 관리자
                            </span>
                          ) : (
                            <div className="flex items-center gap-1">
                              <div
                                className="w-5 h-5 rounded-full bg-cover bg-center bg-gradient-to-br from-primary-cyan/20 to-primary-purple/20 flex items-center justify-center text-[10px] shrink-0"
                                style={
                                  comment.user?.avatarUrl
                                    ? {
                                        backgroundImage: `url(${comment.user.avatarUrl})`,
                                      }
                                    : undefined
                                }
                              >
                                {!comment.user?.avatarUrl &&
                                  (comment.user?.nickname?.charAt(0) ||
                                    comment.userId.charAt(0))}
                              </div>
                              <span>
                                {comment.user?.nickname ||
                                  comment.userId.substring(0, 8)}
                              </span>
                              <EquippedBadgeIconOnly
                                badgeKey={comment.user?.equippedBadgeKey}
                              />
                            </div>
                          )}
                        </span>
                      </span>
                      {comment.userId === activePost.userId && (
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[0.68rem] font-bold bg-primary-cyan/15 text-primary-cyan border border-primary-cyan/25 leading-none select-none whitespace-nowrap shrink-0">
                          작성자
                        </span>
                      )}
                      <span className="text-xs sm:text-[0.82rem] text-muted whitespace-nowrap shrink-0">
                        {new Date(comment.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="flex gap-2 items-center shrink-0">
                      <button
                        onClick={() => handleCommentLike(comment.id)}
                        className={`bg-transparent border-none p-0 cursor-pointer flex items-center gap-1 text-xs whitespace-nowrap shrink-0 ${
                          comment.isLiked ? 'text-pink-400' : 'text-muted'
                        }`}
                      >
                        <svg
                          width="12"
                          height="12"
                          viewBox="0 0 24 24"
                          fill={comment.isLiked ? 'currentColor' : 'none'}
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                        </svg>
                        {comment._count?.likes || 0}
                      </button>
                      <span className="text-glass-border-strong">|</span>
                      <button
                        onClick={() => {
                          setCommentToReport(comment.id);
                        }}
                        className="bg-transparent border-none text-error text-xs cursor-pointer p-0 whitespace-nowrap shrink-0"
                      >
                        신고
                      </button>
                      {(comment.userId === userId ||
                        localStorage.getItem('mk')) && (
                        <>
                          <span className="text-glass-border-strong">|</span>
                          <button
                            onClick={() => handleCommentDelete(comment.id)}
                            className="bg-transparent border-none text-muted text-xs cursor-pointer p-0 whitespace-nowrap shrink-0 hover:text-main"
                          >
                            삭제
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  <p className="m-0 text-[0.95rem] leading-[1.65] text-main break-words">
                    {comment.content}
                  </p>

                  <div className="mt-2">
                    <button
                      onClick={() =>
                        setReplyingTo(
                          replyingTo === comment.id ? null : comment.id,
                        )
                      }
                      disabled={!isAuthenticated}
                      className={`bg-transparent border-none text-primary-cyan text-xs sm:text-[0.82rem] p-0 whitespace-nowrap shrink-0 ${
                        isAuthenticated
                          ? 'cursor-pointer opacity-100'
                          : 'cursor-not-allowed opacity-50'
                      }`}
                    >
                      {replyingTo === comment.id ? '취소' : '답글 달기'}
                    </button>
                  </div>
                  {replyingTo === comment.id && (
                    <form
                      onSubmit={(e) => handleReplySubmit(e, comment.id)}
                      className="flex gap-2 mt-2"
                    >
                      <input
                        type="text"
                        className="input-glow min-w-0 flex-1 min-h-[40px] sm:min-h-[44px] p-2 text-[0.85rem] placeholder:text-muted/80"
                        value={replyContent}
                        onChange={(e) => setReplyContent(e.target.value)}
                        placeholder="답글을 입력하세요..."
                        maxLength={200}
                      />
                      <button
                        type="submit"
                        disabled={!replyContent.trim()}
                        className={`min-h-[40px] sm:min-h-[44px] px-4 border-none rounded font-bold text-[0.85rem] whitespace-nowrap shrink-0 ${
                          replyContent.trim()
                            ? 'bg-primary-cyan text-white cursor-pointer'
                            : 'bg-surface-hover text-muted cursor-not-allowed'
                        }`}
                      >
                        등록
                      </button>
                    </form>
                  )}
                  {comment.replies && comment.replies.length > 0 && (
                    <div className="mt-3 pl-3 sm:pl-4 border-l-2 border-glass-border-strong flex flex-col gap-2">
                      {comment.replies.map((reply) => (
                        <div
                          key={reply.id}
                          className="p-2.5 bg-surface/60 rounded-md"
                        >
                          <div className="flex flex-wrap justify-between items-start gap-2 mb-1">
                            <div className="flex flex-wrap gap-x-2 gap-y-1 items-center min-w-0">
                              <span className="font-bold text-[0.82rem] text-main min-w-0">
                                <span
                                  className="cursor-pointer underline"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const name = reply.user?.nickname;
                                    if (name)
                                      setNicknameMenuTarget({
                                        nickname: name,
                                        id: reply.id,
                                        userId: reply.userId,
                                        isComment: true,
                                        x: e.clientX,
                                        y: e.clientY,
                                      });
                                  }}
                                >
                                  {reply.isAdmin ? (
                                    <span className="bg-gradient-to-br from-[#FFD700] to-[#F7931A] bg-clip-text text-transparent font-bold mr-1 text-[0.9em]">
                                      [M] 관리자
                                    </span>
                                  ) : (
                                    <div className="flex items-center gap-1">
                                      <div
                                        className="w-4 h-4 rounded-full bg-cover bg-center bg-gradient-to-br from-primary-cyan/20 to-primary-purple/20 flex items-center justify-center text-[9px] shrink-0"
                                        style={
                                          reply.user?.avatarUrl
                                            ? {
                                                backgroundImage: `url(${reply.user.avatarUrl})`,
                                              }
                                            : undefined
                                        }
                                      >
                                        {!reply.user?.avatarUrl &&
                                          (reply.user?.nickname?.charAt(0) ||
                                            reply.userId.charAt(0))}
                                      </div>
                                      <span>
                                        {reply.user?.nickname ||
                                          reply.userId.substring(0, 8)}
                                      </span>
                                      <EquippedBadgeIconOnly
                                        badgeKey={reply.user?.equippedBadgeKey}
                                      />
                                    </div>
                                  )}
                                </span>
                              </span>
                              {reply.userId === activePost.userId && (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[0.68rem] font-bold bg-primary-cyan/15 text-primary-cyan border border-primary-cyan/25 leading-none select-none whitespace-nowrap shrink-0">
                                  작성자
                                </span>
                              )}
                              <span className="text-xs sm:text-[0.82rem] text-muted whitespace-nowrap shrink-0">
                                {new Date(reply.createdAt).toLocaleDateString()}
                              </span>
                            </div>
                            <div className="flex gap-2 items-center shrink-0">
                              {(reply.userId === userId ||
                                localStorage.getItem('mk')) && (
                                <button
                                  onClick={() => handleCommentDelete(reply.id)}
                                  className="bg-transparent border-none text-muted text-xs cursor-pointer p-0 whitespace-nowrap shrink-0 hover:text-main"
                                >
                                  삭제
                                </button>
                              )}
                            </div>
                          </div>
                          <p className="m-0 text-[0.95rem] leading-[1.65] text-main break-words">
                            {reply.content}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <BoardSidebar
            highlights={highlights}
            loading={highlightsLoading}
            variant="mobile"
            onOpenPost={(id) => fetchPostDetail(id)}
            onSelectAiFilter={() => {
              setAiOnly(true);
              setPage(1);
              updateUrlParams(
                { aiOnly: 'true', page: null },
                { replace: true },
              );
            }}
            onSelectWinningCategory={() => {
              setCategory('WINNING');
              setViewMode('gallery');
              setAiOnly(false);
              setPage(1);
              updateUrlParams(
                { category: 'WINNING', view: null, aiOnly: null, page: null },
                { replace: true },
              );
            }}
          />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-stretch">
            <div
              style={
                !sidebarOpen && lockedBoardHeight
                  ? { minHeight: `${lockedBoardHeight}px` }
                  : undefined
              }
              className={`${sidebarOpen ? 'lg:col-span-8' : 'lg:col-span-12'} flex flex-col justify-between h-full ${!sidebarOpen && !lockedBoardHeight ? 'lg:min-h-[860px]' : ''}`}
            >
              <div className="flex-1">
                {loading ? (
                  <div
                    className="flex flex-col gap-2"
                    aria-busy="true"
                    aria-label="게시글 목록 로딩 중"
                  >
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <div
                        key={n}
                        className="rounded-xl border border-glass-border bg-card/75 px-4 py-3 animate-pulse space-y-2"
                      >
                        <div className="h-4 w-3/4 rounded bg-surface" />
                        <div className="h-3 w-1/3 rounded bg-surface" />
                      </div>
                    ))}
                  </div>
                ) : filteredPosts.length === 0 ? (
                  <div className="rounded-2xl border border-glass-border bg-card/75 flex flex-col items-center justify-center gap-2 py-16 px-4 text-center">
                    <p className="m-0 text-sm font-semibold text-muted">
                      조건에 맞는 게시글이 없습니다.
                    </p>
                    {(activeSearchQuery ||
                      aiOnly ||
                      rankFilter ||
                      roundFilter) && (
                      <button
                        type="button"
                        onClick={() => {
                          setRoundFilter('');
                          setRankFilter('');
                          setSearchQuery('');
                          setActiveSearchQuery('');
                          setAiOnly(false);
                          setPage(1);
                          updateUrlParams(
                            { aiOnly: null, page: null },
                            { replace: true },
                          );
                        }}
                        className="btn-outline mt-1 rounded-xl px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                      >
                        필터 초기화
                      </button>
                    )}
                  </div>
                ) : category === 'WINNING' && viewMode === 'gallery' ? (
                  <div
                    className={`grid grid-cols-1 sm:grid-cols-2 ${sidebarOpen ? '' : 'lg:grid-cols-3'} gap-4`}
                  >
                    {filteredPosts.map((post) => (
                      <BoardWinningGalleryCard
                        key={post.id}
                        post={post}
                        onOpenPost={(id) => fetchPostDetail(id)}
                      />
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col gap-2">
                    {filteredPosts.map((post, idx) => (
                      <React.Fragment key={post.id}>
                        <BoardPostRow
                          post={post}
                          activeCategory={category}
                          myPostsOnly={myPostsOnly}
                          isSelected={selectedPostIds.includes(post.id)}
                          onToggleSelect={(postId, checked) => {
                            if (checked) {
                              setSelectedPostIds((prev) => [...prev, postId]);
                            } else {
                              setSelectedPostIds((prev) =>
                                prev.filter((id) => id !== postId),
                              );
                            }
                          }}
                          onOpenPost={(id) => fetchPostDetail(id)}
                        />
                        {idx === 4 && (
                          <AdSenseBanner
                            slotKey="board_in_feed"
                            format="fluid"
                            variant="boardRow"
                            isYearlySubscribed={isYearlySubscribed}
                          />
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                )}
              </div>

              <BoardPagination
                page={page}
                limit={PAGE_LIMIT}
                total={totalPosts}
                onChangePage={(nextPage) => {
                  setPage(nextPage);
                  updateUrlParams(
                    { page: nextPage <= 1 ? null : String(nextPage) },
                    { replace: false },
                  );
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
              />
            </div>

            {sidebarOpen && (
              <div ref={sidebarRef} className="lg:col-span-4">
                <BoardSidebar
                  highlights={highlights}
                  loading={highlightsLoading}
                  variant="desktop"
                  onCollapseDesktop={toggleSidebar}
                  onOpenPost={(id) => fetchPostDetail(id)}
                  onSelectAiFilter={() => {
                    setAiOnly(true);
                    setPage(1);
                    updateUrlParams(
                      { aiOnly: 'true', page: null },
                      { replace: true },
                    );
                  }}
                  onSelectWinningCategory={() => {
                    setCategory('WINNING');
                    setViewMode('gallery');
                    setAiOnly(false);
                    setPage(1);
                    updateUrlParams(
                      {
                        category: 'WINNING',
                        view: null,
                        aiOnly: null,
                        page: null,
                      },
                      { replace: true },
                    );
                  }}
                />
              </div>
            )}
          </div>

          <div className="mt-1">
            <AdSenseBanner
              slotKey="board_in_feed"
              format="fluid"
              isYearlySubscribed={isYearlySubscribed}
            />
          </div>
        </div>
      )}

      {showReportModal && (
        <div className="fixed inset-0 bg-overlay flex justify-center items-center z-[9999] px-4">
          <div className="p-4 sm:p-6 max-w-[400px] w-full bg-card backdrop-blur-2xl border border-error/30 rounded-2xl shadow-glass animate-[zoomIn_0.25s_cubic-bezier(0.34,1.56,0.64,1)]">
            <h4 className="m-0 mb-3 text-error">게시글 신고</h4>
            <p className="text-[0.8rem] text-dim mb-4">
              신고 사유를 구체적으로 적어주세요. 허위 신고 시 조치가 취해질 수
              있습니다.
            </p>
            <form onSubmit={handleReport} className="flex flex-col gap-3">
              <textarea
                className="input-glow min-h-[100px] p-2.5"
                placeholder="신고 사유를 작성해주세요."
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
                required
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowReportModal(false)}
                  className="flex-1 h-9 bg-surface border border-glass-border text-dim rounded cursor-pointer hover:text-main hover:bg-surface-hover"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="flex-1 h-9 bg-error text-white border-none rounded cursor-pointer"
                >
                  신고 접수
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {commentToReport && (
        <div className="fixed inset-0 bg-overlay flex justify-center items-center z-[9999] px-4">
          <div className="p-4 sm:p-6 max-w-[400px] w-full bg-card backdrop-blur-2xl border border-error/30 rounded-2xl shadow-glass animate-[zoomIn_0.25s_cubic-bezier(0.34,1.56,0.64,1)]">
            <h4 className="m-0 mb-3 text-error">댓글 신고</h4>
            <p className="text-[0.8rem] text-dim mb-4">
              신고 사유를 구체적으로 적어주세요. 허위 신고 시 조치가 취해질 수
              있습니다.
            </p>
            <form
              onSubmit={handleCommentReportSubmit}
              className="flex flex-col gap-3"
            >
              <textarea
                className="input-glow min-h-[100px] p-2.5"
                placeholder="신고 사유를 작성해주세요."
                value={commentReportReason}
                onChange={(e) => setCommentReportReason(e.target.value)}
                required
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setCommentToReport(null);
                    setCommentReportReason('');
                  }}
                  className="flex-1 h-9 bg-surface border border-glass-border text-dim rounded cursor-pointer hover:text-main hover:bg-surface-hover"
                >
                  취소
                </button>
                <button
                  type="submit"
                  className="flex-1 h-9 bg-error text-white border-none rounded cursor-pointer"
                >
                  신고 접수
                </button>
              </div>
            </form>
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

      {userProfileUserId && (
        <UserProfileModal
          userId={userProfileUserId}
          onClose={() => setUserProfileUserId(null)}
        />
      )}

      {nicknameMenuTarget &&
        createPortal(
          <>
            <div
              className="fixed inset-0 z-[999999]"
              onClick={() => setNicknameMenuTarget(null)}
            />
            <div
              className="fixed bg-modal border border-glass-border rounded-lg p-2 flex flex-col gap-1 z-[1000000] min-w-[120px] shadow-glass backdrop-blur-xl"
              style={{
                top: Math.min(nicknameMenuTarget.y, window.innerHeight - 105),
                left: Math.min(
                  Math.max(12, nicknameMenuTarget.x),
                  window.innerWidth - 136,
                ),
              }}
            >
              <button
                className="py-2 px-3 bg-transparent border-none text-main text-left cursor-pointer rounded hover:bg-surface-hover"
                onClick={() => {
                  setUserProfileUserId(nicknameMenuTarget.userId);
                  setNicknameMenuTarget(null);
                }}
              >
                정보보기
              </button>
              <button
                className="py-2 px-3 bg-transparent border-none text-error text-left cursor-pointer rounded hover:bg-surface-hover"
                onClick={() => {
                  setNicknameToReport({
                    nickname: nicknameMenuTarget.nickname,
                    id: nicknameMenuTarget.id,
                    isComment: nicknameMenuTarget.isComment,
                  });
                  setNicknameMenuTarget(null);
                }}
              >
                신고하기
              </button>
            </div>
          </>,
          document.body,
        )}

      {nicknameToReport && (
        <div
          className="fixed inset-0 bg-overlay backdrop-blur-xs flex items-center justify-center z-[1000]"
          onClick={() => setNicknameToReport(null)}
        >
          <div
            className="bg-modal border border-glass-border rounded-2xl p-4 sm:p-6 w-[90%] max-w-[400px] shadow-glass"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="m-0 mb-4 text-xl font-semibold text-main">
              닉네임 신고하기
            </h3>
            <p className="m-0 mb-4 text-[0.85rem] text-dim">
              신고 대상:{' '}
              <strong className="text-main">{nicknameToReport.nickname}</strong>
            </p>
            <textarea
              placeholder="불건전 닉네임 신고 사유를 입력해주세요. (선택사항)"
              value={nicknameReportReason}
              onChange={(e) => setNicknameReportReason(e.target.value)}
              className="w-full h-20 bg-input border border-glass-border rounded-lg p-3 text-main mb-4 resize-none"
            />
            <div className="flex gap-3">
              <button
                className="btn-secondary flex-1 p-2.5 cursor-pointer bg-surface border border-glass-border text-main rounded"
                onClick={() => setNicknameToReport(null)}
              >
                취소
              </button>
              <button
                className="btn-primary flex-1 p-2.5 bg-error border-none text-white rounded cursor-pointer"
                onClick={submitNicknameReport}
              >
                신고하기
              </button>
            </div>
          </div>
        </div>
      )}
      {modalPreviewImage &&
        createPortal(
          (() => {
            const isPdfPreview = /\.pdf$/i.test(
              modalPreviewImage.split('?')[0],
            );
            return (
              <div
                className="fixed inset-0 bg-overlay z-[999999] flex items-center justify-center backdrop-blur-xs"
                onClick={() => setModalPreviewImage(null)}
              >
                <div
                  className={
                    isPdfPreview
                      ? 'relative w-screen h-screen flex flex-col'
                      : 'relative max-w-[90%] max-h-[90%]'
                  }
                  onClick={(e) => e.stopPropagation()}
                >
                  {!isPdfPreview && (
                    <button
                      className="absolute -top-10 right-0 bg-surface-hover border border-glass-border text-main w-8 h-8 rounded-full text-lg cursor-pointer flex items-center justify-center z-10"
                      onClick={() => setModalPreviewImage(null)}
                    >
                      ×
                    </button>
                  )}
                  {isPdfPreview ? (
                    <>
                      <div className="flex items-center justify-between bg-modal border-b border-glass-border px-4 py-2.5 text-main shrink-0">
                        <span className="text-xs sm:text-sm font-bold">
                          PDF 문서 미리보기
                        </span>
                        <button
                          type="button"
                          onClick={() => setModalPreviewImage(null)}
                          className="px-3 py-1 rounded-lg bg-surface hover:bg-surface-hover border border-glass-border text-xs font-bold text-main cursor-pointer"
                        >
                          ✕ 닫기
                        </button>
                      </div>
                      {showPdfNotice && (
                        <div className="hidden sm:block absolute top-14 left-1/2 -translate-x-1/2 bg-modal text-main py-2 px-4 rounded-[20px] text-[0.9rem] pointer-events-none z-10 backdrop-blur-xs shadow-glass animate-[fadeInOut_2s_ease-in-out_forwards]">
                          ESC 키를 눌러 닫을 수 있습니다
                        </div>
                      )}
                      <iframe
                        src={modalPreviewImage}
                        title="PDF Preview"
                        className="w-full flex-1 border-none bg-white"
                      />
                    </>
                  ) : (
                    <img
                      src={modalPreviewImage}
                      alt="Preview"
                      className="max-w-full max-h-[80vh] object-contain rounded-lg shadow-glass"
                    />
                  )}
                </div>
              </div>
            );
          })(),
          document.body,
        )}
      {showPostPreviewModal &&
        createPortal(
          <div
            className="fixed inset-0 bg-overlay z-[999999] flex items-center justify-center backdrop-blur-xs"
            onClick={() => setShowPostPreviewModal(false)}
          >
            <div
              className="relative w-[90%] max-w-[800px] max-h-[85vh] bg-modal rounded-xl border border-glass-border flex flex-col shadow-glass backdrop-blur-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center py-4 px-5 border-b border-glass-border">
                <h3 className="m-0 text-main text-[1.1rem]">글 미리보기</h3>
                <button
                  className="bg-transparent border-none text-dim text-2xl leading-none cursor-pointer hover:text-main"
                  onClick={() => setShowPostPreviewModal(false)}
                >
                  ×
                </button>
              </div>
              <div className="p-4 sm:p-5 overflow-y-auto text-main text-base sm:text-[1.05rem] leading-[1.8] tracking-[-0.01em] text-left flex flex-col gap-5">
                <BoardContentViewer
                  content={content}
                  contentFormat="HTML"
                  renderLegacyContent={(text) => (
                    <div className="whitespace-pre-wrap">
                      {renderContentWithImages(text)}
                    </div>
                  )}
                />
                {selectedArchiveLinks.length > 0 && (
                  <div className="pt-4 border-t border-glass-border flex flex-col gap-2.5">
                    <div className="flex items-center gap-2">
                      <ArchiveBoxIcon
                        size={16}
                        className="text-primary-cyan shrink-0"
                      />
                      <h5 className="m-0 text-sm sm:text-base font-bold text-main">
                        첨부된 보관함 번호
                      </h5>
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-extrabold bg-primary-cyan/12 text-primary-cyan border border-primary-cyan/25 tabular-nums whitespace-nowrap shrink-0">
                        {selectedArchiveLinks.length}
                      </span>
                    </div>
                    <div className="flex flex-col gap-2">
                      {selectedArchiveLinks.map((link, idx) => (
                        <PostArchiveLinkCard
                          key={
                            link.id ?? `${link.itemType}-${link.itemId ?? idx}`
                          }
                          item={link}
                        />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body,
        )}

      <ArchiveLinkPickerModal
        isOpen={isArchivePickerOpen}
        onClose={() => setIsArchivePickerOpen(false)}
        selectedKeys={selectedArchiveKeys}
        maxCount={Math.max(0, 5 - detachedArchiveCount)}
        onConfirm={handleConfirmArchiveLinks}
      />
    </div>
  );
}

export default Board;
