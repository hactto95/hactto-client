import React from 'react';
import {
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from '../primitives';
import type { ShortsDayType } from '../types/shorts-manifest.types';

interface WeeklyLineupItem {
  dayType: ShortsDayType;
  dayKr: string;
  dayEn: string;
  topic: string;
  uploadTime: string;
  accent: string;
}

const WEEKLY_LINEUP: readonly WeeklyLineupItem[] = [
  {
    dayType: 'MON_TRIVIA',
    dayKr: '월',
    dayEn: 'MON',
    topic: 'K-로또 찐상식 퀴즈',
    uploadTime: '18:00',
    accent: '#38bdf8',
  },
  {
    dayType: 'TUE_TRIVIA',
    dayKr: '화',
    dayEn: 'TUE',
    topic: '숫자에 숨은 비밀 퀴즈',
    uploadTime: '18:00',
    accent: '#a78bfa',
  },
  {
    dayType: 'WED_TRIVIA',
    dayKr: '수',
    dayEn: 'WED',
    topic: '세계 역대급 복권 퀴즈',
    uploadTime: '18:00',
    accent: '#34d399',
  },
  {
    dayType: 'THU_TRIVIA',
    dayKr: '목',
    dayEn: 'THU',
    topic: '놀라운 과학·확률 퀴즈',
    uploadTime: '18:00',
    accent: '#fb7185',
  },
  {
    dayType: 'FRI_RECOMMEND',
    dayKr: '금',
    dayEn: 'FRI',
    topic: 'AI 이번 주 5조합 공개',
    uploadTime: '18:00',
    accent: '#facc15',
  },
  {
    dayType: 'SAT_WEATHER',
    dayKr: '토',
    dayEn: 'SAT',
    topic: '오늘 날씨 닮은 1등 번호',
    uploadTime: '12:00',
    accent: '#38bdf8',
  },
  {
    dayType: 'SUN_REVIEW',
    dayKr: '일',
    dayEn: 'SUN',
    topic: 'AI 적중 성적표 공개',
    uploadTime: '12:00',
    accent: '#f59e0b',
  },
];

export const WeeklyScheduleIntro: React.FC<{
  dayType: ShortsDayType;
  episode: number;
}> = ({ dayType, episode }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const todayItem =
    WEEKLY_LINEUP.find((item) => item.dayType === dayType) || WEEKLY_LINEUP[0];

  const fadeOutStart = Math.max(
    durationInFrames - 5,
    Math.floor(durationInFrames * 0.88),
  );
  const containerOpacity = interpolate(
    frame,
    [fadeOutStart, durationInFrames],
    [1, 0],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
  );

  const heroScale = spring({
    frame,
    fps,
    durationInFrames: 10,
  });

  const pulseGlow = 0.72 + 0.28 * Math.sin(frame * 0.35);

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        background:
          'radial-gradient(circle at 50% 22%, #1e1b4b 0%, #0b1120 55%, #020617 100%)',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: '92px 60px 84px',
        color: '#ffffff',
        opacity: containerOpacity,
        fontFamily:
          '"Pretendard", "Noto Sans KR", -apple-system, BlinkMacSystemFont, sans-serif',
      }}
    >
      {/* 상단 브랜드 헤더 */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <span
            style={{
              padding: '10px 26px',
              borderRadius: 999,
              background: 'rgba(250, 204, 21, 0.16)',
              border: '2px solid #facc15',
              color: '#fef08a',
              fontSize: 28,
              fontWeight: 900,
              letterSpacing: '0.08em',
            }}
          >
            HACTTO DAILY
          </span>
        </div>
        <span
          style={{
            padding: '10px 24px',
            borderRadius: 999,
            background: 'rgba(148, 163, 184, 0.14)',
            border: '1.5px solid rgba(148, 163, 184, 0.35)',
            color: '#cbd5e1',
            fontSize: 26,
            fontWeight: 800,
          }}
        >
          제 {episode}회
        </span>
      </div>

        {/* 상단 HACTTO 브랜드 홍보 영역 */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          textAlign: 'center',
          gap: 14,
          marginTop: 28,
          marginBottom: 8,
        }}
      >
        <div
          style={{
            fontSize: 84,
            fontWeight: 900,
            letterSpacing: '0.12em',
            lineHeight: 1,
            background:
              'linear-gradient(135deg, #fef08a 0%, #facc15 48%, #38bdf8 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            filter: 'drop-shadow(0 6px 22px rgba(250, 204, 21, 0.28))',
          }}
        >
          HACTTO
        </div>
        <div
          style={{
            fontSize: 32,
            fontWeight: 800,
            color: '#e2e8f0',
            letterSpacing: '-0.01em',
          }}
        >
          AI 로또 데이터 분석 플랫폼
        </div>
        <div
          style={{
            marginTop: 4,
            padding: '10px 30px',
            borderRadius: 999,
            background: 'rgba(56, 189, 248, 0.14)',
            border: '1.5px solid rgba(56, 189, 248, 0.55)',
            color: '#bae6fd',
            fontSize: 27,
            fontWeight: 800,
            letterSpacing: '0.04em',
          }}
        >
          무료 AI 번호 추천 · hactto.com
        </div>
      </div>

      {/* 중앙 TODAY 대형 스포트라이트 카드 */}
      <div
        style={{
          marginTop: 22,
          marginBottom: 8,
          padding: '38px 40px',
          borderRadius: 34,
          background:
            'linear-gradient(135deg, rgba(250, 204, 21, 0.2) 0%, rgba(56, 189, 248, 0.14) 55%, rgba(15, 23, 42, 0.94) 100%)',
          border: `3.5px solid ${todayItem.accent}`,
          boxShadow: `0 20px 60px rgba(0, 0, 0, 0.55), 0 0 ${Math.round(32 * pulseGlow)}px rgba(250, 204, 21, 0.32)`,
          transform: `scale(${heroScale})`,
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
          }}
        >
          <span
            style={{
              padding: '8px 22px',
              borderRadius: 999,
              background: '#facc15',
              color: '#0f172a',
              fontSize: 26,
              fontWeight: 900,
              letterSpacing: '0.08em',
            }}
          >
            TODAY · {todayItem.dayKr}요일 {todayItem.uploadTime}
          </span>
          <span
            style={{
              fontSize: 28,
              fontWeight: 900,
              color: todayItem.accent,
              letterSpacing: '0.12em',
            }}
          >
            {todayItem.dayEn}
          </span>
        </div>

        <div
          style={{
            fontSize: 64,
            fontWeight: 900,
            lineHeight: 1.2,
            letterSpacing: '-0.02em',
            color: '#ffffff',
            textShadow: '0 4px 20px rgba(0, 0, 0, 0.45)',
          }}
        >
          {todayItem.topic}
        </div>
      </div>

      {/* 하단 7일 주간 편성표 리스트 (컴팩트 + 당일 하이라이트) */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
        }}
      >
        <div
          style={{
            fontSize: 24,
            fontWeight: 800,
            color: '#94a3b8',
            letterSpacing: '0.06em',
            marginBottom: 4,
          }}
        >
          WEEKLY LINEUP · 매일 새로운 핵또 숏츠
        </div>

        {WEEKLY_LINEUP.map((item, idx) => {
          const isToday = item.dayType === dayType;
          const rowOpacity = interpolate(
            frame,
            [idx * 0.8, idx * 0.8 + 5],
            [0.45, 1],
            {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            },
          );
          const activeScale = isToday
            ? 1 + 0.025 * Math.sin(frame * 0.35)
            : 1;

          return (
            <div
              key={item.dayType}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: isToday ? '20px 28px' : '15px 24px',
                borderRadius: 22,
                background: isToday
                  ? 'linear-gradient(90deg, rgba(250, 204, 21, 0.22) 0%, rgba(30, 41, 59, 0.96) 100%)'
                  : 'rgba(15, 23, 42, 0.62)',
                border: isToday
                  ? '3px solid #facc15'
                  : '1.5px solid rgba(148, 163, 184, 0.18)',
                boxShadow: isToday
                  ? '0 10px 28px rgba(250, 204, 21, 0.24)'
                  : 'none',
                opacity: isToday ? rowOpacity : rowOpacity * 0.62,
                transform: `scale(${activeScale})`,
              }}
            >
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 20,
                  minWidth: 0,
                }}
              >
                <span
                  style={{
                    width: 58,
                    height: 58,
                    borderRadius: 16,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 30,
                    fontWeight: 900,
                    flexShrink: 0,
                    background: isToday
                      ? '#facc15'
                      : 'rgba(30, 41, 59, 0.9)',
                    color: isToday ? '#0f172a' : '#94a3b8',
                  }}
                >
                  {item.dayKr}
                </span>
                <span
                  style={{
                    fontSize: isToday ? 36 : 30,
                    fontWeight: isToday ? 900 : 700,
                    color: isToday ? '#ffffff' : '#cbd5e1',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {item.topic}
                </span>
              </div>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  flexShrink: 0,
                  marginLeft: 16,
                }}
              >
                <span
                  style={{
                    padding: '6px 16px',
                    borderRadius: 999,
                    background: isToday
                      ? 'rgba(250, 204, 21, 0.2)'
                      : 'rgba(30, 41, 59, 0.9)',
                    border: isToday
                      ? '1.5px solid rgba(250, 204, 21, 0.7)'
                      : '1px solid rgba(148, 163, 184, 0.28)',
                    color: isToday ? '#fef08a' : '#94a3b8',
                    fontSize: 23,
                    fontWeight: 800,
                    fontVariantNumeric: 'tabular-nums',
                    letterSpacing: '0.03em',
                  }}
                >
                  {item.uploadTime}
                </span>
                {isToday && (
                  <span
                    style={{
                      padding: '6px 18px',
                      borderRadius: 999,
                      background: '#facc15',
                      color: '#0f172a',
                      fontSize: 22,
                      fontWeight: 900,
                      letterSpacing: '0.06em',
                    }}
                  >
                    NOW
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
