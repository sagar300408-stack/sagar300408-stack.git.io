class OxNavbar extends HTMLElement {
  connectedCallback() {
    // Basic active state detection based on path
    const path = window.location.pathname;
    const isHome = path === '/' || path === '/index.html' || path === '/home' || path === '/home/';
    const isServices = path.includes('/services');
    const isCaseStudies = path.includes('/case-studies');
    const isInsights = path.includes('/insights');
    const isAbout = path.includes('/about');
    const isContact = path.includes('/contact');

    // Only inject HTML if not already statically rendered
    if (!this.querySelector('#navbar')) {
      this.innerHTML = `
        <nav class="navbar scrolled" id="navbar" role="navigation" aria-label="Main navigation">
          <div class="container">
            <a href="/" class="nav-logo" id="nav-logo-link">
              <img decoding="async" src="/logo.png" alt="ORIGINYX Logo" class="logo-img" width="32" height="32">
              <img decoding="async" src="/brand.png" alt="ORIGINYX" class="brand-img" width="100" height="24">
            </a>

            <div class="nav-links" id="nav-links">
              <a href="/" class="${isHome ? 'active' : ''}">Home</a>
              <a href="/services/" class="${isServices ? 'active' : ''}">Services</a>
              <a href="/case-studies/" class="${isCaseStudies ? 'active' : ''}">Case Studies</a>
              <a href="/insights/" class="${isInsights ? 'active' : ''}">Insights</a>
              <a href="/about/" class="${isAbout ? 'active' : ''}">About</a>
              <a href="/contact/" class="${isContact ? 'active' : ''}">Contact</a>
              
              <a href="https://app.originyx.in" class="nav-dashboard-btn" id="nav-dashboard-btn">Dashboard</a>
              <button class="nav-cta" id="nav-sign-in-btn">Sign In</button>
              <div class="nav-profile-dropdown hidden" id="nav-profile-dropdown">
                <button class="nav-profile-trigger" id="nav-profile-trigger">
                  <span id="nav-profile-name">Account</span> <span class="arrow">▼</span>
                </button>
                <div class="dropdown-menu">
                  <a href="https://app.originyx.in/dashboard" class="dropdown-item" id="dropdown-client-portal" style="display: block; text-decoration: none; text-align: left; color: inherit;">Dashboard</a>
                  <button class="dropdown-item" id="dropdown-start-project">Start a Project</button>
                  <button class="dropdown-item" id="dropdown-sign-out">Sign Out</button>
                </div>
              </div>
            </div>

            <button class="nav-toggle" id="nav-toggle" type="button" aria-label="Toggle navigation menu">
              <span></span><span></span><span></span>
            </button>
          </div>
        </nav>
      `;
    }

    // Ensure Dashboard button exists in all situations
    const navLinks = this.querySelector('#nav-links');
    if (navLinks && !navLinks.querySelector('#nav-dashboard-btn')) {
      const signInBtn = navLinks.querySelector('#nav-sign-in-btn');
      const dashBtn = document.createElement('a');
      dashBtn.href = 'https://app.originyx.in';
      dashBtn.className = 'nav-dashboard-btn';
      dashBtn.id = 'nav-dashboard-btn';
      dashBtn.textContent = 'Dashboard';
      if (signInBtn) {
        navLinks.insertBefore(dashBtn, signInBtn);
      } else {
        navLinks.appendChild(dashBtn);
      }
    }

    // Re-bind navbar interactions since elements were freshly injected
    this.bindEvents();

    if (typeof window !== 'undefined') {
      window.OxGlidingNavTabs?.enhanceAll?.(this);
      window.OxMagneticButton?.enhanceAll?.(this);
    }
  }

  bindEvents() {
    const navToggle = this.querySelector('#nav-toggle');
    const navLinks = this.querySelector('#nav-links');

    const closeMobileNav = () => {
      navToggle?.classList.remove('active');
      navLinks?.classList.remove('open');
      document.body.style.overflow = '';
    };

    navToggle?.addEventListener('click', (event) => {
      event.stopPropagation();
      const isOpen = navLinks?.classList.contains('open');
      if (isOpen) {
        closeMobileNav();
      } else {
        navToggle.classList.add('active');
        navLinks?.classList.add('open');
        document.body.style.overflow = 'hidden';
      }
    });

    navLinks?.addEventListener('click', (event) => {
      if (event.target instanceof Element && event.target.closest('a')) {
        closeMobileNav();
      }
    });

    // If originyxAuth is already loaded, we dispatch an event to force it to re-bind the UI
    if (window.originyxAuth && window.originyxAuth.configured) {
      window.originyxAuth.dispatchStateChange();
    }
  }
}

customElements.define('ox-navbar', OxNavbar);
