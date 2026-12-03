import React, { useId } from 'react';

export type WeatherVisualKind =
  | 'CLEAR'
  | 'PARTLY_CLOUDY'
  | 'OVERCAST'
  | 'RAIN'
  | 'SNOW';

function resolveWeatherVisualKind(
  conditionLabel?: string,
  skyCode?: 'CLEAR' | 'PARTLY_CLOUDY' | 'OVERCAST',
): WeatherVisualKind {
  const label = conditionLabel || '';
  if (label.includes('눈')) return 'SNOW';
  if (label.includes('비') || label.includes('소나기')) return 'RAIN';
  if (label.includes('흐림') || skyCode === 'OVERCAST') return 'OVERCAST';
  if (label.includes('구름') || skyCode === 'PARTLY_CLOUDY') {
    return 'PARTLY_CLOUDY';
  }
  return 'CLEAR';
}

interface AnimatedSvgProps {
  size?: number;
  frame?: number;
}

/**
 * 맑음 (CLEAR): 따뜻한 골드-앰버 코어 + 8방향 회전 광선 + 코로나 펄스
 */
export const SunnyWeatherIcon: React.FC<AnimatedSvgProps> = ({
  size = 96,
  frame = 0,
}) => {
  const uid = useId().replace(/:/g, '');
  const rayRotation = (frame * 1.1) % 360;
  const haloScale = 1 + 0.05 * Math.sin(frame * 0.12);
  const rays = [0, 45, 90, 135, 180, 225, 270, 315];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <radialGradient id={`sun-halo-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#fde047" stopOpacity="0.6" />
          <stop offset="65%" stopColor="#f59e0b" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`sun-core-${uid}`} cx="36%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="45%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#ea580c" />
        </radialGradient>
        <linearGradient
          id={`sun-ray-${uid}`}
          x1="32"
          y1="4"
          x2="32"
          y2="16"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>

      <circle
        cx="32"
        cy="32"
        r="28"
        fill={`url(#sun-halo-${uid})`}
        transform={`translate(32 32) scale(${haloScale}) translate(-32 -32)`}
      />

      <g transform={`rotate(${rayRotation} 32 32)`}>
        {rays.map((deg) => (
          <rect
            key={deg}
            x="29.8"
            y="5.5"
            width="4.4"
            height="10.5"
            rx="2.2"
            fill={`url(#sun-ray-${uid})`}
            transform={`rotate(${deg} 32 32)`}
          />
        ))}
      </g>

      <circle cx="32" cy="32" r="14.5" fill={`url(#sun-core-${uid})`} />
      <ellipse
        cx="27.5"
        cy="26.5"
        rx="5.2"
        ry="3.2"
        fill="#ffffff"
        fillOpacity="0.42"
        transform="rotate(-24 27.5 26.5)"
      />
    </svg>
  );
};

/**
 * 구름많음 (PARTLY_CLOUDY): 우상단 회전 태양 + 전경 입체 화이트/아이스 구름 부유
 */
export const PartlyCloudyWeatherIcon: React.FC<AnimatedSvgProps> = ({
  size = 96,
  frame = 0,
}) => {
  const uid = useId().replace(/:/g, '');
  const sunRot = (frame * 0.9) % 360;
  const cloudDriftX = Math.sin(frame * 0.08) * 2.2;
  const rays = [0, 60, 120, 180, 240, 300];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <radialGradient id={`pc-sun-${uid}`} cx="38%" cy="34%" r="65%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="52%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#f97316" />
        </radialGradient>
        <linearGradient
          id={`pc-cloud-${uid}`}
          x1="14"
          y1="24"
          x2="48"
          y2="54"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#e0f2fe" />
          <stop offset="100%" stopColor="#93c5fd" />
        </linearGradient>
      </defs>

      <g transform={`rotate(${sunRot} 41 22)`}>
        {rays.map((deg) => (
          <rect
            key={deg}
            x="39.5"
            y="6"
            width="3"
            height="6.5"
            rx="1.5"
            fill="#fde047"
            transform={`rotate(${deg} 41 22)`}
          />
        ))}
      </g>
      <circle cx="41" cy="22" r="10.2" fill={`url(#pc-sun-${uid})`} />

      <g transform={`translate(${cloudDriftX} 0)`}>
        <path
          d="M17.5 49.5H45.5C50.7467 49.5 55 45.2467 55 40C55 35.12 51.32 31.1 46.58 30.56C44.92 24.48 39.36 20 32.75 20C25.35 20 19.28 25.63 18.58 32.84C13.73 33.43 10 37.56 10 42.55C10 46.39 13.36 49.5 17.5 49.5Z"
          fill={`url(#pc-cloud-${uid})`}
          stroke="#ffffff"
          strokeOpacity="0.65"
          strokeWidth="1.2"
        />
        <path
          d="M21 31.5C22.4 26.8 26.8 23.4 32 23.4C35.2 23.4 38 24.7 40 26.8"
          stroke="#ffffff"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeOpacity="0.7"
        />
      </g>
    </svg>
  );
};

/**
 * 흐림 (OVERCAST): 명암이 다른 2겹 입체 구름의 위상차 부유
 */
export const OvercastWeatherIcon: React.FC<AnimatedSvgProps> = ({
  size = 96,
  frame = 0,
}) => {
  const uid = useId().replace(/:/g, '');
  const backDrift = Math.sin(frame * 0.065) * 2.4;
  const frontDrift = Math.sin(frame * 0.065 + 1.6) * 2.0;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient
          id={`ov-back-${uid}`}
          x1="22"
          y1="14"
          x2="54"
          y2="42"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#94a3b8" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
        <linearGradient
          id={`ov-front-${uid}`}
          x1="12"
          y1="24"
          x2="48"
          y2="54"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#f8fafc" />
          <stop offset="55%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#64748b" />
        </linearGradient>
      </defs>

      <g transform={`translate(${backDrift} 0)`}>
        <path
          d="M27 38H50C54.4 38 58 34.4 58 30C58 25.9 54.9 22.5 50.9 22.1C49.5 17 44.9 13.2 39.3 13.2C33.1 13.2 28 17.9 27.4 24C23.4 24.5 20.5 27.9 20.5 32C20.5 35.3 23.4 38 27 38Z"
          fill={`url(#ov-back-${uid})`}
        />
      </g>

      <g transform={`translate(${frontDrift} 0)`}>
        <path
          d="M15.5 51H44.5C49.75 51 54 46.75 54 41.5C54 36.6 50.3 32.55 45.55 32.02C43.9 25.95 38.35 21.5 31.75 21.5C24.35 21.5 18.28 27.13 17.58 34.34C12.73 34.93 9 39.06 9 44.05C9 47.89 11.9 51 15.5 51Z"
          fill={`url(#ov-front-${uid})`}
          stroke="#f8fafc"
          strokeOpacity="0.55"
          strokeWidth="1.2"
        />
        <path
          d="M20 32.8C21.5 28.4 25.7 25.2 30.8 25.2C33.8 25.2 36.4 26.3 38.4 28.2"
          stroke="#ffffff"
          strokeWidth="2"
          strokeLinecap="round"
          strokeOpacity="0.65"
        />
      </g>
    </svg>
  );
};

/**
 * 비/소나기 (RAIN): 스톰 블루 구름 + 시안 그라데이션 빗방울 3줄 연속 낙하 루프
 */
export const RainyWeatherIcon: React.FC<AnimatedSvgProps> = ({
  size = 96,
  frame = 0,
}) => {
  const uid = useId().replace(/:/g, '');
  const cloudFloat = Math.sin(frame * 0.08) * 1.4;
  const drops = [
    { x: 21, phase: 0 },
    { x: 32, phase: 7 },
    { x: 43, phase: 14 },
  ];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient
          id={`rain-cloud-${uid}`}
          x1="14"
          y1="12"
          x2="50"
          y2="42"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#cbd5e1" />
          <stop offset="50%" stopColor="#64748b" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
        <linearGradient
          id={`rain-drop-${uid}`}
          x1="0"
          y1="0"
          x2="0"
          y2="12"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#bae6fd" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
      </defs>

      <g transform={`translate(0 ${cloudFloat})`}>
        <path
          d="M16 39H46C51 39 55 35 55 30C55 25.3 51.4 21.4 46.8 20.9C45.2 15.1 39.9 10.8 33.5 10.8C26.4 10.8 20.5 16.2 19.8 23.1C15.1 23.7 11.5 27.7 11.5 32.5C11.5 36.1 13.5 39 16 39Z"
          fill={`url(#rain-cloud-${uid})`}
          stroke="#e2e8f0"
          strokeOpacity="0.45"
          strokeWidth="1.2"
        />
        <path
          d="M22.5 21.8C23.9 17.7 27.8 14.8 32.5 14.8C35.4 14.8 37.9 15.9 39.8 17.7"
          stroke="#f8fafc"
          strokeWidth="2"
          strokeLinecap="round"
          strokeOpacity="0.55"
        />
      </g>

      {drops.map((d, idx) => {
        const progress = ((frame * 0.9 + d.phase) % 21) / 21;
        const dy = progress * 14;
        const dx = -progress * 3.5;
        const opacity =
          progress < 0.15
            ? progress / 0.15
            : progress > 0.78
              ? (1 - progress) / 0.22
              : 1;
        return (
          <path
            key={idx}
            d={`M${d.x} 42.5C${d.x} 42.5 ${d.x - 3.2} 47.4 ${d.x - 3.2} 49.4C${d.x - 3.2} 51.2 ${d.x - 1.8} 52.5 ${d.x} 52.5C${d.x + 1.8} 52.5 ${d.x + 3.2} 51.2 ${d.x + 3.2} 49.4C${d.x + 3.2} 47.4 ${d.x} 42.5 ${d.x} 42.5Z`}
            fill={`url(#rain-drop-${uid})`}
            opacity={opacity}
            transform={`translate(${dx} ${dy})`}
          />
        );
      })}
    </svg>
  );
};

/**
 * 눈 (SNOW): 아이스 블루 구름 + 6각 눈결정 3개 살랑이며 낙하 루프
 */
export const SnowyWeatherIcon: React.FC<AnimatedSvgProps> = ({
  size = 96,
  frame = 0,
}) => {
  const uid = useId().replace(/:/g, '');
  const cloudFloat = Math.sin(frame * 0.07) * 1.4;
  const flakes = [
    { x: 20, phase: 0, speed: 0.65 },
    { x: 32, phase: 9, speed: 0.58 },
    { x: 44, phase: 17, speed: 0.7 },
  ];

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient
          id={`snow-cloud-${uid}`}
          x1="14"
          y1="10"
          x2="50"
          y2="40"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#bae6fd" />
          <stop offset="100%" stopColor="#60a5fa" />
        </linearGradient>
      </defs>

      <g transform={`translate(0 ${cloudFloat})`}>
        <path
          d="M16 38.5H46C51 38.5 55 34.5 55 29.5C55 24.8 51.4 20.9 46.8 20.4C45.2 14.6 39.9 10.3 33.5 10.3C26.4 10.3 20.5 15.7 19.8 22.6C15.1 23.2 11.5 27.2 11.5 32C11.5 35.6 13.5 38.5 16 38.5Z"
          fill={`url(#snow-cloud-${uid})`}
          stroke="#ffffff"
          strokeOpacity="0.7"
          strokeWidth="1.2"
        />
      </g>

      {flakes.map((f, idx) => {
        const progress = ((frame * f.speed + f.phase) % 24) / 24;
        const dy = progress * 15;
        const swayX = Math.sin(progress * Math.PI * 2 + idx) * 2.8;
        const rot = (frame * 2.2 + idx * 40) % 360;
        const opacity =
          progress < 0.15
            ? progress / 0.15
            : progress > 0.8
              ? (1 - progress) / 0.2
              : 0.95;
        const cx = f.x + swayX;
        const cy = 43 + dy;

        return (
          <g
            key={idx}
            opacity={opacity}
            transform={`rotate(${rot} ${cx} ${cy})`}
          >
            <line
              x1={cx - 4.2}
              y1={cy}
              x2={cx + 4.2}
              y2={cy}
              stroke="#e0f2fe"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <line
              x1={cx}
              y1={cy - 4.2}
              x2={cx}
              y2={cy + 4.2}
              stroke="#e0f2fe"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <line
              x1={cx - 3}
              y1={cy - 3}
              x2={cx + 3}
              y2={cy + 3}
              stroke="#bae6fd"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <line
              x1={cx + 3}
              y1={cy - 3}
              x2={cx - 3}
              y2={cy + 3}
              stroke="#bae6fd"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
            <circle cx={cx} cy={cy} r="1.4" fill="#ffffff" />
          </g>
        );
      })}
    </svg>
  );
};

/**
 * 날씨 조건 통합 애니메이션 SVG 래퍼 (기존 getWeatherEmoji 1:1 대체)
 */
export const WeatherConditionSvg: React.FC<{
  conditionLabel?: string;
  skyCode?: 'CLEAR' | 'PARTLY_CLOUDY' | 'OVERCAST';
  size?: number;
  frame?: number;
}> = ({ conditionLabel, skyCode, size = 96, frame = 0 }) => {
  const kind = resolveWeatherVisualKind(conditionLabel, skyCode);
  switch (kind) {
    case 'SNOW':
      return <SnowyWeatherIcon size={size} frame={frame} />;
    case 'RAIN':
      return <RainyWeatherIcon size={size} frame={frame} />;
    case 'OVERCAST':
      return <OvercastWeatherIcon size={size} frame={frame} />;
    case 'PARTLY_CLOUDY':
      return <PartlyCloudyWeatherIcon size={size} frame={frame} />;
    case 'CLEAR':
    default:
      return <SunnyWeatherIcon size={size} frame={frame} />;
  }
};

/**
 * 순위 메달 SVG (1위 골드 / 2위 실버 / 3위 브론즈)
 */
export const RankMedalIcon: React.FC<{
  rank: 1 | 2 | 3;
  size?: number;
  frame?: number;
}> = ({ rank, size = 56, frame = 0 }) => {
  const uid = useId().replace(/:/g, '');
  const palette =
    rank === 1
      ? {
          ringStart: '#fef08a',
          ringMid: '#facc15',
          ringEnd: '#b45309',
          innerStart: '#fde047',
          innerEnd: '#d97706',
          ribbonLeft: '#38bdf8',
          ribbonRight: '#0284c7',
          textColor: '#451a03',
        }
      : rank === 2
        ? {
            ringStart: '#f8fafc',
            ringMid: '#cbd5e1',
            ringEnd: '#475569',
            innerStart: '#e2e8f0',
            innerEnd: '#64748b',
            ribbonLeft: '#38bdf8',
            ribbonRight: '#0369a1',
            textColor: '#0f172a',
          }
        : {
            ringStart: '#fed7aa',
            ringMid: '#fb923c',
            ringEnd: '#9a3412',
            innerStart: '#fdba74',
            innerEnd: '#c2410c',
            ribbonLeft: '#818cf8',
            ribbonRight: '#4338ca',
            textColor: '#431407',
          };

  const sparkleOpacity = rank === 1 ? 0.65 + 0.35 * Math.sin(frame * 0.24) : 0;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient
          id={`medal-ring-${uid}`}
          x1="8"
          y1="8"
          x2="40"
          y2="44"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor={palette.ringStart} />
          <stop offset="50%" stopColor={palette.ringMid} />
          <stop offset="100%" stopColor={palette.ringEnd} />
        </linearGradient>
        <radialGradient id={`medal-inner-${uid}`} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor={palette.innerStart} />
          <stop offset="100%" stopColor={palette.innerEnd} />
        </radialGradient>
      </defs>

      <path d="M16 4H22L24 15H19L16 4Z" fill={palette.ribbonLeft} />
      <path d="M32 4H26L24 15H29L32 4Z" fill={palette.ribbonRight} />

      <circle cx="24" cy="28" r="15.5" fill={`url(#medal-ring-${uid})`} />
      <circle
        cx="24"
        cy="28"
        r="12.2"
        fill={`url(#medal-inner-${uid})`}
        stroke="#ffffff"
        strokeOpacity="0.4"
        strokeWidth="1"
      />
      <text
        x="24"
        y="33.5"
        textAnchor="middle"
        fill={palette.textColor}
        fontSize="16"
        fontWeight="900"
        fontFamily="Pretendard, Noto Sans KR, sans-serif"
      >
        {rank}
      </text>

      {rank === 1 && (
        <path
          d="M39 10L40.3 13.1L43.4 14.4L40.3 15.7L39 18.8L37.7 15.7L34.6 14.4L37.7 13.1L39 10Z"
          fill="#fef08a"
          opacity={sparkleOpacity}
        />
      )}
    </svg>
  );
};

/**
 * 아래쪽 유도 화살표 SVG (👇 대체)
 */
export const ArrowDownCueIcon: React.FC<AnimatedSvgProps> = ({
  size = 32,
  frame = 0,
}) => {
  const uid = useId().replace(/:/g, '');
  const bounceY = Math.sin(frame * 0.22) * 2.2;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient
          id={`arrow-down-${uid}`}
          x1="14"
          y1="4"
          x2="14"
          y2="24"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      <g transform={`translate(0 ${bounceY})`}>
        <path
          d="M7 7.5L14 14.5L21 7.5"
          stroke={`url(#arrow-down-${uid})`}
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeOpacity="0.55"
        />
        <path
          d="M7 14.5L14 21.5L21 14.5"
          stroke={`url(#arrow-down-${uid})`}
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
};

/**
 * 번개 아이콘 SVG (⚡ 대체)
 */
export const LightningVsIcon: React.FC<{ size?: number }> = ({ size = 28 }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient
          id={`bolt-${uid}`}
          x1="8"
          y1="2"
          x2="20"
          y2="26"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="55%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#a855f7" />
        </linearGradient>
      </defs>
      <path
        d="M16.2 2.5L6.5 15.2H13.6L11.8 25.5L21.5 12.8H14.4L16.2 2.5Z"
        fill={`url(#bolt-${uid})`}
        stroke="#fef9c3"
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </svg>
  );
};

/**
 * 스파클 클러스터 SVG (✨ 대체)
 */
export const SparkleClusterIcon: React.FC<AnimatedSvgProps> = ({
  size = 28,
  frame = 0,
}) => {
  const uid = useId().replace(/:/g, '');
  const twinkle = 0.72 + 0.28 * Math.sin(frame * 0.24);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient
          id={`spark-${uid}`}
          x1="4"
          y1="4"
          x2="24"
          y2="24"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="60%" stopColor="#facc15" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
      </defs>
      <path
        d="M12.5 3L14.8 9.7L21.5 12L14.8 14.3L12.5 21L10.2 14.3L3.5 12L10.2 9.7L12.5 3Z"
        fill={`url(#spark-${uid})`}
      />
      <path
        d="M21.5 16.5L22.6 19.4L25.5 20.5L22.6 21.6L21.5 24.5L20.4 21.6L17.5 20.5L20.4 19.4L21.5 16.5Z"
        fill="#fef08a"
        opacity={twinkle}
      />
    </svg>
  );
};

/**
 * 댓글 말풍선 SVG (💬 대체)
 */
export const CommentBubbleIcon: React.FC<{ size?: number }> = ({
  size = 28,
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient
          id={`bubble-${uid}`}
          x1="4"
          y1="4"
          x2="24"
          y2="24"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#7dd3fc" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
      </defs>
      <path
        d="M5 7.5C5 5.567 6.567 4 8.5 4H19.5C21.433 4 23 5.567 23 7.5V16.5C23 18.433 21.433 20 19.5 20H12.2L7.5 24V20H8.5C6.567 20 5 18.433 5 16.5V7.5Z"
        fill={`url(#bubble-${uid})`}
      />
      <circle cx="10.5" cy="12" r="1.4" fill="#0f172a" />
      <circle cx="14" cy="12" r="1.4" fill="#0f172a" />
      <circle cx="17.5" cy="12" r="1.4" fill="#0f172a" />
    </svg>
  );
};

/**
 * 기온 지표 미니 SVG
 */
export const ThermometerMiniIcon: React.FC<{ size?: number }> = ({
  size = 22,
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient
          id={`therm-${uid}`}
          x1="12"
          y1="4"
          x2="12"
          y2="20"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#38bdf8" />
        </linearGradient>
      </defs>
      <path
        d="M14 14.76V5C14 3.89543 13.1046 3 12 3C10.8954 3 10 3.89543 10 5V14.76C8.8044 15.4519 8 16.7339 8 18.2C8 20.4091 9.79086 22.2 12 22.2C14.2091 22.2 16 20.4091 16 18.2C16 16.7339 15.1956 15.4519 14 14.76Z"
        stroke="#cbd5e1"
        strokeWidth="1.8"
        fill="rgba(15, 23, 42, 0.7)"
      />
      <circle cx="12" cy="18.2" r="2.2" fill={`url(#therm-${uid})`} />
      <path
        d="M12 8.5V16.5"
        stroke={`url(#therm-${uid})`}
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
};

/**
 * 습도 지표 미니 SVG
 */
export const HumidityDropMiniIcon: React.FC<{ size?: number }> = ({
  size = 22,
}) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ display: 'block', flexShrink: 0 }}
    >
      <defs>
        <linearGradient
          id={`humid-${uid}`}
          x1="12"
          y1="3"
          x2="12"
          y2="21"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#bae6fd" />
          <stop offset="100%" stopColor="#0284c7" />
        </linearGradient>
      </defs>
      <path
        d="M12 3.2C12 3.2 6 10.4 6 14.8C6 18.1137 8.68629 20.8 12 20.8C15.3137 20.8 18 18.1137 18 14.8C18 10.4 12 3.2 12 3.2Z"
        fill={`url(#humid-${uid})`}
      />
      <path
        d="M9.4 14.5C9.4 16.1 10.5 17.4 12 17.8"
        stroke="#ffffff"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeOpacity="0.7"
      />
    </svg>
  );
};
