/**
 * ORIGINYX PHASE 1 — MagneticButton Web Component & Progressive Enhancer
 * Provides two-layer cursor parallax on fine-pointer hover devices while
 * remaining static on touch devices and prefers-reduced-motion: reduce.
 */
(function () {
  'use strict';

  function clamp(value, min, max) {
    return Math.min(Math.max(value, min), max);
  }

  function computeMagneticOffsets(opts) {
    const outerFactor = opts.outerFactor ?? 0.2;
    const innerVisualFactor = opts.innerVisualFactor ?? 0.38;
    const maxOffset = opts.maxOffset ?? 8;
    const appliedOuterX = opts.appliedOuterX ?? 0;
    const appliedOuterY = opts.appliedOuterY ?? 0;

    const restCenterX = opts.rectLeft - appliedOuterX + opts.rectWidth / 2;
    const restCenterY = opts.rectTop - appliedOuterY + opts.rectHeight / 2;

    const dx = opts.clientX - restCenterX;
    const dy = opts.clientY - restCenterY;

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

  const PROXIMITY_RADIUS = 16;

  const MAGNETIC_SELECTOR = [
    'button',
    '[role="button"]',
    '[data-ox-magnetic]',
    'a.btn',
    'a.btn-primary',
    'a.btn-secondary',
    'a.home-btn-primary',
    'a.home-btn-secondary',
    'a.home-product-link',
    'a.nav-dashboard-btn',
    'a.nav-client-portal-btn',
    'a.nav-cta',
    'a.hero-cta',
    'a.btn-project-cta',
    'a.btn-project-secondary',
    'a.pricing-btn',
    'a.back-btn',
    'a.cta-button',
  ].join(', ');

  function getRestRect(rect, appliedOuter) {
    return {
      left: rect.left - appliedOuter.x,
      right: rect.right - appliedOuter.x,
      top: rect.top - appliedOuter.y,
      bottom: rect.bottom - appliedOuter.y,
      width: rect.width,
      height: rect.height,
    };
  }

  function distanceToRect(x, y, rect) {
    const dx = x < rect.left ? rect.left - x : x > rect.right ? x - rect.right : 0;
    const dy = y < rect.top ? rect.top - y : y > rect.bottom ? y - rect.bottom : 0;
    return Math.hypot(dx, dy);
  }

  function canUseMagneticPointer() {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return (
      window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  const registry = new Set();
  let lastPointer = null;
  let globalRafId = null;
  let globalListenersBound = false;
  let mutationObserver = null;
  let enhanceScheduled = false;

  function isElementEligible(el, activeModal) {
    if (!el || !el.isConnected) return false;
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') return false;
    if (activeModal && !activeModal.contains(el)) return false;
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
    if (
      style.display === 'none' ||
      style.visibility === 'hidden' ||
      style.pointerEvents === 'none' ||
      style.opacity === '0'
    ) {
      return false;
    }
    return true;
  }

  function resetAllMagneticButtons() {
    registry.forEach((inst) => inst.reset());
  }

  function processGlobalPointer() {
    globalRafId = null;
    if (!lastPointer || !canUseMagneticPointer()) {
      resetAllMagneticButtons();
      return;
    }

    const activeModal = document.querySelector('.modal-overlay.active');
    let bestInst = null;
    let bestDist = Infinity;
    let bestCenterDist = Infinity;

    registry.forEach((inst) => {
      if (!inst.button.isConnected) {
        inst.cleanup();
        return;
      }
      if (!isElementEligible(inst.button, activeModal)) {
        if (inst.isActive()) inst.reset();
        return;
      }

      const radius = inst.radius;
      const rect = inst.button.getBoundingClientRect();
      const rest = getRestRect(rect, inst.getAppliedOuter());
      const dist = distanceToRect(lastPointer.x, lastPointer.y, rest);

      if (dist <= radius) {
        const cx = rest.left + rest.width / 2;
        const cy = rest.top + rest.height / 2;
        const centerDist = Math.hypot(lastPointer.x - cx, lastPointer.y - cy);
        if (dist < bestDist - 0.5 || (Math.abs(dist - bestDist) <= 0.5 && centerDist < bestCenterDist)) {
          bestDist = dist;
          bestCenterDist = centerDist;
          bestInst = inst;
        }
      }
    });

    registry.forEach((inst) => {
      if (inst === bestInst) {
        inst.applyAt(lastPointer.x, lastPointer.y);
      } else if (inst.isActive()) {
        inst.reset();
      }
    });
  }

  function bindGlobalTracker() {
    if (globalListenersBound || typeof document === 'undefined') return;
    globalListenersBound = true;

    document.addEventListener(
      'pointermove',
      (e) => {
        if (e.pointerType === 'touch' || !canUseMagneticPointer()) return;
        lastPointer = { x: e.clientX, y: e.clientY };
        if (globalRafId === null) {
          globalRafId = requestAnimationFrame(processGlobalPointer);
        }
      },
      { passive: true }
    );

    document.addEventListener('pointerleave', () => {
      lastPointer = null;
      resetAllMagneticButtons();
    });

    window.addEventListener('blur', () => {
      lastPointer = null;
      resetAllMagneticButtons();
    });

    window.addEventListener(
      'scroll',
      () => {
        resetAllMagneticButtons();
      },
      { passive: true }
    );
  }

  function wrapInnerLayer(button) {
    let inner = null;
    for (let i = 0; i < button.children.length; i += 1) {
      if (button.children[i].classList?.contains('ox-magnetic-btn__inner')) {
        inner = button.children[i];
        break;
      }
    }
    if (!inner) {
      const tagName = button.classList.contains('nav-toggle') ? 'ox-magnetic-inner' : 'span';
      inner = document.createElement(tagName);
      inner.className = 'ox-magnetic-btn__inner';
      while (button.firstChild) {
        inner.appendChild(button.firstChild);
      }
      button.appendChild(inner);
    }
    return inner;
  }

  function attachMagneticButton(button, options = {}) {
    if (!button || button._oxMagneticCleanup) {
      return button?._oxMagneticCleanup || (() => {});
    }
    if (button.closest('.ox-no-magnetic, [data-magnetic-ignore="true"]')) {
      return () => {};
    }

    bindGlobalTracker();

    const baseTransform = button.style.transform ? button.style.transform.trim() : '';
    if (!button.classList.contains('ox-magnetic-btn')) {
      button.classList.add('ox-magnetic-target');
    }

    let inner = wrapInnerLayer(button);

    const outerFactor = Number(options.outerStrength ?? button.dataset.outerStrength ?? 0.2);
    const innerVisualFactor = Number(
      options.innerStrength ?? button.dataset.innerStrength ?? 0.38
    );
    const maxOffset = Number(options.maxOffset ?? button.dataset.maxOffset ?? 8);
    const radius = Number(options.radius ?? button.dataset.magneticRadius ?? PROXIMITY_RADIUS);

    let rafId = null;
    let pendingPoint = null;
    let appliedOuter = { x: 0, y: 0 };
    let isActive = false;

    function applyTransform(clientX, clientY) {
      if (button.disabled || !canUseMagneticPointer()) return;
      if (!inner || !inner.isConnected || inner.parentElement !== button) {
        inner = wrapInnerLayer(button);
      }
      const rect = button.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const result = computeMagneticOffsets({
        clientX,
        clientY,
        rectLeft: rect.left,
        rectTop: rect.top,
        rectWidth: rect.width,
        rectHeight: rect.height,
        appliedOuterX: appliedOuter.x,
        appliedOuterY: appliedOuter.y,
        outerFactor,
        innerVisualFactor,
        maxOffset,
      });

      appliedOuter = { x: result.outerX, y: result.outerY };
      isActive = true;
      button.setAttribute('data-magnetic-active', 'true');
      const outerTranslate = `translate3d(${result.outerX}px, ${result.outerY}px, 0)`;
      button.style.transform = baseTransform ? `${baseTransform} ${outerTranslate}` : outerTranslate;
      if (inner) {
        inner.style.transform = `translate3d(${result.innerDeltaX}px, ${result.innerDeltaY}px, 0)`;
      }
    }

    function resetTransform() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      pendingPoint = null;
      appliedOuter = { x: 0, y: 0 };
      if (isActive || button.hasAttribute('data-magnetic-active')) {
        isActive = false;
        button.removeAttribute('data-magnetic-active');
        button.style.transform = baseTransform;
        if (inner) {
          inner.style.transform = '';
        }
      }
    }

    function scheduleUpdate(clientX, clientY) {
      if (button.disabled || !canUseMagneticPointer()) return;
      pendingPoint = { x: clientX, y: clientY };
      if (rafId !== null) return;

      rafId = requestAnimationFrame(() => {
        rafId = null;
        if (!pendingPoint || button.disabled || !canUseMagneticPointer()) return;
        applyTransform(pendingPoint.x, pendingPoint.y);
      });
    }

    function onPointerEnter(e) {
      if (e.pointerType === 'touch') return;
      scheduleUpdate(e.clientX, e.clientY);
    }

    function onPointerMove(e) {
      if (e.pointerType === 'touch') return;
      scheduleUpdate(e.clientX, e.clientY);
    }

    function onPointerLeave(e) {
      if (e && e.clientX === 0 && e.clientY === 0) {
        resetTransform();
        return;
      }
      if (e && canUseMagneticPointer()) {
        const rect = button.getBoundingClientRect();
        const rest = getRestRect(rect, appliedOuter);
        if (distanceToRect(e.clientX, e.clientY, rest) <= radius) {
          return;
        }
      }
      resetTransform();
    }

    function onBlur() {
      resetTransform();
    }

    const pointerMq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(hover: hover) and (pointer: fine)')
        : null;
    const motionMq =
      typeof window.matchMedia === 'function'
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    function onMediaChange() {
      if (!canUseMagneticPointer()) {
        resetTransform();
      }
    }

    button.addEventListener('pointerenter', onPointerEnter);
    button.addEventListener('pointermove', onPointerMove);
    button.addEventListener('pointerleave', onPointerLeave);
    button.addEventListener('blur', onBlur);
    pointerMq?.addEventListener?.('change', onMediaChange);
    motionMq?.addEventListener?.('change', onMediaChange);

    const instance = {
      button,
      radius,
      isActive: () => isActive,
      getAppliedOuter: () => appliedOuter,
      applyAt: applyTransform,
      reset: resetTransform,
      cleanup: null,
    };

    const cleanup = () => {
      resetTransform();
      registry.delete(instance);
      button.removeEventListener('pointerenter', onPointerEnter);
      button.removeEventListener('pointermove', onPointerMove);
      button.removeEventListener('pointerleave', onPointerLeave);
      button.removeEventListener('blur', onBlur);
      pointerMq?.removeEventListener?.('change', onMediaChange);
      motionMq?.removeEventListener?.('change', onMediaChange);
      delete button._oxMagneticCleanup;
    };

    instance.cleanup = cleanup;
    registry.add(instance);
    button._oxMagneticCleanup = cleanup;
    return cleanup;
  }

  class OxMagneticButton extends HTMLElement {
    static get observedAttributes() {
      return ['variant', 'size', 'pill', 'disabled', 'type', 'aria-label'];
    }

    constructor() {
      super();
      this._button = null;
      this._cleanup = null;
      this._initialized = false;
      this._forwardedAriaLabel = null;
      this._clearingHostAria = false;
    }

    connectedCallback() {
      if (!this._initialized) {
        this._initialized = true;
        const fragment = document.createDocumentFragment();
        while (this.firstChild) {
          fragment.appendChild(this.firstChild);
        }

        const btn = document.createElement('button');
        const inner = document.createElement('span');
        inner.className = 'ox-magnetic-btn__inner';
        inner.appendChild(fragment);
        btn.appendChild(inner);

        this.appendChild(btn);
        this._button = btn;
      }

      this._syncButtonAttributes();
      if (this._button && !this._cleanup) {
        this._cleanup = attachMagneticButton(this._button);
      }
    }

    disconnectedCallback() {
      if (this._cleanup) {
        this._cleanup();
        this._cleanup = null;
      }
    }

    attributeChangedCallback(name, _oldVal, newVal) {
      if (name === 'aria-label') {
        if (this._clearingHostAria) return;
        this._forwardedAriaLabel = newVal;
        if (newVal !== null) {
          this._clearingHostAria = true;
          this.removeAttribute('aria-label');
          this._clearingHostAria = false;
        }
      }
      this._syncButtonAttributes();
    }

    get buttonElement() {
      return this._button;
    }

    _syncButtonAttributes() {
      if (!this._button) return;
      const variant = this.getAttribute('variant') || 'primary';
      const size = this.getAttribute('size') || 'md';
      const pill = this.hasAttribute('pill');
      const customClass = this.getAttribute('button-class') || '';

      this._button.className = [
        'ox-magnetic-btn',
        `ox-magnetic-btn--${variant}`,
        `ox-magnetic-btn--${size}`,
        pill ? 'ox-magnetic-btn--pill' : '',
        customClass,
      ]
        .filter(Boolean)
        .join(' ');

      this._button.type = this.getAttribute('type') || 'button';
      this._button.disabled = this.hasAttribute('disabled');

      if (this.hasAttribute('aria-label')) {
        this._forwardedAriaLabel = this.getAttribute('aria-label');
        this._clearingHostAria = true;
        this.removeAttribute('aria-label');
        this._clearingHostAria = false;
      }

      if (this._forwardedAriaLabel) {
        this._button.setAttribute('aria-label', this._forwardedAriaLabel);
      } else {
        this._button.removeAttribute('aria-label');
      }
    }
  }

  if (typeof customElements !== 'undefined' && !customElements.get('ox-magnetic-button')) {
    customElements.define('ox-magnetic-button', OxMagneticButton);
  }

  function enhanceAllMagneticButtons(root = document) {
    if (!root || typeof root.querySelectorAll !== 'function') return;
    const nodes = root.querySelectorAll(MAGNETIC_SELECTOR);
    nodes.forEach((el) => {
      if (el.tagName && el.tagName.toLowerCase() === 'ox-magnetic-button') return;
      if (el.closest('ox-magnetic-button') && !el.classList.contains('ox-magnetic-btn')) return;
      attachMagneticButton(el);
    });
  }

  function scheduleEnhanceAll() {
    if (enhanceScheduled) return;
    enhanceScheduled = true;
    requestAnimationFrame(() => {
      enhanceScheduled = false;
      enhanceAllMagneticButtons(document);
    });
  }

  function startObserver() {
    if (mutationObserver || typeof MutationObserver === 'undefined' || !document.body) return;
    mutationObserver = new MutationObserver((mutations) => {
      let needsEnhance = false;
      for (let i = 0; i < mutations.length; i += 1) {
        const m = mutations[i];
        if (m.type === 'childList') {
          if (
            m.target instanceof Element &&
            (m.target.matches(MAGNETIC_SELECTOR) || m.target.classList?.contains('ox-magnetic-btn__inner'))
          ) {
            continue;
          }
          for (let j = 0; j < m.addedNodes.length; j += 1) {
            const added = m.addedNodes[j];
            if (added.nodeType === Node.ELEMENT_NODE) {
              needsEnhance = true;
              break;
            }
          }
          if (needsEnhance) break;
        }
      }
      if (needsEnhance) {
        scheduleEnhanceAll();
      }
    });
    mutationObserver.observe(document.body, { childList: true, subtree: true });
  }

  if (typeof document !== 'undefined') {
    const init = () => {
      bindGlobalTracker();
      enhanceAllMagneticButtons(document);
      startObserver();
    };
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }

  if (typeof window !== 'undefined') {
    window.OxMagneticButton = {
      attach: attachMagneticButton,
      enhanceAll: enhanceAllMagneticButtons,
      resetAll: resetAllMagneticButtons,
      computeMagneticOffsets,
    };
  }
})();
