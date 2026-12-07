import React from 'react';
import {
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from '../primitives';

export type EveningShellTheme = 'sky' | 'emerald' | 'violet' | 'rose' | 'amber';

interface ThemePalette {
  bg: string;
  glowTop: string;
  glowBottom: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  accent: string;
}

const THEME_PALETTES: Record<EveningShellTheme, ThemePalette> = {
  sky: {
    bg: 'linear-gradient(180deg, #082f49 0%, #0b1630 52%, #020617 100%)',
    glowTop: 'rgba(56, 189, 248, 0.28)',
    glowBottom: 'rgba(99, 102, 241, 0.22)',
    badgeBg: 'rgba(56, 189, 248, 0.2)',
    badgeBorder: '#38bdf8',
    badgeText: '#bae6fd',
    accent: '#38bdf8',
  },
  emerald: {
    bg: 'linear-gradient(180deg, #042f2e 0%, #0b1929 52%, #020617 100%)',
    glowTop: 'rgba(52, 211, 153, 0.26)',
    glowBottom: 'rgba(14, 165, 233, 0.18)',
    badgeBg: 'rgba(16, 185, 129, 0.2)',
    badgeBorder: '#34d399',
    badgeText: '#a7f3d0',
    accent: '#34d399',
  },
  violet: {
    bg: 'linear-gradient(180deg, #2e1065 0%, #13112e 52%, #020617 100%)',
    glowTop: 'rgba(192, 132, 252, 0.28)',
    glowBottom: 'rgba(99, 102, 241, 0.22)',
    badgeBg: 'rgba(168, 85, 247, 0.22)',
    badgeBorder: '#c084fc',
    badgeText: '#e9d5ff',
    accent: '#c084fc',
  },
  rose: {
    bg: 'linear-gradient(180deg, #4c0519 0%, #180f24 52%, #020617 100%)',
    glowTop: 'rgba(251, 113, 133, 0.28)',
    glowBottom: 'rgba(250, 204, 21, 0.18)',
    badgeBg: 'rgba(244, 63, 94, 0.22)',
    badgeBorder: '#fb7185',
    badgeText: '#fecdd3',
    accent: '#fb7185',
  },
  amber: {
    bg: 'linear-gradient(180deg, #422006 0%, #171324 48%, #020617 100%)',
    glowTop: 'rgba(250, 204, 21, 0.26)',
    glowBottom: 'rgba(168, 85, 247, 0.22)',
    badgeBg: 'rgba(250, 204, 21, 0.2)',
    badgeBorder: '#facc15',
    badgeText: '#fef08a',
    accent: '#facc15',
  },
};

export interface EveningSceneShellProps {
  theme: EveningShellTheme;
  badgeLabel: string;
  episode: number;
  stepIndex?: number;
  totalSteps?: number;
  subtitle: string;
  sceneFrame: number;
  children: React.ReactNode;
}

/**
 * Shared 1080x1920 safe-zone layout shell for Mon-Fri 18:00 YouTube Shorts.
 * Enforces top 156px safe padding so YouTube captions/overlays never overlap badges.
 */
export const EveningSceneShell: React.FC<EveningSceneShellProps> = ({
  theme,
  badgeLabel,
  episode,
  stepIndex = 0,
  totalSteps = 0,
  subtitle,
  sceneFrame,
  children,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = THEME_PALETTES[theme];

  const glowPulse = 0.88 + 0.12 * Math.sin(frame * 0.06);
  const subtitlePop = spring({
    frame: sceneFrame,
    fps,
    durationInFrames: 12,
  });
  const subtitleTranslateY = interpolate(subtitlePop, [0, 1], [16, 0]);

  return (
    <div
      style={{
        width: 1080,
        height: 1920,
        position: 'relative',
        overflow: 'hidden',
        background: palette.bg,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '156px 56px 132px',
        color: '#f8fafc',
        fontFamily:
          '"Pretendard", "Noto Sans KR", -apple-system, BlinkMacSystemFont, sans-serif',
        boxSizing: 'border-box',
      }}
    >
      {/* Subtle ambient background glows */}
      <div
        style={{
          position: 'absolute',
          top: -120,
          left: '50%',
          transform: `translateX(-50%) scale(${glowPulse})`,
          width: 780,
          height: 780,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${palette.glowTop} 0%, transparent 68%)`,
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: -140,
          right: -120,
          transform: `scale(${2 - glowPulse})`,
          width: 640,
          height: 640,
          borderRadius: '50%',
          background: `radial-gradient(circle, ${palette.glowBottom} 0%, transparent 70%)`,
          pointerEvents: 'none',
        }}
      />

      {/* Safe-Zone Top Header Bar */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 16,
          }}
        >
          <span
            style={{
              padding: '12px 26px',
              borderRadius: 999,
              background: palette.badgeBg,
              border: `2px solid ${palette.badgeBorder}`,
              color: palette.badgeText,
              fontSize: 28,
              fontWeight: 900,
              whiteSpace: 'nowrap',
              boxShadow: '0 8px 24px rgba(0, 0, 0, 0.28)',
            }}
          >
            {badgeLabel}
          </span>
          <span
            style={{
              padding: '10px 24px',
              borderRadius: 999,
              background: 'rgba(250, 204, 21, 0.16)',
              border: '2px solid rgba(250, 204, 21, 0.65)',
              fontSize: 28,
              fontWeight: 900,
              color: '#fef08a',
              whiteSpace: 'nowrap',
            }}
          >
            제 {episode}회
          </span>
        </div>

        {totalSteps > 1 && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
          >
            {Array.from({ length: totalSteps }, (_, idx) => {
              const isActive = idx === stepIndex;
              const isDone = idx < stepIndex;
              return (
                <div
                  key={idx}
                  style={{
                    flex: isActive ? 2.2 : 1,
                    height: 8,
                    borderRadius: 999,
                    background: isActive
                      ? palette.accent
                      : isDone
                        ? 'rgba(250, 204, 21, 0.65)'
                        : 'rgba(148, 163, 184, 0.28)',
                    boxShadow: isActive ? `0 0 14px ${palette.accent}` : 'none',
                  }}
                />
              );
            })}
          </div>
        )}
      </div>

      {/* Main Dynamic Stage */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 26,
          margin: '24px 0',
        }}
      >
        {children}
      </div>

      {/* Bottom Subtitle Bar */}
      <div
        style={{
          position: 'relative',
          zIndex: 2,
          padding: '26px 34px',
          borderRadius: 28,
          background: 'rgba(2, 6, 23, 0.9)',
          border: '2px solid rgba(250, 204, 21, 0.55)',
          boxShadow: '0 14px 36px rgba(0, 0, 0, 0.45)',
          fontSize: 35,
          fontWeight: 800,
          lineHeight: 1.38,
          textAlign: 'center',
          color: '#fef08a',
          wordBreak: 'keep-all',
          transform: `translateY(${subtitleTranslateY}px)`,
          opacity: interpolate(subtitlePop, [0, 1], [0.7, 1]),
        }}
      >
        {subtitle}
      </div>
    </div>
  );
};
