import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { FocusEvent, MouseEvent, PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { useInRouterContext, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { MagneticButton } from './magnetic-button';
import {
  computeIndicatorInsets,
  DEFAULT_GLIDING_NAV_ITEMS,
  detectGlideDirection,
  resolveActiveNavIndex,
} from './motion-utils';
import type { GlideDirection, GlidingNavItem } from './motion-utils';

export interface GlidingNavTabsProps {
  items?: ReadonlyArray<GlidingNavItem>;
  activeHref?: string;
  homeHref?: string;
  brandName?: string;
  logo?: ReactNode;
  logoSrc?: string;
  ctaLabel?: string;
  ctaHref?: string;
  onCtaClick?: () => void;
  onItemNavigate?: (href: string, item: GlidingNavItem, event: MouseEvent<HTMLAnchorElement>) => void;
  navAriaLabel?: string;
  className?: string;
}

interface CoreProps extends GlidingNavTabsProps {
  routerPathname?: string;
  routerHash?: string;
  onRouterNavigate?: (href: string) => void;
}

function canUseFineHover(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function DefaultBrandMark() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="ox-gliding-header__logo-img"
    >
      <rect
        x="1.5"
        y="1.5"
        width="21"
        height="21"
        rx="6"
        stroke="rgba(255,255,255,0.16)"
        strokeWidth="1.25"
        fill="#121214"
      />
      <circle cx="12" cy="12" r="5" stroke="#FAFAFA" strokeWidth="1.5" />
      <circle cx="12" cy="12" r="2" fill="#2563EB" />
    </svg>
  );
}

function GlidingNavTabsCore({
  items = DEFAULT_GLIDING_NAV_ITEMS,
  activeHref,
  homeHref = '/',
  brandName = 'ORIGINYX',
  logo,
  logoSrc,
  ctaLabel = 'Book a Demo',
  ctaHref = '/contact/',
  onCtaClick,
  onItemNavigate,
  navAriaLabel = 'Primary Navigation',
  className = '',
  routerPathname,
  routerHash,
  onRouterNavigate,
}: CoreProps) {
  const mobileMenuId = useId();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const indicatorRef = useRef<HTMLSpanElement | null>(null);
  const linkRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const mobileToggleRef = useRef<HTMLButtonElement | null>(null);

  const prevLeftRef = useRef<number | null>(null);
  const hasMeasuredRef = useRef<boolean>(false);
  const resizeResetRafRef = useRef<number | null>(null);
  const lastSizeKeyRef = useRef<string>('');
  const targetIndexRef = useRef<number>(-1);

  const [browserLoc, setBrowserLoc] = useState<{ pathname: string; hash: string }>(() => {
    if (typeof window === 'undefined') {
      return { pathname: '/', hash: '' };
    }
    return {
      pathname: window.location.pathname,
      hash: window.location.hash,
    };
  });

  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);

  const effectivePathname = routerPathname ?? browserLoc.pathname;
  const effectiveHash = routerHash ?? browserLoc.hash;

  const activeIndex = resolveActiveNavIndex(
    items,
    effectivePathname,
    effectiveHash,
    activeHref
  );

  const targetIndex =
    hoveredIndex !== null
      ? hoveredIndex
      : focusedIndex !== null
        ? focusedIndex
        : activeIndex;

  targetIndexRef.current = targetIndex;

  // Keep browser location synchronized on Back/Forward & hash changes
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncLocation = () => {
      setBrowserLoc({
        pathname: window.location.pathname,
        hash: window.location.hash,
      });
    };

    window.addEventListener('popstate', syncLocation);
    window.addEventListener('hashchange', syncLocation);
    return () => {
      window.removeEventListener('popstate', syncLocation);
      window.removeEventListener('hashchange', syncLocation);
    };
  }, []);

  // Close mobile menu on Escape and return focus to toggle
  useEffect(() => {
    if (!mobileOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMobileOpen(false);
        mobileToggleRef.current?.focus();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen]);

  const measureIndicator = useCallback(
    (options: { instant?: boolean } = {}) => {
      const track = trackRef.current;
      const indicator = indicatorRef.current;
      if (!track || !indicator) return;

      const currentTarget = targetIndexRef.current;
      const targetLink =
        currentTarget >= 0 ? linkRefs.current[currentTarget] ?? null : null;

      if (!targetLink) {
        indicator.style.opacity = '0';
        prevLeftRef.current = null;
        return;
      }

      const trackRect = track.getBoundingClientRect();
      const itemRect = targetLink.getBoundingClientRect();

      if (trackRect.width === 0 || itemRect.width === 0) {
        return;
      }

      lastSizeKeyRef.current = `${Math.round(trackRect.width)}:${Math.round(itemRect.width)}`;

      const { left, right } = computeIndicatorInsets({
        trackLeft: trackRect.left,
        trackClientLeft: track.clientLeft,
        trackClientWidth: track.clientWidth,
        itemLeft: itemRect.left,
        itemRight: itemRect.right,
      });

      const wasHidden = prevLeftRef.current === null;
      const isInitialOrInstant =
        Boolean(options.instant) ||
        !hasMeasuredRef.current ||
        wasHidden ||
        prefersReducedMotion();

      const direction: GlideDirection = isInitialOrInstant
        ? 'none'
        : detectGlideDirection(prevLeftRef.current, left);

      if (isInitialOrInstant) {
        indicator.setAttribute('data-resizing', 'true');
      } else {
        indicator.removeAttribute('data-resizing');
      }

      indicator.setAttribute('data-direction', direction);
      indicator.style.left = `${left}px`;
      indicator.style.right = `${right}px`;
      indicator.style.opacity = '1';

      prevLeftRef.current = left;

      if (!hasMeasuredRef.current || isInitialOrInstant) {
        hasMeasuredRef.current = true;
        if (resizeResetRafRef.current !== null) {
          cancelAnimationFrame(resizeResetRafRef.current);
        }
        resizeResetRafRef.current = requestAnimationFrame(() => {
          resizeResetRafRef.current = null;
          indicator.setAttribute('data-ready', 'true');
          indicator.removeAttribute('data-resizing');
        });
      }
    },
    []
  );

  // Measure immediately when targetIndex or items change
  useLayoutEffect(() => {
    measureIndicator();
  }, [measureIndicator, targetIndex, items]);

  // Recalculate geometry on resize, ResizeObserver, and async font loading
  useEffect(() => {
    const track = trackRef.current;
    if (!track || typeof window === 'undefined') return;

    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setMobileOpen(false);
      }
      measureIndicator({ instant: true });
    };

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      ro = new ResizeObserver(() => {
        const currentTarget = targetIndexRef.current;
        const targetLink =
          currentTarget >= 0 ? linkRefs.current[currentTarget] ?? null : null;
        const nextKey = targetLink
          ? `${Math.round(track.getBoundingClientRect().width)}:${Math.round(targetLink.getBoundingClientRect().width)}`
          : '';
        if (nextKey && nextKey === lastSizeKeyRef.current) {
          return;
        }
        measureIndicator({ instant: true });
      });
      ro.observe(track);
      linkRefs.current.forEach((link) => {
        if (link) ro?.observe(link);
      });
    }

    window.addEventListener('resize', handleResize, { passive: true });

    let cancelled = false;
    if (document.fonts && typeof document.fonts.ready?.then === 'function') {
      document.fonts.ready.then(() => {
        if (!cancelled) {
          measureIndicator({ instant: true });
        }
      });
    }

    return () => {
      cancelled = true;
      ro?.disconnect();
      window.removeEventListener('resize', handleResize);
      if (resizeResetRafRef.current !== null) {
        cancelAnimationFrame(resizeResetRafRef.current);
        resizeResetRafRef.current = null;
      }
    };
  }, [measureIndicator, items]);

  const handleLinkPointerEnter = (
    index: number,
    event: ReactPointerEvent<HTMLAnchorElement>
  ) => {
    if (event.pointerType !== 'mouse' || !canUseFineHover()) return;
    setHoveredIndex(index);
  };

  const handleTrackPointerLeave = () => {
    setHoveredIndex(null);
  };

  const handleLinkFocus = (
    index: number,
    event: FocusEvent<HTMLAnchorElement>
  ) => {
    if (event.currentTarget.matches(':focus-visible')) {
      setFocusedIndex(index);
    }
  };

  const handleLinkBlur = () => {
    setFocusedIndex(null);
  };

  const handleLinkClick = (
    item: GlidingNavItem,
    event: MouseEvent<HTMLAnchorElement>
  ) => {
    setMobileOpen(false);

    if (onItemNavigate) {
      onItemNavigate(item.href, item, event);
      if (event.defaultPrevented) return;
    }

    if (item.href.startsWith('#')) {
      // Allow native hash navigation & sync immediate state
      setBrowserLoc((prev) => ({ ...prev, hash: item.href }));
      return;
    }

    if (
      onRouterNavigate &&
      item.href.startsWith('/') &&
      !event.metaKey &&
      !event.ctrlKey &&
      !event.shiftKey &&
      !event.altKey
    ) {
      event.preventDefault();
      onRouterNavigate(item.href);
    }
  };

  const handleCtaPress = () => {
    setMobileOpen(false);
    if (onCtaClick) {
      onCtaClick();
      return;
    }
    if (!ctaHref) return;

    if (onRouterNavigate && ctaHref.startsWith('/')) {
      onRouterNavigate(ctaHref);
    } else if (ctaHref.startsWith('#')) {
      window.location.hash = ctaHref;
    } else {
      window.location.assign(ctaHref);
    }
  };

  return (
    <header className={`ox-gliding-header ${className}`.trim()}>
      <div className="ox-gliding-header__inner">
        {/* LEFT: ORIGINYX logo */}
        <a
          href={homeHref}
          className="ox-gliding-header__brand"
          aria-label={`${brandName} Home`}
          onClick={(e) => {
            if (
              onRouterNavigate &&
              homeHref.startsWith('/') &&
              !e.metaKey &&
              !e.ctrlKey &&
              !e.shiftKey &&
              !e.altKey
            ) {
              e.preventDefault();
              onRouterNavigate(homeHref);
            }
          }}
        >
          {logo ? (
            logo
          ) : logoSrc ? (
            <img
              src={logoSrc}
              alt=""
              className="ox-gliding-header__logo-img"
              width={26}
              height={26}
            />
          ) : (
            <DefaultBrandMark />
          )}
          <span className="ox-gliding-header__brand-text">{brandName}</span>
        </a>

        {/* CENTER: One pill-shaped navigation track with one shared indicator */}
        <nav className="ox-gliding-header__center" aria-label={navAriaLabel}>
          <div
            ref={trackRef}
            className="ox-gliding-nav__track"
            onPointerLeave={handleTrackPointerLeave}
          >
            <span
              ref={indicatorRef}
              className="ox-gliding-nav__indicator"
              aria-hidden="true"
            />
            {items.map((item, idx) => {
              const isActive = idx === activeIndex;
              const isHovered = idx === hoveredIndex;
              const ariaCurrent = isActive
                ? item.href.startsWith('#')
                  ? 'location'
                  : 'page'
                : undefined;

              return (
                <a
                  key={`${item.href}-${item.label}`}
                  ref={(el) => {
                    linkRefs.current[idx] = el;
                  }}
                  href={item.href}
                  className="ox-gliding-nav__link"
                  data-active={isActive ? 'true' : undefined}
                  data-hovered={isHovered ? 'true' : undefined}
                  aria-current={ariaCurrent}
                  onPointerEnter={(e) => handleLinkPointerEnter(idx, e)}
                  onFocus={(e) => handleLinkFocus(idx, e)}
                  onBlur={handleLinkBlur}
                  onClick={(e) => handleLinkClick(item, e)}
                >
                  {item.label}
                </a>
              );
            })}
          </div>
        </nav>

        {/* RIGHT: Blue magnetic CTA + mobile toggle */}
        <div className="ox-gliding-header__right">
          <div className="ox-gliding-header__cta-desktop">
            <MagneticButton
              variant="primary"
              size="md"
              pill
              onClick={handleCtaPress}
            >
              {ctaLabel}
            </MagneticButton>
          </div>

          <button
            ref={mobileToggleRef}
            type="button"
            className="ox-gliding-header__mobile-toggle"
            aria-expanded={mobileOpen}
            aria-controls={mobileMenuId}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMobileOpen((prev) => !prev)}
          >
            {mobileOpen ? <X size={18} aria-hidden="true" /> : <Menu size={18} aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Compact mobile navigation drawer */}
      <div
        id={mobileMenuId}
        className="ox-gliding-header__mobile-panel"
        data-open={mobileOpen ? 'true' : 'false'}
        hidden={!mobileOpen}
      >
        <nav aria-label={`${navAriaLabel} (Mobile)`}>
          <div className="ox-gliding-header__mobile-links">
            {items.map((item, idx) => {
              const isActive = idx === activeIndex;
              const ariaCurrent = isActive
                ? item.href.startsWith('#')
                  ? 'location'
                  : 'page'
                : undefined;

              return (
                <a
                  key={`mobile-${item.href}-${item.label}`}
                  href={item.href}
                  className="ox-gliding-header__mobile-link"
                  data-active={isActive ? 'true' : undefined}
                  aria-current={ariaCurrent}
                  onClick={(e) => handleLinkClick(item, e)}
                >
                  <span>{item.label}</span>
                </a>
              );
            })}
          </div>
        </nav>

        <MagneticButton
          variant="primary"
          size="md"
          pill
          className="ox-gliding-header__mobile-cta"
          onClick={handleCtaPress}
        >
          {ctaLabel}
        </MagneticButton>
      </div>
    </header>
  );
}

function GlidingNavTabsWithRouter(props: GlidingNavTabsProps) {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <GlidingNavTabsCore
      {...props}
      routerPathname={location.pathname}
      routerHash={location.hash}
      onRouterNavigate={(href) => navigate(href)}
    />
  );
}

export function GlidingNavTabs(props: GlidingNavTabsProps) {
  const inRouter = useInRouterContext();
  return inRouter ? (
    <GlidingNavTabsWithRouter {...props} />
  ) : (
    <GlidingNavTabsCore {...props} />
  );
}
