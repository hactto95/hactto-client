import test from 'node:test';
import assert from 'node:assert/strict';
import type { WinningNumber } from '../src/types.ts';
import {
  ANOMALY_TAG_META,
  THEORETICAL_PARAMS,
  analyzeEpisodeAnomaly,
  buildAnomalyReport,
  wilsonConfidenceInterval,
} from '../src/utils/anomalyAnalysis.ts';

function makeEpisode(episode: number, numbers: number[]): WinningNumber {
  const main = numbers.slice(0, 6).sort((a, b) => a - b);
  const sum = main.reduce((acc, n) => acc + n, 0);
  const cnt0s = main.filter((n) => n <= 9).length;
  const cnt10s = main.filter((n) => n >= 10 && n <= 19).length;
  const cnt20s = main.filter((n) => n >= 20 && n <= 29).length;
  const cnt30s = main.filter((n) => n >= 30 && n <= 39).length;
  const cnt40s = main.filter((n) => n >= 40).length;
  const odd = main.filter((n) => n % 2 === 1).length;
  const even = 6 - odd;
  const low = main.filter((n) => n <= 22).length;
  const high = 6 - low;

  const diffs = new Set<number>();
  for (let i = 0; i < main.length; i += 1) {
    for (let j = i + 1; j < main.length; j += 1) {
      diffs.add(main[j] - main[i]);
    }
  }
  const ac = diffs.size - 5;

  const consecutive: number[][] = [];
  let run: number[] = [main[0]];
  for (let i = 1; i < main.length; i += 1) {
    if (main[i] === main[i - 1] + 1) {
      run.push(main[i]);
    } else {
      if (run.length >= 2) consecutive.push(run);
      run = [main[i]];
    }
  }
  if (run.length >= 2) consecutive.push(run);

  return {
    episode,
    numbers,
    isDrawn: true,
    analysis: {
      reliability: 80,
      sum,
      cnt0s,
      cnt10s,
      cnt20s,
      cnt30s,
      cnt40s,
      sumLastDigits: main.reduce((acc, n) => acc + (n % 10), 0),
      lastDigit0: [],
      lastDigit1: [],
      lastDigit2: [],
      lastDigit3: [],
      lastDigit4: [],
      lastDigit5: [],
      lastDigit6: [],
      lastDigit7: [],
      lastDigit8: [],
      lastDigit9: [],
      even,
      odd,
      hot: 2,
      warm: 2,
      cold: 2,
      low,
      high,
      ac,
      consecutive,
    },
  };
}

test('detects extreme high-sum / high-only / decade-cluster draw (24,33,36,39,41,43)', () => {
  const ep = makeEpisode(1200, [24, 33, 36, 39, 41, 43, 12]);
  const res = analyzeEpisodeAnomaly(ep);

  assert.equal(res.isAnomaly, true);
  assert.equal(res.severity, 'EXTREME');
  assert.ok(res.tags.includes('HIGH_SUM'));
  assert.ok(res.tags.includes('EXTREME_HIGH_LOW'));
  assert.ok(res.tags.includes('DECADE_CLUSTER'));
  assert.ok(res.anomalyScore >= 75);
});

test('classifies balanced average draw as NORMAL', () => {
  const ep = makeEpisode(1199, [4, 13, 21, 28, 35, 42, 7]);
  const res = analyzeEpisodeAnomaly(ep);

  assert.equal(res.isAnomaly, false);
  assert.equal(res.severity, 'NORMAL');
  assert.equal(res.tags.length, 0);
});

test('uses immutable theoretical parameters so appending episodes never flips prior labels', () => {
  const base = [
    makeEpisode(1, [4, 13, 21, 28, 35, 42, 7]),
    makeEpisode(2, [24, 33, 36, 39, 41, 43, 12]),
  ];
  const reportA = buildAnomalyReport(base);
  const reportB = buildAnomalyReport([
    ...base,
    makeEpisode(3, [1, 2, 3, 4, 5, 6, 7]),
    makeEpisode(4, [40, 41, 42, 43, 44, 45, 1]),
  ]);

  assert.equal(reportA.episodes[1].compositeZ, reportB.episodes[1].compositeZ);
  assert.equal(reportA.episodes[1].severity, reportB.episodes[1].severity);
  assert.equal(THEORETICAL_PARAMS.sum.mean, 138);
});

test('computes cycle stats, Markov transitions, and binned hazard rates with Wilson CI', () => {
  const series: WinningNumber[] = [];
  for (let i = 1; i <= 40; i += 1) {
    const isExt = i % 8 === 0;
    series.push(
      isExt
        ? makeEpisode(i, [24, 33, 36, 39, 41, 43, 12])
        : makeEpisode(i, [4, 13, 21, 28, 35, 42, 7]),
    );
  }
  const report = buildAnomalyReport(series);

  assert.equal(report.totalEpisodes, 40);
  assert.equal(report.anomalyCount, 5);
  assert.equal(report.cycleStats.averageGap, 8);
  assert.equal(report.cycleStats.currentGap, 0);
  assert.equal(report.tagMatrix.length, 7);
  assert.equal(Object.keys(ANOMALY_TAG_META).length, 7);

  // Markov transitions: 4 anomaly->normal, 0 anomaly->anomaly; 5 normal->anomaly out of 35 normal transitions
  assert.equal(report.markov.anomalyToAnomaly.count, 0);
  assert.equal(report.markov.anomalyToAnomaly.total, 4);
  assert.equal(report.markov.normalToAnomaly.count, 5);
  assert.equal(report.markov.normalToAnomaly.total, 35);
  assert.equal(report.markov.currentState, 'ANOMALY');

  // Hazard bins should exist and mark one active bin
  assert.ok(report.hazardBins.length >= 1);
  assert.equal(
    report.hazardBins.filter((b) => b.isCurrentBin).length,
    1,
  );

  const ci = wilsonConfidenceInterval(10, 100);
  assert.ok(ci.lower > 0.05 && ci.lower < 0.1);
  assert.ok(ci.upper > 0.1 && ci.upper < 0.18);
});

test('derives metrics directly from numbers when wn.analysis is absent', () => {
  const rawEpisode: WinningNumber = {
    episode: 500,
    numbers: [1, 2, 3, 4, 5, 6, 7],
    isDrawn: true,
  };
  const res = analyzeEpisodeAnomaly(rawEpisode);

  assert.equal(res.isAnomaly, true);
  assert.equal(res.severity, 'EXTREME');
  assert.ok(res.tags.includes('LOW_SUM'));
  assert.ok(res.tags.includes('EXTREME_HIGH_LOW'));
  assert.ok(res.tags.includes('DECADE_CLUSTER'));
  assert.ok(res.tags.includes('LOW_AC'));
  assert.ok(res.tags.includes('CONSECUTIVE_CLUSTER'));
});

test('handles empty input gracefully', () => {
  const report = buildAnomalyReport([]);

  assert.equal(report.totalEpisodes, 0);
  assert.equal(report.anomalyCount, 0);
  assert.equal(report.cautionCount, 0);
  assert.equal(report.baseRate, 0);
  assert.equal(report.latestEpisode, null);
  assert.equal(report.episodes.length, 0);
  assert.equal(report.anomalyEpisodes.length, 0);
  assert.equal(report.tagMatrix.length, 7);
});
