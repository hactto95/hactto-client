import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import {
  AD_SLOTS,
  ADSENSE_CLIENT_ID,
  isSlotActive,
  shouldHideAdsForSubscriber,
  type AdSlotKey,
} from '../config/adSlots';

interface AdSenseBannerProps {
  slotKey: AdSlotKey;
  format?: 'auto' | 'fluid' | 'rectangle' | 'vertical' | 'horizontal';
  responsive?: 'true' | 'false';
  style?: React.CSSProperties;
  fallbackVariant?: 'default' | 'minigame';
  isYearlySubscribed?: boolean;
  showHouseFallbackInReview?: boolean;
  variant?: 'default' | 'boardRow';
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

const AdFallback: React.FC<{
  format: string;
  variant?: 'default' | 'minigame';
}> = ({ format, variant = 'default' }) => {
  const navigate = useNavigate();
  const isVertical = format === 'vertical' || format === 'rectangle';
  const isMinigame = variant === 'minigame';

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    navigate(isMinigame ? '/minigame' : '/generate');
  };

  if (isVertical) {
    if (isMinigame) {
      return (
        <div
          className="ad-fallback-container ad-fallback-vertical ad-fallback-minigame"
          onClick={handleClick}
        >
          <div className="ad-title-wrap">
            <div className="ad-subtitle">DAILY REWARD MISSION</div>
            <div className="ad-title">Mini Game</div>
            <div className="ad-badge">매일 최대 40 HON</div>
          </div>

          <div className="ad-minigame-cards">
            <div className="ad-minigame-chip chip-1">
              <span className="chip-label">지식 퀴즈</span>
            </div>
            <div className="ad-minigame-chip chip-2">
              <span className="chip-label">메모리 매치</span>
            </div>
            <div className="ad-minigame-chip chip-3">
              <span className="chip-label">번호 추리</span>
            </div>
            <div className="ad-minigame-chip chip-4">
              <span className="chip-label">로또 캐처</span>
            </div>
          </div>

          <div className="ad-desc">
            4종 미니게임 올클리어하고{'\n'}
            <strong>무료 HON 보상</strong>을 받아가세요!
          </div>
          <button type="button" className="ad-button" onClick={handleClick}>
            미니게임 도전 →
          </button>
        </div>
      );
    }

    return (
      <div
        className="ad-fallback-container ad-fallback-vertical"
        onClick={handleClick}
      >
        <div className="ad-title-wrap">
          <div className="ad-subtitle">AI LOTTO ANALYTICS</div>
          <div className="ad-title">Hactto</div>
          <div className="ad-badge">GRAND OPEN</div>
        </div>

        <div className="ad-balls-container">
          <div className="ad-ball ball-1">7</div>
          <div className="ad-ball ball-2">14</div>
          <div className="ad-ball ball-3">25</div>
          <div className="ad-ball ball-4">32</div>
          <div className="ad-ball ball-5">38</div>
          <div className="ad-ball ball-6">45</div>
        </div>

        <div className="ad-desc">
          AI 패턴 분석과 가중치 필터링으로{'\n'}
          <strong>더 스마트한 예측</strong>을 시작해 보세요.
        </div>
        <button type="button" className="ad-button" onClick={handleClick}>
          분석하러 가기 →
        </button>
      </div>
    );
  }

  return (
    <div
      className="ad-fallback-container ad-fallback-horizontal"
      onClick={handleClick}
    >
      <div className="ad-left">
        <span className="ad-logo">Hactto</span>
        <div className="ad-divider" />
        <div className="ad-text-content">
          <span className="ad-tagline">
            차세대 로또 분석 <span>Hactto</span>
          </span>
          <span className="ad-subtag">14종 통계 알고리즘 및 퀀트 리포트</span>
        </div>
      </div>
      <div className="ad-right">
        <div className="ad-mini-balls">
          <div className="ad-mini-ball b1" />
          <div className="ad-mini-ball b2" />
          <div className="ad-mini-ball b3" />
        </div>
        <button type="button" className="ad-button" onClick={handleClick}>
          바로가기
        </button>
      </div>
    </div>
  );
};

const HacttoYoutubePromoBanner: React.FC<{
  compact?: boolean;
  boardRow?: boolean;
}> = ({ compact = false, boardRow = false }) => {
  if (boardRow) {
    return (
      <a
        href="https://www.youtube.com/@hactto95"
        target="_blank"
        rel="noopener noreferrer"
        className="group flex w-full items-center justify-between gap-3 rounded-xl border border-rose-500/25 bg-linear-to-r from-card/90 via-card/90 to-rose-500/[0.08] px-3.5 py-2.5 sm:px-4 sm:py-3 no-underline transition-all duration-150 hover:border-rose-500/50 hover:shadow-xs"
      >
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-600 text-white shadow-xs transition-transform duration-150 group-hover:scale-105">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
            </svg>
          </div>
          <div className="min-w-0 text-left flex flex-col gap-0.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="shrink-0 rounded-md border border-rose-500/35 bg-rose-500/12 px-1.5 py-0.5 text-[10px] font-bold leading-none text-rose-400">
                AD · YOUTUBE
              </span>
              <span className="truncate text-[0.93rem] sm:text-[0.96rem] font-semibold tracking-tight text-main group-hover:text-rose-400 transition-colors">
                HACTTO95 유튜브에서 매주 로또 데이터 분석 쇼츠 보기
              </span>
            </div>
            <span className="text-[11.5px] text-dim truncate">
              공식 채널 · 역대 패턴 백테스트 &amp; 회차별 퀀트 요약
            </span>
          </div>
        </div>

        <span className="shrink-0 whitespace-nowrap rounded-lg bg-rose-600 px-3 py-1.5 text-[11px] font-bold text-white transition-colors group-hover:bg-rose-500">
          채널 보기 →
        </span>
      </a>
    );
  }

  return (
    <a
      href="https://www.youtube.com/@hactto95"
      target="_blank"
      rel="noopener noreferrer"
      className={`group flex w-full items-center justify-between gap-3 rounded-2xl border border-rose-500/25 bg-linear-to-r from-surface/95 via-card/95 to-rose-500/10 no-underline transition-all duration-200 hover:border-rose-500/50 hover:shadow-md ${
        compact ? 'px-4 py-3' : 'px-5 py-4 sm:px-6 sm:py-5'
      }`}
    >
      <div className="flex min-w-0 items-center gap-3.5">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white shadow-sm transition-transform duration-200 group-hover:scale-105">
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
          >
            <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
          </svg>
        </div>
        <div className="min-w-0 text-left">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="rounded-md bg-rose-500/15 px-2 py-0.5 text-[0.65rem] font-extrabold tracking-wider text-rose-500 uppercase">
              YOUTUBE · HACTTO95
            </span>
            <span className="text-[0.7rem] font-medium text-dim">
              공식 채널
            </span>
          </div>
          <div className="mt-1 truncate text-sm font-bold text-main sm:text-[0.95rem]">
            HACTTO95 유튜브에서 매주 로또 데이터 분석 쇼츠 보기
          </div>
          {!compact && (
            <div className="mt-0.5 text-xs text-muted">
              역대 패턴 백테스트 · 회차별 퀀트 요약 · 당첨 통계 리포트가 매주
              업로드됩니다.
            </div>
          )}
        </div>
      </div>

      <span className="shrink-0 whitespace-nowrap rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white transition-colors group-hover:bg-rose-500">
        채널 보기 →
      </span>
    </a>
  );
};

export const AdSenseBanner: React.FC<AdSenseBannerProps> = ({
  slotKey,
  format,
  responsive = 'true',
  style,
  fallbackVariant = 'default',
  isYearlySubscribed = false,
  variant = 'default',
}) => {
  const isBoardRow = variant === 'boardRow';
  const { adSlotFlags } = useApp();
  const isSlotEnabledByAdmin = adSlotFlags[slotKey] !== false;
  const config = AD_SLOTS[slotKey];
  const active = isSlotActive(slotKey, isYearlySubscribed, adSlotFlags);
  const resolvedFormat = format || config.format;
  const isSideRail =
    slotKey === 'desktop_rail_left' || slotKey === 'desktop_rail_right';

  const containerRef = useRef<HTMLDivElement>(null);
  const insRef = useRef<HTMLModElement>(null);
  const initialized = useRef(false);
  const [inView, setInView] = useState(!config.lazyLoad);
  const [adFilled, setAdFilled] = useState(false);

  useEffect(() => {
    if (!active || inView) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '250px' },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [active, inView]);

  useEffect(() => {
    if (!active || !inView || initialized.current) return;

    let retries = 0;
    const maxRetries = 5;

    const initAd = () => {
      try {
        if (typeof window !== 'undefined' && window.adsbygoogle) {
          const insEl = insRef.current;
          const hasWidth =
            insEl &&
            (insEl.clientWidth > 0 ||
              (insEl.parentElement && insEl.parentElement.clientWidth > 0));

          if (!hasWidth) {
            if (retries < maxRetries) {
              retries++;
              setTimeout(initAd, 200);
            }
            return;
          }

          (window.adsbygoogle = window.adsbygoogle || []).push({});
          initialized.current = true;
        }
      } catch (err) {
        console.error('AdSense initialization error:', err);
      }
    };

    const timer = setTimeout(initAd, 150);

    const insEl = insRef.current;
    let observer: MutationObserver | null = null;
    if (insEl && typeof MutationObserver !== 'undefined') {
      observer = new MutationObserver(() => {
        const status = insEl.getAttribute('data-ad-status');
        const hasIframe = insEl.getElementsByTagName('iframe').length > 0;
        if (status === 'filled' && hasIframe) {
          setAdFilled(true);
        }
      });
      observer.observe(insEl, {
        attributes: true,
        attributeFilter: ['data-ad-status'],
        childList: true,
      });
    }

    return () => {
      clearTimeout(timer);
      observer?.disconnect();
    };
  }, [active, inView, config.slotId]);

  if (!isSlotEnabledByAdmin || shouldHideAdsForSubscriber(isYearlySubscribed)) {
    return null;
  }

  if (!active) {
    if (isSideRail) {
      return <AdFallback format={resolvedFormat} variant={fallbackVariant} />;
    }
    if (isBoardRow) {
      return <HacttoYoutubePromoBanner boardRow />;
    }
    return (
      <div
        style={{
          marginTop:
            config.safeMarginTopPx > 0
              ? `${config.safeMarginTopPx}px`
              : undefined,
        }}
        className="w-full"
      >
        <HacttoYoutubePromoBanner
          compact={
            slotKey === 'mobile_top_banner' || slotKey === 'board_in_feed'
          }
        />
      </div>
    );
  }

  const resolvedInsStyle: React.CSSProperties =
    style ||
    (config.mobileFixedSize
      ? {
          display: 'inline-block',
          width: `${config.mobileFixedSize.width}px`,
          height: `${config.mobileFixedSize.height}px`,
        }
      : {
          display: 'block',
          width: '100%',
          minHeight: `${config.minHeightPx}px`,
        });

  return (
    <div
      ref={containerRef}
      style={{
        marginTop:
          !isBoardRow && config.safeMarginTopPx > 0
            ? `${config.safeMarginTopPx}px`
            : undefined,
        minHeight: isBoardRow ? '64px' : `${config.minHeightPx}px`,
      }}
      className={
        isBoardRow
          ? 'relative flex w-full flex-col items-center justify-center rounded-xl border border-glass-border/80 bg-card/80 px-3.5 py-2'
          : 'relative flex w-full flex-col items-center justify-center border-t border-glass-border/60 pt-2'
      }
    >
      <span className="mb-1.5 text-[0.65rem] font-medium tracking-wider text-dim uppercase">
        Advertisement
      </span>
      <div
        className="relative flex w-full items-center justify-center"
        style={{ minHeight: `${config.minHeightPx}px` }}
      >
        {!adFilled && (
          <AdFallback format={resolvedFormat} variant={fallbackVariant} />
        )}
        <ins
          ref={insRef}
          className={`adsbygoogle transition-opacity duration-300 ${
            adFilled
              ? 'relative z-10 opacity-100'
              : 'pointer-events-none absolute inset-0 opacity-0'
          }`}
          style={resolvedInsStyle}
          data-ad-client={ADSENSE_CLIENT_ID}
          data-ad-slot={config.slotId}
          data-ad-format={config.mobileFixedSize ? undefined : resolvedFormat}
          data-full-width-responsive={
            config.mobileFixedSize ? 'false' : responsive
          }
        />
      </div>
    </div>
  );
};
