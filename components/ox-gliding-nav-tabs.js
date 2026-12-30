/**
 * ORIGINYX PHASE 1 — GlidingNavTabs Web Component
 * Renders the 3-zone Originyx header (ORIGINYX logo, pill nav track with one
 * shared directional gliding indicator, and blue magnetic CTA) with mobile
 * responsiveness, ResizeObserver, font-ready recalibration, and full keyboard
 * & reduced-motion support.
 */
(function () {
  'use strict';

  const DEFAULT_ITEMS = [
    { label: 'How It Works', href: '#how-it-works' },
    { label: 'Pricing', href: '#pricing' },
    { label: 'Security', href: '#security' },
  ];

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function normalizePath(pathname) {
    const clean = String(pathname || '/').split('?')[0].split('#')[0] || '/';
    const withoutIndex = clean.replace(/\/index\.html$/i, '/');
    if (withoutIndex.length > 1 && withoutIndex.endsWith('/')) {
      return withoutIndex.slice(0, -1).toLowerCase();
    }
    return withoutIndex.toLowerCase();
  }

  function resolveActiveIndex(items, pathname, hash, explicitActiveHref) {
    if (explicitActiveHref) {
      const target = explicitActiveHref.trim().toLowerCase();
      const idx = items.findIndex((item) => item.href.trim().toLowerCase() === target);
      if (idx !== -1) return idx;
    }

    const normPath = normalizePath(pathname);
    const normHash = String(hash || '').toLowerCase();

    for (let i = 0; i < items.length; i++) {
      const href = items[i].href.trim();
      if (href.startsWith('#')) {
        if (normHash && href.toLowerCase() === normHash) return i;
        continue;
      }
      const hashIdx = href.indexOf('#');
      if (hashIdx !== -1) {
        const itemPath = normalizePath(href.slice(0, hashIdx) || '/');
        const itemHash = href.slice(hashIdx).toLowerCase();
        if (itemPath === normPath && normHash === itemHash) return i;
      }
    }

    for (let i = 0; i < items.length; i++) {
      const href = items[i].href.trim();
      if (!href || href.startsWith('#') || /^https?:\/\//i.test(href) || href.includes('#')) {
        continue;
      }
      if (normalizePath(href) === normPath) return i;
    }

    return -1;
  }

  function canUseFineHover() {
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(hover: hover) and (pointer: fine)').matches
    );
  }

  function prefersReducedMotion() {
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  class OxGlidingNavTabs extends HTMLElement {
    static get observedAttributes() {
      return [
        'active-href',
        'home-href',
        'brand-name',
        'logo-src',
        'cta-label',
        'cta-href',
        'nav-aria-label',
      ];
    }

    constructor() {
      super();
      this._items = DEFAULT_ITEMS;
      this._hoveredIndex = null;
      this._focusedIndex = null;
      this._mobileOpen = false;
      this._prevLeft = null;
      this._hasMeasured = false;
      this._resizeObserver = null;
      this._resizeRaf = null;
      this._rendered = false;
      this._mobileMenuId = `ox-gliding-mobile-${Math.random().toString(36).slice(2, 9)}`;

      this._onLocationChange = this._onLocationChange.bind(this);
      this._onWindowResize = this._onWindowResize.bind(this);
      this._onDocumentKeyDown = this._onDocumentKeyDown.bind(this);
    }

    get items() {
      return this._items;
    }

    set items(nextItems) {
      if (Array.isArray(nextItems) && nextItems.length > 0) {
        this._items = nextItems;
        this._render();
      }
    }

    connectedCallback() {
      const itemsScript = this.querySelector('script[type="application/json"]');
      if (itemsScript && !this._rendered) {
        try {
          const parsed = JSON.parse(itemsScript.textContent || '[]');
          if (Array.isArray(parsed) && parsed.length > 0) {
            this._items = parsed;
          }
        } catch (_err) {
          // Keep default items if JSON cannot be parsed
        }
      }

      this._render();
      window.addEventListener('popstate', this._onLocationChange);
      window.addEventListener('hashchange', this._onLocationChange);
      window.addEventListener('resize', this._onWindowResize, { passive: true });
      window.addEventListener('keydown', this._onDocumentKeyDown);

      if (document.fonts && typeof document.fonts.ready?.then === 'function') {
        document.fonts.ready.then(() => {
          if (this.isConnected) {
            this._measureIndicator({ instant: true });
          }
        });
      }
    }

    disconnectedCallback() {
      window.removeEventListener('popstate', this._onLocationChange);
      window.removeEventListener('hashchange', this._onLocationChange);
      window.removeEventListener('resize', this._onWindowResize);
      window.removeEventListener('keydown', this._onDocumentKeyDown);
      if (this._resizeObserver) {
        this._resizeObserver.disconnect();
        this._resizeObserver = null;
      }
      if (this._resizeRaf !== null) {
        cancelAnimationFrame(this._resizeRaf);
        this._resizeRaf = null;
      }
    }

    attributeChangedCallback() {
      if (this._rendered) {
        this._syncActiveStates();
      }
    }

    _onLocationChange() {
      this._syncActiveStates();
    }

    _onWindowResize() {
      if (window.innerWidth >= 768 && this._mobileOpen) {
        this._setMobileOpen(false);
      }
      this._measureIndicator({ instant: true });
    }

    _onDocumentKeyDown(event) {
      if (event.key === 'Escape' && this._mobileOpen) {
        this._setMobileOpen(false);
        this.querySelector('.ox-gliding-header__mobile-toggle')?.focus();
      }
    }

    _render() {
      this._rendered = true;
      const homeHref = this.getAttribute('home-href') || '/';
      const brandName = this.getAttribute('brand-name') || 'ORIGINYX';
      const logoSrc = this.getAttribute('logo-src');
      const ctaLabel = this.getAttribute('cta-label') || 'Book a Demo';
      const ctaHref = this.getAttribute('cta-href') || '/contact/';
      const navAriaLabel = this.getAttribute('nav-aria-label') || 'Primary Navigation';

      if (this._resizeObserver) {
        this._resizeObserver.disconnect();
        this._resizeObserver = null;
      }

      const brandVisual = logoSrc
        ? `<img src="${escapeHtml(logoSrc)}" alt="" class="ox-gliding-header__logo-img" width="26" height="26">`
        : `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true" class="ox-gliding-header__logo-img">
            <rect x="1.5" y="1.5" width="21" height="21" rx="6" stroke="rgba(255,255,255,0.16)" stroke-width="1.25" fill="#121214"></rect>
            <circle cx="12" cy="12" r="5" stroke="#FAFAFA" stroke-width="1.5"></circle>
            <circle cx="12" cy="12" r="2" fill="#2563EB"></circle>
          </svg>`;

      const desktopLinksHtml = this._items
        .map(
          (item, index) =>
            `<a href="${escapeHtml(item.href)}" class="ox-gliding-nav__link" data-index="${index}">${escapeHtml(item.label)}</a>`
        )
        .join('');

      const mobileLinksHtml = this._items
        .map(
          (item, index) =>
            `<a href="${escapeHtml(item.href)}" class="ox-gliding-header__mobile-link" data-index="${index}"><span>${escapeHtml(item.label)}</span></a>`
        )
        .join('');

      this.innerHTML = `
        <header class="ox-gliding-header">
          <div class="ox-gliding-header__inner">
            <a href="${escapeHtml(homeHref)}" class="ox-gliding-header__brand" aria-label="${escapeHtml(brandName)} Home">
              ${brandVisual}
              <span class="ox-gliding-header__brand-text">${escapeHtml(brandName)}</span>
            </a>

            <nav class="ox-gliding-header__center" aria-label="${escapeHtml(navAriaLabel)}">
              <div class="ox-gliding-nav__track">
                <span class="ox-gliding-nav__indicator" aria-hidden="true"></span>
                ${desktopLinksHtml}
              </div>
            </nav>

            <div class="ox-gliding-header__right">
              <div class="ox-gliding-header__cta-desktop">
                <button type="button" class="ox-magnetic-btn ox-magnetic-btn--primary ox-magnetic-btn--md ox-magnetic-btn--pill" data-ox-magnetic data-ox-cta>
                  <span class="ox-magnetic-btn__inner">${escapeHtml(ctaLabel)}</span>
                </button>
              </div>
              <button
                type="button"
                class="ox-gliding-header__mobile-toggle"
                aria-expanded="false"
                aria-controls="${this._mobileMenuId}"
                aria-label="Open navigation menu"
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                  <line x1="4" y1="7" x2="20" y2="7"></line>
                  <line x1="4" y1="12" x2="20" y2="12"></line>
                  <line x1="4" y1="17" x2="20" y2="17"></line>
                </svg>
              </button>
            </div>
          </div>

          <div id="${this._mobileMenuId}" class="ox-gliding-header__mobile-panel" data-open="false" hidden>
            <nav aria-label="${escapeHtml(navAriaLabel)} (Mobile)">
              <div class="ox-gliding-header__mobile-links">
                ${mobileLinksHtml}
              </div>
            </nav>
            <button type="button" class="ox-magnetic-btn ox-magnetic-btn--primary ox-magnetic-btn--md ox-magnetic-btn--pill ox-gliding-header__mobile-cta" data-ox-magnetic data-ox-cta>
              <span class="ox-magnetic-btn__inner">${escapeHtml(ctaLabel)}</span>
            </button>
          </div>
        </header>
      `;

      this._bindEvents(ctaHref);
      this._setupObservers();
      this._syncActiveStates({ instant: true });
    }

    _bindEvents(ctaHref) {
      const track = this.querySelector('.ox-gliding-nav__track');
      const desktopLinks = this.querySelectorAll('.ox-gliding-nav__link');
      const mobileLinks = this.querySelectorAll('.ox-gliding-header__mobile-link');
      const mobileToggle = this.querySelector('.ox-gliding-header__mobile-toggle');
      const ctaButtons = this.querySelectorAll('[data-ox-cta]');

      if (window.OxMagneticButton && typeof window.OxMagneticButton.enhanceAll === 'function') {
        window.OxMagneticButton.enhanceAll(this);
      }

      track?.addEventListener('pointerleave', () => {
        this._hoveredIndex = null;
        this._syncActiveStates();
      });

      desktopLinks.forEach((link) => {
        const index = Number(link.getAttribute('data-index'));
        link.addEventListener('pointerenter', (e) => {
          if (e.pointerType !== 'mouse' || !canUseFineHover()) return;
          this._hoveredIndex = index;
          this._syncActiveStates();
        });
        link.addEventListener('focus', () => {
          if (link.matches(':focus-visible')) {
            this._focusedIndex = index;
            this._syncActiveStates();
          }
        });
        link.addEventListener('blur', () => {
          this._focusedIndex = null;
          this._syncActiveStates();
        });
        link.addEventListener('click', (e) => {
          const item = this._items[index];
          this.dispatchEvent(
            new CustomEvent('ox-nav-select', {
              bubbles: true,
              detail: { item, index, originalEvent: e },
            })
          );
          if (item?.href?.startsWith('#')) {
            setTimeout(() => this._syncActiveStates(), 0);
          }
        });
      });

      mobileLinks.forEach((link) => {
        const index = Number(link.getAttribute('data-index'));
        link.addEventListener('click', (e) => {
          this._setMobileOpen(false);
          const item = this._items[index];
          this.dispatchEvent(
            new CustomEvent('ox-nav-select', {
              bubbles: true,
              detail: { item, index, originalEvent: e },
            })
          );
        });
      });

      mobileToggle?.addEventListener('click', () => {
        this._setMobileOpen(!this._mobileOpen);
      });

      ctaButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
          this._setMobileOpen(false);
          const customEvt = new CustomEvent('ox-nav-cta-click', {
            bubbles: true,
            cancelable: true,
            detail: { href: ctaHref },
          });
          const proceed = this.dispatchEvent(customEvt);
          if (!proceed || !ctaHref) return;

          if (ctaHref.startsWith('#')) {
            window.location.hash = ctaHref;
          } else {
            window.location.assign(ctaHref);
          }
        });
      });
    }

    _setupObservers() {
      const track = this.querySelector('.ox-gliding-nav__track');
      if (!track || typeof ResizeObserver === 'undefined') return;

      this._resizeObserver = new ResizeObserver(() => {
        const nextWidth = Math.round(track.getBoundingClientRect().width);
        if (this._lastTrackWidth !== undefined && nextWidth === this._lastTrackWidth) {
          return;
        }
        this._lastTrackWidth = nextWidth;
        this._measureIndicator({ instant: true });
      });
      this._resizeObserver.observe(track);
      this.querySelectorAll('.ox-gliding-nav__link').forEach((link) => {
        this._resizeObserver.observe(link);
      });
    }

    _setMobileOpen(open) {
      this._mobileOpen = Boolean(open);
      const toggle = this.querySelector('.ox-gliding-header__mobile-toggle');
      const panel = this.querySelector('.ox-gliding-header__mobile-panel');

      if (toggle) {
        toggle.setAttribute('aria-expanded', String(this._mobileOpen));
        toggle.setAttribute(
          'aria-label',
          this._mobileOpen ? 'Close navigation menu' : 'Open navigation menu'
        );
        toggle.innerHTML = this._mobileOpen
          ? `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`
          : `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="4" y1="7" x2="20" y2="7"></line><line x1="4" y1="12" x2="20" y2="12"></line><line x1="4" y1="17" x2="20" y2="17"></line></svg>`;
      }

      if (panel) {
        panel.setAttribute('data-open', String(this._mobileOpen));
        panel.hidden = !this._mobileOpen;
      }
    }

    _syncActiveStates(options = {}) {
      const explicitActiveHref = this.getAttribute('active-href') || undefined;
      const activeIndex = resolveActiveIndex(
        this._items,
        window.location.pathname,
        window.location.hash,
        explicitActiveHref
      );

      const desktopLinks = this.querySelectorAll('.ox-gliding-nav__link');
      desktopLinks.forEach((link, idx) => {
        const isActive = idx === activeIndex;
        const isHovered = idx === this._hoveredIndex;
        const href = this._items[idx]?.href || '';

        if (isActive) {
          link.setAttribute('data-active', 'true');
          link.setAttribute('aria-current', href.startsWith('#') ? 'location' : 'page');
        } else {
          link.removeAttribute('data-active');
          link.removeAttribute('aria-current');
        }

        if (isHovered) {
          link.setAttribute('data-hovered', 'true');
        } else {
          link.removeAttribute('data-hovered');
        }
      });

      const mobileLinks = this.querySelectorAll('.ox-gliding-header__mobile-link');
      mobileLinks.forEach((link, idx) => {
        const isActive = idx === activeIndex;
        const href = this._items[idx]?.href || '';
        if (isActive) {
          link.setAttribute('data-active', 'true');
          link.setAttribute('aria-current', href.startsWith('#') ? 'location' : 'page');
        } else {
          link.removeAttribute('data-active');
          link.removeAttribute('aria-current');
        }
      });

      this._activeIndex = activeIndex;
      this._measureIndicator(options);
    }

    _measureIndicator(options = {}) {
      const track = this.querySelector('.ox-gliding-nav__track');
      const indicator = this.querySelector('.ox-gliding-nav__indicator');
      if (!track || !indicator) return;

      const targetIndex =
        this._hoveredIndex !== null
          ? this._hoveredIndex
          : this._focusedIndex !== null
            ? this._focusedIndex
            : this._activeIndex ?? -1;

      const targetLink =
        targetIndex >= 0
          ? this.querySelector(`.ox-gliding-nav__link[data-index="${targetIndex}"]`)
          : null;

      if (!targetLink) {
        indicator.style.opacity = '0';
        this._prevLeft = null;
        return;
      }

      const trackRect = track.getBoundingClientRect();
      const itemRect = targetLink.getBoundingClientRect();
      if (trackRect.width === 0 || itemRect.width === 0) return;

      const innerLeft = trackRect.left + track.clientLeft;
      const innerRight = innerLeft + track.clientWidth;
      const left = Math.max(0, Math.round((itemRect.left - innerLeft) * 100) / 100);
      const right = Math.max(0, Math.round((innerRight - itemRect.right) * 100) / 100);

      const wasHidden = this._prevLeft === null;
      const isInstant =
        Boolean(options.instant) ||
        !this._hasMeasured ||
        wasHidden ||
        prefersReducedMotion();

      let direction = 'none';
      if (!isInstant && this._prevLeft !== null) {
        if (left > this._prevLeft + 0.5) direction = 'right';
        else if (left < this._prevLeft - 0.5) direction = 'left';
      }

      if (isInstant) {
        indicator.setAttribute('data-resizing', 'true');
      } else {
        indicator.removeAttribute('data-resizing');
      }

      indicator.setAttribute('data-direction', direction);
      indicator.style.left = `${left}px`;
      indicator.style.right = `${right}px`;
      indicator.style.opacity = '1';

      this._prevLeft = left;

      if (!this._hasMeasured || isInstant) {
        this._hasMeasured = true;
        if (this._resizeRaf !== null) {
          cancelAnimationFrame(this._resizeRaf);
        }
        this._resizeRaf = requestAnimationFrame(() => {
          this._resizeRaf = null;
          indicator.setAttribute('data-ready', 'true');
          indicator.removeAttribute('data-resizing');
        });
      }
    }
  }

  if (typeof customElements !== 'undefined' && !customElements.get('ox-gliding-nav-tabs')) {
    customElements.define('ox-gliding-nav-tabs', OxGlidingNavTabs);
  }

  /* ========================================================================
     GLOBAL EXISTING NAVBAR PILL GLIDE (#nav-links)
     ======================================================================== */
  const DESKTOP_MIN_WIDTH = 961;
  const PILL_PAD_X = 9;
  const PILL_PAD_Y = 6;
  const attachedNavBars = new Set();

  function getRouteLinks(navLinks) {
    return Array.from(
      navLinks.querySelectorAll(':scope > a:not(.nav-dashboard-btn):not(.nav-client-portal-btn)')
    );
  }

  function resolveActiveRouteLink(routeLinks) {
    for (let i = 0; i < routeLinks.length; i += 1) {
      if (routeLinks[i].classList.contains('active')) {
        return routeLinks[i];
      }
    }
    return null;
  }

  function attachNavbarGlide(navLinks) {
    if (!navLinks || navLinks._oxGlideController) {
      navLinks?._oxGlideController?.measure({ instant: true });
      return navLinks?._oxGlideController || null;
    }

    const routeLinksInitial = getRouteLinks(navLinks);
    if (routeLinksInitial.length < 2) {
      return null;
    }

    navLinks.classList.add('ox-nav-glide-ready');

    let indicator = navLinks.querySelector(':scope > .ox-nav-glide__indicator');
    if (!indicator) {
      indicator = document.createElement('span');
      indicator.className = 'ox-nav-glide__indicator';
      indicator.setAttribute('aria-hidden', 'true');
      navLinks.insertBefore(indicator, navLinks.firstChild);
    }

    let hoveredLink = null;
    let focusedLink = null;
    let prevLeft = null;
    let hasMeasured = false;
    let resizeRaf = null;
    let resizeObserver = null;
    let activeObserver = null;

    function isDesktopMode() {
      return typeof window !== 'undefined' && window.innerWidth >= DESKTOP_MIN_WIDTH;
    }

    function measure(options = {}) {
      const routeLinks = getRouteLinks(navLinks);
      const activeLink = resolveActiveRouteLink(routeLinks);
      const targetLink = hoveredLink || focusedLink || activeLink || null;

      routeLinks.forEach((link) => {
        if (targetLink && link === targetLink && isDesktopMode()) {
          link.setAttribute('data-pill-target', 'true');
        } else {
          link.removeAttribute('data-pill-target');
        }
      });

      if (!isDesktopMode() || !targetLink) {
        indicator.style.opacity = '0';
        prevLeft = null;
        return;
      }

      const navRect = navLinks.getBoundingClientRect();
      const linkRect = targetLink.getBoundingClientRect();
      if (navRect.width === 0 || linkRect.width === 0) return;

      const innerLeft = navRect.left + navLinks.clientLeft;
      const innerRight = innerLeft + navLinks.clientWidth;
      const innerTop = navRect.top + navLinks.clientTop;

      const left = Math.round((linkRect.left - innerLeft - PILL_PAD_X) * 100) / 100;
      const right = Math.round((innerRight - linkRect.right - PILL_PAD_X) * 100) / 100;
      const top = Math.round((linkRect.top - innerTop - PILL_PAD_Y) * 100) / 100;
      const height = Math.round((linkRect.height + PILL_PAD_Y * 2) * 100) / 100;

      const wasHidden = prevLeft === null;
      const isInstant = Boolean(options.instant) || !hasMeasured || wasHidden || prefersReducedMotion();

      let direction = 'none';
      if (!isInstant && prevLeft !== null) {
        if (left > prevLeft + 0.5) direction = 'right';
        else if (left < prevLeft - 0.5) direction = 'left';
      }

      if (isInstant) {
        indicator.setAttribute('data-resizing', 'true');
      } else {
        indicator.removeAttribute('data-resizing');
      }

      indicator.setAttribute('data-direction', direction);
      indicator.style.left = `${left}px`;
      indicator.style.right = `${right}px`;
      indicator.style.top = `${top}px`;
      indicator.style.height = `${height}px`;
      indicator.style.opacity = '1';

      prevLeft = left;

      if (!hasMeasured || isInstant) {
        hasMeasured = true;
        if (resizeRaf !== null) {
          cancelAnimationFrame(resizeRaf);
        }
        resizeRaf = requestAnimationFrame(() => {
          resizeRaf = null;
          indicator.setAttribute('data-ready', 'true');
          indicator.removeAttribute('data-resizing');
        });
      }
    }

    function setHoveredLink(nextLink) {
      if (nextLink === hoveredLink) return;
      hoveredLink = nextLink;
      measure();
    }

    function hitTestRouteLink(clientX, clientY) {
      const routeLinks = getRouteLinks(navLinks);
      for (let i = 0; i < routeLinks.length; i += 1) {
        const link = routeLinks[i];
        const r = link.getBoundingClientRect();
        if (
          clientX >= r.left - (PILL_PAD_X + 1) &&
          clientX <= r.right + (PILL_PAD_X + 1) &&
          clientY >= r.top - (PILL_PAD_Y + 2) &&
          clientY <= r.bottom + (PILL_PAD_Y + 2)
        ) {
          return link;
        }
      }
      return null;
    }

    function onPointerMove(e) {
      if (!isDesktopMode() || e.pointerType === 'touch') return;
      const targetEl = e.target instanceof Element ? e.target : null;
      if (targetEl && targetEl.closest('.nav-dashboard-btn, .nav-client-portal-btn, .nav-cta, .nav-profile-dropdown')) {
        setHoveredLink(null);
        return;
      }
      const directLink = targetEl?.closest(':scope > a:not(.nav-dashboard-btn):not(.nav-client-portal-btn)') || null;
      const matched =
        directLink && directLink.parentElement === navLinks
          ? directLink
          : hitTestRouteLink(e.clientX, e.clientY);
      setHoveredLink(matched);
    }

    function onPointerLeave() {
      setHoveredLink(null);
    }

    function onFocusIn(e) {
      if (!isDesktopMode()) return;
      const link = e.target instanceof Element ? e.target.closest('a') : null;
      if (
        link &&
        link.parentElement === navLinks &&
        !link.classList.contains('nav-dashboard-btn') &&
        !link.classList.contains('nav-client-portal-btn')
      ) {
        focusedLink = link;
        measure();
      }
    }

    function onFocusOut(e) {
      if (!navLinks.contains(e.relatedTarget)) {
        focusedLink = null;
        measure();
      } else {
        const nextLink = e.relatedTarget instanceof Element ? e.relatedTarget.closest('a') : null;
        if (
          !nextLink ||
          nextLink.classList.contains('nav-dashboard-btn') ||
          nextLink.classList.contains('nav-client-portal-btn')
        ) {
          focusedLink = null;
          measure();
        }
      }
    }

    navLinks.addEventListener('pointermove', onPointerMove, { passive: true });
    navLinks.addEventListener('pointerleave', onPointerLeave);
    navLinks.addEventListener('focusin', onFocusIn);
    navLinks.addEventListener('focusout', onFocusOut);

    function onResize() {
      measure({ instant: true });
    }
    window.addEventListener('resize', onResize, { passive: true });

    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => measure({ instant: true }));
      resizeObserver.observe(navLinks);
    }

    if (typeof MutationObserver !== 'undefined') {
      activeObserver = new MutationObserver(() => {
        measure();
      });
      activeObserver.observe(navLinks, {
        attributes: true,
        attributeFilter: ['class'],
        subtree: true,
        childList: true,
      });
    }

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => measure({ instant: true }));
    }

    measure({ instant: true });

    const controller = {
      navLinks,
      measure,
      destroy: () => {
        navLinks.removeEventListener('pointermove', onPointerMove);
        navLinks.removeEventListener('pointerleave', onPointerLeave);
        navLinks.removeEventListener('focusin', onFocusIn);
        navLinks.removeEventListener('focusout', onFocusOut);
        window.removeEventListener('resize', onResize);
        resizeObserver?.disconnect();
        activeObserver?.disconnect();
        attachedNavBars.delete(controller);
        delete navLinks._oxGlideController;
      },
    };

    navLinks._oxGlideController = controller;
    attachedNavBars.add(controller);
    return controller;
  }

  function enhanceAllNavbars(root = document) {
    if (!root || typeof root.querySelectorAll !== 'function') return;
    root.querySelectorAll('#nav-links, .navbar .nav-links').forEach((navLinks) => {
      attachNavbarGlide(navLinks);
    });
  }

  function syncAllNavbars(instant = false) {
    attachedNavBars.forEach((ctrl) => ctrl.measure({ instant }));
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => enhanceAllNavbars());
    } else {
      enhanceAllNavbars();
    }
  }

  if (typeof window !== 'undefined') {
    window.OxGlidingNavTabs = {
      attach: attachNavbarGlide,
      enhanceAll: enhanceAllNavbars,
      syncAll: syncAllNavbars,
    };
  }
})();
