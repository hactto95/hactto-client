import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchArchive } from '../../services/archiveApi';
import type { ArchiveFolder, ArchiveItemSummary } from '../../types/archive';
import type { UserChatSanction } from '../../types/chatLounge';
import { getLottoBallColorClass } from '../../utils/lottoMessageParser';
import { MyPredictionPickerModal } from '../Analyze/MyPredictionPickerModal';
import { ArchiveBoxIcon, LockIcon, LottoBallIcon } from './LoungeIcons';

const MAX_MESSAGE_LENGTH = 500;
const MAX_TEXTAREA_HEIGHT = 132;
const ALL_LOTTO_NUMBERS = Array.from({ length: 45 }, (_, i) => i + 1);

interface ChatInputBarProps {
  isAuthenticated: boolean;
  activeSanction?: UserChatSanction | null;
  disabled?: boolean;
  sending?: boolean;
  compact?: boolean;
  onSendText: (content: string) => Promise<void>;
  onSendLottoShare: (
    numbers: number[],
    label?: string,
    note?: string,
  ) => Promise<void>;
}

function formatSanctionExpiry(expiresAt: string | null): string {
  if (!expiresAt) return '영구 제재';
  const d = new Date(expiresAt);
  if (Number.isNaN(d.getTime())) return '해제 예정 미정';
  return `${d.toLocaleString('ko-KR', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })} 해제 예정`;
}

export function ChatInputBar({
  isAuthenticated,
  activeSanction = null,
  disabled = false,
  sending = false,
  compact = false,
  onSendText,
  onSendLottoShare,
}: ChatInputBarProps) {
  const [text, setText] = useState('');
  const [showPicker, setShowPicker] = useState(false);
  const [selectedNumbers, setSelectedNumbers] = useState<number[]>([]);
  const [shareLabel, setShareLabel] = useState('');
  const [shareNote, setShareNote] = useState('');
  const [showArchiveModal, setShowArchiveModal] = useState(false);
  const [archiveItems, setArchiveItems] = useState<ArchiveItemSummary[]>([]);
  const [archiveFolders, setArchiveFolders] = useState<ArchiveFolder[]>([]);
  const [archiveLoading, setArchiveLoading] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const handleOpenArchiveModal = useCallback(async () => {
    setShowArchiveModal(true);
    setArchiveLoading(true);
    try {
      const data = await fetchArchive();
      setArchiveItems(data.items);
      setArchiveFolders(data.folders);
    } catch {
      // ignore archive fetch failure
    } finally {
      setArchiveLoading(false);
    }
  }, []);

  const handleSelectArchivePrediction = useCallback(
    (numbers: number[], label: string) => {
      const uniqueSorted = Array.from(
        new Set(numbers.filter((n) => n >= 1 && n <= 45)),
      )
        .slice(0, 6)
        .sort((a, b) => a - b);
      setSelectedNumbers(uniqueSorted);
      if (label.trim()) {
        setShareLabel(label.trim().slice(0, 40));
      }
      setShowArchiveModal(false);
    },
    [],
  );

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const nextHeight = Math.min(el.scrollHeight, MAX_TEXTAREA_HEIGHT);
    el.style.height = `${nextHeight}px`;
    el.style.overflowY =
      el.scrollHeight > MAX_TEXTAREA_HEIGHT ? 'auto' : 'hidden';
  }, [text]);

  if (!isAuthenticated) {
    return (
      <div className="border-t border-glass-border bg-surface/60 px-4 py-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-glass-border bg-card px-4 py-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-muted">
            <LockIcon className="h-4 w-4 shrink-0 text-primary-cyan" />
            <span>로그인하고 실시간 토론에 참여해보세요</span>
          </div>
          <Link
            to="/login"
            state={{ from: '/lounge' }}
            className="shrink-0 rounded-xl bg-primary-cyan px-4 py-2 text-xs font-bold text-white no-underline shadow-xs transition-all hover:brightness-105"
          >
            로그인하기
          </Link>
        </div>
      </div>
    );
  }

  if (activeSanction) {
    const actionLabel =
      activeSanction.type === 'BAN' ? '이용 정지' : '채팅 금지';
    return (
      <div className="border-t border-glass-border bg-surface/60 px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2.5">
          <div className="flex items-start gap-2 min-w-0">
            <LockIcon className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <div className="min-w-0">
              <div className="text-xs font-extrabold text-rose-400">
                {actionLabel} 상태입니다 (
                {formatSanctionExpiry(activeSanction.expiresAt)})
              </div>
              {activeSanction.reason && (
                <div className="mt-0.5 text-[11px] text-muted">
                  사유: {activeSanction.reason}
                </div>
              )}
              {(() => {
                const list =
                  activeSanction.targetMessageContents &&
                  activeSanction.targetMessageContents.length > 0
                    ? activeSanction.targetMessageContents
                    : activeSanction.targetMessageContent
                      ? [activeSanction.targetMessageContent]
                      : [];
                if (list.length === 0) return null;
                return (
                  <div className="mt-1 flex flex-wrap items-center gap-1">
                    <span className="text-[11px] font-semibold text-rose-400/90">
                      대상 채팅{list.length > 1 ? `(${list.length}건)` : ''}:
                    </span>
                    {list.map((msg, idx) => (
                      <span
                        key={idx}
                        className="inline-block max-w-[260px] truncate rounded-lg border border-rose-500/30 bg-rose-500/10 px-2 py-0.5 text-[11px] text-main/90"
                        title={msg}
                      >
                        {msg}
                      </span>
                    ))}
                  </div>
                );
              })()}
            </div>
          </div>
          <Link
            to="/support?type=CHAT_SANCTION"
            className="shrink-0 rounded-lg border border-rose-500/35 bg-card/80 px-2.5 py-1 text-[11px] font-bold text-rose-400 no-underline hover:bg-rose-500/15"
          >
            1:1 제재 해제 문의
          </Link>
        </div>
      </div>
    );
  }

  const toggleNumber = (num: number) => {
    setSelectedNumbers((prev) => {
      if (prev.includes(num)) {
        return prev.filter((n) => n !== num);
      }
      if (prev.length >= 6) return prev;
      return [...prev, num].sort((a, b) => a - b);
    });
  };

  const handleQuickRandom = () => {
    const pool = [...ALL_LOTTO_NUMBERS];
    const picked: number[] = [];
    while (picked.length < 6 && pool.length > 0) {
      const idx = Math.floor(Math.random() * pool.length);
      picked.push(pool.splice(idx, 1)[0]);
    }
    setSelectedNumbers(picked.sort((a, b) => a - b));
  };

  const handleTextSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || sending || disabled) return;
    setText('');
    await onSendText(trimmed);
    requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void handleTextSubmit();
    }
  };

  const handleShareSubmit = async () => {
    if (selectedNumbers.length !== 6 || sending || disabled) return;
    await onSendLottoShare(
      selectedNumbers,
      shareLabel.trim() || undefined,
      shareNote.trim() || undefined,
    );
    setSelectedNumbers([]);
    setShareLabel('');
    setShareNote('');
    setShowPicker(false);
  };

  return (
    <div className="border-t border-glass-border bg-card/95 px-3.5 py-3 sm:px-4">
      {/* Toggleable 6-Number Lotto Picker */}
      {showPicker && (
        <div className="mb-3 rounded-2xl border border-primary-cyan/35 bg-surface/85 p-3.5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-main">
                <LottoBallIcon className="h-3.5 w-3.5 text-primary-cyan" />
                <span>공유할 6개 번호 선택 ({selectedNumbers.length}/6)</span>
              </span>
              <div className="flex items-center gap-1">
                {selectedNumbers.map((n) => (
                  <span
                    key={n}
                    className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-extrabold ring-1 ${getLottoBallColorClass(n)}`}
                  >
                    {n}
                  </span>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => void handleOpenArchiveModal()}
                className="inline-flex items-center gap-1 cursor-pointer rounded-lg border border-primary-cyan/35 bg-primary-cyan/10 px-2 py-1 text-[11px] font-bold text-primary-cyan hover:bg-primary-cyan/20 transition-colors"
              >
                <ArchiveBoxIcon className="h-3 w-3" />
                <span>내 보관함</span>
              </button>
              <button
                type="button"
                onClick={handleQuickRandom}
                className="cursor-pointer rounded-lg border border-glass-border bg-card px-2 py-1 text-[11px] font-bold text-primary-cyan hover:bg-surface-hover"
              >
                자동 6수
              </button>
              <button
                type="button"
                onClick={() => setSelectedNumbers([])}
                className="cursor-pointer rounded-lg border border-glass-border bg-card px-2 py-1 text-[11px] font-semibold text-muted hover:bg-surface-hover"
              >
                초기화
              </button>
              <button
                type="button"
                onClick={() => setShowPicker(false)}
                className="cursor-pointer rounded-lg border-none bg-transparent px-1.5 py-1 text-xs text-dim hover:text-main"
              >
                ✕
              </button>
            </div>
          </div>

          {/* 1~45 Grid */}
          <div className="grid grid-cols-9 sm:grid-cols-15 gap-1.5 mb-3">
            {ALL_LOTTO_NUMBERS.map((num) => {
              const isSelected = selectedNumbers.includes(num);
              const isFull = !isSelected && selectedNumbers.length >= 6;
              return (
                <button
                  key={num}
                  type="button"
                  disabled={isFull}
                  onClick={() => toggleNumber(num)}
                  className={`flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-[11px] font-extrabold transition-all ${
                    isSelected
                      ? `ring-2 ring-offset-1 ring-offset-card scale-105 ${getLottoBallColorClass(num)}`
                      : 'border border-glass-border bg-card text-muted hover:border-primary-cyan/50 hover:text-main disabled:opacity-35 disabled:cursor-not-allowed'
                  }`}
                >
                  {num}
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-2.5">
            <input
              type="text"
              value={shareLabel}
              onChange={(e) => setShareLabel(e.target.value.slice(0, 60))}
              placeholder="조합 제목 (선택, 예: 이월수 조합)"
              className="w-full box-border rounded-xl border border-glass-border bg-input px-3 py-1.5 text-xs text-main focus:border-primary-cyan focus:outline-none"
            />
            <input
              type="text"
              value={shareNote}
              onChange={(e) =>
                setShareNote(e.target.value.slice(0, MAX_MESSAGE_LENGTH))
              }
              placeholder="한줄 코멘트 (선택)"
              className="w-full box-border rounded-xl border border-glass-border bg-input px-3 py-1.5 text-xs text-main focus:border-primary-cyan focus:outline-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={selectedNumbers.length !== 6 || sending || disabled}
              onClick={() => void handleShareSubmit()}
              className="cursor-pointer rounded-xl border-none bg-primary-cyan px-4 py-1.5 text-xs font-bold text-white shadow-xs transition-all hover:brightness-105 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {sending ? '공유 중...' : '6번호 조합 공유하기'}
            </button>
          </div>
        </div>
      )}

      {/* Main Text Input Row (KakaoTalk-style auto-growing composer) */}
      <form onSubmit={handleTextSubmit} className="flex items-end gap-2">
        <button
          type="button"
          onClick={() => setShowPicker((prev) => !prev)}
          disabled={disabled}
          className={`inline-flex h-10 items-center gap-1.5 shrink-0 cursor-pointer rounded-xl border px-3 text-xs font-bold transition-colors ${
            showPicker
              ? 'border-primary-cyan bg-primary-cyan/15 text-primary-cyan'
              : 'border-glass-border bg-surface text-muted hover:border-primary-cyan/40 hover:text-main'
          }`}
          title="6개 로또 번호 조합 카드 공유"
        >
          <LottoBallIcon className="h-3.5 w-3.5" />
          <span>번호 공유</span>
        </button>

        <div className="flex min-h-10 flex-1 items-center gap-2 rounded-xl border border-glass-border bg-input px-3 py-2 transition-colors focus-within:border-primary-cyan">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) =>
              setText(e.target.value.slice(0, MAX_MESSAGE_LENGTH))
            }
            onKeyDown={handleKeyDown}
            rows={1}
            disabled={disabled}
            readOnly={sending}
            placeholder={
              compact
                ? '메시지 입력 (#7 공 변환)'
                : '메시지를 입력하세요 (#7 로또 공 변환)'
            }
            className={`block max-h-[132px] min-h-[22px] w-full flex-1 resize-none overflow-hidden border-none bg-transparent p-0 leading-[22px] text-main placeholder:text-dim focus:outline-none ${
              compact ? 'text-xs placeholder:truncate' : 'text-sm'
            }`}
          />
          {(!compact || text.length > 0) && (
            <span
              className={`shrink-0 pb-0.5 text-[10px] font-mono tabular-nums select-none ${
                text.length >= MAX_MESSAGE_LENGTH ? 'text-error' : 'text-dim'
              }`}
            >
              {text.length}/{MAX_MESSAGE_LENGTH}
            </span>
          )}
        </div>

        <button
          type="submit"
          disabled={!text.trim() || sending || disabled}
          className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center rounded-xl border-none bg-primary-cyan px-4 text-sm font-bold text-white shadow-xs transition-all hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {sending ? '전송...' : '전송'}
        </button>
      </form>
      <MyPredictionPickerModal
        isOpen={showArchiveModal}
        targetGameLabel="토론방 공유"
        items={archiveItems}
        folders={archiveFolders}
        loading={archiveLoading}
        onClose={() => setShowArchiveModal(false)}
        onSelect={handleSelectArchivePrediction}
      />
    </div>
  );
}
