import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

interface ButtonProps {
  icon: LucideIcon;
  onClick: () => void;
  children: ReactNode;
}

export function Button({ icon: Icon, onClick, children }: ButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 rounded-full border border-owl-yellow px-6 py-3 text-owl-yellow"
    >
      <Icon aria-hidden="true" className="size-5" />
      {children}
    </button>
  );
}
