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

      function emit(state: ZiziState): void {
        if (!mapping) recompute();
        const { target, motion } = state;
        const point = mapping ? mapping.toStage(target.x, target.y) : { x: target.x, y: target.y };
        const gaze: GazeTarget = {
          x: clamp01(point.x),
          y: clamp01(point.y),
          present: target.present,
          at: target.lastSeenAt ?? performance.now(),
          kind: 'person',
          aim: target.aim,
          light: motion.luminance,
        };
        listener(gaze);
      }

      recompute();
      window.addEventListener('resize', recompute);
      window.addEventListener('orientationchange', recompute);
      video?.addEventListener('loadedmetadata', recompute);
      video?.addEventListener('resize', recompute);

      const unsubscribeStore = useZiziStore.subscribe((state, previous) => {
        if (state.camera !== previous.camera) recompute();
        if (state.target !== previous.target || state.motion !== previous.motion) emit(state);
      });
      emit(useZiziStore.getState());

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
