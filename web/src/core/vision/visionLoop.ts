import { createMotionGate, idleMotion } from '@/core/vision/motionGate';
import { createPersonDetector } from '@/core/vision/personDetector';
import { absentTarget, createTracker } from '@/core/vision/tracker';
import type {
  Delegate,
  Detection,
  DetectorStatus,
  MotionReading,
  TargetState,
  VisionStats,
} from '@/core/vision/visionTypes';

export interface VisionSink {
  setMotion(motion: MotionReading): void;
  setTarget(target: TargetState): void;
  setStats(stats: VisionStats): void;
}

export interface VisionOptions {
  preferredDelegate: Delegate;
  scoreThreshold: number;
  assetBase: string;
}

export interface VisionLoop {
  start(video: HTMLVideoElement): void;
  stop(): void;
  dispose(): void;
}

const tickMs = 50;
const motionIntervalMs = 100;
const motionTailMs = 5000;
const heartbeatMs = 2000;
const mainThreadBudget = 0.35;
const fastestIntervalMs = 100;
const slowestIntervalMs = 500;
const costSmoothing = 0.3;
const rateSmoothing = 0.3;
const staleGapMs = 1000;
const maxErrors = 3;

export function createVisionLoop(sink: VisionSink, options: VisionOptions): VisionLoop {
  const gate = createMotionGate();
  const tracker = createTracker();
  const detector = createPersonDetector({
    assetBase: options.assetBase,
    scoreThreshold: options.scoreThreshold,
  });

  let video: HTMLVideoElement | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let loading: Promise<void> | null = null;
  let status: DetectorStatus = 'idle';
  let delegate: Delegate | null = null;
  let costMs: number | null = null;
  let rate = 0;
  let boxes: Detection[] = [];
  let targetPresent = false;
  let lastMotionAt: number | null = null;
  let lastMotionSampleAt = Number.NEGATIVE_INFINITY;
  let lastTickAt: number | null = null;
  let lastInferenceAt = Number.NEGATIVE_INFINITY;
  let nextInferenceAt = 0;
  let lastVideoTime = -1;
  let errors = 0;
  let fellBack = false;

  function publish(): void {
    sink.setStats({ detector: status, delegate, inferenceMs: costMs ?? 0, inferenceRate: rate, boxes });
  }

  function load(preferred: Delegate): void {
    status = 'loading';
    publish();
    const run: Promise<void> = detector.load(preferred).then(
      (result) => {
        if (loading !== run) return;
        delegate = result.delegate;
        status = 'ready';
        errors = 0;
        publish();
      },
      () => {
        if (loading !== run) return;
        status = 'error';
        publish();
      },
    );
    loading = run;
  }

  function onInferenceError(): void {
    errors += 1;
    if (delegate === 'GPU' && !fellBack) {
      fellBack = true;
      detector.close();
      load('CPU');
      return;
    }
    if (errors >= maxErrors) {
      status = 'error';
      publish();
    }
  }

  function infer(target: HTMLVideoElement): void {
    const startedAt = performance.now();
    let detections: Detection[];
    try {
      detections = detector.detect(target, startedAt);
    } catch {
      onInferenceError();
      return;
    }
    const finishedAt = performance.now();

    const cost = finishedAt - startedAt;
    costMs = costMs === null ? cost : costMs + (cost - costMs) * costSmoothing;
    const intervalMs = Math.min(slowestIntervalMs, Math.max(fastestIntervalMs, costMs / mainThreadBudget));
    if (Number.isFinite(lastInferenceAt)) {
      const instant = 1000 / (startedAt - lastInferenceAt);
      rate = rate === 0 ? instant : rate + (instant - rate) * rateSmoothing;
    }
    nextInferenceAt = startedAt + intervalMs;
    lastInferenceAt = startedAt;
    lastVideoTime = target.currentTime;
    errors = 0;

    const state = tracker.update(detections, finishedAt);
    targetPresent = state.present;
    boxes = detections;
    sink.setTarget(state);
    publish();
  }

  function schedule(): void {
    timer = setTimeout(tick, tickMs);
  }

  function tick(): void {
    timer = null;
    const target = video;
    if (!target) return;
    const now = performance.now();

    if (lastTickAt !== null && now - lastTickAt > staleGapMs) {
      gate.reset();
      tracker.reset();
      targetPresent = false;
      sink.setTarget(absentTarget);
    }
    lastTickAt = now;

    if (target.paused || target.readyState < 2 || target.videoWidth === 0) {
      gate.reset();
      schedule();
      return;
    }

    if (now - lastMotionSampleAt >= motionIntervalMs) {
      lastMotionSampleAt = now;
      const reading = gate.sample(target);
      if (reading.moving) lastMotionAt = now;
      sink.setMotion(reading);
    }

    const motionActive = lastMotionAt !== null && now - lastMotionAt < motionTailMs;
    const wanted = (motionActive || targetPresent) && now >= nextInferenceAt;
    const heartbeat = now - lastInferenceAt >= heartbeatMs;
    const newFrame = target.currentTime !== lastVideoTime;
    if (status === 'ready' && newFrame && (wanted || heartbeat)) infer(target);

    schedule();
  }

  function start(target: HTMLVideoElement): void {
    if (video === target && timer !== null) return;
    if (timer !== null) clearTimeout(timer);
    video = target;
    lastTickAt = null;
    lastInferenceAt = Number.NEGATIVE_INFINITY;
    nextInferenceAt = 0;
    if (status === 'idle' || status === 'error') {
      fellBack = false;
      load(options.preferredDelegate);
    }
    schedule();
  }

  function stop(): void {
    if (timer !== null) clearTimeout(timer);
    timer = null;
    video = null;
    lastMotionAt = null;
    lastMotionSampleAt = Number.NEGATIVE_INFINITY;
    lastVideoTime = -1;
    targetPresent = false;
    rate = 0;
    boxes = [];
    gate.reset();
    tracker.reset();
    sink.setMotion(idleMotion);
    sink.setTarget(absentTarget);
    publish();
  }

  function dispose(): void {
    stop();
    loading = null;
    detector.close();
    status = 'idle';
    delegate = null;
    costMs = null;
    publish();
  }

  return { start, stop, dispose };
}
