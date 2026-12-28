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

  function canUseMagneticPointer() {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return false;
    }
    return (
      window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
      !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  function attachMagneticButton(button, options = {}) {
    if (!button || button._oxMagneticCleanup) {
      return button?._oxMagneticCleanup || (() => {});
    }

    let inner = button.querySelector('.ox-magnetic-btn__inner');
    if (!inner) {
      inner = document.createElement('span');
      inner.className = 'ox-magnetic-btn__inner';
      while (button.firstChild) {
        inner.appendChild(button.firstChild);
      }
      button.appendChild(inner);
    }

    const outerFactor = Number(options.outerStrength ?? button.dataset.outerStrength ?? 0.2);
    const innerVisualFactor = Number(
      options.innerStrength ?? button.dataset.innerStrength ?? 0.38
    );
    const maxOffset = Number(options.maxOffset ?? button.dataset.maxOffset ?? 8);

    let rafId = null;
    let pendingPoint = null;
    let appliedOuter = { x: 0, y: 0 };

    function resetTransform() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      pendingPoint = null;
      appliedOuter = { x: 0, y: 0 };
      button.removeAttribute('data-magnetic-active');
      button.style.transform = '';
      if (inner) {
        inner.style.transform = '';
      }
    }

    function scheduleUpdate(clientX, clientY) {
      if (button.disabled || !canUseMagneticPointer()) return;
      pendingPoint = { x: clientX, y: clientY };
      if (rafId !== null) return;

      rafId = requestAnimationFrame(() => {
        rafId = null;
        if (!pendingPoint || button.disabled || !canUseMagneticPointer()) return;

        const rect = button.getBoundingClientRect();
        const result = computeMagneticOffsets({
          clientX: pendingPoint.x,
          clientY: pendingPoint.y,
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
        button.setAttribute('data-magnetic-active', 'true');
        button.style.transform = `translate3d(${result.outerX}px, ${result.outerY}px, 0)`;
        if (inner) {
          inner.style.transform = `translate3d(${result.innerDeltaX}px, ${result.innerDeltaY}px, 0)`;
        }
      });
    }

    function onPointerEnter(e) {
      if (e.pointerType !== 'mouse') return;
      scheduleUpdate(e.clientX, e.clientY);
    }

    function onPointerMove(e) {
      if (e.pointerType !== 'mouse') return;
      scheduleUpdate(e.clientX, e.clientY);
    }

    function onPointerLeave() {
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

    const cleanup = () => {
      resetTransform();
      button.removeEventListener('pointerenter', onPointerEnter);
      button.removeEventListener('pointermove', onPointerMove);
      button.removeEventListener('pointerleave', onPointerLeave);
      button.removeEventListener('blur', onBlur);
      pointerMq?.removeEventListener?.('change', onMediaChange);
      motionMq?.removeEventListener?.('change', onMediaChange);
      delete button._oxMagneticCleanup;
    };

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
    root.querySelectorAll('[data-ox-magnetic]').forEach((el) => {
      attachMagneticButton(el);
    });
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => enhanceAllMagneticButtons());
    } else {
      enhanceAllMagneticButtons();
    }
  }

  if (typeof window !== 'undefined') {
    window.OxMagneticButton = {
      attach: attachMagneticButton,
      enhanceAll: enhanceAllMagneticButtons,
      computeMagneticOffsets,
    };
  }
})();
