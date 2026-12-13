const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

/**
 * 다음 동행복권 추첨 시각(매주 토요일 20:35:00 KST)까지 남은 시간을
 * 실시간 초 단위 카운트다운 문자열로 포맷합니다.
 */
export function formatNextDrawCountdown(now: Date = new Date()): string {
  const nowKst = new Date(now.getTime() + KST_OFFSET_MS);
  const day = nowKst.getUTCDay(); // 0=Sun ... 6=Sat
  const daysUntilSat = (6 - day + 7) % 7;

  const targetKst = new Date(nowKst.getTime());
  targetKst.setUTCDate(nowKst.getUTCDate() + daysUntilSat);
  targetKst.setUTCHours(20, 35, 0, 0);

  if (targetKst.getTime() <= nowKst.getTime()) {
    targetKst.setUTCDate(targetKst.getUTCDate() + 7);
  }

  const diffSec = Math.max(
    0,
    Math.floor((targetKst.getTime() - nowKst.getTime()) / 1000),
  );
  const d = Math.floor(diffSec / 86400);
  const h = Math.floor((diffSec % 86400) / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;

  const hh = String(h).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');

  if (d > 0) return `다음 추첨 D-${d} · ${hh}:${mm}:${ss}`;
  if (h > 0) return `오늘 추첨까지 ${hh}:${mm}:${ss}`;
  return `추첨 임박 · ${mm}:${ss}`;
}
