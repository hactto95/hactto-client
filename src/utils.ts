export const API_BASE_URL =
  import.meta.env?.VITE_API_URL || 'http://localhost:3000/hactto/v1';

export const ALGORITHM_NAMES: Record<string, string> = {
  MIN_COUNT: '자리별 냉번호',
  TOTAL_MIN_COUNT: '전체 냉번호',
  MAX_COUNT: '자리별 열번호',
  TOTAL_MAX_COUNT: '전체 열번호',
  MUTUAL_INFORMATION_PREMIUM: '핵또 상호정보(Chow-Liu) 연결 트리 알고리즘',
  BAYESIAN_PREMIUM: '핵또 베이지안 디리클레 연쇄 추론 알고리즘',
  GRAPH_NETWORK_PREMIUM: '핵또 네트워크 중심성(PageRank) 클리크 알고리즘',
  SPECTRAL_PREMIUM: '핵또 스펙트럴 고유값 분해(PCA) 군집 알고리즘',
  EVOLUTIONARY_PREMIUM: '핵또 다목적 진화·담금질(GA-SA) 최적화 알고리즘',
  MCMC_PREMIUM: '핵또 MCMC 해밀토니안 에너지 샘플링 알고리즘',
  ENSEMBLE_PREMIUM: '핵또 마스터 앙상블(Borda-MCMC) 통합 알고리즘',
  ANOMALY_REGIME_ULTRA_PREMIUM:
    '핵또 이상 감지 상태 적응형(Anomaly Regime) 알고리즘',
  TEMPORAL_RESONANCE_ULTRA_PREMIUM:
    '핵또 시계열 위상·이월 공명(Temporal Resonance) 알고리즘',
};

export const PREMIUM_METRIC_LABELS: Record<
  string,
  { label: string; unit?: string; description: string; guide: string }
> = {
  totalMutualInfo: {
    label: '총 상호정보량 (MI)',
    unit: 'bits',
    description:
      '선택된 6개 번호(15개 쌍)가 서로 공유하는 통계적 정보량(Mutual Information)의 총합입니다.',
    guide:
      '수치가 클수록 과거 이력에서 번호 간 통계적 의존성이 강한 조합입니다.',
  },
  treeEdgeLift: {
    label: '트리 간선 평균 Lift',
    unit: 'x',
    description:
      'Chow-Liu 최대 정보 신장 트리에서 선택된 6개 번호를 잇는 간선들의 평균 동반출현 배율(Lift)입니다.',
    guide: '1.0x보다 클수록 우연 이상의 동반출현 경향이 강합니다.',
  },
  constraintScore: {
    label: '구조 균형 적합도',
    unit: '점',
    description:
      '총합 황금 구간(100~175), AC 복잡도(7 이상), 홀짝 비율(2:4~4:2), 번호대 분산 기준 충족도입니다.',
    guide: '100점에 가까울수록 역대 당첨 번호의 구조적 균형에 부합합니다.',
  },
  posteriorLogProb: {
    label: '사후 로그우도 지수',
    unit: '',
    description:
      '시간 감쇠 베이지안 사후분포에서 6개 번호가 연쇄 샘플링된 조건부 로그 확률의 크기입니다.',
    guide:
      '값이 작을수록(0에 가까울수록) 사후 결합확률이 높게 수렴한 조합입니다.',
  },
  avgConditionalLift: {
    label: '조건부 결합 Lift',
    unit: 'x',
    description:
      '앞선 번호가 선택된 조건에서 다음 번호가 함께 출현할 조건부 결합 배율(Lift)의 평균입니다.',
    guide: '1.0x보다 클수록 번호 간 양(+)의 연쇄 시너지가 큽니다.',
  },
  dirichletConcentration: {
    label: '디리클레 집중도 (α)',
    unit: '',
    description:
      '디리클레 사전분포와 시간 감쇠 누적 관측치가 결합된 사후분포의 집중도 파라미터(α)입니다.',
    guide:
      '수치가 클수록 최근 유효 데이터가 충분히 반영되어 분포 추정이 안정적입니다.',
  },
  pageRankMass: {
    label: 'PageRank 중심성 질량',
    unit: '%',
    description:
      '45개 번호 동반출현 네트워크에서 선택된 6개 번호가 차지하는 Personalized PageRank 중심성 비중입니다.',
    guide: '무작위 평균(13.3%)보다 높을수록 네트워크 허브 번호 비중이 큽니다.',
  },
  cliqueDensity: {
    label: '6-클리크 응집 에너지',
    unit: '',
    description:
      '6개 번호가 이루는 완전 부분그래프(6-클리크) 내부의 PageRank·PMI·Lift 결합 밀도 점수입니다.',
    guide: '수치가 클수록 6개 번호 전체가 서로 촘촘히 연결된 군집입니다.',
  },
  avgPairLift: {
    label: '쌍별 평균 동반 Lift',
    unit: 'x',
    description:
      '조합 내 15개 번호 쌍 각각의 동반출현 배율(Lift)을 평균한 값입니다.',
    guide: '1.0x보다 클수록 과거 회차에서 서로 자주 함께 등장한 쌍이 많습니다.',
  },
  explainedVariance: {
    label: '고유공간 설명 분산비',
    unit: '%',
    description:
      '45×45 파이(φ) 상관행렬을 야코비 고유분해했을 때 상위 6개 주성분이 설명하는 분산 비율입니다.',
    guide: '비율이 높을수록 상위 주성분 축이 전체 상관 구조를 잘 대변합니다.',
  },
  spectralGap: {
    label: '스펙트럴 고유간격 (Δλ)',
    unit: '',
    description:
      '제1고유값과 제2고유값의 차이(Δλ)로, 상관 그래프의 주된 군집 분리도를 나타냅니다.',
    guide: '수치가 클수록 번호 간 군집 경계가 뚜렷하게 구분됩니다.',
  },
  clusterCohesion: {
    label: '직교 군집 응집도',
    unit: '',
    description:
      '상위 6개 고유벡터 공간에서 k-means++로 나눈 6개 직교 군집 대표 번호들의 레버리지·PMI 점수입니다.',
    guide:
      '수치가 클수록 각 군집의 핵심 대표 번호가 조화롭게 선택된 조합입니다.',
  },
  bestFitness: {
    label: '최종 진화 적합도',
    unit: '',
    description:
      '유전 알고리즘(GA)과 시뮬레이티드 어닐링(SA)이 세대를 거듭해 도달한 최우수 개체의 다목적 적합도입니다.',
    guide:
      '수치가 클수록 연결강도와 구조 균형을 동시에 높게 달성한 조합입니다.',
  },
  finalTemperature: {
    label: '담금질 종단 온도',
    unit: 'T',
    description:
      '시뮬레이티드 어닐링(SA) 냉각 스케줄 종료 시점의 최종 온도(T)입니다.',
    guide: '0에 가까울수록 탐색이 안정적인 국소 최적해에 수렴했음을 뜻합니다.',
  },
  generationGain: {
    label: '세대 진화 이득',
    unit: '',
    description:
      '초기 무작위 세대의 최우수 조합 대비 최종 진화·담금질 단계에서 향상된 적합도 증가량입니다.',
    guide:
      '양(+)의 수치가 클수록 세대 진화를 통해 조합 품질이 크게 개선되었습니다.',
  },
  hamiltonianEnergy: {
    label: '해밀토니안 에너지 E(S)',
    unit: '',
    description:
      '통계물리 볼츠만 분포에서 정의된 조합의 에너지(−쌍 PMI − 3수 시너지 + 구조 페널티)입니다.',
    guide:
      '값이 낮을수록(음수가 클수록) 연결성이 강하고 안정적인 저에너지 상태입니다.',
  },
  avgPmi: {
    label: '평균 상호정보량 (PMI)',
    unit: '',
    description:
      '선택된 6개 번호(15개 쌍)의 과거 시간감쇠 동반출현 점별 상호정보량(PMI) 평균입니다.',
    guide: '0보다 클수록 우연 기대치 대비 함께 등장한 빈도가 높은 조합입니다.',
  },
  avgLift: {
    label: '평균 동반출현 Lift',
    unit: 'x',
    description:
      '15개 번호 쌍의 독립 출현 확률 대비 실제 과거 동반출현 배율(Lift) 평균입니다.',
    guide: '1.00x보다 클수록 양(+)의 동반출현 시너지가 존재합니다.',
  },
  avgPhi: {
    label: '평균 파이 상관계수 (φ)',
    unit: '',
    description:
      '2×2 분할표 기반 번호 쌍 간 이진 상관계수(Phi Coefficient)의 평균값입니다.',
    guide:
      '양(+)의 값일수록 두 번호가 같은 회차에 동반 출현하는 경향이 큽니다.',
  },
  totalMi: {
    label: '총 상호정보량 (MI)',
    unit: 'bits',
    description:
      '15개 번호 쌍이 공유하는 섀넌 상호정보량(Mutual Information)의 총합입니다.',
    guide: '수치가 클수록 과거 당첨 이력상 번호 간 정보 결합도가 높습니다.',
  },
  tripletSupport: {
    label: '3수 삼중항 지지도',
    unit: '%',
    description:
      '조합 내 20개 3수 묶음(Triplet)이 과거 회차에서 시간감쇠 가중치 기준으로 동반 출현한 누적 지지도입니다.',
    guide: '수치가 높을수록 3개 번호가 함께 등장했던 이력이 풍부합니다.',
  },
  bayesianLogScore: {
    label: '베이지안 사후 로그점수',
    unit: '',
    description:
      '개별 번호의 시간감쇠 주변확률과 쌍별 PMI를 결합한 베이지안 로그 우도 점수입니다.',
    guide: '0에 가까울수록(덜 음수일수록) 사후 결합확률이 높은 조합입니다.',
  },
  graphDensity: {
    label: '시너지 그래프 밀도',
    unit: '%',
    description:
      '15개 번호 쌍 중 동반출현 Lift가 1.05x 이상인 유의미한 연결 간선(Edge)의 비율입니다.',
    guide: '비율이 높을수록 조합 전체가 촘촘한 시너지 네트워크를 이룹니다.',
  },
  sumZScore: {
    label: '합계 Z-Score',
    unit: 'σ',
    description:
      '역대 당첨번호 평균 합계(138, 표준편차 31) 대비 현재 조합 합계의 표준화 편차입니다.',
    guide: '-1.0σ ~ +1.0σ 구간일수록 역대 당첨번호의 중심 분포에 가깝습니다.',
  },
  acceptanceRate: {
    label: 'MCMC 전이 수락률',
    unit: '%',
    description:
      '메트로폴리스-헤이스팅스 마르코프 체인 탐색 중 제안된 번호 교체가 수락된 비율입니다.',
    guide:
      '20%~50% 구간에 가까울수록 편향 없이 탐색 공간을 고르게 탐색한 것입니다.',
  },
  tripletSynergy: {
    label: '3수 결합 시너지',
    unit: '',
    description:
      '6개 번호 안에 포함된 20개 3수 조합(Triplet)의 시간감쇠 동시 출현 보너스 총합입니다.',
    guide: '수치가 클수록 3개 번호가 함께 등장한 이력이 풍부한 조합입니다.',
  },
  consensusScore: {
    label: '보르다 합의 점수',
    unit: '',
    description:
      '6대 프리미엄 수학 모델의 출력을 보르다 카운트로 통합한 합의 사전분포에서 얻은 결합 점수입니다.',
    guide:
      '수치가 클수록 여러 수학 모델의 합의와 내부 연결성이 강하게 일치합니다.',
  },
  ensembleAgreement: {
    label: '6대 모델 합의 일치율',
    unit: '%',
    description:
      '최종 6개 번호가 개별 6대 프리미엄 수학 모델의 추천 번호와 일치하는 비율입니다.',
    guide:
      '비율이 높을수록 독립된 6개 수학 모델이 공통으로 지목한 번호가 많습니다.',
  },
  refinedEnergy: {
    label: '2차 정제 에너지',
    unit: '',
    description:
      '6대 모델 합의 사전분포를 기반으로 2차 MCMC 정제를 거친 최종 해밀토니안 에너지입니다.',
    guide:
      '값이 낮을수록(음수가 클수록) 합의도와 내부 연결성이 모두 우수한 상태입니다.',
  },
  // U · PREMIUM (이상 감지 상태 적응형) 지표
  regimeCode: {
    label: '국면 판별 코드',
    unit: '',
    description:
      '마르코프 전이와 이변 미출현 갭 위험률(Hazard)을 종합해 판별한 현재 회차 국면입니다. (0: 정상 회귀, 1: 균형 주의, 2: 이변 경계)',
    guide:
      '국면에 따라 7종 이상 패턴 소프트 페널티 강도가 자동 조절됩니다. (통계 탐색 참고 지표)',
  },
  currentAnomalyGap: {
    label: '이변 미출현 경과 갭',
    unit: '회',
    description:
      '직전 공식 이상(Anomaly) 회차 이후 정상 회차가 연속된 경과 회차 수입니다.',
    guide:
      '갭이 길어질수록 과거 이력 기준 이변 위험률(Hazard) 구간이 상위 구간으로 이동합니다.',
  },
  anomalyHazardRate: {
    label: '현재 구간 이변 위험률',
    unit: '%',
    description:
      '현재 이변 미출현 갭 구간에서 역대 다음 회차가 이상 회차로 관측된 조건부 경험 비율입니다.',
    guide: '전체 기준율 대비 높을수록 경계 패턴 가중치를 유연하게 반영합니다.',
  },
  markovAnomalyProb: {
    label: '마르코프 전이 확률',
    unit: '%',
    description:
      '직전 회차 상태(정상 또는 이변)에서 다음 회차가 이변 상태로 전이된 과거 경험 비율입니다.',
    guide: '국면 판별 시 Hazard 위험률과 함께 보조 참고 신호로 활용됩니다.',
  },
  candidateCompositeZ: {
    label: '조합 복합 Z-Score',
    unit: 'σ',
    description:
      '합계·고저·홀짝·구간 집중도(HHI)·AC 4개 직교 그룹의 표준화 편차를 통합한 조합 이상도입니다.',
    guide:
      '정상 회귀 국면에서는 1.2σ 이하의 안정 분포 중심을, 이변 경계 국면에서는 1.1~1.9σ 경계 영역을 탐색합니다.',
  },
  softPenaltyMultiplier: {
    label: '소프트 레짐 적합 가중',
    unit: '%',
    description:
      '7종 이상 태그를 하드 배제하지 않고 연속 지수 감쇠(exp)로 환산한 현재 국면 적합도 비율입니다.',
    guide:
      '100%에 가까울수록 현재 판별된 국면의 목표 분포 특성에 잘 부합하는 조합입니다.',
  },
  // U · PREMIUM (시계열 위상·이월 공명형) 지표
  avgOverdueRatio: {
    label: '평균 생존 임계 비율',
    unit: 'x',
    description:
      '선택된 6개 번호 각각의 현재 미출현 경과 회차를 역대 평균 출현 주기로 나눈 생존분석(Hazard) 비율 평균입니다.',
    guide:
      '1.0x 이상이면 역대 평균 출현 주기 이상 미출현 압력이 누적된 번호 비중이 높습니다.',
  },
  ewmaMomentumScore: {
    label: '다중 시간창 모멘텀',
    unit: '점',
    description:
      '최근 5·15·50회 지수가중 이동평균(EWMA)을 고정 가중치(0.5/0.3/0.2)로 결합한 출현 흐름 점수입니다.',
    guide: '단기 급등과 중·장기 추세의 균형이 좋을수록 높은 점수를 기록합니다.',
  },
  carryoverCount: {
    label: '직전 회차 이월수',
    unit: '개',
    description:
      '직전 당첨번호 6개 중 이번 조합에 연속 이월(Carryover) 반영된 번호 개수입니다.',
    guide:
      '역대 로또 이월수 빈도가 가장 높은 0~2개 구간을 소프트하게 유지합니다.',
  },
  neighborCount: {
    label: '직전 회차 이웃수 (±1)',
    unit: '개',
    description:
      '직전 당첨번호와 ±1 차이를 이루는 인접 번호(이웃수)가 조합에 포함된 개수입니다.',
    guide: '이월수와 함께 직전 회차→다음 회차 연속 파동 전이를 반영합니다.',
  },
  phaseResonanceScore: {
    label: '시계열 위상 공명도',
    unit: '점',
    description:
      '최근 120회차 출현 시계열에서 번호별 주요 래그(2~15회) 자기상관 주기성이 현재 회차와 맞물린 공명 점수입니다.',
    guide:
      '수치가 높을수록 과거 주기적 출현 위상과 일치하는 번호가 많이 포함되었습니다.',
  },
};

export type AlgorithmTier = 'STANDARD' | 'PREMIUM' | 'ULTRA_PREMIUM';

export const getAlgorithmTier = (
  algo?: string | { type?: string; tier?: string } | null,
): AlgorithmTier => {
  if (!algo) return 'STANDARD';
  if (typeof algo === 'string') {
    if (algo.endsWith('_ULTRA_PREMIUM')) return 'ULTRA_PREMIUM';
    if (algo.endsWith('_PREMIUM')) return 'PREMIUM';
    return 'STANDARD';
  }
  if (
    algo.tier === 'ULTRA_PREMIUM' ||
    Boolean(algo.type && algo.type.endsWith('_ULTRA_PREMIUM'))
  ) {
    return 'ULTRA_PREMIUM';
  }
  if (
    algo.tier === 'PREMIUM' ||
    Boolean(algo.type && algo.type.endsWith('_PREMIUM'))
  ) {
    return 'PREMIUM';
  }
  return 'STANDARD';
};

export const isUltraPremiumAlgorithm = (
  algo?: string | { type?: string; tier?: string } | null,
): boolean => getAlgorithmTier(algo) === 'ULTRA_PREMIUM';

export const isPremiumAlgorithm = (
  algo?: string | { type?: string; tier?: string } | null,
): boolean => getAlgorithmTier(algo) === 'PREMIUM';

export const isAnyPremiumAlgorithm = (
  algo?: string | { type?: string; tier?: string } | null,
): boolean => {
  const tier = getAlgorithmTier(algo);
  return tier === 'PREMIUM' || tier === 'ULTRA_PREMIUM';
};

export const parseAlgorithmName = (
  type: string | { type: string; name?: string },
): string => {
  if (!type) return '';
  if (typeof type === 'object') {
    return type.name || ALGORITHM_NAMES[type.type] || type.type;
  }
  const name = type;
  return ALGORITHM_NAMES[name] || name;
};

export const fetchAndCacheAlgorithms = async () => {
  try {
    const res = await fetch(`${API_BASE_URL}/algorithms`);
    if (res.ok) {
      const data = await res.json();
      const algorithms = data.data || data;
      algorithms.forEach((algo: { type: string; name?: string }) => {
        if (algo.type && algo.name) {
          ALGORITHM_NAMES[algo.type] = algo.name;
        }
      });
    }
  } catch (err) {
    console.error('Failed to fetch algorithm names for caching', err);
  }
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const getAlgorithmDescription = (type: any): string => {
  if (!type) return '';
  if (typeof type === 'object') {
    return type.description || getAlgorithmDescription(type.type);
  }
  const name = type;
  switch (name) {
    case 'MIN_COUNT':
      return '각 자리별 가장 적게 당첨된 번호를 오름차순으로 정렬한 결과입니다. (당첨 횟수가 0인 번호는 제외)';
    case 'TOTAL_MIN_COUNT':
      return '전체 당첨 번호 중 가장 적게 당첨된 번호입니다.';
    case 'MAX_COUNT':
      return '각 자리별 가장 많이 당첨된 번호를 오름차순으로 정렬한 결과입니다. (당첨 횟수가 0인 번호는 제외)';
    case 'TOTAL_MAX_COUNT':
      return '전체 당첨 번호 중 가장 많이 당첨된 번호입니다.';
    case 'MUTUAL_INFORMATION_PREMIUM':
      return '번호 쌍 간 상호정보량(MI)으로 최대 정보 신장 트리(Chow-Liu Tree)를 구축해 정보 결합도가 가장 높은 6수 서브트리를 추출하는 정보이론 알고리즘입니다.';
    case 'BAYESIAN_PREMIUM':
      return '시간 감쇠 디리클레-다항 사후분포와 조건부 결합확률 P(j|S)를 톰슨 샘플링으로 연쇄 갱신해 조건부 시너지가 높은 6수를 추론하는 베이지안 알고리즘입니다.';
    case 'GRAPH_NETWORK_PREMIUM':
      return '동반출현 가중 네트워크에서 Personalized PageRank 중심성과 최대가중 6-클리크(완전 부분그래프) 국소 탐색을 결합한 그래프 이론 알고리즘입니다.';
    case 'SPECTRAL_PREMIUM':
      return '45×45 파이(φ) 상관행렬을 야코비 고유분해해 상위 고유벡터 공간에서 6개 직교 군집을 분할하고 주성분 기여도가 높은 대표 번호를 추출하는 선형대수 알고리즘입니다.';
    case 'EVOLUTIONARY_PREMIUM':
      return '내부 연결강도와 구조적 균형(총합·AC·홀짝·구간 분산)을 동시에 최적화하는 유전 알고리즘(200개체)과 시뮬레이티드 어닐링 하이브리드 알고리즘입니다.';
    case 'MCMC_PREMIUM':
      return '2수 상호정보·3수 시너지·분포 제약을 결합한 해밀토니안 에너지 볼츠만 분포에서 메트로폴리스-헤이스팅스 마르코프 체인으로 저에너지 조합을 샘플링하는 통계물리 알고리즘입니다.';
    case 'ENSEMBLE_PREMIUM':
      return '6대 프리미엄 수학 모델의 출력 분포를 보르다 합의(Borda Consensus) 사전분포로 융합한 뒤 2차 MCMC 에너지 정제로 최종 조합을 도출하는 최상위 플래그십 알고리즘입니다.';
    case 'ANOMALY_REGIME_ULTRA_PREMIUM':
      return '7종 이상 패턴·복합 Z-Score·마르코프 전이·이변 갭 위험률(Hazard)로 현재 회차 국면을 판별해 소프트 페널티와 프리미엄 연결 모델을 동적 결합하는 구독자 전용 초고도화 탐색 알고리즘입니다.';
    case 'TEMPORAL_RESONANCE_ULTRA_PREMIUM':
      return '번호별 생존분석(Hazard) 출현 임계 압력, 다중 시간창 모멘텀(EWMA 5/15/50회), 이월수·이웃수 전이행렬, 주기성 공명을 단일 시간축으로 결합한 구독자 전용 초고도화 탐색 알고리즘입니다.';
    default:
      return '정의되지 않은 알고리즘입니다.';
  }
};

export const getBallStyle = (num: number) => {
  if (num <= 0)
    return {
      background: 'var(--bg-surface)',
      color: 'var(--text-dim)',
      border: '1.5px dashed var(--border-glass-strong)',
    };
  if (num <= 10)
    return {
      background:
        'linear-gradient(145deg, #fbbf24 0%, #f59e0b 55%, #d97706 100%)',
      color: '#ffffff',
      boxShadow:
        '0 4px 12px rgba(245, 158, 11, 0.28), inset 0 2px 3px rgba(255, 255, 255, 0.45)',
      textShadow: '0 1px 2px rgba(0, 0, 0, 0.2)',
    };
  if (num <= 20)
    return {
      background:
        'linear-gradient(145deg, #60a5fa 0%, #3182f6 55%, #1d4ed8 100%)',
      color: '#ffffff',
      boxShadow:
        '0 4px 12px rgba(49, 130, 246, 0.28), inset 0 2px 3px rgba(255, 255, 255, 0.4)',
      textShadow: '0 1px 2px rgba(0, 0, 0, 0.2)',
    };
  if (num <= 30)
    return {
      background:
        'linear-gradient(145deg, #fb7185 0%, #f43f5e 55%, #e11d48 100%)',
      color: '#ffffff',
      boxShadow:
        '0 4px 12px rgba(244, 63, 94, 0.28), inset 0 2px 3px rgba(255, 255, 255, 0.4)',
      textShadow: '0 1px 2px rgba(0, 0, 0, 0.2)',
    };
  if (num <= 40)
    return {
      background:
        'linear-gradient(145deg, #94a3b8 0%, #64748b 55%, #475569 100%)',
      color: '#ffffff',
      boxShadow:
        '0 4px 12px rgba(100, 116, 139, 0.25), inset 0 2px 3px rgba(255, 255, 255, 0.35)',
      textShadow: '0 1px 2px rgba(0, 0, 0, 0.2)',
    };
  return {
    background:
      'linear-gradient(145deg, #34d399 0%, #10b981 55%, #059669 100%)',
    color: '#ffffff',
    boxShadow:
      '0 4px 12px rgba(16, 185, 129, 0.28), inset 0 2px 3px rgba(255, 255, 255, 0.4)',
    textShadow: '0 1px 2px rgba(0, 0, 0, 0.2)',
  };
};

export const getTemperatureMeta = (status?: 'HOT' | 'WARM' | 'COLD') => {
  switch (status) {
    case 'HOT':
      return {
        label: '열번호 (HOT)',
        shortLabel: 'HOT',
        icon: '🔥',
        color: '#f43f5e',
        bg: 'rgba(244, 63, 94, 0.12)',
        border: 'rgba(244, 63, 94, 0.28)',
      };
    case 'WARM':
      return {
        label: '온번호 (WARM)',
        shortLabel: 'WARM',
        icon: '☀️',
        color: '#f59e0b',
        bg: 'rgba(245, 158, 11, 0.12)',
        border: 'rgba(245, 158, 11, 0.28)',
      };
    case 'COLD':
    default:
      return {
        label: '냉번호 (COLD)',
        shortLabel: 'COLD',
        icon: '❄️',
        color: '#3182f6',
        bg: 'rgba(49, 130, 246, 0.12)',
        border: 'rgba(49, 130, 246, 0.28)',
      };
  }
};
