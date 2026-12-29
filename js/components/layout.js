import { SITE_CONFIG } from '../site-config.js';
import { getActiveLocale, setLocale, getBasePrefix } from '../i18n.js';
import { initReveal } from '../reveal.js';
import { wireFooterNewsletter } from '../pages/submissions.js';

function getCurrentPageFile() {
  const path = window.location.pathname.split('/').pop();
  return path || 'index.html';
}

function resolveAssetUrl(prefix, src = '') {
  if (!src) return '';
  if (/^(https?:\/\/|data:|blob:|\/)/i.test(src)) return src;
  return `${prefix}${src}`;
}

function buildNavItems() {
  return [
    { label: 'Home', href: 'index.html' },
    { label: 'About', href: 'about.html' },
    { label: 'Services', href: 'services.html' },
    { label: 'Projects', href: 'projects.html' },
    { label: 'Programs', href: 'events.html#programmes-section', match: 'events.html' },
    { label: 'Leadership', href: 'leadership.html' },
    { label: 'Join Us', href: 'join.html' },
    { label: 'Contact', href: 'contact.html' },
    { label: 'donate', href: 'donate.html', mobileOnly: true, isButton: true },
  ];
}

function renderNavLinks(prefix, currentPage, extraClass = '', isMobile = false) {
  return buildNavItems()
    .filter((item) => isMobile || !item.mobileOnly)
    .map((item) => {
      const targetFile = item.match || item.href.split('#')[0];
      const isActive = currentPage === targetFile;
      const activeClass = isActive ? ' is-active' : '';
      const currentAttr = isActive ? ' aria-current="page"' : '';
      const linkClass = item.isButton
        ? 'btn btn-gold btn-sm mobile-donate-btn'
        : `nav-link${extraClass}${activeClass}`;
      return `<li class="nav-item${item.isButton ? ' nav-item-donate' : ''}"><a href="${prefix}${item.href}" class="${linkClass}"${currentAttr}>${item.label}</a></li>`;
    })
    .join('');
}


function initMobileMenu(headerEl) {
  const toggleBtn = headerEl.querySelector('[data-nav-toggle]');
  const drawer = headerEl.querySelector('[data-mobile-nav]');
  if (!toggleBtn || !drawer) return;

  const setOpen = (open) => {
    toggleBtn.setAttribute('aria-expanded', String(open));
    drawer.hidden = !open;
    drawer.classList.toggle('is-open', open);
    document.body.classList.toggle('nav-open', open);
  };

  toggleBtn.addEventListener('click', () => {
    const isOpen = toggleBtn.getAttribute('aria-expanded') === 'true';
    setOpen(!isOpen);
  });

  drawer.querySelectorAll('a').forEach((link) => {
    link.addEventListener('click', () => setOpen(false));
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && toggleBtn.getAttribute('aria-expanded') === 'true') {
      setOpen(false);
      toggleBtn.focus();
    }
  });
}

export async function initLayout() {
  const prefix = getBasePrefix() || '';
  const currentPage = getCurrentPageFile();
  const annEl = document.getElementById('naos-announcement');
  const hdrEl = document.getElementById('naos-header');
  const ftrEl = document.getElementById('naos-footer');

  const logoSrc = resolveAssetUrl(prefix, SITE_CONFIG.logoUrl);

  // 1. Top announcement bar: logo on the left, social media icons on the right
  if (annEl && SITE_CONFIG.announcement?.enabled) {
    const socialHtml =
      SITE_CONFIG.socials
        ?.map((s) => {
          const iconSrc = resolveAssetUrl(prefix, s.icon);
          return `
            <a href="${s.url}" target="_blank" rel="noopener noreferrer" class="social-icon" aria-label="${s.platform}">
              <img src="${iconSrc}" alt="${s.platform}" width="16" height="16" class="social-icon-img">
            </a>
          `;
        })
        .join('') || '';

    const announcementLink = SITE_CONFIG.announcement.linkUrl
      ? `<a href="${resolveAssetUrl(prefix, SITE_CONFIG.announcement.linkUrl)}" class="announcement-link">${SITE_CONFIG.announcement.linkText || ''}</a>`
      : '';

    annEl.innerHTML = `
      <div class="announcement-bar">
        <div class="container announcement-inner">
          <div class="announcement-left">
            <a href="${prefix}index.html" class="announcement-logo" aria-label="${SITE_CONFIG.brandName} Home">
              <img src="${logoSrc}" alt="${SITE_CONFIG.brandName}" class="announcement-logo-img">
            </a>
            <span class="announcement-text">${SITE_CONFIG.announcement.text || ''}</span>
            ${announcementLink}
          </div>
          <div class="social-links">${socialHtml}</div>
        </div>
      </div>`;
  }

  const langOptions = (SITE_CONFIG.supportedLocales || [])
    .map((l) => `<option value="${l.code}">${l.label}</option>`)
    .join('');

  const cfg = window.SITE_CONFIG || (typeof SITE_CONFIG !== 'undefined' ? SITE_CONFIG : {});
  const headerLogoSrc = cfg.logoUrl ? `${prefix}${cfg.logoUrl.replace(/^\/+/, '')}` : '';
  const socialsHtml = (Array.isArray(cfg.socials) ? cfg.socials : [])
    .map((s) => {
      const iconUrl = (s.icon || '').trim();
      const resolvedIcon = iconUrl.startsWith('http') ? iconUrl : `${prefix}${iconUrl.replace(/^\/+/, '')}`;
      return `<li><a href="${s.url}" target="_blank" rel="noopener noreferrer"><img src="${resolvedIcon}" alt="${s.platform}" class="footer-social-icon" /><span>${s.platform}</span></a></li>`;
    })
    .join('');

  // 2. Main header + brand logo + nav + mobile drawer
  if (hdrEl) {
    hdrEl.innerHTML = `
      <header class="site-header">
        <div class="container header-inner">
          <a href="${prefix}index.html" class="brand-logo" aria-label="${SITE_CONFIG.brandName} Home">
            <img src="${logoSrc}" alt="${SITE_CONFIG.brandName}" class="brand-logo-img">
          </a>

          <nav class="desktop-nav" aria-label="Primary Navigation">
            <ul class="nav-list">
              ${renderNavLinks(prefix, currentPage)}
            </ul>
          </nav>

          <div class="header-actions">
            <select id="naosLangSelect" class="lang-select" aria-label="Select language">${langOptions}</select>
            <a href="${prefix}donate.html" class="btn btn-gold btn-sm">Donate</a>
            <button type="button" class="nav-toggle" data-nav-toggle aria-expanded="false" aria-controls="naosMobileNav" aria-label="Toggle navigation menu">
              <span class="nav-toggle-bars" aria-hidden="true"></span>
            </button>
          </div>
        </div>

        <nav id="naosMobileNav" class="mobile-nav" data-mobile-nav aria-label="Mobile Navigation" hidden>
          <ul class="mobile-nav-li>
            ${renderNavLinks(prefix, currentPage, ' mobile-nav-link', true)}
          </ul>
        </nav>
      </header>`;

    initMobileMenu(hdrEl);
  }
  
  // 3. Language selector
  const langSelect = document.getElementById('naosLangSelect');
  const activeLocale = getActiveLocale();
  if (langSelect) {
    langSelect.value = activeLocale;
    langSelect.addEventListener('change', async (e) => {
      await setLocale(e.target.value);
    });
  }

  // 4. Locale, footer render, newsletter, and reveals
  await setLocale(activeLocale);

  // EDIT HERE: Logo image & social links 
  const footerLogoUrl = SITE_CONFIG?.logoUrl || 'assets/images/logo-Naos.jpg';

  const footerSocials = [
    {
      platform: '',
      url: 'https://web.facebook.com/groups/2914347268896834/',
      icon: 'https://img.icons8.com/?size=100&id=p62ASPK2Kpqp&format=png&color=FFFFFF'
    },
    {
      platform: '',
      url: 'https://wa.me/2349076292400',
      icon: 'https://img.icons8.com/?size=100&id=16713&format=png&color=FFFFFF'
    },
    {
      platform: '',
      url: 'https://instagram.com/',
      icon: 'https://img.icons8.com/?size=100&id=Xy10Jcu1L2Su&format=png&color=FFFFFF'
    },
    {
      platform: '', url: "https://x.com/", icon: "https://img.icons8.com/?size=100&id=bUGbDbW2XLqs&format=png&color=000000 ",
    },
    {
      platform: 'Email',
      url: 'https://mail.google.com/mail/?view=cm&to=nationalassociationofogbarustu@gmail.com',
      icon: 'https://img.icons8.com/?size=100&id=86836&format=png&color=FFFFFF'
    }
  ];
  const socialLinksHtml = footerSocials
    .map((item) => {
      const resolvedIcon = item.icon?.startsWith('http')
        ? item.icon
        : (typeof resolveAssetUrl === 'function' ? resolveAssetUrl(item.icon, prefix) : item.icon);
      const iconTag = resolvedIcon
        ? `<img src="${resolvedIcon}" alt="${item.platform}" class="footer-social-icon" style="width:20px;height:20px;object-fit:contain;" />`
        : '';
      return `<li><a href="${item.url}" target="_blank" rel="noopener noreferrer">${iconTag}<span>${item.platform}</span></a></li>`;
    })
    .join('');
  

  if (ftrEl) {
    const resolvedLogo = typeof resolveAssetUrl === 'function'
      ? resolveAssetUrl(footerLogoUrl, prefix)
      : footerLogoUrl;

    ftrEl.innerHTML = `
      <footer class="site-footer">
        <div class="container footer-grid">
          <div>
            <div class="footer-brand">
              <img src="assets/images/logo-Naos.jpg" alt="${SITE_CONFIG.brandName}" class="footer-logo" style="width:100px; height:100px; border-radius:50%;"/>
              <h4>National Association of Ogbaru Students</h4>
            </div>
            <p style="font-size:0.9rem;">Uniting Ogbaru students across institutions and communities through academic support, leadership, welfare, and verified community initiatives.</p>
            <ul class="footer-socials">${socialLinksHtml}</ul>
          </div>
          <div>
            <h4>Explore</h4>
            <ul class="footer-links">
              <li><a href="${prefix}about.html">About NAOS</a></li>
              <li><a href="${prefix}services.html">Services</a></li>
              <li><a href="${prefix}projects.html">Projects</a></li>
              <li><a href="${prefix}programs.html">Programs</a></li>
              <li><a href="${prefix}events.html">Events & Updates</a></li>
            </ul>
          </div>
          <div>
            <h4>Get Involved</h4>
            <ul class="footer-links">
              <li><a href="${prefix}leadership.html">Leadership</a></li>
              <li><a href="${prefix}join.html">Join / Volunteer</a></li>
              <li><a href="${prefix}donate.html">Donate</a></li>
              <li><a href="${prefix}contact.html">Contact Us</a></li>
              <li><a href="${prefix}admin/index.html">Admin Portal</a></li>
            </ul>
          </div>
          <div>
            <h4>Updates & Newsletter</h4>
            <form class="newsletter-form">
              <div class="form-group">
                <input type="email" class="form-control" placeholder="Your email address" required />
              </div>
              <label style="display:flex;gap:0.45rem;align-items:flex-start;font-size:0.8rem;margin-bottom:0.75rem;">
                <input type="checkbox" required style="margin-top:0.2rem;" />
                <span>I agree to receive official NAOS updates.</span>
              </label>
              <button type="submit" class="btn btn-gold btn-sm">Subscribe</button>
              <p class="newsletter-feedback form-hint" style="color:var(--color-gold);"></p>
            </form>
          </div>
        </div>
        <div class="container footer-bottom">
          <span>© <span id="footerYear"></span> National Association of Ogbaru Students (NAOS).</span>
          <span>${SITE_CONFIG?.contact?.address || 'Ogbaru LGA, Anambra State, Nigeria'}</span>
        </div>
      </footer>
    `;

    const yr = document.getElementById('footerYear');
    if (yr) yr.textContent = String(new Date().getFullYear());

    if (typeof wireFooterNewsletter === 'function') {
      wireFooterNewsletter(ftrEl);
    }
  }

  // 5. Mobile drawer & scroll reveals (single wire-up)
  const drawer = document.getElementById('mobileDrawer');
  document.getElementById('openDrawerBtn')?.addEventListener('click', () => drawer?.classList.add('open'));
  document.getElementById('closeDrawerBtn')?.addEventListener('click', () => drawer?.classList.remove('open'));
  drawer?.addEventListener('click', (e) => {
    if (e.target === drawer) drawer.classList.remove('open');
  });

  initReveal();
  
}