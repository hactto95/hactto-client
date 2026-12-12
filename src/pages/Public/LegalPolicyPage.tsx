import { Link } from 'react-router-dom';
import { SEO } from '../../components/SEO';

export type LegalPolicyType = 'terms' | 'privacy' | 'refund';

interface LegalPolicyPageProps {
  type: LegalPolicyType;
}

const LEGAL_DOCUMENTS: Record<
  LegalPolicyType,
  {
    title: string;
    description: string;
    canonical: string;
    updatedAt: string;
    sections: { heading: string; paragraphs: string[] }[];
  }
> = {
  terms: {
    title: '이용약관',
    description:
      'Hactto(핵또) AI 기반 로또 6/45 데이터 분석 플랫폼의 서비스 이용약관, 회원의 권리와 의무, 책임 제한 및 분쟁 해결 기준을 안내합니다.',
    canonical: 'https://hactto.com/terms',
    updatedAt: '2026-12-12',
    sections: [
      {
        heading: '제1조 (목적)',
        paragraphs: [
          '본 약관은 핵또(이하 "회사")가 운영하는 Hactto 웹사이트 및 관련 서비스(이하 "서비스")의 이용과 관련하여 회사와 회원 간의 권리, 의무 및 책임 사항을 규정함을 목적으로 합니다.',
        ],
      },
      {
        heading: '제2조 (서비스의 성격 및 면책)',
        paragraphs: [
          '회사가 제공하는 로또 통계, 14종 알고리즘 번호 생성, 퀀트 지표 분석, 3D 추첨 시뮬레이션 및 커뮤니티 기능은 공개된 역대 당첨 데이터의 통계적 탐색을 돕기 위한 정보 제공 서비스입니다.',
          '로또 추첨은 매 회차 독립시행이며, 회사는 어떠한 경우에도 특정 번호 조합의 당첨을 보장하지 않습니다. 회원의 복권 구매 및 관련 의사결정에 따른 결과는 회원 본인의 책임입니다.',
        ],
      },
      {
        heading: '제3조 (회원가입 및 계정 관리)',
        paragraphs: [
          '만 19세 이상 성인만 본 서비스에 회원가입하여 이용할 수 있으며, 허위 정보 등록 또는 타인 명의 도용 시 서비스 이용이 제한될 수 있습니다.',
          '회원은 자신의 계정 비밀번호와 접근 수단을 안전하게 관리할 책임이 있으며, 부정 사용이 의심되는 경우 즉시 회사에 통지해야 합니다.',
        ],
      },
      {
        heading: '제4조 (커뮤니티 및 당첨인증 게시판 이용 규칙)',
        paragraphs: [
          '회원은 게시판에 허위 당첨 이미지를 조작해 게시하거나 타인의 복권 이미지를 도용해서는 안 됩니다. 위반 시 게시물 삭제, 계정 이용 정지 및 지급된 리워드 회수 조치가 취해질 수 있습니다.',
        ],
      },
      {
        heading: '제5조 (유료 구독 및 환불)',
        paragraphs: [
          '유료 구독 및 디지털 콘텐츠 결제의 청약철회, 환불 기준 및 절차는 회사가 별도로 게시하는 환불 규정(/refund) 및 전자상거래 등에서의 소비자보호에 관한 법률을 따릅니다.',
        ],
      },
    ],
  },
  privacy: {
    title: '개인정보처리방침',
    description:
      'Hactto(핵또)의 개인정보 수집 항목, 이용 목적, 보유 및 파기 기간, 제3자 제공 및 이용자 권리 행사 방법을 투명하게 공개합니다.',
    canonical: 'https://hactto.com/privacy',
    updatedAt: '2026-12-12',
    sections: [
      {
        heading: '1. 수집하는 개인정보 항목 및 수집 방법',
        paragraphs: [
          '회사는 회원가입, 서비스 제공, 고객 문의 처리 및 부정 이용 방지를 위해 이메일 주소, 닉네임, 암호화된 비밀번호, 서비스 이용 기록, 접속 로그, 결제 및 환불 처리에 필요한 최소한의 거래 정보를 수집합니다.',
        ],
      },
      {
        heading: '2. 개인정보의 이용 목적',
        paragraphs: [
          '수집된 정보는 회원 식별 및 인증, 개인 번호 아카이브 및 퀀트 분석 이력 저장, 유료 구독 관리, 부정 이용 및 어뷰징 방지, 고객 문의 및 환불 응대에만 사용됩니다.',
        ],
      },
      {
        heading: '3. 보유 및 이용 기간과 파기 절차',
        paragraphs: [
          '회원이 탈퇴를 요청하는 경우 관련 법령(전자상거래법상 계약·청약철회 기록 5년, 대금결제 기록 5년, 소비자 불만 처리 기록 3년, 통신비밀보호법상 접속 로그 3개월 등)에 따른 보관 의무를 제외하고 지체 없이 안전하게 파기합니다.',
        ],
      },
      {
        heading: '4. 쿠키 및 제3자 광고(Google AdSense) 안내',
        paragraphs: [
          '회사는 서비스 품질 개선과 맞춤형 광고 제공을 위해 Google AdSense 등 제3자 광고 사업자의 쿠키를 사용할 수 있습니다. 이용자는 브라우저 설정 또는 Google 광고 설정을 통해 맞춤형 광고 쿠키 사용을 거부할 수 있습니다.',
        ],
      },
      {
        heading: '5. 개인정보 보호책임자 및 문의처',
        paragraphs: [
          '개인정보 보호책임자: 김수완 (핵또 대표) | 이메일: hactto95@gmail.com | 고객센터: 070-8110-8128 | 주소: 서울특별시 마포구 와우산로 105, 5층 261A호(서교동)',
        ],
      },
    ],
  },
  refund: {
    title: '환불 규정',
    description:
      'Hactto 유료 구독(월간·연간 플랜) 결제 취소, 청약철회, 중도 해지 시 일할 계산 환불 기준 및 신청 절차를 안내합니다.',
    canonical: 'https://hactto.com/refund',
    updatedAt: '2026-12-12',
    sections: [
      {
        heading: '1. 청약철회 및 전액 환불 기준',
        paragraphs: [
          '결제일로부터 7일 이내에 유료 전용 기능(프리미엄 분석 업그레이드, 구독 전용 리포트 등)을 전혀 사용하지 않은 경우 전액 환불을 요청하실 수 있습니다.',
        ],
      },
      {
        heading: '2. 중도 해지 및 부분 환불 기준',
        paragraphs: [
          '결제 후 7일이 경과하였거나 유료 기능을 이미 이용한 상태에서 구독 중도 해지 및 환불을 요청하는 경우, 이용 일수에 해당하는 금액과 결제 수수료·프로모션 할인 차액을 공제한 잔여 금액을 합리적 기준에 따라 산정하여 환불합니다.',
        ],
      },
      {
        heading: '3. 환불 신청 방법 및 처리 기한',
        paragraphs: [
          '환불은 Hactto 고객지원 페이지(/support)의 환불 문의 메뉴 또는 공식 이메일(hactto95@gmail.com)을 통해 접수할 수 있으며, 접수 후 영업일 기준 3일 이내에 환불 금액 안내 및 결제 수단 취소를 진행합니다.',
        ],
      },
    ],
  },
};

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
