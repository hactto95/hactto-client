import React from 'react';

interface ShortsIconProps {
  size?: number;
}

/**
 * 게임 E 잠금 상태(AI ONE-PICK 티저) 전용 커스텀 골드 자물쇠 + 스파크 SVG
 */
export const GoldLockSparkIcon: React.FC<ShortsIconProps> = ({ size = 24 }) => (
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
        id="hactto-gold-lock-grad"
        x1="4"
        y1="3"
        x2="20"
        y2="21"
        gradientUnits="userSpaceOnUse"
      >
        <stop offset="0%" stopColor="#fef08a" />
        <stop offset="55%" stopColor="#facc15" />
        <stop offset="100%" stopColor="#d97706" />
      </linearGradient>
    </defs>
    <path
      d="M7.5 10.5V7.75C7.5 5.26472 9.51472 3.25 12 3.25C14.4853 3.25 16.5 5.26472 16.5 7.75V10.5"
      stroke="url(#hactto-gold-lock-grad)"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <rect
      x="4.5"
      y="10.25"
      width="15"
      height="11"
      rx="3.2"
      fill="url(#hactto-gold-lock-grad)"
    />
    <circle cx="12" cy="14.9" r="1.5" fill="#0f172a" />
    <path
      d="M12 16V18.2"
      stroke="#0f172a"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
    <path
      d="M19.8 2.8L20.4 4.3L21.9 4.9L20.4 5.5L19.8 7L19.2 5.5L17.7 4.9L19.2 4.3L19.8 2.8Z"
      fill="#fef08a"
    />
  </svg>
);

/**
 * 게임 E 공개 상태(AI ONE-PICK) 전용 커스텀 크라운 SVG
 */
export const AiOnePickCrownIcon: React.FC<ShortsIconProps> = ({
  size = 22,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    style={{ display: 'block', flexShrink: 0 }}
  >
    <path
      d="M3.5 17.5L5 7.5L9.5 11.2L12 5.5L14.5 11.2L19 7.5L20.5 17.5H3.5Z"
      fill="#0f172a"
      stroke="#0f172a"
      strokeWidth="1.4"
      strokeLinejoin="round"
    />
    <rect x="4" y="19" width="16" height="2" rx="1" fill="#0f172a" />
  </svg>
);

/**
 * 게임 A~D 잠금 상태 전용 슬릭 자물쇠 SVG (OS 기본 이모지 대체)
 */
export const MutedLockIcon: React.FC<ShortsIconProps> = ({ size = 20 }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    style={{ display: 'block', flexShrink: 0 }}
  >
    <path
      d="M8 10.5V8C8 5.79086 9.79086 4 12 4C14.2091 4 16 5.79086 16 8V10.5"
      stroke="#94a3b8"
      strokeWidth="2.1"
      strokeLinecap="round"
    />
    <rect
      x="5.2"
      y="10.5"
      width="13.6"
      height="10"
      rx="2.8"
      fill="rgba(148, 163, 184, 0.25)"
      stroke="#cbd5e1"
      strokeWidth="1.8"
    />
    <circle cx="12" cy="15.3" r="1.4" fill="#cbd5e1" />
  </svg>
);
