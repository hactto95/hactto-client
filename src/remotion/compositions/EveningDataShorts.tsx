import React from 'react';
import { Sequence, useCurrentFrame } from '../primitives';
import type { ShortsManifest } from '../types/shorts-manifest.types';
import { HacttoPromoOutro } from '../components/HacttoPromoOutro';
import { EveningSceneShell } from '../components/EveningSceneShell';
import { MondayTrendView } from '../components/evening/MondayTrendView';
import { WednesdayFactcheckView } from '../components/evening/WednesdayFactcheckView';
import { WednesdayAnomalyView } from '../components/evening/WednesdayAnomalyView';

export const EveningDataShorts: React.FC<{ manifest: ShortsManifest }> = ({
  manifest,
}) => {
  const frame = useCurrentFrame();

  const activeScene =
    manifest.scenes.find(
      (s) => frame >= s.startFrame && frame < s.startFrame + s.durationInFrames,
    ) || manifest.scenes[manifest.scenes.length - 1];

  const sceneFrame = Math.max(0, frame - (activeScene?.startFrame || 0));
  const phase = String(activeScene?.visualData?.phase || '');
  const data = manifest.eveningData;
  const isAnomaly =
    data?.variant === 'ANOMALY' || manifest.dayType === 'WED_EVENING_ANOMALY';
  const isFactcheck =
    !isAnomaly &&
    (data?.variant === 'FACTCHECK' ||
      manifest.dayType === 'WED_EVENING_FACTCHECK');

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
      theme={isAnomaly ? 'rose' : isFactcheck ? 'emerald' : 'sky'}
      badgeLabel={
        isAnomaly
          ? '수 18:00 · 정량 이상 감지 리포트'
          : isFactcheck
            ? '수 18:00 · 로또 속설 팩트체크'
            : '월 18:00 · 주간 번호 시그널'
      }
      episode={manifest.episode}
      stepIndex={stepIndex}
      totalSteps={contentScenes.length}
      subtitle={activeScene?.subtitle || manifest.title}
      sceneFrame={sceneFrame}
    >
      {isAnomaly && data?.anomaly ? (
        <WednesdayAnomalyView
          anomaly={data.anomaly}
          phase={phase}
          sceneFrame={sceneFrame}
        />
      ) : isFactcheck && data?.factcheck ? (
        <WednesdayFactcheckView
          factcheck={data.factcheck}
          phase={phase}
          sceneFrame={sceneFrame}
        />
      ) : data?.trend ? (
        <MondayTrendView
          trend={data.trend}
          phase={phase}
          sceneFrame={sceneFrame}
          episode={manifest.episode}
        />
      ) : null}
    </EveningSceneShell>
  );
};
