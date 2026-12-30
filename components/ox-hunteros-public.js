/**
 * ORIGINYX PHASE 2 — Public HunterOS Engage Page Integration Runtime
 * Connects existing Phase 1 Web Components (ox-gliding-nav-tabs, ox-magnetic-button,
 * ox-skeleton-reveal) to real page navigation, genuine async readiness states, and
 * existing modal/auth triggers without artificial waiting delays.
 */
(function () {
  'use strict';

  function initGlidingNavBindings() {
    const navTabs = document.querySelector('ox-gliding-nav-tabs');
    if (!navTabs) return;

    navTabs.addEventListener('ox-nav-cta-click', (event) => {
      const trigger =
        document.getElementById('hero-cta-start') ||
        document.getElementById('btn-trigger-audit') ||
        document.querySelector('[data-modal-target="automation-audit-modal"]');
      if (trigger) {
        event.preventDefault();
        trigger.click();
      }
    });

    const anchorIds = ['how-it-works', 'pricing', 'security'];
    const sections = anchorIds
      .map((id) => document.getElementById(id))
      .filter(Boolean);

    if (sections.length === 0) return;

    const syncFromHash = () => {
      const hash = window.location.hash;
      if (anchorIds.some((id) => `#${id}` === hash)) {
        navTabs.setAttribute('active-href', hash);
      }
    };

    window.addEventListener('hashchange', syncFromHash);
    syncFromHash();

    if (typeof IntersectionObserver === 'function') {
      const observer = new IntersectionObserver(
        (entries) => {
          let topVisible = null;
          for (const entry of entries) {
            if (entry.isIntersecting) {
              topVisible = entry.target.id;
              break;
            }
          }
          if (topVisible) {
            navTabs.setAttribute('active-href', `#${topVisible}`);
          } else if (window.scrollY < 160 && !window.location.hash) {
            navTabs.removeAttribute('active-href');
          }
        },
        { rootMargin: '-30% 0px -55% 0px', threshold: 0.05 }
      );

      sections.forEach((sec) => observer.observe(sec));
    }

    document.addEventListener('click', (event) => {
      const link =
        event.target instanceof Element ? event.target.closest('a[href^="#"]') : null;
      if (!link) return;
      const href = link.getAttribute('href');
      if (!href || href === '#') return;
      const target = document.querySelector(href);
      if (!target) return;

      event.preventDefault();
      const reduced =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
      if (history.replaceState) {
        history.replaceState(null, '', href);
      } else {
        window.location.hash = href;
      }
      if (anchorIds.some((id) => `#${id}` === href)) {
        navTabs.setAttribute('active-href', href);
      }
    });
  }

  function initSkeletonReveals() {
    // 1. Async UI readiness for product demonstration preview (tied strictly to browser
    //    fonts/paint readiness—no artificial fixed-duration waiting timer)
    const previewReveal =
      document.getElementById('hero-preview-reveal') ||
      document.getElementById('engage-preview-reveal');

    if (previewReveal) {
      const revealPreview = () => {
        if (previewReveal.hasAttribute('loading')) {
          previewReveal.removeAttribute('loading');
        }
      };

      if (document.fonts && typeof document.fonts.ready?.then === 'function') {
        if (document.fonts.status === 'loaded') {
          requestAnimationFrame(revealPreview);
        } else {
          document.fonts.ready
            .then(() => requestAnimationFrame(revealPreview))
            .catch(() => {
              previewReveal.setAttribute('has-error', '');
              revealPreview();
            });
          window.addEventListener('load', revealPreview, { once: true });
        }
      } else if (document.readyState === 'complete') {
        revealPreview();
      } else {
        window.addEventListener('load', revealPreview, { once: true });
      }
    }

    // 2. Genuine network-async auth/config status strip (/api/config -> auth.js)
    const authReveal = document.getElementById('auth-status-reveal');
    if (authReveal) {
      let resolved = false;
      const finishAuthReveal = (configured) => {
        if (resolved) return;
        resolved = true;
        if (configured === false) {
          authReveal.setAttribute('data-auth-mode', 'unconfigured');
        }
        authReveal.removeAttribute('loading');
      };

      window.addEventListener(
        'originyx-auth-state-change',
        (event) => {
          finishAuthReveal(event.detail?.configured);
        },
        { once: true }
      );

      if (window.originyxAuth && window.originyxAuth.initPromise) {
        window.originyxAuth.initPromise
          .then(() => finishAuthReveal(window.originyxAuth.configured))
          .catch(() => {
            authReveal.setAttribute('has-error', '');
            finishAuthReveal(false);
          });
      } else {
        window.addEventListener(
          'load',
          () => {
            if (!window.originyxAuth) {
              authReveal.setAttribute('is-empty', '');
              finishAuthReveal(false);
            }
          },
          { once: true }
        );
      }
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initGlidingNavBindings();
    initSkeletonReveals();
  });
})();
