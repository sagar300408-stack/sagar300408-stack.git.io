import { useEffect, useRef, useState } from 'react';
import type { AnimationEvent, CSSProperties, ReactNode } from 'react';

export type SkeletonRevealPhase = 'idle' | 'loading' | 'revealing' | 'revealed';

export interface SkeletonRevealProps {
  loading: boolean;
  children: ReactNode;
  skeleton?: ReactNode;
  className?: string;
  contentClassName?: string;
  skeletonClassName?: string;
  /** Duration of the synchronized shimmer & directional clip-path wipe in ms (default 400) */
  durationMs?: number;
  hasError?: boolean;
  isEmpty?: boolean;
  /** Optional fallback UI rendered cleanly when hasError or isEmpty is true */
  fallback?: ReactNode;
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
  hasError = false,
  isEmpty = false,
  fallback,
  ariaLabel = 'Loading content',
}: SkeletonRevealProps) {
  const blockedByState = Boolean(hasError || isEmpty);
  const effectiveLoading = Boolean(loading) && !blockedByState;

  const [prevEffectiveLoading, setPrevEffectiveLoading] =
    useState<boolean>(effectiveLoading);
  const [phase, setPhase] = useState<SkeletonRevealPhase>(() =>
    effectiveLoading ? 'loading' : 'idle'
  );

  const timerRef = useRef<number | null>(null);

  if (effectiveLoading !== prevEffectiveLoading) {
    setPrevEffectiveLoading(effectiveLoading);
    if (effectiveLoading) {
      setPhase('loading');
    } else if (blockedByState) {
      setPhase('idle');
    } else if (phase === 'loading') {
      setPhase('revealing');
    } else {
      setPhase('idle');
    }
  }

  // Fallback safeguard to guarantee skeleton removal after reveal completes
  // (e.g., if tab is backgrounded or animations are disabled in test envs).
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

    const timeoutMs = (reduced ? 220 : durationMs) + 60;
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setPhase('revealed');
    }, timeoutMs);

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [phase, durationMs]);

  const handleSkeletonLayerAnimationEnd = (
    event: AnimationEvent<HTMLDivElement>
  ) => {
    if (event.target !== event.currentTarget) return;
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
  const useOverlaySkeleton = !hasCustomSkeleton || phase === 'revealing';

  const containerStyle: CSSProperties = {
    ['--ox-duration-reveal' as string]: `${durationMs}ms`,
  };

  const renderedContent =
    blockedByState && fallback !== undefined ? fallback : children;

  return (
    <div
      className={`ox-skeleton-reveal ${className}`.trim()}
      data-state={phase}
      style={containerStyle}
      aria-busy={effectiveLoading ? 'true' : undefined}
    >
      {!(phase === 'loading' && hasCustomSkeleton) && (
        <div
          className={`ox-skeleton-reveal__content ${contentClassName}`.trim()}
          aria-hidden={phase === 'loading' ? 'true' : undefined}
        >
          {renderedContent}
        </div>
      )}

      {phase === 'loading' && hasCustomSkeleton && children ? (
        <div
          className={`ox-skeleton-reveal__content ${contentClassName}`.trim()}
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            visibility: 'hidden',
            pointerEvents: 'none',
          }}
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
            useOverlaySkeleton ? 'ox-skeleton-reveal__layer--overlay' : '',
            skeletonClassName,
          ]
            .filter(Boolean)
            .join(' ')}
          onAnimationEnd={handleSkeletonLayerAnimationEnd}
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
