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
  ShortsWeatherPayload,
} from '../types/shorts-manifest.types';
import { HacttoPromoOutro } from '../components/HacttoPromoOutro';

type SaturdayPhase =
  | 'HOOK'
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
    rawPhase === 'WEATHER_MATCH' ||
    rawPhase === 'WINNING_REVEAL' ||
    rawPhase === 'VERSUS_ONE_PICK'
  ) {
    return rawPhase;
  }

  if (scene.id === 'sat-hook' || scene.type === 'INTRO') return 'HOOK';
  if (scene.id === 'sat-weather') return 'WEATHER_MATCH';
  if (scene.id === 'sat-reveal') return 'WINNING_REVEAL';
  if (scene.id === 'sat-versus') return 'VERSUS_ONE_PICK';

  if (sceneIndex === 0) return 'HOOK';
  if (sceneIndex === 1) return 'WEATHER_MATCH';
  if (sceneIndex === 2) return 'WINNING_REVEAL';
  return 'VERSUS_ONE_PICK';
}

function getWeatherEmoji(
  conditionLabel?: string,
  skyCode?: 'CLEAR' | 'PARTLY_CLOUDY' | 'OVERCAST',
): string {
  const label = conditionLabel || '';
  if (label.includes('눈')) return '❄️';
  if (label.includes('비') || label.includes('소나기')) return '🌧️';
  if (label.includes('흐림') || skyCode === 'OVERCAST') return '☁️';
  if (label.includes('구름') || skyCode === 'PARTLY_CLOUDY') return '⛅';
  return '☀️';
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

const SaturdaySceneView: React.FC<{
  manifest: ShortsManifest;
  scene: ShortsSceneManifest;
  sceneIndex: number;
}> = ({ manifest, scene, sceneIndex }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const weather = manifest.weather || DEFAULT_WEATHER;
  const phase = resolveSaturdayPhase(scene, sceneIndex);
  const episodeNum = weather.episode || manifest.episode;
  const similarity = Number.isFinite(weather.similarityPercent)
    ? weather.similarityPercent
    : 0;
  const todayEmoji = getWeatherEmoji(
    weather.todayWeather.conditionLabel,
    weather.todayWeather.skyCode,
  );
  const matchedEmoji = getWeatherEmoji(weather.matchedWeather.conditionLabel);

  const hookCardScale = spring({
    frame,
    fps,
    durationInFrames: 14,
  });
  const emojiFloatY = Math.sin(frame * 0.14) * 10;

  const animatedSimilarity = interpolate(frame, [0, 28], [0, similarity], {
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
        padding: '88px 56px 84px',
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
            padding: '12px 28px',
            borderRadius: 999,
            background: 'rgba(56, 189, 248, 0.2)',
            border: '2px solid #38bdf8',
            fontSize: 28,
            fontWeight: 800,
            color: '#bae6fd',
          }}
        >
          SATURDAY WEATHER MATCH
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
          gap: 28,
          margin: '28px 0',
        }}
      >
        {phase === 'HOOK' && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 36,
              padding: '64px 44px',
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
                  'radial-gradient(circle, rgba(56, 189, 248, 0.35) 0%, rgba(15, 23, 42, 0.7) 72%)',
                border: '4px solid rgba(250, 204, 21, 0.7)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 152,
                lineHeight: 1,
                transform: `translateY(${emojiFloatY}px)`,
                boxShadow: '0 0 55px rgba(56, 189, 248, 0.45)',
              }}
            >
              {todayEmoji}
            </div>

            <div
              style={{
                padding: '12px 30px',
                borderRadius: 999,
                background: 'rgba(15, 23, 42, 0.88)',
                border: '2px solid rgba(56, 189, 248, 0.55)',
                fontSize: 30,
                fontWeight: 800,
                color: '#7dd3fc',
              }}
            >
              오늘 서울 · {weather.todayDate} ·{' '}
              {weather.todayWeather.conditionLabel}
            </div>

            <div
              style={{
                fontSize: 68,
                fontWeight: 900,
                lineHeight: 1.24,
                wordBreak: 'keep-all',
                color: '#ffffff',
                textShadow: '0 8px 28px rgba(0, 0, 0, 0.65)',
              }}
            >
              오늘 서울 날씨와
              <br />
              <span
                style={{
                  color: '#facc15',
                  fontSize: 84,
                  textShadow: '0 0 32px rgba(250, 204, 21, 0.55)',
                }}
              >
                {similarity.toFixed(1)}%
              </span>{' '}
              닮은
              <br />
              역대 추첨일!
            </div>

            <div
              style={{
                padding: '16px 34px',
                borderRadius: 24,
                background: 'rgba(250, 204, 21, 0.16)',
                border: '2px solid rgba(250, 204, 21, 0.6)',
                fontSize: 32,
                fontWeight: 800,
                color: '#fef08a',
              }}
            >
              그날의 1등 번호 vs AI 원픽 대결 👇
            </div>
          </div>
        )}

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

            {/* 좌우 분할 날씨 비교 카드 */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: 24,
              }}
            >
              {/* 오늘 (서울) */}
              <div
                style={{
                  padding: '36px 28px',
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
                <div style={{ fontSize: 104, lineHeight: 1 }}>{todayEmoji}</div>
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
                    fontSize: 28,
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

              {/* 역대 유사 회차 */}
              <div
                style={{
                  padding: '36px 28px',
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
                <div style={{ fontSize: 104, lineHeight: 1 }}>
                  {matchedEmoji}
                </div>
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
                    fontSize: 28,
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

            {/* 유사도 카운트업 게이지 */}
            <div
              style={{
                padding: '34px 38px',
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
                    fontSize: 72,
                    fontWeight: 900,
                    color: '#facc15',
                    fontVariantNumeric: 'tabular-nums',
                    textShadow: '0 0 28px rgba(250, 204, 21, 0.5)',
                  }}
                >
                  {animatedSimilarity.toFixed(1)}%
                </span>
              </div>

              <div
                style={{
                  width: '100%',
                  height: 30,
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
                    boxShadow: '0 0 24px rgba(250, 204, 21, 0.65)',
                  }}
                />
              </div>

              <div
                style={{
                  marginTop: 14,
                  fontSize: 24,
                  fontWeight: 700,
                  color: '#94a3b8',
                  textAlign: 'center',
                }}
              >
                기온 · 습도 · 풍속 · 하늘상태 · 강수 패턴 종합 분석
              </div>
            </div>
          </>
        )}

        {phase === 'WINNING_REVEAL' && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 32,
            }}
          >
            <div style={{ textAlign: 'center' }}>
              <span
                style={{
                  display: 'inline-block',
                  padding: '10px 28px',
                  borderRadius: 999,
                  background: 'rgba(250, 204, 21, 0.18)',
                  border: '2px solid rgba(250, 204, 21, 0.6)',
                  fontSize: 28,
                  fontWeight: 800,
                  color: '#fef08a',
                  marginBottom: 18,
                }}
              >
                {matchedEmoji} 유사도 {similarity.toFixed(1)}% ·{' '}
                {weather.matchedDate}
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

            {/* 6개 당첨볼 + 보너스볼 순차 팝인 (3프레임 스태거) */}
            <div
              style={{
                padding: '54px 36px',
                borderRadius: 40,
                background:
                  'linear-gradient(160deg, rgba(30, 41, 59, 0.94) 0%, rgba(15, 23, 42, 0.96) 100%)',
                border: '4px solid rgba(56, 189, 248, 0.65)',
                boxShadow:
                  '0 24px 60px rgba(0, 0, 0, 0.55), 0 0 42px rgba(56, 189, 248, 0.22)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 36,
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
                        width: 168,
                        height: 168,
                        borderRadius: '50%',
                        background: st.bg,
                        border: `5px solid ${st.border}`,
                        color: st.text,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 68,
                        fontWeight: 900,
                        transform: `scale(${ballScale})`,
                        boxShadow: '0 16px 34px rgba(0, 0, 0, 0.45)',
                      }}
                    >
                      {num}
                    </div>
                  );
                })}
              </div>

              {/* 보너스 볼 */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 24,
                  padding: '20px 38px',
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
                        width: 112,
                        height: 112,
                        borderRadius: '50%',
                        background: st.bg,
                        border: '4px dashed #facc15',
                        color: st.text,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 48,
                        fontWeight: 900,
                        transform: `scale(${bonusScale})`,
                        boxShadow: '0 0 26px rgba(250, 204, 21, 0.5)',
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
                padding: '22px 32px',
                borderRadius: 24,
                background: 'rgba(139, 92, 246, 0.2)',
                border: '2px solid rgba(168, 85, 247, 0.55)',
                textAlign: 'center',
                fontSize: 32,
                fontWeight: 800,
                color: '#e9d5ff',
              }}
            >
              ⚡ 잠시 후 금요일 AI ONE-PICK과 정면 비교!
            </div>
          </div>
        )}

        {phase === 'VERSUS_ONE_PICK' && (
          <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 24,
            }}
          >
            <div style={{ textAlign: 'center' }}>
              <div
                style={{
                  fontSize: 52,
                  fontWeight: 900,
                  color: '#ffffff',
                  lineHeight: 1.24,
                }}
              >
                날씨 유사 당첨번호 <span style={{ color: '#facc15' }}>VS</span>{' '}
                AI ONE-PICK
              </div>
            </div>

            {/* 상단 카드: 역대 유사 날씨 당첨번호 */}
            <div
              style={{
                padding: '32px 30px',
                borderRadius: 34,
                background:
                  'linear-gradient(135deg, rgba(56, 189, 248, 0.2) 0%, rgba(15, 23, 42, 0.94) 100%)',
                border: '3px solid #38bdf8',
                boxShadow: '0 16px 40px rgba(0, 0, 0, 0.45)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  marginBottom: 22,
                }}
              >
                <span
                  style={{ fontSize: 32, fontWeight: 900, color: '#7dd3fc' }}
                >
                  {matchedEmoji} 제 {weather.matchedEpisode}회 날씨 당첨번호
                </span>
                <span
                  style={{
                    padding: '6px 18px',
                    borderRadius: 999,
                    background: 'rgba(56, 189, 248, 0.22)',
                    color: '#bae6fd',
                    fontSize: 23,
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
                  gap: 14,
                }}
              >
                {weather.matchedWinningNumbers.map((num, idx) => {
                  const st = getShortsBallGradient(num);
                  const isOverlap = overlapSet.has(num);
                  return (
                    <div
                      key={`vs-matched-${num}-${idx}`}
                      style={{
                        width: 124,
                        height: 124,
                        borderRadius: '50%',
                        background: st.bg,
                        border: isOverlap
                          ? '6px solid #facc15'
                          : `3px solid ${st.border}`,
                        color: st.text,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 48,
                        fontWeight: 900,
                        opacity: hasOverlaps && !isOverlap ? 0.65 : 1,
                        transform: isOverlap
                          ? `scale(${overlapPulse})`
                          : 'scale(1)',
                        boxShadow: isOverlap
                          ? '0 0 34px rgba(250, 204, 21, 0.95), 0 0 14px rgba(254, 240, 138, 0.9)'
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
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
              }}
            >
              {hasOverlaps ? (
                <div
                  style={{
                    padding: '16px 36px',
                    borderRadius: 999,
                    background:
                      'linear-gradient(135deg, rgba(250, 204, 21, 0.28) 0%, rgba(234, 179, 8, 0.16) 100%)',
                    border: '3px solid #facc15',
                    color: '#fef08a',
                    fontSize: 32,
                    fontWeight: 900,
                    boxShadow: '0 0 30px rgba(250, 204, 21, 0.45)',
                    transform: `scale(${overlapPulse})`,
                  }}
                >
                  ✨ 겹치는 핵심 번호 ({weather.overlappingNumbers.length}개):{' '}
                  {weather.overlappingNumbers.join(', ')}번
                </div>
              ) : (
                <div
                  style={{
                    padding: '16px 36px',
                    borderRadius: 999,
                    background:
                      'linear-gradient(135deg, rgba(139, 92, 246, 0.3) 0%, rgba(56, 189, 248, 0.22) 100%)',
                    border: '3px solid #a855f7',
                    color: '#e9d5ff',
                    fontSize: 32,
                    fontWeight: 900,
                    boxShadow: '0 0 26px rgba(168, 85, 247, 0.4)',
                  }}
                >
                  ⚡ 완전 새로운 조합 대결!
                </div>
              )}
            </div>

            {/* 하단 카드: 금요일 AI ONE-PICK */}
            <div
              style={{
                padding: '32px 30px',
                borderRadius: 34,
                background:
                  'linear-gradient(135deg, rgba(250, 204, 21, 0.24) 0%, rgba(139, 92, 246, 0.28) 55%, rgba(15, 23, 42, 0.95) 100%)',
                border: '4px solid #facc15',
                boxShadow:
                  '0 18px 46px rgba(139, 92, 246, 0.38), 0 0 24px rgba(250, 204, 21, 0.26)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 14,
                  marginBottom: 10,
                }}
              >
                <span
                  style={{ fontSize: 32, fontWeight: 900, color: '#facc15' }}
                >
                  {weather.fridayOnePick.label}
                </span>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  {weather.fridayOnePick.tier === 'PREMIUM' && (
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
                      }}
                    >
                      PREMIUM
                    </span>
                  )}
                  <span
                    style={{
                      padding: '6px 20px',
                      borderRadius: 999,
                      background: '#facc15',
                      color: '#0f172a',
                      fontSize: 22,
                      fontWeight: 900,
                    }}
                  >
                    AI ONE-PICK
                  </span>
                </div>
              </div>

              <div
                style={{
                  fontSize: 24,
                  fontWeight: 700,
                  color: '#e2e8f0',
                  marginBottom: 20,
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
                  gap: 14,
                }}
              >
                {weather.fridayOnePick.numbers.map((num, idx) => {
                  const st = getShortsBallGradient(num);
                  const isOverlap = overlapSet.has(num);
                  return (
                    <div
                      key={`vs-onepick-${num}-${idx}`}
                      style={{
                        width: 124,
                        height: 124,
                        borderRadius: '50%',
                        background: st.bg,
                        border: isOverlap
                          ? '6px solid #facc15'
                          : `3px solid ${st.border}`,
                        color: st.text,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: 48,
                        fontWeight: 900,
                        opacity: hasOverlaps && !isOverlap ? 0.65 : 1,
                        transform: isOverlap
                          ? `scale(${overlapPulse})`
                          : 'scale(1)',
                        boxShadow: isOverlap
                          ? '0 0 34px rgba(250, 204, 21, 0.95), 0 0 14px rgba(254, 240, 138, 0.9)'
                          : '0 10px 22px rgba(0, 0, 0, 0.35)',
                      }}
                    >
                      {num}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* 댓글 참여 유도 CTA */}
            <div
              style={{
                padding: '22px 30px',
                borderRadius: 26,
                background: 'rgba(15, 23, 42, 0.88)',
                border: '2px solid rgba(56, 189, 248, 0.55)',
                textAlign: 'center',
                fontSize: 32,
                fontWeight: 900,
                color: '#bae6fd',
              }}
            >
              💬 오늘 당신의 픽은? 댓글로 행운의 번호를 남겨주세요!
            </div>
          </div>
        )}
      </div>

      {/* 하단 자막 바 & 면책 안내 */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div
          style={{
            padding: '24px 34px',
            borderRadius: 28,
            background: 'rgba(2, 6, 23, 0.9)',
            border: '2px solid rgba(56, 189, 248, 0.55)',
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
