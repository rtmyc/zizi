import { useEffect } from 'react';
import { computeStageMapping } from '@/components/owl/sources/stageMapping';
import { t, type TranslationKey } from '@/i18n/t';
import { useZiziStore } from '@/store/zizi';

const detectorLabels: Record<'idle' | 'loading' | 'ready' | 'error', TranslationKey> = {
  idle: 'debug.detector.idle',
  loading: 'debug.detector.loading',
  ready: 'debug.detector.ready',
  error: 'debug.detector.error',
};

export function DebugOverlay() {
  const debug = useZiziStore((state) => state.debug);
  const motion = useZiziStore((state) => state.motion);
  const camera = useZiziStore((state) => state.camera);
  const getVideo = useZiziStore((state) => state.getVideo);
  const setDebug = useZiziStore((state) => state.setDebug);
  const enabled = debug.enabled;

  useEffect(() => {
    if (!enabled) return undefined;
    let frames = 0;
    let windowStart = performance.now();
    let handle = 0;
    const count = (now: number): void => {
      frames += 1;
      if (now - windowStart >= 1000) {
        setDebug({ fps: Math.round((frames * 1000) / (now - windowStart)) });
        frames = 0;
        windowStart = now;
      }
      handle = requestAnimationFrame(count);
    };
    handle = requestAnimationFrame(count);
    return () => cancelAnimationFrame(handle);
  }, [enabled, setDebug]);

  if (!enabled) return null;

  const video = getVideo();
  const mirror = camera.kind === 'live' && camera.facing === 'user';
  const mapping =
    video && video.videoWidth > 0
      ? computeStageMapping(
          { w: video.videoWidth, h: video.videoHeight },
          { w: window.innerWidth, h: window.innerHeight },
          mirror,
        )
      : null;

  const rows: [TranslationKey, string][] = [
    ['debug.detector', t(detectorLabels[debug.detector])],
    ['debug.fps', String(debug.fps)],
    ['debug.inference', `${debug.inferenceMs.toFixed(1)} ms`],
    ['debug.rate', `${debug.inferenceRate.toFixed(1)} /s`],
    ['debug.delegate', debug.delegate ?? t('debug.none')],
    ['debug.score', debug.scoreThreshold.toFixed(2)],
    ['debug.motion', motion.level.toFixed(3)],
    ['debug.luminance', motion.luminance.toFixed(2)],
    ['debug.build', debug.buildId],
  ];

  return (
    <>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        {mapping &&
          debug.boxes.map((detection, index) => {
            const { box } = detection;
            const a = mapping.toStage(box.x, box.y);
            const b = mapping.toStage(box.x + box.w, box.y + box.h);
            return (
              <div
                key={index}
                className="absolute border-2 border-night-green"
                style={{
                  left: `${Math.min(a.x, b.x) * 100}%`,
                  top: `${Math.min(a.y, b.y) * 100}%`,
                  width: `${Math.abs(b.x - a.x) * 100}%`,
                  height: `${Math.abs(b.y - a.y) * 100}%`,
                }}
              />
            );
          })}
      </div>
      <section
        aria-label={t('debug.region')}
        className="fixed left-2 top-2 z-30 rounded-lg bg-night/80 p-2 font-mono text-xs text-night-green"
      >
        <dl className="grid grid-cols-[auto_auto] gap-x-3">
          {rows.map(([label, value]) => (
            <div key={label} className="contents">
              <dt>{t(label)}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
