import { useEffect, useState } from 'react';

export function Timer({ endsAt }: { endsAt: number | null }) {
  const [remaining, setRemaining] = useState(0);

  useEffect(() => {
    const update = () => setRemaining(Math.max(0, Math.ceil(((endsAt ?? Date.now()) - Date.now()) / 1000)));
    update();
    const id = window.setInterval(update, 200);
    return () => window.clearInterval(id);
  }, [endsAt]);

  useEffect(() => {
    if (remaining > 0 && remaining <= 5 && 'vibrate' in navigator) {
      navigator.vibrate(80);
    }
  }, [remaining]);

  const urgent = remaining <= 5 && remaining > 0;

  return (
    <div
      className={`inline-flex items-center gap-3 rounded-full px-5 py-3 text-2xl font-black transition-colors ${
        urgent ? 'timer-pulse bg-red-500/80 text-white' : 'bg-black/35 text-white'
      }`}
      role="timer"
      aria-live="polite"
      aria-label={`${remaining} seconds remaining`}
    >
      <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="13" r="8" />
        <path d="M12 9v4l2.5 2.5" />
        <path d="M9 2h6" />
        <path d="M12 2v3" />
      </svg>
      <span>{remaining}s</span>
    </div>
  );
}
