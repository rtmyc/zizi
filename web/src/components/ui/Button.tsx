import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface ButtonProps {
  icon: LucideIcon;
  onClick: () => void;
  children: ReactNode;
  compact?: boolean;
  pressed?: boolean;
}

export function Button({ icon: Icon, onClick, children, compact = false, pressed }: ButtonProps) {
  const size = compact ? 'px-3 py-1.5 text-sm' : 'px-6 py-3';
  const state = pressed ? 'bg-owl-yellow text-night' : 'text-owl-yellow';
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={pressed}
      className={`inline-flex items-center gap-2 rounded-full border border-owl-yellow ${size} ${state}`}
    >
      <Icon aria-hidden="true" className="size-5" />
      {children}
    </button>
  );
}
