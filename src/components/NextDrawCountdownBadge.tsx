import { useEffect, useState } from 'react';
import { formatNextDrawCountdown } from '../utils/drawCountdown';

export function NextDrawCountdownBadge() {
  const [countdownLabel, setCountdownLabel] = useState(() =>
    formatNextDrawCountdown(),
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdownLabel(formatNextDrawCountdown());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <span className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-primary-purple/25 bg-primary-purple/10 px-2.5 py-1 text-xs font-bold tabular-nums text-primary-purple">
      <span className="h-1.5 w-1.5 rounded-full bg-primary-purple animate-pulse" />
      {countdownLabel}
    </span>
  );
}
