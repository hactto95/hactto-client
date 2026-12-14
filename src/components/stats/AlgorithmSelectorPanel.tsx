import {
  type AlgorithmOverviewItem,
  CHART_SERIES_COLORS,
} from '../../utils/statsUtils';
import { type AlgorithmTier } from '../../utils';
import { CrownIcon, UltraBadgeIcon } from '../Archive/ArchiveIcons';

export type QuickPresetType = 'topAverage' | 'topMomentum' | 'mostStable';

interface AlgorithmSelectorPanelProps {
  items: AlgorithmOverviewItem[];
  comparedAlgorithms: string[];
  getDisplayName: (algoCode: string) => string;
  getAlgoTier: (algoCode: string) => AlgorithmTier;
  onToggleAlgorithm: (algoCode: string) => void;
  onApplyPreset: (preset: QuickPresetType) => void;
}

const PRESETS: { id: QuickPresetType; label: string }[] = [
  { id: 'topAverage', label: '평균 Top 3' },
  { id: 'topMomentum', label: '상승세 Top 3' },
  { id: 'mostStable', label: '안정 Top 3' },
];

export function AlgorithmSelectorPanel({
  items,
  comparedAlgorithms,
  getDisplayName,
  getAlgoTier,
  onToggleAlgorithm,
  onApplyPreset,
}: AlgorithmSelectorPanelProps) {
  return (
    <aside className="bento-card flex flex-col p-3.5 sm:p-4 xl:h-full">
      {/* Panel Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-bold text-main">비교 알고리즘 선택</h2>
          <p className="mt-0.5 text-[0.7rem] text-muted">
            최대 3개 동시 비교 · 클릭해 그래프에 추가/해제
          </p>
        </div>
        <span className="rounded-full border border-primary-cyan/30 bg-primary-cyan/10 px-2.5 py-0.5 font-mono text-[0.72rem] font-bold text-primary-cyan">
          {comparedAlgorithms.length} / 3
        </span>
      </div>

      {/* Quick Presets */}
      <div className="mt-2.5 grid grid-cols-3 gap-1.5">
        {PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => onApplyPreset(preset.id)}
            className="cursor-pointer rounded-lg border border-glass-border bg-surface px-2 py-1.5 text-center text-[0.7rem] font-bold whitespace-nowrap text-muted transition-colors hover:border-primary-cyan/45 hover:bg-surface-hover hover:text-main"
          >
            {preset.label}
          </button>
        ))}
      </div>

      {/* <xl: Slim Horizontal Scroll Chip Bar (prevents duplicate vertical list on mobile/tablet) */}
      <div className="mt-3 flex gap-2 overflow-x-auto pb-1 xl:hidden">
        {items.map((item) => {
          const selectedIdx = comparedAlgorithms.indexOf(item.algorithm);
          const isSelected = selectedIdx !== -1;
          const color = isSelected
            ? CHART_SERIES_COLORS[selectedIdx % CHART_SERIES_COLORS.length]
            : undefined;

          return (
            <button
              key={item.algorithm}
              type="button"
              onClick={() => onToggleAlgorithm(item.algorithm)}
              aria-pressed={isSelected}
              style={
                isSelected && color
                  ? {
                      borderColor: `${color}99`,
                      backgroundColor: `${color}16`,
                    }
                  : undefined
              }
              className={`inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition-all ${
                isSelected
                  ? 'text-main shadow-xs'
                  : 'border-glass-border bg-surface text-muted hover:bg-surface-hover hover:text-main'
              }`}
            >
              <span
                className="flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full text-[0.58rem] font-extrabold text-white"
                style={{
                  backgroundColor: isSelected && color ? color : 'transparent',
                  border:
                    isSelected && color
                      ? `1px solid ${color}`
                      : '1.5px solid var(--border-subtle, #64748b)',
                }}
              >
                {isSelected ? '✓' : ''}
              </span>
              {getAlgoTier(item.algorithm) === 'ULTRA_PREMIUM' && (
                <span
                  title="U · PREMIUM"
                  aria-label="U · PREMIUM"
                  className="ultra-premium-badge-circle inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full"
                >
                  <UltraBadgeIcon size={9} />
                </span>
              )}
              {getAlgoTier(item.algorithm) === 'PREMIUM' && (
                <span
                  title="PREMIUM"
                  aria-label="PREMIUM"
                  className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-amber-500/40 bg-amber-500/15 text-amber-500"
                >
                  <CrownIcon size={9} />
                </span>
              )}
              <span>{getDisplayName(item.algorithm)}</span>
              {item.sampleCount === 0 || item.episodeCount === 0 ? (
                <span className="rounded-full bg-surface-hover px-1.5 py-0.5 text-[0.62rem] font-bold text-muted">
                  집계 예정
                </span>
              ) : (
                <span className="font-mono text-[0.7rem] opacity-80 tabular-nums">
                  {item.average.toFixed(1)}%
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* xl+: Vertical Scrollable Workspace Panel */}
      <div className="mt-3 hidden flex-1 flex-col gap-1.5 overflow-y-auto pr-0.5 xl:flex xl:max-h-[440px]">
        {items.map((item) => {
          const selectedIdx = comparedAlgorithms.indexOf(item.algorithm);
          const isSelected = selectedIdx !== -1;
          const color = isSelected
            ? CHART_SERIES_COLORS[selectedIdx % CHART_SERIES_COLORS.length]
            : undefined;

          return (
            <div
              key={item.algorithm}
              role="button"
              tabIndex={0}
              aria-pressed={isSelected}
              onClick={() => onToggleAlgorithm(item.algorithm)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onToggleAlgorithm(item.algorithm);
                }
              }}
              style={
                isSelected && color
                  ? {
                      borderColor: `${color}80`,
                      backgroundColor: `${color}12`,
                      boxShadow: `inset 4px 0 0 0 ${color}`,
                    }
                  : undefined
              }
              className={`group flex cursor-pointer flex-col gap-1.5 rounded-xl border px-3 py-2.5 transition-all ${
                isSelected
                  ? 'text-main'
                  : 'border-glass-border/80 bg-surface/60 text-muted hover:border-glass-border hover:bg-surface-hover/70 hover:text-main'
              }`}
            >
              {/* Row 1: Checkbox + Full Algorithm Name */}
              <div className="flex items-start gap-2">
                <span
                  className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[0.62rem] font-extrabold text-white transition-colors"
                  style={{
                    backgroundColor:
                      isSelected && color ? color : 'transparent',
                    border:
                      isSelected && color
                        ? `1px solid ${color}`
                        : '1.5px solid var(--border-subtle, #64748b)',
                  }}
                >
                  {isSelected ? '✓' : ''}
                </span>
                <span className="inline-flex items-start gap-1.5 text-xs leading-snug font-bold break-keep text-main">
                  {getAlgoTier(item.algorithm) === 'ULTRA_PREMIUM' && (
                    <span
                      title="U · PREMIUM"
                      aria-label="U · PREMIUM"
                      className="ultra-premium-badge-circle mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full"
                    >
                      <UltraBadgeIcon size={9} />
                    </span>
                  )}
                  {getAlgoTier(item.algorithm) === 'PREMIUM' && (
                    <span
                      title="PREMIUM"
                      aria-label="PREMIUM"
                      className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-amber-500/40 bg-amber-500/15 text-amber-500"
                    >
                      <CrownIcon size={9} />
                    </span>
                  )}
                  <span>{getDisplayName(item.algorithm)}</span>
                </span>
              </div>

              {/* Row 2: Metrics */}
              <div className="flex items-center gap-2 pl-6 font-mono text-[0.7rem] tabular-nums">
                {item.sampleCount === 0 || item.episodeCount === 0 ? (
                  <span className="inline-flex items-center rounded-full border border-glass-border bg-surface px-2 py-0.5 font-sans text-[0.65rem] font-bold text-muted">
                    집계 예정 · 다음 회차 평가 대기
                  </span>
                ) : (
                  <>
                    <span className="font-semibold text-main">
                      평균 {item.average.toFixed(1)}%
                    </span>
                    <span
                      className={
                        item.momentum > 0
                          ? 'text-emerald-500'
                          : item.momentum < 0
                            ? 'text-rose-500'
                            : 'text-muted'
                      }
                    >
                      {item.momentum >= 0 ? '+' : ''}
                      {item.momentum.toFixed(1)}%p
                    </span>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
