import fs from 'fs';

const html = fs.readFileSync('public/scratch/welcome_preview.html', 'utf8');

const checks = [
  { name: 'Logo in header', pass: html.includes('https://originyx.in/logo.png') },
  { name: 'Logo width 44 height 45 (header)', pass: html.includes('width="44"') && html.includes('height="45"') },
  { name: 'Logo width 38 height 39 (footer)', pass: html.includes('width="38"') && html.includes('height="39"') },
  { name: 'Hero Headline', pass: html.includes('Welcome to Originyx') },
  { name: 'Hero Supporting Text', pass: html.includes('A platform to turn operational challenges into intelligent, scalable systems for your business.') },
  { name: 'Primary Button: Explore Your Account →', pass: html.includes('Explore Your Account') },
  { name: 'Hero Button Link: app.originyx.in', pass: html.includes('https://app.originyx.in') },
  { name: 'Architectural Photo present', pass: html.includes('photo-1486406146926-c627a92ad1ab') },
  { name: 'Feature Section Heading', pass: html.includes('What you can do with Originyx') },
  { name: '01. Intelligent Automation', pass: html.includes('01') && html.includes('Intelligent Automation') && html.includes('Build workflow automation systems to reduce repetitive work and improve execution.') },
  { name: '02. Business Systems', pass: html.includes('02') && html.includes('Business Systems') && html.includes('Implement solutions around operational requirements, process efficiency, and business workflows.') },
  { name: '03. Project Consultation', pass: html.includes('03') && html.includes('Project Consultation') && html.includes('Share your operational challenges, workflow requirements, and expected outcomes for architectural review.') },
  { name: 'Closing Text', pass: html.includes("We're glad to have you with us. Explore the platform, resources, and engagement channels to get started.") },
  { name: 'Closing Button: Explore Originyx →', pass: html.includes('Explore Originyx') },
  { name: 'Closing Button Link: www.originyx.in', pass: html.includes('https://www.originyx.in') },
  { name: 'Footer About Link: https://www.originyx.in/about/', pass: html.includes('https://www.originyx.in/about/') },
  { name: 'Footer Support Mailto: mailto:support@originyx.in', pass: html.includes('mailto:support@originyx.in') },
  { name: 'Footer Visit Website: https://www.originyx.in', pass: html.includes('https://www.originyx.in') },
  { name: 'Brand description present', pass: html.includes('AI Workflow Automation &amp; Business Systems Architecture') },
  { name: 'Disclaimer present', pass: html.includes('This is an automated account notification from Originyx. Please do not reply directly to this email.') },
  { name: 'NO verification button', pass: !html.includes('Verify Email') && !html.includes('Verify Account') && !html.includes('verify your email') },
  // Light Mode Enforcement Requirements
  { name: 'Meta color-scheme: light', pass: html.includes('<meta name="color-scheme" content="light">') },
  { name: 'Meta supported-color-schemes: light', pass: html.includes('<meta name="supported-color-schemes" content="light">') },
  { name: 'CSS :root color-scheme light only', pass: html.includes('color-scheme: light only;') && html.includes('supported-color-schemes: light;') },
  { name: 'CSS html/body/wrapper/container #ffffff', pass: html.includes('.email-wrapper,') && html.includes('.email-container') && html.includes('background-color: #ffffff !important;') },
  { name: 'CSS .email-section #ffffff', pass: html.includes('.email-section {') && html.includes('background-color: #ffffff !important;') },
  { name: 'CSS .email-footer #f0f7f4', pass: html.includes('.email-footer {') && html.includes('background-color: #f0f7f4 !important;') },
  { name: 'Explicit bgcolor attributes on sections & body', pass: html.includes('bgcolor="#ffffff"') && html.includes('bgcolor="#f0f7f4"') && html.includes('bgcolor="#244235"') },
  { name: 'Dark navy typography #172536', pass: html.includes('#172536') },
  { name: 'Outlook dark mode overrides [data-ogsc] / [data-ogsb]', pass: html.includes('[data-ogsc]') && html.includes('[data-ogsb]') },
  { name: 'Apple Mail prefers-color-scheme light-lock', pass: html.includes('@media (prefers-color-scheme: dark)') }
];

let allPassed = true;
for (const c of checks) {
  console.log((c.pass ? 'PASS: ' : 'FAIL: ') + c.name);
  if (!c.pass) allPassed = false;
}
if (!allPassed) process.exit(1);
console.log('\nAll 31 visual, functional, and light-mode enforcement contract requirements verified successfully.');
