import React from 'react';
import { interpolate, spring, useVideoConfig } from '../../primitives';
import type { ShortsEveningDataPayload } from '../../types/shorts-manifest.types';

type FactcheckData = NonNullable<ShortsEveningDataPayload['factcheck']>;

export const WednesdayFactcheckView: React.FC<{
  factcheck: FactcheckData;
  phase: string;
  sceneFrame: number;
}> = ({ factcheck, phase, sceneFrame }) => {
  const { fps } = useVideoConfig();
  const cardPop = spring({ frame: sceneFrame, fps, durationInFrames: 14 });

  const verdictColor =
    factcheck.verdict === 'O'
      ? '#34d399'
      : factcheck.verdict === 'X'
        ? '#fb7185'
        : '#facc15';
  const verdictBg =
    factcheck.verdict === 'O'
      ? 'linear-gradient(135deg, rgba(16,185,129,0.28), rgba(15,23,42,0.95))'
      : factcheck.verdict === 'X'
        ? 'linear-gradient(135deg, rgba(244,63,94,0.28), rgba(15,23,42,0.95))'
        : 'linear-gradient(135deg, rgba(245,158,11,0.28), rgba(15,23,42,0.95))';

  if (phase === 'FACTCHECK_QUESTION') {
    const scanProgress = interpolate(sceneFrame, [0, 75], [8, 96], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    });
    const pulse = 0.7 + 0.3 * Math.sin(sceneFrame * 0.25);

    return (
      <>
        <div
          style={{
            padding: '48px 40px',
            borderRadius: 36,
            background: 'rgba(15, 23, 42, 0.9)',
            border: '3px solid rgba(52, 211, 153, 0.6)',
            boxShadow: '0 22px 54px rgba(16, 185, 129, 0.18)',
            transform: `scale(${interpolate(cardPop, [0, 1], [0.92, 1])})`,
          }}
        >
          <div
            style={{
              display: 'inline-block',
              padding: '10px 24px',
              borderRadius: 999,
              background: 'rgba(16, 185, 129, 0.2)',
              border: '2px solid #34d399',
              fontSize: 26,
              fontWeight: 900,
              color: '#6ee7b7',
              marginBottom: 24,
            }}
          >
            MYTH FACT CHECK · 진짜일까?
          </div>
          <div
            style={{
              fontSize: 54,
              fontWeight: 900,
              lineHeight: 1.3,
              color: '#ffffff',
              wordBreak: 'keep-all',
              marginBottom: 22,
            }}
          >
            “{factcheck.mythTitle}”
          </div>
          <div
            style={{
              fontSize: 32,
              fontWeight: 700,
              color: '#cbd5e1',
              lineHeight: 1.45,
              wordBreak: 'keep-all',
            }}
          >
            {factcheck.question}
          </div>
        </div>

        <div
          style={{
            padding: '32px 36px',
            borderRadius: 30,
            background: 'rgba(15, 23, 42, 0.88)',
            border: '2px solid rgba(52, 211, 153, 0.4)',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <span
              style={{
                fontSize: 28,
                fontWeight: 900,
                color: '#6ee7b7',
                opacity: pulse,
              }}
            >
              역대 {factcheck.totalEpisodes.toLocaleString()}회 전체 DB 검증
              중...
            </span>
            <span style={{ fontSize: 30, fontWeight: 900, color: '#facc15' }}>
              {Math.round(scanProgress)}%
            </span>
          </div>
          <div
            style={{
              width: '100%',
              height: 22,
              borderRadius: 999,
              background: 'rgba(30, 41, 59, 0.9)',
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${scanProgress}%`,
                height: '100%',
                borderRadius: 999,
                background: 'linear-gradient(90deg, #10b981, #34d399, #facc15)',
              }}
            />
          </div>
        </div>
      </>
    );
  }

  // FACTCHECK_VERDICT or FACTCHECK_TAKEAWAY
  const stampProgress = interpolate(sceneFrame, [0, 12], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const stampScale =
    phase === 'FACTCHECK_VERDICT'
      ? interpolate(stampProgress, [0, 1], [2.1, 1])
      : 1;
  const pctProgress = interpolate(sceneFrame, [6, 30], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const shownPct =
    phase === 'FACTCHECK_VERDICT'
      ? (factcheck.actualPercent * pctProgress).toFixed(1)
      : factcheck.actualPercent.toFixed(1);

  return (
    <>
      <div
        style={{
          padding: '28px 34px',
          borderRadius: 28,
          background: 'rgba(15, 23, 42, 0.84)',
          border: '2px solid rgba(148, 163, 184, 0.3)',
        }}
      >
        <div
          style={{
            fontSize: 24,
            fontWeight: 800,
            color: '#6ee7b7',
            marginBottom: 8,
          }}
        >
          검증 속설
        </div>
        <div
          style={{
            fontSize: 36,
            fontWeight: 900,
            color: '#f8fafc',
            lineHeight: 1.3,
            wordBreak: 'keep-all',
          }}
        >
          {factcheck.mythTitle}
        </div>
      </div>

      <div
        style={{
          padding: '44px 36px',
          borderRadius: 36,
          background: verdictBg,
          border: `3.5px solid ${verdictColor}`,
          boxShadow: `0 22px 54px rgba(0, 0, 0, 0.45)`,
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 18,
        }}
      >
        <div
          style={{
            padding: '12px 42px',
            borderRadius: 24,
            border: `5px solid ${verdictColor}`,
            background: 'rgba(2, 6, 23, 0.68)',
            fontSize: 82,
            fontWeight: 900,
            color: verdictColor,
            lineHeight: 1.05,
            transform: `scale(${stampScale}) rotate(-3deg)`,
          }}
        >
          {factcheck.verdictLabel}
        </div>

        <div
          style={{
            fontSize: 78,
            fontWeight: 900,
            color: '#ffffff',
            lineHeight: 1.05,
            marginTop: 8,
          }}
        >
          {shownPct}%
        </div>

        <div
          style={{
            width: '100%',
            height: 22,
            borderRadius: 999,
            background: 'rgba(15, 23, 42, 0.88)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${Math.min(100, Math.max(6, Number(shownPct)))}%`,
              height: '100%',
              borderRadius: 999,
              background: `linear-gradient(90deg, ${verdictColor}, #facc15)`,
            }}
          />
        </div>

        <div
          style={{
            fontSize: 30,
            fontWeight: 800,
            color: '#e2e8f0',
          }}
        >
          역대 {factcheck.totalEpisodes.toLocaleString()}회 중{' '}
          <span style={{ color: '#facc15' }}>
            {factcheck.matchedCount.toLocaleString()}회
          </span>{' '}
          적중
        </div>
      </div>

      {phase === 'FACTCHECK_TAKEAWAY' && (
        <div
          style={{
            padding: '28px 34px',
            borderRadius: 28,
            background: 'rgba(15, 23, 42, 0.92)',
            border: '2.5px solid #facc15',
            textAlign: 'center',
            transform: `scale(${interpolate(cardPop, [0, 1], [0.94, 1])})`,
          }}
        >
          <div
            style={{
              fontSize: 24,
              fontWeight: 900,
              color: '#facc15',
              marginBottom: 8,
            }}
          >
            DB 팩트체크 결론
          </div>
          <div
            style={{
              fontSize: 32,
              fontWeight: 800,
              color: '#ffffff',
              lineHeight: 1.4,
              wordBreak: 'keep-all',
            }}
          >
            {factcheck.evidenceSummary}
          </div>
        </div>
      )}
    </>
  );
};
