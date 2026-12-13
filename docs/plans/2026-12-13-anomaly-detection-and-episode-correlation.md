# Anomaly Detection & Episode Correlation Implementation Plan

> **For Antigravity:** REQUIRED SUB-SKILL: Load `executing-plans` to implement this plan task-by-task.

**Goal:** Add a new public "이상 감지" (`/anomaly-detection`) analytics page under "통계 및 분석" powered by an immutable hybrid anomaly-detection engine, and enhance "당첨번호 조회" (`/search`) with carryover, neighbor, and inter-episode correlation visualizations.

**Architecture:** All statistical computations live in two framework-agnostic pure TypeScript modules (`src/utils/anomalyAnalysis.ts` and `src/utils/episodeCorrelation.ts`) operating on the existing `GET /winning-numbers` payload (`WinningNumber[]` with `LottoAnalysis`) with zero DB schema changes. Following the 3-round debate guardrails ([debate_decision_proposal-a-anomaly-detection.md](file:///Users/soowan95/Documents/Debates/debate_decision_proposal-a-anomaly-detection.md)), the anomaly engine uses fixed theoretical Lotto 6/45 population parameters (preventing retroactive label flips), multicollinearity-aware grouped Z-scores, aggregate-only Markov/Hazard metrics with 95% Wilson CIs and explicit independent-trial disclaimers, and an Opt-in `[회차 간 흐름 보기]` toggle in `/search` to preserve 360px mobile readability.

**Tech Stack:** React 19, TypeScript 6, Vite 8, Tailwind CSS v4, Recharts 3, Node 24 native test runner (`node --test`).

**Path Convention:**
- Pure analysis utilities: `hactto-client/src/utils/<module>.ts`
- Unit tests (outside `src/` so `tsconfig.app.json` stays browser-typed): `hactto-client/tests/<module>.test.ts`
- Dashboard pages: `hactto-client/src/pages/Dashboard/<Page>.tsx`
- Reusable components: `hactto-client/src/components/<Component>.tsx`

---

### Task 1: Prepare Git Branch & Verify `origin/main` Ancestor Sync

**Files:**
- Git repository: `/Users/soowan95/Documents/hactto/hactto-client`

**Step 1: Verify `origin/main` is an ancestor of `dev` (Project Rule)**

Run:
```bash
git -C /Users/soowan95/Documents/hactto/hactto-client fetch origin && git -C /Users/soowan95/Documents/hactto/hactto-client merge-base --is-ancestor origin/main dev && echo "ANCESTOR_OK" || echo "NEEDS_SYNC"
```
Expected: `ANCESTOR_OK` (if `NEEDS_SYNC`, run `git checkout dev && git pull origin dev && git merge origin/main -X ours -m "chore: sync origin/main into dev to prevent release PR conflicts" && git push origin dev`).

**Step 2: Create feature branch from `dev`**

Run:
```bash
git -C /Users/soowan95/Documents/hactto/hactto-client checkout dev && git -C /Users/soowan95/Documents/hactto/hactto-client checkout -b anti/v1/feat/anomaly-detection-and-correlation
```
Expected: `Switched to a new branch 'anti/v1/feat/anomaly-detection-and-correlation'`

---

### Task 2: Pure TypeScript Anomaly Detection Engine (TDD)

**Files:**
- Create: `hactto-client/tests/anomalyAnalysis.test.ts`
- Create: `hactto-client/src/utils/anomalyAnalysis.ts`

**Step 1: Write the failing unit tests**

Create `hactto-client/tests/anomalyAnalysis.test.ts`:
```ts
import test from 'node:test';
import assert from 'node:assert/strict';
import type { WinningNumber } from '../src/types.ts';
import {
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

  const ci = wilsonConfidenceInterval(10, 100);
  assert.ok(ci.lower > 0.05 && ci.lower < 0.1);
  assert.ok(ci.upper > 0.1 && ci.upper < 0.18);
});
```

**Step 2: Run test to verify it fails**

Run:
```bash
cd /Users/soowan95/Documents/hactto/hactto-client && node --test tests/anomalyAnalysis.test.ts
```
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `../src/utils/anomalyAnalysis.ts`.

**Step 3: Implement `hactto-client/src/utils/anomalyAnalysis.ts`**

Create `hactto-client/src/utils/anomalyAnalysis.ts` with:
- Exported types: `AnomalyTagCode`, `AnomalySeverity`, `AnomalyTagMeta`, `EpisodeAnomalyResult`, `TagMatrixRow`, `HazardBin`, `MarkovTransitionStats`, `AnomalyCycleStats`, `AnomalyReport`.
- Exported constant `ANOMALY_TAG_META` with Korean labels, short descriptions, criteria, badge color tokens, and theoretical 6/45 occurrence probabilities (`theoreticalRate`).
- Fixed theoretical population constants for Lotto 6/45 (`THEORETICAL_PARAMS`):
  - `sum`: `mean = 138`, `std = 31.14`
  - `highLowDiff` (`|high - low|`): `mean = 1.87`, `std = 1.46`
  - `oddEvenDiff` (`|odd - even|`): `mean = 1.87`, `std = 1.46`
  - `decadeHhi` (`sum((cnt_i / 6)^2)`): `mean = 0.289`, `std = 0.088`
  - `ac`: `mean = 7.75`, `std = 1.62`
- Multicollinearity-aware grouped `compositeZ`:
  - Group 1 (Magnitude): `max(|z_sum|, |z_highLow|)`
  - Group 2 (Parity): `|z_oddEven|`
  - Group 3 (Spatial Spread): `|z_decadeHhi|`
  - Group 4 (Spacing Complexity): `max(0, -z_ac)` (only abnormally low AC is anomalous)
  - `compositeZ = Math.sqrt((g1^2 + g2^2 + g3^2 + g4^2) / 4)` rounded to 2 decimals.
  - `anomalyScore = Math.min(100, Math.round((compositeZ / 2.8) * 100))` boosted cleanly when multiple rule tags overlap.
- 7 Rule Tags:
  1. `HIGH_SUM`: `sum >= 180`
  2. `LOW_SUM`: `sum <= 95`
  3. `DECADE_CLUSTER`: `maxDecade >= 4 || (emptyDecades >= 2 && maxDecade >= 3)`
  4. `EXTREME_HIGH_LOW`: `low === 6 || high === 6`
  5. `EXTREME_ODD_EVEN`: `odd === 6 || even === 6`
  6. `LOW_AC`: `ac <= 4`
  7. `CONSECUTIVE_CLUSTER`: `maxRunLen >= 3 || consecutiveGroups >= 2`
- Severity & Official Anomaly Calibration:
  - `EXTREME`: `tags.length >= 2 || compositeZ >= 2.2`
  - `CAUTION`: `tags.length === 1 || compositeZ >= 1.7`
  - `NORMAL`: otherwise
  - `isAnomaly`: `tags.length >= 2 || compositeZ >= 2.0` (ensures ~8–15% total anomaly rate without false-positive inflation; single-rule draws remain visible as `CAUTION` pattern tags).
- `wilsonConfidenceInterval(successes, total, z = 1.96)` returning `{ rate, lower, upper }`.
- `buildAnomalyReport(winningNumbers: WinningNumber[])`:
  - Sorts ascending by `episode`, filters `isDrawn !== false` and valid 6+ numbers (derives metrics directly from `numbers.slice(0, 6)` if `analysis` is absent, so it never crashes).
  - Computes `cycleStats` (`averageGap`, `medianGap`, `minGap`, `maxGap`, `currentGap`, `lastAnomalyEpisode`, `gapHistogram`).
  - Computes aggregate-only `markov`: `anomalyToAnomaly` (`count`, `total`, `ci`) and `normalToAnomaly` (`count`, `total`, `ci`), plus `currentStateTransition` based on latest episode.
  - Computes aggregate-only adaptive `hazardBins` (`0~2회`, `3~5회`, `6~9회`, `10회+`, merging tail bins if `total < 15`) with `count`, `total`, `ci`, and `isCurrentBin`.
  - Computes `tagMatrix` for all 7 tags: `code`, `label`, `criteria`, `theoreticalRate`, `actualRate`, `count`, `averageCycle`, `lastEpisode`, `currentGap`.

**Step 4: Run tests to verify they pass**

Run:
```bash
cd /Users/soowan95/Documents/hactto/hactto-client && node --test tests/anomalyAnalysis.test.ts
```
Expected: All 4 tests PASS (`pass 4`, `fail 0`).

**Step 5: Commit**

```bash
git -C /Users/soowan95/Documents/hactto/hactto-client add src/utils/anomalyAnalysis.ts tests/anomalyAnalysis.test.ts
git -C /Users/soowan95/Documents/hactto/hactto-client commit -m "feat: add immutable hybrid anomaly detection engine with unit tests"
```

---

### Task 3: Pure TypeScript Episode Correlation Engine (TDD)

**Files:**
- Create: `hactto-client/tests/episodeCorrelation.test.ts`
- Create: `hactto-client/src/utils/episodeCorrelation.ts`

**Step 1: Write the failing unit tests**

Create `hactto-client/tests/episodeCorrelation.test.ts`:
```ts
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

test('detects main carryovers, bonus carryover, neighbors (±1), and sum delta', () => {
  const corr = analyzeEpisodePairCorrelation(ep101, ep100);

  assert.deepEqual(corr.carryoverNumbers, [12, 25]);
  assert.deepEqual(corr.bonusCarryoverNumbers, []);
  // 4 is neighbor of 3, 21 is neighbor of 20 (carryovers 12,25 excluded from neighbor set)
  assert.deepEqual(corr.neighborNumbers, [4, 21]);
  assert.equal(corr.sumDelta, 144 - 135);
  assert.equal(corr.overlapCount, 2);
});

test('detects bonus-to-main carryover and carryover streaks across series', () => {
  const series = buildCorrelationSeries([ep102, ep101, ep100]); // unsorted input

  // Returned descending (latest first) for UI list consumption
  assert.equal(series.items[0].episode, 102);
  assert.deepEqual(series.items[0].correlation?.carryoverNumbers, [12]);
  assert.deepEqual(series.items[0].correlation?.bonusCarryoverNumbers, [7]);
  assert.equal(series.items[0].carryoverStreaks[12], 3); // 100 -> 101 -> 102
  assert.equal(series.summary.maxStreakNumber, 12);
  assert.equal(series.summary.maxStreakLength, 3);
});
```

**Step 2: Run test to verify it fails**

Run:
```bash
cd /Users/soowan95/Documents/hactto/hactto-client && node --test tests/episodeCorrelation.test.ts
```
Expected: FAIL with `ERR_MODULE_NOT_FOUND` for `../src/utils/episodeCorrelation.ts`.

**Step 3: Implement `hactto-client/src/utils/episodeCorrelation.ts`**

Create `hactto-client/src/utils/episodeCorrelation.ts` with:
- Exported types: `PairCorrelation`, `CorrelatedEpisodeItem`, `CorrelationSummary`, `CorrelationSeriesResult`.
- `analyzeEpisodePairCorrelation(current: WinningNumber, previous: WinningNumber): PairCorrelation`:
  - `carryoverNumbers`: main numbers in `current` present in `previous` main 6.
  - `bonusCarryoverNumbers`: main numbers in `current` matching `previous` bonus ball (`previous.numbers[6]`).
  - `neighborNumbers`: main numbers in `current` (excluding carryovers) within `±1` of any `previous` main 6 number.
  - `sumDelta`: `sum(currentMain) - sum(prevMain)`.
  - `overlapCount`: `carryoverNumbers.length`.
  - `jaccard`: `overlapCount / (12 - overlapCount)` rounded to 3 decimals.
- `buildCorrelationSeries(winningNumbers: WinningNumber[], windowSize?: number): CorrelationSeriesResult`:
  - Sorts ascending internally to compute pairwise correlations and per-number consecutive carryover streak counts (`carryoverStreaks: Record<number, number>`), then slices the most recent `windowSize` (if provided) in descending order (`latest` first).
  - Computes `summary`: `episodeCount`, `avgCarryover`, `carryoverHitRate` (% of episodes with ≥1 carryover), `avgNeighbor`, `avgAbsSumDelta`, `maxStreakNumber`, `maxStreakLength`.

**Step 4: Run tests to verify they pass**

Run:
```bash
cd /Users/soowan95/Documents/hactto/hactto-client && node --test tests/episodeCorrelation.test.ts
```
Expected: All 2 tests PASS (`pass 2`, `fail 0`).

**Step 5: Commit**

```bash
git -C /Users/soowan95/Documents/hactto/hactto-client add src/utils/episodeCorrelation.ts tests/episodeCorrelation.test.ts
git -C /Users/soowan95/Documents/hactto/hactto-client commit -m "feat: add episode correlation engine for carryovers and neighbors"
```

---

### Task 4: Create '이상 감지' Page (`/anomaly-detection`) & Register Route/Menu

**Files:**
- Create: `hactto-client/src/pages/Dashboard/AnomalyDetection.tsx`
- Modify: `hactto-client/src/App.tsx:48-75,214-226`
- Modify: `hactto-client/src/components/Layout.tsx:33-41`

**Step 1: Create `hactto-client/src/pages/Dashboard/AnomalyDetection.tsx`**

Build a Bento-grid dashboard matching the visual language of `AnalysisCharts.tsx` (`bento-card`, `font-display`, `bg-surface`, `border-glass-border`, `text-primary-cyan`, Recharts `ResponsiveContainer`):
- Fetches `${API_BASE_URL}/winning-numbers` once with `appendAuth`, computes `report = useMemo(() => buildAnomalyReport(rawData), [rawData])`.
- **Header + Independent-Trial Notice**:
  - `SEO` component (`title="로또 이상 감지 분석"`, `canonical="https://hactto.com/anomaly-detection"`).
  - Inline notice banner: `"로또 추첨은 매 회차 독립 시행이며, 아래 주기·전이확률·위험률은 역대 통계 분포를 진단하기 위한 참고 지표입니다."`
- **Section A — Latest Episode Anomaly Spotlight**:
  - Shows latest episode numbers (`LottoBalls`), `severity` badge (`정상` / `주의` / `심각 이상`), `anomalyScore` gauge bar (0~100), `compositeZ`, and triggered Korean rule tags with exact values (e.g., `총합 216`, `고저 0:6`).
- **Section B — KPI & Next-Draw Reference Probability Cards (4 Bento cards)**:
  1. **역대 이상 출현율 (기저율)**: `anomalyCount / totalEpisodes` (`%`)
  2. **평균·중앙 주기 & 현재 경과**: `평균 X.X회 / 중앙 X회` + `마지막 이상 제 N회 (현재 K회 경과)`
  3. **직전 상태 기준 경험적 전이율 (통합 이상)**: `P(이상 | 직전 이상)` vs `P(이상 | 직전 정상)` with `n` and 95% Wilson CI range (`[low% ~ high%]`)
  4. **현재 경과 구간 경험적 위험률 (Hazard Rate)**: Highlights `currentBin` vs base rate reference, explicitly showing `n` and 95% CI.
- **Section C — Charts (2 Recharts panels)**:
  1. **종합 이상 점수 타임라인 (`ComposedChart`)**: Period selector (`30 / 50 / 100 / 전체`), bars/line for `anomalyScore`, `ReferenceLine` for `CAUTION` & `EXTREME`, custom dark tooltip showing episode, numbers, score, and tags.
  2. **이상 회차 출현 주기(간격) 분포 (`BarChart`)**: Gap histogram + `ReferenceLine` for average cycle and current gap.
- **Section D — 세부 이상 유형별 주기 매트릭스 (Table / Mobile Cards)**:
  - All 7 tags: 유형명, 판정 기준, 이론 출현율 vs 실제 출현율, 역대 출현 횟수, 평균 주기, 마지막 출현(경과 회차). Clicking a tag filters Section E.
- **Section E — 역대 이상 회차 타임라인 (Filterable List + Modal)**:
  - Filter pills (`전체 이상` / `심각 이상` / `주의 포함` + individual tag filter).
  - Clicking any episode opens the existing `LottoAnalysisCard` modal (same portal pattern as `Search.tsx`).

**Step 2: Register route in `hactto-client/src/App.tsx`**

Add lazy import near `AnalysisCharts`:
```tsx
const AnomalyDetection = lazyNamed(
  () => import('./pages/Dashboard/AnomalyDetection'),
  'AnomalyDetection',
);
```
Add route inside `<Route element={<Layout />}>` right after `/analysis-charts`:
```tsx
<Route path="/anomaly-detection" element={<AnomalyDetection />} />
```

**Step 3: Add menu item in `hactto-client/src/components/Layout.tsx`**

In `MENU_GROUPS` under `title: '통계 및 분석'`, add:
```tsx
{ path: '/anomaly-detection', label: '이상 감지' },
```

**Step 4: Type-check and lint**

Run:
```bash
cd /Users/soowan95/Documents/hactto/hactto-client && npx tsc -b && npm run lint
```
Expected: Exit code 0 with 0 errors.

**Step 5: Commit**

```bash
git -C /Users/soowan95/Documents/hactto/hactto-client add src/pages/Dashboard/AnomalyDetection.tsx src/App.tsx src/components/Layout.tsx
git -C /Users/soowan95/Documents/hactto/hactto-client commit -m "feat: add anomaly detection page and navigation entry under stats menu"
```

---

### Task 5: Extend `LottoBalls.tsx` with Optional Correlation Highlight Props

**Files:**
- Modify: `hactto-client/src/components/LottoBall.tsx:37-115`

**Step 1: Add optional `highlightRoles?: Record<number, 'carryover' | 'bonus-carryover' | 'neighbor'>` to `LottoBallsProps`**

- When `highlightRoles` is omitted (all existing callers), rendering is 100% unchanged.
- When provided:
  - `'carryover'`: cyan outer ring (`ring-2 ring-primary-cyan ring-offset-1 ring-offset-card`) + tiny corner dot/badge.
  - `'bonus-carryover'`: purple outer ring (`ring-2 ring-purple-400 ring-offset-1 ring-offset-card`).
  - `'neighbor'`: amber dashed ring (`ring-2 ring-amber-400/80 ring-offset-1 ring-offset-card`).

**Step 2: Type-check**

Run:
```bash
cd /Users/soowan95/Documents/hactto/hactto-client && npx tsc -b
```
Expected: Exit code 0.

**Step 3: Commit**

```bash
git -C /Users/soowan95/Documents/hactto/hactto-client add src/components/LottoBall.tsx
git -C /Users/soowan95/Documents/hactto/hactto-client commit -m "feat: support optional carryover and neighbor ring highlights in LottoBalls"
```

---

### Task 6: Upgrade '당첨번호 조회' (`/search`) with Carryover & Episode Correlation

**Files:**
- Create: `hactto-client/src/components/EpisodeFlowMatrix.tsx`
- Modify: `hactto-client/src/pages/Dashboard/Search.tsx`

**Step 1: Create `hactto-client/src/components/EpisodeFlowMatrix.tsx`**

A dedicated visual component for the Opt-in `[회차 간 흐름 보기]` view:
- **Legend bar**: 이월수(본번호 cyan), 보너스 이월(purple), 이웃수 ±1(amber), 이상 회차 배지.
- **Pairwise Flow List**: For each episode in the selected window (`20 / 50 / 100`), displays:
  - Episode pill + Anomaly severity badge (if `CAUTION` or `EXTREME`)
  - `LottoBalls` with `highlightRoles` passed for carryovers, bonus carryovers, and neighbors
  - Compact correlation chips: `이월 N개`, `이웃 N개`, `Δ합계 ±N` (color-coded up/down), and active streak badge (e.g., `12번 3연속`)
- **1~45 Multi-Episode Presence Grid (Horizontal scrollable on mobile)**:
  - Rows = recent 15~20 episodes, Columns = 1~45 grouped by decade colors, visually highlighting vertical consecutive carryover streaks (`2+` consecutive draws) so users can spot carryover chains at a glance.

**Step 2: Enhance `hactto-client/src/pages/Dashboard/Search.tsx`**

- Compute `anomalyMap` (from `buildAnomalyReport(allWinningNumbers)`) and `correlationSeries` (from `buildCorrelationSeries(allWinningNumbers, displayCount)`) via `useMemo`.
- Keep default `viewMode = 'list'` and `displayCount = 20` (selectable: `20 | 50 | 100`):
  - **Default `[목록 보기]` (Mobile 360px safe)**: Preserves the clean row layout; adds only a compact `이월 N` pill (when `carryoverNumbers.length > 0`) and a subtle `이상` / `주의` pill next to the episode number — zero ball clutter on 360px screens.
  - **View Toggle `[목록 보기 | 회차 간 흐름 보기]`**: Switching to `'flow'` reveals the top **Correlation Summary Bar** (평균 이월수, 이월 출현율, 평균 이웃수, 최장 연속 이월 번호) + `EpisodeFlowMatrix`.
- **Detail Modal Enhancement (`selectedEpisode`)**:
  - Above `LottoAnalysisCard`, render a compact **전 회차 대비 상관관계 & 이상 진단 스트립** showing: 이월수 목록, 보너스 이월, 이웃수(±1), `Δ합계`, and anomaly tags (with a link button to `/anomaly-detection`).

**Step 3: Type-check and lint**

Run:
```bash
cd /Users/soowan95/Documents/hactto/hactto-client && npx tsc -b && npm run lint
```
Expected: Exit code 0.

**Step 4: Commit**

```bash
git -C /Users/soowan95/Documents/hactto/hactto-client add src/components/EpisodeFlowMatrix.tsx src/pages/Dashboard/Search.tsx
git -C /Users/soowan95/Documents/hactto/hactto-client commit -m "feat: add carryover highlights, correlation flow view, and anomaly badges to Search page"
```

---

### Task 7: Final Verification, Version Bump, Formatting & Build

**Files:**
- Modify: `hactto-client/package.json` (`2.35.0` -> `2.36.0`)
- Modify: `hactto-client/package-lock.json` (via online `npm install`)

**Step 1: Run all unit tests**

Run:
```bash
cd /Users/soowan95/Documents/hactto/hactto-client && node --test tests/anomalyAnalysis.test.ts tests/episodeCorrelation.test.ts
```
Expected: All tests PASS (`fail 0`).

**Step 2: Bump minor version (`2.35.0` -> `2.36.0`) and sync lockfile online (Project Rule)**

- Update `"version": "2.36.0"` in `hactto-client/package.json`.
- Run online `npm install` (NEVER `--offline` per `AGENTS.md`).

**Step 3: Run format, lint, and full production build (Project Rule)**

Run:
```bash
cd /Users/soowan95/Documents/hactto/hactto-client && npm run format && npm run lint && npm run build
```
Expected: Exit code 0, `check:lockfile` passes with 0 invalid entries, `vite build` + `prerender.mjs` succeed.

**Step 4: Commit version bump & formatted files, create git tag `v2.36.0`**

```bash
git -C /Users/soowan95/Documents/hactto/hactto-client add -A
git -C /Users/soowan95/Documents/hactto/hactto-client commit -m "chore: bump version to 2.36.0 and apply formatting"
git -C /Users/soowan95/Documents/hactto/hactto-client tag v2.36.0
```
