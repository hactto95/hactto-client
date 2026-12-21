import React, { useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { API_BASE_URL } from '../utils';
import { LottoBalls } from './LottoBall';

export interface ScannedLottoResult {
  episode: number | null;
  games: number[][];
  verificationType?: 'QR' | 'ONLINE_OCR';
}

interface LottoScanModalProps {
  isOpen: boolean;
  onClose: () => void;
  onScanned: (result: ScannedLottoResult) => void;
  confirmLabel?: string;
}

export function LottoScanModal({
  isOpen,
  onClose,
  onScanned,
  confirmLabel = '선택한 게임 적용하기',
}: LottoScanModalProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [scanning, setScanning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ScannedLottoResult | null>(null);
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(
    new Set(),
  );

  if (!isOpen) return null;

  const resetState = () => {
    setScanning(false);
    setErrorMsg(null);
    setResult(null);
    setSelectedIndices(new Set());
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleClose = () => {
    resetState();
    onClose();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setScanning(true);
    setErrorMsg(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append('file', file);

      const res = await fetch(`${API_BASE_URL}/personal-analysis/scan-ticket`, {
        method: 'POST',
        body: formData,
      });

      const json = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(
          json?.message ||
            '로또 번호를 인식하지 못했습니다. 실물 QR 용지 또는 온라인 구매용지 캡처 이미지로 다시 시도해 주세요.',
        );
      }

      const payload = (json?.data || json) as ScannedLottoResult;
      if (!payload?.games || payload.games.length === 0) {
        throw new Error('용지에서 유효한 로또 번호를 추출하지 못했습니다.');
      }

      setResult(payload);
      setSelectedIndices(new Set(payload.games.map((_, idx) => idx)));
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : '이미지 스캔 중 오류가 발생했습니다.',
      );
    } finally {
      setScanning(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const toggleIndex = (idx: number) => {
    setSelectedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(idx)) next.delete(idx);
      else next.add(idx);
      return next;
    });
  };

  const handleApply = () => {
    if (!result) return;
    const filteredGames = result.games.filter((_, idx) =>
      selectedIndices.has(idx),
    );
    if (filteredGames.length === 0) return;

    onScanned({
      episode: result.episode,
      games: filteredGames,
      verificationType: result.verificationType,
    });
    resetState();
    onClose();
  };

  return createPortal(
    <div
      className="admin-modal-overlay z-100000"
      role="dialog"
      aria-modal="true"
      aria-label="로또 용지 QR 스캔"
    >
      <div className="glass-card relative w-[94%] max-w-[540px] max-h-[88dvh] overflow-y-auto p-5 sm:p-7 text-left">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-cyan/12 px-2.5 py-0.5 text-[0.7rem] font-bold text-primary-cyan">
              QR · 온라인 용지 자동 인식
            </span>
            <h2 className="m-0 mt-1.5 text-lg font-extrabold text-main sm:text-xl">
              로또 용지 사진 스캔
            </h2>
            <p className="m-0 mt-1 text-xs text-muted">
              실물 로또 용지(QR) 사진이나 동행복권 온라인 구매내역 캡처 이미지를
              올리면 최대 5게임을 자동으로 추출합니다.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="secondary-btn h-8 w-8 shrink-0 rounded-full p-0"
            aria-label="닫기"
          >
            ✕
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="hidden"
        />

        {!result ? (
          <div className="flex flex-col gap-3">
            <button
              type="button"
              disabled={scanning}
              onClick={() => fileInputRef.current?.click()}
              className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary-cyan/35 bg-surface/70 px-6 py-10 text-center transition-all hover:border-primary-cyan hover:bg-surface-hover disabled:opacity-60"
            >
              {scanning ? (
                <>
                  <div className="spinner !m-0" />
                  <span className="text-sm font-bold text-main">
                    로또 용지 번호를 인식하는 중...
                  </span>
                </>
              ) : (
                <>
                  <svg
                    width="32"
                    height="32"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="text-primary-cyan"
                  >
                    <rect x="3" y="3" width="7" height="7" />
                    <rect x="14" y="3" width="7" height="7" />
                    <rect x="3" y="14" width="7" height="7" />
                    <path d="M14 14h3v3h-3z" />
                    <path d="M17 17h4v4h-4z" />
                    <path d="M21 14v.01" />
                  </svg>
                  <span className="text-sm font-bold text-main">
                    실물 용지 또는 온라인 구매내역 이미지 선택
                  </span>
                  <span className="text-xs text-dim">
                    종이 용지(QR 코드) · 동행복권 온라인 구매내역 캡처 모두
                    인식됩니다 (JPG/PNG, 최대 10MB)
                  </span>
                </>
              )}
            </button>

            {errorMsg && (
              <div className="rounded-xl border border-error/30 bg-error/10 p-3.5 text-xs leading-relaxed text-error">
                <div className="font-bold">스캔에 실패했습니다</div>
                <p className="m-0 mt-1">{errorMsg}</p>
                <div className="mt-2.5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="cursor-pointer rounded-lg border border-error/40 bg-transparent px-3 py-1.5 text-xs font-bold text-error hover:bg-error/10"
                  >
                    다시 촬영/업로드
                  </button>
                  <button
                    type="button"
                    onClick={handleClose}
                    className="cursor-pointer rounded-lg border border-glass-border bg-card px-3 py-1.5 text-xs font-semibold text-main hover:bg-surface-hover"
                  >
                    직접 번호 입력으로 전환
                  </button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between rounded-xl bg-primary-cyan/10 px-3.5 py-2.5 text-xs font-bold text-primary-cyan">
              <span>
                {result.episode
                  ? `제 ${result.episode}회차 용지 인식 완료`
                  : '로또 용지 인식 완료'}
              </span>
              <span>총 {result.games.length}게임 추출</span>
            </div>

            <div className="flex flex-col gap-2.5">
              {result.games.map((nums, idx) => {
                const checked = selectedIndices.has(idx);
                return (
                  <label
                    key={idx}
                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-xl border p-3 transition-all ${
                      checked
                        ? 'border-primary-cyan/50 bg-primary-cyan/5'
                        : 'border-glass-border bg-surface opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleIndex(idx)}
                      />
                      <span className="text-xs font-extrabold text-muted">
                        GAME {String.fromCharCode(65 + idx)}
                      </span>
                    </div>
                    <LottoBalls numbers={nums} size="sm" />
                  </label>
                );
              })}
            </div>

            <div className="flex items-center justify-between gap-2 pt-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="btn-outline cursor-pointer rounded-xl px-3.5 py-2 text-xs font-semibold"
              >
                다른 용지 스캔
              </button>
              <button
                type="button"
                disabled={selectedIndices.size === 0}
                onClick={handleApply}
                className="btn-submit cursor-pointer rounded-xl px-4 py-2 text-xs font-bold disabled:opacity-50"
              >
                {confirmLabel} ({selectedIndices.size}게임)
              </button>
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
