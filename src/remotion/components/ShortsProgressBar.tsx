import React from 'react';
import { useCurrentFrame, useVideoConfig } from '../primitives';

export const ShortsProgressBar: React.FC<{
  accentGradient?: string;
}> = ({
  accentGradient = 'linear-gradient(90deg, #38bdf8 0%, #a855f7 55%, #facc15 100%)',
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const pct = Math.min(
    100,
    Math.max(0, (frame / Math.max(durationInFrames - 1, 1)) * 100),
  );

  return (
    <div
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: 12,
        background: 'rgba(15, 23, 42, 0.75)',
        zIndex: 50,
      }}
    >
      <div
        style={{
          width: `${pct}%`,
          height: '100%',
          background: accentGradient,
          boxShadow: '0 0 18px rgba(56, 189, 248, 0.75)',
        }}
      />
    </div>
  );
};
