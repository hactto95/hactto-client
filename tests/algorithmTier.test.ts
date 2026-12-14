import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getAlgorithmTier,
  isAnyPremiumAlgorithm,
  isPremiumAlgorithm,
  isUltraPremiumAlgorithm,
} from '../src/utils.ts';

test('classifies ULTRA_PREMIUM without leaking into isPremiumAlgorithm', () => {
  assert.equal(
    getAlgorithmTier('ANOMALY_REGIME_ULTRA_PREMIUM'),
    'ULTRA_PREMIUM',
  );
  assert.equal(isUltraPremiumAlgorithm('ANOMALY_REGIME_ULTRA_PREMIUM'), true);
  assert.equal(isPremiumAlgorithm('ANOMALY_REGIME_ULTRA_PREMIUM'), false);
  assert.equal(isAnyPremiumAlgorithm('ANOMALY_REGIME_ULTRA_PREMIUM'), true);

  assert.equal(
    getAlgorithmTier({
      type: 'TEMPORAL_RESONANCE_ULTRA_PREMIUM',
      tier: 'ULTRA_PREMIUM',
    }),
    'ULTRA_PREMIUM',
  );
  assert.equal(
    isPremiumAlgorithm({
      type: 'TEMPORAL_RESONANCE_ULTRA_PREMIUM',
      tier: 'ULTRA_PREMIUM',
    }),
    false,
  );
});

test('classifies PREMIUM and STANDARD accurately', () => {
  assert.equal(getAlgorithmTier('ENSEMBLE_PREMIUM'), 'PREMIUM');
  assert.equal(isPremiumAlgorithm('ENSEMBLE_PREMIUM'), true);
  assert.equal(isUltraPremiumAlgorithm('ENSEMBLE_PREMIUM'), false);
  assert.equal(isAnyPremiumAlgorithm('ENSEMBLE_PREMIUM'), true);

  assert.equal(getAlgorithmTier('SUM_BALANCE'), 'STANDARD');
  assert.equal(isPremiumAlgorithm('SUM_BALANCE'), false);
  assert.equal(isUltraPremiumAlgorithm('SUM_BALANCE'), false);
  assert.equal(isAnyPremiumAlgorithm('SUM_BALANCE'), false);
});
