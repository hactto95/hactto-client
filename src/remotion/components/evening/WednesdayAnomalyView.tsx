import React from 'react';
import { interpolate, spring, useVideoConfig } from '../../primitives';
import type { ShortsEveningAnomalyPayload } from '../../types/shorts-manifest.types';
import { ShortsLottoBall } from '../ShortsLottoBall';

export const WednesdayAnomalyView: React.FC<{
  anomaly: ShortsEveningAnomalyPayload;
  phase: string;
  sceneFrame: number;
}> = ({ anomaly, phase, sceneFrame }) => {
  const { fps } = useVideoConfig();
  const enter = spring({
    frame: sceneFrame,
    fps,
  });
  const cardScale = interpolate(enter, [0, 1], [0.92, 1]);

  const prob = anomaly.thisWeekProbability;
  const latest = anomaly.latestSummary;
  const severityMeta =
    latest.severity === 'EXTREME'
      ? {
          label: '극단 이상 (EXTREME)',
          color: '#fb7185',
          bg: 'rgba(244,63,94,0.22)',
        }
      : latest.severity === 'CAUTION'
        ? {
            label: '주의 구간 (CAUTION)',
            color: '#fbbf24',
            bg: 'rgba(245,158,11,0.22)',
          }
        : {
            label: '정상 구간 (NORMAL)',
            color: '#34d399',
            bg: 'rgba(16,185,129,0.22)',
          };

  if (phase === 'ANOMALY_HOOK') {
    return (
      <div
        style={{
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 32,
          transform: `scale(${cardScale})`,
        }}
      >
        <div
          style={{
            padding: '12px 28px',
            borderRadius: 999,
            background: 'rgba(244, 63, 94, 0.25)',
            border: '2px solid rgba(251, 113, 133, 0.65)',
            color: '#fecdd3',
            fontSize: 34,
            fontWeight: 800,
          }}
        >
          제 {anomaly.targetEpisode}회 정량 이상 경보
        </div>

        <div
          style={{
            width: '100%',
            padding: '44px 36px',
            borderRadius: 36,
            background: 'rgba(15, 23, 42, 0.85)',
            border: '3px solid rgba(251, 113, 133, 0.55)',
            boxShadow: '0 24px 60px rgba(0, 0, 0, 0.5)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 20,
          }}
        >
          <span style={{ fontSize: 34, fontWeight: 700, color: '#fda4af' }}>
            마지막 이상 회차 이후 경과
          </span>
          <span
            style={{
              fontSize: 124,
              fontWeight: 900,
              color: '#fde047',
              lineHeight: 1,
              textShadow: '0 8px 32px rgba(253, 224, 71, 0.45)',
            }}
          >
            {anomaly.cycleStats.currentGap}주
          </span>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 24,
              marginTop: 8,
              fontSize: 32,
              fontWeight: 700,
              color: '#e2e8f0',
            }}
          >
            <span>평균 주기 {anomaly.cycleStats.averageGap ?? '-'}주</span>
            <span style={{ color: '#64748b' }}>|</span>
            <span style={{ color: '#38bdf8' }}>
              금주 이상 기준 {prob.theoreticalAnomalyPercent}%
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'ANOMALY_LATEST') {
    return (
      <div
        style={{
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 28,
          transform: `scale(${cardScale})`,
        }}
      >
        <div
          style={{
            width: '100%',
            padding: '34px 32px',
            borderRadius: 32,
            background: 'rgba(15, 23, 42, 0.85)',
            border: '2px solid rgba(148, 163, 184, 0.35)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 22,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              width: '100%',
            }}
          >
            <span style={{ fontSize: 34, fontWeight: 800, color: '#f8fafc' }}>
              직전 제 {latest.episode}회 진단
            </span>
            <span
              style={{
                padding: '8px 20px',
                borderRadius: 999,
                background: severityMeta.bg,
                color: severityMeta.color,
                fontSize: 28,
                fontWeight: 800,
              }}
            >
              {severityMeta.label}
            </span>
          </div>

          <div style={{ display: 'flex', gap: 14, justifyContent: 'center' }}>
            {latest.numbers.map((num, idx) => (
              <ShortsLottoBall
                key={num}
                number={num}
                size={96}
                delay={idx * 3}
              />
            ))}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 20,
              width: '100%',
              marginTop: 6,
            }}
          >
            <div
              style={{
                padding: '22px 20px',
                borderRadius: 24,
                background: 'rgba(30, 41, 59, 0.8)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span style={{ fontSize: 26, color: '#94a3b8', fontWeight: 700 }}>
                종합 이상 점수
              </span>
              <span
                style={{
                  fontSize: 64,
                  fontWeight: 900,
                  color: severityMeta.color,
                }}
              >
                {latest.anomalyScore}
                <span style={{ fontSize: 32, color: '#cbd5e1' }}>/100</span>
              </span>
            </div>
            <div
              style={{
                padding: '22px 20px',
                borderRadius: 24,
                background: 'rgba(30, 41, 59, 0.8)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <span style={{ fontSize: 26, color: '#94a3b8', fontWeight: 700 }}>
                복합 Z-Score
              </span>
              <span style={{ fontSize: 64, fontWeight: 900, color: '#38bdf8' }}>
                {latest.compositeZ}
              </span>
            </div>
          </div>

          {latest.tags.length > 0 && (
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: 12,
                justifyContent: 'center',
              }}
            >
              {latest.tags.map((t) => (
                <span
                  key={t.code}
                  style={{
                    padding: '10px 20px',
                    borderRadius: 999,
                    background: 'rgba(244, 63, 94, 0.2)',
                    border: '2px solid rgba(251, 113, 133, 0.5)',
                    color: '#fecdd3',
                    fontSize: 28,
                    fontWeight: 800,
                  }}
                >
                  {t.label} · {t.detail}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (phase === 'ANOMALY_PROBABILITY') {
    const bars = [
      {
        label: '독립시행 기준 (이론 기본률)',
        value: prob.theoreticalAnomalyPercent,
        sub: `정상 구간 확률 ${prob.theoreticalNormalPercent}%`,
        color: '#38bdf8',
      },
      {
        label: `현재 경과 구간 (${prob.currentHazardBinLabel}) Hazard`,
        value: prob.hazardRatePercent,
        sub: `95% CI ${prob.hazardCiLowerPercent}~${prob.hazardCiUpperPercent}% (${prob.hazardSampleLabel})`,
        color: '#fb7185',
      },
      {
        label: `마코프 전이 (${prob.markovState === 'ANOMALY' ? '이상→이상' : '정상→이상'})`,
        value: prob.markovRatePercent,
        sub: `95% CI ${prob.markovCiLowerPercent}~${prob.markovCiUpperPercent}% (${prob.markovSampleLabel})`,
        color: '#fde047',
      },
    ];

    return (
      <div
        style={{
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          gap: 24,
          transform: `scale(${cardScale})`,
        }}
      >
        <div
          style={{
            textAlign: 'center',
            fontSize: 38,
            fontWeight: 900,
            color: '#f8fafc',
          }}
        >
          제 {anomaly.targetEpisode}회 이상 발생 정량 확률 비교
        </div>

        <div
          style={{
            width: '100%',
            padding: '32px 30px',
            borderRadius: 32,
            background: 'rgba(15, 23, 42, 0.88)',
            border: '2px solid rgba(251, 113, 133, 0.45)',
            display: 'flex',
            flexDirection: 'column',
            gap: 26,
          }}
        >
          {bars.map((bar, idx) => {
            const fillRatio = interpolate(
              sceneFrame,
              [idx * 6, idx * 6 + 18],
              [0, Math.min(100, Math.max(8, bar.value * 2.2))],
              { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' },
            );
            return (
              <div
                key={bar.label}
                style={{ display: 'flex', flexDirection: 'column', gap: 10 }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'baseline',
                  }}
                >
                  <span
                    style={{ fontSize: 28, fontWeight: 800, color: '#e2e8f0' }}
                  >
                    {bar.label}
                  </span>
                  <span
                    style={{ fontSize: 44, fontWeight: 900, color: bar.color }}
                  >
                    {bar.value}%
                  </span>
                </div>
                <div
                  style={{
                    width: '100%',
                    height: 22,
                    borderRadius: 999,
                    background: 'rgba(51, 65, 85, 0.85)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      width: `${fillRatio}%`,
                      height: '100%',
                      borderRadius: 999,
                      background: bar.color,
                    }}
                  />
                </div>
                <span
                  style={{ fontSize: 24, fontWeight: 600, color: '#94a3b8' }}
                >
                  {bar.sub}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        gap: 24,
        transform: `scale(${cardScale})`,
      }}
    >
      <div
        style={{
          textAlign: 'center',
          fontSize: 38,
          fontWeight: 900,
          color: '#fde047',
        }}
      >
        최장 미발생 이상 패턴 TOP 3
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
        {anomaly.topWatchedTags.map((tag, idx) => (
          <div
            key={tag.code}
            style={{
              padding: '24px 28px',
              borderRadius: 26,
              background: 'rgba(15, 23, 42, 0.88)',
              border:
                idx === 0
                  ? '3px solid rgba(251, 113, 133, 0.7)'
                  : '2px solid rgba(148, 163, 184, 0.3)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span style={{ fontSize: 34, fontWeight: 900, color: '#ffffff' }}>
                {idx + 1}. {tag.label}
              </span>
              <span style={{ fontSize: 24, fontWeight: 600, color: '#94a3b8' }}>
                {tag.criteria} · 이론 {tag.theoreticalRate}%
              </span>
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-end',
                gap: 4,
              }}
            >
              <span
                style={{
                  fontSize: 44,
                  fontWeight: 900,
                  color: idx === 0 ? '#fb7185' : '#38bdf8',
                }}
              >
                {tag.currentGap}주 경과
              </span>
              <span style={{ fontSize: 22, color: '#cbd5e1', fontWeight: 700 }}>
                평균 주기 {tag.averageCycle ?? '-'}주
              </span>
            </div>
          </div>
        ))}
      </div>
      <div
        style={{
          padding: '20px 28px',
          borderRadius: 24,
          background: 'rgba(253, 224, 71, 0.16)',
          border: '2px solid rgba(253, 224, 71, 0.55)',
          textAlign: 'center',
          fontSize: 32,
          fontWeight: 900,
          color: '#fef08a',
        }}
      >
        이번 주 이상 패턴 터질까요? 댓글로 O / X 투표!
      </div>
    </div>
  );
};
