import { useEffect } from 'react';
import { computeMagneticOffsets } from './motion-utils';

function canUseMagneticPointer(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return (
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

const PROXIMITY_RADIUS = 16;

const TARGET_SELECTOR = [
  'button',
  '[role="button"]',
  'a.btn',
  'a.nav-dashboard-btn',
  'a.nav-client-portal-btn',
  '[data-ox-magnetic]',
].join(', ');

interface RegisteredInstance {
  button: HTMLElement;
  inner: HTMLElement;
  appliedOuter: { x: number; y: number };
  baseTransform: string;
  isActive: boolean;
  applyAt: (x: number, y: number) => void;
  reset: () => void;
}

function getRestRect(rect: DOMRect, appliedOuter: { x: number; y: number }) {
  return {
    left: rect.left - appliedOuter.x,
    right: rect.right - appliedOuter.x,
    top: rect.top - appliedOuter.y,
    bottom: rect.bottom - appliedOuter.y,
    width: rect.width,
    height: rect.height,
  };
}

function distanceToRect(
  x: number,
  y: number,
  rect: { left: number; right: number; top: number; bottom: number }
) {
  const dx = x < rect.left ? rect.left - x : x > rect.right ? x - rect.right : 0;
  const dy = y < rect.top ? rect.top - y : y > rect.bottom ? y - rect.bottom : 0;
  return Math.hypot(dx, dy);
}

function wrapInner(button: HTMLElement): HTMLElement {
  for (let i = 0; i < button.children.length; i += 1) {
    const child = button.children[i] as HTMLElement;
    if (child.classList?.contains('ox-magnetic-btn__inner')) {
      return child;
    }
  }
  const inner = document.createElement('span');
  inner.className = 'ox-magnetic-btn__inner';
  while (button.firstChild) {
    inner.appendChild(button.firstChild);
  }
  button.appendChild(inner);
  return inner;
}

function isEligible(el: HTMLElement): boolean {
  if (!el.isConnected) return false;
  if ((el as HTMLButtonElement).disabled || el.getAttribute('aria-disabled') === 'true') {
    return false;
  }
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return false;
  if (
    rect.bottom < -PROXIMITY_RADIUS ||
    rect.top > window.innerHeight + PROXIMITY_RADIUS ||
    rect.right < -PROXIMITY_RADIUS ||
    rect.left > window.innerWidth + PROXIMITY_RADIUS
  ) {
    return false;
  }
  const style = window.getComputedStyle(el);
  return (
    style.display !== 'none' &&
    style.visibility !== 'hidden' &&
    style.pointerEvents !== 'none' &&
    style.opacity !== '0'
  );
}

/**
 * Global React progressive magnetic enhancer across all portal/admin buttons.
 * Applies 16px proximity radius (0.2x outer capped at +/-8px, 0.38x inner visual lean,
 * 350ms cubic-bezier(0.22, 1, 0.36, 1) return) while guarding touch & reduced motion.
 */
export function useGlobalMotion() {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;

    const registry = new Map<HTMLElement, RegisteredInstance>();
    let lastPointer: { x: number; y: number } | null = null;
    let rafId: number | null = null;
    let enhanceRaf: number | null = null;

    const attach = (el: HTMLElement) => {
      if (
        registry.has(el) ||
        el.classList.contains('ox-magnetic-btn') ||
        el.closest('.ox-no-magnetic, [data-magnetic-ignore="true"]')
      ) {
        return;
      }

      const baseTransform = el.style.transform ? el.style.transform.trim() : '';
      el.classList.add('ox-magnetic-target');
      const inner = wrapInner(el);

      const inst: RegisteredInstance = {
        button: el,
        inner,
        appliedOuter: { x: 0, y: 0 },
        baseTransform,
        isActive: false,
        applyAt(clientX: number, clientY: number) {
          if (!canUseMagneticPointer()) return;
          if (!inst.inner.isConnected || inst.inner.parentElement !== el) {
            inst.inner = wrapInner(el);
          }
          const rect = el.getBoundingClientRect();
          if (rect.width <= 0 || rect.height <= 0) return;
          const res = computeMagneticOffsets({
            clientX,
            clientY,
            rectLeft: rect.left,
            rectTop: rect.top,
            rectWidth: rect.width,
            rectHeight: rect.height,
            appliedOuterX: inst.appliedOuter.x,
            appliedOuterY: inst.appliedOuter.y,
            outerFactor: 0.2,
            innerVisualFactor: 0.38,
            maxOffset: 8,
          });
          inst.appliedOuter = { x: res.outerX, y: res.outerY };
          inst.isActive = true;
          el.setAttribute('data-magnetic-active', 'true');
          const t = `translate3d(${res.outerX}px, ${res.outerY}px, 0)`;
          el.style.transform = inst.baseTransform ? `${inst.baseTransform} ${t}` : t;
          inst.inner.style.transform = `translate3d(${res.innerDeltaX}px, ${res.innerDeltaY}px, 0)`;
        },
        reset() {
          inst.appliedOuter = { x: 0, y: 0 };
          if (inst.isActive || el.hasAttribute('data-magnetic-active')) {
            inst.isActive = false;
            el.removeAttribute('data-magnetic-active');
            el.style.transform = inst.baseTransform;
            inst.inner.style.transform = '';
          }
        },
      };

      registry.set(el, inst);
    };

    const enhanceAll = () => {
      document.querySelectorAll<HTMLElement>(TARGET_SELECTOR).forEach(attach);
      registry.forEach((inst, el) => {
        if (!el.isConnected) {
          inst.reset();
          registry.delete(el);
        }
      });
    };

    const resetAll = () => {
      registry.forEach((inst) => inst.reset());
    };

    const processPointer = () => {
      rafId = null;
      if (!lastPointer || !canUseMagneticPointer()) {
        resetAll();
        return;
      }
      let best: RegisteredInstance | null = null;
      let bestDist = Infinity;
      let bestCenter = Infinity;

      registry.forEach((inst, el) => {
        if (!el.isConnected) {
          registry.delete(el);
          return;
        }
        if (!isEligible(el)) {
          if (inst.isActive) inst.reset();
          return;
        }
        const rect = el.getBoundingClientRect();
        const rest = getRestRect(rect, inst.appliedOuter);
        const dist = distanceToRect(lastPointer!.x, lastPointer!.y, rest);
        if (dist <= PROXIMITY_RADIUS) {
          const cx = rest.left + rest.width / 2;
          const cy = rest.top + rest.height / 2;
          const cDist = Math.hypot(lastPointer!.x - cx, lastPointer!.y - cy);
          if (dist < bestDist - 0.5 || (Math.abs(dist - bestDist) <= 0.5 && cDist < bestCenter)) {
            bestDist = dist;
            bestCenter = cDist;
            best = inst;
          }
        }
      });

      registry.forEach((inst) => {
        if (inst === best) inst.applyAt(lastPointer!.x, lastPointer!.y);
        else if (inst.isActive) inst.reset();
      });
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || !canUseMagneticPointer()) return;
      lastPointer = { x: e.clientX, y: e.clientY };
      if (rafId === null) {
        rafId = requestAnimationFrame(processPointer);
      }
    };

    const onPointerLeave = () => {
      lastPointer = null;
      resetAll();
    };

    enhanceAll();
    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('blur', onPointerLeave);
    window.addEventListener('scroll', resetAll, { passive: true });

    const observer = new MutationObserver(() => {
      if (enhanceRaf !== null) return;
      enhanceRaf = requestAnimationFrame(() => {
        enhanceRaf = null;
        enhanceAll();
      });
    });
    observer.observe(document.body, { childList: true, subtree: true });

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      if (enhanceRaf !== null) cancelAnimationFrame(enhanceRaf);
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('blur', onPointerLeave);
      window.removeEventListener('scroll', resetAll);
      observer.disconnect();
      resetAll();
    };
  }, []);
}
