import {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
} from 'react';
import type { ButtonHTMLAttributes, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { computeMagneticOffsets } from './motion-utils';

export type MagneticButtonVariant = 'primary' | 'secondary' | 'ghost';
export type MagneticButtonSize = 'sm' | 'md' | 'lg';

export interface MagneticButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: ReactNode;
  variant?: MagneticButtonVariant;
  size?: MagneticButtonSize;
  pill?: boolean;
  /** Outer cursor follow factor (default 0.20) */
  outerStrength?: number;
  /** Total inner visual cursor follow factor (default 0.38) */
  innerStrength?: number;
  /** Maximum outer displacement in px on each axis (default 8) */
  maxOffset?: number;
}

function canUseMagneticPointer(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  const hasFineHover = window.matchMedia(
    '(hover: hover) and (pointer: fine)'
  ).matches;
  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;
  return hasFineHover && !reducedMotion;
}

export const MagneticButton = forwardRef<HTMLButtonElement, MagneticButtonProps>(
  function MagneticButton(
    {
      children,
      className = '',
      type = 'button',
      variant = 'primary',
      size = 'md',
      pill = false,
      outerStrength = 0.2,
      innerStrength = 0.38,
      maxOffset = 8,
      disabled = false,
      onPointerEnter,
      onPointerMove,
      onPointerLeave,
      onBlur,
      ...rest
    },
    forwardedRef
  ) {
    const buttonRef = useRef<HTMLButtonElement | null>(null);
    const innerRef = useRef<HTMLSpanElement | null>(null);
    const rafRef = useRef<number | null>(null);
    const pendingPointRef = useRef<{ x: number; y: number } | null>(null);
    const appliedOuterRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
    const interactiveRef = useRef<boolean>(false);

    useImperativeHandle(forwardedRef, () => buttonRef.current as HTMLButtonElement);

    const resetTransform = useCallback(() => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      pendingPointRef.current = null;
      appliedOuterRef.current = { x: 0, y: 0 };

      const button = buttonRef.current;
      const inner = innerRef.current;
      if (button) {
        button.removeAttribute('data-magnetic-active');
        button.style.transform = '';
      }
      if (inner) {
        inner.style.transform = '';
      }
    }, []);

    useEffect(() => {
      interactiveRef.current = !disabled && canUseMagneticPointer();
      if (!interactiveRef.current) {
        resetTransform();
      }

      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return;
      }

      const pointerMq = window.matchMedia('(hover: hover) and (pointer: fine)');
      const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');

      const syncMedia = () => {
        interactiveRef.current =
          !disabled && pointerMq.matches && !motionMq.matches;
        if (!interactiveRef.current) {
          resetTransform();
        }
      };

      pointerMq.addEventListener?.('change', syncMedia);
      motionMq.addEventListener?.('change', syncMedia);

      return () => {
        pointerMq.removeEventListener?.('change', syncMedia);
        motionMq.removeEventListener?.('change', syncMedia);
        if (rafRef.current !== null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      };
    }, [disabled, resetTransform]);

    const scheduleMagneticUpdate = useCallback(
      (clientX: number, clientY: number) => {
        pendingPointRef.current = { x: clientX, y: clientY };
        if (rafRef.current !== null) return;

        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = null;
          const point = pendingPointRef.current;
          const button = buttonRef.current;
          const inner = innerRef.current;

          if (!point || !button || !interactiveRef.current) return;

          const rect = button.getBoundingClientRect();
          const { outerX, outerY, innerDeltaX, innerDeltaY } =
            computeMagneticOffsets({
              clientX: point.x,
              clientY: point.y,
              rectLeft: rect.left,
              rectTop: rect.top,
              rectWidth: rect.width,
              rectHeight: rect.height,
              appliedOuterX: appliedOuterRef.current.x,
              appliedOuterY: appliedOuterRef.current.y,
              outerFactor: outerStrength,
              innerVisualFactor: innerStrength,
              maxOffset,
            });

          appliedOuterRef.current = { x: outerX, y: outerY };
          button.setAttribute('data-magnetic-active', 'true');
          button.style.transform = `translate3d(${outerX}px, ${outerY}px, 0)`;

          if (inner) {
            inner.style.transform = `translate3d(${innerDeltaX}px, ${innerDeltaY}px, 0)`;
          }
        });
      },
      [innerStrength, maxOffset, outerStrength]
    );

    const handlePointerEnter = (event: ReactPointerEvent<HTMLButtonElement>) => {
      onPointerEnter?.(event);
      if (disabled || event.pointerType !== 'mouse' || !canUseMagneticPointer()) {
        return;
      }
      interactiveRef.current = true;
      scheduleMagneticUpdate(event.clientX, event.clientY);
    };

    const handlePointerMove = (event: ReactPointerEvent<HTMLButtonElement>) => {
      onPointerMove?.(event);
      if (disabled || event.pointerType !== 'mouse' || !canUseMagneticPointer()) {
        return;
      }
      interactiveRef.current = true;
      scheduleMagneticUpdate(event.clientX, event.clientY);
    };

    const handlePointerLeave = (event: ReactPointerEvent<HTMLButtonElement>) => {
      onPointerLeave?.(event);
      resetTransform();
    };

    const handleBlur = (event: React.FocusEvent<HTMLButtonElement>) => {
      onBlur?.(event);
      resetTransform();
    };

    const classes = [
      'ox-magnetic-btn',
      `ox-magnetic-btn--${variant}`,
      `ox-magnetic-btn--${size}`,
      pill ? 'ox-magnetic-btn--pill' : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <button
        ref={buttonRef}
        type={type}
        disabled={disabled}
        className={classes}
        onPointerEnter={handlePointerEnter}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onBlur={handleBlur}
        {...rest}
      >
        <span ref={innerRef} className="ox-magnetic-btn__inner">
          {children}
        </span>
      </button>
    );
  }
);
