import React from 'react';
import {
  Sequence,
  useCurrentFrame,
  useVideoConfig,
  spring,
  interpolate,
  getShortsBallGradient,
} from '../primitives';
import type {
  ShortsManifest,
  ShortsSceneManifest,
  ShortsWeatherMatchItem,
  ShortsWeatherPayload,
} from '../types/shorts-manifest.types';
import { HacttoPromoOutro } from '../components/HacttoPromoOutro';
import { AiOnePickCrownIcon } from '../components/ShortsIcons';
import {
  ArrowDownCueIcon,
  CommentBubbleIcon,
  HumidityDropMiniIcon,
  LightningVsIcon,
  RankMedalIcon,
  SparkleClusterIcon,
  ThermometerMiniIcon,
  WeatherConditionSvg,
} from '../components/WeatherShortsIcons';

type SaturdayPhase =
  | 'HOOK'
  | 'RANK_3_REVEAL'
  | 'RANK_2_REVEAL'
  | 'RANK_1_SPOTLIGHT'
  | 'WEATHER_MATCH'
  | 'WINNING_REVEAL'
  | 'VERSUS_ONE_PICK';

function resolveSaturdayPhase(
  scene: ShortsSceneManifest,
  sceneIndex: number,
): SaturdayPhase {
  const rawPhase = scene.visualData?.phase;
  if (
    rawPhase === 'HOOK' ||
    rawPhase === 'RANK_3_REVEAL' ||
    rawPhase === 'RANK_2_REVEAL' ||
    rawPhase === 'RANK_1_SPOTLIGHT' ||
    rawPhase === 'WEATHER_MATCH' ||
    rawPhase === 'WINNING_REVEAL' ||
    rawPhase === 'VERSUS_ONE_PICK'
  ) {
    return rawPhase;
  }

  if (scene.id === 'sat-hook' || scene.type === 'INTRO') return 'HOOK';
  if (scene.id === 'sat-rank3') return 'RANK_3_REVEAL';
  if (scene.id === 'sat-rank2') return 'RANK_2_REVEAL';
  if (scene.id === 'sat-rank1') return 'RANK_1_SPOTLIGHT';
  if (scene.id === 'sat-weather') return 'WEATHER_MATCH';
  if (scene.id === 'sat-reveal') return 'WINNING_REVEAL';
  if (scene.id === 'sat-versus') return 'VERSUS_ONE_PICK';

  if (sceneIndex === 0) return 'HOOK';
  if (sceneIndex === 1) return 'WEATHER_MATCH';
  if (sceneIndex === 2) return 'WINNING_REVEAL';
  return 'VERSUS_ONE_PICK';
}

function formatTemp(value: number | undefined): string {
  if (typeof value !== 'number' || !Number.isFinite(value)) return '-';
  return `${value.toFixed(1)}°C`;
}

const DEFAULT_WEATHER: ShortsWeatherPayload = {
  episode: 0,
  todayDate: '',
  todayWeather: {
    minTemp: 0,
    maxTemp: 0,
    avgHumidity: 0,
    conditionLabel: '맑음',
    skyCode: 'CLEAR',
  },
  matchedEpisode: 0,
  matchedDate: '',
  matchedWeather: {
    minTemp: 0,
    maxTemp: 0,
    avgHumidity: 0,
    conditionLabel: '맑음',
  },
  similarityPercent: 0,
  matchedWinningNumbers: [],
  matchedBonusNumber: 0,
  fridayOnePick: {
    label: '게임 E',
    sourceName: 'AI ONE-PICK',
    numbers: [],
  },
  overlappingNumbers: [],
};

function resolveTopMatches(
  weather: ShortsWeatherPayload,
): ShortsWeatherMatchItem[] {
  if (weather.topMatches && weather.topMatches.length > 0) {
    return weather.topMatches;
  }
  return [
    {
      rank: 1,
      episode: weather.matchedEpisode,
      drawDate: weather.matchedDate,
      similarityPercent: weather.similarityPercent,
      weather: {
        ...weather.matchedWeather,
        skyCode: weather.todayWeather.skyCode,
      },
      winningNumbers: weather.matchedWinningNumbers,
      bonusNumber: weather.matchedBonusNumber,
    },
  ];
}

const RunnerUpRankCard: React.FC<{
  item: ShortsWeatherMatchItem;
  rank: 2 | 3;
  frame: number;
  fps: number;
  compact?: boolean;
}> = ({ item, rank, frame, fps, compact = false }) => {
  const isRank2 = rank === 2;
  const cardScale = compact
    ? 1
    : spring({
        frame,
        fps,
        durationInFrames: 14,
      });
  const animatedSim = compact
    ? item.similarityPercent
    : interpolate(frame, [0, 22], [0, item.similarityPercent], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });

  const accentColor = isRank2 ? '#38bdf8' : '#fb923c';
  const borderColor = isRank2
    ? 'rgba(56, 189, 248, 0.85)'
    : 'rgba(251, 146, 60, 0.72)';
  const bgGradient = isRank2
    ? 'linear-gradient(155deg, rgba(56, 189, 248, 0.22) 0%, rgba(15, 23, 42, 0.95) 100%)'
    : 'linear-gradient(155deg, rgba(251, 146, 60, 0.16) 0%, rgba(15, 23, 42, 0.94) 100%)';

  const ballSize = compact ? 74 : 96;
  const bonusSize = compact ? 64 : 82;

  return (
    <div
      style={{
        padding: compact ? '22px 26px' : '34px 32px',
        borderRadius: compact ? 28 : 36,
        background: bgGradient,
        border: `${compact ? 2 : 3}px solid ${borderColor}`,
        boxShadow: compact
          ? '0 10px 26px rgba(0, 0, 0, 0.35)'
          : `0 20px 50px rgba(0, 0, 0, 0.5), 0 0 36px ${isRank2 ? 'rgba(56, 189, 248, 0.25)' : 'rgba(251, 146, 60, 0.18)'}`,
        opacity: compact ? 0.78 : 1,
        transform: `scale(${cardScale})`,
        display: 'flex',
        flexDirection: 'column',
        gap: compact ? 14 : 22,
      }}
    >
      {/* 헤더 행: 메달 + 회차/날짜 + 유사도 */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <RankMedalIcon rank={rank} size={compact ? 46 : 60} frame={frame} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <div
              style={{
                fontSize: compact ? 30 : 38,
                fontWeight: 900,
                color: '#ffffff',
                lineHeight: 1.15,
              }}
            >
              {rank}위 · 제{' '}
              <span style={{ color: accentColor }}>{item.episode}회</span>
            </div>
            <div
              style={{
                fontSize: compact ? 21 : 24,
                fontWeight: 700,
                color: '#cbd5e1',
              }}
            >
              {item.drawDate}
            </div>
          </div>
        </div>

        <div style={{ textAlign: 'right' }}>
          <div
            style={{
              fontSize: compact ? 18 : 21,
              fontWeight: 700,
              color: '#94a3b8',
            }}
          >
            날씨 유사도
          </div>
          <div
            style={{
              fontSize: compact ? 34 : 46,
              fontWeight: 900,
              color: isRank2 ? '#7dd3fc' : '#fdba74',
              fontVariantNumeric: 'tabular-nums',
              lineHeight: 1.05,
            }}
          >
            {animatedSim.toFixed(1)}%
          </div>
        </div>
      </div>

      {/* 컴팩트 날씨 정보 바 */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: compact ? '10px 18px' : '14px 22px',
          borderRadius: 20,
          background: 'rgba(2, 6, 23, 0.65)',
          border: '1.5px solid rgba(148, 163, 184, 0.22)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <WeatherConditionSvg
            conditionLabel={item.weather.conditionLabel}
            skyCode={item.weather.skyCode}
            size={compact ? 38 : 48}
            frame={frame}
          />
          <span
            style={{
              fontSize: compact ? 24 : 28,
              fontWeight: 800,
              color: '#ffffff',
            }}
          >
            {item.weather.conditionLabel}
          </span>
        </div>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 18,
            fontSize: compact ? 22 : 26,
            fontWeight: 800,
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              color: '#bae6fd',
            }}
          >
            <ThermometerMiniIcon size={compact ? 20 : 24} />
            {formatTemp(item.weather.minTemp)} /{' '}
            {formatTemp(item.weather.maxTemp)}
          </span>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              color: '#cbd5e1',
            }}
          >
            <HumidityDropMiniIcon size={compact ? 18 : 22} />
            {Math.round(item.weather.avgHumidity)}%
          </span>
        </div>
      </div>

      {/* 당첨번호 6개 + 보너스 볼 1줄 */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: compact ? 8 : 10,
        }}
      >
        {item.winningNumbers.map((num, idx) => {
          const st = getShortsBallGradient(num);
          const scale = compact
            ? 1
            : spring({
                frame,
                fps,
                delay: 4 + idx * 2,
                durationInFrames: 10,
              });
          return (
            <div
              key={`r${rank}-${num}-${idx}`}
              style={{
                width: ballSize,
                height: ballSize,
                borderRadius: '50%',
                background: st.bg,
                border: `3px solid ${st.border}`,
                color: st.text,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: compact ? 32 : 42,
                fontWeight: 900,
                transform: `scale(${scale})`,
                boxShadow: '0 8px 18px rgba(0, 0, 0, 0.38)',
              }}
            >
              {num}
            </div>
          );
        })}

        <span
          style={{
            fontSize: compact ? 24 : 30,
            fontWeight: 900,
            color: '#facc15',
          }}
        >
          +
        </span>

        {(() => {
          const st = getShortsBallGradient(item.bonusNumber);
          const bScale = compact
            ? 1
            : spring({
                frame,
                fps,
                delay: 16,
                durationInFrames: 10,
              });
          return (
            <div
              style={{
                width: bonusSize,
                height: bonusSize,
                borderRadius: '50%',
                background: st.bg,
                border: '3px dashed #facc15',
                color: st.text,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: compact ? 28 : 36,
                fontWeight: 900,
                transform: `scale(${bScale})`,
                boxShadow: '0 0 18px rgba(250, 204, 21, 0.45)',
              }}
            >
              {item.bonusNumber}
            </div>
          );
        })()}
      </div>
    </div>
  );
};

const SaturdaySceneView: React.FC<{
  manifest: ShortsManifest;
  scene: ShortsSceneManifest;
  sceneIndex: number;
}> = ({ manifest, scene, sceneIndex }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const weather = manifest.weather || DEFAULT_WEATHER;
  const topMatches = resolveTopMatches(weather);
  const rank1 = topMatches[0];
  const rank2 = topMatches[1];
  const rank3 = topMatches[2];
  const commonNumbers = weather.topThreeCommonNumbers || [];
  const hasCommonNumbers = commonNumbers.length > 0;

  const phase = resolveSaturdayPhase(scene, sceneIndex);
  const episodeNum = weather.episode || manifest.episode;
  const similarity = Number.isFinite(rank1.similarityPercent)
    ? rank1.similarityPercent
    : 0;

  const hookCardScale = spring({
    frame,
    fps,
    durationInFrames: 14,
  });
  const iconFloatY = Math.sin(frame * 0.14) * 8;

  const animatedSimilarity = interpolate(frame, [0, 26], [0, similarity], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const leftCardScale = spring({
    frame,
    fps,
    delay: 0,
    durationInFrames: 14,
  });
  const rightCardScale = spring({
    frame,
    fps,
    delay: 5,
    durationInFrames: 14,
  });

  const overlapSet = new Set(weather.overlappingNumbers || []);
  const hasOverlaps = overlapSet.size > 0;
  const overlapPulse = 1 + 0.055 * Math.sin(frame * 0.26);

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background:
          'linear-gradient(170deg, #07101f 0%, #0f2942 46%, #020617 100%)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '84px 52px 84px',
        color: '#ffffff',
        fontFamily:
          '"Pretendard", "Noto Sans KR", -apple-system, BlinkMacSystemFont, sans-serif',
      }}
    >
      {/* 상단 공통 헤더 배지 */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <span
          style={{
            padding: '12px 26px',
            borderRadius: 999,
            background: 'rgba(56, 189, 248, 0.2)',
            border: '2px solid #38bdf8',
            fontSize: 27,
            fontWeight: 800,
            color: '#bae6fd',
          }}
        >
          SATURDAY WEATHER TOP {topMatches.length}
        </span>
        <span
          style={{
            padding: '12px 26px',
            borderRadius: 999,
            background: 'rgba(250, 204, 21, 0.2)',
            border: '2px solid #facc15',
            fontSize: 27,
            fontWeight: 800,
            color: '#fef08a',
          }}
        >
          제 {episodeNum}회 로또
        </span>
      </div>

      {/* 중앙 씬별 고-유지율 비주얼 */}
      <div
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 24,
          margin: '24px 0',
        }}
      >
        {phase === 'HOOK' && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 32,
              padding: '58px 42px',
              borderRadius: 44,
              background:
                'linear-gradient(160deg, rgba(14, 165, 233, 0.24) 0%, rgba(15, 23, 42, 0.92) 58%, rgba(30, 27, 75, 0.92) 100%)',
              border: '4px solid rgba(56, 189, 248, 0.65)',
              boxShadow:
                '0 28px 80px rgba(0, 0, 0, 0.55), 0 0 60px rgba(56, 189, 248, 0.28)',
              transform: `scale(${hookCardScale})`,
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: 260,
                height: 260,
                borderRadius: '50%',
                background:
                  'radial-gradient(circle, rgba(56, 189, 248, 0.35) 0%, rgba(15, 23, 42, 0.72) 72%)',
                border: '4px solid rgba(250, 204, 21, 0.72)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                transform: `translateY(${iconFloatY}px)`,
                boxShadow: '0 0 55px rgba(56, 189, 248, 0.45)',
              }}
            >
              <WeatherConditionSvg
                conditionLabel={weather.todayWeather.conditionLabel}
                skyCode={weather.todayWeather.skyCode}
                size={188}
                frame={frame}
              />
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 18,
                padding: '12px 28px',
                borderRadius: 999,
                background: 'rgba(15, 23, 42, 0.88)',
                border: '2px solid rgba(56, 189, 248, 0.55)',
                fontSize: 28,
                fontWeight: 800,
                color: '#7dd3fc',
              }}
            >
              <span>
                오늘 서울 · {weather.todayDate} ·{' '}
                {weather.todayWeather.conditionLabel}
              </span>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  color: '#fef08a',
                }}
              >
                <ThermometerMiniIcon size={24} />
                {formatTemp(weather.todayWeather.minTemp)}~
                {formatTemp(weather.todayWeather.maxTemp)}
              </span>
            </div>

            <div
              style={{
                fontSize: 64,
                fontWeight: 900,
                lineHeight: 1.24,
                wordBreak: 'keep-all',
                color: '#ffffff',
                textShadow: '0 8px 28px rgba(0, 0, 0, 0.65)',
              }}
            >
              오늘 서울 날씨와
              <br />
              최대{' '}
              <span
                style={{
                  color: '#facc15',
                  fontSize: 80,
                  textShadow: '0 0 32px rgba(250, 204, 21, 0.55)',
                }}
              >
                {similarity.toFixed(1)}%
              </span>{' '}
              닮은
              <br />
              역대 추첨일 TOP {topMatches.length}!
            </div>

            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 14,
                padding: '16px 34px',
                borderRadius: 24,
                background: 'rgba(250, 204, 21, 0.16)',
                border: '2px solid rgba(250, 204, 21, 0.6)',
                fontSize: 31,
                fontWeight: 800,
                color: '#fef08a',
              }}
            >
              <span>3위 → 2위 → 1위 공개 + AI 원픽 대결</span>
              <ArrowDownCueIcon size={32} frame={frame} />
            </div>
          </div>
        )}

        {phase === 'RANK_3_REVEAL' && rank3 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 26 }}>
            <div style={{ textAlign: 'center' }}>
              <div
                style={{
                  fontSize: 52,
                  fontWeight: 900,
                  color: '#ffffff',
                  lineHeight: 1.2,
                }}
              >
                유사 날씨 역대 추첨일{' '}
                <span style={{ color: '#fb923c' }}>3위</span>
              </div>
              <div
                style={{
                  fontSize: 26,
                  fontWeight: 700,
                  color: '#94a3b8',
                  marginTop: 8,
                }}
              >
                오늘 서울 기온·습도·하늘상태 패턴 대조
              </div>
            </div>

            <RunnerUpRankCard item={rank3} rank={3} frame={frame} fps={fps} />

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
                padding: '20px 28px',
                borderRadius: 24,
                background: 'rgba(56, 189, 248, 0.14)',
                border: '2px solid rgba(56, 189, 248, 0.5)',
                fontSize: 30,
                fontWeight: 800,
                color: '#bae6fd',
              }}
            >
              <LightningVsIcon size={30} />
              <span>이어서 더 닮은 2위 회차 공개!</span>
            </div>
          </div>
        )}

        {phase === 'RANK_2_REVEAL' && rank2 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ textAlign: 'center' }}>
              <div
                style={{
                  fontSize: 48,
                  fontWeight: 900,
                  color: '#ffffff',
                  lineHeight: 1.2,
                }}
              >
                유사 날씨 역대 추첨일{' '}
                <span style={{ color: '#38bdf8' }}>2위</span>
              </div>
            </div>

            {rank3 && (
              <RunnerUpRankCard
                item={rank3}
                rank={3}
                frame={frame}
                fps={fps}
                compact
              />
            )}

            <RunnerUpRankCard item={rank2} rank={2} frame={frame} fps={fps} />

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
                padding: '18px 26px',
                borderRadius: 24,
                background: 'rgba(250, 204, 21, 0.16)',
                border: '2px solid rgba(250, 204, 21, 0.55)',
                fontSize: 30,
                fontWeight: 800,
                color: '#fef08a',
              }}
            >
              <LightningVsIcon size={30} />
              <span>잠시 후, 가장 닮은 1위 회차 공개!</span>
            </div>
          </div>
        )}

        {phase === 'RANK_1_SPOTLIGHT' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {/* 상단 1위 타이틀 */}
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 10,
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '10px 28px',
                  borderRadius: 999,
                  background: 'rgba(250, 204, 21, 0.18)',
                  border: '2px solid rgba(250, 204, 21, 0.65)',
                }}
              >
                <RankMedalIcon rank={1} size={42} frame={frame} />
                <span
                  style={{
                    fontSize: 30,
                    fontWeight: 900,
                    color: '#fef08a',
                  }}
                >
                  오늘의 날씨 유사도 1위 · {rank1.drawDate}
                </span>
              </div>
              <div
                style={{
                  fontSize: 54,
                  fontWeight: 900,
                  color: '#ffffff',
                  lineHeight: 1.2,
                }}
              >
                제 <span style={{ color: '#facc15' }}>{rank1.episode}회</span>{' '}
                실제 1등 당첨번호
              </div>
            </div>

            {/* 컴팩트 1행 날씨 대조 + 유사도 게이지 */}
            <div
              style={{
                padding: '24px 28px',
                borderRadius: 32,
                background: 'rgba(15, 23, 42, 0.94)',
                border: '3px solid rgba(56, 189, 248, 0.55)',
                boxShadow: '0 16px 40px rgba(0, 0, 0, 0.45)',
                display: 'flex',
                flexDirection: 'column',
                gap: 18,
              }}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr auto 1fr',
                  alignItems: 'center',
                  gap: 16,
                }}
              >
                {/* 오늘 서울 */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '14px 16px',
                    borderRadius: 22,
                    background: 'rgba(56, 189, 248, 0.14)',
                    border: '2px solid rgba(56, 189, 248, 0.5)',
                  }}
                >
                  <WeatherConditionSvg
                    conditionLabel={weather.todayWeather.conditionLabel}
                    skyCode={weather.todayWeather.skyCode}
                    size={62}
                    frame={frame}
                  />
                  <div
                    style={{ display: 'flex', flexDirection: 'column', gap: 4 }}
                  >
                    <span
                      style={{
                        fontSize: 22,
                        fontWeight: 900,
                        color: '#bae6fd',
                      }}
                    >
                      오늘 서울
                    </span>
                    <span
                      style={{
                        fontSize: 21,
                        fontWeight: 800,
                        color: '#ffffff',
                      }}
                    >
                      {formatTemp(weather.todayWeather.minTemp)} /{' '}
                      {formatTemp(weather.todayWeather.maxTemp)}
                    </span>
                    <span
                      style={{
                        fontSize: 20,
                        fontWeight: 700,
                        color: '#94a3b8',
                      }}
                    >
                      습도 {Math.round(weather.todayWeather.avgHumidity)}%
                    </span>
                  </div>
                </div>

                {/* 중앙 유사도 */}
                <div style={{ textAlign: 'center', padding: '0 6px' }}>
                  <div
                    style={{
                      fontSize: 20,
                      fontWeight: 800,
                      color: '#94a3b8',
                    }}
                  >
                    종합 유사도
                  </div>
                  <div
                    style={{
                      fontSize: 52,
                      fontWeight: 900,
                      color: '#facc15',
                      fontVariantNumeric: 'tabular-nums',
                      textShadow: '0 0 24px rgba(250, 204, 21, 0.5)',
                      lineHeight: 1.1,
                    }}
                  >
                    {animatedSimilarity.toFixed(1)}%
                  </div>
                </div>

                {/* 1위 회차 */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '14px 16px',
                    borderRadius: 22,
                    background: 'rgba(250, 204, 21, 0.14)',
                    border: '2px solid rgba(250, 204, 21, 0.55)',
                  }}
                >
                  <WeatherConditionSvg
                    conditionLabel={rank1.weather.conditionLabel}
                    skyCode={rank1.weather.skyCode}
                    size={62}
                    frame={frame}
                  />
                  <div
                    style={{ display: 'flex', flexDirection: 'column', gap: 4 }}
                  >
                    <span
                      style={{
                        fontSize: 22,
                        fontWeight: 900,
                        color: '#fef08a',
                      }}
                    >
                      제 {rank1.episode}회
                    </span>
                    <span
                      style={{
                        fontSize: 21,
                        fontWeight: 800,
                        color: '#ffffff',
                      }}
                    >
                      {formatTemp(rank1.weather.minTemp)} /{' '}
                      {formatTemp(rank1.weather.maxTemp)}
                    </span>
                    <span
                      style={{
                        fontSize: 20,
                        fontWeight: 700,
                        color: '#94a3b8',
                      }}
                    >
                      습도 {Math.round(rank1.weather.avgHumidity)}%
                    </span>
                  </div>
                </div>
              </div>

              {/* 유사도 프로그레스 바 */}
              <div
                style={{
                  width: '100%',
                  height: 20,
                  borderRadius: 999,
                  background: 'rgba(30, 41, 59, 0.95)',
                  overflow: 'hidden',
                  border: '1.5px solid rgba(148, 163, 184, 0.3)',
                }}
              >
                <div
                  style={{
                    width: `${Math.min(100, Math.max(0, animatedSimilarity))}%`,
                    height: '100%',
                    borderRadius: 999,
                    background:
                      'linear-gradient(90deg, #38bdf8 0%, #818cf8 55%, #facc15 100%)',
                    boxShadow: '0 0 20px rgba(250, 204, 21, 0.6)',
                  }}
                />
              </div>
            </div>

            {/* 1위 대형 당첨볼 쇼케이스 */}
            <div
              style={{
                padding: '40px 32px',
                borderRadius: 38,
                background:
                  'linear-gradient(160deg, rgba(30, 41, 59, 0.94) 0%, rgba(15, 23, 42, 0.96) 100%)',
                border: '4px solid rgba(250, 204, 21, 0.72)',
                boxShadow:
                  '0 22px 54px rgba(0, 0, 0, 0.52), 0 0 38px rgba(250, 204, 21, 0.2)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 28,
              }}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: 24,
                  justifyItems: 'center',
                }}
              >
                {rank1.winningNumbers.map((num, idx) => {
                  const st = getShortsBallGradient(num);
                  const ballScale = spring({
                    frame,
                    fps,
                    delay: 8 + idx * 3,
                    durationInFrames: 12,
                  });
                  return (
                    <div
                      key={`rank1-${num}-${idx}`}
                      style={{
                        width: 146,
                        height: 146,
                        borderRadius: '50%',
                        background: st.bg,
                        border: `5px solid ${st.border}`,
                        color: st.text,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 60,
                        fontWeight: 900,
                        transform: `scale(${ballScale})`,
                        boxShadow: '0 14px 30px rgba(0, 0, 0, 0.45)',
                      }}
                    >
                      {num}
                    </div>
                  );
                })}
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 22,
                  padding: '16px 34px',
                  borderRadius: 999,
                  background: 'rgba(2, 6, 23, 0.72)',
                  border: '2px dashed rgba(250, 204, 21, 0.65)',
                }}
              >
                <span
                  style={{ fontSize: 32, fontWeight: 900, color: '#fef08a' }}
                >
                  + 보너스 볼
                </span>
                {(() => {
                  const st = getShortsBallGradient(rank1.bonusNumber);
                  const bonusScale = spring({
                    frame,
                    fps,
                    delay: 26,
                    durationInFrames: 12,
                  });
                  return (
                    <div
                      style={{
                        width: 98,
                        height: 98,
                        borderRadius: '50%',
                        background: st.bg,
                        border: '4px dashed #facc15',
                        color: st.text,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 42,
                        fontWeight: 900,
                        transform: `scale(${bonusScale})`,
                        boxShadow: '0 0 24px rgba(250, 204, 21, 0.5)',
                      }}
                    >
                      {rank1.bonusNumber}
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        )}

        {/* 하위 호환: 구 DB 잡(WEATHER_MATCH) 렌더링 */}
        {phase === 'WEATHER_MATCH' && (
          <>
            <div style={{ textAlign: 'center' }}>
              <div
                style={{
                  fontSize: 54,
                  fontWeight: 900,
                  color: '#ffffff',
                  lineHeight: 1.25,
                }}
              >
                서울 날씨 <span style={{ color: '#38bdf8' }}>정밀 매칭</span>{' '}
                결과
              </div>
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 700,
                  color: '#94a3b8',
                  marginTop: 10,
                }}
              >
                기상청 서울 관측 데이터 기준 역대 추첨일 대조
              </div>
            </div>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 24,
              }}
            >
              <div
                style={{
                  padding: '34px 26px',
                  borderRadius: 34,
                  background:
                    'linear-gradient(160deg, rgba(56, 189, 248, 0.2) 0%, rgba(15, 23, 42, 0.94) 100%)',
                  border: '3px solid #38bdf8',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 18,
                  transform: `scale(${leftCardScale})`,
                  boxShadow: '0 18px 42px rgba(0, 0, 0, 0.45)',
                }}
              >
                <span
                  style={{
                    padding: '8px 22px',
                    borderRadius: 999,
                    background: 'rgba(56, 189, 248, 0.25)',
                    color: '#bae6fd',
                    fontSize: 26,
                    fontWeight: 900,
                  }}
                >
                  오늘 서울
                </span>
                <div
                  style={{ fontSize: 26, fontWeight: 700, color: '#cbd5e1' }}
                >
                  {weather.todayDate}
                </div>
                <WeatherConditionSvg
                  conditionLabel={weather.todayWeather.conditionLabel}
                  skyCode={weather.todayWeather.skyCode}
                  size={112}
                  frame={frame}
                />
                <div
                  style={{ fontSize: 38, fontWeight: 900, color: '#ffffff' }}
                >
                  {weather.todayWeather.conditionLabel}
                </div>
                <div
                  style={{
                    width: '100%',
                    padding: '18px 20px',
                    borderRadius: 22,
                    background: 'rgba(2, 6, 23, 0.65)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    fontSize: 26,
                    fontWeight: 800,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span style={{ color: '#94a3b8' }}>최저 / 최고</span>
                    <span style={{ color: '#38bdf8' }}>
                      {formatTemp(weather.todayWeather.minTemp)} /{' '}
                      {formatTemp(weather.todayWeather.maxTemp)}
                    </span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span style={{ color: '#94a3b8' }}>평균 습도</span>
                    <span style={{ color: '#e2e8f0' }}>
                      {Math.round(weather.todayWeather.avgHumidity)}%
                    </span>
                  </div>
                </div>
              </div>

              <div
                style={{
                  padding: '34px 26px',
                  borderRadius: 34,
                  background:
                    'linear-gradient(160deg, rgba(250, 204, 21, 0.2) 0%, rgba(15, 23, 42, 0.94) 100%)',
                  border: '3px solid #facc15',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 18,
                  transform: `scale(${rightCardScale})`,
                  boxShadow: '0 18px 42px rgba(0, 0, 0, 0.45)',
                }}
              >
                <span
                  style={{
                    padding: '8px 22px',
                    borderRadius: 999,
                    background: 'rgba(250, 204, 21, 0.25)',
                    color: '#fef08a',
                    fontSize: 26,
                    fontWeight: 900,
                  }}
                >
                  제 {weather.matchedEpisode}회 추첨일
                </span>
                <div
                  style={{ fontSize: 26, fontWeight: 700, color: '#cbd5e1' }}
                >
                  {weather.matchedDate}
                </div>
                <WeatherConditionSvg
                  conditionLabel={weather.matchedWeather.conditionLabel}
                  size={112}
                  frame={frame}
                />
                <div
                  style={{ fontSize: 38, fontWeight: 900, color: '#ffffff' }}
                >
                  {weather.matchedWeather.conditionLabel}
                </div>
                <div
                  style={{
                    width: '100%',
                    padding: '18px 20px',
                    borderRadius: 22,
                    background: 'rgba(2, 6, 23, 0.65)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                    fontSize: 26,
                    fontWeight: 800,
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span style={{ color: '#94a3b8' }}>최저 / 최고</span>
                    <span style={{ color: '#facc15' }}>
                      {formatTemp(weather.matchedWeather.minTemp)} /{' '}
                      {formatTemp(weather.matchedWeather.maxTemp)}
                    </span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                    }}
                  >
                    <span style={{ color: '#94a3b8' }}>평균 습도</span>
                    <span style={{ color: '#e2e8f0' }}>
                      {Math.round(weather.matchedWeather.avgHumidity)}%
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div
              style={{
                padding: '32px 36px',
                borderRadius: 34,
                background: 'rgba(15, 23, 42, 0.92)',
                border: '3px solid rgba(56, 189, 248, 0.5)',
                boxShadow: '0 18px 44px rgba(0, 0, 0, 0.45)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                  marginBottom: 18,
                }}
              >
                <span
                  style={{ fontSize: 34, fontWeight: 900, color: '#e2e8f0' }}
                >
                  날씨 종합 유사도
                </span>
                <span
                  style={{
                    fontSize: 70,
                    fontWeight: 900,
                    color: '#facc15',
                    fontVariantNumeric: 'tabular-nums',
                  }}
                >
                  {animatedSimilarity.toFixed(1)}%
                </span>
              </div>
              <div
                style={{
                  width: '100%',
                  height: 28,
                  borderRadius: 999,
                  background: 'rgba(30, 41, 59, 0.95)',
                  overflow: 'hidden',
                  border: '2px solid rgba(148, 163, 184, 0.3)',
                }}
              >
                <div
                  style={{
                    width: `${Math.min(100, Math.max(0, animatedSimilarity))}%`,
                    height: '100%',
                    borderRadius: 999,
                    background:
                      'linear-gradient(90deg, #38bdf8 0%, #818cf8 55%, #facc15 100%)',
                  }}
                />
              </div>
            </div>
          </>
        )}

        {/* 하위 호환: 구 DB 잡(WINNING_REVEAL) 렌더링 */}
        {phase === 'WINNING_REVEAL' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 30 }}>
            <div style={{ textAlign: 'center' }}>
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 10,
                  padding: '10px 26px',
                  borderRadius: 999,
                  background: 'rgba(250, 204, 21, 0.18)',
                  border: '2px solid rgba(250, 204, 21, 0.6)',
                  fontSize: 28,
                  fontWeight: 800,
                  color: '#fef08a',
                  marginBottom: 16,
                }}
              >
                <WeatherConditionSvg
                  conditionLabel={weather.matchedWeather.conditionLabel}
                  size={34}
                  frame={frame}
                />
                <span>
                  유사도 {similarity.toFixed(1)}% · {weather.matchedDate}
                </span>
              </span>
              <div
                style={{
                  fontSize: 58,
                  fontWeight: 900,
                  color: '#ffffff',
                  lineHeight: 1.25,
                }}
              >
                제{' '}
                <span style={{ color: '#facc15' }}>
                  {weather.matchedEpisode}회
                </span>{' '}
                실제 1등 당첨번호
              </div>
            </div>

            <div
              style={{
                padding: '50px 36px',
                borderRadius: 40,
                background:
                  'linear-gradient(160deg, rgba(30, 41, 59, 0.94) 0%, rgba(15, 23, 42, 0.96) 100%)',
                border: '4px solid rgba(56, 189, 248, 0.65)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 34,
              }}
            >
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: 28,
                  justifyItems: 'center',
                }}
              >
                {weather.matchedWinningNumbers.map((num, idx) => {
                  const st = getShortsBallGradient(num);
                  const ballScale = spring({
                    frame,
                    fps,
                    delay: idx * 3,
                    durationInFrames: 12,
                  });
                  return (
                    <div
                      key={`reveal-${num}-${idx}`}
                      style={{
                        width: 164,
                        height: 164,
                        borderRadius: '50%',
                        background: st.bg,
                        border: `5px solid ${st.border}`,
                        color: st.text,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 66,
                        fontWeight: 900,
                        transform: `scale(${ballScale})`,
                      }}
                    >
                      {num}
                    </div>
                  );
                })}
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 24,
                  padding: '18px 36px',
                  borderRadius: 999,
                  background: 'rgba(2, 6, 23, 0.72)',
                  border: '2px dashed rgba(250, 204, 21, 0.6)',
                }}
              >
                <span
                  style={{ fontSize: 34, fontWeight: 900, color: '#fef08a' }}
                >
                  + 보너스 볼
                </span>
                {(() => {
                  const st = getShortsBallGradient(weather.matchedBonusNumber);
                  const bonusScale = spring({
                    frame,
                    fps,
                    delay: 18,
                    durationInFrames: 12,
                  });
                  return (
                    <div
                      style={{
                        width: 110,
                        height: 110,
                        borderRadius: '50%',
                        background: st.bg,
                        border: '4px dashed #facc15',
                        color: st.text,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 46,
                        fontWeight: 900,
                        transform: `scale(${bonusScale})`,
                      }}
                    >
                      {weather.matchedBonusNumber}
                    </div>
                  );
                })()}
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 12,
                padding: '20px 30px',
                borderRadius: 24,
                background: 'rgba(139, 92, 246, 0.2)',
                border: '2px solid rgba(168, 85, 247, 0.55)',
                fontSize: 31,
                fontWeight: 800,
                color: '#e9d5ff',
              }}
            >
              <LightningVsIcon size={30} />
              <span>잠시 후 금요일 AI ONE-PICK과 정면 비교!</span>
            </div>
          </div>
        )}

        {phase === 'VERSUS_ONE_PICK' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <div style={{ textAlign: 'center' }}>
              <div
                style={{
                  fontSize: 48,
                  fontWeight: 900,
                  color: '#ffffff',
                  lineHeight: 1.22,
                }}
              >
                날씨 1위 당첨번호 <span style={{ color: '#facc15' }}>VS</span>{' '}
                AI ONE-PICK
              </div>
            </div>

            {/* 상단 카드: 1위 역대 유사 날씨 당첨번호 */}
            <div
              style={{
                padding: '26px 28px',
                borderRadius: 32,
                background:
                  'linear-gradient(135deg, rgba(56, 189, 248, 0.2) 0%, rgba(15, 23, 42, 0.94) 100%)',
                border: '3px solid #38bdf8',
                boxShadow: '0 14px 36px rgba(0, 0, 0, 0.45)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 18,
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 10,
                    fontSize: 30,
                    fontWeight: 900,
                    color: '#7dd3fc',
                  }}
                >
                  <WeatherConditionSvg
                    conditionLabel={rank1.weather.conditionLabel}
                    skyCode={rank1.weather.skyCode}
                    size={36}
                    frame={frame}
                  />
                  <span>1위 제 {rank1.episode}회 당첨번호</span>
                </span>
                <span
                  style={{
                    padding: '6px 16px',
                    borderRadius: 999,
                    background: 'rgba(56, 189, 248, 0.22)',
                    color: '#bae6fd',
                    fontSize: 22,
                    fontWeight: 800,
                  }}
                >
                  유사도 {similarity.toFixed(1)}%
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                {rank1.winningNumbers.map((num, idx) => {
                  const st = getShortsBallGradient(num);
                  const isOverlap = overlapSet.has(num);
                  return (
                    <div
                      key={`vs-matched-${num}-${idx}`}
                      style={{
                        width: 118,
                        height: 118,
                        borderRadius: '50%',
                        background: st.bg,
                        border: isOverlap
                          ? '6px solid #facc15'
                          : `3px solid ${st.border}`,
                        color: st.text,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 46,
                        fontWeight: 900,
                        opacity: hasOverlaps && !isOverlap ? 0.65 : 1,
                        transform: isOverlap
                          ? `scale(${overlapPulse})`
                          : 'scale(1)',
                        boxShadow: isOverlap
                          ? '0 0 32px rgba(250, 204, 21, 0.95), 0 0 12px rgba(254, 240, 138, 0.9)'
                          : '0 10px 22px rgba(0, 0, 0, 0.35)',
                      }}
                    >
                      {num}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 중앙 교집합 / 대결 배지 */}
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              {hasOverlaps ? (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '14px 32px',
                    borderRadius: 999,
                    background:
                      'linear-gradient(135deg, rgba(250, 204, 21, 0.28) 0%, rgba(234, 179, 8, 0.16) 100%)',
                    border: '3px solid #facc15',
                    color: '#fef08a',
                    fontSize: 30,
                    fontWeight: 900,
                    boxShadow: '0 0 28px rgba(250, 204, 21, 0.45)',
                    transform: `scale(${overlapPulse})`,
                  }}
                >
                  <SparkleClusterIcon size={30} frame={frame} />
                  <span>
                    겹치는 핵심 번호 ({weather.overlappingNumbers.length}개):{' '}
                    {weather.overlappingNumbers.join(', ')}번
                  </span>
                </div>
              ) : (
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 12,
                    padding: '14px 32px',
                    borderRadius: 999,
                    background:
                      'linear-gradient(135deg, rgba(139, 92, 246, 0.3) 0%, rgba(56, 189, 248, 0.22) 100%)',
                    border: '3px solid #a855f7',
                    color: '#e9d5ff',
                    fontSize: 30,
                    fontWeight: 900,
                    boxShadow: '0 0 24px rgba(168, 85, 247, 0.4)',
                  }}
                >
                  <LightningVsIcon size={28} />
                  <span>완전 새로운 조합 대결!</span>
                </div>
              )}
            </div>

            {/* 하단 카드: 금요일 AI ONE-PICK */}
            <div
              style={{
                padding: '26px 28px',
                borderRadius: 32,
                background:
                  'linear-gradient(135deg, rgba(250, 204, 21, 0.24) 0%, rgba(139, 92, 246, 0.28) 55%, rgba(15, 23, 42, 0.95) 100%)',
                border: '4px solid #facc15',
                boxShadow:
                  '0 16px 42px rgba(139, 92, 246, 0.38), 0 0 22px rgba(250, 204, 21, 0.26)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 14,
                  marginBottom: 8,
                }}
              >
                <span
                  style={{ fontSize: 30, fontWeight: 900, color: '#facc15' }}
                >
                  {weather.fridayOnePick.label}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {weather.fridayOnePick.tier === 'PREMIUM' && (
                    <span
                      style={{
                        padding: '6px 16px',
                        borderRadius: 999,
                        background:
                          'linear-gradient(135deg, #facc15 0%, #a855f7 100%)',
                        border: '1.5px solid rgba(254, 240, 138, 0.85)',
                        color: '#ffffff',
                        fontSize: 20,
                        fontWeight: 900,
                      }}
                    >
                      PREMIUM
                    </span>
                  )}
                  <span
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 7,
                      padding: '6px 18px',
                      borderRadius: 999,
                      background: '#facc15',
                      color: '#0f172a',
                      fontSize: 21,
                      fontWeight: 900,
                    }}
                  >
                    <AiOnePickCrownIcon size={20} />
                    <span>AI ONE-PICK</span>
                  </span>
                </div>
              </div>

              <div
                style={{
                  fontSize: 23,
                  fontWeight: 700,
                  color: '#e2e8f0',
                  marginBottom: 18,
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                }}
              >
                {weather.fridayOnePick.sourceName}
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  gap: 12,
                }}
              >
                {weather.fridayOnePick.numbers.map((num, idx) => {
                  const st = getShortsBallGradient(num);
                  const isOverlap = overlapSet.has(num);
                  return (
                    <div
                      key={`vs-onepick-${num}-${idx}`}
                      style={{
                        width: 118,
                        height: 118,
                        borderRadius: '50%',
                        background: st.bg,
                        border: isOverlap
                          ? '6px solid #facc15'
                          : `3px solid ${st.border}`,
                        color: st.text,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 46,
                        fontWeight: 900,
                        opacity: hasOverlaps && !isOverlap ? 0.65 : 1,
                        transform: isOverlap
                          ? `scale(${overlapPulse})`
                          : 'scale(1)',
                        boxShadow: isOverlap
                          ? '0 0 32px rgba(250, 204, 21, 0.95), 0 0 12px rgba(254, 240, 138, 0.9)'
                          : '0 10px 22px rgba(0, 0, 0, 0.35)',
                      }}
                    >
                      {num}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 신규: TOP 3 공통 출현 번호 슬림 필 (세이프존 친화적 1줄 압축) */}
            {hasCommonNumbers && (
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexWrap: 'wrap',
                  gap: 14,
                  padding: '16px 24px',
                  borderRadius: 24,
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '2px solid rgba(56, 189, 248, 0.55)',
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8,
                    fontSize: 25,
                    fontWeight: 900,
                    color: '#bae6fd',
                  }}
                >
                  <SparkleClusterIcon size={24} frame={frame} />
                  <span>TOP 3 공통 출현</span>
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {commonNumbers.slice(0, 5).map((entry) => {
                    const st = getShortsBallGradient(entry.number);
                    return (
                      <div
                        key={`common-${entry.number}`}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          padding: '5px 12px 5px 6px',
                          borderRadius: 999,
                          background: 'rgba(30, 41, 59, 0.92)',
                          border: '1.5px solid rgba(250, 204, 21, 0.6)',
                        }}
                      >
                        <span
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: '50%',
                            background: st.bg,
                            color: st.text,
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: 22,
                            fontWeight: 900,
                          }}
                        >
                          {entry.number}
                        </span>
                        <span
                          style={{
                            fontSize: 20,
                            fontWeight: 900,
                            color: '#fef08a',
                          }}
                        >
                          ×{entry.count}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* 하단 자막 바 (4씬에서는 댓글 CTA 아이콘 통합) & 면책 안내 */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 12,
            padding: '22px 32px',
            borderRadius: 28,
            background: 'rgba(2, 6, 23, 0.9)',
            border: '2px solid rgba(56, 189, 248, 0.55)',
            fontSize: 33,
            fontWeight: 800,
            color: '#fef08a',
            textAlign: 'center',
            lineHeight: 1.36,
            wordBreak: 'keep-all',
          }}
        >
          {phase === 'VERSUS_ONE_PICK' && <CommentBubbleIcon size={34} />}
          <span>{scene.subtitle}</span>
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
          ※ 기상청 서울 관측 데이터 · AI 통계 분석 참고용 · 당첨 보장 아님
        </div>
      </div>
    </div>
  );
};

export const SaturdayWeatherShorts: React.FC<{
  manifest: ShortsManifest;
}> = ({ manifest }) => {
  return (
    <div style={{ width: 1080, height: 1920, position: 'relative' }}>
      {manifest.scenes.map((scene, idx) => (
        <Sequence
          key={scene.id}
          from={scene.startFrame}
          durationInFrames={scene.durationInFrames}
        >
          {scene.type === 'OUTRO' ? (
            <HacttoPromoOutro subtitle={scene.subtitle} />
          ) : (
            <SaturdaySceneView
              manifest={manifest}
              scene={scene}
              sceneIndex={idx}
            />
          )}
        </Sequence>
      ))}
    </div>
  );
};
