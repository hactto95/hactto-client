import React, { useEffect, useRef, useState } from 'react';
import { RemotionFrameProvider, Sequence } from './primitives';
import {
  isTriviaDayType,
  type ShortsManifest,
} from './types/shorts-manifest.types';
import { TuesdayTriviaShorts } from './compositions/TuesdayTriviaShorts';
import { FridayRecommendShorts } from './compositions/FridayRecommendShorts';
import { SaturdayWeatherShorts } from './compositions/SaturdayWeatherShorts';
import { SundayReviewShorts } from './compositions/SundayReviewShorts';
import { EveningDataShorts } from './compositions/EveningDataShorts';
import { EveningSimSignalShorts } from './compositions/EveningSimSignalShorts';
import { FridayPremiumShorts } from './compositions/FridayPremiumShorts';
import { SaturdayUserWinnersShorts } from './compositions/SaturdayUserWinnersShorts';
import { ShortsProgressBar } from './components/ShortsProgressBar';
import { WeeklyScheduleIntro } from './components/WeeklyScheduleIntro';
import { resolveBgmTrackPath } from './utils/bgm';

export const HacttoShortsComposition: React.FC<{
  manifest: ShortsManifest;
  frame: number;
}> = ({ manifest, frame }) => {
  const fps = manifest.fps || 30;
  const totalFrames = Math.max(manifest.totalFrames || 900, 150);
  const weeklyIntroScene = manifest.scenes.find(
    (s) =>
      s.id === 'scene-weekly-intro' || s.visualData?.phase === 'WEEKLY_INTRO',
  );
  const isWeeklyIntroActive = Boolean(
    weeklyIntroScene &&
    frame >= weeklyIntroScene.startFrame &&
    frame < weeklyIntroScene.startFrame + weeklyIntroScene.durationInFrames,
  );

  return (
    <RemotionFrameProvider
      value={{
        frame,
        fps,
        width: 1080,
        height: 1920,
        durationInFrames: totalFrames,
      }}
    >
      <div style={{ position: 'relative', width: 1080, height: 1920 }}>
        {isWeeklyIntroActive && weeklyIntroScene ? (
          <Sequence
            from={weeklyIntroScene.startFrame}
            durationInFrames={weeklyIntroScene.durationInFrames}
          >
            <WeeklyScheduleIntro
              dayType={manifest.dayType}
              episode={manifest.episode}
            />
          </Sequence>
        ) : (
          <>
            {isTriviaDayType(manifest.dayType) && (
              <TuesdayTriviaShorts manifest={manifest} />
            )}
            {manifest.dayType === 'FRI_RECOMMEND' && (
              <FridayRecommendShorts manifest={manifest} />
            )}
            {(manifest.dayType === 'MON_EVENING_TREND' ||
              manifest.dayType === 'WED_EVENING_FACTCHECK' ||
              manifest.dayType === 'WED_EVENING_ANOMALY') && (
              <EveningDataShorts manifest={manifest} />
            )}
            {(manifest.dayType === 'TUE_EVENING_BACKTEST' ||
              manifest.dayType === 'THU_EVENING_SIGNAL') && (
              <EveningSimSignalShorts manifest={manifest} />
            )}
            {(manifest.dayType === 'FRI_PREMIUM_ANALYSIS' ||
              manifest.dayType === 'SUN_WINNING_PREMIUM') && (
              <FridayPremiumShorts manifest={manifest} />
            )}
            {manifest.dayType === 'SAT_WEATHER' && (
              <SaturdayWeatherShorts manifest={manifest} />
            )}
            {manifest.dayType === 'SAT_USER_WINNERS' && (
              <SaturdayUserWinnersShorts manifest={manifest} />
            )}
            {manifest.dayType === 'SUN_REVIEW' && (
              <SundayReviewShorts manifest={manifest} />
            )}
          </>
        )}
        <ShortsProgressBar />
      </div>
    </RemotionFrameProvider>
  );
};

/**
 * AdminPage.tsx 에 내장되는 실시간 9:16 숏츠 프리뷰 플레이어 (@remotion/player 호환)
 * - 서버 MP4 렌더링 대기 시간(0초) 없이 브라우저에서 즉시 1080x1920 컴포지션과 TTS 음성을 동기화 재생
 * - 좌측 씬 카드 클릭 시 seekSignal을 통해 해당 씬의 startFrame으로 즉시 이동 (Scene Seek)
 */
export const HacttoShortsPlayer: React.FC<{
  manifest: ShortsManifest;
  scale?: number;
  seekSignal?: { frame: number; seq: number } | null;
}> = ({ manifest, scale = 0.32, seekSignal }) => {
  const [frame, setFrame] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const bgmAudioRef = useRef<HTMLAudioElement | null>(null);
  const activeSceneIdRef = useRef<string | null>(null);
  const frameRef = useRef(0);

  const fps = manifest.fps || 30;
  const totalFrames = Math.max(manifest.totalFrames || 900, 150);
  const bgmTrackPath = resolveBgmTrackPath(manifest.dayType, manifest.bgmTrack);

  useEffect(() => {
    frameRef.current = frame;
  }, [frame]);

  // Reset BGM element when track changes
  useEffect(() => {
    return () => {
      if (bgmAudioRef.current) {
        bgmAudioRef.current.pause();
        bgmAudioRef.current.currentTime = 0;
        bgmAudioRef.current = null;
      }
    };
  }, [bgmTrackPath]);

  // Unmount cleanup for both TTS and BGM audio
  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (bgmAudioRef.current) {
        bgmAudioRef.current.pause();
        bgmAudioRef.current = null;
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // 가드레일 4: 좌측 편집기에서 특정 씬 클릭 시 해당 프레임으로 즉시 Seek 및 기존 오디오 정지
  useEffect(() => {
    if (!seekSignal) return;
    if (audioRef.current) {
      audioRef.current.pause();
    }
    if (bgmAudioRef.current) {
      bgmAudioRef.current.pause();
      bgmAudioRef.current.currentTime = Math.max(0, seekSignal.frame / fps);
    }
    activeSceneIdRef.current = null;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsPlaying(false);
    setFrame(
      Math.max(0, Math.min(seekSignal.frame, Math.max(totalFrames - 1, 0))),
    );
  }, [seekSignal, totalFrames, fps]);

  // Playback frame loop (30fps deterministic step)
  useEffect(() => {
    if (!isPlaying) {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (bgmAudioRef.current) {
        bgmAudioRef.current.pause();
      }
      return;
    }

    let animationFrameId: number;
    let lastTimestamp = performance.now();
    const frameInterval = 1000 / fps;

    const tick = (now: number) => {
      const elapsed = now - lastTimestamp;
      if (elapsed >= frameInterval) {
        const steps = Math.max(1, Math.floor(elapsed / frameInterval));
        lastTimestamp = now - (elapsed % frameInterval);
        setFrame((prev) => {
          if (prev + steps >= totalFrames) {
            setIsPlaying(false);
            if (bgmAudioRef.current) {
              bgmAudioRef.current.pause();
              bgmAudioRef.current.currentTime = 0;
            }
            return 0;
          }
          return prev + steps;
        });
      }
      animationFrameId = requestAnimationFrame(tick);
    };

    animationFrameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animationFrameId);
  }, [isPlaying, fps, totalFrames]);

  // BGM track synchronization (looping background music alongside TTS)
  useEffect(() => {
    if (!isPlaying || isMuted) {
      if (bgmAudioRef.current) {
        bgmAudioRef.current.pause();
        if (frameRef.current === 0) {
          bgmAudioRef.current.currentTime = 0;
        }
      }
      return;
    }

    if (!bgmAudioRef.current) {
      const nextBgm = new Audio(bgmTrackPath);
      nextBgm.loop = true;
      nextBgm.volume = 0.14;
      bgmAudioRef.current = nextBgm;
    }

    const targetSec = Math.max(0, frameRef.current / fps);
    const bgmDuration = bgmAudioRef.current.duration;
    bgmAudioRef.current.currentTime =
      Number.isFinite(bgmDuration) && bgmDuration > 0
        ? targetSec % bgmDuration
        : targetSec % 20;
    bgmAudioRef.current.play().catch(() => {});
  }, [isPlaying, isMuted, bgmTrackPath, fps]);

  // Scene-level TTS audio synchronization
  useEffect(() => {
    if (!isPlaying || isMuted) {
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      return;
    }

    const currentScene = manifest.scenes.find(
      (s) => frame >= s.startFrame && frame < s.startFrame + s.durationInFrames,
    );

    if (!currentScene) return;

    if (activeSceneIdRef.current !== currentScene.id) {
      activeSceneIdRef.current = currentScene.id;
      if (audioRef.current) {
        audioRef.current.pause();
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }

      const src = currentScene.audioBase64
        ? `data:audio/mp3;base64,${currentScene.audioBase64}`
        : currentScene.audioUrl || '';

      if (src) {
        const audio = new Audio(src);
        const offsetSec = Math.max(0, (frame - currentScene.startFrame) / fps);
        if (offsetSec > 0.1) {
          audio.currentTime = offsetSec;
        }
        audioRef.current = audio;
        audio.play().catch(() => {});
      } else if (
        currentScene.narration &&
        typeof window !== 'undefined' &&
        'speechSynthesis' in window
      ) {
        const utterance = new SpeechSynthesisUtterance(currentScene.narration);
        utterance.lang = 'ko-KR';
        utterance.rate = 1.08;
        window.speechSynthesis.speak(utterance);
      }
    }
  }, [frame, isPlaying, isMuted, manifest.scenes, fps]);

  const currentSeconds = (frame / fps).toFixed(1);
  const totalSeconds = (totalFrames / fps).toFixed(1);
  const activeScene = manifest.scenes.find(
    (s) => frame >= s.startFrame && frame < s.startFrame + s.durationInFrames,
  );

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      {/* 9:16 Viewport Container */}
      <div
        style={{
          width: Math.round(1080 * scale),
          height: Math.round(1920 * scale),
          position: 'relative',
          overflow: 'hidden',
          borderRadius: 20,
          boxShadow: '0 20px 50px rgba(0, 0, 0, 0.5)',
          border: '2px solid rgba(99, 102, 241, 0.45)',
          background: '#020617',
        }}
      >
        <div
          style={{
            width: 1080,
            height: 1920,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          <HacttoShortsComposition manifest={manifest} frame={frame} />
        </div>
      </div>

      {/* Player Controls — 가드레일 4: whitespace-nowrap & shrink-0 으로 버튼 텍스트 개행 원천 방지 */}
      <div className="w-full max-w-[360px] bg-slate-900/90 border border-slate-700/70 rounded-xl p-3 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-1.5 flex-nowrap">
          <button
            type="button"
            onClick={() => {
              activeSceneIdRef.current = null;
              setIsPlaying((p) => !p);
            }}
            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition whitespace-nowrap shrink-0 cursor-pointer border-none"
          >
            {isPlaying ? '일시정지' : '프리뷰 재생'}
          </button>

          <button
            type="button"
            onClick={() => {
              setIsPlaying(false);
              activeSceneIdRef.current = null;
              const outroScene = manifest.scenes.find(
                (s) => s.type === 'OUTRO',
              );
              setFrame(
                outroScene
                  ? outroScene.startFrame
                  : Math.max(0, totalFrames - 60),
              );
            }}
            className="px-2.5 py-1.5 rounded-lg bg-amber-500/20 border border-amber-400/50 text-amber-300 text-xs font-bold hover:bg-amber-500/30 transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            2초 홍보 아웃트로
          </button>

          <button
            type="button"
            onClick={() => setIsMuted((m) => !m)}
            className="px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-600/60 text-slate-200 text-xs font-semibold hover:bg-slate-700 transition whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isMuted ? '음소거 해제' : '음소거'}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="range"
            min={0}
            max={Math.max(totalFrames - 1, 1)}
            value={Math.min(frame, Math.max(totalFrames - 1, 0))}
            onChange={(e) => {
              setIsPlaying(false);
              activeSceneIdRef.current = null;
              setFrame(Number(e.target.value));
            }}
            className="flex-1 accent-indigo-500 cursor-pointer"
          />
          <span className="text-[11px] font-mono text-slate-400 whitespace-nowrap shrink-0">
            {currentSeconds}s / {totalSeconds}s ({frame}f)
          </span>
        </div>

        {activeScene && (
          <div className="flex items-center justify-between text-[11px] text-slate-400 pt-0.5 border-t border-slate-800/80">
            <span className="truncate">
              현재 씬:{' '}
              <strong className="text-indigo-300">{activeScene.id}</strong> (
              {activeScene.type})
            </span>
            <span className="font-mono whitespace-nowrap shrink-0">
              {activeScene.startFrame}f ~{' '}
              {activeScene.startFrame + activeScene.durationInFrames}f
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
