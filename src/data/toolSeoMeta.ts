export interface ToolSeoPageMeta {
  routePath: string;
  canonical: string;
  title: string;
  heading: string;
  description: string;
  guideHeading: string;
  guideSummary: string;
  highlights: { label: string; detail: string }[];
  relatedLinks: { label: string; to: string }[];
}

export const TOOL_SEO_PAGES: ToolSeoPageMeta[] = [
  {
    routePath: '/ball-analysis',
    canonical: 'https://hactto.com/ball-analysis',
    title: '추첨 번호 분석 (1~45번)',
    heading: '추첨 번호 분석 (1 ~ 45번)',
    description:
      '로또 1~45번 개별 번호의 출현 횟수, 미출현 주수, HOT/WARM/COLD 온도 및 동반 출현 궁합수를 분석합니다.',
    guideHeading: '1~45번 개별 번호 통계 해석 가이드',
    guideSummary:
      'Hactto 추첨 번호 분석 도구는 역대 로또 6/45 전체 회차 데이터를 기반으로 1번부터 45번까지 각 공의 누적 출현 빈도, 최근 미출현 간격(주수), 열·온·냉 온도 구간 및 동반 출현 궁합 번호를 투명하게 집계합니다.',
    highlights: [
      {
        label: 'HOT / WARM / COLD 온도 분류',
        detail:
          '최근 회차 출현 빈도와 전체 평균 출현율의 편차를 비교해 번호별 단기 과열(HOT), 중립(WARM), 장기 미출현(COLD) 상태를 구분합니다.',
      },
      {
        label: '자리별 출현 분포 및 동반 출현수',
        detail:
          '오름차순 정렬 기준 1번째~6번째 자리에서 특정 번호가 주로 등장하는 위치와 함께 자주 출현한 페어 번호를 확인할 수 있습니다.',
      },
      {
        label: '독립시행 원칙 안내',
        detail:
          '로또 추첨은 매 회차 물리적으로 독립된 시행이므로 과거 출현 빈도가 미래 당첨을 보장하지 않으며, 데이터 분포 탐색용 참고 지표로 활용해야 합니다.',
      },
    ],
    relatedLinks: [
      { label: '열번호·냉번호 가중치 백서', to: '/algorithms/weights-max-min' },
      { label: '동반 출현 페어 알고리즘', to: '/algorithms/frequency-pair' },
      { label: '로또 확률과 독립시행 가이드', to: '/guide/lotto-probability' },
    ],
  },
  {
    routePath: '/stats',
    canonical: 'https://hactto.com/stats',
    title: '알고리즘 통계',
    heading: 'Hactto 알고리즘 백테스트 통계 대시보드',
    description:
      'Hactto AI 로또 알고리즘별 평균 신뢰도, 최근 10회 모멘텀, 안정성(표준편차), 시계열 비교 차트 및 주간 생성 분포를 한눈에 확인하세요.',
    guideHeading: '알고리즘 백테스트 지표 읽는 법',
    guideSummary:
      '알고리즘 통계 대시보드는 밸런스·빈도·가중치·울트라 계열 각 모델의 과거 회차 백테스트 결과와 평균 신뢰도, 표준편차 기반 안정성, 최근 10회 모멘텀 추이를 객관적으로 비교합니다.',
    highlights: [
      {
        label: '평균 신뢰도 & 최근 10회 모멘텀',
        detail:
          '전체 누적 기간의 일관된 적합도(평균 신뢰도)와 직근 10회차 추세(모멘텀)를 함께 비교해 모델 간 특성 차이를 파악합니다.',
      },
      {
        label: '안정성(표준편차) 및 시계열 비교',
        detail:
          '회차별 점수 변동폭이 작은 안정형 모델과 변동성이 큰 탐색형 모델을 시계열 차트로 교차 비교할 수 있습니다.',
      },
      {
        label: '백테스트 방법론 투명 공개',
        detail:
          '모든 통계 수치는 미래 데이터 누수(Look-ahead bias)를 배제한 시점 기준 롤링 검증 결과를 바탕으로 산출됩니다.',
      },
    ],
    relatedLinks: [
      { label: '백테스트 신뢰도 방법론', to: '/guide/backtest-methodology' },
      { label: '알고리즘 백서 전체 보기', to: '/algorithms' },
      { label: '퀀트 지표 완벽 가이드', to: '/guide/quant-metrics' },
    ],
  },
  {
    routePath: '/generate',
    canonical: 'https://hactto.com/generate',
    title: 'AI 로또 예측번호 생성',
    heading: 'AI 로또 예측번호 생성기',
    description:
      '21개 AI·통계 알고리즘과 커스텀 가중치 필터로 나만의 맞춤형 로또 예측번호를 생성해 보세요.',
    guideHeading: '통계 필터 기반 번호 생성 원리',
    guideSummary:
      'Hactto 번호 생성기는 밸런스(총합·홀짝), 빈도(페어·트리플), 가중치(열·냉·통합) 및 울트라 레짐 모델을 선택해 원하는 고정수·제외수 조건에 맞는 6개 번호 조합을 생성하고 퀀트 지표를 즉시 검증합니다.',
    highlights: [
      {
        label: '다계열 통계 알고리즘 선택',
        detail:
          '총합 구간 필터, 홀짝 균형, 동반 출현 페어/트리플, 열·냉번호 가중치 등 서로 다른 수학적 기준을 가진 알고리즘을 직접 선택할 수 있습니다.',
      },
      {
        label: '실시간 퀀트 적합도 진단',
        detail:
          '생성된 조합마다 AC값(산술적 복잡도), 총합, 끝수합, 고저·홀짝 비율이 역대 당첨 분포의 어느 구간에 위치하는지 즉시 표시합니다.',
      },
      {
        label: '책임 있는 이용 원칙',
        detail:
          '통계적 필터링은 극단적 편중 조합을 걸러내는 탐색 도구이며, 8,145,060분의 1 당첨 확률 자체를 높이거나 당첨을 보장하지 않습니다.',
      },
    ],
    relatedLinks: [
      { label: '통합 가중치 알고리즘 백서', to: '/algorithms/weights-total' },
      { label: '총합·홀짝 밸런스 원리', to: '/algorithms/balance-odd-even' },
      { label: '자주 묻는 질문 (FAQ)', to: '/faq' },
    ],
  },
  {
    routePath: '/anomaly-detection',
    canonical: 'https://hactto.com/anomaly-detection',
    title: '로또 이상 감지 분석',
    heading: '로또 이상 감지 분석',
    description:
      '역대 로또 6/45 당첨번호의 고총합·번대수 밀집·극단 고저/홀짝 등 이상 회차 주기, 경험적 전이율·위험률(95% 신뢰구간) 및 종합 이상 점수 분석.',
    guideHeading: '로또 6/45 이상 회차 탐지 기준',
    guideSummary:
      '이상 감지 분석 도구는 고정 이론 모수 기반 Z-Score를 활용해 초고·초저합계, 특정 번호대 편중, 극단 홀짝/고저 비율, 저AC값 및 연번 밀집이 발생한 통계적 이상 회차의 주기와 분포를 진단합니다.',
    highlights: [
      {
        label: '고정 이론 모수 Z-Score 진단',
        detail:
          '표본 크기에 흔들리지 않도록 로또 6/45의 조합론적 이론 평균·표준편차를 기준으로 회차별 종합 이상 점수를 산출합니다.',
      },
      {
        label: '경험적 전이율과 95% 신뢰구간',
        detail:
          '이상 회차 발생 이후 다음 회차의 정상 복귀 및 재발 분포를 경험적 전이율과 95% 신뢰구간으로 투명하게 제시합니다.',
      },
      {
        label: '도박사의 오류 경계',
        detail:
          '이상 회차가 발생했다고 해서 다음 회차에 반대 패턴이 강제되는 것은 아니며, 본 분석은 역대 데이터의 통계적 희소성을 시각화하는 도구입니다.',
      },
    ],
    relatedLinks: [
      { label: '이상 감지 방법론 가이드', to: '/guide/anomaly-detection' },
      {
        label: '울트라 이상 레짐 알고리즘',
        to: '/algorithms/ultra-anomaly-regime',
      },
      { label: '로또 퀀트 지표 가이드', to: '/guide/quant-metrics' },
    ],
  },
  {
    routePath: '/lounge',
    canonical: 'https://hactto.com/lounge',
    title: '로또 토론방 — 실시간 로또 번호 토론 & AI 사회자 요약 | Hactto',
    heading: '실시간 로또 토론방 & AI 사회자 브리핑',
    description:
      '이월수, 열번호·냉번호, 구간·끝수·합계, 알고리즘 조합, 자유 라운지 5개 주제방에서 실시간으로 로또 번호를 토론하고, 매일 23시 AI 요약과 토요일 18시 회차별 종합 브리핑을 확인하세요.',
    guideHeading: 'Hactto 실시간 로또 토론방 핵심 기능',
    guideSummary:
      'Hactto 로또 토론방은 주제별 실시간 채팅방에서 #번호 태그와 6개 조합 카드를 주고받으며 의견을 나누는 커뮤니티 라운지입니다. AI 사회자가 매일 밤 23시 방별 핵심 요약과 매주 토요일 18시 회차별 종합 브리핑을 자동 발행합니다.',
    highlights: [
      {
        label: '5개 주제별 실시간 토론방',
        detail:
          '이월수, 열번호·냉번호, 구간·끝수·합계, 알고리즘 조합, 자유 라운지 등 관심 분석 주제에 맞춰 실시간으로 의견을 교환할 수 있습니다.',
      },
      {
        label: '#번호 칩 변환 & 6개 조합 공유 카드',
        detail:
          '채팅에 #7, #23처럼 번호를 입력하면 공식 색상 로또 볼 칩으로 자동 변환되며, 조합 공유 버튼으로 6개 번호 세트를 깔끔한 카드로 공유할 수 있습니다.',
      },
      {
        label: '매일 23시 일일 요약 & 토요일 18시 회차 종합 브리핑',
        detail:
          'AI 사회자가 고유 참여자 기준의 결정론적 번호 집계와 핵심 논점을 정리해 주며, 추첨 후에는 실제 당첨번호와의 회고 비교까지 확인할 수 있습니다.',
      },
    ],
    relatedLinks: [
      { label: '로또 토론방 이용 가이드', to: '/guide/lounge-guide' },
      { label: 'AI 로또 예측번호 생성기', to: '/generate' },
      { label: '자주 묻는 질문 (FAQ)', to: '/faq' },
    ],
  },
];

export const TOOL_SEO_BY_PATH: Record<string, ToolSeoPageMeta> =
  Object.fromEntries(TOOL_SEO_PAGES.map((page) => [page.routePath, page]));
