import React from 'react';
import {
  Sequence,
  useCurrentFrame,
  useVideoConfig,
  spring,
  getShortsBallGradient,
} from '../primitives';
import type {
  ShortsManifest,
  ShortsSceneManifest,
} from '../types/shorts-manifest.types';
import { HacttoPromoOutro } from '../components/HacttoPromoOutro';
import {
  AiOnePickCrownIcon,
  GoldLockSparkIcon,
  MutedLockIcon,
} from '../components/ShortsIcons';

const FridaySceneView: React.FC<{
  manifest: ShortsManifest;
  scene: ShortsSceneManifest;
}> = ({ manifest, scene }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rec = manifest.recommendation;
  const games = rec?.recommendedGames || [];
  const bestLabel = rec?.bestPickGame?.label || '게임 E';
  const activeGameIndex =
    typeof scene.visualData?.gameIndex === 'number'
      ? scene.visualData.gameIndex
      : -1;
  const isSummary = scene.visualData?.phase === 'SUMMARY_CAPTURE';

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background:
          'linear-gradient(170deg, #090d16 0%, #1e1b4b 50%, #020617 100%)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '88px 56px 88px',
        color: '#ffffff',
        fontFamily:
          '"Pretendard", "Noto Sans KR", -apple-system, BlinkMacSystemFont, sans-serif',
      }}
    >
      {/* 상단 타이틀 & 회차 배지 */}
      <div>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 20,
          }}
        >
          <span
            style={{
              padding: '12px 28px',
              borderRadius: 999,
              background: 'rgba(56, 189, 248, 0.2)',
              border: '2px solid #38bdf8',
              fontSize: 28,
              fontWeight: 800,
              color: '#bae6fd',
            }}
          >
            FRIDAY AI RECOMMENDATION
          </span>
          <span
            style={{
              padding: '12px 28px',
              borderRadius: 999,
              background: 'rgba(250, 204, 21, 0.2)',
              border: '2px solid #facc15',
              fontSize: 28,
              fontWeight: 800,
              color: '#fef08a',
            }}
          >
            제 {manifest.episode}회 로또
          </span>
        </div>

        <div
          style={{
            fontSize: 54,
            fontWeight: 900,
            lineHeight: 1.25,
            color: '#ffffff',
          }}
        >
          핵또 AI 알고리즘 추천{' '}
          <span style={{ color: '#facc15' }}>5조합 공개</span>
        </div>

        {/* 핫볼 / 콜드볼 요약 바 */}
        <div
          style={{
            display: 'flex',
            gap: 18,
            marginTop: 22,
          }}
        >
          <div
            style={{
              flex: 1,
              padding: '16px 24px',
              borderRadius: 22,
              background: 'rgba(244, 63, 94, 0.16)',
              border: '2px solid rgba(251, 113, 133, 0.45)',
              fontSize: 26,
              fontWeight: 700,
              color: '#fecdd3',
            }}
          >
            최근 HOT 볼:{' '}
            {(rec?.recentHotNumbers || []).slice(0, 4).join(', ') || '집계 중'}
          </div>
          <div
            style={{
              flex: 1,
              padding: '16px 24px',
              borderRadius: 22,
              background: 'rgba(56, 189, 248, 0.16)',
              border: '2px solid rgba(56, 189, 248, 0.45)',
              fontSize: 26,
              fontWeight: 700,
              color: '#bae6fd',
            }}
          >
            미출현 COLD 볼:{' '}
            {(rec?.recentColdNumbers || []).slice(0, 4).join(', ') || '집계 중'}
          </div>
        </div>
      </div>

      {/* 중앙 5조합 (게임 A ~ E) 리스트 */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 18,
        }}
      >
        {games.map((g, idx) => {
          const isUnlocked =
            isSummary || (activeGameIndex >= 0 && idx <= activeGameIndex);
          const isCurrentActive = activeGameIndex === idx || isSummary;
          const isBestPick = g.label === bestLabel;
          const isLockedBestPick = !isUnlocked && isBestPick;
          const isPremium = g.tier === 'PREMIUM';
          const hasBadges = isUnlocked && (isPremium || isBestPick);
          const lockedBestPulse = 0.86 + 0.14 * Math.sin(frame * 0.18);
          const rowScale =
            activeGameIndex === idx
              ? spring({ frame, fps, durationInFrames: 14 })
              : 1;

          return (
            <div
              key={g.label}
              style={{
                padding: '20px 28px',
                borderRadius: 30,
                background: isLockedBestPick
                  ? 'linear-gradient(135deg, rgba(250, 204, 21, 0.14) 0%, rgba(30, 41, 59, 0.88) 58%, rgba(15, 23, 42, 0.94) 100%)'
                  : !isUnlocked
                    ? 'rgba(15, 23, 42, 0.72)'
                    : isPremium
                      ? 'linear-gradient(135deg, rgba(250, 204, 21, 0.24) 0%, rgba(139, 92, 246, 0.28) 52%, rgba(30, 41, 59, 0.94) 100%)'
                      : isBestPick
                        ? 'linear-gradient(135deg, rgba(250,204,21,0.22) 0%, rgba(30,41,59,0.92) 100%)'
                        : isCurrentActive
                          ? 'rgba(30, 41, 59, 0.95)'
                          : 'rgba(15, 23, 42, 0.72)',
                border: isLockedBestPick
                  ? '2.5px solid rgba(250, 204, 21, 0.65)'
                  : !isUnlocked
                    ? '2px solid rgba(148, 163, 184, 0.25)'
                    : isPremium
                      ? isBestPick
                        ? '4px solid #facc15'
                        : '3px solid #a855f7'
                      : isBestPick
                        ? '4px solid #facc15'
                        : isCurrentActive
                          ? '3px solid #38bdf8'
                          : '2px solid rgba(148, 163, 184, 0.25)',
                boxShadow: isLockedBestPick
                  ? '0 10px 28px rgba(250, 204, 21, 0.16)'
                  : !isUnlocked
                    ? 'none'
                    : isPremium
                      ? '0 16px 42px rgba(139, 92, 246, 0.42), 0 0 22px rgba(250, 204, 21, 0.28)'
                      : isBestPick || activeGameIndex === idx
                        ? '0 16px 40px rgba(0, 0, 0, 0.45)'
                        : 'none',
                transform: `scale(${rowScale})`,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: hasBadges ? 6 : 0,
                  marginBottom: 14,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 14,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 14,
                      minWidth: 0,
                      flex: 1,
                    }}
                  >
                    <span
                      style={{
                        fontSize: 32,
                        fontWeight: 900,
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                        color: isLockedBestPick
                          ? '#facc15'
                          : !isUnlocked
                            ? '#94a3b8'
                            : isBestPick
                              ? '#facc15'
                              : isPremium
                                ? '#e9d5ff'
                                : '#38bdf8',
                      }}
                    >
                      {g.label}
                    </span>
                    {!hasBadges && (
                      <span
                        style={{
                          fontSize: 25,
                          fontWeight: 700,
                          color: isLockedBestPick
                            ? '#e2e8f0'
                            : isUnlocked
                              ? '#cbd5e1'
                              : '#94a3b8',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          minWidth: 0,
                        }}
                      >
                        {g.sourceName}
                      </span>
                    )}
                  </div>
                  {!isUnlocked ? (
                    isLockedBestPick ? (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '6px 20px',
                          borderRadius: 999,
                          background: 'rgba(250, 204, 21, 0.18)',
                          border: '1.5px solid #facc15',
                          color: '#fef08a',
                          fontSize: 22,
                          fontWeight: 900,
                          letterSpacing: '0.03em',
                          whiteSpace: 'nowrap',
                          flexShrink: 0,
                          opacity: lockedBestPulse,
                          boxShadow: '0 4px 16px rgba(250, 204, 21, 0.22)',
                        }}
                      >
                        <GoldLockSparkIcon size={22} />
                        AI ONE-PICK
                      </span>
                    ) : (
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 8,
                          padding: '6px 18px',
                          borderRadius: 999,
                          background: 'rgba(30, 41, 59, 0.9)',
                          border: '1.5px solid rgba(148, 163, 184, 0.45)',
                          color: '#cbd5e1',
                          fontSize: 21,
                          fontWeight: 800,
                          whiteSpace: 'nowrap',
                          flexShrink: 0,
                        }}
                      >
                        <MutedLockIcon size={19} />
                        순서대로 공개
                      </span>
                    )
                  ) : (
                    hasBadges && (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: 10,
                          flexShrink: 0,
                        }}
                      >
                        {isPremium && (
                          <span
                            style={{
                              padding: '6px 18px',
                              borderRadius: 999,
                              background:
                                'linear-gradient(135deg, #facc15 0%, #a855f7 100%)',
                              border: '1.5px solid rgba(254, 240, 138, 0.85)',
                              color: '#ffffff',
                              fontSize: 21,
                              fontWeight: 900,
                              letterSpacing: '0.06em',
                              whiteSpace: 'nowrap',
                              textShadow: '0 1px 4px rgba(15, 23, 42, 0.55)',
                              boxShadow: '0 4px 14px rgba(168, 85, 247, 0.45)',
                            }}
                          >
                            PREMIUM
                          </span>
                        )}
                        {isBestPick && (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 8,
                              padding: '6px 20px',
                              borderRadius: 999,
                              background: '#facc15',
                              color: '#0f172a',
                              fontSize: 22,
                              fontWeight: 900,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            <AiOnePickCrownIcon size={21} />
                            AI ONE-PICK
                          </span>
                        )}
                      </div>
                    )
                  )}
                </div>
                {hasBadges && (
                  <div
                    style={{
                      fontSize: 24,
                      fontWeight: 700,
                      color: '#e2e8f0',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {g.sourceName}
                  </div>
                )}
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 14,
                }}
              >
                {g.numbers.map((num, ballIdx) => {
                  if (!isUnlocked) {
                    const pulseOpacity =
                      0.82 + 0.14 * Math.sin((frame + ballIdx * 5) * 0.18);
                    return (
                      <div
                        key={`locked-${g.label}-${ballIdx}`}
                        style={{
                          width: 118,
                          height: 118,
                          borderRadius: '50%',
                          background: isLockedBestPick
                            ? 'linear-gradient(135deg, rgba(250, 204, 21, 0.2) 0%, rgba(30, 41, 59, 0.96) 100%)'
                            : 'linear-gradient(135deg, rgba(30, 41, 59, 0.92) 0%, rgba(15, 23, 42, 0.96) 100%)',
                          border: isLockedBestPick
                            ? '3px dashed rgba(250, 204, 21, 0.68)'
                            : '3px solid rgba(148, 163, 184, 0.35)',
                          color: isLockedBestPick ? '#fde047' : '#94a3b8',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: 46,
                          fontWeight: 900,
                          opacity: pulseOpacity,
                          boxShadow: isLockedBestPick
                            ? 'inset 0 2px 10px rgba(250, 204, 21, 0.18), 0 8px 20px rgba(250, 204, 21, 0.15)'
                            : 'inset 0 2px 10px rgba(255, 255, 255, 0.08), 0 8px 18px rgba(0, 0, 0, 0.35)',
                        }}
                      >
                        ?
                      </div>
                    );
                  }

                  const ballStyle = getShortsBallGradient(num);
                  const ballScale =
                    activeGameIndex === idx
                      ? spring({
                          frame: Math.max(0, frame - ballIdx * 2),
                          fps,
                          durationInFrames: 10,
                        })
                      : 1;
                  return (
                    <div
                      key={num}
                      style={{
                        width: 118,
                        height: 118,
                        borderRadius: '50%',
                        background: ballStyle.bg,
                        border: `3px solid ${ballStyle.border}`,
                        color: ballStyle.text,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 44,
                        fontWeight: 900,
                        transform: `scale(${ballScale})`,
                        boxShadow: '0 10px 22px rgba(0,0,0,0.35)',
                      }}
                    >
                      {num}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>

      {/* 하단 자막 바 & 면책 안내 */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div
          style={{
            padding: '24px 34px',
            borderRadius: 28,
            background: 'rgba(2, 6, 23, 0.9)',
            border: '2px solid rgba(250, 204, 21, 0.5)',
            fontSize: 34,
            fontWeight: 800,
            color: '#fef08a',
            textAlign: 'center',
            lineHeight: 1.38,
            wordBreak: 'keep-all',
          }}
        >
          {scene.subtitle}
        </div>
        <div
          style={{
            textAlign: 'center',
            fontSize: 22,
            fontWeight: 600,
            color: 'rgba(148, 163, 184, 0.9)',
            letterSpacing: '0.01em',
          }}
        >
          ※ AI 통계 분석 참고용 · 당첨 보장 아님
        </div>
      </div>
    </div>
  );
};

export const FridayRecommendShorts: React.FC<{
  manifest: ShortsManifest;
}> = ({ manifest }) => {
  return (
    <div style={{ width: 1080, height: 1920, position: 'relative' }}>
      {manifest.scenes.map((scene) => (
        <Sequence
          key={scene.id}
          from={scene.startFrame}
          durationInFrames={scene.durationInFrames}
        >
          {scene.type === 'OUTRO' ? (
            <HacttoPromoOutro subtitle={scene.subtitle} />
          ) : (
            <FridaySceneView manifest={manifest} scene={scene} />
          )}
        </Sequence>
      ))}
    </div>
  );
};
