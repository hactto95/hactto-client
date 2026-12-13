import test from 'node:test';
import assert from 'node:assert/strict';
import type { WinningNumber } from '../src/types.ts';
import {
  analyzeEpisodePairCorrelation,
  buildCorrelationSeries,
} from '../src/utils/episodeCorrelation.ts';

const ep100: WinningNumber = {
  episode: 100,
  numbers: [3, 12, 20, 25, 34, 41, 7],
  isDrawn: true,
};
const ep101: WinningNumber = {
  episode: 101,
  numbers: [4, 12, 21, 25, 38, 44, 7],
  isDrawn: true,
};
const ep102: WinningNumber = {
  episode: 102,
  numbers: [7, 12, 19, 28, 33, 45, 2],
  isDrawn: true,
};

test('detects main carryovers, bonus carryover, neighbors (±1), sum delta, and jaccard', () => {
  const corr = analyzeEpisodePairCorrelation(ep101, ep100);

  assert.deepEqual(corr.carryoverNumbers, [12, 25]);
  assert.deepEqual(corr.bonusCarryoverNumbers, []);
  // 4 is neighbor of 3, 21 is neighbor of 20 (carryovers 12,25 excluded from neighbor set)
  assert.deepEqual(corr.neighborNumbers, [4, 21]);
  assert.equal(corr.sumDelta, 144 - 135);
  assert.equal(corr.overlapCount, 2);
  // 2 / (12 - 2) = 0.2
  assert.equal(corr.jaccard, 0.2);
});

test('detects bonus-to-main carryover and carryover streaks across series', () => {
  const series = buildCorrelationSeries([ep102, ep101, ep100]); // unsorted input

  // Returned descending (latest first) for UI list consumption
  assert.equal(series.items.length, 3);
  assert.equal(series.items[0].episode, 102);
  assert.deepEqual(series.items[0].correlation?.carryoverNumbers, [12]);
  assert.deepEqual(series.items[0].correlation?.bonusCarryoverNumbers, [7]);
  // 45 is neighbor of 44; 7 is bonus carryover so excluded from neighbors; 12 is main carryover
  assert.deepEqual(series.items[0].correlation?.neighborNumbers, [45]);
  assert.equal(series.items[0].carryoverStreaks[12], 3); // 100 -> 101 -> 102
  assert.equal(series.items[2].episode, 100);
  assert.equal(series.items[2].correlation, null);
  assert.equal(series.summary.maxStreakNumber, 12);
  assert.equal(series.summary.maxStreakLength, 3);
  assert.equal(series.summary.episodeCount, 2);
  assert.equal(series.summary.avgCarryover, 1.5);
  assert.equal(series.summary.carryoverHitRate, 100);
  assert.equal(series.summary.avgNeighbor, 1.5);
  assert.equal(series.summary.avgAbsSumDelta, 4.5);
});

test('excludes bonus carryover from neighborNumbers even when ±1 of previous main number', () => {
  const prev: WinningNumber = {
    episode: 200,
    numbers: [6, 15, 22, 30, 35, 40, 7],
    isDrawn: true,
  };
  const curr: WinningNumber = {
    episode: 201,
    numbers: [7, 16, 22, 31, 36, 45, 1],
    isDrawn: true,
  };
  const corr = analyzeEpisodePairCorrelation(curr, prev);

  assert.deepEqual(corr.carryoverNumbers, [22]);
  assert.deepEqual(corr.bonusCarryoverNumbers, [7]);
  // 7 is adjacent to 6, but must be excluded from neighborNumbers because it is a bonus carryover
  assert.deepEqual(corr.neighborNumbers, [16, 31, 36]);
  assert.equal(corr.overlapCount, 1);
  // 1 / 11 = 0.0909... -> 0.091
  assert.equal(corr.jaccard, 0.091);
});

test('filters undrawn/invalid episodes and applies windowSize while preserving full streak history', () => {
  const undrawn: WinningNumber = {
    episode: 103,
    numbers: [1, 2, 3, 4, 5, 6, 7],
    isDrawn: false,
  };
  const invalid: WinningNumber = {
    episode: 99,
    numbers: [1, 2, 3],
    isDrawn: true,
  };

  const series = buildCorrelationSeries(
    [undrawn, ep102, ep101, ep100, invalid],
    1,
  );

  assert.equal(series.items.length, 1);
  assert.equal(series.items[0].episode, 102);
  // Streak from 100 -> 101 -> 102 is still 3 even though windowSize is 1
  assert.equal(series.items[0].carryoverStreaks[12], 3);
  assert.equal(series.summary.episodeCount, 1);
  assert.equal(series.summary.avgCarryover, 1);
  assert.equal(series.summary.carryoverHitRate, 100);
  assert.equal(series.summary.maxStreakNumber, 12);
  assert.equal(series.summary.maxStreakLength, 3);
});

test('handles empty input safely', () => {
  const series = buildCorrelationSeries([]);

  assert.deepEqual(series.items, []);
  assert.deepEqual(series.summary, {
    episodeCount: 0,
    avgCarryover: 0,
    carryoverHitRate: 0,
    avgNeighbor: 0,
    avgAbsSumDelta: 0,
    maxStreakNumber: null,
    maxStreakLength: 0,
  });
});
