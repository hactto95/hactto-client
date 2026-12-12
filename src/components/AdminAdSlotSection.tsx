import { useState } from 'react';
import { useApp } from '../context/AppContext';
import { API_BASE_URL } from '../utils';
import { AD_SLOT_META, type AdSlotKey } from '../config/adSlots';

const SLOT_KEYS: AdSlotKey[] = [
  'desktop_rail_left',
  'desktop_rail_right',
  'mobile_top_banner',
  'editorial_in_article',
  'board_in_feed',
  'result_below_cta',
];

export function AdminAdSlotSection() {
  const { adSlotFlags, refreshAdSlotFlags, appendAuth, showAlert } = useApp();
  const [updatingKey, setUpdatingKey] = useState<AdSlotKey | null>(null);

  const handleToggleSlot = async (key: AdSlotKey) => {
    const nextValue = !adSlotFlags[key];
    setUpdatingKey(key);
    try {
      const res = await fetch(
        appendAuth(`${API_BASE_URL}/system/status/ad-slots`),
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ [key]: nextValue }),
        },
      );
      if (!res.ok) {
        throw new Error('광고 슬롯 설정 저장에 실패했습니다.');
      }
      await refreshAdSlotFlags();
      showAlert(
        'success',
        `${AD_SLOT_META[key].label} 슬롯이 ${nextValue ? 'ON' : 'OFF'} 처리되었습니다.`,
      );
    } catch (err) {
      showAlert('error', (err as Error).message || '설정 변경 중 오류 발생');
    } finally {
      setUpdatingKey(null);
    }
  };

  return (
    <div className="bento-card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="m-0 text-base font-bold text-main">
            광고 슬롯 ON/OFF 관리
          </h3>
          <p className="m-0 mt-1 text-xs text-muted">
            슬롯을 OFF로 전환하면 애드센스 및 HACTTO95 유튜브 홍보 배너가 즉시
            비활성화됩니다.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {SLOT_KEYS.map((key) => {
          const enabled = adSlotFlags[key] !== false;
          const isBusy = updatingKey === key;
          return (
            <div
              key={key}
              className="flex items-center justify-between gap-3 rounded-xl border border-glass-border bg-surface/50 px-4 py-3"
            >
              <div className="min-w-0">
                <div className="text-sm font-bold text-main">
                  {AD_SLOT_META[key].label}
                </div>
                <div className="mt-0.5 text-[0.74rem] text-muted">
                  {AD_SLOT_META[key].placement}
                </div>
                <div className="mt-0.5 font-mono text-[0.68rem] text-dim">
                  {key}
                </div>
              </div>
              <button
                type="button"
                disabled={isBusy}
                onClick={() => void handleToggleSlot(key)}
                className={`shrink-0 cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  enabled
                    ? 'border border-emerald-500/40 bg-emerald-500/15 text-emerald-500 hover:bg-emerald-500/25'
                    : 'border border-glass-border bg-card text-dim hover:text-main'
                }`}
              >
                {isBusy ? '저장 중...' : enabled ? 'ON' : 'OFF'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
