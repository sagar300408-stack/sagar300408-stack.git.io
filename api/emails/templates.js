/**
 * ORIGINYX — Shared Email Template System
 * =========================================
 * Provides HTML and plain-text email templates for all transactional emails.
 * All templates use inline CSS for maximum email-client compatibility.
 * Brand colours:
 *   Primary dark green : #244235
 *   Accent green       : #3a6b54
 *   Light green        : #e8f1ec
 *   Text dark          : #1c1c1c
 *   Text muted         : #6b7280
 *   White              : #ffffff
 *   Background         : #f4f7f5
 */

// ---------------------------------------------------------------------------
// Shared design tokens (email-safe, inline CSS values)
// ---------------------------------------------------------------------------
const T = {
  primaryDark: '#244235',
  primaryMid:  '#3a6b54',
  primaryLight:'#e8f1ec',
  accentGold:  '#c9a84c',
  textDark:    '#1c1c1c',
  textMid:     '#374151',
  textMuted:   '#6b7280',
  white:       '#ffffff',
  bg:          '#f4f7f5',
  border:      '#e2e8f0',
  danger:      '#dc2626',
  success:     '#16a34a',
};

// ---------------------------------------------------------------------------
// Shared logo block (uses hosted PNG; works in all email clients)
// ---------------------------------------------------------------------------
function logoBlock() {
  return `
    <div style="text-align:center; padding:0 0 8px 0;">
      <img src="https://originyx.in/logo.png"
           alt="Originyx"
           width="36"
           height="36"
           style="display:inline-block; border:0; line-height:36px; vertical-align:middle;"
      />
      <img src="https://originyx.in/brand.png"
           alt="Originyx"
           height="20"
           style="display:inline-block; border:0; vertical-align:middle; margin-left:8px; margin-top:8px;"
      />
    </div>`;
}

// ---------------------------------------------------------------------------
// Shared footer
// ---------------------------------------------------------------------------
function footerBlock() {
  const year = new Date().getFullYear();
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%"
           style="border-top:1px solid ${T.border}; margin-top:32px;">
      <tr>
        <td style="padding:24px 32px; text-align:center;">
          ${logoBlock()}
          <p style="font-family:Arial,sans-serif; font-size:12px; color:${T.textMuted};
                     line-height:1.6; margin:12px 0 6px 0;">
            &copy; ${year} Originyx. All rights reserved.
          </p>
          <p style="font-family:Arial,sans-serif; font-size:11px; color:${T.textMuted};
                     line-height:1.6; margin:0 0 8px 0;">
            AI Workflow Automation &amp; Business Systems Architecture
          </p>
          <p style="font-family:Arial,sans-serif; font-size:11px; color:${T.textMuted};
                     margin:0; line-height:1.6;">
            <a href="https://originyx.in" style="color:${T.primaryMid}; text-decoration:none;">originyx.in</a>
            &nbsp;&middot;&nbsp;
            <a href="https://originyx.in/privacy-policy/" style="color:${T.primaryMid}; text-decoration:none;">Privacy Policy</a>
            &nbsp;&middot;&nbsp;
            <a href="https://originyx.in/terms-and-conditions/" style="color:${T.primaryMid}; text-decoration:none;">Terms</a>
          </p>
          <p style="font-family:Arial,sans-serif; font-size:10px; color:${T.textMuted};
                     margin:12px 0 0 0; line-height:1.6;">
            You received this email because it relates to your Originyx account.
            This is an automated message &mdash; please do not reply directly to this email.
          </p>
        </td>
      </tr>
    </table>`;
}

// ---------------------------------------------------------------------------
// Wrapper — applies consistent outer chrome around any email body content
// ---------------------------------------------------------------------------
function emailWrapper(headerBg, headerContent, bodyContent) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="color-scheme" content="light">
  <meta name="supported-color-schemes" content="light">
  <title>Originyx</title>
  <!--[if mso]>
  <noscript>
    <xml><o:OfficeDocumentSettings>
      <o:PixelsPerInch>96</o:PixelsPerInch>
    </o:OfficeDocumentSettings></xml>
  </noscript>
  <![endif]-->
  <style>
    @media only screen and (max-width:600px) {
      .email-wrapper { width:100% !important; }
      .email-body { padding:24px 20px !important; }
      .email-header { padding:28px 20px !important; }
    }
  </style>
</head>
<body style="margin:0; padding:0; background-color:${T.bg}; -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%;">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%"
         style="background-color:${T.bg}; min-height:100vh;">
    <tr>
      <td align="center" style="padding:40px 20px;">
        <!-- Email wrapper -->
        <table role="presentation" cellpadding="0" cellspacing="0" width="600"
               class="email-wrapper"
               style="max-width:600px; width:100%; background-color:${T.white};
                      border-radius:12px; overflow:hidden;
                      box-shadow:0 2px 16px rgba(0,0,0,0.08);">

          <!-- HEADER -->
          <tr>
            <td class="email-header"
                style="background:${headerBg}; padding:36px 32px; text-align:center;">
              ${headerContent}
            </td>
          </tr>

          <!-- BODY -->
          <tr>
            <td class="email-body" style="padding:36px 40px;">
              ${bodyContent}
            </td>
          </tr>

          <!-- FOOTER -->
          <tr>
            <td style="background-color:${T.bg}; border-radius:0 0 12px 12px;">
              ${footerBlock()}
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// CTA Button
// ---------------------------------------------------------------------------
function ctaButton(label, href) {
  return `
    <table role="presentation" cellpadding="0" cellspacing="0"
           style="margin:28px auto 8px auto;">
      <tr>
        <td style="border-radius:8px; background-color:${T.primaryDark};">
          <a href="${href}"
             target="_blank"
             rel="noopener noreferrer"
             style="display:inline-block; padding:14px 32px;
                    font-family:Arial,sans-serif; font-size:15px; font-weight:700;
                    color:${T.white}; text-decoration:none; border-radius:8px;
                    letter-spacing:0.01em; mso-padding-alt:0;
                    background-color:${T.primaryDark};">
            ${escapeHtml(label)}
          </a>
        </td>
      </tr>
    </table>`;
}

// ---------------------------------------------------------------------------
// Security notice block (small)
// ---------------------------------------------------------------------------
function securityNotice(text) {
  return `
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%"
           style="margin-top:24px; background-color:${T.primaryLight};
                  border-radius:8px; border-left:3px solid ${T.primaryMid};">
      <tr>
        <td style="padding:14px 16px;">
          <p style="font-family:Arial,sans-serif; font-size:12px; color:${T.textMid};
                     margin:0; line-height:1.6;">
            🔒 ${text}
          </p>
        </td>
      </tr>
    </table>`;
}

// ---------------------------------------------------------------------------
// Utility: safe HTML escaping for user-supplied values
// ---------------------------------------------------------------------------
function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}

// ===========================================================================
// 1. WELCOME EMAIL (Originyx Newsletter & Photography-led Architecture)
// ===========================================================================

/**
 * @param {Object} opts
 * @param {string} opts.name        - User's display name (or empty string)
 * @param {string} opts.email       - User's email address
 * @param {string} opts.provider    - 'email' | 'google' | 'microsoft'
 * @param {boolean} opts.needsVerification - (kept for signature compatibility, no verification UI)
 * @returns {{ subject: string, html: string, text: string }}
 */
function welcomeEmail({ name, email, provider = 'email', needsVerification = false }) {
  const displayName = escapeHtml(name || '');
  const cleanName = escapeHtml(name || 'there');
  const year = new Date().getFullYear();

  const accountUrl = 'https://app.originyx.in';
  const websiteUrl = 'https://www.originyx.in';
  const aboutUrl = 'https://www.originyx.in/about/';
  const supportEmail = 'support@originyx.in';

  // Reliable publicly accessible photographic asset URLs
  const heroImg = 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1120&h=620&q=85';
  const feat1Img = 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=560&h=380&q=85';
  const feat2Img = 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=560&h=380&q=85';
  const feat3Img = 'https://images.unsplash.com/photo-1454165804606-c3d57bc86b40?auto=format&fit=crop&w=560&h=380&q=85';

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <meta name="color-scheme" content="light">
  <meta name="supported-color-schemes" content="light">
  <title>Welcome to Originyx</title>
  <!--[if mso]>
  <noscript>
    <xml><o:OfficeDocumentSettings>
      <o:PixelsPerInch>96</o:PixelsPerInch>
    </o:OfficeDocumentSettings></xml>
  </noscript>
  <![endif]-->
  <style>
    :root {
      color-scheme: light only;
      supported-color-schemes: light;
    }

    html,
    body,
    .email-wrapper,
    .email-container {
      background-color: #ffffff !important;
      color: #172536 !important;
    }

    .email-section {
      background-color: #ffffff !important;
      color: #172536 !important;
    }

    .email-footer {
      background-color: #f0f7f4 !important;
      color: #172536 !important;
    }

    /* Outlook.com / OWA Dark Mode Overrides */
    [data-ogsc] html, [data-ogsc] body, [data-ogsc] .email-wrapper, [data-ogsc] .email-container, [data-ogsc] .email-section {
      background-color: #ffffff !important;
      color: #172536 !important;
    }
    [data-ogsb] html, [data-ogsb] body, [data-ogsb] .email-wrapper, [data-ogsb] .email-container, [data-ogsb] .email-section {
      background-color: #ffffff !important;
      color: #172536 !important;
    }
    [data-ogsc] .email-footer, [data-ogsb] .email-footer {
      background-color: #f0f7f4 !important;
      color: #172536 !important;
    }
    [data-ogsc] .feature-card, [data-ogsb] .feature-card {
      background-color: #f4f8f5 !important;
    }
    [data-ogsc] .btn-primary, [data-ogsb] .btn-primary {
      background-color: #244235 !important;
      color: #ffffff !important;
    }

    /* Apple Mail / WebKit Dark Mode Light-Lock */
    @media (prefers-color-scheme: dark) {
      html, body, .email-wrapper, .email-container, .email-section {
        background-color: #ffffff !important;
        color: #172536 !important;
      }
      .email-footer {
        background-color: #f0f7f4 !important;
        color: #172536 !important;
      }
      .feature-card {
        background-color: #f4f8f5 !important;
      }
      .btn-primary {
        background-color: #244235 !important;
        color: #ffffff !important;
      }
      .text-navy {
        color: #172536 !important;
      }
      .text-muted {
        color: #536479 !important;
      }
      .text-accent {
        color: #2d5a43 !important;
      }
    }

    /* Mobile Responsive Layout */
    @media only screen and (max-width:600px) {
      .email-wrapper { width:100% !important; border-radius:0 !important; }
      .email-body { padding:24px 16px !important; }
      .col-image { display:block !important; width:100% !important; max-width:100% !important; text-align:center !important; }
      .col-image img { width:100% !important; max-width:100% !important; height:auto !important; }
      .col-text { display:block !important; width:100% !important; padding:20px 18px !important; box-sizing:border-box !important; }
      .hero-h1 { font-size:24px !important; }
    }
  </style>
</head>
<body bgcolor="#ffffff" style="margin:0; padding:0; background-color:#ffffff !important; background-image:linear-gradient(#ffffff, #ffffff); -webkit-text-size-adjust:100%; -ms-text-size-adjust:100%; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; color:#172536;">
  <table role="presentation" cellpadding="0" cellspacing="0" width="100%" class="email-container" bgcolor="#ffffff" style="background-color:#ffffff !important; background-image:linear-gradient(#ffffff, #ffffff); min-height:100vh;">
    <tr>
      <td align="center" bgcolor="#ffffff" style="padding:36px 12px 48px 12px; background-color:#ffffff !important;">

        <!-- NEWSLETTER CONTAINER -->
        <table role="presentation" cellpadding="0" cellspacing="0" width="580" class="email-wrapper" bgcolor="#ffffff"
               style="max-width:580px; width:100%; background-color:#ffffff !important; background-image:linear-gradient(#ffffff, #ffffff); border:1px solid #e2ebe5; border-radius:8px; overflow:hidden;">

          <!-- HEADER -->
          <tr>
            <td align="center" class="email-section" bgcolor="#ffffff" style="padding:40px 24px 24px 24px; background-color:#ffffff !important; text-align:center;">
              <a href="${websiteUrl}" target="_blank" rel="noopener noreferrer" style="text-decoration:none; display:inline-block;">
                <img src="https://originyx.in/logo.png"
                     alt="Originyx"
                     width="44"
                     height="45"
                     style="display:block; margin:0 auto; width:44px; height:45px; border:0; outline:none;" />
              </a>
            </td>
          </tr>

          <!-- HERO SECTION -->
          <tr>
            <td class="email-body email-section" bgcolor="#ffffff" style="padding:0 36px 36px 36px; background-color:#ffffff !important; text-align:center;">
              ${displayName ? `<p class="text-accent" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; font-size:12px; font-weight:600; color:#2d5a43 !important; letter-spacing:0.08em; text-transform:uppercase; margin:0 0 10px 0; text-align:center;">Hello, ${displayName}</p>` : ''}
              <h1 class="hero-h1 text-navy" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:28px; font-weight:600; color:#172536 !important; letter-spacing:-0.02em; line-height:1.25; margin:0 0 14px 0; text-align:center;">
                Welcome to Originyx
              </h1>
              <p class="text-muted" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; font-size:15px; font-weight:400; color:#536479 !important; line-height:1.6; margin:0 auto 28px auto; max-width:470px; text-align:center;">
                A platform to turn operational challenges into intelligent, scalable systems for your business.
              </p>

              <!-- HERO PRIMARY BUTTON -->
              <table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:0 auto 36px auto;">
                <tr>
                  <td align="center" bgcolor="#244235" style="border-radius:4px; background-color:#244235 !important; background-image:linear-gradient(#244235, #244235);">
                    <a href="${accountUrl}"
                       target="_blank"
                       rel="noopener noreferrer"
                       class="btn-primary"
                       style="display:inline-block; padding:13px 30px; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; font-size:14px; font-weight:500; color:#ffffff !important; text-decoration:none; border-radius:4px; background-color:#244235 !important; letter-spacing:0.02em;">
                      Explore Your Account &rarr;
                    </a>
                  </td>
                </tr>
              </table>

              <!-- ARCHITECTURAL PHOTOGRAPH -->
              <table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="margin:0;">
                <tr>
                  <td align="center" style="padding:0; line-height:0;">
                    <img src="${heroImg}"
                         alt="Modern architecture representing structural systems and business scale"
                         width="508"
                         style="width:100%; max-width:508px; height:auto; display:block; border-radius:6px; border:0;" />
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- FEATURE SECTION -->
          <tr>
            <td class="email-body email-section" bgcolor="#ffffff" style="padding:0 36px 36px 36px; background-color:#ffffff !important;">

              <!-- SECTION HEADING -->
              <h2 class="text-navy" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif; font-size:21px; font-weight:600; color:#172536 !important; margin:12px 0 28px 0; text-align:center; letter-spacing:-0.01em;">
                What you can do with Originyx
              </h2>

              <!-- 01. INTELLIGENT AUTOMATION (IMAGE LEFT, TEXT RIGHT) -->
              <table role="presentation" cellpadding="0" cellspacing="0" width="100%" class="feature-card" bgcolor="#f4f8f5"
                     style="margin:0 0 20px 0; background-color:#f4f8f5 !important; background-image:linear-gradient(#f4f8f5, #f4f8f5); border-radius:8px; border:1px solid #e2ebe5; overflow:hidden;">
                <tr>
                  <td class="col-image" width="220" valign="middle" style="padding:0; width:220px; line-height:0;">
                    <img src="${feat1Img}"
                         alt="Laptop displaying workflow automation interface"
                         width="220"
                         height="150"
                         style="width:100%; max-width:220px; height:auto; display:block; border:0;" />
                  </td>
                  <td class="col-text" valign="middle" style="padding:22px 24px;">
                    <p class="text-accent" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; font-size:11px; font-weight:600; letter-spacing:0.1em; color:#2d5a43 !important; margin:0 0 4px 0; text-transform:uppercase;">
                      01
                    </p>
                    <h3 class="text-navy" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; font-size:16px; font-weight:600; color:#172536 !important; margin:0 0 8px 0; line-height:1.3;">
                      Intelligent Automation
                    </h3>
                    <p class="text-muted" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; font-size:13.5px; font-weight:400; color:#536479 !important; line-height:1.55; margin:0;">
                      Build workflow automation systems to reduce repetitive work and improve execution.
                    </p>
                  </td>
                </tr>
              </table>

              <!-- 02. BUSINESS SYSTEMS (TEXT LEFT, IMAGE RIGHT) -->
              <table role="presentation" cellpadding="0" cellspacing="0" width="100%" class="feature-card" bgcolor="#f4f8f5"
                     style="margin:0 0 20px 0; background-color:#f4f8f5 !important; background-image:linear-gradient(#f4f8f5, #f4f8f5); border-radius:8px; border:1px solid #e2ebe5; overflow:hidden;">
                <tr>
                  <td class="col-text" valign="middle" style="padding:22px 24px;">
                    <p class="text-accent" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; font-size:11px; font-weight:600; letter-spacing:0.1em; color:#2d5a43 !important; margin:0 0 4px 0; text-transform:uppercase;">
                      02
                    </p>
                    <h3 class="text-navy" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; font-size:16px; font-weight:600; color:#172536 !important; margin:0 0 8px 0; line-height:1.3;">
                      Business Systems
                    </h3>
                    <p class="text-muted" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; font-size:13.5px; font-weight:400; color:#536479 !important; line-height:1.55; margin:0;">
                      Implement solutions around operational requirements, process efficiency, and business workflows.
                    </p>
                  </td>
                  <td class="col-image" width="220" valign="middle" style="padding:0; width:220px; line-height:0;">
                    <img src="${feat2Img}"
                         alt="Modern professional office and meeting room"
                         width="220"
                         height="150"
                         style="width:100%; max-width:220px; height:auto; display:block; border:0;" />
                  </td>
                </tr>
              </table>

              <!-- 03. PROJECT CONSULTATION (IMAGE LEFT, TEXT RIGHT) -->
              <table role="presentation" cellpadding="0" cellspacing="0" width="100%" class="feature-card" bgcolor="#f4f8f5"
                     style="margin:0; background-color:#f4f8f5 !important; background-image:linear-gradient(#f4f8f5, #f4f8f5); border-radius:8px; border:1px solid #e2ebe5; overflow:hidden;">
                <tr>
                  <td class="col-image" width="220" valign="middle" style="padding:0; width:220px; line-height:0;">
                    <img src="${feat3Img}"
                         alt="Professional reviewing business architecture and project consultation"
                         width="220"
                         height="150"
                         style="width:100%; max-width:220px; height:auto; display:block; border:0;" />
                  </td>
                  <td class="col-text" valign="middle" style="padding:22px 24px;">
                    <p class="text-accent" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; font-size:11px; font-weight:600; letter-spacing:0.1em; color:#2d5a43 !important; margin:0 0 4px 0; text-transform:uppercase;">
                      03
                    </p>
                    <h3 class="text-navy" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; font-size:16px; font-weight:600; color:#172536 !important; margin:0 0 8px 0; line-height:1.3;">
                      Project Consultation
                    </h3>
                    <p class="text-muted" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; font-size:13.5px; font-weight:400; color:#536479 !important; line-height:1.55; margin:0;">
                      Share your operational challenges, workflow requirements, and expected outcomes for architectural review.
                    </p>
                  </td>
                </tr>
              </table>

            </td>
          </tr>

          <!-- CLOSING SECTION -->
          <tr>
            <td class="email-body email-section" bgcolor="#ffffff" style="padding:0 36px 36px 36px; background-color:#ffffff !important;">
              <table role="presentation" cellpadding="0" cellspacing="0" width="100%" class="feature-card" bgcolor="#f4f8f5"
                     style="background-color:#f4f8f5 !important; background-image:linear-gradient(#f4f8f5, #f4f8f5); border-radius:8px; border:1px solid #e2ebe5; text-align:center;">
                <tr>
                  <td align="center" style="padding:32px 24px;">
                    <p class="text-muted" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; font-size:14.5px; font-weight:400; color:#536479 !important; line-height:1.6; margin:0 auto 24px auto; max-width:440px; text-align:center;">
                      We're glad to have you with us. Explore the platform, resources, and engagement channels to get started.
                    </p>
                    <table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:0 auto;">
                      <tr>
                        <td align="center" bgcolor="#244235" style="border-radius:4px; background-color:#244235 !important; background-image:linear-gradient(#244235, #244235);">
                          <a href="${websiteUrl}"
                             target="_blank"
                             rel="noopener noreferrer"
                             class="btn-primary"
                             style="display:inline-block; padding:12px 28px; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; font-size:14px; font-weight:500; color:#ffffff !important; text-decoration:none; border-radius:4px; background-color:#244235 !important; letter-spacing:0.02em;">
                            Explore Originyx &rarr;
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- FOOTER -->
          <tr>
            <td class="email-footer" bgcolor="#f0f7f4" style="padding:36px 24px 36px 24px; background-color:#f0f7f4 !important; background-image:linear-gradient(#f0f7f4, #f0f7f4); color:#172536 !important; border-top:1px solid #e2ebe5; text-align:center;">
              <!-- Centered logo maintaining exact proportions -->
              <table role="presentation" cellpadding="0" cellspacing="0" align="center" style="margin:0 auto 14px auto;">
                <tr>
                  <td align="center">
                    <a href="${websiteUrl}" target="_blank" rel="noopener noreferrer" style="text-decoration:none; display:inline-block;">
                      <img src="https://originyx.in/logo.png"
                           alt="Originyx"
                           width="38"
                           height="39"
                           style="display:block; margin:0 auto; width:38px; height:39px; border:0; outline:none;" />
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Brand description -->
              <p class="text-navy" style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; font-size:12px; font-weight:500; color:#172536 !important; margin:0 0 12px 0; line-height:1.5;">
                AI Workflow Automation &amp; Business Systems Architecture
              </p>

              <!-- Footer navigation links -->
              <p style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; font-size:12px; margin:0 0 16px 0; line-height:1.5;">
                <a href="${aboutUrl}" style="color:#2d5a43 !important; text-decoration:none; font-weight:500;">About</a>
                <span style="color:#cbd5e1; margin:0 8px;">&middot;</span>
                <a href="mailto:${supportEmail}" style="color:#2d5a43 !important; text-decoration:none; font-weight:500;">Support</a>
                <span style="color:#cbd5e1; margin:0 8px;">&middot;</span>
                <a href="${websiteUrl}" style="color:#2d5a43 !important; text-decoration:none; font-weight:500;">Visit Website</a>
              </p>

              <!-- Automated notification disclaimer -->
              <p style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; font-size:11px; color:#536479 !important; margin:0; line-height:1.5;">
                This is an automated account notification from Originyx. Please do not reply directly to this email.
              </p>
            </td>
          </tr>

        </table>

      </td>
    </tr>
  </table>
</body>
</html>`;

  const text = `Hi ${cleanName},

Welcome to Originyx
A platform to turn operational challenges into intelligent, scalable systems for your business.

Explore Your Account: ${accountUrl}

What you can do with Originyx:

01. Intelligent Automation
Build workflow automation systems to reduce repetitive work and improve execution.

02. Business Systems
Implement solutions around operational requirements, process efficiency, and business workflows.

03. Project Consultation
Share your operational challenges, workflow requirements, and expected outcomes for architectural review.

We're glad to have you with us. Explore the platform, resources, and engagement channels to get started.

Explore Originyx: ${websiteUrl}

—
ORIGINYX
AI Workflow Automation & Business Systems Architecture
About: ${aboutUrl}
Support: ${supportEmail}
Visit Website: ${websiteUrl}

This is an automated account notification from Originyx. Please do not reply directly to this email.`;

  return {
    subject: 'Welcome to Originyx | Your Account Is Ready',
    html,
    text,
  };
}

// ===========================================================================
// 2. ACCOUNT VERIFICATION EMAIL
// ===========================================================================

/**
 * @param {Object} opts
 * @param {string} opts.name           - User's display name
 * @param {string} opts.verificationUrl - The Supabase verification URL with token
 * @returns {{ subject: string, html: string, text: string }}
 */
function verificationEmail({ name, verificationUrl }) {
  const displayName = escapeHtml(name || 'there');
  const safeUrl = verificationUrl || '#';

  const headerContent = `
    ${logoBlock()}
    <div style="display:inline-block; background:rgba(255,255,255,0.15); border-radius:50%;
                width:60px; height:60px; line-height:60px; text-align:center;
                margin:16px auto 0 auto; font-size:28px;">
      &#x2709;
    </div>
    <h1 style="font-family:Georgia,serif; font-size:26px; font-weight:700;
               color:${T.white}; margin:16px 0 6px 0; line-height:1.2;">
      Verify Your Account
    </h1>
    <p style="font-family:Arial,sans-serif; font-size:14px; color:rgba(255,255,255,0.85);
               margin:0; line-height:1.5;">
      One click and you're in.
    </p>`;

  const bodyContent = `
    <p style="font-family:Arial,sans-serif; font-size:16px; color:${T.textDark};
               font-weight:600; margin:0 0 16px 0;">
      Hi ${displayName},
    </p>
    <p style="font-family:Arial,sans-serif; font-size:14px; color:${T.textMid};
               margin:0 0 16px 0; line-height:1.7;">
      Thank you for creating your Originyx account. To complete registration and activate
      your account, please verify your email address by clicking the button below.
    </p>
    <p style="font-family:Arial,sans-serif; font-size:14px; color:${T.textMid};
               margin:0 0 20px 0; line-height:1.7;">
      This verification step ensures the security of your account and confirms
      that you have access to this email address.
    </p>

    ${ctaButton('Verify My Account', safeUrl)}

    <!-- Expiry info -->
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%"
           style="margin:24px 0 0 0; background-color:${T.bg}; border-radius:8px;">
      <tr>
        <td style="padding:16px 20px;">
          <p style="font-family:Arial,sans-serif; font-size:13px; color:${T.textMid};
                     margin:0; line-height:1.6;">
            &#x23F0;&nbsp;<strong>Link expiration:</strong> This verification link will expire
            within <strong>24 hours</strong>. If it expires, you can request a new one by
            attempting to sign in and following the prompts.
          </p>
        </td>
      </tr>
    </table>

    <!-- Fallback link -->
    <p style="font-family:Arial,sans-serif; font-size:12px; color:${T.textMuted};
               margin:20px 0 0 0; line-height:1.7;">
      <strong>Button not working?</strong> Copy and paste the link below into your browser:
    </p>
    <p style="font-family:Arial,sans-serif; font-size:11px; color:${T.primaryMid};
               margin:6px 0 0 0; word-break:break-all; line-height:1.6;">
      <a href="${safeUrl}" style="color:${T.primaryMid}; text-decoration:underline;">${safeUrl}</a>
    </p>

    ${securityNotice(`If you did not create an Originyx account, please ignore this email. The link will expire automatically and no account will be activated without verification.`)}`;

  const headerGradient = `linear-gradient(135deg, #1a3a2a 0%, ${T.primaryMid} 60%, #4a8a6a 100%)`;

  const html = emailWrapper(headerGradient, headerContent, bodyContent);

  const text = `Verify Your Originyx Account

Hi ${name || 'there'},

Thank you for registering with Originyx. Please verify your email address to activate your account.

Click the link below to verify your email:
${safeUrl}

This link will expire in 24 hours. If it expires, sign in again to request a new verification email.

Security notice: If you did not create an Originyx account, please ignore this email.

—
© ${new Date().getFullYear()} Originyx | originyx.in`;

  return {
    subject: 'Verify Your Originyx Account',
    html,
    text,
  };
}

// ===========================================================================
// 3. LOGOUT NOTIFICATION & FEEDBACK EMAIL
// ===========================================================================

/**
 * @param {Object} opts
 * @param {string} opts.name       - User's display name
 * @param {string} opts.email      - User's email address
 * @param {string} opts.logoutTime - ISO timestamp of logout event
 * @returns {{ subject: string, html: string, text: string }}
 */
function logoutEmail({ name, email, logoutTime }) {
  const displayName = escapeHtml(name || 'there');
  const feedbackUrl = 'https://originyx.in/contact/';

  // Format date/time in IST
  let formattedTime = 'just now';
  try {
    if (logoutTime) {
      formattedTime = new Date(logoutTime).toLocaleString('en-IN', {
        timeZone: 'Asia/Kolkata',
        dateStyle: 'medium',
        timeStyle: 'short',
      }) + ' IST';
    }
  } catch (_) { /* use default */ }

  const headerContent = `
    ${logoBlock()}
    <div style="display:inline-block; background:rgba(255,255,255,0.15); border-radius:50%;
                width:60px; height:60px; line-height:60px; text-align:center;
                margin:16px auto 0 auto; font-size:28px;">
      &#x1F510;
    </div>
    <h1 style="font-family:Georgia,serif; font-size:26px; font-weight:700;
               color:${T.white}; margin:16px 0 6px 0; line-height:1.2;">
      You've Been Logged Out
    </h1>
    <p style="font-family:Arial,sans-serif; font-size:14px; color:rgba(255,255,255,0.85);
               margin:0; line-height:1.5;">
      Your Originyx session has ended securely.
    </p>`;

  const bodyContent = `
    <p style="font-family:Arial,sans-serif; font-size:16px; color:${T.textDark};
               font-weight:600; margin:0 0 16px 0;">
      Hi ${displayName},
    </p>
    <p style="font-family:Arial,sans-serif; font-size:14px; color:${T.textMid};
               margin:0 0 16px 0; line-height:1.7;">
      Your Originyx session has ended successfully.
      Thank you for using Originyx. We hope your experience has been useful.
    </p>

    <!-- Session summary -->
    <table role="presentation" cellpadding="0" cellspacing="0" width="100%"
           style="margin:0 0 24px 0; background-color:${T.bg}; border-radius:8px;">
      <tr>
        <td style="padding:20px 24px;">
          <p style="font-family:Arial,sans-serif; font-size:12px; font-weight:700;
                     letter-spacing:0.08em; text-transform:uppercase; color:${T.primaryMid};
                     margin:0 0 12px 0;">
            Session Summary
          </p>
          <table role="presentation" cellpadding="0" cellspacing="0" width="100%">
            <tr>
              <td style="padding:5px 0; font-family:Arial,sans-serif; font-size:13px; color:${T.textMuted}; width:40%;">
                Status
              </td>
              <td style="padding:5px 0; font-family:Arial,sans-serif; font-size:13px; color:${T.textDark}; font-weight:600;">
                &#x2714; Signed out successfully
              </td>
            </tr>
            <tr>
              <td style="padding:5px 0; font-family:Arial,sans-serif; font-size:13px; color:${T.textMuted};">
                Time
              </td>
              <td style="padding:5px 0; font-family:Arial,sans-serif; font-size:13px; color:${T.textDark}; font-weight:600;">
                ${escapeHtml(formattedTime)}
              </td>
            </tr>
            <tr>
              <td style="padding:5px 0; font-family:Arial,sans-serif; font-size:13px; color:${T.textMuted};">
                Account
              </td>
              <td style="padding:5px 0; font-family:Arial,sans-serif; font-size:13px; color:${T.textDark};">
                ${escapeHtml(email || '')}
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>

    <!-- Feedback ask -->
    <p style="font-family:Arial,sans-serif; font-size:14px; color:${T.textMid};
               margin:0 0 20px 0; line-height:1.7;">
      We would appreciate a few moments of your time to understand how we can improve
      Originyx for you and your team.
    </p>

    ${ctaButton('Share Your Feedback', feedbackUrl)}

    <p style="font-family:Arial,sans-serif; font-size:12px; color:${T.textMuted};
               text-align:center; margin:12px 0 0 0; line-height:1.6;">
      If the button above doesn't work:<br>
      <a href="${feedbackUrl}" style="color:${T.primaryMid}; word-break:break-all;">${feedbackUrl}</a>
    </p>

    ${securityNotice(`If you did not initiate this logout, please sign back in immediately and change your password. Contact us at <a href="mailto:info@originyx.in" style="color:${T.primaryMid};">info@originyx.in</a> if you need assistance.`)}`;

  const headerGradient = `linear-gradient(135deg, #1a3a2a 0%, ${T.primaryDark} 50%, ${T.primaryMid} 100%)`;

  const html = emailWrapper(headerGradient, headerContent, bodyContent);

  const text = `You've Been Logged Out of Originyx

Hi ${name || 'there'},

Your Originyx session has ended successfully.
Thank you for using Originyx. We hope your experience has been useful.

Session Summary:
  Status  : Signed out successfully
  Time    : ${formattedTime}
  Account : ${email || ''}

We would appreciate a few moments of your time to understand how we can improve.
Share your feedback: ${feedbackUrl}

Security: If you did not initiate this logout, please sign back in and change your password.

—
© ${new Date().getFullYear()} Originyx | originyx.in`;

  return {
    subject: "You've been Logged Out of Originyx",
    html,
    text,
  };
}

// ---------------------------------------------------------------------------
// Exports
// ---------------------------------------------------------------------------
export { welcomeEmail, verificationEmail, logoutEmail, escapeHtml };
