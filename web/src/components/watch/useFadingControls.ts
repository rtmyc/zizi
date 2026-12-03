import { useEffect, useState } from 'react';

const events = ['pointermove', 'pointerdown', 'keydown', 'touchstart'] as const;

export function useFadingControls(enabled: boolean, delayMs = 4000): boolean {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (!enabled) return undefined;
    let timer: ReturnType<typeof setTimeout> | null = null;
    const show = (): void => {
      setVisible(true);
      if (timer !== null) clearTimeout(timer);
      timer = setTimeout(() => setVisible(false), delayMs);
    };
    show();
    for (const name of events) window.addEventListener(name, show, { passive: true });
    return () => {
      if (timer !== null) clearTimeout(timer);
      for (const name of events) window.removeEventListener(name, show);
    };
  }, [enabled, delayMs]);

  return !enabled || visible;
}
