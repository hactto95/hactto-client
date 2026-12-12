import { Fragment } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { SEO } from '../../components/SEO';
import { AdSenseBanner } from '../../components/AdSenseBanner';
import { shouldHideAdsForSubscriber } from '../../config/adSlots';
import { useApp } from '../../context/AppContext';
import {
  EDITORIAL_ARTICLES,
  getEditorialBySlug,
} from '../../data/editorialContent';

interface EditorialArticlePageProps {
  fixedSlug?: string;
}

export function EditorialArticlePage({ fixedSlug }: EditorialArticlePageProps) {
  const { slug: routeSlug } = useParams<{ slug: string }>();
  const { subscription } = useApp();
  const isYearlySubscribed = Boolean(
    subscription &&
    (subscription.status === 'ACTIVE' ||
      (subscription.status === 'CANCELLED' &&
        subscription.endsAt &&
        new Date(subscription.endsAt) > new Date())) &&
    subscription.plan === 'YEARLY',
  );

  const targetSlug = fixedSlug || routeSlug || '';
  const article = getEditorialBySlug(targetSlug);

  if (!article) {
    return <Navigate to="/algorithms" replace />;
  }

  const canonical = `https://hactto.com${article.routePath}`;
  const relatedArticles = article.relatedSlugs
    .map((s) => EDITORIAL_ARTICLES.find((a) => a.slug === s))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.description,
    dateModified: article.updatedAt,
    datePublished: article.updatedAt,
    mainEntityOfPage: canonical,
    author: {
      '@type': 'Organization',
      name: 'Hactto',
      url: 'https://hactto.com',
    },
    publisher: {
      '@type': 'Organization',
      name: 'Hactto',
      url: 'https://hactto.com',
    },
  };

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 py-4">
      <SEO
        title={article.title}
        description={article.description}
        canonical={canonical}
        structuredData={structuredData}
      />

      <nav
        aria-label="경로"
        className="flex flex-wrap items-center gap-2 text-xs text-dim"
      >
        <Link to="/home" className="hover:text-main">
          홈
        </Link>
        <span>/</span>
        <Link
          to={
            article.category === 'algorithms'
              ? '/algorithms'
              : article.category === 'guides'
                ? '/guide'
                : '/about'
          }
          className="hover:text-main"
        >
          {article.categoryLabel}
        </Link>
        <span>/</span>
        <span className="font-medium text-main">{article.title}</span>
      </nav>

      <article className="bento-card p-6 sm:p-10">
        <header className="border-b border-glass-border pb-6">
          <div className="flex flex-wrap items-center gap-3 text-xs text-dim">
            <span className="rounded-full bg-primary-cyan/10 px-3 py-1 font-bold text-primary-cyan">
              {article.categoryLabel}
            </span>
            <span>읽기 약 {article.readingTimeMinutes}분</span>
            <span>최종 갱신: {article.updatedAt}</span>
          </div>
          <h1 className="mt-4 font-display text-2xl font-extrabold leading-tight tracking-tight text-main sm:text-3xl">
            {article.title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-muted sm:text-base">
            {article.subtitle}
          </p>
        </header>

        <nav
          aria-label="목차"
          className="mt-6 rounded-xl border border-glass-border bg-surface/60 p-4"
        >
          <div className="text-xs font-bold tracking-wide text-dim">목차</div>
          <ul className="mt-2 flex flex-col gap-1.5 text-sm">
            {article.sections.map((section) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="text-muted hover:text-primary-cyan hover:underline"
                >
                  {section.heading}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="mt-8 flex flex-col gap-8">
          {article.sections.map((section, idx) => (
            <Fragment key={section.id}>
              <section id={section.id} className="scroll-mt-24">
                <h2 className="text-lg font-bold text-main sm:text-xl">
                  {section.heading}
                </h2>
                <div className="mt-3 flex flex-col gap-3.5 text-sm leading-7 text-muted sm:text-[0.97rem]">
                  {section.paragraphs.map((paragraph, pIdx) => (
                    <p key={pIdx}>{paragraph}</p>
                  ))}
                </div>

                {section.formulaNote && (
                  <div className="mt-4 rounded-xl border border-primary-cyan/25 bg-primary-cyan/5 px-4 py-3 font-mono text-xs leading-relaxed text-main sm:text-[0.82rem]">
                    {section.formulaNote}
                  </div>
                )}

                {section.bullets && section.bullets.length > 0 && (
                  <ul className="mt-4 flex flex-col gap-2 rounded-xl border border-glass-border bg-surface/40 p-4 text-sm leading-relaxed text-muted">
                    {section.bullets.map((bullet, bIdx) => (
                      <li key={bIdx} className="flex gap-2">
                        <span className="font-bold text-primary-cyan">-</span>
                        <span>{bullet}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {idx === 1 && !shouldHideAdsForSubscriber(isYearlySubscribed) && (
                <div className="my-2">
                  <AdSenseBanner
                    slotKey="editorial_in_article"
                    format="fluid"
                    isYearlySubscribed={isYearlySubscribed}
                  />
                </div>
              )}
            </Fragment>
          ))}
        </div>

        <footer className="mt-10 rounded-xl border border-glass-border bg-surface/50 p-5 text-xs leading-relaxed text-dim">
          <div className="font-bold text-main">책임 있는 데이터 이용 안내</div>
          <p className="mt-1.5">
            로또 6/45 추첨은 매 회차 물리적으로 독립된 시행이며, 본 문서의 통계
            모델과 분석 지표는 과거 데이터 탐색과 분포 이해를 돕기 위한 참고
            자료입니다. 특정 조합의 당첨을 보장하지 않으며, 건전한 예산 범위
            내에서 이용하시기 바랍니다.
          </p>
        </footer>
      </article>

      {relatedArticles.length > 0 && (
        <section className="bento-card p-6">
          <h2 className="text-base font-bold text-main">관련 문서 더 읽기</h2>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {relatedArticles.map((rel) => (
              <Link
                key={rel.slug}
                to={rel.routePath}
                className="rounded-xl border border-glass-border bg-surface/50 p-4 transition-colors hover:border-primary-cyan/40"
              >
                <div className="text-[0.7rem] font-semibold text-primary-cyan">
                  {rel.categoryLabel}
                </div>
                <div className="mt-1 text-sm font-bold leading-snug text-main">
                  {rel.title}
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
