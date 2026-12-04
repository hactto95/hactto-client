export const CATCHER_BALL_RADIUS = 24;
export const CATCHER_HIT_SLOP = 10;
export const CATCHER_DURATION_MS = 25000;
export const CATCHER_PENALTY_MS = 1500;
export const CATCHER_ACTIVE_BALL_COUNT = 9;

export interface ChamberBounds {
  width: number;
  height: number;
}

export interface PhysicsBall {
  uid: string;
  number: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  isTarget: boolean;
}

let uidCounter = 0;

function nextBallUid(num: number): string {
  uidCounter += 1;
  return `cb-${num}-${Date.now()}-${uidCounter}`;
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

export function getSpeedRangeForCaught(caughtCount: number): {
  min: number;
  max: number;
} {
  switch (Math.min(5, Math.max(0, caughtCount))) {
    case 0:
      return { min: 105, max: 135 };
    case 1:
      return { min: 120, max: 155 };
    case 2:
      return { min: 135, max: 175 };
    case 3:
      return { min: 155, max: 195 };
    case 4:
      return { min: 175, max: 220 };
    default:
      return { min: 200, max: 250 };
  }
}

function createRandomVelocity(caughtCount: number): { vx: number; vy: number } {
  const { min, max } = getSpeedRangeForCaught(caughtCount);
  const speed = min + Math.random() * (max - min);
  // Avoid near-pure horizontal/vertical trajectories for livelier bounces
  const angle = Math.random() * Math.PI * 2;
  return {
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
  };
}

function findNonOverlappingPosition(
  existing: readonly Pick<PhysicsBall, 'x' | 'y'>[],
  bounds: ChamberBounds,
): { x: number; y: number } {
  const pad = CATCHER_BALL_RADIUS + 8;
  const minX = pad;
  const maxX = Math.max(minX + 1, bounds.width - pad);
  const minY = pad;
  const maxY = Math.max(minY + 1, bounds.height - pad);
  const minDist = CATCHER_BALL_RADIUS * 2.15;

  let bestPos = {
    x: minX + Math.random() * (maxX - minX),
    y: minY + Math.random() * (maxY - minY),
  };
  let bestMinDist = -1;

  for (let attempt = 0; attempt < 40; attempt += 1) {
    const x = minX + Math.random() * (maxX - minX);
    const y = minY + Math.random() * (maxY - minY);

    let closest = Infinity;
    for (const other of existing) {
      const d = Math.hypot(x - other.x, y - other.y);
      if (d < closest) closest = d;
    }

    if (closest >= minDist) {
      return { x, y };
    }
    if (closest > bestMinDist) {
      bestMinDist = closest;
      bestPos = { x, y };
    }
  }

  return bestPos;
}

function pickRandomDistractors(
  count: number,
  excludedNumbers: ReadonlySet<number>,
): number[] {
  const pool: number[] = [];
  for (let n = 1; n <= 45; n += 1) {
    if (!excludedNumbers.has(n)) {
      pool.push(n);
    }
  }
  return shuffleArray(pool).slice(0, count);
}

export function createInitialChamberBalls(
  targets: readonly number[],
  bounds: ChamberBounds,
): PhysicsBall[] {
  const targetSet = new Set(targets);
  const shuffledTargets = shuffleArray(targets);
  const guaranteedTargets = shuffledTargets.slice(
    0,
    Math.min(2, shuffledTargets.length),
  );
  const distractors = pickRandomDistractors(
    CATCHER_ACTIVE_BALL_COUNT - guaranteedTargets.length,
    targetSet,
  );

  // Full Fisher-Yates shuffle ensures targets are never anchored to a fixed slot
  const combinedNumbers = shuffleArray([...guaranteedTargets, ...distractors]);

  const balls: PhysicsBall[] = [];
  for (const num of combinedNumbers) {
    const pos = findNonOverlappingPosition(balls, bounds);
    const vel = createRandomVelocity(0);
    balls.push({
      uid: nextBallUid(num),
      number: num,
      x: pos.x,
      y: pos.y,
      vx: vel.vx,
      vy: vel.vy,
      isTarget: targetSet.has(num),
    });
  }
  return balls;
}

export function spawnReplacementBall(
  existingBalls: readonly PhysicsBall[],
  targets: readonly number[],
  caught: readonly number[],
  bounds: ChamberBounds,
): PhysicsBall | null {
  const caughtSet = new Set(caught);
  const targetSet = new Set(targets);
  const onScreenNumbers = new Set(existingBalls.map((b) => b.number));

  const remainingTargets = targets.filter((n) => !caughtSet.has(n));
  if (remainingTargets.length === 0) return null;

  const activeTargetsOnScreen = existingBalls.filter(
    (b) => targetSet.has(b.number) && !caughtSet.has(b.number),
  );
  const desiredTargetsOnScreen = Math.min(2, remainingTargets.length);

  let nextNumber: number | null = null;
  if (activeTargetsOnScreen.length < desiredTargetsOnScreen) {
    const offScreenTargets = shuffleArray(
      remainingTargets.filter((n) => !onScreenNumbers.has(n)),
    );
    if (offScreenTargets.length > 0) {
      nextNumber = offScreenTargets[0];
    }
  }

  if (nextNumber === null) {
    const excluded = new Set<number>([...targetSet, ...onScreenNumbers]);
    const distractors = pickRandomDistractors(1, excluded);
    if (distractors.length === 0) return null;
    nextNumber = distractors[0];
  }

  const pos = findNonOverlappingPosition(existingBalls, bounds);
  const vel = createRandomVelocity(caught.length);

  return {
    uid: nextBallUid(nextNumber),
    number: nextNumber,
    x: pos.x,
    y: pos.y,
    vx: vel.vx,
    vy: vel.vy,
    isTarget: targetSet.has(nextNumber),
  };
}

export function swapOneRandomDistractor(
  existingBalls: readonly PhysicsBall[],
  targets: readonly number[],
  caught: readonly number[],
  bounds: ChamberBounds,
): PhysicsBall[] | null {
  const targetSet = new Set(targets);
  const distractorIndices: number[] = [];
  existingBalls.forEach((b, idx) => {
    if (!targetSet.has(b.number)) {
      distractorIndices.push(idx);
    }
  });
  if (distractorIndices.length === 0) return null;

  const removeIdx =
    distractorIndices[Math.floor(Math.random() * distractorIndices.length)];
  const remaining = existingBalls.filter((_, idx) => idx !== removeIdx);
  const replacement = spawnReplacementBall(remaining, targets, caught, bounds);
  if (!replacement) return null;
  return [...remaining, replacement];
}

export function accelerateBallsForStage(
  balls: PhysicsBall[],
  caughtCount: number,
): void {
  const { min, max } = getSpeedRangeForCaught(caughtCount);
  const targetSpeed = min + (max - min) * 0.55;
  for (const ball of balls) {
    const currentSpeed = Math.hypot(ball.vx, ball.vy);
    if (currentSpeed < 1e-3) {
      const vel = createRandomVelocity(caughtCount);
      ball.vx = vel.vx;
      ball.vy = vel.vy;
    } else if (currentSpeed < min) {
      const scale = targetSpeed / currentSpeed;
      ball.vx *= scale;
      ball.vy *= scale;
    } else if (currentSpeed > max * 1.15) {
      const scale = max / currentSpeed;
      ball.vx *= scale;
      ball.vy *= scale;
    }
  }
}

export function clampBallsToBounds(
  balls: PhysicsBall[],
  bounds: ChamberBounds,
): void {
  const pad = CATCHER_BALL_RADIUS + 6;
  const minX = pad;
  const maxX = Math.max(minX, bounds.width - pad);
  const minY = pad;
  const maxY = Math.max(minY, bounds.height - pad);

  for (const ball of balls) {
    if (ball.x < minX) ball.x = minX;
    if (ball.x > maxX) ball.x = maxX;
    if (ball.y < minY) ball.y = minY;
    if (ball.y > maxY) ball.y = maxY;
  }
}

function jitterVelocityAngle(ball: PhysicsBall, maxRad: number): void {
  const speed = Math.hypot(ball.vx, ball.vy);
  if (speed < 1e-3) return;
  const angle =
    Math.atan2(ball.vy, ball.vx) + (Math.random() - 0.5) * 2 * maxRad;
  ball.vx = Math.cos(angle) * speed;
  ball.vy = Math.sin(angle) * speed;
}

export function stepChamberPhysics(
  balls: PhysicsBall[],
  bounds: ChamberBounds,
  rawDtSeconds: number,
  caughtCount: number,
): void {
  const dt = Math.min(Math.max(rawDtSeconds, 0), 0.05);
  const pad = CATCHER_BALL_RADIUS + 6;
  const minX = pad;
  const maxX = Math.max(minX, bounds.width - pad);
  const minY = pad;
  const maxY = Math.max(minY, bounds.height - pad);

  // 1. Integrate position & wall reflections
  for (const ball of balls) {
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    let bounced = false;
    if (ball.x < minX) {
      ball.x = minX;
      ball.vx = Math.abs(ball.vx);
      bounced = true;
    } else if (ball.x > maxX) {
      ball.x = maxX;
      ball.vx = -Math.abs(ball.vx);
      bounced = true;
    }

    if (ball.y < minY) {
      ball.y = minY;
      ball.vy = Math.abs(ball.vy);
      bounced = true;
    } else if (ball.y > maxY) {
      ball.y = maxY;
      ball.vy = -Math.abs(ball.vy);
      bounced = true;
    }

    if (bounced) {
      jitterVelocityAngle(ball, 0.08);
    }
  }

  // 2. Soft elastic ball-to-ball collisions
  const minDist = CATCHER_BALL_RADIUS * 2;
  for (let i = 0; i < balls.length; i += 1) {
    for (let j = i + 1; j < balls.length; j += 1) {
      const a = balls[i];
      const b = balls[j];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 0 && dist < minDist) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = (minDist - dist) * 0.5;

        a.x -= nx * overlap;
        a.y -= ny * overlap;
        b.x += nx * overlap;
        b.y += ny * overlap;

        const dvx = b.vx - a.vx;
        const dvy = b.vy - a.vy;
        const relVel = dvx * nx + dvy * ny;

        if (relVel < 0) {
          const impulse = -relVel;
          a.vx -= impulse * nx;
          a.vy -= impulse * ny;
          b.vx += impulse * nx;
          b.vy += impulse * ny;
        }
      }
    }
  }

  // 3. Keep speeds inside comfortable stage range & clamp to bounds
  const { min, max } = getSpeedRangeForCaught(caughtCount);
  const minAllowed = min * 0.9;
  const maxAllowed = max * 1.1;

  for (const ball of balls) {
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > 1e-3) {
      if (speed < minAllowed) {
        const s = minAllowed / speed;
        ball.vx *= s;
        ball.vy *= s;
      } else if (speed > maxAllowed) {
        const s = maxAllowed / speed;
        ball.vx *= s;
        ball.vy *= s;
      }
    }
  }

  clampBallsToBounds(balls, bounds);
}

export function findTappedBall(
  balls: readonly PhysicsBall[],
  px: number,
  py: number,
  targets: readonly number[],
  caught: readonly number[],
): PhysicsBall | null {
  const hitRadius = CATCHER_BALL_RADIUS + CATCHER_HIT_SLOP;
  const targetSet = new Set(targets);
  const caughtSet = new Set(caught);

  let bestTarget: PhysicsBall | null = null;
  let bestTargetDist = Infinity;
  let bestDistractor: PhysicsBall | null = null;
  let bestDistractorDist = Infinity;

  for (const ball of balls) {
    const dist = Math.hypot(ball.x - px, ball.y - py);
    if (dist > hitRadius) continue;

    if (targetSet.has(ball.number) && !caughtSet.has(ball.number)) {
      if (dist < bestTargetDist) {
        bestTargetDist = dist;
        bestTarget = ball;
      }
    } else if (dist < bestDistractorDist) {
      bestDistractorDist = dist;
      bestDistractor = ball;
    }
  }

  return bestTarget ?? bestDistractor;
}
