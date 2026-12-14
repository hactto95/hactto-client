import { Link } from 'react-router-dom';
import { TOOL_SEO_BY_PATH } from '../data/toolSeoMeta';

interface ToolSeoGuideProps {
  routePath: string;
}

export function ToolSeoGuide({ routePath }: ToolSeoGuideProps) {
  const meta = TOOL_SEO_BY_PATH[routePath];
  if (!meta) return null;

  return (
    <section
      aria-label={meta.guideHeading}
      className="bento-card mt-4 p-5 sm:p-7"
    >
      <header className="border-b border-glass-border pb-4">
        <span className="text-[11px] font-bold tracking-wider text-primary-cyan uppercase">
          HACTTO ANALYSIS GUIDE
        </span>
        <h2 className="mt-1 font-display text-lg font-extrabold text-main sm:text-xl">
          {meta.guideHeading}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted">
          {meta.guideSummary}
        </p>
      </header>

      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
        {meta.highlights.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-glass-border bg-surface/60 p-4"
          >
            <h3 className="text-sm font-bold text-main">{item.label}</h3>
            <p className="mt-1.5 text-xs leading-6 text-muted">{item.detail}</p>
          </div>
        ))}
      </div>

      <nav
        aria-label="관련 분석 문서"
        className="mt-5 flex flex-wrap items-center gap-2 border-t border-glass-border pt-4 text-xs"
      >
        <span className="font-semibold text-dim">관련 백서·가이드:</span>
        {meta.relatedLinks.map((link) => (
          <Link
            key={link.to}
            to={link.to}
            className="rounded-lg border border-glass-border bg-card px-2.5 py-1 font-medium text-muted transition-colors hover:border-primary-cyan/40 hover:text-main"
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </section>
  );
}
