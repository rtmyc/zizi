import { useEffect, type CSSProperties } from 'react';
import type { OwlState } from '@/components/owl/owlController';
import { computeStageMapping } from '@/components/owl/sources/stageMapping';
import { t, type TranslationKey } from '@/i18n/t';
import { useZiziStore } from '@/store/zizi';

const detectorLabels: Record<'idle' | 'loading' | 'ready' | 'error', TranslationKey> = {
  idle: 'debug.detector.idle',
  loading: 'debug.detector.loading',
  ready: 'debug.detector.ready',
  error: 'debug.detector.error',
};

const owlStates: OwlState[] = ['sleeping', 'waking', 'idleDrift', 'stirring', 'locked', 'lost', 'alarm'];

function parseOwlState(value: string): OwlState | null {
  return owlStates.find((state) => state === value) ?? null;
}

export function DebugOverlay() {
  const debug = useZiziStore((state) => state.debug);
  const motion = useZiziStore((state) => state.motion);
  const target = useZiziStore((state) => state.target);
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

  const none = t('debug.none');
  const raw = debug.raw;
  const rawSummary = raw
    ? `${raw.count}, ${raw.topScore === null ? none : raw.topScore.toFixed(2)} ${raw.topCategory ?? ''}`
    : none;
  const rawBox = raw?.topBox
    ? `${Math.round(raw.topBox.x)}, ${Math.round(raw.topBox.y)}, ${Math.round(raw.topBox.w)} x ${Math.round(raw.topBox.h)}`
    : none;

  const rows: [TranslationKey, string][] = [
    ['debug.detector', t(detectorLabels[debug.detector])],
    ['debug.face', t(detectorLabels[debug.face])],
    ['debug.fps', String(debug.fps)],
    ['debug.inference', `${debug.inferenceMs.toFixed(1)} ms`],
    ['debug.rate', `${debug.inferenceRate.toFixed(1)} /s`],
    ['debug.delegate', debug.delegate ?? none],
    ['debug.score', debug.scoreThreshold.toFixed(2)],
    ['debug.raw', rawSummary],
    ['debug.rawBox', rawBox],
    ['debug.aim', t(target.aim === 'eyes' ? 'debug.aim.eyes' : 'debug.aim.head')],
    ['debug.owlState', t(`debug.owl.${debug.owlState}`)],
    ['debug.motion', motion.level.toFixed(3)],
    ['debug.luminance', motion.luminance.toFixed(2)],
    ['debug.build', debug.buildId],
  ];

  function rectStyle(box: { x: number; y: number; w: number; h: number }): CSSProperties | null {
    if (!mapping) return null;
    const a = mapping.toStage(box.x, box.y);
    const b = mapping.toStage(box.x + box.w, box.y + box.h);
    return {
      left: `${Math.min(a.x, b.x) * 100}%`,
      top: `${Math.min(a.y, b.y) * 100}%`,
      width: `${Math.abs(b.x - a.x) * 100}%`,
      height: `${Math.abs(b.y - a.y) * 100}%`,
    };
  }

  const gaze = mapping && target.present ? mapping.toStage(target.x, target.y) : null;

  return (
    <>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        {debug.boxes.map((detection, index) => {
          const style = rectStyle(detection.box);
          return style && <div key={`person-${index}`} className="absolute border-2 border-night-green" style={style} />;
        })}
        {debug.faces.map((box, index) => {
          const style = rectStyle(box);
          return style && <div key={`face-${index}`} className="absolute border-2 border-owl-yellow" style={style} />;
        })}
        {gaze && (
          <div
            className="absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-night bg-owl-yellow"
            style={{ left: `${gaze.x * 100}%`, top: `${gaze.y * 100}%` }}
          />
        )}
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
        <label className="mt-1 flex items-center gap-2">
          <span>{t('debug.force')}</span>
          <select
            value={debug.forcedOwlState ?? ''}
            onChange={(event) => setDebug({ forcedOwlState: parseOwlState(event.target.value) })}
            className="rounded border border-night-green/50 bg-night px-1 text-night-green"
          >
            <option value="">{t('debug.force.auto')}</option>
            {owlStates.map((state) => (
              <option key={state} value={state}>
                {t(`debug.owl.${state}`)}
              </option>
            ))}
          </select>
        </label>
      </section>
    </>
  );
}
