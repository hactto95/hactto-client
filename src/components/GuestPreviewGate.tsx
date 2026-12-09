import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { trackFunnelEvent } from '../utils/funnel';

interface PreviewHighlight {
  badge: string;
  title: string;
  description: string;
}

interface GuestPreviewGateProps {
  pageKey: string;
  badge: string;
  title: string;
  description: string;
  highlights: PreviewHighlight[];
  primaryLabel?: string;
}

export function GuestPreviewGate({
  pageKey,
  badge,
  title,
  description,
  highlights,
  primaryLabel = '로그인하고 바로 이용하기',
}: GuestPreviewGateProps) {
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    trackFunnelEvent('guest_preview_view', { pageKey });
  }, [pageKey]);

  const safeFrom =
    location.pathname.startsWith('/') && !location.pathname.startsWith('//')
      ? location.pathname
      : '/home';

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 py-4">
      <div className="bento-card relative overflow-hidden p-7 sm:p-10">
        <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-primary-cyan/10 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-4">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-primary-cyan/10 px-3 py-1 text-xs font-bold text-primary-cyan">
            <span className="h-1.5 w-1.5 rounded-full bg-primary-cyan" />
            {badge}
          </span>

          <h1 className="font-display text-2xl font-extrabold tracking-tight text-main sm:text-3xl">
            {title}
          </h1>

          <p className="max-w-2xl text-sm leading-relaxed text-muted sm:text-[0.95rem]">
            {description}
          </p>

          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                trackFunnelEvent('guest_preview_login_click', { pageKey });
                navigate('/login', { state: { from: safeFrom } });
              }}
              className="btn-submit cursor-pointer rounded-xl px-5 py-2.5 text-sm font-bold"
            >
              {primaryLabel} →
            </button>
            <button
              type="button"
              onClick={() => {
                trackFunnelEvent('guest_preview_signup_click', { pageKey });
                navigate('/signup');
              }}
              className="btn-outline cursor-pointer rounded-xl px-5 py-2.5 text-sm font-semibold"
            >
              무료 회원가입
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {highlights.map((item) => (
          <div
            key={item.title}
            className="bento-card flex flex-col justify-between p-5"
          >
            <div>
              <span className="inline-block rounded-lg bg-surface px-2.5 py-1 text-[0.7rem] font-bold text-primary-cyan">
                {item.badge}
              </span>
              <h2 className="mt-3 text-base font-bold text-main">
                {item.title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                {item.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
