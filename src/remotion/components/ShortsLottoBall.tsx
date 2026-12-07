import React from 'react';
import {
  getShortsBallGradient,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from '../primitives';

export interface ShortsLottoBallProps {
  number: number;
  size?: number;
  fontSize?: number;
  borderWidth?: number;
  scale?: number;
  animatePop?: boolean;
  delay?: number;
  popDuration?: number;
  isHit?: boolean;
  isNearMiss?: boolean;
  isBonus?: boolean;
  dimmed?: boolean;
  style?: React.CSSProperties;
}

/**
 * Unified glossy 3D lotto ball shared across all YouTube Shorts compositions and outro.
 * Preserves getShortsBallGradient color boundaries (<10 / <20 / <30 / <40 / >=40)
 * while adding lightweight radial-gradient specular highlight for 30fps Playwright rendering.
 */
export const ShortsLottoBall: React.FC<ShortsLottoBallProps> = ({
  number,
  size = 114,
  fontSize,
  borderWidth,
  scale,
  animatePop = false,
  delay = 0,
  popDuration = 12,
  isHit = false,
  isNearMiss = false,
  isBonus = false,
  dimmed = false,
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const palette = getShortsBallGradient(number);

  const resolvedFontSize = fontSize ?? Math.round(size * 0.4);
  const resolvedBorderWidth = borderWidth ?? (size >= 96 ? 4 : 3);
  const resolvedScale =
    scale !== undefined
      ? scale
      : animatePop
        ? spring({
            frame,
            fps,
            delay,
            durationInFrames: popDuration,
          })
        : 1;

  const hitPulse = isHit ? 0.65 + 0.35 * Math.sin(frame * 0.24) : 0;

  let border = `${resolvedBorderWidth}px solid ${palette.border}`;
  if (isBonus) {
    border = `${Math.max(resolvedBorderWidth, 4)}px dashed #facc15`;
  } else if (isHit) {
    border = `${Math.max(resolvedBorderWidth, 4)}px solid #facc15`;
  } else if (isNearMiss) {
    border = `${resolvedBorderWidth}px dashed #38bdf8`;
  }

  const baseShadows = [
    `0 ${Math.round(size * 0.13)}px ${Math.round(size * 0.26)}px rgba(0, 0, 0, 0.45)`,
    'inset 0 -8px 14px rgba(0, 0, 0, 0.22)',
    'inset 0 4px 8px rgba(255, 255, 255, 0.28)',
  ];
  if (isHit) {
    baseShadows.unshift(
      `0 0 ${Math.round(22 + hitPulse * 14)}px rgba(250, 204, 21, ${0.65 + hitPulse * 0.3})`,
    );
  }

  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        position: 'relative',
        overflow: 'hidden',
        flexShrink: 0,
        background: palette.bg,
        border,
        color: palette.text,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: resolvedFontSize,
        fontWeight: 900,
        lineHeight: 1,
        letterSpacing: '-0.02em',
        boxSizing: 'border-box',
        boxShadow: baseShadows.join(', '),
        opacity: dimmed ? 0.48 : 1,
        transform: resolvedScale !== 1 ? `scale(${resolvedScale})` : undefined,
        ...style,
      }}
    >
      {/* Top-left 3D specular gloss highlight (lightweight radial gradient) */}
      <div
        style={{
          position: 'absolute',
          top: '6%',
          left: '12%',
          width: '68%',
          height: '46%',
          borderRadius: '50%',
          background:
            'radial-gradient(ellipse at 40% 30%, rgba(255,255,255,0.56) 0%, rgba(255,255,255,0.14) 55%, transparent 78%)',
          pointerEvents: 'none',
        }}
      />
      <span
        style={{
          position: 'relative',
          zIndex: 1,
          textShadow:
            palette.text === '#ffffff'
              ? '0 2px 6px rgba(15, 23, 42, 0.42)'
              : '0 1px 2px rgba(255, 255, 255, 0.35)',
        }}
      >
        {number}
      </span>
    </div>
  );
};
