import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { createServer } from '../node_modules/vite/dist/node/index.js';

const require = createRequire(import.meta.url);
const React = require('../node_modules/react');
const ReactDOMServer = require('../node_modules/react-dom/server');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const portalRoot = path.resolve(__dirname, '..');
const repoRoot = path.resolve(portalRoot, '..');

let vite;
let motionUtils;
let uiModule;

test.before(async () => {
  vite = await createServer({
    root: portalRoot,
    server: { middlewareMode: true },
    appType: 'custom',
    logLevel: 'silent',
    ssr: {
      external: ['react', 'react-dom', 'react-router-dom', 'lucide-react'],
    },
  });

  motionUtils = await vite.ssrLoadModule('/src/components/UI/motion-utils.ts');
  uiModule = await vite.ssrLoadModule('/src/components/UI/index.ts');
});

test.after(async () => {
  await vite?.close();
});

test('design-system.css defines exact Phase 1 tokens and accessibility policies', () => {
  const dsCss = fs.readFileSync(path.join(repoRoot, 'styles', 'design-system.css'), 'utf8');
  const rootStylesCss = fs.readFileSync(path.join(repoRoot, 'styles.css'), 'utf8');
  const portalIndexCss = fs.readFileSync(path.join(portalRoot, 'src', 'index.css'), 'utf8');
  const portalHtml = fs.readFileSync(path.join(portalRoot, 'index.html'), 'utf8');

  const requiredTokens = [
    '#0A0A0A',
    '#121214',
    '#1C1C21',
    '#FAFAFA',
    '#A1A1AA',
    '#71717A',
    '#2563EB',
    '#1D4ED8',
    'rgba(37, 99, 235, 0.12)',
    '#10B981',
    '#F59E0B',
    '#141417',
    'rgba(255, 255, 255, 0.08)',
    'rgba(255, 255, 255, 0.16)',
    'inset 0 1px 0 rgba(255, 255, 255, 0.06)',
    '-0.03em',
    'tabular-nums',
    '9999px',
    'cubic-bezier(0.22, 1, 0.36, 1)',
    '350ms',
    'cubic-bezier(0.2, 0.8, 0.2, 1)',
    '220ms',
    '380ms',
    '400ms',
    '@media (hover: hover) and (pointer: fine)',
    '@media (prefers-reduced-motion: reduce)',
    'box-sizing: border-box',
    ':focus-visible',
    '::selection',
  ];

  for (const token of requiredTokens) {
    assert.ok(dsCss.includes(token), `Missing expected design system token/rule: ${token}`);
  }

  assert.ok(
    rootStylesCss.includes('./styles/design-system.css'),
    'Root styles.css should import ./styles/design-system.css as single source of truth'
  );
  assert.ok(
    portalIndexCss.includes('../../styles/design-system.css'),
    'client-portal/src/index.css should import ../../styles/design-system.css without duplicating tokens'
  );
  assert.ok(
    portalHtml.includes('Inter') && portalHtml.includes('JetBrains+Mono'),
    'client-portal/index.html should load Inter and JetBrains Mono weights'
  );
});

test('computeMagneticOffsets computes 0.20x outer / 0.38x total inner parallax and clamps at ±8px', () => {
  const { computeMagneticOffsets } = motionUtils;

  const small = computeMagneticOffsets({
    clientX: 200,
    clientY: 62,
    rectLeft: 100,
    rectTop: 50,
    rectWidth: 160,
    rectHeight: 44,
  });

  assert.equal(small.outerX, 4);
  assert.equal(small.outerY, -2);
  assert.equal(small.innerDeltaX, 3.6);
  assert.equal(small.innerDeltaY, -1.8);

  const clamped = computeMagneticOffsets({
    clientX: 300,
    clientY: -18,
    rectLeft: 100,
    rectTop: 50,
    rectWidth: 160,
    rectHeight: 44,
  });

  assert.equal(clamped.outerX, 8);
  assert.equal(clamped.outerY, -8);
  assert.equal(clamped.innerDeltaX, 7.2);
  assert.equal(clamped.innerDeltaY, -7.2);

  const compensated = computeMagneticOffsets({
    clientX: 200,
    clientY: 62,
    rectLeft: 104,
    rectTop: 48,
    rectWidth: 160,
    rectHeight: 44,
    appliedOuterX: 4,
    appliedOuterY: -2,
  });

  assert.deepEqual(compensated, small);
});

test('computeIndicatorInsets and detectGlideDirection track direction and padding-box bounds', () => {
  const { computeIndicatorInsets, detectGlideDirection } = motionUtils;

  const insets = computeIndicatorInsets({
    trackLeft: 200,
    trackClientLeft: 1,
    trackClientWidth: 320,
    itemLeft: 210,
    itemRight: 310,
  });

  assert.equal(insets.left, 9);
  assert.equal(insets.right, 211);
  assert.equal(insets.width, 100);

  assert.equal(detectGlideDirection(null, 9), 'none');
  assert.equal(detectGlideDirection(9, 120), 'right');
  assert.equal(detectGlideDirection(120, 9), 'left');
  assert.equal(detectGlideDirection(9, 9.2), 'none');
});

test('resolveActiveNavIndex resolves hash routes, paths, trailing slashes, and unmatched routes', () => {
  const { resolveActiveNavIndex, DEFAULT_GLIDING_NAV_ITEMS } = motionUtils;

  assert.equal(resolveActiveNavIndex(DEFAULT_GLIDING_NAV_ITEMS, '/', '#how-it-works'), 0);
  assert.equal(resolveActiveNavIndex(DEFAULT_GLIDING_NAV_ITEMS, '/', '#pricing'), 1);
  assert.equal(resolveActiveNavIndex(DEFAULT_GLIDING_NAV_ITEMS, '/', '#security'), 2);
  assert.equal(resolveActiveNavIndex(DEFAULT_GLIDING_NAV_ITEMS, '/', '#unknown'), -1);

  const pathItems = [
    { label: 'How It Works', href: '/how-it-works' },
    { label: 'Pricing', href: '/pricing/' },
    { label: 'Security', href: '/security' },
  ];

  assert.equal(resolveActiveNavIndex(pathItems, '/pricing', ''), 1);
  assert.equal(resolveActiveNavIndex(pathItems, '/security/', ''), 2);
  assert.equal(resolveActiveNavIndex(pathItems, '/', '', '/how-it-works'), 0);
});

test('MagneticButton renders native button semantics, variants, disabled state, and inner parallax layer', () => {
  const { MagneticButton } = uiModule;

  const html = ReactDOMServer.renderToStaticMarkup(
    React.createElement(
      MagneticButton,
      {
        type: 'submit',
        variant: 'primary',
        pill: true,
        disabled: true,
        'aria-label': 'Book a Demo',
        className: 'custom-cta',
      },
      React.createElement('span', { className: 'icon' }, '→'),
      'Book a Demo'
    )
  );

  assert.ok(html.startsWith('<button '), 'Should render native <button> element');
  assert.ok(html.includes('type="submit"'));
  assert.ok(html.includes('disabled=""') || html.includes('disabled'));
  assert.ok(html.includes('aria-label="Book a Demo"'));
  assert.ok(html.includes('ox-magnetic-btn--primary'));
  assert.ok(html.includes('ox-magnetic-btn--pill'));
  assert.ok(html.includes('custom-cta'));
  assert.ok(html.includes('class="ox-magnetic-btn__inner"'));
  assert.ok(html.includes('Book a Demo'));
});

test('GlidingNavTabs renders logo, single shared indicator pill track with 3 links, and magnetic CTA', () => {
  const { GlidingNavTabs } = uiModule;

  const html = ReactDOMServer.renderToStaticMarkup(
    React.createElement(GlidingNavTabs, {
      activeHref: '#pricing',
    })
  );

  assert.ok(html.includes('ORIGINYX'), 'Header should include ORIGINYX brand');
  assert.ok(html.includes('How It Works'));
  assert.ok(html.includes('Pricing'));
  assert.ok(html.includes('Security'));
  assert.ok(html.includes('Book a Demo'));

  const indicatorMatches = html.match(/ox-gliding-nav__indicator/g) || [];
  assert.equal(indicatorMatches.length, 1, 'Should render exactly one shared gliding indicator');

  assert.ok(html.includes('href="#pricing"'));
  assert.ok(html.includes('aria-current="location"'));
  assert.ok(html.includes('data-active="true"'));
  assert.ok(html.includes('aria-expanded="false"'));
});

test('SkeletonReveal handles idle, loading, error, and empty states without permanent skeleton lock', () => {
  const { SkeletonReveal } = uiModule;

  const readyHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(
      SkeletonReveal,
      { loading: false },
      React.createElement('div', { id: 'real-data' }, 'Live Revenue Metric')
    )
  );
  assert.ok(readyHtml.includes('data-state="idle"'));
  assert.ok(!readyHtml.includes('ox-skeleton-reveal__layer'));
  assert.ok(readyHtml.includes('Live Revenue Metric'));

  const loadingHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(
      SkeletonReveal,
      { loading: true },
      React.createElement('div', { id: 'real-data' }, 'Live Revenue Metric')
    )
  );
  assert.ok(loadingHtml.includes('data-state="loading"'));
  assert.ok(loadingHtml.includes('aria-busy="true"'));
  assert.ok(loadingHtml.includes('ox-skeleton-reveal__layer'));
  assert.ok(loadingHtml.includes('ox-skeleton-reveal__shimmer'));
  assert.ok(loadingHtml.includes('aria-hidden="true"'));

  const errorHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(
      SkeletonReveal,
      {
        loading: true,
        hasError: true,
        fallback: React.createElement('p', null, 'Failed to load telemetry'),
      },
      React.createElement('div', null, 'Content')
    )
  );
  assert.ok(errorHtml.includes('data-state="idle"'));
  assert.ok(!errorHtml.includes('ox-skeleton-reveal__layer'));
  assert.ok(errorHtml.includes('Failed to load telemetry'));

  const emptyHtml = ReactDOMServer.renderToStaticMarkup(
    React.createElement(
      SkeletonReveal,
      {
        loading: true,
        isEmpty: true,
        fallback: React.createElement('p', null, 'No leads found'),
      },
      React.createElement('div', null, 'Content')
    )
  );
  assert.ok(emptyHtml.includes('data-state="idle"'));
  assert.ok(!emptyHtml.includes('ox-skeleton-reveal__layer'));
  assert.ok(emptyHtml.includes('No leads found'));
});
