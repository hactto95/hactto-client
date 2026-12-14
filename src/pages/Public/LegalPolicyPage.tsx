import { Link } from 'react-router-dom';
import { SEO } from '../../components/SEO';
import {
  LEGAL_DOCUMENTS,
  type LegalPolicyType,
} from '../../data/legalDocuments';

export type { LegalPolicyType };

interface LegalPolicyPageProps {
  type: LegalPolicyType;
}

export function LegalPolicyPage({ type }: LegalPolicyPageProps) {
  const doc = LEGAL_DOCUMENTS[type];

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 py-4">
      <SEO
        title={doc.title}
        description={doc.description}
        canonical={doc.canonical}
      />

      <article className="bento-card p-6 sm:p-10">
        <header className="border-b border-glass-border pb-6">
          <div className="flex items-center justify-between text-xs text-dim">
            <span className="font-bold text-primary-cyan">HACTTO POLICY</span>
            <span>시행 및 최종 갱신일: {doc.updatedAt}</span>
          </div>
          <h1 className="mt-3 font-display text-2xl font-extrabold text-main sm:text-3xl">
            Hactto {doc.title}
          </h1>
          <p className="mt-2 text-sm text-muted">{doc.description}</p>
        </header>

        <div className="mt-8 flex flex-col gap-7">
          {doc.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-base font-bold text-main sm:text-lg">
                {section.heading}
              </h2>
              <div className="mt-2.5 flex flex-col gap-3 text-sm leading-7 text-muted">
                {section.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>
            </section>
          ))}
        </div>

        <footer className="mt-10 flex flex-wrap items-center gap-4 border-t border-glass-border pt-6 text-xs font-medium text-dim">
          <Link to="/terms" className="hover:text-main">
            이용약관
          </Link>
          <Link to="/privacy" className="hover:text-main">
            개인정보처리방침
          </Link>
          <Link to="/refund" className="hover:text-main">
            환불 규정
          </Link>
          <Link to="/about" className="hover:text-main">
            플랫폼 소개
          </Link>
          <Link to="/faq" className="hover:text-main">
            자주 묻는 질문
          </Link>
        </footer>
      </article>
    </div>
  );
}
