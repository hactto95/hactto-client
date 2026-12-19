import { Helmet } from 'react-helmet-async';
import { resolveOgImage } from '../data/ogImages';

interface SEOProps {
  title?: string;
  description?: string;
  canonical?: string;
  image?: string;
  noIndex?: boolean;
  structuredData?: Record<string, unknown>;
}

export function SEO({
  title,
  description,
  canonical,
  image,
  noIndex = false,
  structuredData,
}: SEOProps) {
  const siteTitle = 'Hactto - AI 기반 로또 분석';
  const fullTitle = title ? `${title} | ${siteTitle}` : siteTitle;
  const fallbackPath =
    typeof window !== 'undefined' ? window.location.pathname : undefined;
  const ogImage = resolveOgImage(
    canonical && canonical !== 'https://hactto.com/' ? canonical : fallbackPath,
    image,
  );

  return (
    <Helmet>
      <title>{fullTitle}</title>
      {noIndex && <meta name="robots" content="noindex, nofollow" />}
      {description && <meta name="description" content={description} />}
      {canonical && <link rel="canonical" href={canonical} />}

      {/* Open Graph Tags */}
      <meta property="og:type" content="website" />
      <meta property="og:title" content={fullTitle} />
      {description && <meta property="og:description" content={description} />}
      {canonical && <meta property="og:url" content={canonical} />}
      <meta property="og:image" content={ogImage} />
      <meta property="og:image:width" content="1200" />
      <meta property="og:image:height" content="630" />

      {/* Twitter Tags */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={fullTitle} />
      {description && <meta name="twitter:description" content={description} />}
      <meta name="twitter:image" content={ogImage} />

      {structuredData && (
        <script type="application/ld+json">
          {JSON.stringify(structuredData)}
        </script>
      )}
    </Helmet>
  );
}
