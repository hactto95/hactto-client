import React from 'react';
import {
  interpolate,
  Sequence,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from '../primitives';
import type { ShortsManifest } from '../types/shorts-manifest.types';
import { HacttoPromoOutro } from '../components/HacttoPromoOutro';
import { EveningSceneShell } from '../components/EveningSceneShell';
import { ShortsLottoBall } from '../components/ShortsLottoBall';

/**
 * 보관함(ArchiveBadge)과 동일한 골드 원형 왕관 SVG 아이콘 (텍스트 생략, PREMIUM 전용)
 */
const PremiumCrownSvgBadge: React.FC = () => (
  <span
    aria-label="PREMIUM"
    style={{
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      width: 34,
      height: 34,
      borderRadius: 999,
      background: 'rgba(245, 158, 11, 0.18)',
      border: '2px solid rgba(250, 204, 21, 0.7)',
      color: '#facc15',
      flexShrink: 0,
    }}
  >
    <svg
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M2 18h20" />
      <path d="M4 18 2 7l5.5 4.5L12 5l4.5 6.5L22 7l-2 11" />
    </svg>
  </span>
);

export const SaturdayUserWinnersShorts: React.FC<{
  manifest: ShortsManifest;
}> = ({ manifest }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const activeScene =
    manifest.scenes.find(
      (s) => frame >= s.startFrame && frame < s.startFrame + s.durationInFrames,
    ) || manifest.scenes[manifest.scenes.length - 1];

  const sceneFrame = Math.max(0, frame - (activeScene?.startFrame || 0));
  const phase = String(activeScene?.visualData?.phase || '');
  const u = manifest.userWinners;

  if (phase === 'OUTRO' || activeScene?.type === 'OUTRO') {
    const showSubscribeCta =
      typeof activeScene?.visualData?.showSubscribeCta === 'boolean'
        ? activeScene.visualData.showSubscribeCta
        : undefined;
    return (
      <Sequence
        from={activeScene.startFrame}
        durationInFrames={activeScene.durationInFrames}
      >
        <HacttoPromoOutro
          subtitle={activeScene.subtitle}
          showSubscribeCta={showSubscribeCta}
        />
      </Sequence>
    );
  }

  const contentScenes = manifest.scenes.filter(
    (s) =>
      s.type !== 'OUTRO' &&
      s.id !== 'scene-weekly-intro' &&
      s.visualData?.phase !== 'WEEKLY_INTRO',
  );
  const stepIndex = Math.max(
    0,
    contentScenes.findIndex((s) => s.id === activeScene?.id),
  );

  const cardPop = spring({ frame: sceneFrame, fps, durationInFrames: 14 });
  const countProgress = interpolate(sceneFrame, [4, 24], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const isWinners = u?.mode === 'WINNERS';
  const winningNumbers = u?.winningNumbers || [];

  return (
    <EveningSceneShell
      theme="sky"
      badgeLabel={
        isWinners
          ? '토 22:00 · 이용자 당첨 리포트'
          : '토 22:00 · 아차상 & 회차 리포트'
      }
      episode={manifest.episode}
      stepIndex={stepIndex}
      totalSteps={contentScenes.length}
      subtitle={activeScene?.subtitle || manifest.title}
      sceneFrame={sceneFrame}
    >
      {u && (
        <>
          {/* Persistent Drawn Winning Numbers Strip */}
          <div
            style={{
              padding: '20px 24px',
              borderRadius: 26,
              background: 'rgba(15, 23, 42, 0.9)',
              border: '2px solid rgba(34, 211, 238, 0.55)',
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span style={{ fontSize: 25, fontWeight: 900, color: '#22d3ee' }}>
                제 {u.episode}회 실제 당첨번호
              </span>
              <span style={{ fontSize: 22, fontWeight: 800, color: '#cbd5e1' }}>
                이용자 총 {u.totalGeneratedGames.toLocaleString()}게임 집계
              </span>
            </div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
              }}
            >
              {winningNumbers.map((num, idx) => (
                <ShortsLottoBall
                  key={num}
                  number={num}
                  size={96}
                  animatePop={phase === 'WINNERS_HOOK'}
                  delay={idx * 3}
                  popDuration={12}
                />
              ))}
              <span
                style={{
                  fontSize: 32,
                  fontWeight: 900,
                  color: '#94a3b8',
                  padding: '0 4px',
                }}
              >
                +
              </span>
              <ShortsLottoBall
                number={u.bonusNumber}
                size={96}
                isBonus
                animatePop={phase === 'WINNERS_HOOK'}
                delay={20}
                popDuration={12}
              />
            </div>
          </div>

          {/* Phase 1: WINNERS_HOOK */}
          {phase === 'WINNERS_HOOK' && (
            <div
              style={{
                padding: '44px 36px',
                borderRadius: 34,
                background: isWinners
                  ? 'linear-gradient(145deg, rgba(34,211,238,0.22) 0%, rgba(15,23,42,0.95) 100%)'
                  : 'linear-gradient(145deg, rgba(99,102,241,0.22) 0%, rgba(15,23,42,0.95) 100%)',
                border: isWinners
                  ? '3px solid #22d3ee'
                  : '3px solid rgba(129, 140, 248, 0.75)',
                textAlign: 'center',
                display: 'flex',
                flexDirection: 'column',
                gap: 18,
                transform: `scale(${interpolate(cardPop, [0, 1], [0.92, 1])})`,
              }}
            >
              <div
                style={{
                  fontSize: 27,
                  fontWeight: 900,
                  color: isWinners ? '#67e8f9' : '#a5b4fc',
                  letterSpacing: '0.08em',
                }}
              >
                {isWinners ? 'HACTTO REAL USER WINNERS' : 'HACTTO DRAW REPORT'}
              </div>
              <div
                style={{
                  fontSize: 52,
                  fontWeight: 900,
                  color: '#ffffff',
                  lineHeight: 1.28,
                  wordBreak: 'keep-all',
                }}
              >
                {isWinners ? (
                  <>
                    실제 이용자 조합에서
                    <br />
                    <span style={{ color: '#facc15' }}>
                      최고 {u.bestRank}등 · 총 {u.totalWinners}건 당첨!
                    </span>
                  </>
                ) : (
                  <>
                    이번 주 이용자 {u.totalGeneratedGames.toLocaleString()}게임
                    <br />
                    <span style={{ color: '#67e8f9' }}>
                      아차상(2적중) {u.nearMissCount}건 집계
                    </span>
                  </>
                )}
              </div>
              <div
                style={{
                  fontSize: 26,
                  fontWeight: 700,
                  color: '#cbd5e1',
                }}
              >
                추첨 전 실제 생성된 AI 조합 + 직접 저장 조합 전수 대조
              </div>
            </div>
          )}

          {/* Phase 2: WINNERS_SCOREBOARD */}
          {phase === 'WINNERS_SCOREBOARD' &&
            (isWinners ? (
              <div
                style={{
                  padding: '32px 28px',
                  borderRadius: 32,
                  background: 'rgba(15, 23, 42, 0.92)',
                  border: '2.5px solid rgba(34, 211, 238, 0.55)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 22,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                  }}
                >
                  <span
                    style={{ fontSize: 30, fontWeight: 900, color: '#ffffff' }}
                  >
                    등수별 당첨 집계
                  </span>
                  <span
                    style={{ fontSize: 32, fontWeight: 900, color: '#facc15' }}
                  >
                    총 {Math.round(u.totalWinners * countProgress)}건
                  </span>
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(5, 1fr)',
                    gap: 12,
                  }}
                >
                  {[
                    ['1등', u.rankCounts.rank1],
                    ['2등', u.rankCounts.rank2],
                    ['3등', u.rankCounts.rank3],
                    ['4등', u.rankCounts.rank4],
                    ['5등', u.rankCounts.rank5],
                  ].map(([label, cnt], idx) => {
                    const active = Number(cnt) > 0;
                    return (
                      <div
                        key={String(label)}
                        style={{
                          textAlign: 'center',
                          padding: '22px 10px',
                          borderRadius: 22,
                          background: active
                            ? 'rgba(250, 204, 21, 0.18)'
                            : 'rgba(30, 41, 59, 0.78)',
                          border: active
                            ? '2px solid rgba(250, 204, 21, 0.8)'
                            : '1.5px solid rgba(148, 163, 184, 0.2)',
                          transform: `scale(${spring({
                            frame: sceneFrame,
                            fps,
                            delay: idx * 2,
                            durationInFrames: 12,
                          })})`,
                        }}
                      >
                        <div
                          style={{
                            fontSize: 24,
                            fontWeight: 800,
                            color: active ? '#fde047' : '#94a3b8',
                          }}
                        >
                          {label}
                        </div>
                        <div
                          style={{
                            fontSize: 44,
                            fontWeight: 900,
                            color: active ? '#ffffff' : '#64748b',
                            marginTop: 6,
                          }}
                        >
                          {Math.round(Number(cnt) * countProgress)}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div
                  style={{
                    fontSize: 25,
                    fontWeight: 700,
                    color: '#cbd5e1',
                    textAlign: 'center',
                  }}
                >
                  2개 적중 아차상 {u.nearMissCount}건 포함 · 추첨 전 생성 기록
                  기준
                </div>
              </div>
            ) : (
              <div
                style={{
                  padding: '32px 28px',
                  borderRadius: 32,
                  background: 'rgba(15, 23, 42, 0.92)',
                  border: '2.5px solid rgba(129, 140, 248, 0.55)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 20,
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
                    style={{ fontSize: 30, fontWeight: 900, color: '#ffffff' }}
                  >
                    제 {u.episode}회 회차 통계 요약
                  </span>
                  <span
                    style={{ fontSize: 26, fontWeight: 900, color: '#67e8f9' }}
                  >
                    아차상 {Math.round(u.nearMissCount * countProgress)}건
                  </span>
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(2, 1fr)',
                    gap: 14,
                  }}
                >
                  {[
                    {
                      label: '당첨번호 총합',
                      value: `${u.drawProfile.sum}`,
                      sub: '평균 138 기준',
                    },
                    {
                      label: '홀짝 비율',
                      value: `${u.drawProfile.oddCount} : ${u.drawProfile.evenCount}`,
                      sub: `연속수 ${u.drawProfile.consecutivePairs}쌍`,
                    },
                    {
                      label: '직전 회차 이월수',
                      value: `${u.drawProfile.carryOverCount}개`,
                      sub: '연속 출현 여부',
                    },
                    {
                      label: '전멸 구간',
                      value:
                        u.drawProfile.missingDecades.length > 0
                          ? u.drawProfile.missingDecades.join(' · ')
                          : '없음',
                      sub: '번호대 분포 특성',
                    },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      style={{
                        padding: '20px 22px',
                        borderRadius: 22,
                        background: 'rgba(30, 41, 59, 0.85)',
                        border: '1.5px solid rgba(148, 163, 184, 0.25)',
                      }}
                    >
                      <div
                        style={{
                          fontSize: 22,
                          fontWeight: 700,
                          color: '#94a3b8',
                        }}
                      >
                        {stat.label}
                      </div>
                      <div
                        style={{
                          fontSize: 36,
                          fontWeight: 900,
                          color: '#ffffff',
                          marginTop: 4,
                        }}
                      >
                        {stat.value}
                      </div>
                      <div
                        style={{
                          fontSize: 20,
                          fontWeight: 600,
                          color: '#67e8f9',
                          marginTop: 2,
                        }}
                      >
                        {stat.sub}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}

          {/* Phase 3: WINNERS_LIST (Featured Combos or Decade Distribution Fallback) */}
          {phase === 'WINNERS_LIST' && (
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              {u.featuredEntries.length > 0 ? (
                u.featuredEntries.map((entry, idx) => {
                  const rowPop = spring({
                    frame: sceneFrame,
                    fps,
                    delay: idx * 4,
                    durationInFrames: 12,
                  });
                  const matchedSet = new Set(entry.matchedNumbers);
                  const isHighRank = entry.rank !== null && entry.rank <= 3;

                  return (
                    <div
                      key={`${entry.id}-${idx}`}
                      style={{
                        padding: '18px 22px',
                        borderRadius: 24,
                        background: 'rgba(15, 23, 42, 0.93)',
                        border: isHighRank
                          ? '2.5px solid #facc15'
                          : '2px solid rgba(56, 189, 248, 0.45)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 12,
                        transform: `scale(${interpolate(rowPop, [0, 1], [0.95, 1])})`,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                        }}
                      >
                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 10,
                          }}
                        >
                          <span
                            style={{
                              padding: '5px 14px',
                              borderRadius: 999,
                              background:
                                entry.rank !== null
                                  ? 'rgba(250, 204, 21, 0.2)'
                                  : 'rgba(34, 211, 238, 0.16)',
                              border:
                                entry.rank !== null
                                  ? '1.5px solid #facc15'
                                  : '1.5px solid rgba(34, 211, 238, 0.6)',
                              fontSize: 22,
                              fontWeight: 900,
                              color:
                                entry.rank !== null ? '#fde047' : '#67e8f9',
                            }}
                          >
                            {entry.rankLabel}
                          </span>
                          <span
                            style={{
                              fontSize: 25,
                              fontWeight: 900,
                              color: '#ffffff',
                            }}
                          >
                            {entry.displayName}
                          </span>
                          <span
                            style={{
                              fontSize: 20,
                              fontWeight: 700,
                              color: '#94a3b8',
                            }}
                          >
                            {entry.createdAtLabel}
                          </span>
                        </div>

                        <div
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                          }}
                        >
                          <span
                            style={{
                              padding: '5px 12px',
                              borderRadius: 999,
                              background:
                                entry.sourceType === 'PERSONAL'
                                  ? 'rgba(168, 85, 247, 0.18)'
                                  : 'rgba(6, 182, 212, 0.16)',
                              border:
                                entry.sourceType === 'PERSONAL'
                                  ? '1.5px solid rgba(192, 132, 252, 0.5)'
                                  : '1.5px solid rgba(34, 211, 238, 0.45)',
                              fontSize: 20,
                              fontWeight: 800,
                              color:
                                entry.sourceType === 'PERSONAL'
                                  ? '#d8b4fe'
                                  : '#67e8f9',
                            }}
                          >
                            {entry.shortLabel}
                          </span>
                          {entry.tier === 'PREMIUM' && <PremiumCrownSvgBadge />}
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: 10,
                        }}
                      >
                        {entry.numbers.map((num) => (
                          <ShortsLottoBall
                            key={num}
                            number={num}
                            size={86}
                            isHit={matchedSet.has(num)}
                            dimmed={!matchedSet.has(num)}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div
                  style={{
                    padding: '32px 28px',
                    borderRadius: 30,
                    background: 'rgba(15, 23, 42, 0.92)',
                    border: '2px solid rgba(34, 211, 238, 0.5)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 18,
                  }}
                >
                  <div
                    style={{
                      fontSize: 28,
                      fontWeight: 900,
                      color: '#67e8f9',
                      textAlign: 'center',
                    }}
                  >
                    제 {u.episode}회 구간별 출현 분포
                  </div>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(5, 1fr)',
                      gap: 12,
                    }}
                  >
                    {[
                      ['1~9', u.drawProfile.decadeCounts.d1],
                      ['10~19', u.drawProfile.decadeCounts.d10],
                      ['20~29', u.drawProfile.decadeCounts.d20],
                      ['30~39', u.drawProfile.decadeCounts.d30],
                      ['40~45', u.drawProfile.decadeCounts.d40],
                    ].map(([range, count]) => (
                      <div
                        key={String(range)}
                        style={{
                          textAlign: 'center',
                          padding: '18px 8px',
                          borderRadius: 18,
                          background:
                            Number(count) > 0
                              ? 'rgba(34, 211, 238, 0.16)'
                              : 'rgba(30, 41, 59, 0.78)',
                          border:
                            Number(count) > 0
                              ? '1.5px solid rgba(34, 211, 238, 0.55)'
                              : '1.5px solid rgba(148, 163, 184, 0.2)',
                        }}
                      >
                        <div
                          style={{
                            fontSize: 20,
                            fontWeight: 700,
                            color: '#cbd5e1',
                          }}
                        >
                          {range}
                        </div>
                        <div
                          style={{
                            fontSize: 38,
                            fontWeight: 900,
                            color: Number(count) > 0 ? '#ffffff' : '#64748b',
                            marginTop: 4,
                          }}
                        >
                          {count}개
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </EveningSceneShell>
  );
};
