import React from 'react';
import {
  useCurrentFrame,
  useVideoConfig,
  spring,
  interpolate,
} from '../primitives';
import { ShortsLottoBall } from './ShortsLottoBall';

/**
 * 모든 YouTube 숏츠 영상의 마지막(2.0~3.0초 @ 30fps)에 결합되는
 * hactto.com 공식 브랜드 홍보 + 매일 구독·알림 설정 CTA 아웃트로 시퀀스 (1080x1920)
 */
export const HacttoPromoOutro: React.FC<{
  subtitle?: string;
  showSubscribeCta?: boolean;
}> = ({ subtitle, showSubscribeCta }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Feature-gate: show animated subscribe+bell CTA when explicitly enabled,
  // or when subtitle contains '구독'/'매일', or when no legacy subtitle is passed.
  const shouldShowSubscribeCta =
    showSubscribeCta !== undefined
      ? showSubscribeCta
      : !subtitle || subtitle.includes('구독') || subtitle.includes('매일');

  const logoScale = spring({ frame, fps, durationInFrames: 10 });
  const searchBarScale = spring({
    frame,
    fps,
    delay: 3,
    durationInFrames: 10,
  });

  const domainText = 'hactto.com';
  const typedLength = Math.floor(
    interpolate(frame, [5, 21], [0, domainText.length], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp',
    }),
  );
  const typedDomain = domainText.slice(0, typedLength);

  // Subscribe + Bell deterministic click & ring animation (frames 20~60)
  const ctaScale = spring({
    frame,
    fps,
    delay: 18,
    durationInFrames: 10,
  });
  const isSubscribed = frame >= 36;
  const buttonPressScale =
    frame >= 32 && frame < 36
      ? interpolate(frame, [32, 35], [1, 0.9], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        })
      : frame >= 36 && frame < 42
        ? interpolate(frame, [36, 41], [1.08, 1], {
            extrapolateLeft: 'clamp',
            extrapolateRight: 'clamp',
          })
        : 1;
  const bellElapsed = Math.max(0, frame - 36);
  const bellSwingDeg = isSubscribed
    ? Math.sin(bellElapsed * 0.8) * Math.exp(-bellElapsed * 0.1) * 20
    : 0;
  const bellHaloOpacity = isSubscribed
    ? Math.max(0, 0.85 * Math.exp(-bellElapsed * 0.06))
    : 0;

  const cardsOpacity = interpolate(frame, [16, 28], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const promoBalls = [7, 14, 23, 33, 42, 45];

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        position: 'relative',
        overflow: 'hidden',
        background:
          'radial-gradient(circle at 50% 25%, #1e1b4b 0%, #090d16 65%, #020617 100%)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '112px 56px 220px',
        color: '#ffffff',
        fontFamily:
          '"Pretendard", "Noto Sans KR", -apple-system, BlinkMacSystemFont, sans-serif',
        boxSizing: 'border-box',
      }}
    >
      {/* 배경 네온 글로우 */}
      <div
        style={{
          position: 'absolute',
          top: '18%',
          left: '50%',
          transform: 'translate(-50%, -50%)',
          width: 680,
          height: 680,
          borderRadius: '50%',
          background:
            'radial-gradient(circle, rgba(99,102,241,0.32) 0%, rgba(168,85,247,0.08) 55%, transparent 75%)',
          pointerEvents: 'none',
        }}
      />

      {/* 상단 브랜드 배지 & 로고 (컴팩트 조정으로 Safe Zone 확보) */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          transform: `scale(${logoScale})`,
          zIndex: 2,
        }}
      >
        <div
          style={{
            padding: '12px 32px',
            borderRadius: 999,
            background: 'rgba(99, 102, 241, 0.22)',
            border: '2px solid rgba(129, 140, 248, 0.6)',
            color: '#c7d2fe',
            fontSize: 28,
            fontWeight: 800,
            letterSpacing: '0.08em',
            marginBottom: 22,
            whiteSpace: 'nowrap',
          }}
        >
          AI LOTTO ANALYTICS PLATFORM
        </div>

        <div
          style={{
            fontSize: 96,
            fontWeight: 900,
            letterSpacing: '-0.03em',
            background:
              'linear-gradient(135deg, #ffffff 0%, #a5b4fc 50%, #38bdf8 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            textShadow: '0 16px 40px rgba(99,102,241,0.45)',
            lineHeight: 1.05,
            whiteSpace: 'nowrap',
          }}
        >
          HACTTO
        </div>
        <div
          style={{
            fontSize: 38,
            fontWeight: 700,
            color: '#e2e8f0',
            marginTop: 12,
            whiteSpace: 'nowrap',
          }}
        >
          데이터로 분석하는 스마트한 로또,{' '}
          <span style={{ color: '#facc15', fontWeight: 900 }}>핵또</span>
        </div>
      </div>

      {/* 중앙: 3D 광택 로또 볼 & 검색창 타이핑 & 구독·알림 CTA & 기능 카드 */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          width: '100%',
          gap: 30,
          zIndex: 2,
        }}
      >
        {/* 6개 통일 3D 로또 볼 스프링 애니메이션 */}
        <div
          style={{
            display: 'flex',
            gap: 18,
            justifyContent: 'center',
          }}
        >
          {promoBalls.map((num, idx) => (
            <ShortsLottoBall
              key={num}
              number={num}
              size={106}
              fontSize={44}
              animatePop
              delay={idx * 2}
              popDuration={10}
            />
          ))}
        </div>

        {/* 검색창 타이핑 애니메이션 (hactto.com) */}
        <div
          style={{
            width: '100%',
            maxWidth: 920,
            height: 114,
            borderRadius: 999,
            background: 'rgba(15, 23, 42, 0.94)',
            border: '4px solid #38bdf8',
            boxShadow:
              '0 0 46px rgba(56, 189, 248, 0.38), inset 0 0 22px rgba(56, 189, 248, 0.16)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 20,
            padding: '0 32px',
            overflow: 'hidden',
            transform: `scale(${searchBarScale})`,
            boxSizing: 'border-box',
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 20,
              flex: 1,
              minWidth: 0,
              overflow: 'hidden',
            }}
          >
            <span
              style={{
                padding: '9px 20px',
                borderRadius: 999,
                background: 'rgba(56, 189, 248, 0.16)',
                border: '2px solid rgba(56, 189, 248, 0.45)',
                fontSize: 26,
                color: '#38bdf8',
                fontWeight: 900,
                whiteSpace: 'nowrap',
                flexShrink: 0,
                letterSpacing: '0.04em',
              }}
            >
              SEARCH
            </span>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  fontSize: 52,
                  fontWeight: 900,
                  color: '#ffffff',
                  letterSpacing: '0.01em',
                  lineHeight: 1,
                  whiteSpace: 'nowrap',
                }}
              >
                {typedDomain}
              </span>
              <span
                style={{
                  display: 'inline-block',
                  width: 6,
                  height: 48,
                  background: '#facc15',
                  marginLeft: 8,
                  flexShrink: 0,
                  opacity: frame % 12 < 6 ? 1 : 0,
                }}
              />
            </div>
          </div>

          <div
            style={{
              padding: '16px 30px',
              borderRadius: 999,
              background: 'linear-gradient(135deg, #6366f1 0%, #3b82f6 100%)',
              fontSize: 28,
              fontWeight: 900,
              color: '#ffffff',
              whiteSpace: 'nowrap',
              flexShrink: 0,
              lineHeight: 1,
              boxShadow: '0 8px 20px rgba(59, 130, 246, 0.4)',
            }}
          >
            바로가기
          </div>
        </div>

        {/* 매일 구독 & 알림 설정 클릭 애니메이션 CTA 배너 */}
        {shouldShowSubscribeCta && (
          <div
            style={{
              width: '100%',
              maxWidth: 920,
              padding: '22px 30px',
              borderRadius: 30,
              background: isSubscribed
                ? 'linear-gradient(135deg, rgba(250,204,21,0.2) 0%, rgba(30,41,59,0.94) 100%)'
                : 'linear-gradient(135deg, rgba(239,68,68,0.22) 0%, rgba(15,23,42,0.94) 100%)',
              border: isSubscribed
                ? '3px solid rgba(250, 204, 21, 0.85)'
                : '3px solid rgba(248, 113, 113, 0.75)',
              boxShadow: isSubscribed
                ? '0 14px 36px rgba(250, 204, 21, 0.24)'
                : '0 14px 36px rgba(239, 68, 68, 0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 20,
              transform: `scale(${ctaScale})`,
              boxSizing: 'border-box',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div
                style={{
                  fontSize: 24,
                  fontWeight: 800,
                  color: isSubscribed ? '#fde047' : '#fca5a5',
                  letterSpacing: '0.02em',
                }}
              >
                {isSubscribed
                  ? 'DAILY LOTTO SIGNAL · 알림 ON'
                  : '매일 올라오는 로또 데이터 분석'}
              </div>
              <div
                style={{
                  fontSize: 34,
                  fontWeight: 900,
                  color: '#ffffff',
                  whiteSpace: 'nowrap',
                }}
              >
                구독·알림 설정으로 매일 받아보세요!
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 14,
                flexShrink: 0,
              }}
            >
              <div
                style={{
                  padding: '16px 32px',
                  borderRadius: 999,
                  background: isSubscribed
                    ? 'rgba(51, 65, 85, 0.95)'
                    : 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                  border: isSubscribed
                    ? '2.5px solid rgba(226, 232, 240, 0.75)'
                    : '2.5px solid #fca5a5',
                  color: '#ffffff',
                  fontSize: 30,
                  fontWeight: 900,
                  whiteSpace: 'nowrap',
                  boxShadow: isSubscribed
                    ? 'none'
                    : '0 10px 24px rgba(239, 68, 68, 0.45)',
                  transform: `scale(${buttonPressScale})`,
                }}
              >
                {isSubscribed ? '구독중 ✓' : '구독'}
              </div>

              <div
                style={{
                  width: 68,
                  height: 68,
                  borderRadius: '50%',
                  position: 'relative',
                  background: isSubscribed
                    ? 'rgba(250, 204, 21, 0.24)'
                    : 'rgba(30, 41, 59, 0.9)',
                  border: isSubscribed
                    ? '2.5px solid #facc15'
                    : '2px solid rgba(148, 163, 184, 0.45)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: isSubscribed
                    ? `0 0 24px rgba(250, 204, 21, ${0.35 + bellHaloOpacity * 0.45})`
                    : 'none',
                }}
              >
                <svg
                  width="34"
                  height="34"
                  viewBox="0 0 24 24"
                  fill={isSubscribed ? '#facc15' : 'none'}
                  stroke={isSubscribed ? '#facc15' : '#cbd5e1'}
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  style={{
                    transform: `rotate(${bellSwingDeg}deg)`,
                    transformOrigin: '12px 3px',
                  }}
                >
                  <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                  <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                </svg>
              </div>
            </div>
          </div>
        )}

        {/* 핵심 기능 3가지 요약 카드 (컴팩트 패딩) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 18,
            width: '100%',
            opacity: cardsOpacity,
          }}
        >
          {[
            { title: 'AI 맞춤 번호 생성', desc: '알고리즘 가중치 분석' },
            { title: '역대 통계 & 볼 분석', desc: '핫볼·콜드볼·신뢰도' },
            { title: '로또 추첨 시뮬레이터', desc: '3D 물리 엔진 미니게임' },
          ].map((item) => (
            <div
              key={item.title}
              style={{
                padding: '22px 16px',
                borderRadius: 24,
                background: 'rgba(30, 41, 59, 0.78)',
                border: '2px solid rgba(148, 163, 184, 0.25)',
                textAlign: 'center',
              }}
            >
              <div
                style={{
                  fontSize: 28,
                  fontWeight: 800,
                  color: '#facc15',
                  marginBottom: 8,
                  whiteSpace: 'nowrap',
                }}
              >
                {item.title}
              </div>
              <div
                style={{
                  fontSize: 22,
                  color: '#cbd5e1',
                  fontWeight: 600,
                  whiteSpace: 'nowrap',
                }}
              >
                {item.desc}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 하단 자막 바 & 법적 면책 조항 고정 노출 */}
      <div
        style={{
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          gap: 14,
          zIndex: 2,
        }}
      >
        <div
          style={{
            width: '100%',
            padding: '20px 24px',
            borderRadius: 26,
            background: 'rgba(2, 6, 23, 0.88)',
            border: '2px solid rgba(250, 204, 21, 0.5)',
            textAlign: 'center',
            fontSize: 29,
            fontWeight: 800,
            letterSpacing: '-0.02em',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            color: '#fef08a',
            boxSizing: 'border-box',
          }}
        >
          {subtitle ||
            '구독·알림 설정으로 매일 분석 받기 · 지금 hactto.com 검색!'}
        </div>

        <div
          style={{
            width: '100%',
            padding: '16px 24px',
            borderRadius: 18,
            background: 'rgba(15, 23, 42, 0.92)',
            border: '1.5px solid rgba(148, 163, 184, 0.35)',
            textAlign: 'center',
            fontSize: 21,
            fontWeight: 600,
            lineHeight: 1.42,
            color: '#cbd5e1',
            wordBreak: 'keep-all',
            boxSizing: 'border-box',
          }}
        >
          ※ [면책 고지] 본 영상의 모든 추천 번호와 분석은 과거 통계 기반
          참고·엔터테인먼트용이며 실제 당첨과 전혀 관계가 없습니다. 당첨을
          보장하지 않으며 어떠한 법적 책임도 지지 않습니다.
        </div>
      </div>
    </div>
  );
};
