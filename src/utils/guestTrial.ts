import { API_BASE_URL } from '../utils';

export type GuestTrialFeature = 'generate' | 'analyze';

const STORAGE_PREFIX = 'hactto-guest-trial-token:';
const USED_PREFIX = 'hactto-guest-trial-used:';

export const PREMIUM_TRIAL_BLOCKED_MODAL = {
  title: '프리미엄 기능은 무료 체험이 불가합니다',
  desc: '프리미엄 알고리즘 및 정밀 분석은 1회 무료 체험 대상이 아닙니다.\n로그인 후 이용해 주세요.',
};

export const TRIAL_EXHAUSTED_MODAL = {
  title: '무료 1회 체험이 종료되었습니다',
  desc: '1회 무료 체험을 모두 사용하셨습니다.\n로그인 후 계속해서 모든 기능을 이용해 보세요.',
};

export function getGuestTrialToken(feature: GuestTrialFeature): string | null {
  try {
    return sessionStorage.getItem(`${STORAGE_PREFIX}${feature}`);
  } catch {
    return null;
  }
}

export function setGuestTrialToken(
  feature: GuestTrialFeature,
  token: string,
): void {
  try {
    sessionStorage.setItem(`${STORAGE_PREFIX}${feature}`, token);
  } catch {
    // ignore storage quota errors
  }
}

export function clearGuestTrialToken(feature: GuestTrialFeature): void {
  try {
    sessionStorage.removeItem(`${STORAGE_PREFIX}${feature}`);
  } catch {
    // ignore
  }
}

export function markGuestTrialUsed(feature: GuestTrialFeature): void {
  try {
    localStorage.setItem(`${USED_PREFIX}${feature}`, '1');
  } catch {
    // ignore
  }
}

export function isGuestTrialUsed(feature: GuestTrialFeature): boolean {
  try {
    return localStorage.getItem(`${USED_PREFIX}${feature}`) === '1';
  } catch {
    return false;
  }
}

export async function issueGuestTrialToken(
  feature: GuestTrialFeature,
): Promise<{ token: string | null; alreadyUsed: boolean }> {
  try {
    const res = await fetch(`${API_BASE_URL}/auth/guest-trial`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ feature }),
    });
    if (!res.ok) {
      return { token: null, alreadyUsed: false };
    }
    const json = await res.json();
    const data = json.data || json;
    if (data?.token) {
      setGuestTrialToken(feature, data.token);
      return { token: data.token as string, alreadyUsed: false };
    }
    const alreadyUsed = Boolean(data?.alreadyUsed);
    if (alreadyUsed) {
      markGuestTrialUsed(feature);
    }
    return { token: null, alreadyUsed };
  } catch {
    return { token: null, alreadyUsed: false };
  }
}
