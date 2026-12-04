import React, { useState, useEffect, useRef, useCallback } from 'react';
import { LottoBall } from '../LottoBall';
import {
  CATCHER_BALL_RADIUS,
  CATCHER_DURATION_MS,
  CATCHER_PENALTY_MS,
  accelerateBallsForStage,
  clampBallsToBounds,
  createInitialChamberBalls,
  findTappedBall,
  spawnReplacementBall,
  stepChamberPhysics,
  swapOneRandomDistractor,
  type ChamberBounds,
  type PhysicsBall,
} from './catcherPhysics';
import {
  getCatcherMuted,
  playCatchSound,
  playLoseSound,
  playMissSound,
  playUrgentTickSound,
  playWinFanfare,
  setCatcherMuted,
  unlockCatcherAudio,
} from './catcherSound';
import './SpeedLottoCatcher.css';

export interface SpeedLottoCatcherProps {
  targets: number[];
  onComplete: (
    status: 'WIN' | 'LOSE',
    summaryText: string,
    luckyNumbers: number[],
  ) => void;
}

interface RenderedBall {
  uid: string;
  number: number;
  initialX: number;
  initialY: number;
}

interface BurstParticle {
  id: string;
  x: number;
  y: number;
  dx: number;
  dy: number;
  color: string;
}

interface FloatingPopup {
  id: string;
  x: number;
  y: number;
  text: string;
  tone: 'hit' | 'combo' | 'miss';
}

const DEFAULT_BOUNDS: ChamberBounds = { width: 580, height: 340 };
const PARTICLE_COLORS = [
  '#22d3ee',
  '#fbbf24',
  '#34d399',
  '#f472b6',
  '#a78bfa',
  '#38bdf8',
];
const DISTRACTOR_SWAP_INTERVAL_MS = 3200;

function toRenderedBalls(balls: readonly PhysicsBall[]): RenderedBall[] {
  return balls.map((b) => ({
    uid: b.uid,
    number: b.number,
    initialX: b.x,
    initialY: b.y,
  }));
}

function getBallBurstColor(num: number): string {
  if (num <= 10) return '#fbbf24';
  if (num <= 20) return '#38bdf8';
  if (num <= 30) return '#fb7185';
  if (num <= 40) return '#94a3b8';
  return '#34d399';
}

export function SpeedLottoCatcher({
  targets,
  onComplete,
}: SpeedLottoCatcherProps) {
  const [caught, setCaught] = useState<number[]>([]);
  const [combo, setCombo] = useState<number>(0);
  const [isUrgent, setIsUrgent] = useState<boolean>(false);
  const [penaltyFlash, setPenaltyFlash] = useState<boolean>(false);
  const [isShaking, setIsShaking] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(() => getCatcherMuted());
  const [particles, setParticles] = useState<BurstParticle[]>([]);
  const [popups, setPopups] = useState<FloatingPopup[]>([]);

  // Initial physics state created once per mount (component is keyed per session)
  const [initialBalls] = useState<PhysicsBall[]>(() =>
    createInitialChamberBalls(targets, DEFAULT_BOUNDS),
  );
  const [renderedBalls, setRenderedBalls] = useState<RenderedBall[]>(() =>
    toRenderedBalls(initialBalls),
  );

  const stageRef = useRef<HTMLDivElement | null>(null);
  const timerTextRef = useRef<HTMLSpanElement | null>(null);
  const timerBarRef = useRef<HTMLDivElement | null>(null);
  const ballElsRef = useRef<Map<string, HTMLDivElement>>(new Map());

  const boundsRef = useRef<ChamberBounds>({ ...DEFAULT_BOUNDS });
  const ballsRef = useRef<PhysicsBall[]>(initialBalls);
  const caughtRef = useRef<number[]>([]);
  const comboRef = useRef<number>(0);
  const timeLeftMsRef = useRef<number>(CATCHER_DURATION_MS);
  const finishedRef = useRef<boolean>(false);
  const urgentTriggeredRef = useRef<boolean>(false);
  const lastTickSecondRef = useRef<number>(6);
  const swapAccMsRef = useRef<number>(0);
  const timeoutsRef = useRef<number[]>([]);
  const effectSeqRef = useRef<number>(0);
  const onCompleteRef = useRef(onComplete);

  useEffect(() => {
    onCompleteRef.current = onComplete;
  }, [onComplete]);

  const scheduleTimeout = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timeoutsRef.current = timeoutsRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timeoutsRef.current.push(id);
    return id;
  }, []);

  const syncDomPositions = useCallback(() => {
    const els = ballElsRef.current;
    for (const ball of ballsRef.current) {
      const el = els.get(ball.uid);
      if (el) {
        const tx = ball.x - CATCHER_BALL_RADIUS;
        const ty = ball.y - CATCHER_BALL_RADIUS;
        el.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
      }
    }
  }, []);

  const syncTimerDom = useCallback(() => {
    const ms = Math.max(0, timeLeftMsRef.current);
    if (timerTextRef.current) {
      timerTextRef.current.textContent = `${(ms / 1000).toFixed(1)}s`;
    }
    if (timerBarRef.current) {
      const ratio = Math.min(1, Math.max(0, ms / CATCHER_DURATION_MS));
      timerBarRef.current.style.transform = `scaleX(${ratio})`;
    }
  }, []);

  // Synchronous initial transform on mount prevents (0, 0) mount flash
  const registerBallEl = useCallback(
    (
      uid: string,
      initialX: number,
      initialY: number,
      el: HTMLDivElement | null,
    ) => {
      if (el) {
        ballElsRef.current.set(uid, el);
        const liveBall = ballsRef.current.find((b) => b.uid === uid);
        const x = liveBall ? liveBall.x : initialX;
        const y = liveBall ? liveBall.y : initialY;
        el.style.transform = `translate3d(${x - CATCHER_BALL_RADIUS}px, ${y - CATCHER_BALL_RADIUS}px, 0)`;
      } else {
        ballElsRef.current.delete(uid);
      }
    },
    [],
  );

  const spawnHitEffects = useCallback(
    (x: number, y: number, ballNumber: number, nextCombo: number) => {
      effectSeqRef.current += 1;
      const batchId = `fx-${effectSeqRef.current}`;
      const baseColor = getBallBurstColor(ballNumber);
      const count = 8;

      const createdParticles: BurstParticle[] = Array.from(
        { length: count },
        (_, i) => {
          const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
          const dist = 28 + Math.random() * 24;
          return {
            id: `${batchId}-p-${i}`,
            x,
            y,
            dx: Math.round(Math.cos(angle) * dist),
            dy: Math.round(Math.sin(angle) * dist),
            color:
              i % 2 === 0
                ? baseColor
                : PARTICLE_COLORS[i % PARTICLE_COLORS.length],
          };
        },
      );

      const popup: FloatingPopup = {
        id: `${batchId}-pop`,
        x,
        y: Math.max(24, y - 14),
        text: nextCombo >= 2 ? `${nextCombo}x COMBO!` : 'CATCH!',
        tone: nextCombo >= 2 ? 'combo' : 'hit',
      };

      setParticles((prev) => [...prev, ...createdParticles]);
      setPopups((prev) => [...prev, popup]);

      scheduleTimeout(() => {
        setParticles((prev) =>
          prev.filter((p) => !p.id.startsWith(`${batchId}-p-`)),
        );
      }, 450);

      scheduleTimeout(() => {
        setPopups((prev) => prev.filter((p) => p.id !== popup.id));
      }, 680);
    },
    [scheduleTimeout],
  );

  const spawnMissEffect = useCallback(
    (x: number, y: number) => {
      effectSeqRef.current += 1;
      const popupId = `miss-${effectSeqRef.current}`;
      const popup: FloatingPopup = {
        id: popupId,
        x,
        y: Math.max(24, y - 10),
        text: '-1.5s',
        tone: 'miss',
      };

      setPopups((prev) => [...prev, popup]);
      setPenaltyFlash(true);
      setIsShaking(false);
      window.requestAnimationFrame(() => {
        if (!finishedRef.current) {
          setIsShaking(true);
        }
      });

      scheduleTimeout(() => {
        setPenaltyFlash(false);
        setIsShaking(false);
      }, 320);
      scheduleTimeout(() => {
        setPopups((prev) => prev.filter((p) => p.id !== popupId));
      }, 680);
    },
    [scheduleTimeout],
  );

  const processBallHit = useCallback(
    (hitBall: PhysicsBall) => {
      if (finishedRef.current) return;

      const isTarget = targets.includes(hitBall.number);
      if (isTarget) {
        if (caughtRef.current.includes(hitBall.number)) return;

        const nextCaught = [...caughtRef.current, hitBall.number];
        caughtRef.current = nextCaught;
        const nextCombo = comboRef.current + 1;
        comboRef.current = nextCombo;

        setCaught(nextCaught);
        setCombo(nextCombo);
        playCatchSound(nextCombo);
        spawnHitEffects(hitBall.x, hitBall.y, hitBall.number, nextCombo);

        if (nextCaught.length >= targets.length) {
          finishedRef.current = true;
          playWinFanfare();
          const remainingSec = (
            Math.max(0, timeLeftMsRef.current) / 1000
          ).toFixed(1);
          onCompleteRef.current(
            'WIN',
            `남은 시간 ${remainingSec}초를 남기고 타겟 당첨볼 6개를 모두 포획했습니다!`,
            targets,
          );
          return;
        }

        // Remove caught ball, smoothly accelerate remaining balls, and spawn 1 replacement
        const remaining = ballsRef.current.filter((b) => b.uid !== hitBall.uid);
        accelerateBallsForStage(remaining, nextCaught.length);
        const replacement = spawnReplacementBall(
          remaining,
          targets,
          nextCaught,
          boundsRef.current,
        );
        const nextBalls = replacement ? [...remaining, replacement] : remaining;
        ballsRef.current = nextBalls;
        setRenderedBalls(toRenderedBalls(nextBalls));
      } else {
        comboRef.current = 0;
        setCombo(0);
        playMissSound();
        spawnMissEffect(hitBall.x, hitBall.y);

        // Nudge tapped distractor away for tactile feedback
        hitBall.vx = -hitBall.vx * 1.1;
        hitBall.vy = -hitBall.vy * 1.1;

        timeLeftMsRef.current = Math.max(
          0,
          timeLeftMsRef.current - CATCHER_PENALTY_MS,
        );
        syncTimerDom();

        if (timeLeftMsRef.current <= 0) {
          finishedRef.current = true;
          playLoseSound();
          onCompleteRef.current(
            'LOSE',
            `제한시간 25초가 종료되었습니다! (${caughtRef.current.length} / 6개 포획)`,
            targets,
          );
        }
      }
    },
    [spawnHitEffects, spawnMissEffect, syncTimerDom, targets],
  );

  // Layer 1 pointer handler: circular hit slop + target priority, immune to inner chamber shake
  const handleStagePointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (finishedRef.current) return;
      unlockCatcherAudio();

      const stage = stageRef.current;
      if (!stage) return;

      const rect = stage.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;

      const hit = findTappedBall(
        ballsRef.current,
        px,
        py,
        targets,
        caughtRef.current,
      );
      if (hit) {
        processBallHit(hit);
      }
    },
    [processBallHit, targets],
  );

  // Keyboard-only fallback (detail === 0) to prevent pointer/click double-firing
  const handleKeyboardBallSelect = useCallback(
    (e: React.MouseEvent<HTMLButtonElement>, uid: string) => {
      if (e.detail !== 0 || finishedRef.current) return;
      unlockCatcherAudio();
      const ball = ballsRef.current.find((b) => b.uid === uid);
      if (ball) {
        processBallHit(ball);
      }
    },
    [processBallHit],
  );

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      setCatcherMuted(next);
      if (!next) {
        unlockCatcherAudio();
      }
      return next;
    });
  }, []);

  // ResizeObserver: keep chamber bounds accurate and clamp balls inside on mobile resize
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const updateBounds = () => {
      const width = stage.clientWidth;
      const height = stage.clientHeight;
      if (width > 0 && height > 0) {
        boundsRef.current = { width, height };
        clampBallsToBounds(ballsRef.current, boundsRef.current);
        syncDomPositions();
      }
    };

    updateBounds();

    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(updateBounds);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [syncDomPositions]);

  // Single rAF loop: physics, timer DOM update, urgent ticks, and periodic distractor refresh
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    syncTimerDom();
    syncDomPositions();

    const frame = (now: number) => {
      if (finishedRef.current) return;

      const rawDtMs = now - lastTime;
      lastTime = now;
      const clampedDtMs = Math.min(Math.max(rawDtMs, 0), 50);

      timeLeftMsRef.current = Math.max(0, timeLeftMsRef.current - clampedDtMs);
      syncTimerDom();

      if (timeLeftMsRef.current <= 5000) {
        if (!urgentTriggeredRef.current) {
          urgentTriggeredRef.current = true;
          setIsUrgent(true);
        }
        const wholeSec = Math.ceil(timeLeftMsRef.current / 1000);
        if (wholeSec > 0 && wholeSec < lastTickSecondRef.current) {
          lastTickSecondRef.current = wholeSec;
          playUrgentTickSound();
        }
      }

      if (timeLeftMsRef.current <= 0) {
        finishedRef.current = true;
        playLoseSound();
        onCompleteRef.current(
          'LOSE',
          `제한시간 25초가 종료되었습니다! (${caughtRef.current.length} / 6개 포획)`,
          targets,
        );
        return;
      }

      stepChamberPhysics(
        ballsRef.current,
        boundsRef.current,
        clampedDtMs / 1000,
        caughtRef.current.length,
      );
      syncDomPositions();

      swapAccMsRef.current += clampedDtMs;
      if (swapAccMsRef.current >= DISTRACTOR_SWAP_INTERVAL_MS) {
        swapAccMsRef.current = 0;
        const swapped = swapOneRandomDistractor(
          ballsRef.current,
          targets,
          caughtRef.current,
          boundsRef.current,
        );
        if (swapped) {
          ballsRef.current = swapped;
          setRenderedBalls(toRenderedBalls(swapped));
        }
      }

      rafId = window.requestAnimationFrame(frame);
    };

    rafId = window.requestAnimationFrame(frame);

    return () => {
      window.cancelAnimationFrame(rafId);
      for (const id of timeoutsRef.current) {
        window.clearTimeout(id);
      }
      timeoutsRef.current = [];
    };
  }, [syncDomPositions, syncTimerDom, targets]);

  const isFinalBall = caught.length === targets.length - 1;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      {/* 상단 타겟 볼 HUD & 타이머 */}
      <div className="flex flex-col gap-3 rounded-2xl border border-glass-border bg-surface p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-extrabold text-muted">
                포획해야 할 타겟 당첨번호 ({caught.length} / {targets.length}개
                완료)
              </span>
              {combo >= 2 && (
                <span className="inline-flex items-center rounded-full bg-amber-500/15 px-2 py-0.5 text-[0.7rem] font-extrabold text-amber-500">
                  🔥 {combo} COMBO
                </span>
              )}
              {isFinalBall && (
                <span className="inline-flex items-center rounded-full bg-primary-cyan/15 px-2 py-0.5 text-[0.7rem] font-extrabold text-primary-cyan">
                  ⚡ 마지막 1구! 스피드 UP
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {targets.map((num) => {
                const isCaught = caught.includes(num);
                return (
                  <div
                    key={num}
                    className={`relative transition-all ${
                      isCaught
                        ? 'scale-95 opacity-35 grayscale'
                        : 'scale-105 rounded-full ring-2 ring-primary-cyan'
                    }`}
                  >
                    <LottoBall number={num} size="sm" disableTooltip />
                    {isCaught && (
                      <span className="absolute inset-0 flex items-center justify-center rounded-full bg-emerald-500/80 text-xs font-extrabold text-white">
                        ✓
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end sm:gap-1">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleToggleMute}
                aria-label={muted ? '효과음 켜기' : '효과음 끄기'}
                title={muted ? '효과음 켜기' : '효과음 끄기'}
                className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-glass-border bg-card text-muted transition-colors hover:border-primary-cyan/40 hover:text-main"
              >
                {muted ? (
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                    <line x1="23" y1="9" x2="17" y2="15" />
                    <line x1="17" y1="9" x2="23" y2="15" />
                  </svg>
                ) : (
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                    <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                    <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
                  </svg>
                )}
              </button>
              <span className="text-xs font-bold text-muted">
                남은 제한시간
              </span>
            </div>

            <span
              ref={timerTextRef}
              className={`font-display text-2xl font-extrabold tabular-nums ${
                isUrgent ? 'animate-pulse text-error' : 'text-primary-cyan'
              }`}
            >
              {(CATCHER_DURATION_MS / 1000).toFixed(1)}s
            </span>
          </div>
        </div>

        {/* 실시간 타이머 프로그레스 바 */}
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-card">
          <div
            ref={timerBarRef}
            style={{ transformOrigin: 'left center' }}
            className={`h-full w-full rounded-full transition-colors ${
              isUrgent ? 'bg-error' : 'bg-primary-cyan'
            }`}
          />
        </div>
      </div>

      {/* Layer 1: 고정 외부 스테이지 (포인터 좌표 측정 기준, 흔들림 미적용) */}
      <div
        ref={stageRef}
        onPointerDown={handleStagePointerDown}
        className={`relative h-[320px] w-full touch-none overflow-hidden rounded-3xl border-2 transition-colors select-none sm:h-[380px] ${
          penaltyFlash
            ? 'border-error bg-error/10'
            : isUrgent
              ? 'border-error/60 bg-gradient-to-b from-surface/90 to-card'
              : 'border-glass-border bg-gradient-to-b from-surface/90 to-card'
        }`}
      >
        {/* Layer 2: 내부 챔버 (흔들림 애니메이션 + 장식 링 + 긴박 비네트) */}
        <div
          className={`relative h-full w-full ${
            isShaking ? 'catcher-chamber-shake' : ''
          }`}
        >
          {/* 배경 추첨 챔버 원형 가이드 장식 */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-56 w-56 rounded-full border border-dashed border-glass-border/60 sm:h-64 sm:w-64" />
          </div>

          {isUrgent && (
            <div className="pointer-events-none absolute inset-0 rounded-3xl ring-4 ring-error/25 ring-inset" />
          )}

          <div className="pointer-events-none absolute top-3 left-4 z-10 text-[0.72rem] font-semibold text-dim">
            움직이는 타겟 볼만 터치하세요! (오답 -1.5초)
          </div>

          {/* Layer 3: 물리 볼 래퍼 (rAF가 translate3d 단독 소유) */}
          {renderedBalls.map((b) => (
            <div
              key={b.uid}
              ref={(el) => registerBallEl(b.uid, b.initialX, b.initialY, el)}
              className="absolute top-0 left-0 will-change-transform"
            >
              <button
                type="button"
                onClick={(e) => handleKeyboardBallSelect(e, b.uid)}
                aria-label={`${b.number}번 로또볼`}
                className="catcher-ball-enter block cursor-pointer rounded-full border-none bg-transparent p-0 transition-transform active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-cyan"
              >
                <LottoBall number={b.number} size="lg" disableTooltip />
              </button>
            </div>
          ))}

          {/* 포획 파티클 버스트 */}
          {particles.map((p) => (
            <span
              key={p.id}
              style={
                {
                  left: `${p.x}px`,
                  top: `${p.y}px`,
                  backgroundColor: p.color,
                  '--dx': `${p.dx}px`,
                  '--dy': `${p.dy}px`,
                } as React.CSSProperties
              }
              className="catcher-particle pointer-events-none absolute h-2.5 w-2.5 rounded-full shadow-xs"
            />
          ))}

          {/* 플로팅 콤보 / 오답 팝업 */}
          {popups.map((pop) => (
            <span
              key={pop.id}
              style={{ left: `${pop.x}px`, top: `${pop.y}px` }}
              className={`catcher-popup pointer-events-none absolute z-20 font-display text-sm font-extrabold whitespace-nowrap drop-shadow-xs ${
                pop.tone === 'miss'
                  ? 'text-error'
                  : pop.tone === 'combo'
                    ? 'text-amber-500'
                    : 'text-emerald-500'
              }`}
            >
              {pop.text}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default SpeedLottoCatcher;
