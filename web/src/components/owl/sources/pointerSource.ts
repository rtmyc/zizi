import type { GazeTarget, TargetSource } from '@/components/owl/sources/sourceTypes';

const touchRefreshMs = 500;

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function createPointerSource(): TargetSource {
  return {
    subscribe(listener) {
      let last: { x: number; y: number } | null = null;
      let touchHeld = false;
      let refresh: ReturnType<typeof setInterval> | null = null;

      function emit(present: boolean): void {
        if (!last) return;
        const gaze: GazeTarget = { x: last.x, y: last.y, present, at: performance.now(), kind: 'pointer' };
        listener(gaze);
      }

      function stopRefresh(): void {
        if (refresh !== null) clearInterval(refresh);
        refresh = null;
      }

      function remember(event: PointerEvent): void {
        last = {
          x: clamp01(event.clientX / window.innerWidth),
          y: clamp01(event.clientY / window.innerHeight),
        };
      }

      function onMove(event: PointerEvent): void {
        if (event.pointerType === 'touch' && !touchHeld) return;
        remember(event);
        emit(true);
      }

      function onDown(event: PointerEvent): void {
        remember(event);
        emit(true);
        if (event.pointerType === 'touch') {
          touchHeld = true;
          stopRefresh();
          refresh = setInterval(() => emit(true), touchRefreshMs);
        }
      }

      function onUp(event: PointerEvent): void {
        if (event.pointerType !== 'touch') return;
        touchHeld = false;
        stopRefresh();
        emit(false);
      }

      function onLeave(): void {
        if (!touchHeld) emit(false);
      }

      window.addEventListener('pointermove', onMove, { passive: true });
      window.addEventListener('pointerdown', onDown, { passive: true });
      window.addEventListener('pointerup', onUp, { passive: true });
      window.addEventListener('pointercancel', onUp, { passive: true });
      document.documentElement.addEventListener('pointerleave', onLeave);

      return () => {
        stopRefresh();
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerdown', onDown);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        document.documentElement.removeEventListener('pointerleave', onLeave);
      };
    },
  };
}
