import React from 'react';
import { Sequence, useCurrentFrame } from '../primitives';
import type { ShortsManifest } from '../types/shorts-manifest.types';
import { HacttoPromoOutro } from '../components/HacttoPromoOutro';
import { EveningSceneShell } from '../components/EveningSceneShell';
import { TuesdayBacktestView } from '../components/evening/TuesdayBacktestView';
import { ThursdaySignalView } from '../components/evening/ThursdaySignalView';

export const EveningSimSignalShorts: React.FC<{ manifest: ShortsManifest }> = ({
  manifest,
}) => {
  const frame = useCurrentFrame();

  const activeScene =
    manifest.scenes.find(
      (s) => frame >= s.startFrame && frame < s.startFrame + s.durationInFrames,
    ) || manifest.scenes[manifest.scenes.length - 1];

  const sceneFrame = Math.max(0, frame - (activeScene?.startFrame || 0));
  const phase = String(activeScene?.visualData?.phase || '');
  const data = manifest.eveningSimSignal;
  const isAiSignal =
    data?.variant === 'AI_SIGNAL' || manifest.dayType === 'THU_EVENING_SIGNAL';

  if (phase === 'OUTRO' || activeScene?.type === 'OUTRO') {
    const showSubscribeCta =
      typeof activeScene?.visualData?.showSubscribeCta === 'boolean'
        ? activeScene.visualData.showSubscribeCta
        : undefined;
    return (
      <Sequence
        from={activeScene.startFrame}
        durationInFrames={activeScene.durationInFrames}
      >
        <HacttoPromoOutro
          subtitle={activeScene.subtitle}
          showSubscribeCta={showSubscribeCta}
        />
      </Sequence>
    );
  }

  const contentScenes = manifest.scenes.filter(
    (s) =>
      s.type !== 'OUTRO' &&
      s.id !== 'scene-weekly-intro' &&
      s.visualData?.phase !== 'WEEKLY_INTRO',
  );
  const stepIndex = Math.max(
    0,
    contentScenes.findIndex((s) => s.id === activeScene?.id),
  );

  return (
    <EveningSceneShell
      theme={isAiSignal ? 'rose' : 'violet'}
      badgeLabel={
        isAiSignal
          ? '목 18:00 · AI 알고리즘 MVP & 예고'
          : '화 18:00 · 극한 조합 백테스트'
      }
      episode={manifest.episode}
      stepIndex={stepIndex}
      totalSteps={contentScenes.length}
      subtitle={activeScene?.subtitle || manifest.title}
      sceneFrame={sceneFrame}
    >
      {isAiSignal && data?.aiSignal ? (
        <ThursdaySignalView
          aiSignal={data.aiSignal}
          phase={phase}
          sceneFrame={sceneFrame}
        />
      ) : data?.backtest ? (
        <TuesdayBacktestView
          backtest={data.backtest}
          phase={phase}
          sceneFrame={sceneFrame}
        />
      ) : null}
    </EveningSceneShell>
  );
};
