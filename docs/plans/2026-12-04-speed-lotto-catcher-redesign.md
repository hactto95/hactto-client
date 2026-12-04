# Speed Lotto Catcher Redesign (Hardened Option A) Implementation Plan

> **For Antigravity:** REQUIRED SUB-SKILL: Load executing-plans to implement this plan task-by-task.

**Goal:** Fix the fixed top-left target bug in the 4th mini-game (`스피드 로또 캐처`) and transform it into a smooth 60fps real-time bouncing lottery chamber with progressive speed-up, combos, hit effects, and defensive Web Audio SFX.

**Architecture:** Extract the 4th mini-game out of the 2,400-line `Minigame.tsx` into a dedicated `src/components/minigame/` module using **Hardened Option A** (validated via 3-round debate): a pure 2D physics/hit-test engine (`catcherPhysics.ts`), a non-blocking Web Audio synthesizer (`catcherSound.ts`), GPU-only CSS animations (`SpeedLottoCatcher.css`), and a 3-layer DOM `SpeedLottoCatcher.tsx` component driven by a single `requestAnimationFrame` loop with zero React per-frame re-renders.

**Tech Stack:** React 19, TypeScript 6, Tailwind CSS v4, Vite 8, Web Audio API, `requestAnimationFrame`, `ResizeObserver`.

**Path Convention:**
- New mini-game module directory: `hactto-client/src/components/minigame/`
- Existing page modified: `hactto-client/src/pages/Dashboard/Minigame.tsx`
- Verification commands (run inside `/Users/soowan95/Documents/hactto/hactto-client`): `npm run lint`, `npm run format`, `npm run build` (no Jest/Vitest runner is installed in `hactto-client`; physics invariants can also be verified with `npx tsx` or Node TypeScript execution + `tsc -b` build + browser verification).

---

## Key Architectural Guardrails (from Debate Verdict)

Every task MUST preserve these 6 invariants:
1. **3-Layer Separation**: Fixed outer stage (`onPointerDown` coordinate anchor, `touch-action: none`) → Inner chamber (`catcher-shake` animation only) → Ball position wrapper `<div>` (`rAF` owns `style.transform` exclusively; React never passes `transform` in `style`).
2. **Zero `(0, 0)` Mount Flash**: Unique `uid` keys (no slot pooling), with `ref callback` synchronously writing initial `translate3d(x - r, y - r, 0)` on mount before first paint.
3. **Mobile Circular Hit Slop + No Double-Fire**: Outer stage `onPointerDown` runs Euclidean distance check (`radius + 10px` hit slop) against `ballsRef` with **target-ball priority**. Inner `<button>` `onClick` ignores pointer clicks (`if (e.detail !== 0) return;`) and only serves keyboard (`Enter`/`Space`) accessibility.
4. **No Mobile Scroll Trap + Resize Clamping**: Stage height `h-[320px] sm:h-[380px]` leaves page scroll space; `ResizeObserver` immediately clamps all ball coordinates inside new bounds.
5. **Single `rAF` Loop & `StrictMode` Safety**: One `rAF` loop updates physics (`dt = Math.min(rawDt, 0.05)`) and timer text via `timerTextRef.current.textContent` (zero 10Hz React re-renders), with full cleanup on unmount.
6. **Non-Blocking Web Audio**: Lazy init on first `pointerdown`, `suspended`/`interrupted` resume, `try/catch` around every AudioContext call, and persisted mute toggle (`localStorage`).

---

### Task 1: Pure Physics, Spawn & Hit-Test Engine (`catcherPhysics.ts`)

**Files:**
- Create: `hactto-client/src/components/minigame/catcherPhysics.ts`

**Step 1: Create `catcherPhysics.ts` with types, constants, Fisher-Yates shuffle, non-overlapping spawn, 2D wall/ball collision physics, resize clamping, and circular target-priority hit testing**

Key exports:
- Constants:
  - `CATCHER_BALL_RADIUS = 24` (`LottoBall size="lg"` is `48px × 48px`)
  - `CATCHER_HIT_SLOP = 10` (effective tap radius `34px`)
  - `CATCHER_DURATION_MS = 25000`
  - `CATCHER_PENALTY_MS = 1500`
  - `CATCHER_ACTIVE_BALL_COUNT = 9`
- Types:
  - `PhysicsBall { uid: string; number: number; x: number; y: number; vx: number; vy: number; isTarget: boolean }`
  - `ChamberBounds { width: number; height: number }`
- Functions:
  - `shuffleArray<T>(items: T[]): T[]` — Fisher-Yates shuffle (eliminates the fixed top-left bug completely).
  - `getSpeedRangeForCaught(caughtCount: number): { min: number; max: number }` — progressive speed curve:
    - 0: `[105, 135]`, 1: `[120, 155]`, 2: `[135, 175]`, 3: `[155, 195]`, 4: `[175, 220]`, 5: `[200, 250]` px/s.
  - `createInitialChamberBalls(targets: number[], bounds: ChamberBounds): PhysicsBall[]`:
    - Randomly shuffles `targets` and picks 2 guaranteed targets + 7 random distractors (drawn from `1..45` excluding `targets`), then shuffles the combined 9 numbers.
    - Places each ball via rejection sampling (up to 40 attempts) keeping center-to-center distance `>= radius * 2.15` within `[radius + 8, width - radius - 8] × [radius + 8, height - radius - 8]`.
    - Assigns random angle `theta` and speed in `[min, max]`.
  - `spawnReplacementBall(existingBalls: PhysicsBall[], targets: number[], caught: number[], bounds: ChamberBounds): PhysicsBall | null`:
    - Ensures at least `Math.min(2, remainingTargets.length)` uncaught targets are present among `existingBalls`; if fewer, picks a random missing target; otherwise picks a random distractor not currently on screen and not in `targets`.
    - Places at a non-overlapping random coordinate with speed matched to `caught.length`.
  - `accelerateBallsForStage(balls: PhysicsBall[], caughtCount: number): void`:
    - Smoothly scales existing ball velocities into the new `[min, max]` range for `caughtCount` without teleporting positions.
  - `stepChamberPhysics(balls: PhysicsBall[], bounds: ChamberBounds, dtSeconds: number, caughtCount: number): void`:
    - Clamps `dt = Math.min(dtSeconds, 0.05)`.
    - Integrates position, bounces off walls with `±0.08 rad` angular jitter to avoid stagnant loops, resolves pairwise circle-circle elastic collisions, and clamps speed to `[min * 0.9, max * 1.1]`.
  - `clampBallsToBounds(balls: PhysicsBall[], bounds: ChamberBounds): void`:
    - Keeps every ball inside `[radius + 6, width - radius - 6] × [radius + 6, height - radius - 6]`.
  - `findTappedBall(balls: PhysicsBall[], px: number, py: number, targets: number[], caught: number[]): PhysicsBall | null`:
    - Finds all balls with `Math.hypot(b.x - px, b.y - py) <= CATCHER_BALL_RADIUS + CATCHER_HIT_SLOP`.
    - If any hit ball is an uncaught target, returns the closest uncaught target; otherwise returns the closest hit distractor.

**Step 2: Verify TypeScript compilation**
Run: `cd /Users/soowan95/Documents/hactto/hactto-client && npx tsc --noEmit`
Expected: Exit code 0 with no errors.

---

### Task 2: Defensive Web Audio Synthesizer (`catcherSound.ts`)

**Files:**
- Create: `hactto-client/src/components/minigame/catcherSound.ts`

**Step 1: Create `catcherSound.ts` with non-blocking Web Audio synthesis and persisted mute state**
- Storage key: `'hactto_catcher_sfx_muted_v1'`
- Singleton lazy `AudioContext` holder with `webkitAudioContext` fallback.
- `getCatcherMuted(): boolean` / `setCatcherMuted(muted: boolean): void`
- `unlockCatcherAudio(): void` — creates/resumes `AudioContext` inside user gesture (`pointerdown`), handles `'suspended'` and `'interrupted'`, fully wrapped in `try/catch`.
- `playCatchSound(combo: number): void` — ascending pentatonic scale `[523.25, 587.33, 659.25, 783.99, 880.0, 1046.5]` (C5→C6), sine + soft triangle harmonic, 140ms ADSR decay.
- `playMissSound(): void` — soft low downward pitch glide (170Hz → 110Hz, triangle wave, 150ms, low gain `0.12`).
- `playUrgentTickSound(): void` — subtle high woodblock-like click (880Hz, 45ms, gain `0.06`) for the final 5 seconds.
- `playWinFanfare(): void` — quick 4-note major arpeggio (C5, E5, G5, C6 spaced 75ms apart).
- `playLoseSound(): void` — gentle 2-note descending tone (330Hz → 247Hz).

**Step 2: Verify TypeScript compilation**
Run: `cd /Users/soowan95/Documents/hactto/hactto-client && npx tsc --noEmit`
Expected: Exit code 0.

---

### Task 3: GPU-Only Animations CSS (`SpeedLottoCatcher.css`)

**Files:**
- Create: `hactto-client/src/components/minigame/SpeedLottoCatcher.css`

**Step 1: Create `SpeedLottoCatcher.css`**
- `.catcher-chamber-shake` (`@keyframes catcher-shake`: 300ms subtle horizontal shake `±6px → ±4px → 0`, `transform` only).
- `.catcher-ball-enter` (`@keyframes catcher-ball-enter`: 180ms `scale(0.45) → scale(1.06) → scale(1)` + `opacity: 0 → 1`).
- `.catcher-particle` (`@keyframes catcher-particle-burst`: 420ms `translate3d(0, 0, 0) scale(1)` → `translate3d(var(--dx), var(--dy), 0) scale(0.2)` + `opacity: 1 → 0`).
- `.catcher-popup` (`@keyframes catcher-popup-rise`: 650ms `translate3d(-50%, 0, 0) scale(0.85)` → `translate3d(-50%, -34px, 0) scale(1.08)` + `opacity: 1 → 0`).
- Respect `@media (prefers-reduced-motion: reduce)` for shake/burst animations.

---

### Task 4: Standalone `SpeedLottoCatcher.tsx` Component

**Files:**
- Create: `hactto-client/src/components/minigame/SpeedLottoCatcher.tsx`

**Step 1: Implement `SpeedLottoCatcher.tsx`**
- Props:
  ```ts
  export interface SpeedLottoCatcherProps {
    targets: number[];
    onComplete: (
      status: 'WIN' | 'LOSE',
      summaryText: string,
      luckyNumbers: number[],
    ) => void;
  }
  ```
- **HUD Header**:
  - 6 target `LottoBall` (`size="sm"`) with caught checkmark overlay & active cyan ring.
  - Dynamic badge row:
    - Live combo pill (`🔥 2 COMBO` .. `🔥 6 PERFECT!`) when `combo >= 2`.
    - Final-ball hype badge (`⚡ 마지막 1구!`) when `caught.length === 5`.
  - Right controls:
    - Sound mute/unmute icon button (`aria-label="효과음 켜기/끄기"`).
    - Live timer readout (`ref={timerTextRef}`, updated directly inside `rAF` to avoid 10Hz re-renders) + thin animated progress bar (`ref={timerBarRef}`, `scaleX` directly updated in `rAF`).
- **3-Layer Chamber Stage**:
  - **Layer 1 (Outer Stage)**: `ref={stageRef}`, `onPointerDown={handleStagePointerDown}`, `className="relative h-[320px] w-full overflow-hidden rounded-3xl border-2 select-none touch-none sm:h-[380px] ..."`.
  - **Layer 2 (Inner Chamber)**: Applies `catcher-chamber-shake` on miss and subtle red inner vignette when `isUrgent` (`<= 5s`). Contains decorative subtle circular lottery chamber ring watermark (`pointer-events-none`).
  - **Layer 3 (Balls, Particles, Floating Popups)**:
    - Each ball in `renderedBalls`:
      - Outer position `<div>` with `ref={(el) => registerBallEl(b.uid, b.x, b.y, el)}` (synchronously sets `translate3d(x - r, y - r, 0)` on mount — zero `(0,0)` flash!) and `className="absolute top-0 left-0 will-change-transform"`.
      - Inner `<button type="button" onClick={(e) => handleKeyboardBallSelect(e, b.uid)} aria-label={`${b.number}번 로또볼`} className="catcher-ball-enter cursor-pointer rounded-full border-none bg-transparent p-0 focus-visible:ring-2 focus-visible:ring-primary-cyan">`.
      - `<LottoBall number={b.number} size="lg" disableTooltip />`.
    - Burst particles (`BurstParticle[]`, 8 colorful dots per catch using CSS custom properties `--dx`, `--dy`, auto-pruned after 450ms).
    - Floating popups (`FloatingPopup[]`, e.g., `NICE!`, `3x COMBO!`, `-1.5s`, auto-pruned after 680ms).
- **Single `rAF` Game Loop**:
  - Runs while `!finishedRef.current`.
  - Computes `dt = Math.min((now - lastFrame) / 1000, 0.05)`.
  - Decrements `timeLeftMsRef.current`, updates `timerTextRef` and `timerBarRef` directly.
  - Triggers `isUrgent` state once when crossing `<= 5000ms` and plays `playUrgentTickSound()` once per remaining second (`5, 4, 3, 2, 1`).
  - Calls `stepChamberPhysics` and writes `translate3d` to each ball wrapper DOM element in `ballElsRef`.
  - Every `3200ms` (using accumulator `swapAccRef`), swaps 1 random distractor ball for a fresh distractor so the chamber stays dynamic even during pauses.
  - On `timeLeftMsRef.current <= 0`: marks `finishedRef.current = true`, plays `playLoseSound()`, calls `onComplete('LOSE', ...)`.
- **Pointer & Keyboard Input**:
  - `handleStagePointerDown`: calls `unlockCatcherAudio()`, reads `stageRef.current.getBoundingClientRect()`, computes `(px, py)`, calls `findTappedBall`, and delegates to `processBallHit(hitBall)`.
  - `processBallHit`:
    - **Target hit**: adds to `caughtRef`, increments `comboRef`, plays `playCatchSound(combo)`, spawns 8 burst particles + popup, checks win (`caught.length === targets.length` → `playWinFanfare()` + `onComplete('WIN', ...)`). Otherwise removes caught ball, spawns replacement ball via `spawnReplacementBall`, calls `accelerateBallsForStage`, and updates `renderedBalls` state.
    - **Distractor hit**: resets `comboRef = 0`, subtracts `1500ms` from `timeLeftMsRef`, plays `playMissSound()`, triggers inner chamber `shake` + red flash (320ms), spawns `-1.5s` popup, and nudges the tapped distractor away.
- **Cleanup**:
  - `cancelAnimationFrame`, `ResizeObserver.disconnect()`, and clearing any pending timeout IDs on unmount.

**Step 2: Verify TypeScript compilation**
Run: `cd /Users/soowan95/Documents/hactto/hactto-client && npx tsc --noEmit`
Expected: Exit code 0.

---

### Task 5: Integrate `SpeedLottoCatcher` into `Minigame.tsx`

**Files:**
- Modify: `hactto-client/src/pages/Dashboard/Minigame.tsx`

**Step 1: Replace inline CATCHER logic and JSX in `Minigame.tsx`**
- Import `SpeedLottoCatcher` from `../../components/minigame/SpeedLottoCatcher`.
- Update `MINIGAME_LIST` `CATCHER` description to describe the real-time bouncing chamber & combo feel.
- Remove obsolete inline CATCHER state/helpers:
  - `FloatingBall` interface
  - `catcherCaught`, `catcherTimeLeftMs`, `catcherBalls`, `catcherPenaltyFlash`, `catcherTimerRef`
  - `spawnCatcherWave` callback
  - CATCHER `useEffect` (lines ~842-878)
  - `handleCatcherBallTap` handler (lines ~1038-1065)
- Keep `catcherTargets` and add `catcherSessionKey` (incremented inside `startGame('CATCHER')` so restarting cleanly resets the component).
- Replace lines ~2147-2230 with:
  ```tsx
  {activeGame === 'CATCHER' && !gameResult && (
    <SpeedLottoCatcher
      key={catcherSessionKey}
      targets={catcherTargets}
      onComplete={(status, summaryText, luckyNumbers) =>
        completeGame(status, 'CATCHER', summaryText, luckyNumbers)
      }
    />
  )}
  ```

---

### Task 6: Verification (Lint, Format, Build & Interactive Smoke Check)

**Step 1: Run Prettier & ESLint**
Run: `cd /Users/soowan95/Documents/hactto/hactto-client && npm run format && npm run lint`
Expected: Exit code 0, zero lint errors/warnings.

**Step 2: Run full TypeScript + Vite production build**
Run: `cd /Users/soowan95/Documents/hactto/hactto-client && npm run build`
Expected: `tsc -b && vite build` succeeds cleanly.

**Step 3: Manual/Browser Verification Checklist**
- Start dev server and open `/minigame` → select **스피드 로또 캐처**.
- Verify target balls appear at **random positions** across the chamber (no longer fixed at top-left).
- Verify smooth 60fps bouncing off all 4 walls and between balls, with no `(0,0)` mount flash.
- Verify catching a target ball pops particles, increments combo badge, increases chamber speed, and plays ascending chime.
- Verify tapping a wrong ball triggers `-1.5s`, inner chamber shake, red flash, combo reset, and soft low tone without shifting pointer coordinates.
- Verify mute toggle persists across restart.
- Verify reaching 6/6 triggers WIN modal + HON reward flow cleanly, and running out of time triggers LOSE modal + restart cleanly.
- Verify mobile viewport (~375px width) allows page scrolling outside the chamber and responsive taps inside the chamber.
