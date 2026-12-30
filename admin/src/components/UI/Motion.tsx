import { useEffect, useRef, useState } from 'react';
import type { AnimationEvent, CSSProperties, ReactNode } from 'react';

export interface SkeletonRevealProps {
  loading: boolean;
  children: ReactNode;
  skeleton?: ReactNode;
  className?: string;
  contentClassName?: string;
  skeletonClassName?: string;
  durationMs?: number;
  ariaLabel?: string;
}

export function SkeletonReveal({
  loading,
  children,
  skeleton,
  className = '',
  contentClassName = '',
  skeletonClassName = '',
  durationMs = 400,
  ariaLabel = 'Loading content',
}: SkeletonRevealProps) {
  const effectiveLoading = Boolean(loading);
  const [prevLoading, setPrevLoading] = useState(effectiveLoading);
  const [phase, setPhase] = useState<'idle' | 'loading' | 'revealing' | 'revealed'>(() =>
    effectiveLoading ? 'loading' : 'idle'
  );
  const timerRef = useRef<number | null>(null);

  if (effectiveLoading !== prevLoading) {
    setPrevLoading(effectiveLoading);
    if (effectiveLoading) {
      setPhase('loading');
    } else if (phase === 'loading') {
      setPhase('revealing');
    } else {
      setPhase('idle');
    }
  }

  useEffect(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (phase !== 'revealing') return;
    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setPhase('revealed');
    }, (reduced ? 220 : durationMs) + 60);
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [phase, durationMs]);

  const handleEnd = (e: AnimationEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (phase === 'revealing') {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      setPhase('revealed');
    }
  };

  const showSkeleton = phase === 'loading' || phase === 'revealing';
  const hasCustomSkeleton = skeleton !== undefined && skeleton !== null;
  const useOverlay = !hasCustomSkeleton || phase === 'revealing';

  return (
    <div
      className={`ox-skeleton-reveal ${className}`.trim()}
      data-state={phase}
      style={{ ['--ox-duration-reveal' as string]: `${durationMs}ms` } as CSSProperties}
      aria-busy={effectiveLoading ? 'true' : undefined}
    >
      {!(phase === 'loading' && hasCustomSkeleton) && (
        <div
          className={`ox-skeleton-reveal__content ${contentClassName}`.trim()}
          aria-hidden={phase === 'loading' ? 'true' : undefined}
        >
          {children}
        </div>
      )}

      {phase === 'loading' && hasCustomSkeleton ? (
        <div
          className={`ox-skeleton-reveal__content ${contentClassName}`.trim()}
          aria-hidden="true"
          style={{ position: 'absolute', inset: 0, visibility: 'hidden', pointerEvents: 'none' }}
        >
          {children}
        </div>
      ) : null}

      {showSkeleton && (
        <div
          role={phase === 'loading' ? 'status' : undefined}
          aria-label={phase === 'loading' ? ariaLabel : undefined}
          aria-hidden={phase === 'revealing' ? 'true' : undefined}
          className={[
            'ox-skeleton-reveal__layer',
            useOverlay ? 'ox-skeleton-reveal__layer--overlay' : '',
            skeletonClassName,
          ]
            .filter(Boolean)
            .join(' ')}
          onAnimationEnd={handleEnd}
        >
          {hasCustomSkeleton ? (
            skeleton
          ) : (
            <div className="ox-skeleton-default" aria-hidden="true">
              <div className="ox-skeleton-default__line ox-skeleton-default__line--title" />
              <div className="ox-skeleton-default__line ox-skeleton-default__line--wide" />
              <div className="ox-skeleton-default__line ox-skeleton-default__line--mid" />
            </div>
          )}
          <div className="ox-skeleton-reveal__shimmer" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}

/**
 * Lazy-child gate that keeps skeleton mounted until loading === false,
 * then smoothly wipes skeleton -> rendered content via synchronized shimmer + clip-path.
 */
export function SkeletonGate({
  loading,
  skeleton,
  children,
  className = '',
  skeletonClassName = 'ox-skeleton-reveal__layer--seamless',
  durationMs = 400,
  ariaLabel = 'Loading content',
}: {
  loading: boolean;
  skeleton?: ReactNode;
  children: () => ReactNode;
  className?: string;
  skeletonClassName?: string;
  durationMs?: number;
  ariaLabel?: string;
}) {
  const [prevLoading, setPrevLoading] = useState(Boolean(loading));
  const [phase, setPhase] = useState<'idle' | 'loading' | 'revealing' | 'revealed'>(() =>
    loading ? 'loading' : 'idle'
  );
  const timerRef = useRef<number | null>(null);

  if (Boolean(loading) !== prevLoading) {
    setPrevLoading(Boolean(loading));
    if (loading) {
      setPhase('loading');
    } else if (phase === 'loading') {
      setPhase('revealing');
    } else {
      setPhase('idle');
    }
  }

  useEffect(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (phase !== 'revealing') return;
    const reduced =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setPhase('revealed');
    }, (reduced ? 220 : durationMs) + 60);
    return () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    };
  }, [phase, durationMs]);

  const showSkeleton = phase === 'loading' || phase === 'revealing';

  return (
    <div
      className={`ox-skeleton-reveal ${className}`.trim()}
      data-state={phase}
      style={{ ['--ox-duration-reveal' as string]: `${durationMs}ms` } as CSSProperties}
      aria-busy={loading ? 'true' : undefined}
    >
      {!loading && (
        <div className="ox-skeleton-reveal__content">{children()}</div>
      )}
      {showSkeleton && (
        <div
          role={phase === 'loading' ? 'status' : undefined}
          aria-label={phase === 'loading' ? ariaLabel : undefined}
          aria-hidden={phase === 'revealing' ? 'true' : undefined}
          className={[
            'ox-skeleton-reveal__layer',
            !loading ? 'ox-skeleton-reveal__layer--overlay' : '',
            skeletonClassName,
          ]
            .filter(Boolean)
            .join(' ')}
        >
          {skeleton || (
            <div className="ox-skeleton-block p-6 space-y-3" style={{ border: '1px solid rgba(255,255,255,0.08)' }}>
              <div className="ox-skeleton-default__line ox-skeleton-default__line--title" />
              <div className="ox-skeleton-default__line ox-skeleton-default__line--wide" />
              <div className="ox-skeleton-default__line ox-skeleton-default__line--mid" />
            </div>
          )}
          <div className="ox-skeleton-reveal__shimmer" aria-hidden="true" />
        </div>
      )}
    </div>
  );
}

export function AdminSkeletonBlock({
  ariaLabel = 'Loading',
  rows = 3,
  compact = false,
}: {
  ariaLabel?: string;
  rows?: number;
  compact?: boolean;
}) {
  return (
    <div
      className="ox-skeleton-reveal__layer w-full"
      role="status"
      aria-label={ariaLabel}
      style={{ padding: compact ? '14px 16px' : '24px' }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: compact ? 10 : 14 }}>
        <div className="ox-skeleton-default__line" style={{ width: '36%', height: compact ? 12 : 16 }} />
        {Array.from({ length: rows }).map((_, i) => (
          <div
            key={i}
            className="ox-skeleton-default__line"
            style={{ width: i === rows - 1 ? '68%' : '92%', height: compact ? 10 : 12 }}
          />
        ))}
      </div>
      <div className="ox-skeleton-reveal__shimmer" aria-hidden="true" />
    </div>
  );
}

const PROXIMITY_RADIUS = 16;

function clamp(v: number, min: number, max: number) {
  return Math.min(Math.max(v, min), max);
}

function canUseMagnetic() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return (
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function useAdminGlobalMotion() {
  useEffect(() => {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const selector = 'button, [role="button"], a.btn, [data-ox-magnetic]';
    const registry = new Map<
      HTMLElement,
      {
        el: HTMLElement;
        inner: HTMLElement;
        outer: { x: number; y: number };
        base: string;
        active: boolean;
      }
    >();
    let pointer: { x: number; y: number } | null = null;
    let raf: number | null = null;
    let enhRaf: number | null = null;

    const wrapInner = (el: HTMLElement) => {
      for (let i = 0; i < el.children.length; i += 1) {
        const c = el.children[i] as HTMLElement;
        if (c.classList?.contains('ox-magnetic-btn__inner')) return c;
      }
      const s = document.createElement('span');
      s.className = 'ox-magnetic-btn__inner';
      while (el.firstChild) s.appendChild(el.firstChild);
      el.appendChild(s);
      return s;
    };

    const enhance = () => {
      document.querySelectorAll<HTMLElement>(selector).forEach((el) => {
        if (registry.has(el) || el.closest('.ox-no-magnetic')) return;
        const base = el.style.transform ? el.style.transform.trim() : '';
        el.classList.add('ox-magnetic-target');
        const inner = wrapInner(el);
        registry.set(el, { el, inner, outer: { x: 0, y: 0 }, base, active: false });
      });
      registry.forEach((_inst, el) => {
        if (!el.isConnected) registry.delete(el);
      });
    };

    const resetInst = (inst: {
      el: HTMLElement;
      inner: HTMLElement;
      outer: { x: number; y: number };
      base: string;
      active: boolean;
    }) => {
      inst.outer = { x: 0, y: 0 };
      if (inst.active || inst.el.hasAttribute('data-magnetic-active')) {
        inst.active = false;
        inst.el.removeAttribute('data-magnetic-active');
        inst.el.style.transform = inst.base;
        inst.inner.style.transform = '';
      }
    };

    const resetAll = () => registry.forEach(resetInst);

    const sweep = () => {
      raf = null;
      if (!pointer || !canUseMagnetic()) {
        resetAll();
        return;
      }
      let best: typeof registry extends Map<HTMLElement, infer V> ? V | null : null = null;
      let bestDist = Infinity;

      registry.forEach((inst, el) => {
        if (!el.isConnected || (el as HTMLButtonElement).disabled) {
          resetInst(inst);
          return;
        }
        const st = getComputedStyle(el);
        if (st.display === 'none' || st.visibility === 'hidden' || st.pointerEvents === 'none') {
          resetInst(inst);
          return;
        }
        const r = el.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return;
        const rl = r.left - inst.outer.x;
        const rt = r.top - inst.outer.y;
        const rr = r.right - inst.outer.x;
        const rb = r.bottom - inst.outer.y;
        const dxE = pointer!.x < rl ? rl - pointer!.x : pointer!.x > rr ? pointer!.x - rr : 0;
        const dyE = pointer!.y < rt ? rt - pointer!.y : pointer!.y > rb ? pointer!.y - rb : 0;
        const d = Math.hypot(dxE, dyE);
        if (d <= PROXIMITY_RADIUS && d < bestDist) {
          bestDist = d;
          best = inst;
        }
      });

      registry.forEach((inst) => {
        if (inst === best) {
          if (!inst.inner.isConnected || inst.inner.parentElement !== inst.el) {
            inst.inner = wrapInner(inst.el);
          }
          const r = inst.el.getBoundingClientRect();
          const cx = r.left - inst.outer.x + r.width / 2;
          const cy = r.top - inst.outer.y + r.height / 2;
          const dx = pointer!.x - cx;
          const dy = pointer!.y - cy;
          const outerX = Math.round(clamp(dx * 0.2, -8, 8) * 100) / 100;
          const outerY = Math.round(clamp(dy * 0.2, -8, 8) * 100) / 100;
          const innerDX = Math.round(clamp(dx * 0.18, -7.2, 7.2) * 100) / 100;
          const innerDY = Math.round(clamp(dy * 0.18, -7.2, 7.2) * 100) / 100;
          inst.outer = { x: outerX, y: outerY };
          inst.active = true;
          inst.el.setAttribute('data-magnetic-active', 'true');
          const tr = `translate3d(${outerX}px, ${outerY}px, 0)`;
          inst.el.style.transform = inst.base ? `${inst.base} ${tr}` : tr;
          inst.inner.style.transform = `translate3d(${innerDX}px, ${innerDY}px, 0)`;
        } else {
          resetInst(inst);
        }
      });
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || !canUseMagnetic()) return;
      pointer = { x: e.clientX, y: e.clientY };
      if (raf === null) raf = requestAnimationFrame(sweep);
    };
    const onLeave = () => {
      pointer = null;
      resetAll();
    };

    enhance();
    document.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);
    window.addEventListener('scroll', resetAll, { passive: true });
    const obs = new MutationObserver(() => {
      if (enhRaf !== null) return;
      enhRaf = requestAnimationFrame(() => {
        enhRaf = null;
        enhance();
      });
    });
    obs.observe(document.body, { childList: true, subtree: true });

    return () => {
      if (raf !== null) cancelAnimationFrame(raf);
      if (enhRaf !== null) cancelAnimationFrame(enhRaf);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
      window.removeEventListener('scroll', resetAll);
      obs.disconnect();
      resetAll();
    };
  }, []);
}
