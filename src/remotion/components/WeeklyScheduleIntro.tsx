import React from 'react';
import {
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from '../primitives';
import type { ShortsDayType } from '../types/shorts-manifest.types';

interface WeeklySlotItem {
  dayType: ShortsDayType;
  uploadTime: string;
  slotLabel: string;
  topic: string;
  shortLabel: string;
  accent: string;
}

interface WeeklyDayRow {
  dayKr: string;
  dayEn: string;
  slots: WeeklySlotItem[];
}

const WEEKLY_LINEUP: readonly WeeklyDayRow[] = [
  {
    dayKr: '월',
    dayEn: 'MON',
    slots: [
      {
        dayType: 'MON_TRIVIA',
        uploadTime: '07:00',
        slotLabel: '출근길',
        topic: 'K-로또 찐상식 퀴즈',
        shortLabel: 'K-로또 퀴즈',
        accent: '#38bdf8',
      },
      {
        dayType: 'MON_EVENING_TREND',
        uploadTime: '18:00',
        slotLabel: '퇴근길',
        topic: '주간 번호 시그널 HOT·COLD',
        shortLabel: '번호 시그널',
        accent: '#22d3ee',
      },
    ],
  },
  {
    dayKr: '화',
    dayEn: 'TUE',
    slots: [
      {
        dayType: 'TUE_TRIVIA',
        uploadTime: '07:00',
        slotLabel: '출근길',
        topic: '숫자에 숨은 비밀 퀴즈',
        shortLabel: '숫자 퀴즈',
        accent: '#a78bfa',
      },
      {
        dayType: 'TUE_EVENING_BACKTEST',
        uploadTime: '18:00',
        slotLabel: '퇴근길',
        topic: '극한 조합 역대 백테스트',
        shortLabel: '역대 백테스트',
        accent: '#c084fc',
      },
    ],
  },
  {
    dayKr: '수',
    dayEn: 'WED',
    slots: [
      {
        dayType: 'WED_TRIVIA',
        uploadTime: '07:00',
        slotLabel: '출근길',
        topic: '세계 역대급 복권 퀴즈',
        shortLabel: '세계 퀴즈',
        accent: '#34d399',
      },
      {
        dayType: 'WED_EVENING_FACTCHECK',
        uploadTime: '18:00',
        slotLabel: '퇴근길',
        topic: '로또 속설 O/X 팩트체크',
        shortLabel: '속설 팩트체크',
        accent: '#10b981',
      },
    ],
  },
  {
    dayKr: '목',
    dayEn: 'THU',
    slots: [
      {
        dayType: 'THU_TRIVIA',
        uploadTime: '07:00',
        slotLabel: '출근길',
        topic: '놀라운 과학·확률 퀴즈',
        shortLabel: '과학·확률',
        accent: '#fb7185',
      },
      {
        dayType: 'THU_EVENING_SIGNAL',
        uploadTime: '18:00',
        slotLabel: '퇴근길',
        topic: 'AI 알고리즘 MVP & 금요일 예고',
        shortLabel: 'AI 예고',
        accent: '#f43f5e',
      },
    ],
  },
  {
    dayKr: '금',
    dayEn: 'FRI',
    slots: [
      {
        dayType: 'FRI_RECOMMEND',
        uploadTime: '07:00',
        slotLabel: '출근길',
        topic: 'AI 이번 주 5조합 공개',
        shortLabel: 'AI 5조합',
        accent: '#facc15',
      },
      {
        dayType: 'FRI_PREMIUM_ANALYSIS',
        uploadTime: '18:00',
        slotLabel: '퇴근길',
        topic: '게임 E PREMIUM 심층 해부',
        shortLabel: 'PREMIUM 해부',
        accent: '#fbbf24',
      },
    ],
  },
  {
    dayKr: '토',
    dayEn: 'SAT',
    slots: [
      {
        dayType: 'SAT_WEATHER',
        uploadTime: '12:00',
        slotLabel: '주말 낮',
        topic: '오늘 날씨 닮은 1등 번호',
        shortLabel: '날씨 1등 번호',
        accent: '#38bdf8',
      },
      {
        dayType: 'SAT_USER_WINNERS',
        uploadTime: '22:00',
        slotLabel: '추첨 직후',
        topic: '핵또 이용자 당첨 리포트',
        shortLabel: '이용자 당첨',
        accent: '#22d3ee',
      },
    ],
  },
  {
    dayKr: '일',
    dayEn: 'SUN',
    slots: [
      {
        dayType: 'SUN_REVIEW',
        uploadTime: '12:00',
        slotLabel: '주말 낮',
        topic: 'AI 적중 성적표 공개',
        shortLabel: 'AI 적중 복기',
        accent: '#f59e0b',
      },
      {
        dayType: 'SUN_WINNING_PREMIUM',
        uploadTime: '20:00',
        slotLabel: '일요일 밤',
        topic: '1등 번호 PREMIUM 역해부',
        shortLabel: '1등 PREMIUM 해부',
        accent: '#fbbf24',
      },
    ],
  },
];

export const WeeklyScheduleIntro: React.FC<{
  dayType: ShortsDayType;
  episode: number;
}> = ({ dayType, episode }) => {
  const frame = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();

  const todayRow =
    WEEKLY_LINEUP.find((row) => row.slots.some((s) => s.dayType === dayType)) ||
    WEEKLY_LINEUP[0];
  const todaySlot =
    todayRow.slots.find((s) => s.dayType === dayType) || todayRow.slots[0];
  const todayItem = {
    dayKr: todayRow.dayKr,
    dayEn: todayRow.dayEn,
    uploadTime: todaySlot.uploadTime,
    slotLabel: todaySlot.slotLabel,
    topic: todaySlot.topic,
    accent: todaySlot.accent,
  };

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
            TODAY · {todayItem.dayKr}요일 {todayItem.uploadTime} (
            {todayItem.slotLabel})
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
          WEEKLY LINEUP · 평일 07:00 / 18:00 · 주말 12:00
        </div>

        {WEEKLY_LINEUP.map((row, idx) => {
          const isTodayRow = row.slots.some((s) => s.dayType === dayType);
          const rowOpacity = interpolate(
            frame,
            [idx * 0.8, idx * 0.8 + 5],
            [0.45, 1],
            {
              extrapolateLeft: 'clamp',
              extrapolateRight: 'clamp',
            },
          );
          const activeScale = isTodayRow
            ? 1 + 0.02 * Math.sin(frame * 0.35)
            : 1;

          return (
            <div
              key={row.dayEn}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 16,
                padding: isTodayRow ? '16px 22px' : '12px 20px',
                borderRadius: 22,
                background: isTodayRow
                  ? 'linear-gradient(90deg, rgba(250, 204, 21, 0.2) 0%, rgba(30, 41, 59, 0.96) 100%)'
                  : 'rgba(15, 23, 42, 0.62)',
                border: isTodayRow
                  ? '3px solid #facc15'
                  : '1.5px solid rgba(148, 163, 184, 0.18)',
                boxShadow: isTodayRow
                  ? '0 10px 28px rgba(250, 204, 21, 0.24)'
                  : 'none',
                opacity: isTodayRow ? rowOpacity : rowOpacity * 0.62,
                transform: `scale(${activeScale})`,
              }}
            >
              <span
                style={{
                  width: 54,
                  height: 54,
                  borderRadius: 15,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 28,
                  fontWeight: 900,
                  flexShrink: 0,
                  background: isTodayRow ? '#facc15' : 'rgba(30, 41, 59, 0.9)',
                  color: isTodayRow ? '#0f172a' : '#94a3b8',
                }}
              >
                {row.dayKr}
              </span>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  flex: 1,
                  minWidth: 0,
                }}
              >
                {row.slots.map((slot) => {
                  const isActiveSlot = slot.dayType === dayType;
                  return (
                    <div
                      key={slot.dayType}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        padding: isActiveSlot ? '10px 16px' : '8px 14px',
                        borderRadius: 14,
                        background: isActiveSlot
                          ? 'rgba(250, 204, 21, 0.22)'
                          : 'rgba(15, 23, 42, 0.72)',
                        border: isActiveSlot
                          ? `2px solid ${slot.accent}`
                          : '1px solid rgba(148, 163, 184, 0.22)',
                      }}
                    >
                      <span
                        style={{
                          fontSize: 21,
                          fontWeight: 900,
                          fontVariantNumeric: 'tabular-nums',
                          color: isActiveSlot ? '#fef08a' : '#94a3b8',
                          flexShrink: 0,
                        }}
                      >
                        {slot.uploadTime}
                      </span>
                      <span
                        style={{
                          fontSize: isActiveSlot ? 24 : 22,
                          fontWeight: isActiveSlot ? 900 : 700,
                          color: isActiveSlot ? '#ffffff' : '#cbd5e1',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          flex: 1,
                        }}
                      >
                        {slot.shortLabel}
                      </span>
                      {isActiveSlot && (
                        <span
                          style={{
                            padding: '4px 10px',
                            borderRadius: 999,
                            background: '#facc15',
                            color: '#0f172a',
                            fontSize: 18,
                            fontWeight: 900,
                            letterSpacing: '0.05em',
                            flexShrink: 0,
                          }}
                        >
                          NOW
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
