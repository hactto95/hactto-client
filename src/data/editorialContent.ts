export type EditorialCategory = 'algorithms' | 'guides' | 'platform';

export interface EditorialSection {
  id: string;
  heading: string;
  paragraphs: string[];
  bullets?: string[];
  formulaNote?: string;
}

export interface EditorialArticle {
  slug: string;
  routePath: string;
  category: EditorialCategory;
  categoryLabel: string;
  title: string;
  subtitle: string;
  description: string;
  readingTimeMinutes: number;
  updatedAt: string;
  keywords: string[];
  sections: EditorialSection[];
  relatedSlugs: string[];
}

export const EDITORIAL_ARTICLES: EditorialArticle[] = [
  {
    slug: 'balance-sum',
    routePath: '/algorithms/balance-sum',
    category: 'algorithms',
    categoryLabel: '알고리즘 백서',
    title: '구간·총합 밸런스 알고리즘 원리 (Sum Balance & Recent Sum Balance)',
    subtitle:
      '역대 로또 6/45 당첨 번호의 6개 합계 분포와 중심극한정리 기반 필터링 구조를 상세히 설명합니다.',
    description:
      'Hactto의 sum-balance와 recent-sum-balance 알고리즘이 6개 번호 총합 분포, 표준편차 구간, 최근 회차 이동평균을 활용해 조합을 산출하는 통계적 원리를 해설합니다.',
    readingTimeMinutes: 6,
    updatedAt: '2026-12-12',
    keywords: [
      '로또 총합 분석',
      'Sum Balance',
      '중심극한정리',
      '로또 알고리즘',
      'Hactto',
    ],
    sections: [
      {
        id: 'overview',
        heading: '1. 총합 밸런스 알고리즘의 통계적 배경',
        paragraphs: [
          '로또 6/45에서 1부터 45까지의 자연수 중 6개를 비복원 추출할 때 가능한 최소 합계는 21(1+2+3+4+5+6), 최대 합계는 255(40+41+42+43+44+45)입니다. 전체 8,145,060개 조합의 이론적 평균 합계는 정확히 138이며, 조합 수의 분포는 138을 중심으로 대칭적인 종 모양을 이룹니다.',
          '실제 역대 추첨 결과 역시 조합론적 밀도가 가장 높은 100에서 175 사이의 중앙 구간에 약 70% 이상이 집중됩니다. Hactto의 Sum Balance 계열 알고리즘은 이 분포 특성을 수치화하여 극단적으로 낮거나 높은 희소 총합 조합을 걸러내고, 통계적으로 가장 밀도가 높은 합계 대역에 속하는 조합을 우선적으로 탐색합니다.',
        ],
        formulaNote:
          '이론 평균 E[Sum] = 6 x (1 + 45) / 2 = 138 | 표준편차 sigma ~= 30.8 | 핵심 밀집 구간: [107, 169] (평균 +/- 1 sigma)',
      },
      {
        id: 'full-vs-recent',
        heading: '2. 전체 회차 모델과 최근 회차 모델의 차이',
        paragraphs: [
          'Hactto는 총합 분석을 두 가지 모델로 이원화해 제공합니다. 첫 번째인 전체 회차 기반 Sum Balance는 1회차부터 최신 회차까지 누적된 전체 당첨 번호의 총합 히스토그램을 학습해 장기적 평형 구간을 목표 범위로 설정합니다.',
          '두 번째인 Recent Sum Balance는 최근 추첨 회차의 이동평균과 단기 변동 폭을 별도로 계산합니다. 장기 평균과 단기 흐름 사이의 괴리(Mean Reversion 여부)를 참고하고 싶은 사용자를 위해 최근 회차 구간의 중심값을 가중치에 반영합니다.',
        ],
        bullets: [
          'sum-balance: 전체 역대 당첨 번호의 총합 분포에서 상위 밀도 구간을 목표 범위로 설정합니다.',
          'recent-sum-balance: 최근 N회차의 총합 이동평균과 분산 범위를 반영해 단기 추세를 함께 고려합니다.',
          '두 모델 모두 단일 조합이 아닌 다중 후보군을 생성한 뒤 중복 및 극단 편향 조합을 제거합니다.',
        ],
      },
      {
        id: 'practical-interpretation',
        heading: '3. 실전 활용 시 주의사항과 한계',
        paragraphs: [
          '총합이 138에 가깝다고 해서 특정 1개 조합의 개별 당첨 확률이 1/8,145,060보다 높아지는 것은 아닙니다. 모든 6개 조합은 매 추첨마다 동일한 수학적 확률을 가집니다.',
          '총합 밸런스 알고리즘의 본질적 가치는 극단적 편향 조합(예: 1~15 사이 번호만 6개 선택)을 피하고, 실제 당첨 번호가 가장 자주 출현하는 분포 대역의 구조를 체계적으로 검토할 수 있도록 돕는 데이터 필터링 도구라는 점에 있습니다.',
        ],
      },
    ],
    relatedSlugs: ['balance-odd-even', 'quant-metrics', 'lotto-probability'],
  },
  {
    slug: 'balance-odd-even',
    routePath: '/algorithms/balance-odd-even',
    category: 'algorithms',
    categoryLabel: '알고리즘 백서',
    title: '홀짝·고저 균형 알고리즘 원리 (Sum Odd-Even Balance)',
    subtitle:
      '총합 조건에 홀수/짝수 비율과 저번호/고번호 분할 조건을 결합한 다중 제약 필터링 모델을 해설합니다.',
    description:
      'Hactto의 sum-odd-even-balance 및 recent-sum-odd-even-balance 알고리즘이 홀짝 비율(3:3, 4:2, 2:4)과 총합 균형을 동시에 최적화하는 과정을 상세히 안내합니다.',
    readingTimeMinutes: 6,
    updatedAt: '2026-12-12',
    keywords: [
      '로또 홀짝 비율',
      '고저 비율',
      'Odd Even Balance',
      '로또 필터링',
      'Hactto',
    ],
    sections: [
      {
        id: 'odd-even-distribution',
        heading: '1. 홀짝 비율의 조합론적 분포',
        paragraphs: [
          '1부터 45까지의 숫자 중 홀수는 23개, 짝수는 22개입니다. 6개 번호를 뽑을 때 가능한 홀짝 구성은 6:0부터 0:6까지 총 7가지이며, 이 중 3:3(약 33.4%), 4:2(약 24.4%), 2:4(약 22.8%) 세 가지 패턴이 전체 조합의 약 80.6%를 차지합니다.',
          '반면 6개 모두 홀수이거나 모두 짝수인 극단 패턴은 합쳐서 전체의 2.2% 미만입니다. Sum Odd-Even Balance 알고리즘은 총합 밸런스 제약에 홀짝 비율 제약을 결합해 균형 잡힌 조합 공간을 정밀하게 좁혀 나갑니다.',
        ],
        formulaNote:
          'P(홀3:짝3) = C(23,3) x C(22,3) / C(45,6) ~= 33.41% | P(균형군 3:3, 4:2, 2:4) ~= 80.58%',
      },
      {
        id: 'multi-constraint',
        heading: '2. 총합·홀짝 동시 제약과 최근 회차 보정',
        paragraphs: [
          '단순히 홀수 3개와 짝수 3개를 무작위로 뽑으면 총합이 60 이하로 치우치거나 210 이상으로 치우칠 수 있습니다. Hactto의 결합 모델은 먼저 목표 홀짝 비율을 확률적으로 선택한 뒤, 해당 비율을 만족하면서 동시에 목표 총합 구간 안에 들어오는 번호 집합을 구성합니다.',
          'Recent Sum Odd-Even Balance 모델은 최근 회차에서 관측된 홀짝 출현 편차를 함께 집계해, 최근 흐름을 참고한 균형 조합을 생성합니다.',
        ],
        bullets: [
          'sum-odd-even-balance: 전체 역대 데이터의 총합과 홀짝 분포를 결합해 안정적인 균형 조합을 생성합니다.',
          'recent-sum-odd-even-balance: 최근 회차의 홀짝 비율과 총합 이동 범위를 반영합니다.',
          '생성 결과는 Hactto 분석 페이지에서 고저 비율(1~22 vs 23~45) 및 AC값과 교차 검증할 수 있습니다.',
        ],
      },
      {
        id: 'interpretation',
        heading: '3. 데이터 해석 및 조합 다양성 확보',
        paragraphs: [
          '모든 조합을 3:3으로만 고정하면 오히려 전체 당첨의 절반 이상을 차지하는 4:2, 2:4 패턴을 배제하게 됩니다. 따라서 Hactto는 3:3 단일 고정이 아니라 확률 가중치에 따라 3:3, 4:2, 2:4 구간을 자연스럽게 배분하여 조합 다양성을 유지합니다.',
        ],
      },
    ],
    relatedSlugs: ['balance-sum', 'quant-metrics', 'backtest-methodology'],
  },
  {
    slug: 'frequency-pair',
    routePath: '/algorithms/frequency-pair',
    category: 'algorithms',
    categoryLabel: '알고리즘 백서',
    title: '동반 출현 페어 빈도 알고리즘 (Pair Frequency)',
    subtitle:
      '두 번호가 같은 회차에 함께 당첨된 공출현(Co-occurrence) 행렬을 기반으로 번호 쌍을 탐색하는 방법론입니다.',
    description:
      'Hactto의 pair-frequency와 recent-pair-frequency 알고리즘이 45x45 공출현 빈도 행렬을 구축하고 연관 번호 쌍을 조합으로 확장하는 원리를 설명합니다.',
    readingTimeMinutes: 6,
    updatedAt: '2026-12-12',
    keywords: [
      '로또 동반 출현',
      '페어 빈도',
      'Pair Frequency',
      '연관 수 분석',
      'Hactto',
    ],
    sections: [
      {
        id: 'co-occurrence-matrix',
        heading: '1. 45x45 공출현 행렬의 구조',
        paragraphs: [
          '한 회차에서 6개의 본 번호가 추첨되면 총 C(6,2) = 15개의 번호 쌍(Pair)이 동시에 발생합니다. 1부터 45까지 가능한 전체 번호 쌍의 개수는 C(45,2) = 990개입니다.',
          'Hactto의 Pair Frequency 알고리즘은 역대 모든 회차에서 발생한 15개 쌍을 누적 집계해 45x45 대칭 행렬을 구성합니다. 이를 통해 역대 데이터에서 빈번하게 함께 등장한 번호 쌍과 최근 구간에서 두드러진 페어 패턴을 정량적으로 비교할 수 있습니다.',
        ],
        formulaNote:
          '전체 고유 쌍 수 = C(45,2) = 990 | 회차당 발생 쌍 수 = C(6,2) = 15 | 단일 쌍의 회차당 기댓값 = 15 / 990 ~= 1.515%',
      },
      {
        id: 'graph-expansion',
        heading: '2. 페어 시드 선정 및 6개 조합 확장 방식',
        paragraphs: [
          '상위 빈도 쌍을 단순히 이어 붙이면 특정 소수 번호에 과도하게 편중된 결과가 나오기 쉽습니다. Hactto는 누적 빈도를 확률 분포로 정규화하여 시드 페어를 샘플링하고, 이미 선택된 번호들과의 누적 공출현 점수를 참조해 나머지 번호를 단계적으로 확장합니다.',
          'Recent Pair Frequency 모델은 전체 누적 대신 최근 일정 윈도우 회차의 공출현 행렬을 사용해 단기적으로 자주 함께 출현한 번호 쌍을 탐색합니다.',
        ],
        bullets: [
          'pair-frequency: 전체 회차 누적 990개 쌍 빈도 행렬 기반 확률 샘플링 모델입니다.',
          'recent-pair-frequency: 최근 윈도우 회차의 공출현 행렬을 기반으로 단기 연관 쌍을 추출합니다.',
          '중복 번호 배제 및 구간 편향 완화 로직을 거쳐 최종 6개 조합을 확정합니다.',
        ],
      },
      {
        id: 'statistical-caution',
        heading: '3. 공출현 데이터의 통계적 해석 원칙',
        paragraphs: [
          '물리적 추첨기는 매 회차 독립 시행이므로 과거에 자주 함께 나온 두 번호가 다음 회차에 물리적으로 끌려 나오는 것은 아닙니다. 다만 표본 데이터 상의 동반 출현 분포를 탐색하고, 본인이 선택한 번호 조합에 과거 어떤 연관 쌍이 포함되는지 확인하는 분석 지표로 활용할 수 있습니다.',
        ],
      },
    ],
    relatedSlugs: ['frequency-triplet', 'weights-max-min', 'lotto-probability'],
  },
  {
    slug: 'frequency-triplet',
    routePath: '/algorithms/frequency-triplet',
    category: 'algorithms',
    categoryLabel: '알고리즘 백서',
    title: '트리플 조합 빈도 알고리즘 (Triplet Frequency)',
    subtitle:
      '세 번호가 동시에 출현한 3-튜플(Triplet) 패턴을 집계해 고차원 조합 구조를 분석하는 모델입니다.',
    description:
      'Hactto의 triplet-frequency와 recent-triplet-frequency 알고리즘이 14,190개 트리플 공간에서 빈도 분포를 분석하고 6개 번호를 구성하는 방식을 해설합니다.',
    readingTimeMinutes: 5,
    updatedAt: '2026-12-12',
    keywords: [
      '로또 트리플 분석',
      'Triplet Frequency',
      '3개 동반 출현',
      '로또 패턴',
      'Hactto',
    ],
    sections: [
      {
        id: 'triplet-space',
        heading: '1. 14,190개 트리플 조합 공간의 특성',
        paragraphs: [
          '1부터 45까지의 숫자에서 3개를 고르는 경우의 수는 C(45,3) = 14,190개이며, 매 회차 6개 당첨 번호에서는 C(6,3) = 20개의 트리플이 생성됩니다.',
          '페어(990개)에 비해 트리플 공간은 약 14배 이상 넓고 희소(Sparse)합니다. 따라서 동일 트리플이 역대 데이터에서 2회 이상 반복 출현한 사례는 페어보다 훨씬 드물며, Hactto는 이 희소 행렬을 효율적으로 인덱싱해 조회합니다.',
        ],
        formulaNote:
          '전체 고유 트리플 수 = C(45,3) = 14,190 | 회차당 발생 트리플 수 = C(6,3) = 20',
      },
      {
        id: 'selection-flow',
        heading: '2. 트리플 기반 6개 번호 생성 파이프라인',
        paragraphs: [
          'Triplet Frequency 알고리즘은 먼저 빈도 상위 그룹의 트리플 중 하나를 확률 가중치로 선택해 3개 번호의 뼈대를 구성합니다. 이후 남은 3개 번호는 기존 3개 번호와 겹치지 않는 범위에서 보조 빈도 및 균형 조건을 만족하도록 보완합니다.',
          'Recent Triplet Frequency는 최근 회차에서 관측된 트리플을 중심으로 탐색하여 단기 구간에서 출현한 3번호 패턴을 참고할 수 있게 합니다.',
        ],
        bullets: [
          'triplet-frequency: 역대 전체 회차에서 반복 출현 빈도가 높은 3번호 조합을 시드로 활용합니다.',
          'recent-triplet-frequency: 최근 추첨 윈도우 내 발생한 트리플 풀에서 조합을 확장합니다.',
          '과적합을 막기 위해 단일 최다 빈도 트리플 고정이 아닌 가중 확률 추출을 적용합니다.',
        ],
      },
      {
        id: 'usage-guide',
        heading: '3. 페어 모델과의 병행 활용법',
        paragraphs: [
          '트리플 모델은 페어 모델보다 탐색 공간이 희소하므로, Hactto에서는 페어 빈도 모델·총합 밸런스 모델과 함께 여러 게임을 비교 분석할 때 하나의 참고 관점으로 활용하는 것을 권장합니다.',
        ],
      },
    ],
    relatedSlugs: ['frequency-pair', 'weights-total', 'backtest-methodology'],
  },
  {
    slug: 'weights-max-min',
    routePath: '/algorithms/weights-max-min',
    category: 'algorithms',
    categoryLabel: '알고리즘 백서',
    title: '출현 빈도 가중치 알고리즘 (Max / Min Count Weights)',
    subtitle:
      '다출현 번호(열번호)와 미출현·저출현 번호(냉번호)에 차등 가중치를 부여하는 확률 샘플링 모델을 설명합니다.',
    description:
      'Hactto의 max-count-weights, min-count-weights, recent-max-count-weights, recent-min-count-weights 4종 가중치 알고리즘의 수식과 설계 철학을 상세히 해설합니다.',
    readingTimeMinutes: 7,
    updatedAt: '2026-12-12',
    keywords: [
      '로또 열번호',
      '로또 냉번호',
      '출현 빈도 가중치',
      'Weighted Sampling',
      'Hactto',
    ],
    sections: [
      {
        id: 'hot-vs-cold',
        heading: '1. 열번호(Hot) 전략과 냉번호(Cold) 전략의 대비',
        paragraphs: [
          '로또 데이터 분석에서 가장 오래되고 대표적인 두 관점은 출현 빈도가 높은 번호에 주목하는 추세 추종(Hot Number) 관점과, 오랜 기간 출현하지 않았거나 누적 빈도가 낮은 번호에 주목하는 평균 회귀(Cold Number) 관점입니다.',
          'Hactto는 어느 한쪽을 맹신하지 않고 두 관점을 모두 정량 모델로 구현하여 사용자가 자신의 분석 기준에 맞게 비교하고 검증할 수 있도록 4종의 개별 가중치 알고리즘을 제공합니다.',
        ],
        formulaNote:
          '비복원 가중 추출: w_i = f(count_i) | P(number i) = w_i / Sum(w_j for j in remaining pool)',
      },
      {
        id: 'four-models',
        heading: '2. 4종 가중치 모델 상세 비교',
        paragraphs: [
          '각 모델은 1부터 45까지 모든 번호의 출현 횟수를 집계한 뒤, 최대 빈도 우선 또는 최소 빈도 우선 방향에 따라 양수 가중치 벡터를 생성하고 비복원 가중 랜덤 추출(Weighted Sampling Without Replacement)을 수행합니다.',
        ],
        bullets: [
          'max-count-weights: 역대 전체 누적 출현 횟수가 높은 번호일수록 높은 선택 가중치를 부여합니다.',
          'min-count-weights: 역대 전체 누적 출현 횟수가 낮은 번호일수록 높은 가중치(역가중치)를 부여합니다.',
          'recent-max-count-weights: 최근 N회차 구간에서 자주 등장한 단기 열번호에 가중치를 집중합니다.',
          'recent-min-count-weights: 최근 N회차 구간에서 출현이 적거나 미출현한 단기 냉번호에 가중치를 부여합니다.',
        ],
      },
      {
        id: 'smoothing',
        heading: '3. 극단 쏠림 방지를 위한 가중치 평활화',
        paragraphs: [
          '출현 횟수 차이를 그대로 지수 증폭하면 매번 동일한 상위 6개 번호만 반복 생성되어 분석 도구로서의 가치가 사라집니다. Hactto는 기본 바닥 가중치(Smoothing)를 유지해 모든 번호가 0이 아닌 선택 가능성을 가지되 분포의 기울기만 조절하도록 설계했습니다.',
        ],
      },
    ],
    relatedSlugs: ['weights-total', 'quant-metrics', 'lotto-probability'],
  },
  {
    slug: 'weights-total',
    routePath: '/algorithms/weights-total',
    category: 'algorithms',
    categoryLabel: '알고리즘 백서',
    title: '누적 통합 가중치 앙상블 (Total Max / Min Count Weights)',
    subtitle:
      '본 번호 출현 빈도와 보너스 번호 출현 이력을 통합 가중치로 결합하는 확장 가중치 모델을 해설합니다.',
    description:
      'Hactto의 total-max-count-weights와 total-min-count-weights 알고리즘이 본 번호와 보너스 번호를 통합 집계해 확률 분포를 산출하는 구조를 설명합니다.',
    readingTimeMinutes: 5,
    updatedAt: '2026-12-12',
    keywords: [
      '로또 보너스 번호 포함 통계',
      '통합 가중치',
      'Total Count Weights',
      '로또 앙상블',
      'Hactto',
    ],
    sections: [
      {
        id: 'bonus-inclusion',
        heading: '1. 보너스 번호를 포함한 통합 출현 표본의 의미',
        paragraphs: [
          '일반적인 빈도 통계는 매 회차 본 번호 6개만을 집계하지만, 실제 물리적 추첨기에서는 7번째 공(보너스 번호)까지 동일한 조건에서 추첨됩니다. 보너스 번호를 표본에 포함하면 회차당 관측 데이터가 약 16.7% 증가합니다.',
          'Hactto의 Total Count Weights 계열은 본 번호 6개와 보너스 번호 1개를 모두 포함한 7개 추첨 이력을 기준으로 번호별 총 출현 빈도를 산출합니다.',
        ],
        formulaNote:
          '회차당 표본 수: 본 번호 전용 6개 -> 통합 모델 7개 (+16.67% 관측치 확장)',
      },
      {
        id: 'total-max-min',
        heading: '2. Total Max 모델과 Total Min 모델의 동작',
        paragraphs: [
          'Total Max Count Weights는 보너스 포함 누적 출현이 많은 번호에 높은 가중치를 부여하며, Total Min Count Weights는 보너스 포함 누적 출현이 적은 번호에 역가중치를 부여합니다.',
          '본 번호 기준으로는 중위권이지만 보너스 번호로 자주 등장한 숫자가 통합 모델에서는 상위권으로 이동하는 차이를 직접 비교해 볼 수 있습니다.',
        ],
        bullets: [
          'total-max-count-weights: 본 번호 + 보너스 번호 합산 출현 횟수 비례 가중 샘플링',
          'total-min-count-weights: 본 번호 + 보너스 번호 합산 출현 횟수 반비례 가중 샘플링',
          'Hactto 번호별 상세 분석(/ball-analysis) 페이지에서 보너스 포함/제외 빈도 차이를 시각적으로 확인할 수 있습니다.',
        ],
      },
      {
        id: 'ensemble-tip',
        heading: '3. 단일 모델 편향을 줄이는 비교 전략',
        paragraphs: [
          '특정 알고리즘 하나만 절대 기준으로 삼기보다, 밸런스 계열(총합·홀짝), 빈도 계열(페어·트리플), 가중치 계열(열/냉번호·통합)의 결과를 나란히 생성해 교집합 번호와 분포 특성을 살펴보는 방식이 데이터 기반 검토에 효과적입니다.',
        ],
      },
    ],
    relatedSlugs: ['weights-max-min', 'balance-sum', 'backtest-methodology'],
  },
  {
    slug: 'ultra-anomaly-regime',
    routePath: '/algorithms/ultra-anomaly-regime',
    category: 'algorithms',
    categoryLabel: '알고리즘 백서',
    title: 'U · PREMIUM 이상 감지 상태 적응형(Anomaly Regime) 알고리즘 백서',
    subtitle:
      '7종 이상 패턴·복합 Z-Score·마르코프 전이·Hazard 위험률로 현재 회차 국면을 판별해 소프트 페널티를 동적 조절하는 구독자 전용 초고도화 탐색 엔진',
    description:
      'Hactto U · PREMIUM 이상 감지 상태 적응형 알고리즘(ANOMALY_REGIME_ULTRA_PREMIUM)의 7종 이상 태그, 4그룹 복합 Z-Score, 마르코프·Hazard 3단계 국면 판별, 연속 소프트 페널티 수식과 해석 방법을 상세히 공개합니다.',
    readingTimeMinutes: 7,
    updatedAt: '2026-12-14',
    keywords: [
      'U · PREMIUM',
      '이상 감지 알고리즘',
      '마르코프 전이',
      'Hazard 위험률',
      '복합 Z-Score',
      '소프트 페널티',
    ],
    sections: [
      {
        id: 'overview',
        heading:
          '1. 설계 철학: 정적 가중치에서 국면 적응형(Regime-Adaptive)으로',
        paragraphs: [
          '기존의 통계·프리미엄 알고리즘은 역대 전체 또는 최근 고정 구간의 확률·연결 구조에 동일한 규칙을 적용합니다. 반면 이상 감지 상태 적응형(ANOMALY_REGIME_ULTRA_PREMIUM) 알고리즘은 번호 조합을 탐색하기 전에 먼저 직전 회차와 누적 이변 주기를 진단하여 현재 회차의 통계적 국면(Regime)을 판별합니다.',
          '이 모델은 Hactto 이상 감지 대시보드(/anomaly-detection)와 100% 동일한 고정 이론 모수(THEORETICAL_PARAMS) 및 7종 이상 태그 기준을 서버 도메인 코어에 그대로 통합하여, 화면에서 확인한 이상 징후 지표와 번호 탐색 근거가 일관되게 연결되도록 설계되었습니다.',
        ],
      },
      {
        id: 'seven-tags-and-zscore',
        heading: '2. 7종 이상 태그와 4개 직교 그룹 복합 Z-Score',
        paragraphs: [
          '후보 조합(6개 번호)의 구조적 극단성은 로또 6/45 이론 모집단 모수(합계 평균 138·표준편차 31.14, 고저·홀짝 차이 평균 1.87, 번호대 HHI 평균 0.289, AC 평균 7.75)를 기준으로 표준화됩니다. 합계와 고저비 간의 다중공선성을 줄이기 위해 4개 직교 그룹(크기·홀짝·공간분산·간격복잡도)의 제곱평균제곱근(RMS)으로 compositeZ를 산출합니다.',
        ],
        bullets: [
          'HIGH_SUM (총합 >= 180) / LOW_SUM (총합 <= 95): 합계 분포의 양 극단 꼬리 구간',
          'DECADE_CLUSTER: 단일 10번대 구간 4개 이상 또는 빈 구간 2개 이상 & 최대 구간 3개 이상',
          'EXTREME_HIGH_LOW (고저 6:0 / 0:6) · EXTREME_ODD_EVEN (홀짝 6:0 / 0:6)',
          'LOW_AC (AC <= 4) · CONSECUTIVE_CLUSTER (3연번 이상 또는 2연번 쌍 2개 이상)',
        ],
        formulaNote:
          'compositeZ = sqrt((g_magnitude^2 + g_parity^2 + g_spatial^2 + g_spacing^2) / 4) | 공식 이상(Anomaly): 태그 >= 2개 또는 compositeZ >= 2.0',
      },
      {
        id: 'regime-switching',
        heading: '3. 마르코프 전이 & Hazard 갭 기반 3단계 국면 판별',
        paragraphs: [
          '전체 당첨 이력에서 직전 회차 상태(정상 또는 이상)에 따른 조건부 전이 확률(Markov Transition)과 마지막 공식 이상 회차 이후 경과 회차(currentGap) 구간별 조건부 위험률(Adaptive Hazard Bin)을 계산합니다. 이를 바탕으로 현재 회차를 3개 국면 중 하나로 결정적으로 분류합니다.',
        ],
        bullets: [
          '정상 회귀 국면 (regimeCode = 0, NORMAL_REVERSION): 직전 회차가 공식 이상이었거나 현재 갭 위험률이 기준율 미만일 때. 이상 패턴 소프트 회피 강도를 높여 통계적 중심 분포(compositeZ <= 1.2)를 집중 탐색합니다.',
          '균형 주의 국면 (regimeCode = 1, CAUTION_BALANCED): 기준율 부근의 중립 구간. 과도한 극단치만 부드럽게 완화하면서 PMI·Lift 연결 구조를 균형 있게 탐색합니다.',
          '이변 경계 국면 (regimeCode = 2, EXTREME_ALERT): 이변 미출현 갭이 6회 이상이고 현재 구간 위험률 또는 마르코프 전이율이 기준율 대비 1.12배 이상일 때. 경계 다양성(compositeZ 1.1~1.9)을 허용해 희소 조합 탐색 폭을 넓힙니다.',
        ],
      },
      {
        id: 'soft-penalty',
        heading: '4. 하드 배제가 아닌 연속 소프트 페널티와 어닐링 결합',
        paragraphs: [
          '7종 이상 태그를 0%로 강제 차단하면 조합 공간이 인위적으로 절단되는 부작용이 생깁니다. 이를 방지하기 위해 ANOMALY_REGIME_ULTRA_PREMIUM은 연속 지수 감쇠 형태의 소프트 가중치 exp(-lambda * penalty)를 적용하며, 시간 감쇠 동반출현 모델(PMI·Lift·주변확률) 에너지와 결합해 600스텝 시뮬레이티드 어닐링으로 최적 조합을 정제합니다.',
        ],
        formulaNote:
          'E(S) = -(MarginalPrior(S) + PairPMI_Lift(S) + alpha_regime * ln(SoftAnomalyWeight(S)) - StructuralPenalty(S))',
      },
      {
        id: 'interpretation-and-disclaimer',
        heading: '5. 리포트 해석 가이드 및 독립시행 유의사항',
        paragraphs: [
          '생성 결과 리포트에는 현재 회차 국면 판별 코드(regimeCode), 이변 미출현 경과 갭(currentAnomalyGap), 현재 구간 위험률(anomalyHazardRate), 마르코프 전이 확률(markovAnomalyProb), 최종 조합의 복합 Z-Score(candidateCompositeZ)와 소프트 레짐 적합 가중(softPenaltyMultiplier)이 투명하게 공개됩니다.',
          '로또 6/45의 모든 추첨은 물리적 독립시행(i.i.d.)이며, 과거의 이변 주기나 마르코프 전이 통계가 다음 회차의 물리적 당첨 확률을 높이지는 않습니다. 본 알고리즘은 이상 감지 지표를 조합 탐색 기준으로 체계화한 구독자 전용 고급 통계 탐색 도구로 활용해 주시기 바랍니다.',
        ],
      },
    ],
    relatedSlugs: [
      'ultra-temporal-resonance',
      'anomaly-detection',
      'balance-sum',
    ],
  },
  {
    slug: 'ultra-temporal-resonance',
    routePath: '/algorithms/ultra-temporal-resonance',
    category: 'algorithms',
    categoryLabel: '알고리즘 백서',
    title:
      'U · PREMIUM 시계열 위상·이월 공명(Temporal Resonance) 알고리즘 백서',
    subtitle:
      '번호별 생존분석(Hazard)·다중 시간창 EWMA(5/15/50회)·이월수/이웃수 전이행렬·주기성 공명을 단일 시간축으로 통합한 구독자 전용 초고도화 탐색 엔진',
    description:
      'Hactto U · PREMIUM 시계열 위상·이월 공명 알고리즘(TEMPORAL_RESONANCE_ULTRA_PREMIUM)의 생존 임계 비율, 다중 시간창 모멘텀, 이월·이웃 전이 확률, 자기상관 위상 공명 수식과 해석 가이드를 공개합니다.',
    readingTimeMinutes: 7,
    updatedAt: '2026-12-14',
    keywords: [
      'U · PREMIUM',
      '시계열 공명 알고리즘',
      '생존분석 Hazard',
      '다중 시간창 EWMA',
      '이월수 이웃수 전이',
      '자기상관 위상',
    ],
    sections: [
      {
        id: 'overview',
        heading: '1. 설계 철학: 정적 누적 빈도에서 시간축 동역학으로',
        paragraphs: [
          '기존의 빈도·상관·스펙트럴 모델은 전체 추첨 이력을 하나의 정적인 행렬로 압축해 번호 간 동반출현 강도를 측정합니다. 반면 시계열 위상·이월 공명(TEMPORAL_RESONANCE_ULTRA_PREMIUM) 알고리즘은 각 번호가 시간축 위에서 어떤 주기·가속도·연속 전이 흐름을 보이고 있는지에 집중합니다.',
          '거시적 회차 국면을 진단하는 이상 감지 상태 적응형(ANOMALY_REGIME)과 상호보완을 이루도록 설계되어, 두 U · PREMIUM 엔진을 함께 비교하면 거시 국면과 미시 시간축 동역학을 입체적으로 탐색할 수 있습니다.',
        ],
      },
      {
        id: 'survival-hazard',
        heading: '2. 번호별 생존분석(Hazard Overdue Ratio)',
        paragraphs: [
          '로또 6/45에서 개별 번호의 이론 평균 출현 주기는 45 / 6 = 7.5회입니다. 본 엔진은 1~45번 각 번호의 역대 실제 평균 출현 주기와 현재 미출현 경과 회차(currentGap)의 비율(overdueRatio)을 산출한 뒤, 과도한 극단치 쏠림을 막기 위해 완만한 Weibull형 곡선으로 정규화된 생존 압력 점수를 부여합니다.',
        ],
        formulaNote:
          'overdueRatio(b) = currentGap(b) / empiricalAvgCycle(b) | hazardScore(b) = min(2.2, max(0.15, overdueRatio(b))^0.75)',
      },
      {
        id: 'ewma-and-transitions',
        heading: '3. 다중 시간창 EWMA(5/15/50회)와 이월수·이웃수 전이행렬',
        paragraphs: [
          '단일 최근 구간(예: 최근 5회)만 보면 단기 노이즈에 과적합되기 쉽고, 장기 구간만 보면 최근 흐름 변화가 둔감해집니다. 이를 균형화하기 위해 단기(5회)·중기(15회)·장기(50회) 지수가중 이동평균(EWMA)을 고정 표준 가중치(0.5 / 0.3 / 0.2)로 결합합니다.',
          '여기에 역대 연속 회차 데이터에서 경험적으로 추정된 이월수(Carryover, 직전 회차 본번호 재출현) 및 이웃수(±1 Neighbor) 전이 확률을 반영하되, 조합 전체에서 이월수(0~2개)·이웃수(1~3개)가 현실적 분포를 벗어나지 않도록 소프트 정규화를 적용합니다.',
        ],
        bullets: [
          '다중 시간창 모멘텀: EWMA_5 * 0.5 + EWMA_15 * 0.3 + EWMA_50 * 0.2',
          '이월수 전이: 직전 회차 본번호 6개에 경험적 이월 전이 확률 가중 반영 (2개 초과 시 소프트 감쇠)',
          '이웃수(±1) 전이: 직전 번호와 ±1 인접한 번호에 경험적 이웃 전이 확률 반영 (3개 초과 시 소프트 감쇠)',
        ],
      },
      {
        id: 'phase-resonance',
        heading: '4. 자기상관 위상 공명(Phase Resonance) 및 고정 가중합 최적화',
        paragraphs: [
          '최근 120회차의 번호별 이진 출현 시계열에서 래그(lag) 2~15회 구간의 조건부 재출현율(자기상관 공명)을 계산합니다. 현재 시점에서 정확히 lag회 전에 출현했던 번호가 과거에도 해당 간격으로 반복 출현한 경험 비율이 높을수록 위상 공명 점수가 상승합니다.',
          '최종 번호 점수는 과적합과 하이퍼파라미터 폭발을 방지하기 위해 4개 축의 고정 표준 가중치(생존분석 30% + 다중 EWMA 25% + 이월/이웃 전이 25% + 위상 공명 20%)로 통합되며, 동반출현 PMI·Lift 및 구조 균형 제약과 함께 600스텝 어닐링으로 최종 6수를 도출합니다.',
        ],
        formulaNote:
          'W_temporal(b) = 0.30 * Hazard(b) + 0.25 * EWMA_multi(b) + 0.25 * Transition(b) + 0.20 * PhaseResonance(b)',
      },
      {
        id: 'interpretation-and-disclaimer',
        heading: '5. 리포트 해석 가이드 및 독립시행 유의사항',
        paragraphs: [
          '생성 리포트에서는 평균 생존 임계 비율(avgOverdueRatio), 다중 시간창 모멘텀(ewmaMomentumScore), 직전 회차 이월수(carryoverCount), 직전 회차 이웃수(neighborCount), 시계열 위상 공명도(phaseResonanceScore) 5대 시계열 지표를 직관적인 한국어 설명과 함께 확인할 수 있습니다.',
          '모든 로또 추첨은 독립시행이므로 과거의 출현 주기나 이월·위상 패턴이 미래 당첨을 보장하지 않습니다. 본 알고리즘은 시간축 통계 지표를 정교하게 조합·시각화하여 번호 선택의 탐색 기준을 제공하는 구독자 전용 분석 도구입니다.',
        ],
      },
    ],
    relatedSlugs: ['ultra-anomaly-regime', 'frequency-pair', 'quant-metrics'],
  },
  {
    slug: 'quant-metrics',
    routePath: '/guide/quant-metrics',
    category: 'guides',
    categoryLabel: '데이터 분석 가이드',
    title: '로또 퀀트 분석 핵심 지표 완전 해설 (AC값·총합·끝수합·소수·열온냉)',
    subtitle:
      'Hactto 개인 조합 분석 리포트에서 계산되는 10대 정량 지표의 정의와 정상 분포 범위를 정리했습니다.',
    description:
      'AC값(산술적 복잡도), 6개 번호 총합, 홀짝·고저 비율, 끝수합, 소수·합성수·3의 배수, 연속수, 열/온/냉번호 등 Hactto 퀀트 분석 지표의 계산 공식을 해설합니다.',
    readingTimeMinutes: 8,
    updatedAt: '2026-12-12',
    keywords: [
      '로또 AC값',
      '로또 끝수합',
      '로또 퀀트 분석',
      '열온냉 번호',
      '로또 통계 지표',
    ],
    sections: [
      {
        id: 'ac-value',
        heading: '1. AC값 (Arithmetic Complexity, 산술적 복잡도)',
        paragraphs: [
          'AC값은 6개 번호 조합이 얼마나 불규칙하고 분산되어 있는지를 측정하는 대표적인 복잡도 지표입니다. 오름차순으로 정렬된 6개 번호 사이에서 만들 수 있는 모든 두 수의 차이(총 15개) 중 중복을 제거한 고유 차이값의 개수에서 5를 뺀 값으로 정의됩니다.',
          'AC값의 범위는 0부터 10까지이며, 등차수열(예: 5, 10, 15, 20, 25, 30)처럼 규칙적인 조합은 AC값이 0이 됩니다. 역대 로또 1등 당첨 번호의 약 80% 이상은 AC값이 7에서 10 사이에 분포합니다.',
        ],
        formulaNote:
          'AC = |{ |a_i - a_j| : 1 <= i < j <= 6 }| - (6 - 1) | 범위: 0 ~ 10 | 역대 당첨 밀집 구간: 7 ~ 10',
      },
      {
        id: 'sum-and-last-digit',
        heading: '2. 번호 총합, 구간 분포, 끝수합',
        paragraphs: [
          '번호 총합은 6개 숫자의 단순 합계로 평균 138 부근에 밀집하며, 구간 분포는 1~9(단번대), 10~19(10번대), 20~29(20번대), 30~39(30번대), 40~45(40번대) 각 구간에 몇 개씩 배치되었는지를 나타냅니다. 일반적으로 1~2개 구간이 비는 멸구간 패턴이 흔하게 관측됩니다.',
          '끝수합은 각 번호의 일의 자리 숫자 6개를 더한 값입니다. 이론 평균은 약 26.5이며 15에서 38 사이에 대부분 분포합니다. 같은 끝수가 2~3개 겹치는 동끝수 패턴 여부도 함께 확인합니다.',
        ],
      },
      {
        id: 'number-properties',
        heading: '3. 소수·합성수·3의 배수 및 연속수·열온냉 지표',
        paragraphs: [
          '1부터 45까지의 수 체계 안에는 소수 14개(2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43), 3의 배수 15개, 그리고 1과 소수를 제외한 합성수가 존재합니다. Hactto는 각 수론적 범주의 포함 개수가 기대 범위에서 크게 벗어나지 않았는지 점검합니다.',
          '또한 최근 일정 회차 기준 출현 빈도에 따라 번호를 열번호(Hot), 온번호(Warm), 냉번호(Cold)로 분류하고, 인접한 두 숫자가 이어지는 연속수(예: 14-15) 쌍의 출현 여부까지 단일 리포트에 통합 제공합니다.',
        ],
        bullets: [
          '홀짝 / 고저(1~22 vs 23~45): 3:3, 4:2, 2:4 구간이 전체 조합의 약 80%를 차지합니다.',
          '연속수: 역대 1등 당첨 번호의 약 절반 이상에서 1쌍 이상의 연속수가 포함됩니다.',
          '역대 당첨 이력 대조: 입력한 6개 조합이 과거 1회차부터 최신 회차까지 1~5등에 몇 번 해당했는지 즉시 시뮬레이션합니다.',
        ],
      },
    ],
    relatedSlugs: ['balance-sum', 'lotto-probability', 'backtest-methodology'],
  },
  {
    slug: 'lotto-probability',
    routePath: '/guide/lotto-probability',
    category: 'guides',
    categoryLabel: '데이터 분석 가이드',
    title: '로또 6/45 조합론과 독립시행 통계 가이드',
    subtitle:
      '8,145,060분의 1의 수학적 구조, 등수별 당첨 확률, 그리고 도박사의 오류를 피하는 올바른 데이터 활용법을 설명합니다.',
    description:
      '로또 6/45의 1등부터 5등까지 정확한 조합론적 당첨 확률 계산식, 기대값 구조, 독립시행 원칙과 책임 있는 데이터 분석 관점을 안내합니다.',
    readingTimeMinutes: 7,
    updatedAt: '2026-12-12',
    keywords: [
      '로또 확률 계산',
      '로또 조합론',
      '독립시행',
      '도박사의 오류',
      '로또 기대값',
    ],
    sections: [
      {
        id: 'rank-probabilities',
        heading: '1. 1등부터 5등까지 정확한 조합론적 확률',
        paragraphs: [
          '로또 6/45는 45개의 공에서 순서와 무관하게 6개를 뽑는 조합 문제입니다. 전체 경우의 수는 C(45, 6) = 8,145,060가지이며, 각 등수의 정확한 경우의 수와 확률은 초기하분포(Hypergeometric Distribution)로 계산됩니다.',
        ],
        bullets: [
          '1등 (6개 일치): 1 / 8,145,060 (약 0.0000123%)',
          '2등 (5개 + 보너스 일치): 6 / 8,145,060 = 1 / 1,357,510',
          '3등 (5개 일치, 보너스 불일치): 228 / 8,145,060 = 1 / 35,724',
          '4등 (4개 일치): 11,115 / 8,145,060 = 1 / 733',
          '5등 (3개 일치): 182,780 / 8,145,060 = 1 / 44.6',
          '전체 당첨(1~5등 합계): 약 1 / 42.0 (약 2.38%)',
        ],
        formulaNote:
          '전체 조합 수 C(45, 6) = (45 x 44 x 43 x 42 x 41 x 40) / 6! = 8,145,060',
      },
      {
        id: 'independent-trials',
        heading: '2. 독립시행의 원칙과 도박사의 오류',
        paragraphs: [
          '매주 토요일 진행되는 추첨은 이전 회차의 결과와 물리적으로 완전히 독립된 시행입니다. 따라서 지난 10주 동안 나오지 않은 번호가 이번 주에 나올 확률이 수학적으로 더 높아진다고 단정하는 것은 대표적인 도박사의 오류(Gambler Fallacy)입니다.',
          '마찬가지로 어떤 알고리즘이나 인공지능 모델도 무작위 물리 추첨의 미래 당첨 번호를 확정적으로 예측할 수 없습니다. Hactto는 이 수학적 사실을 투명하게 고지하며, 당첨 보장을 내세우는 과장 표현을 철저히 배제합니다.',
        ],
      },
      {
        id: 'healthy-analytics',
        heading: '3. 그럼에도 데이터 분석이 갖는 합리적 의미',
        paragraphs: [
          '개별 조합의 당첨 확률은 동일하지만, 실제로 사람들이 많이 선택하는 인기 패턴(생일 숫자 편중, 1-2-3-4-5-6 같은 규칙 패턴, 용지 세로줄 패턴)은 만약 당첨되더라도 1등 당첨자 수가 몰려 1인당 수령액(기대 배당금)이 급감하는 현상이 발생합니다.',
          '통계 분석 도구의 건강한 역할은 과거 데이터의 분포를 투명하게 시각화하고, 편향되지 않은 균형 조합을 스스로 탐색하며, 건전한 예산 범위 내에서 데이터 기반 취미 경험을 제공하는 데 있습니다.',
        ],
      },
    ],
    relatedSlugs: ['quant-metrics', 'about', 'backtest-methodology'],
  },
  {
    slug: 'weather-and-geometry',
    routePath: '/guide/weather-and-geometry',
    category: 'guides',
    categoryLabel: '데이터 분석 가이드',
    title: '기상 패턴 및 용지 기하학 좌표 분석 방법론',
    subtitle:
      '추첨일 기상 환경 데이터와 7x7 로또 용지 2차원 좌표계 기반 공간 패턴 분석이 어떻게 동작하는지 설명합니다.',
    description:
      'Hactto의 날씨 패턴 분석(/weather-patterns)과 프리미엄 용지 기하학 좌표(무게중심, 분산, 볼록껍질 면적) 분석 원리를 상세히 소개합니다.',
    readingTimeMinutes: 6,
    updatedAt: '2026-12-12',
    keywords: [
      '로또 용지 기하학',
      '로또 좌표 분석',
      '추첨일 날씨 통계',
      '볼록껍질 면적',
      'Hactto',
    ],
    sections: [
      {
        id: 'slip-geometry',
        heading: '1. 7x7 용지 2차원 좌표계 변환',
        paragraphs: [
          '실제 로또 6/45 OMR 마킹 용지는 가로 7열, 세로 7행(마지막 행은 43~45 3칸)의 2차원 격자 구조를 가집니다. 임의의 번호 n(1~45)은 행 r = floor((n - 1) / 7), 열 c = (n - 1) mod 7의 직교 좌표 (c, r)로 유일하게 매핑됩니다.',
          'Hactto의 기하학 분석은 6개 번호를 2차원 평면 위의 6개 점으로 투영한 뒤, 점들의 무게중심(Centroid), 평균 분산 반경(Spread), 외곽 볼록껍질(Convex Hull) 면적, 가로·세로·대각선 정렬 편향도를 계산합니다.',
        ],
        formulaNote:
          '좌표 변환: col = (n - 1) % 7, row = Math.floor((n - 1) / 7) | 6개 점의 무게중심 (cx, cy) = (mean(col), mean(row))',
      },
      {
        id: 'weather-correlation',
        heading: '2. 추첨일 기상 데이터와 탐색적 데이터 분석(EDA)',
        paragraphs: [
          'Hactto는 역대 추첨일의 기온, 강수, 습도, 계절 구간 데이터를 회차별 당첨 번호 데이터셋과 결합해 탐색적 데이터 분석(EDA) 뷰를 제공합니다.',
          '이는 기상 조건이 당첨 번호를 인과적으로 결정한다는 주장이 아니라, 계절별·기상 구간별로 번호 분포에 어떤 통계적 변동이 관측되었는지 흥미로운 관점에서 교차 탐색할 수 있도록 구축된 데이터 시각화 기능입니다.',
        ],
      },
      {
        id: 'visual-balance',
        heading: '3. 기하학적 편향 점검 활용법',
        paragraphs: [
          '수동으로 번호를 고를 때 많은 사용자가 무의식적으로 용지의 특정 사분면이나 대각선 축에 치우쳐 마킹하는 경향이 있습니다. 기하학 좌표 분석을 통해 자신의 번호가 공간적으로 지나치게 뭉쳐 있는지, 혹은 용지 전반에 고르게 분산되어 있는지 직관적으로 확인할 수 있습니다.',
        ],
      },
    ],
    relatedSlugs: ['quant-metrics', 'backtest-methodology', 'about'],
  },
  {
    slug: 'backtest-methodology',
    routePath: '/guide/backtest-methodology',
    category: 'guides',
    categoryLabel: '데이터 분석 가이드',
    title: 'Hactto 백테스트 및 신뢰도 점수 산출 방법론',
    subtitle:
      '과거 전체 회차 데이터를 대상으로 알고리즘별 성과와 조합의 분포 적합도를 검증하는 절차를 공개합니다.',
    description:
      'Hactto가 14종 알고리즘의 과거 회차 시뮬레이션(백테스트)과 개인 조합 신뢰도 점수를 어떻게 산출하고 검증하는지 투명하게 설명합니다.',
    readingTimeMinutes: 6,
    updatedAt: '2026-12-12',
    keywords: [
      '로또 백테스트',
      '알고리즘 검증',
      '신뢰도 점수',
      '시뮬레이션 통계',
      'Hactto',
    ],
    sections: [
      {
        id: 'historical-replay',
        heading: '1. 미래 정보 누수 없는 시점별 백테스트 원칙',
        paragraphs: [
          '통계 모델을 과거 데이터로 검증할 때 가장 경계해야 할 오류는 미래 정보 누수(Look-ahead Bias)입니다. 예를 들어 1000회차를 검증할 때 1001회차 이후의 당첨 데이터가 학습 표본에 섞이면 백테스트 결과가 왜곡됩니다.',
          'Hactto는 각 회차 t를 평가할 때 반드시 1회차부터 (t - 1)회차까지의 과거 누적 데이터만 입력으로 사용하는 시점 분리 원칙을 적용해 알고리즘별 분포 적합도와 1~5등 시뮬레이션 이력을 집계합니다.',
        ],
      },
      {
        id: 'reliability-score',
        heading: '2. 조합 신뢰도(분포 적합도) 점수 해석',
        paragraphs: [
          'Hactto가 표시하는 신뢰도 점수는 "이 번호가 당첨될 확률"을 뜻하지 않습니다. 역대 당첨 번호들이 실제로 형성해 온 핵심 통계 지표(총합, 홀짝, 고저, AC값, 끝수합, 구간 분포)의 중심 구간에 해당 조합이 얼마나 부합하는지를 0~100 척도로 요약한 분포 적합도 지표입니다.',
        ],
        bullets: [
          '총합이 평균 +/- 1 표준편차(107~169) 안에 위치할수록 높은 분포 적합도를 얻습니다.',
          'AC값이 7~10 구간이고 홀짝·고저 비율이 극단(6:0, 0:6)을 피할 때 가점이 반영됩니다.',
          '과거 1등 당첨 조합과 완전히 동일한 6개 번호일 경우 중복 경고 정보를 함께 제공합니다.',
        ],
      },
      {
        id: 'transparency',
        heading: '3. 데이터 투명성 및 업데이트 주기',
        paragraphs: [
          '매주 토요일 공식 추첨 결과가 확정되면 Hactto 데이터 파이프라인이 최신 회차 번호, 당첨금, 당첨 지역, 퀀트 지표를 자동 수집·재계산하여 통계 대시보드와 백테스트 지표에 반영합니다.',
        ],
      },
    ],
    relatedSlugs: ['quant-metrics', 'lotto-probability', 'balance-sum'],
  },
  {
    slug: 'anomaly-detection',
    routePath: '/guide/anomaly-detection',
    category: 'guides',
    categoryLabel: '데이터 분석 가이드',
    title: '이상 감지 분석 가이드 — 극단 당첨번호 판정 기준과 회차 간 상관관계',
    subtitle:
      '총합 편중, 번대수 전멸, 고저·홀짝 극단 등 희소 당첨 패턴을 불변 이론 모수로 정량화하고 주기·마르코프 전이율·위험률과 회차 간 흐름을 해석하는 방법을 설명합니다.',
    description:
      'Hactto 이상 감지(/anomaly-detection)의 7대 세부 이상 규칙, 불변 이론 모수 기반 compositeZ 산출식, 정상·주의·심각 이상 등급 기준, 마르코프 전이율·경험적 위험률(95% Wilson 신뢰구간) 및 당첨번호 조회(/search) 이월수·이웃수 매트릭스 활용법을 안내합니다.',
    readingTimeMinutes: 7,
    updatedAt: '2026-12-13',
    keywords: [
      '로또 이상 감지',
      '극단 당첨번호',
      'compositeZ',
      '마르코프 전이율',
      '위험률 분석',
      'Wilson 신뢰구간',
      '이월수 이웃수',
      'Hactto',
    ],
    sections: [
      {
        id: 'why-anomaly-detection',
        heading: "1. '이상(Anomaly)' 당첨번호 탐지가 필요한 이유",
        paragraphs: [
          '역대 로또 6/45 추첨 데이터를 살펴보면 직관적으로 매우 이례적인 조합이 종종 등장합니다. 예를 들어 24, 33, 36, 39, 41, 43처럼 6개 번호의 총합이 216에 달하고, 저번호(1~22)가 단 하나도 나오지 않는 고저비 0:6 상태에서 1~19번대 저번대가 완전히 전멸한 회차가 대표적입니다.',
          '수학적으로 모든 6개 번호 조합의 당첨 확률은 1/8,145,060으로 완전히 동일하므로, 이러한 극단 회차가 추첨 오류나 조작을 의미하지는 않습니다. 다만 전체 조합 공간에서 총합, 구간 분산, 홀짝·고저 균형, 간격 복잡도가 이론적 중심에서 크게 벗어난 꼬리(Tail) 사건에 해당합니다.',
          'Hactto의 이상 감지 분석 대시보드(/anomaly-detection)는 "이번 회차가 유독 특이하다"는 주관적 체감을 객관적인 통계 기준과 표준화 점수로 수치화하여, 역대 극단 회차가 어떤 구조로 얼마나 자주 관측되었는지 투명하게 탐색할 수 있도록 설계되었습니다.',
        ],
      },
      {
        id: 'seven-rules-and-composite-z',
        heading:
          '2. 7대 세부 이상 규칙 태그와 불변 이론 모수 기반 종합 이탈도(compositeZ)',
        paragraphs: [
          'Hactto는 단일 지표에만 의존할 때 발생하는 오탐을 줄이기 위해 7가지 세부 이상 규칙 태그와 다중공선성을 보정한 종합 이탈도(compositeZ)를 함께 평가합니다. 특히 표본 평균이 아닌 로또 6/45 조합론의 불변 이론 모수(총합 평균 138 / 표준편차 31.14, 고저·홀짝 차이 평균 1.87 / 표준편차 1.46, 구간 집중도 HHI 평균 0.289 / 표준편차 0.088, AC값 평균 7.75 / 표준편차 1.62)를 고정 적용합니다. 덕분에 매주 신규 회차가 추가되어도 과거 회차의 이상 판정 라벨이 사후적으로 뒤집히지 않습니다.',
          '또한 총합과 고저비는 서로 강하게 상관되어 있으므로, 이를 단순 합산하지 않고 크기 편향(총합과 고저비 Z-점수 절댓값 중 최댓값), 홀짝 편향, 구간 공간 집중도(HHI), 간격 복잡도 저하(AC값 하향 이탈)의 4개 독립 축에 대한 제곱평균제곱근(RMS)으로 compositeZ를 계산합니다. 최종 등급은 정상(NORMAL), 주의(CAUTION: 태그 1개 또는 compositeZ >= 1.7), 심각 이상(EXTREME: 태그 2개 이상 또는 compositeZ >= 2.2)으로 구분되며, 공식 이상 회차 집계는 태그 2개 이상 또는 compositeZ >= 2.0 기준으로 산정됩니다.',
        ],
        formulaNote:
          'compositeZ = sqrt((max(|zSum|, |zHighLow|)^2 + |zOddEven|^2 + |zDecadeHhi|^2 + max(0, -zAc)^2) / 4) | 정상: 태그 0개 & < 1.7 | 주의: 태그 1개 또는 >= 1.7 | 심각 이상: 태그 >= 2개 또는 >= 2.2',
        bullets: [
          '고총합(초고합계): 6개 번호 총합 >= 180 (로또 6/45 이론 출현율 약 9.2%)',
          '저총합(초저합계): 6개 번호 총합 <= 95 (이론 출현율 약 9.2%)',
          '번대수 밀집(번호대 편중): 단일 10번대 구간 >= 4개 출현, 또는 빈 구간 >= 2개이면서 최대 구간 >= 3개 (이론 출현율 약 13.8%)',
          '고저 편중(극단 고저비): 저번호(1~22) 대 고번호(23~45) 비율이 6:0 또는 0:6 (이론 출현율 약 2.9%)',
          '홀짝 편중(극단 홀짝비): 홀수 대 짝수 비율이 6:0 또는 0:6 (이론 출현율 약 2.7%)',
          '낮은 AC값(저복잡도): 번호 간 고유 차이 개수로 산출한 AC <= 4 (이론 출현율 약 6.8%)',
          '연번 집중(연번 밀집): 3연번 이상 출현 또는 2연번 이상 연속 쌍이 2개 이상 동시 발생 (이론 출현율 약 6.9%)',
        ],
      },
      {
        id: 'cycle-markov-hazard',
        heading:
          '3. 역대 주기, 1차 마르코프 전이율, 경과 회차별 위험률(Hazard Rate) 해석법',
        paragraphs: [
          '이상 회차가 시계열 상에서 어떤 간격으로 관측되어 왔는지 파악하기 위해 Hactto는 세 가지 통계 뷰를 제공합니다. 첫째, 역대 주기 통계는 이상 회차 사이의 평균·중앙값·최소·최대 간격과 마지막 이상 이후 현재 경과 회차를 요약합니다. 둘째, 1차 마르코프 전이율은 직전 회차가 정상이었을 때 다음 회차가 이상일 비율(정상 -> 이상)과 직전이 이상이었을 때 연속으로 이상이 발생한 비율(이상 -> 이상)을 비교합니다.',
          '셋째, 경과 회차별 경험적 위험률(Hazard Rate)은 마지막 이상 회차 이후 특정 회차 구간이 경과한 시점에서 다음 이상이 관측된 조건부 비율을 보여줍니다. 이때 표본 수가 적은 긴 경과 구간의 착시를 막기 위해 모든 전이율과 위험률에 95% Wilson 신뢰구간(Wilson Score Interval)을 함께 표기합니다. 신뢰구간 폭이 넓을수록 해당 구간의 관측 표본이 적어 우연 변동성이 크다는 뜻입니다.',
          '무엇보다 중요한 해석 원칙은 독립시행과 도박사의 오류(Gambler\'s Fallacy) 경계입니다. 로또 추첨기는 이전 회차의 결과를 기억하지 않으므로, "이상 회차가 평균 주기보다 오래 안 나왔으니 다음 회차에 반드시 이상이 나온다"거나 "직전에 극단 번호가 나왔으니 다음은 무조건 정상으로 회귀한다"고 단정할 수 없습니다. 마르코프 전이율과 위험률은 미래를 예언하는 공식이 아니라, 실제 누적 추첨 데이터가 이론적 독립시행 모델과 얼마나 부합하는지 검증하는 진단 지표로 활용하시기 바랍니다.',
        ],
        formulaNote:
          '95% Wilson CI (z = 1.96): [ (p + z^2 / 2n +/- z * sqrt(p(1 - p) / n + z^2 / 4n^2)) / (1 + z^2 / n) ] | 독립시행 가설 하에서는 P(이상 | 정상) ~= P(이상 | 이상)',
      },
      {
        id: 'search-flow-matrix',
        heading:
          '4. 당첨번호 조회(/search)의 이월수·이웃수·회차 간 흐름 매트릭스 활용법',
        paragraphs: [
          '이상 감지 페이지(/anomaly-detection)에서 거시적인 극단 회차 목록과 시계열 위험률을 확인했다면, 당첨번호 조회 페이지(/search)에서는 개별 회차 전후의 미시적인 번호 이동 흐름을 교차 확인할 수 있습니다. 특히 직전 회차 대비 번호가 어떻게 이어지거나 이동했는지를 보여주는 회차 간 흐름 매트릭스는 극단 회차 직전·직후의 패턴 변화를 읽는 데 유용합니다.',
          '이월수와 이웃수 지표를 함께 확인하면 특정 회차의 6개 번호가 직전 회차와 얼마나 겹치는지, 혹은 완전히 새로운 번호군으로 교체되었는지를 한눈에 파악할 수 있습니다. 이상 감지 대시보드(/anomaly-detection)에서 관심 있는 극단 회차를 찾은 뒤 당첨번호 조회(/search)로 이동해 전후 회차의 흐름 매트릭스까지 이어서 탐색해 보시기 바랍니다.',
        ],
        bullets: [
          '이월수(Carry-over): 직전 회차 본번호 6개 중 이번 회차에 그대로 재출현한 번호로, 6/45 이론 기대값은 회차당 약 0.80개입니다.',
          '보너스 이월(Bonus Carry-over): 직전 회차 보너스 번호 1개가 다음 회차 당첨 본번호로 출현한 경우를 별도로 표시합니다.',
          '이웃수(Neighbors, +/-1): 직전 회차 당첨번호 n에 대해 n - 1 또는 n + 1에 해당하는 인접 번호의 출현 개수와 위치를 추적합니다.',
          '회차 간 흐름 매트릭스: 연속 회차 사이에서 이월수, 보너스 이월, 이웃수, 신규 출현 번호의 비중을 시각적으로 비교해 번호 이동 맥락을 입체적으로 점검할 수 있습니다.',
        ],
      },
    ],
    relatedSlugs: [
      'ultra-anomaly-regime',
      'quant-metrics',
      'lotto-probability',
      'backtest-methodology',
    ],
  },
  {
    slug: 'lounge-guide',
    routePath: '/guide/lounge-guide',
    category: 'guides',
    categoryLabel: '데이터 분석 가이드',
    title: '로또 토론방 & AI 사회자 이용 가이드',
    subtitle:
      '5개 주제별 실시간 토론방, #번호 칩·6개 조합 공유 카드, 매일 23시 일일 요약 및 토요일 18시 종합 브리핑, 14일 자동 삭제 정책과 커뮤니티 이용 수칙을 안내합니다.',
    description:
      'Hactto 실시간 로또 토론방(/lounge)의 5개 주제방 구성, #번호 자동 볼 칩과 6개 조합 공유 카드, 고유 참여자 기준 결정론적 번호 집계 및 AI 사회자 브리핑, 14일 메시지 자동 파기 정책을 상세히 설명합니다.',
    readingTimeMinutes: 5,
    updatedAt: '2026-12-16',
    keywords: [
      '로또 토론방',
      '실시간 로또 채팅',
      'AI 사회자 브리핑',
      '로또 번호 토론',
      '이월수 토론',
      'Hactto',
    ],
    sections: [
      {
        id: 'five-topic-rooms',
        heading: '1. 5개 주제별 실시간 토론방 안내',
        paragraphs: [
          'Hactto 로또 토론방(/lounge)은 모든 이용자가 관심 있는 통계 테마에 맞춰 깊이 있는 의견을 나눌 수 있도록 5개의 기본 주제방으로 운영됩니다. 비로그인 방문자도 실시간 대화와 AI 요약 브리핑을 자유롭게 열람할 수 있으며, 로그인한 회원은 즉시 메시지와 번호 조합을 작성해 토론에 참여할 수 있습니다.',
        ],
        bullets: [
          '이월수 토론방: 직전 회차 당첨번호 및 보너스볼의 재출현(이월수)과 인접 번호(이웃수) 흐름을 집중 논의합니다.',
          '열번호·냉번호 토론방: 최근 다출현 과열 번호(HOT)와 장기 미출현 번호(COLD)의 균형과 반등 여부를 토론합니다.',
          '구간·끝수·합계 토론방: 6개 번호 총합, 10번대 구간 분포, 끝수 패턴, 홀짝·고저 비율 등 퀀트 지표를 공유합니다.',
          '알고리즘 조합 토론방: Hactto AI 알고리즘 추천 결과와 개인 필터링 전략, 백테스트 해석을 교류합니다.',
          '자유 라운지: 추첨 전 기대감, 회차별 소감, 가벼운 로또 이야기를 자유롭게 나누는 열린 공간입니다.',
        ],
      },
      {
        id: 'number-chips-and-cards',
        heading: '2. #번호 칩 자동 변환 및 6개 조합 공유 카드',
        paragraphs: [
          '채팅 입력창에서 #1부터 #45 사이의 숫자를 입력하면(예: "이번 주는 #7 이랑 #23 이월수 눈여겨보고 있어요") 메시지 전송 시 동행복권 공식 색상 규칙(노랑·파랑·빨강·회색·초록)이 적용된 로또 볼 칩으로 자동 변환되어 가독성 높게 표시됩니다.',
          '또한 입력창의 조합 공유 기능을 이용하면 직접 선택한 6개 번호와 간단한 메모를 전용 로또 조합 카드 형태로 전송할 수 있어, 다른 참여자들과 조합의 구간 분포와 총합 밸런스를 직관적으로 비교할 수 있습니다.',
        ],
      },
      {
        id: 'ai-moderator-briefing',
        heading:
          '3. 매일 밤 23시 일일 요약 & 토요일 18시 회차별 종합 브리핑 (결정론적 번호 집계)',
        paragraphs: [
          '하루 종일 오간 대화를 놓쳤더라도 걱정할 필요가 없습니다. Hactto AI 사회자가 매일 밤 23시(KST) 각 주제방의 핵심 논점을 정리한 일일 요약을 발행하며, 추첨 직전인 매주 토요일 18시(KST)에는 전체 주제방의 한 주간 흐름을 아우르는 회차별 종합 브리핑을 제공합니다.',
          '특히 최다 언급 번호 순위는 LLM의 추측이 아닌 서버의 결정론적(Deterministic) 집계 엔진이 계산합니다. 동일한 사용자가 같은 번호를 반복 도배해도 왜곡되지 않도록 "고유 참여자 수(Unique Users)" 기준으로 집계하며, 토요일 추첨 종료 후에는 실제 당첨번호와 토론 언급 번호를 비교하는 회고 리포트도 함께 확인할 수 있습니다.',
        ],
        bullets: [
          '매일 23:00 방별 AI 요약: 당일 활성화된 주제방의 핵심 의견, 분위기 노트, 최다 언급 번호를 요약합니다.',
          '매주 토요일 18:00 회차 종합 브리핑: 전체 방의 주간 논의를 종합하여 추첨 전 최종 브리핑을 발행합니다.',
          '고유 참여자 기준 결정론적 집계: #번호 태그 및 조합 공유 카드 내 번호를 유저당 중복 없이 공정하게 카운트합니다.',
        ],
      },
      {
        id: 'retention-and-etiquette',
        heading: '4. 14일 메시지 자동 삭제(Purge) 정책 및 커뮤니티 에티켓',
        paragraphs: [
          '실시간 토론방의 쾌적한 속도와 개인정보 최소 보관 원칙을 위해 일반 채팅 메시지는 작성일로부터 14일이 지나면 자동으로 영구 삭제(Purge)됩니다. 단, 매일 밤 생성된 AI 요약과 토요일 회차별 종합 브리핑은 아카이브에 보존되어 지나간 회차의 토론 흐름도 언제든 다시 열람할 수 있습니다.',
          '건전한 토론 문화를 위해 유료 픽 판매, 외부 오픈채팅방·텔레그램 유도, 허위 당첨 보장 홍보, 욕설·비방, 개인정보 노출 행위는 엄격히 금지되며, 신고 접수 시 전후 문맥 검토를 거쳐 메시지 블라인드·삭제 및 채팅 금지(MUTE) 또는 라운지 차단(BAN) 조치가 적용됩니다.',
          '로또 6/45 추첨은 매 회차 물리적으로 독립된 시행입니다. 토론방에서 공유되는 모든 의견, 언급 번호 순위, AI 사회자 브리핑은 건전한 데이터 탐색과 소통을 위한 참고 자료일 뿐이며, 어떠한 경우에도 당첨을 보장하지 않습니다.',
        ],
      },
    ],
    relatedSlugs: ['about', 'faq', 'quant-metrics', 'lotto-probability'],
  },
  {
    slug: 'about',
    routePath: '/about',
    category: 'platform',
    categoryLabel: '플랫폼 소개',
    title: 'Hactto 소개 — 데이터 기반 로또 6/45 통계·퀀트 분석 플랫폼',
    subtitle:
      'Hactto의 개발 목적, 핵심 기능 구성, 데이터 처리 투명성, 그리고 책임 있는 서비스 운영 원칙을 안내합니다.',
    description:
      'AI 기반 로또 6/45 데이터 분석 플랫폼 Hactto의 서비스 개요, 14종 통계 알고리즘, 퀀트 대시보드, 3D 추첨 시뮬레이터, 커뮤니티 및 운영자 정보를 소개합니다.',
    readingTimeMinutes: 6,
    updatedAt: '2026-12-16',
    keywords: [
      'Hactto 소개',
      '핵또',
      '로또 데이터 분석 플랫폼',
      '로또 통계 사이트',
      '실시간 로또 토론방',
    ],
    sections: [
      {
        id: 'mission',
        heading: '1. Hactto가 해결하려는 문제',
        paragraphs: [
          '국내 로또 관련 웹사이트의 상당수는 근거 없는 당첨 보장 문구, 불투명한 유료 번호 판매, 자극적인 팝업 광고로 사용자 신뢰를 훼손해 왔습니다. Hactto(핵또)는 이러한 불투명한 관행에서 벗어나, 누구나 공개된 역대 당첨 데이터를 직접 탐색하고 수식과 원리가 명확한 통계 도구를 활용할 수 있도록 설계된 데이터 분석 플랫폼입니다.',
          'Hactto는 당첨을 보장하지 않습니다. 대신 조합론, 빈도 통계, 가중치 모델, 기하학 좌표 분석, 시각화 차트를 한곳에 통합하여 투명하고 즐거운 데이터 탐색 경험을 제공합니다.',
        ],
      },
      {
        id: 'core-features',
        heading: '2. 주요 서비스 구성',
        paragraphs: [
          'Hactto는 단순 번호 생성기를 넘어 탐색·생성·검증·기록·공유의 전 과정을 하나의 워크스페이스로 연결합니다.',
        ],
        bullets: [
          '알고리즘 기반 번호 생성(/generate): 밸런스·빈도·가중치 3대 계열 14종 모델과 사용자 커스텀 필터를 제공합니다.',
          '개인 조합 퀀트 분석(/analyze): 사용자가 입력하거나 QR 스캔한 번호의 AC값, 총합, 홀짝, 소수, 역대 당첨 시뮬레이션 결과를 즉시 계산합니다.',
          '통계·차트·명당 지도(/stats, /analysis-charts, /locations): 회차별 당첨 이력, 번호별 출현 추이, 전국 배출점 분포를 인터랙티브 차트로 제공합니다.',
          '실시간 로또 토론방 & AI 사회자(/lounge): 5개 주제방 실시간 채팅, #번호 칩·조합 공유 카드, 매일 23시 AI 요약 및 토요일 18시 종합 브리핑을 제공합니다.',
          '3D 추첨 시뮬레이터 및 미니게임(/draw, /minigame): 물리 기반 3D 추첨 체험과 로또 통계 퀴즈 등 건전한 참여형 콘텐츠를 운영합니다.',
          '커뮤니티 및 당첨인증 게시판(/board): 자유 토론, 분석 노하우 공유, QR 기반 공식 당첨인증 및 온라인 구매 공유 공간을 제공합니다.',
        ],
      },
      {
        id: 'chat-lounge-ai-moderator',
        heading: '3. 실시간 로또 토론방 & AI 사회자',
        paragraphs: [
          'Hactto는 정적인 통계 조회를 넘어, 매 회차 추첨을 기다리는 사용자들이 실시간으로 데이터 관점을 교류할 수 있는 「실시간 로또 토론방(/lounge)」을 운영합니다. 이월수, 열번호·냉번호, 구간·끝수·합계, 알고리즘 조합, 자유 라운지 등 5개 주제별 채팅방에서 #번호 태그와 6개 조합 카드로 의견을 나눌 수 있습니다.',
          'AI 사회자는 매일 밤 23시 각 방의 핵심 토론 내용을 요약하고, 매주 토요일 추첨 직전인 18시에는 전체 방의 한 주간 논의를 종합한 회차별 브리핑을 발행합니다. 언급 번호 통계는 고유 참여자 기준으로 결정론적 집계되며, 모든 토론 요약은 건전한 참고 자료로 투명하게 제공됩니다.',
        ],
        bullets: [
          '5개 주제방: 이월수 · 열번호·냉번호 · 구간·끝수·합계 · 알고리즘 조합 · 자유 라운지',
          '매일 23:00 방별 AI 요약: 당일 토론 핵심 논점과 고유 참여자 기준 최다 언급 번호 정리',
          '매주 토요일 18:00 회차별 종합 브리핑: 추첨 직전 전체 토론 흐름 요약 및 추첨 후 당첨번호 회고 비교',
        ],
      },
      {
        id: 'operator-info',
        heading: '4. 운영자 정보 및 책임 있는 이용 원칙',
        paragraphs: [
          'Hactto는 만 19세 이상 성인의 건전한 여가 및 데이터 분석 학습을 지향하며, 과도한 복권 구매를 권장하지 않습니다. 서비스 이용 중 문의나 환불, 개인정보 관련 요청은 고객지원 페이지(/support) 또는 공식 이메일(hactto95@gmail.com)을 통해 신속히 응대합니다.',
        ],
        bullets: [
          '상호명: 핵또 (Hactto) | 대표자명: 김수완 | 사업자등록번호: 519-18-02415',
          '사업장 소재지: 서울특별시 마포구 와우산로 105, 5층 261A호(서교동)',
          '고객센터: 070-8110-8128 | 이메일: hactto95@gmail.com',
        ],
      },
    ],
    relatedSlugs: ['lounge-guide', 'faq', 'quant-metrics', 'lotto-probability'],
  },
  {
    slug: 'faq',
    routePath: '/faq',
    category: 'platform',
    categoryLabel: '자주 묻는 질문',
    title: 'Hactto 자주 묻는 질문 (FAQ)',
    subtitle:
      '알고리즘 정확도, 무료/구독 혜택, 당첨인증 방식, 개인정보 보호, 환불 규정 등 핵심 질문을 정리했습니다.',
    description:
      'Hactto 이용자들이 가장 자주 묻는 질문 12가지(알고리즘 원리, 무료 이용 범위, 연간 구독 광고 제거, QR 및 온라인 당첨인증, 환불 정책)에 대한 공식 답변입니다.',
    readingTimeMinutes: 7,
    updatedAt: '2026-12-16',
    keywords: [
      'Hactto FAQ',
      '핵또 자주 묻는 질문',
      '로또 당첨인증 방법',
      '로또 토론방 이용 방법',
      'Hactto 구독 환불',
    ],
    sections: [
      {
        id: 'faq-algorithms',
        heading: '1. 알고리즘 및 분석 데이터 관련 질문',
        paragraphs: [
          'Q1. Hactto 알고리즘으로 생성한 번호는 실제 당첨 확률이 더 높나요? 아니요. 로또 6/45는 매 회차 독립시행이므로 모든 6개 조합의 수학적 당첨 확률은 1/8,145,060으로 동일합니다. Hactto 알고리즘은 역대 당첨 데이터의 분포 특성(총합, 홀짝, 빈도, 가중치)을 기반으로 편향이 적은 조합을 체계적으로 탐색하도록 돕는 통계 도구입니다.',
          'Q2. 최신 회차 당첨 데이터는 언제 반영되나요? 매주 토요일 공식 추첨 발표 직후 자동 파이프라인이 당첨 번호, 보너스 번호, 등수별 당첨금, 1·2등 배출점 데이터를 수집하여 모든 통계 및 백테스트 지표에 반영합니다.',
          'Q3. 14종 알고리즘 중 어떤 모델을 선택하는 것이 좋나요? 단일 정답 모델은 없습니다. 총합·홀짝의 안정적 분포를 선호하면 밸런스 계열을, 최근 출현 추세나 미출현 번호를 참고하려면 가중치 계열을, 동반 출현 패턴을 보고 싶다면 페어/트리플 계열을 비교해 활용하시는 것을 권장합니다.',
        ],
      },
      {
        id: 'faq-account-billing',
        heading: '2. 무료 이용, 구독 및 광고 정책 관련 질문',
        paragraphs: [
          'Q4. 회원가입 없이도 이용할 수 있는 기능이 있나요? 네. 알고리즘 백서, 퀀트 지표 가이드, 회차별 당첨 번호 조회, 기본 통계 및 차트, 명당 지도 등 핵심 정보 페이지는 로그인 없이 누구나 열람할 수 있습니다.',
          'Q5. 연간 구독 회원은 광고가 제거되나요? 정식 결제 오픈 이후 연간 구독 회원에게는 디스플레이 광고 제거 혜택이 적용됩니다. 단, 현재 진행 중인 무료 결제 체험 기간 중에는 연간 구독 시에도 서비스 내 광고가 정상 표출됩니다.',
          'Q6. 결제 후 환불은 어떻게 진행되나요? 전자상거래법 및 Hactto 환불 규정(/refund)에 따라 미사용 기간 및 이용 내역을 기준으로 투명하게 환불을 처리합니다. 고객지원(/support)의 환불 문의 메뉴 또는 공식 이메일로 접수하실 수 있습니다.',
        ],
      },
      {
        id: 'faq-winning-board',
        heading: '3. 당첨인증 게시판 및 개인정보 보호 관련 질문',
        paragraphs: [
          'Q7. 종이 복권 외에 동행복권 온라인 구매 내역도 당첨 게시판에 올릴 수 있나요? 네. 종이 복권은 우측 상단 QR 코드와 OCR을 통해 공식 QR 인증 배지가 부여되며, QR이 없는 온라인 구매 내역 캡처는 텍스트 OCR 보조 판독을 통해 온라인 구매 공유(비공식) 배지로 구분 등록할 수 있습니다.',
          'Q8. 당첨 복권 사진을 올릴 때 개인정보나 미당첨 번호가 노출되지 않나요? Hactto 서버는 이미지 분석 과정에서 당첨 회차와 당첨된 번호 라인만 선명하게 남기고, 나머지 배경과 식별 정보 영역은 자동으로 강력한 블러 처리를 적용한 뒤 저장합니다.',
          'Q9. 회원 탈퇴 및 계정 복구는 어떻게 하나요? 프로필 설정에서 언제든 탈퇴를 요청할 수 있으며, 개인정보처리방침(/privacy)에 명시된 법정 보관 기간 외의 데이터는 안전하게 파기됩니다.',
        ],
      },
      {
        id: 'faq-chat-lounge',
        heading: '4. 실시간 로또 토론방 및 AI 사회자 관련 질문',
        paragraphs: [
          'Q10. 로또 토론방은 비로그인 상태에서도 이용할 수 있나요? 네. 로그인하지 않은 방문자도 5개 주제별 실시간 토론방의 대화 내용과 AI 사회자 요약·종합 브리핑을 읽기 전용으로 자유롭게 열람할 수 있습니다. 다만 메시지 전송, 6개 조합 카드 공유, 부적절한 메시지 신고 기능은 로그인한 회원에게만 제공됩니다.',
          'Q11. AI 사회자 요약의 최다 언급 번호 순위는 어떻게 계산되나요? AI가 임의로 번호를 추측하지 않고, 서버의 결정론적 집계 엔진이 채팅 메시지의 #번호 태그와 조합 공유 카드에서 번호를 추출해 "고유 참여자 수(Unique Users)" 기준으로 공정하게 카운트합니다. 한 사용자가 같은 번호를 여러 번 도배해도 1명으로만 집계됩니다.',
          'Q12. 토론방 채팅 메시지는 얼마나 보관되나요? 쾌적한 서비스 운영과 개인정보 최소 보관 원칙에 따라 일반 채팅 메시지는 작성 후 14일이 지나면 자동으로 영구 삭제(Purge)됩니다. 반면 매일 밤 23시 AI 요약과 매주 토요일 18시 회차별 종합 브리핑은 아카이브에 보관되어 과거 회차 기록도 언제든 다시 확인할 수 있습니다.',
        ],
      },
    ],
    relatedSlugs: [
      'lounge-guide',
      'about',
      'quant-metrics',
      'lotto-probability',
    ],
  },
];

export function getEditorialBySlug(slug: string): EditorialArticle | undefined {
  return EDITORIAL_ARTICLES.find((item) => item.slug === slug);
}

export function getEditorialsByCategory(
  category: EditorialCategory,
): EditorialArticle[] {
  return EDITORIAL_ARTICLES.filter((item) => item.category === category);
}
