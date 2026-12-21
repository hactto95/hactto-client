export const LIVE_LOUNGE_STORAGE_KEY = 'hactto:showLiveLounge';
export const LIVE_LOUNGE_PREF_CHANGED_EVENT = 'hactto:live-lounge-pref-changed';
export const OPEN_LIVE_LOUNGE_EVENT = 'hactto:open-live-lounge';

export function dispatchLiveLoungePrefChanged(enabled: boolean) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LIVE_LOUNGE_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage failures
  }
  window.dispatchEvent(
    new CustomEvent<boolean>(LIVE_LOUNGE_PREF_CHANGED_EVENT, {
      detail: enabled,
    }),
  );
}

export function dispatchOpenLiveLounge(roomSlug?: string | null) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<{ roomSlug?: string | null }>(OPEN_LIVE_LOUNGE_EVENT, {
      detail: { roomSlug: roomSlug ?? null },
    }),
  );
}
