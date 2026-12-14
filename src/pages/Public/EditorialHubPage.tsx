import { Link } from 'react-router-dom';
import { SEO } from '../../components/SEO';
import { UltraPremiumBadge } from '../../components/UltraPremiumBadge';
import {
  EDITORIAL_ARTICLES,
  getEditorialsByCategory,
  type EditorialCategory,
} from '../../data/editorialContent';

interface EditorialHubPageProps {
  category: EditorialCategory;
}

const HUB_META: Record<
  EditorialCategory,
  {
    title: string;
    heading: string;
    description: string;
    canonical: string;
    badge: string;
    intro: string;
  }
> = {
  algorithms: {
    title: '로또 통계 · U · PREMIUM 알고리즘 백서',
    heading: 'Hactto 로또 통계 · U · PREMIUM 알고리즘 백서',
    description:
      '밸런스·빈도·가중치 14종 기본 모델과 구독자 전용 초고도화 U · PREMIUM(이상 감지 상태 적응형·시계열 위상 공명형) 알고리즘의 수학적 원리와 필터링 구조를 투명하게 공개합니다.',
    canonical: 'https://hactto.com/algorithms',
    badge: 'ALGORITHM WHITEPAPER',
    intro:
      'Hactto 번호 생성 엔진에 탑재된 기본 통계 모델과 구독자 전용 U · PREMIUM 초고도화 엔진은 확률론과 역대 당첨 데이터 집계에 기반합니다. 각 알고리즘의 수식, 설계 의도, 장단점과 독립시행 관점의 한계를 문서별로 상세히 확인하실 수 있습니다.',
  },
  guides: {
    title: '로또 퀀트·확률 데이터 분석 가이드',
    heading: '로또 6/45 퀀트 지표 및 확률 분석 가이드',
    description:
      'AC값, 총합, 끝수합, 조합론적 당첨 확률, 용지 기하학 좌표, 백테스트 신뢰도 점수까지 로또 데이터 분석의 핵심 개념을 체계적으로 정리했습니다.',
    canonical: 'https://hactto.com/guide',
    badge: 'ANALYTICS GUIDE',
    intro:
      '데이터 기반 로또 분석을 올바르게 이해하려면 조합론적 확률 구조와 핵심 퀀트 지표를 정확히 해석할 수 있어야 합니다. Hactto 리포트에서 제공하는 모든 수치의 정의와 산출 방식을 해설합니다.',
  },
  platform: {
    title: 'Hactto 플랫폼 안내',
    heading: 'Hactto 서비스 소개 및 자주 묻는 질문',
    description:
      '데이터 기반 로또 6/45 분석 플랫폼 Hactto의 서비스 개요, 운영 원칙, 자주 묻는 질문과 정책 문서를 한곳에서 확인하세요.',
    canonical: 'https://hactto.com/about',
    badge: 'PLATFORM',
    intro:
      '투명한 데이터 공개와 책임 있는 서비스 운영을 지향하는 Hactto의 핵심 기능과 이용 안내 문서입니다.',
  },
};

export function EditorialHubPage({ category }: EditorialHubPageProps) {
  const meta = HUB_META[category];
  const articles = getEditorialsByCategory(category);
  const otherArticles = EDITORIAL_ARTICLES.filter(
    (item) => item.category !== category,
  ).slice(0, 4);

  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: meta.heading,
    description: meta.description,
    url: meta.canonical,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: articles.map((article, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        url: `https://hactto.com${article.routePath}`,
        name: article.title,
      })),
    },
  };

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-8 py-4">
      <SEO
        title={meta.title}
        description={meta.description}
        canonical={meta.canonical}
        structuredData={structuredData}
      />

      <header className="bento-card p-6 sm:p-10">
        <span className="inline-flex items-center rounded-full bg-primary-cyan/10 px-3 py-1 text-xs font-bold tracking-wide text-primary-cyan">
          {meta.badge}
        </span>
        <h1 className="mt-4 font-display text-2xl font-extrabold tracking-tight text-main sm:text-3xl">
          {meta.heading}
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-muted sm:text-base">
          {meta.intro}
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link
            to="/generate"
            className="btn-submit rounded-xl px-4 py-2 text-xs font-bold sm:text-sm"
          >
            알고리즘 번호 생성기 바로가기
          </Link>
          <Link
            to="/analyze"
            className="btn-outline rounded-xl px-4 py-2 text-xs font-semibold sm:text-sm"
          >
            내 번호 퀀트 분석하기
          </Link>
          <Link
            to={category === 'algorithms' ? '/guide' : '/algorithms'}
            className="btn-outline rounded-xl px-4 py-2 text-xs font-semibold sm:text-sm"
          >
            {category === 'algorithms'
              ? '퀀트·확률 분석 가이드 보기'
              : '알고리즘 백서 보기'}
          </Link>
        </div>
      </header>

      <section
        aria-label="문서 목록"
        className="grid grid-cols-1 gap-5 md:grid-cols-2"
      >
        {articles.map((article) => (
          <article
            key={article.slug}
            className="bento-card flex flex-col justify-between p-6 transition-transform duration-200 hover:-translate-y-0.5"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-xs text-dim">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-primary-cyan">
                    {article.categoryLabel}
                  </span>
                  {article.slug.startsWith('ultra-') && (
                    <UltraPremiumBadge showTooltip={false} />
                  )}
                </div>
                <span className="shrink-0">
                  읽기 약 {article.readingTimeMinutes}분
                </span>
              </div>
              <h2 className="mt-3 text-lg font-bold leading-snug text-main">
                <Link
                  to={article.routePath}
                  className="hover:text-primary-cyan"
                >
                  {article.title}
                </Link>
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                {article.subtitle}
              </p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                {article.keywords.slice(0, 4).map((kw) => (
                  <span
                    key={kw}
                    className="rounded-md bg-surface px-2 py-0.5 text-[0.72rem] text-dim"
                  >
                    #{kw}
                  </span>
                ))}
              </div>
            </div>
            <div className="mt-5 flex items-center justify-between border-t border-glass-border pt-4 text-xs">
              <span className="text-dim">최종 갱신: {article.updatedAt}</span>
              <Link
                to={article.routePath}
                className="font-bold text-primary-cyan hover:underline"
              >
                전문 읽기 →
              </Link>
            </div>
          </article>
        ))}
      </section>

      <section className="bento-card p-6 sm:p-8">
        <h2 className="text-base font-bold text-main">함께 읽으면 좋은 문서</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {otherArticles.map((item) => (
            <Link
              key={item.slug}
              to={item.routePath}
              className="rounded-xl border border-glass-border bg-surface/50 p-4 transition-colors hover:border-primary-cyan/40"
            >
              <div className="text-[0.7rem] font-semibold text-primary-cyan">
                {item.categoryLabel}
              </div>
              <div className="mt-1 text-sm font-bold text-main">
                {item.title}
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
