/**
 * Shared pure geometry, route-matching, and motion helpers for
 * Originyx Phase 1 signature components.
 */

export type GlideDirection = 'left' | 'right' | 'none';

export interface GlidingNavItem {
  label: string;
  href: string;
  matchPrefix?: boolean;
}

export const DEFAULT_GLIDING_NAV_ITEMS: ReadonlyArray<GlidingNavItem> = [
  { label: 'How It Works', href: '#how-it-works' },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Security', href: '#security' },
];

export interface MagneticOffsetInput {
  clientX: number;
  clientY: number;
  rectLeft: number;
  rectTop: number;
  rectWidth: number;
  rectHeight: number;
  appliedOuterX?: number;
  appliedOuterY?: number;
  outerFactor?: number;
  innerVisualFactor?: number;
  maxOffset?: number;
}

export interface MagneticOffsetResult {
  outerX: number;
  outerY: number;
  innerDeltaX: number;
  innerDeltaY: number;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

/**
 * Computes two-layer magnetic parallax offsets relative to the element's
 * un-translated rest center so outer translation never introduces feedback jitter.
 *
 * Outer container moves at ~0.20x clamped to ±8px.
 * Inner layer moves an additional ~0.18x relative to outer so total visual
 * displacement is ~0.38x of cursor offset.
 */
export function computeMagneticOffsets({
  clientX,
  clientY,
  rectLeft,
  rectTop,
  rectWidth,
  rectHeight,
  appliedOuterX = 0,
  appliedOuterY = 0,
  outerFactor = 0.2,
  innerVisualFactor = 0.38,
  maxOffset = 8,
}: MagneticOffsetInput): MagneticOffsetResult {
  const restCenterX = rectLeft - appliedOuterX + rectWidth / 2;
  const restCenterY = rectTop - appliedOuterY + rectHeight / 2;

  const dx = clientX - restCenterX;
  const dy = clientY - restCenterY;

  const outerX = clamp(dx * outerFactor, -maxOffset, maxOffset);
  const outerY = clamp(dy * outerFactor, -maxOffset, maxOffset);

  const relativeFactor = Math.max(0, innerVisualFactor - outerFactor);
  const maxInnerDelta =
    outerFactor > 0 ? maxOffset * (relativeFactor / outerFactor) : maxOffset;

  const innerDeltaX = clamp(dx * relativeFactor, -maxInnerDelta, maxInnerDelta);
  const innerDeltaY = clamp(dy * relativeFactor, -maxInnerDelta, maxInnerDelta);

  return {
    outerX: Math.round(outerX * 100) / 100,
    outerY: Math.round(outerY * 100) / 100,
    innerDeltaX: Math.round(innerDeltaX * 100) / 100,
    innerDeltaY: Math.round(innerDeltaY * 100) / 100,
  };
}

export interface IndicatorInsetInput {
  trackLeft: number;
  trackClientLeft: number;
  trackClientWidth: number;
  itemLeft: number;
  itemRight: number;
}

export interface IndicatorInsets {
  left: number;
  right: number;
  width: number;
}

/**
 * Computes left/right insets inside the track's padding box so leading and
 * trailing edges animate independently without width-coupling artifacts.
 */
export function computeIndicatorInsets({
  trackLeft,
  trackClientLeft,
  trackClientWidth,
  itemLeft,
  itemRight,
}: IndicatorInsetInput): IndicatorInsets {
  const innerLeft = trackLeft + trackClientLeft;
  const innerRight = innerLeft + trackClientWidth;
  const left = Math.max(0, Math.round((itemLeft - innerLeft) * 100) / 100);
  const right = Math.max(0, Math.round((innerRight - itemRight) * 100) / 100);
  const width = Math.max(0, Math.round((itemRight - itemLeft) * 100) / 100);

  return { left, right, width };
}

export function detectGlideDirection(
  prevLeft: number | null,
  nextLeft: number
): GlideDirection {
  if (prevLeft === null) return 'none';
  if (nextLeft > prevLeft + 0.5) return 'right';
  if (nextLeft < prevLeft - 0.5) return 'left';
  return 'none';
}

export function normalizeRoutePath(pathname: string): string {
  const clean = pathname.split('?')[0].split('#')[0] || '/';
  const withoutIndex = clean.replace(/\/index\.html$/i, '/');
  if (withoutIndex.length > 1 && withoutIndex.endsWith('/')) {
    return withoutIndex.slice(0, -1).toLowerCase();
  }
  return withoutIndex.toLowerCase();
}

export interface RouteMatchItem {
  href: string;
  matchPrefix?: boolean;
}

/**
 * Resolves the active navigation index from explicit override, URL hash,
 * or normalized URL pathname.
 */
export function resolveActiveNavIndex(
  items: ReadonlyArray<RouteMatchItem>,
  currentPathname: string,
  currentHash: string,
  explicitActiveHref?: string
): number {
  if (explicitActiveHref) {
    const normalizedExplicit = explicitActiveHref.trim().toLowerCase();
    const explicitIdx = items.findIndex(
      (item) => item.href.trim().toLowerCase() === normalizedExplicit
    );
    if (explicitIdx !== -1) return explicitIdx;
  }

  const normPath = normalizeRoutePath(currentPathname);
  const normHash = (currentHash || '').toLowerCase();

  // Pass 1: exact hash or path+hash match
  for (let i = 0; i < items.length; i++) {
    const href = items[i].href.trim();
    if (!href) continue;

    if (href.startsWith('#')) {
      if (normHash && href.toLowerCase() === normHash) {
        return i;
      }
      continue;
    }

    const hashIdx = href.indexOf('#');
    if (hashIdx !== -1) {
      const itemPath = normalizeRoutePath(href.slice(0, hashIdx) || '/');
      const itemHash = href.slice(hashIdx).toLowerCase();
      if (itemPath === normPath && normHash === itemHash) {
        return i;
      }
    }
  }

  // Pass 2: exact pathname match
  for (let i = 0; i < items.length; i++) {
    const href = items[i].href.trim();
    if (!href || href.startsWith('#') || /^https?:\/\//i.test(href)) continue;

    const hashIdx = href.indexOf('#');
    if (hashIdx !== -1) continue;

    const itemPath = normalizeRoutePath(href);
    if (itemPath === normPath) {
      return i;
    }
  }

  // Pass 3: optional prefix match for nested routes
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!item.matchPrefix) continue;
    const href = item.href.trim();
    if (!href || href.startsWith('#') || /^https?:\/\//i.test(href)) continue;

    const itemPath = normalizeRoutePath(href);
    if (itemPath !== '/' && normPath.startsWith(`${itemPath}/`)) {
      return i;
    }
  }

  return -1;
}
