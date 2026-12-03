import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { Owl } from '@/components/owl/Owl';
import { createOwlController, type OwlController, type OwlPlacement } from '@/components/owl/owlController';
import { collectOwlParts } from '@/components/owl/owlParts';
import { owlDirectiveFor } from '@/components/owl/owlStateFromBrain';
import { owlView } from '@/components/owl/owlTokens';
import { createAttentionSource } from '@/components/owl/sources/attentionSource';
import { createPointerSource } from '@/components/owl/sources/pointerSource';
import { createTrackerSource } from '@/components/owl/sources/trackerSource';
import { usePrefersReducedMotion } from '@/components/ui/usePrefersReducedMotion';
import { urlFlags } from '@/config/demo';
import { useZiziStore } from '@/store/zizi';

const heroCentreY = 0.44;
const glide = 'transform 700ms cubic-bezier(0.22, 0.61, 0.36, 1), opacity 700ms ease';
const fade = 'opacity 180ms linear';
const dimmedOpacity = 0.35;

interface HeroSize {
  width: number;
  height: number;
}

function heroSize(): HeroSize {
  const width = Math.min(window.innerWidth * 0.6, 560, window.innerHeight * 0.7);
  return { width, height: (width * owlView.height) / owlView.width };
}

export function OwlLayer() {
  const { pathname } = useLocation();
  const aimOpen = useZiziStore((state) => state.aimOpen);
  const forcedState = useZiziStore((state) => state.debug.forcedOwlState);
  const reducedMotion = usePrefersReducedMotion();
  const [size, setSize] = useState<HeroSize>(heroSize);

  const wrapperRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<OwlController | null>(null);
  const applyRef = useRef<(() => void) | null>(null);
  const aimVisibleRef = useRef(false);
  const placedRef = useRef(false);
  const lastTransformRef = useRef('');
  const placementRef = useRef<OwlPlacement | null>(null);

  const aimVisible = aimOpen && pathname === '/watch';

  useEffect(() => {
    const head = headRef.current;
    if (!head) return undefined;

    const source = createAttentionSource({
      person: createTrackerSource(),
      pointer: createPointerSource(),
      isWatching: () => useZiziStore.getState().camera.kind === 'live',
      personPriority: () => false,
      pointerOnly: urlFlags.owlPointerOnly,
    });
    const controller = createOwlController({
      parts: collectOwlParts(head),
      source,
      reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
      onState: (next) => useZiziStore.getState().setDebug({ owlState: next }),
    });
    controllerRef.current = controller;
    if (placementRef.current) controller.setPlacement(placementRef.current);

    let lastDesired: ReturnType<typeof owlDirectiveFor> = 'idle';
    const apply = (): void => {
      const state = useZiziStore.getState();
      const desired = owlDirectiveFor({
        aimVisible: aimVisibleRef.current,
        cameraLive: state.camera.kind === 'live',
        moving: state.motion.moving,
        personPresent: state.target.present,
      });
      if (desired !== lastDesired) {
        const wakes = lastDesired === 'sleeping' && desired === 'idle';
        lastDesired = desired;
        controller.setDirective(wakes ? 'waking' : desired);
      }
      controller.force(state.debug.forcedOwlState);
    };
    applyRef.current = apply;

    controller.setDirective('waking');
    controller.start();
    const unsubscribe = useZiziStore.subscribe(apply);

    return () => {
      unsubscribe();
      applyRef.current = null;
      controller.dispose();
      controllerRef.current = null;
    };
  }, []);

  useEffect(() => {
    aimVisibleRef.current = aimVisible;
    applyRef.current?.();
  }, [aimVisible, forcedState]);

  useEffect(() => {
    controllerRef.current?.setReducedMotion(reducedMotion);
  }, [reducedMotion]);

  useEffect(() => {
    const onResize = (): void => setSize(heroSize());
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  useLayoutEffect(() => {
    const wrapper = wrapperRef.current;
    if (!wrapper) return undefined;

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;
    const slot = document.querySelector<HTMLElement>('[data-owl-perch]');
    let x = (viewportWidth - size.width) / 2;
    let y = viewportHeight * heroCentreY - size.height / 2;
    let scale = 1;
    let cx = 0.5;
    let cy = heroCentreY;
    if (slot) {
      const rect = slot.getBoundingClientRect();
      scale = rect.height / size.height;
      x = rect.left;
      y = rect.top;
      cx = (rect.left + rect.width / 2) / viewportWidth;
      cy = (rect.top + rect.height / 2) / viewportHeight;
    }
    const transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(4)})`;
    const opacity = aimVisible ? String(dimmedOpacity) : '1';
    placementRef.current = { cx, cy, width: size.width };
    controllerRef.current?.setPlacement(placementRef.current);

    if (!placedRef.current) {
      wrapper.style.transition = 'none';
      wrapper.style.transform = transform;
      wrapper.style.opacity = opacity;
      lastTransformRef.current = transform;
      placedRef.current = true;
      const handle = requestAnimationFrame(() => {
        wrapper.style.transition = reducedMotion ? fade : glide;
      });
      return () => cancelAnimationFrame(handle);
    }

    if (!reducedMotion || lastTransformRef.current === transform) {
      wrapper.style.transition = reducedMotion ? fade : glide;
      wrapper.style.transform = transform;
      lastTransformRef.current = transform;
      wrapper.style.opacity = opacity;
      return undefined;
    }

    wrapper.style.transition = fade;
    wrapper.style.opacity = '0';
    lastTransformRef.current = transform;
    const timer = setTimeout(() => {
      wrapper.style.transition = 'none';
      wrapper.style.transform = transform;
      wrapper.style.transition = fade;
      wrapper.style.opacity = opacity;
    }, 200);
    return () => clearTimeout(timer);
  }, [pathname, size, aimVisible, reducedMotion]);

  return (
    <div
      ref={wrapperRef}
      aria-hidden="true"
      className="pointer-events-none fixed left-0 top-0 z-10 origin-top-left will-change-transform"
      style={{ width: size.width, height: size.height }}
    >
      <div ref={headRef} className="size-full">
        <Owl />
      </div>
    </div>
  );
}
