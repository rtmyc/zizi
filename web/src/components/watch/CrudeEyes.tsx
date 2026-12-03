import { useEffect, useRef } from 'react';
import { createTrackerSource } from '@/components/owl/sources/trackerSource';

function EyeDisc() {
  return (
    <span className="grid size-14 place-content-center rounded-full bg-owl-yellow">
      <span className="size-6 rounded-full bg-night" />
    </span>
  );
}

export function CrudeEyes() {
  const groupRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const group = groupRef.current;
    if (!group) return undefined;
    return createTrackerSource().subscribe((target) => {
      group.style.transform = `translate3d(calc(${target.x.toFixed(4)} * 100dvw), calc(${target.y.toFixed(4)} * 100dvh), 0)`;
      group.style.opacity = target.present ? '1' : '0.25';
    });
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
      <div
        ref={groupRef}
        className="absolute left-0 top-0 opacity-25 transition-[transform,opacity] duration-150 ease-out"
        style={{ transform: 'translate3d(50dvw, 50dvh, 0)' }}
      >
        <div className="flex -translate-x-1/2 -translate-y-1/2 gap-6">
          <EyeDisc />
          <EyeDisc />
        </div>
      </div>
    </div>
  );
}
