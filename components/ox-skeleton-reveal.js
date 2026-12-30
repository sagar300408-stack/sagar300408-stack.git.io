/**
 * ORIGINYX PHASE 1 — SkeletonReveal Web Component
 * Synchronized shimmer sweep and directional clip-path wipe reveal over ~400ms.
 * Automatically removes skeleton after completion, avoids layout shifts,
 * handles error/empty states cleanly, and falls back to opacity cross-fade under
 * prefers-reduced-motion: reduce.
 */
(function () {
  'use strict';

  class OxSkeletonReveal extends HTMLElement {
    static get observedAttributes() {
      return ['loading', 'has-error', 'is-empty', 'duration', 'aria-label'];
    }

    constructor() {
      super();
      this._initialized = false;
      this._contentEl = null;
      this._skeletonTemplateNodes = null;
      this._layerEl = null;
      this._phase = 'idle';
      this._prevEffectiveLoading = false;
      this._cleanupTimer = null;
    }

    get loading() {
      return this.hasAttribute('loading');
    }

    set loading(value) {
      if (value) {
        this.setAttribute('loading', '');
      } else {
        this.removeAttribute('loading');
      }
    }

    get hasError() {
      return this.hasAttribute('has-error');
    }

    set hasError(value) {
      if (value) {
        this.setAttribute('has-error', '');
      } else {
        this.removeAttribute('has-error');
      }
    }

    get isEmpty() {
      return this.hasAttribute('is-empty');
    }

    set isEmpty(value) {
      if (value) {
        this.setAttribute('is-empty', '');
      } else {
        this.removeAttribute('is-empty');
      }
    }

    connectedCallback() {
      if (!this._initialized) {
        this._initialized = true;
        this._setupDom();
      }
      this._syncState({ isInitial: true });
    }

    disconnectedCallback() {
      this._clearTimer();
    }

    attributeChangedCallback() {
      if (this._initialized) {
        this._syncState({ isInitial: false });
      }
    }

    _setupDom() {
      const contentWrapper = document.createElement('div');
      contentWrapper.className = 'ox-skeleton-reveal__content';

      const skeletonNodes = [];
      const childNodes = Array.from(this.childNodes);

      childNodes.forEach((node) => {
        if (
          node.nodeType === Node.ELEMENT_NODE &&
          node.getAttribute('slot') === 'skeleton'
        ) {
          node.removeAttribute('slot');
          skeletonNodes.push(node);
        } else {
          contentWrapper.appendChild(node);
        }
      });

      this._skeletonTemplateNodes = skeletonNodes;

      const root = document.createElement('div');
      root.className = 'ox-skeleton-reveal';
      root.appendChild(contentWrapper);

      this.innerHTML = '';
      this.appendChild(root);

      this._rootEl = root;
      this._contentEl = contentWrapper;
    }

    _clearTimer() {
      if (this._cleanupTimer !== null) {
        clearTimeout(this._cleanupTimer);
        this._cleanupTimer = null;
      }
    }

    _getDurationMs() {
      const raw = Number(this.getAttribute('duration'));
      return Number.isFinite(raw) && raw > 0 ? raw : 400;
    }

    _createSkeletonLayer() {
      if (this._layerEl) return this._layerEl;

      const layer = document.createElement('div');
      layer.className = 'ox-skeleton-reveal__layer';
      if (this.hasAttribute('seamless')) {
        layer.classList.add('ox-skeleton-reveal__layer--seamless');
      }
      layer.setAttribute('role', 'status');
      layer.setAttribute(
        'aria-label',
        this.getAttribute('aria-label') || 'Loading content'
      );

      if (this._skeletonTemplateNodes && this._skeletonTemplateNodes.length > 0) {
        this._skeletonTemplateNodes.forEach((node) => {
          layer.appendChild(node.cloneNode(true));
        });
      } else {
        layer.classList.add('ox-skeleton-reveal__layer--overlay');
        const fallback = document.createElement('div');
        fallback.className = 'ox-skeleton-default';
        fallback.setAttribute('aria-hidden', 'true');
        fallback.innerHTML = `
          <div class="ox-skeleton-default__line ox-skeleton-default__line--title"></div>
          <div class="ox-skeleton-default__line ox-skeleton-default__line--wide"></div>
          <div class="ox-skeleton-default__line ox-skeleton-default__line--mid"></div>
        `;
        layer.appendChild(fallback);
      }

      const shimmer = document.createElement('div');
      shimmer.className = 'ox-skeleton-reveal__shimmer';
      shimmer.setAttribute('aria-hidden', 'true');
      layer.appendChild(shimmer);

      layer.addEventListener('animationend', (event) => {
        if (event.target !== layer) return;
        if (this._phase === 'revealing') {
          this._finishReveal();
        }
      });

      this._layerEl = layer;
      this._rootEl.appendChild(layer);
      return layer;
    }

    _removeSkeletonLayer() {
      if (this._layerEl) {
        this._layerEl.remove();
        this._layerEl = null;
      }
    }

    _finishReveal() {
      this._clearTimer();
      this._phase = 'revealed';
      this._rootEl.setAttribute('data-state', 'revealed');
      this._removeSkeletonLayer();
      if (this._contentEl) {
        this._contentEl.style.position = '';
        this._contentEl.style.inset = '';
        this._contentEl.style.visibility = '';
        this._contentEl.style.pointerEvents = '';
        this._contentEl.removeAttribute('aria-hidden');
      }
      this.dispatchEvent(new CustomEvent('ox-reveal-complete', { bubbles: true }));
    }

    _syncState({ isInitial }) {
      const blockedByState = this.hasError || this.isEmpty;
      const effectiveLoading = this.loading && !blockedByState;
      const durationMs = this._getDurationMs();

      this._rootEl.style.setProperty('--ox-duration-reveal', `${durationMs}ms`);

      if (effectiveLoading) {
        this._rootEl.setAttribute('aria-busy', 'true');
      } else {
        this._rootEl.removeAttribute('aria-busy');
      }

      const hasCustomSkeleton =
        this._skeletonTemplateNodes && this._skeletonTemplateNodes.length > 0;

      if (isInitial) {
        this._prevEffectiveLoading = effectiveLoading;
        this._phase = effectiveLoading ? 'loading' : 'idle';
      } else if (effectiveLoading !== this._prevEffectiveLoading) {
        this._prevEffectiveLoading = effectiveLoading;
        if (effectiveLoading) {
          this._phase = 'loading';
        } else if (blockedByState) {
          this._phase = 'idle';
        } else if (this._phase === 'loading') {
          this._phase = 'revealing';
        } else {
          this._phase = 'idle';
        }
      }

      this._clearTimer();
      this._rootEl.setAttribute('data-state', this._phase);

      if (this._phase === 'loading') {
        const layer = this._createSkeletonLayer();
        layer.setAttribute('role', 'status');
        layer.removeAttribute('aria-hidden');
        if (!hasCustomSkeleton) {
          layer.classList.add('ox-skeleton-reveal__layer--overlay');
        } else {
          layer.classList.remove('ox-skeleton-reveal__layer--overlay');
        }

        if (this._contentEl) {
          this._contentEl.setAttribute('aria-hidden', 'true');
          if (hasCustomSkeleton) {
            this._contentEl.style.position = 'absolute';
            this._contentEl.style.inset = '0';
            this._contentEl.style.visibility = 'hidden';
            this._contentEl.style.pointerEvents = 'none';
          }
        }
      } else if (this._phase === 'revealing') {
        const layer = this._createSkeletonLayer();
        layer.classList.add('ox-skeleton-reveal__layer--overlay');
        layer.removeAttribute('role');
        layer.setAttribute('aria-hidden', 'true');

        if (this._contentEl) {
          this._contentEl.style.position = '';
          this._contentEl.style.inset = '';
          this._contentEl.style.visibility = '';
          this._contentEl.style.pointerEvents = '';
          this._contentEl.removeAttribute('aria-hidden');
        }

        const reduced =
          typeof window !== 'undefined' &&
          typeof window.matchMedia === 'function' &&
          window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        this._cleanupTimer = setTimeout(() => {
          this._finishReveal();
        }, (reduced ? 220 : durationMs) + 60);
      } else {
        this._removeSkeletonLayer();
        if (this._contentEl) {
          this._contentEl.style.position = '';
          this._contentEl.style.inset = '';
          this._contentEl.style.visibility = '';
          this._contentEl.style.pointerEvents = '';
          this._contentEl.removeAttribute('aria-hidden');
        }
      }
    }
  }

  if (typeof customElements !== 'undefined' && !customElements.get('ox-skeleton-reveal')) {
    customElements.define('ox-skeleton-reveal', OxSkeletonReveal);
  }

  function isReducedMotion() {
    return (
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    );
  }

  /**
   * Synchronized shimmer-driven clip-path handoff for the full-viewport #loader screen.
   * Ensures exact #141417 skeleton blocks smoothly uncover real content without hard swaps.
   */
  function revealPageLoader(loaderEl, options = {}) {
    if (!loaderEl) {
      options.onComplete?.();
      return;
    }
    if (loaderEl.dataset.oxRevealing === 'done' || loaderEl.dataset.oxRevealing === 'active') {
      return;
    }
    loaderEl.dataset.oxRevealing = 'active';
    const duration = Number(options.duration) > 0 ? Number(options.duration) : 400;
    const reduced = isReducedMotion();

    loaderEl.style.setProperty('--ox-duration-reveal', `${duration}ms`);
    loaderEl.style.pointerEvents = 'none';
    document.body?.classList.remove('loading');

    // Inject full-height synchronized shimmer wave on the reveal boundary
    let beam = loaderEl.querySelector(':scope > .ox-loader-wipe-beam');
    if (!beam && !reduced) {
      beam = document.createElement('div');
      beam.className = 'ox-loader-wipe-beam';
      beam.setAttribute('aria-hidden', 'true');
      loaderEl.appendChild(beam);
    }

    loaderEl.classList.add('is-revealing');
    loaderEl.setAttribute('data-state', 'revealing');

    let finished = false;
    const finalize = () => {
      if (finished) return;
      finished = true;
      loaderEl.dataset.oxRevealing = 'done';
      loaderEl.classList.add('hidden');
      loaderEl.style.display = 'none';
      if (beam) beam.remove();
      options.onComplete?.();
    };

    setTimeout(finalize, (reduced ? 220 : duration) + 50);
  }

  /**
   * Toggle exact-geometry button skeleton loading state with synchronized reveal on completion.
   */
  function setButtonLoading(button, isLoading, duration = 400) {
    if (!button) return;
    const textEl = button.querySelector('.btn-text') || button.querySelector('.ox-magnetic-btn__inner');
    let overlay = button.querySelector('.ox-btn-skeleton');

    if (isLoading) {
      button.disabled = true;
      button.setAttribute('aria-busy', 'true');
      button.setAttribute('data-loading', 'true');
      if (!overlay) {
        overlay = document.createElement('span');
        overlay.className = 'ox-btn-skeleton';
        overlay.setAttribute('aria-hidden', 'true');
        overlay.innerHTML =
          '<span class="ox-btn-skeleton__bar"></span><span class="ox-btn-skeleton__shimmer"></span>';
        button.appendChild(overlay);
      }
      overlay.classList.remove('is-revealing', 'hidden');
      if (textEl) {
        textEl.classList.remove('ox-btn-text-revealing');
        textEl.style.opacity = '0.04';
      }
      return;
    }

    button.disabled = false;
    button.removeAttribute('aria-busy');
    button.removeAttribute('data-loading');

    if (!overlay) {
      if (textEl) textEl.style.opacity = '';
      return;
    }

    const reduced = isReducedMotion();
    if (textEl) {
      textEl.style.opacity = '1';
      textEl.classList.add('ox-btn-text-revealing');
    }
    overlay.classList.add('is-revealing');

    setTimeout(() => {
      overlay.classList.add('hidden');
      overlay.classList.remove('is-revealing');
      if (textEl) {
        textEl.classList.remove('ox-btn-text-revealing');
        textEl.style.opacity = '';
      }
    }, (reduced ? 220 : duration) + 40);
  }

  /**
   * Swap an active section/state element to another using a synchronized SkeletonReveal wipe
   * instead of a hard display toggle.
   */
  function swapWithSkeletonReveal(hideEl, showEl, duration = 400) {
    if (hideEl) {
      hideEl.style.display = 'none';
      hideEl.classList.remove('active');
    }
    if (!showEl) return;

    const preferredDisplay = showEl.dataset.displayMode || (showEl.classList.contains('modal-success-state') ? 'flex' : 'block');
    showEl.style.display = preferredDisplay;
    showEl.classList.add('active');

    let host = showEl.closest('ox-skeleton-reveal');
    if (host && host.parentElement) {
      host.loading = false;
      return;
    }

    const parent = showEl.parentElement;
    if (!parent) return;

    const reduced = isReducedMotion();
    showEl.classList.add('ox-panel-handoff');
    showEl.setAttribute('data-state', 'revealing');
    showEl.style.setProperty('--ox-duration-reveal', `${duration}ms`);

    let overlay = document.createElement('div');
    overlay.className = 'ox-panel-handoff__skeleton';
    overlay.setAttribute('aria-hidden', 'true');
    overlay.innerHTML = `
      <div class="ox-skeleton-default">
        <div class="ox-skeleton-default__line ox-skeleton-default__line--title"></div>
        <div class="ox-skeleton-default__line ox-skeleton-default__line--wide"></div>
        <div class="ox-skeleton-default__line ox-skeleton-default__line--mid"></div>
      </div>
      <div class="ox-skeleton-reveal__shimmer"></div>
    `;

    const prevPosition = showEl.style.position;
    if (getComputedStyle(showEl).position === 'static') {
      showEl.style.position = 'relative';
    }
    showEl.appendChild(overlay);

    setTimeout(() => {
      overlay.remove();
      showEl.classList.remove('ox-panel-handoff');
      showEl.removeAttribute('data-state');
      if (prevPosition) showEl.style.position = prevPosition;
      else showEl.style.removeProperty('position');
    }, (reduced ? 220 : duration) + 50);
  }

  if (typeof window !== 'undefined') {
    window.OxSkeletonReveal = {
      revealPageLoader,
      setButtonLoading,
      swapWithSkeletonReveal,
    };
  }
})();
