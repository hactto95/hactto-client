import type { ReactNode } from 'react';
import type { ProfileVisibilitySettings } from './types';

interface ProfileVisibilityPanelProps {
  settings: ProfileVisibilitySettings;
  loading: boolean;
  savingKey: keyof ProfileVisibilitySettings | 'ALL' | null;
  onToggle: (key: keyof ProfileVisibilitySettings, value: boolean) => void;
  onSetAll: (value: boolean) => void;
}

interface VisibilityItemConfig {
  key: keyof ProfileVisibilitySettings;
  title: string;
  description: string;
  icon: ReactNode;
}

const VISIBILITY_ITEMS: VisibilityItemConfig[] = [
  {
    key: 'showPredictionStats',
    title: '예측 성적',
    description:
      '예측번호 생성·개인번호 분석 횟수, 추첨 완료 수, 당첨률, 1~5등 당첨 기록 및 예측 최고 당첨 배지를 공개합니다.',
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 3v18h18" />
        <path d="m19 9-5 5-4-4-3 3" />
      </svg>
    ),
  },
  {
    key: 'showFavoriteNumbers',
    title: '최애 번호 TOP 6',
    description:
      '예측 생성과 개인번호 분석에서 가장 자주 등장한 나의 번호 TOP 6와 출현 횟수를 공개합니다.',
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v8" />
        <path d="M8 12h8" />
      </svg>
    ),
  },
  {
    key: 'showCommunityStats',
    title: '커뮤니티 & 당첨 인증',
    description:
      '작성한 게시글 수, 받은 좋아요 수, 게시판 1~5등 당첨 인증 내역을 공개합니다.',
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
      </svg>
    ),
  },
  {
    key: 'showJoinedAt',
    title: '가입일',
    description: '공개 프로필 카드에 표시되는 회원 가입 날짜를 공개합니다.',
    icon: (
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
        <line x1="16" y1="2" x2="16" y2="6" />
        <line x1="8" y1="2" x2="8" y2="6" />
        <line x1="3" y1="10" x2="21" y2="10" />
      </svg>
    ),
  },
];

export function ProfileVisibilityPanel({
  settings,
  loading,
  savingKey,
  onToggle,
  onSetAll,
}: ProfileVisibilityPanelProps) {
  const allPublic =
    settings.showPredictionStats &&
    settings.showFavoriteNumbers &&
    settings.showCommunityStats &&
    settings.showJoinedAt;
  const allPrivate =
    !settings.showPredictionStats &&
    !settings.showFavoriteNumbers &&
    !settings.showCommunityStats &&
    !settings.showJoinedAt;

  return (
    <div className="max-w-[680px] mx-auto flex flex-col gap-4">
      {/* Header Banner */}
      <div className="rounded-2xl border border-glass-border bg-surface p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-primary-cyan/12 border border-primary-cyan/25 text-primary-cyan flex items-center justify-center shrink-0 mt-0.5">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <div>
            <h3 className="m-0 text-[0.95rem] sm:text-[1rem] font-bold text-main">
              게시글 정보보기 공개 범위 설정
            </h3>
            <p className="m-0 mt-1 text-[0.78rem] sm:text-[0.82rem] text-dim leading-relaxed">
              게시글에서 내 닉네임을 눌렀을 때(&lsquo;정보보기&rsquo;) 다른
              사용자에게 표시할 항목을 개별적으로 제어할 수 있습니다.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
          <button
            type="button"
            disabled={loading || savingKey !== null || allPublic}
            onClick={() => onSetAll(true)}
            className="px-3 py-1.5 rounded-lg border border-primary-cyan/30 bg-primary-cyan/10 hover:bg-primary-cyan/20 text-primary-cyan text-[0.75rem] font-bold cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
          >
            전체 공개
          </button>
          <button
            type="button"
            disabled={loading || savingKey !== null || allPrivate}
            onClick={() => onSetAll(false)}
            className="px-3 py-1.5 rounded-lg border border-glass-border bg-canvas/70 hover:bg-canvas text-dim hover:text-main text-[0.75rem] font-bold cursor-pointer transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
          >
            전체 비공개
          </button>
        </div>
      </div>

      {/* Toggle Rows */}
      {loading ? (
        <div className="flex flex-col gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-[78px] rounded-2xl border border-glass-border bg-surface animate-pulse"
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {VISIBILITY_ITEMS.map((item) => {
            const isChecked = settings[item.key];
            const isBusy = savingKey === item.key || savingKey === 'ALL';

            return (
              <div
                key={item.key}
                className="rounded-2xl border border-glass-border bg-surface p-4 sm:p-4.5 flex items-center justify-between gap-4 transition-colors hover:border-glass-border/90"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 transition-colors ${
                      isChecked
                        ? 'bg-primary-cyan/12 border-primary-cyan/30 text-primary-cyan'
                        : 'bg-canvas/70 border-glass-border text-dim'
                    }`}
                  >
                    {item.icon}
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-[0.9rem] sm:text-[0.95rem] font-bold text-main">
                        {item.title}
                      </span>
                      <span
                        className={`text-[0.68rem] font-bold px-2 py-0.5 rounded-full border ${
                          isChecked
                            ? 'bg-primary-cyan/12 text-primary-cyan border-primary-cyan/30'
                            : 'bg-canvas/70 text-dim border-glass-border'
                        }`}
                      >
                        {isChecked ? '공개' : '비공개'}
                      </span>
                    </div>
                    <p className="m-0 mt-1 text-[0.76rem] sm:text-[0.8rem] text-dim leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  role="switch"
                  aria-checked={isChecked}
                  aria-label={`${item.title} 공개 여부`}
                  disabled={isBusy}
                  onClick={() => onToggle(item.key, !isChecked)}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors cursor-pointer disabled:opacity-50 ${
                    isChecked
                      ? 'bg-primary-cyan border-primary-cyan'
                      : 'bg-canvas border-glass-border'
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform ${
                      isChecked ? 'translate-x-5.5' : 'translate-x-1'
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>
      )}

      <p className="m-0 text-[0.75rem] text-dim/85 px-1">
        닉네임과 프로필 아바타는 게시판 활동 식별을 위해 항상 표시되며, 보유
        HON·구독 정보·고유 식별자·아카이빙 폴더는 기본적으로 비공개입니다.
      </p>
    </div>
  );
}
