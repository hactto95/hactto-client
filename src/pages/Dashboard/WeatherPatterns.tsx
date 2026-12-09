import { SEO } from '../../components/SEO';
import { WeatherPatternsPanel } from '../../components/WeatherPatternsPanel';

export function WeatherPatterns() {
  return (
    <div className="flex flex-col gap-6 pb-8 text-main">
      <SEO
        title="날씨 · 계절별 로또 패턴"
        description="기상청 추첨일 기상 관측 데이터와 역대 로또 당첨번호를 교차 분석한 날씨·계절별 최다/최소 출현 번호 및 구간 분포 인사이트."
        canonical="https://hactto.com/weather-patterns"
      />
      <WeatherPatternsPanel />
    </div>
  );
}

export default WeatherPatterns;
