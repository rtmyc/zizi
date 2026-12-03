import { computeStageMapping, type StageMapping } from '@/components/owl/sources/stageMapping';
import type { GazeTarget, TargetSource } from '@/components/owl/sources/sourceTypes';
import { useZiziStore, type ZiziState } from '@/store/zizi';

function clamp01(value: number): number {
  return Math.min(1, Math.max(0, value));
}

export function createTrackerSource(): TargetSource {
  return {
    subscribe(listener) {
      const video = useZiziStore.getState().getVideo();
      let mapping: StageMapping | null = null;

      function recompute(): void {
        const state = useZiziStore.getState();
        const mirror = state.camera.kind === 'live' && state.camera.facing === 'user';
        mapping =
          video && video.videoWidth > 0
            ? computeStageMapping(
                { w: video.videoWidth, h: video.videoHeight },
                { w: window.innerWidth, h: window.innerHeight },
                mirror,
              )
            : null;
      }

      function toStage(x: number, y: number): { x: number; y: number } {
        if (!mapping) recompute();
        const point = mapping ? mapping.toStage(x, y) : { x, y };
        return { x: clamp01(point.x), y: clamp01(point.y) };
      }

      function emitPerson(state: ZiziState): void {
        const { target, motion } = state;
        const point = toStage(target.x, target.y);
        const gaze: GazeTarget = {
          ...point,
          present: target.present,
          at: target.lastSeenAt ?? performance.now(),
          kind: 'person',
          aim: target.aim,
          light: motion.luminance,
        };
        listener(gaze);
      }

      function emitMotion(state: ZiziState): void {
        const { motion } = state;
        const centroid = motion.centroid ?? { x: 0.5, y: 0.5 };
        const point = toStage(centroid.x, centroid.y);
        listener({
          ...point,
          present: motion.moving && motion.centroid !== null,
          at: performance.now(),
          kind: 'motion',
          light: motion.luminance,
          level: motion.level,
        });
      }

      recompute();
      window.addEventListener('resize', recompute);
      window.addEventListener('orientationchange', recompute);
      video?.addEventListener('loadedmetadata', recompute);
      video?.addEventListener('resize', recompute);

      const unsubscribeStore = useZiziStore.subscribe((state, previous) => {
        if (state.camera !== previous.camera) recompute();
        if (state.target !== previous.target) emitPerson(state);
        if (state.motion !== previous.motion) emitMotion(state);
      });
      const initial = useZiziStore.getState();
      emitPerson(initial);
      emitMotion(initial);

      return () => {
        unsubscribeStore();
        window.removeEventListener('resize', recompute);
        window.removeEventListener('orientationchange', recompute);
        video?.removeEventListener('loadedmetadata', recompute);
        video?.removeEventListener('resize', recompute);
      };
    },
  };
}
