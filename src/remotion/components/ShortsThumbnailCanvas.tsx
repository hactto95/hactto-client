import React from 'react';
import { RemotionFrameProvider } from '../primitives';
import { ShortsLottoBall } from './ShortsLottoBall';
import {
  deriveShortsThumbnailCopy,
  type ResolvedShortsHighlight,
  type ShortsThumbnailMotif,
} from '../utils/shorts-thumbnail-copy';
import type {
  ShortsManifest,
  ShortsThumbnailConfig,
} from '../types/shorts-manifest.types';

export interface ShortsThumbnailCanvasProps {
  manifest: ShortsManifest;
  titleOverride?: string;
  thumbnailOverride?: ShortsThumbnailConfig | null;
}

const FONT_FAMILY =
  "'Pretendard', 'Noto Sans KR', 'Noto Sans CJK KR', -apple-system, BlinkMacSystemFont, sans-serif";

function computeHeadlineFontSize(lines: string[]): number {
  const maxLen = lines.reduce((max, l) => Math.max(max, l.length), 1);
  if (maxLen <= 8) return 114;
  if (maxLen <= 10) return 104;
  if (maxLen <= 12) return 94;
  if (maxLen <= 14) return 84;
  return 76; // Guardrail: hard floor for 160px mobile Shorts feed legibility
}

const MysteryBall: React.FC<{
  size?: number;
  accentHex: string;
  label?: string;
  blurred?: boolean;
}> = ({ size = 122, accentHex, label = '?', blurred = false }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: '50%',
      background: blurred
        ? `radial-gradient(circle at 32% 28%, rgba(255,255,255,0.28), rgba(15,23,42,0.92) 72%)`
        : `radial-gradient(circle at 32% 28%, ${accentHex}, #0f172a 82%)`,
      border: `5px solid ${accentHex}`,
      boxShadow: `0 16px 36px rgba(0,0,0,0.55), 0 0 28px ${accentHex}55, inset 0 4px 10px rgba(255,255,255,0.3)`,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      color: '#ffffff',
      fontSize: Math.round(size * 0.48),
      fontWeight: 900,
      textShadow: '0 4px 14px rgba(0,0,0,0.65)',
      flexShrink: 0,
    }}
  >
    {label}
  </div>
);

const HeadlineWithHighlight: React.FC<{
  line: string;
  highlights: ResolvedShortsHighlight[];
}> = ({ line, highlights }) => {
  const active = highlights
    .filter((h) => h.keyword.trim().length > 0)
    .slice()
    .sort((a, b) => b.keyword.length - a.keyword.length);

  if (active.length === 0) return <>{line}</>;

  const lowerLine = line.toLowerCase();
  const segments: Array<{ text: string; hex?: string }> = [];
  let cursor = 0;

  while (cursor < line.length) {
    let bestIdx = -1;
    let bestItem: ResolvedShortsHighlight | null = null;

    for (const item of active) {
      const idx = lowerLine.indexOf(item.keyword.toLowerCase(), cursor);
      if (idx === -1) continue;
      if (
        bestIdx === -1 ||
        idx < bestIdx ||
        (idx === bestIdx &&
          bestItem &&
          item.keyword.length > bestItem.keyword.length)
      ) {
        bestIdx = idx;
        bestItem = item;
      }
    }

    if (bestIdx === -1 || !bestItem) {
      segments.push({ text: line.slice(cursor) });
      break;
    }

    if (bestIdx > cursor) {
      segments.push({ text: line.slice(cursor, bestIdx) });
    }
    const end = bestIdx + bestItem.keyword.length;
    segments.push({
      text: line.slice(bestIdx, end),
      hex: bestItem.hex,
    });
    cursor = end;
  }

  return (
    <>
      {segments.map((seg, idx) =>
        seg.hex ? (
          <span
            key={`${idx}-${seg.text}`}
            style={{
              color: seg.hex,
              textShadow: `0 6px 28px ${seg.hex}66, 0 4px 12px rgba(0,0,0,0.85)`,
              boxShadow: `inset 0 -14px 0 ${seg.hex}30`,
              padding: '0 6px',
              borderRadius: 10,
            }}
          >
            {seg.text}
          </span>
        ) : (
          <React.Fragment key={`${idx}-${seg.text}`}>{seg.text}</React.Fragment>
        ),
      )}
    </>
  );
};

const CuriosityMotifVisual: React.FC<{
  motif: ShortsThumbnailMotif;
  manifest: ShortsManifest;
  accentHex: string;
  highlightHex: string;
}> = ({ motif, manifest, accentHex, highlightHex }) => {
  if (motif === 'ANOMALY_RADAR') {
    const an = manifest.eveningData?.anomaly;
    const rate = an?.thisWeekProbability?.theoreticalAnomalyPercent ?? 12.5;
    const gap = an?.cycleStats?.currentGap ?? 4;
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 36,
        }}
      >
        <div
          style={{
            width: 340,
            height: 220,
            borderRadius: 34,
            background: 'rgba(136, 19, 55, 0.45)',
            border: `4px solid ${accentHex}`,
            boxShadow: `0 20px 50px rgba(0,0,0,0.55), 0 0 42px ${accentHex}44`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
          }}
        >
          <span
            style={{
              fontSize: 30,
              fontWeight: 800,
              color: '#fda4af',
              letterSpacing: '0.04em',
            }}
          >
            금주 이상 확률
          </span>
          <span
            style={{
              fontSize: 88,
              fontWeight: 900,
              color: highlightHex,
              lineHeight: 1,
            }}
          >
            {rate}%
          </span>
        </div>
        <div
          style={{
            width: 280,
            height: 220,
            borderRadius: 34,
            background: 'rgba(15, 23, 42, 0.85)',
            border: '4px solid rgba(56, 189, 248, 0.65)',
            boxShadow: '0 20px 50px rgba(0,0,0,0.55)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
          }}
        >
          <span
            style={{
              fontSize: 30,
              fontWeight: 800,
              color: '#7dd3fc',
            }}
          >
            미발생 경과
          </span>
          <span
            style={{
              fontSize: 88,
              fontWeight: 900,
              color: '#ffffff',
              lineHeight: 1,
            }}
          >
            {gap}주
          </span>
        </div>
      </div>
    );
  }

  if (motif === 'OX_FACTCHECK') {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 54,
        }}
      >
        <div
          style={{
            width: 210,
            height: 210,
            borderRadius: '50%',
            border: '16px solid #22d3ee',
            background: 'rgba(6, 182, 212, 0.14)',
            boxShadow: '0 0 48px rgba(34, 211, 238, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 120,
            fontWeight: 900,
            color: '#67e8f9',
          }}
        >
          O
        </div>
        <div
          style={{
            fontSize: 54,
            fontWeight: 900,
            color: '#94a3b8',
            letterSpacing: '0.06em',
          }}
        >
          VS
        </div>
        <div
          style={{
            width: 210,
            height: 210,
            borderRadius: '50%',
            border: '16px solid #fb7185',
            background: 'rgba(244, 63, 94, 0.14)',
            boxShadow: '0 0 48px rgba(251, 113, 133, 0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: 120,
            fontWeight: 900,
            color: '#fda4af',
          }}
        >
          X
        </div>
      </div>
    );
  }

  if (motif === 'QUIZ_MYSTERY') {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 28,
        }}
      >
        {['A', '?', 'B'].map((ch, idx) => {
          const isCenter = idx === 1;
          return (
            <div
              key={ch}
              style={{
                width: isCenter ? 220 : 168,
                height: isCenter ? 240 : 186,
                borderRadius: 34,
                background: isCenter
                  ? `linear-gradient(145deg, ${accentHex}44, rgba(15,23,42,0.92))`
                  : 'rgba(15, 23, 42, 0.78)',
                border: isCenter
                  ? `5px solid ${highlightHex}`
                  : `3px solid ${accentHex}66`,
                boxShadow: isCenter
                  ? `0 22px 54px rgba(0,0,0,0.6), 0 0 44px ${highlightHex}44`
                  : '0 14px 32px rgba(0,0,0,0.45)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              <span
                style={{
                  fontSize: isCenter ? 124 : 84,
                  fontWeight: 900,
                  color: isCenter ? highlightHex : '#e2e8f0',
                  lineHeight: 1,
                }}
              >
                {ch}
              </span>
              {isCenter && (
                <span
                  style={{
                    fontSize: 28,
                    fontWeight: 800,
                    color: '#ffffff',
                    letterSpacing: '0.08em',
                  }}
                >
                  정답은?
                </span>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  if (motif === 'PREMIUM_GRID') {
    const activeNumbers = new Set<number>(
      manifest.premiumAnalysis?.numbers?.slice(0, 6) || [7, 14, 21, 28, 35, 42],
    );
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 44,
          padding: '28px 42px',
          borderRadius: 36,
          background: 'rgba(15, 23, 42, 0.82)',
          border: `3px solid ${accentHex}88`,
          boxShadow: `0 20px 48px rgba(0,0,0,0.55), 0 0 36px ${accentHex}26`,
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(7, 32px)',
            gap: 8,
          }}
        >
          {Array.from({ length: 45 }, (_, i) => i + 1).map((num) => {
            const isActive = activeNumbers.has(num);
            return (
              <div
                key={num}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: 8,
                  background: isActive ? accentHex : 'rgba(148,163,184,0.16)',
                  boxShadow: isActive ? `0 0 14px ${accentHex}` : 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 16,
                  fontWeight: 900,
                  color: isActive ? '#0f172a' : 'rgba(148,163,184,0.55)',
                }}
              >
                {isActive ? '?' : num}
              </div>
            );
          })}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div
            style={{
              fontSize: 32,
              fontWeight: 900,
              color: highlightHex,
              letterSpacing: '0.04em',
            }}
          >
            7×7 패턴 분석
          </div>
          <div style={{ fontSize: 44, fontWeight: 900, color: '#ffffff' }}>
            {manifest.premiumAnalysis?.geometry?.shapeType || '기하학 시그널'}
          </div>
          <div style={{ fontSize: 28, fontWeight: 700, color: '#cbd5e1' }}>
            핵심 6개 번호 공개
          </div>
        </div>
      </div>
    );
  }

  if (motif === 'WEATHER_MATCH') {
    const topSim =
      manifest.weather?.similarityPercent ??
      manifest.weather?.topMatches?.[0]?.similarityPercent;
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 32,
          padding: '28px 44px',
          borderRadius: 36,
          background: 'rgba(15, 23, 42, 0.8)',
          border: `3px solid ${accentHex}77`,
          boxShadow: `0 18px 42px rgba(0,0,0,0.5), 0 0 36px ${accentHex}30`,
        }}
      >
        <svg
          width="116"
          height="116"
          viewBox="0 0 64 64"
          fill="none"
          aria-hidden="true"
        >
          <circle cx="26" cy="24" r="11" fill="#fde047" />
          <path
            d="M20 46h26a10 10 0 0 0 2-19.8A14 14 0 0 0 20.6 22a11 11 0 0 0-.6 24Z"
            fill="#38bdf8"
            stroke="#e0f2fe"
            strokeWidth="2.5"
          />
        </svg>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <span style={{ fontSize: 30, fontWeight: 800, color: '#bae6fd' }}>
            역대 기상 유사도
          </span>
          <span
            style={{
              fontSize: 68,
              fontWeight: 900,
              color: highlightHex,
              lineHeight: 1,
            }}
          >
            {typeof topSim === 'number' ? `${Math.round(topSim)}%` : 'TOP 1'}
          </span>
        </div>
        <div style={{ display: 'flex', gap: 16 }}>
          <MysteryBall size={108} accentHex={accentHex} />
          <MysteryBall size={108} accentHex={highlightHex} />
        </div>
      </div>
    );
  }

  // Default & Lotto Ball Curiosity Motifs:
  // Show up to 2 real teaser balls (when present in manifest) + 3 mystery '?' balls
  const teaserPool: number[] =
    manifest.recommendation?.bestPickGame?.numbers ||
    manifest.review?.winningNumbers ||
    manifest.eveningData?.trend?.hotTop5?.map((h) => h.number) ||
    manifest.eveningSimSignal?.backtest?.numbers ||
    manifest.eveningSimSignal?.aiSignal?.mvpNumbers ||
    [];

  const teaserBalls = teaserPool
    .filter((n) => typeof n === 'number' && n >= 1 && n <= 45)
    .slice(0, 2);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 24,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 24,
        }}
      >
        {teaserBalls.map((num, idx) => (
          <ShortsLottoBall
            key={`${num}-${idx}`}
            number={num}
            size={128}
            isHit={motif === 'REVIEW_HIT' || motif === 'WINNER_REPORT'}
          />
        ))}
        <MysteryBall size={128} accentHex={accentHex} />
        <MysteryBall size={128} accentHex={highlightHex} />
        {teaserBalls.length < 2 && (
          <MysteryBall size={128} accentHex={accentHex} />
        )}
        {teaserBalls.length === 0 && (
          <MysteryBall size={128} accentHex={accentHex} blurred />
        )}
      </div>
      <div
        style={{
          padding: '12px 32px',
          borderRadius: 999,
          background: 'rgba(15, 23, 42, 0.85)',
          border: `2px solid ${accentHex}88`,
          fontSize: 32,
          fontWeight: 800,
          color: '#f8fafc',
          letterSpacing: '0.04em',
        }}
      >
        {motif === 'HOT_COLD_SIGNAL'
          ? 'HOT · COLD 핵심 번호 공개'
          : motif === 'BACKTEST_RESULT'
            ? '역대 당첨 횟수 결과 공개'
            : motif === 'WINNER_REPORT'
              ? '실제 당첨 결과 리포트'
              : motif === 'REVIEW_HIT'
                ? '1등 번호 + AI 적중 결과'
                : '나머지 핵심 번호 영상에서 공개'}
      </div>
    </div>
  );
};

/**
 * Dedicated 1080×1920 curiosity-driven YouTube Shorts custom thumbnail canvas.
 * Shared 1:1 between Admin preview (via CSS transform: scale()) and GitHub Actions Playwright capture.
 */
export const ShortsThumbnailCanvas: React.FC<ShortsThumbnailCanvasProps> = ({
  manifest,
  titleOverride,
  thumbnailOverride,
}) => {
  const derived = deriveShortsThumbnailCopy(
    manifest,
    titleOverride,
    thumbnailOverride,
  );
  const { theme, topBadge, headlineLines, highlights, subCaption } = derived;
  const headlineFontSize = computeHeadlineFontSize(headlineLines);

  return (
    <RemotionFrameProvider
      value={{
        frame: 30,
        fps: 30,
        width: 1080,
        height: 1920,
        durationInFrames: 60,
      }}
    >
      <div
        id="shorts-thumbnail-canvas"
        style={{
          position: 'relative',
          width: 1080,
          height: 1920,
          overflow: 'hidden',
          background: theme.bgGradient,
          fontFamily: FONT_FAMILY,
          color: '#ffffff',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '150px 72px 210px 72px',
          boxSizing: 'border-box',
        }}
      >
        {/* Subtle technical grid + glowing spotlight backdrop (pure SVG, deterministic) */}
        <svg
          width="1080"
          height="1920"
          viewBox="0 0 1080 1920"
          style={{
            position: 'absolute',
            inset: 0,
            pointerEvents: 'none',
            opacity: 0.22,
          }}
          aria-hidden="true"
        >
          <defs>
            <pattern
              id="thumb-grid"
              width="60"
              height="60"
              patternUnits="userSpaceOnUse"
            >
              <path
                d="M 60 0 L 0 0 0 60"
                fill="none"
                stroke={theme.accentHex}
                strokeWidth="1.2"
              />
            </pattern>
          </defs>
          <rect width="1080" height="1920" fill="url(#thumb-grid)" />
        </svg>

        {/* Top & bottom glowing frame accents */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 16,
            background: `linear-gradient(90deg, ${theme.accentHex}, ${theme.highlightHex}, ${theme.accentHex})`,
          }}
        />
        <div
          style={{
            position: 'absolute',
            top: 260,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 920,
            height: 520,
            borderRadius: '50%',
            background: theme.accentSoftRgba,
            filter: 'blur(90px)',
            pointerEvents: 'none',
          }}
        />

        {/* 1. Top Curiosity Badge + Episode Pill */}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 24,
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 16,
              padding: '18px 40px',
              borderRadius: 999,
              background: theme.badgeBg,
              border: `3px solid ${theme.accentHex}`,
              boxShadow: `0 10px 34px rgba(0,0,0,0.45), 0 0 28px ${theme.accentSoftRgba}`,
            }}
          >
            <span
              style={{
                width: 18,
                height: 18,
                borderRadius: '50%',
                background: theme.highlightHex,
                boxShadow: `0 0 16px ${theme.highlightHex}`,
              }}
            />
            <span
              style={{
                fontSize: 40,
                fontWeight: 900,
                color: theme.badgeText,
                letterSpacing: '-0.01em',
              }}
            >
              {topBadge}
            </span>
          </div>

          {manifest.episode > 0 && (
            <div
              style={{
                padding: '10px 30px',
                borderRadius: 999,
                background: 'rgba(2, 6, 23, 0.72)',
                border: '2px solid rgba(148, 163, 184, 0.35)',
                fontSize: 32,
                fontWeight: 800,
                color: '#cbd5e1',
                letterSpacing: '0.06em',
              }}
            >
              제 {manifest.episode}회
            </div>
          )}
        </div>

        {/* 2. Center Giant High-Contrast Headline */}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            gap: 22,
            padding: '44px 36px',
            borderRadius: 44,
            background: 'rgba(2, 6, 23, 0.56)',
            border: `3px solid ${theme.accentHex}55`,
            boxShadow: '0 28px 70px rgba(0,0,0,0.55)',
          }}
        >
          {headlineLines.map((line, idx) => (
            <div
              key={`${idx}-${line}`}
              style={{
                fontSize: headlineFontSize,
                fontWeight: 900,
                lineHeight: 1.18,
                letterSpacing: '-0.03em',
                color: '#ffffff',
                wordBreak: 'keep-all',
                textShadow: '0 8px 26px rgba(0, 0, 0, 0.9)',
                maxWidth: '100%',
              }}
            >
              <HeadlineWithHighlight line={line} highlights={highlights} />
            </div>
          ))}
        </div>

        {/* 3. Lower Curiosity Visual Motif */}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 44,
          }}
        >
          <CuriosityMotifVisual
            motif={derived.theme.motif}
            manifest={manifest}
            accentHex={theme.accentHex}
            highlightHex={theme.highlightHex}
          />

          {/* 4. Sub-caption + Minimal HACTTO Brand Pill */}
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 22,
            }}
          >
            <div
              style={{
                fontSize: 38,
                fontWeight: 800,
                color: '#e2e8f0',
                letterSpacing: '-0.01em',
                textShadow: '0 4px 14px rgba(0,0,0,0.75)',
              }}
            >
              {subCaption}
            </div>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 14,
                padding: '12px 32px',
                borderRadius: 999,
                background: 'rgba(15, 23, 42, 0.88)',
                border: '2px solid rgba(56, 189, 248, 0.45)',
              }}
            >
              <span
                style={{
                  fontSize: 30,
                  fontWeight: 900,
                  letterSpacing: '0.16em',
                  color: '#38bdf8',
                }}
              >
                HACTTO
              </span>
              <span
                style={{
                  width: 6,
                  height: 6,
                  borderRadius: '50%',
                  background: '#64748b',
                }}
              />
              <span
                style={{
                  fontSize: 26,
                  fontWeight: 700,
                  color: '#cbd5e1',
                }}
              >
                AI 로또 데이터 분석
              </span>
            </div>
          </div>
        </div>
      </div>
    </RemotionFrameProvider>
  );
};
