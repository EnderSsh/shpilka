(function () {
  const CONSENT_KEY = 'shpilka_cookie_consent_v2';
  const GA_MEASUREMENT_ID = 'G-SYX0HGGWMW';
  const META_PIXEL_ID = '1237004418599519';

  let sessionChoice;
  function getConsent() {
    if (sessionChoice) return sessionChoice;
    try {
      const choice = JSON.parse(localStorage.getItem(CONSENT_KEY));
      return typeof choice?.analytics === 'boolean' && typeof choice?.marketing === 'boolean' ? choice : null;
    } catch (_) { return null; }
  }

  function setConsent(analytics, marketing) {
    const value = {
      necessary: true,
      analytics: !!analytics,
      marketing: !!marketing,
      updatedAt: new Date().toISOString()
    };
    sessionChoice = value;
    try { localStorage.setItem(CONSENT_KEY, JSON.stringify(value)); } catch (_) {}
    window['ga-disable-' + GA_MEASUREMENT_ID] = !value.analytics;
    if (window.__shpilkaMetaLoaded && window.fbq)
      window.fbq('consent', value.marketing ? 'grant' : 'revoke');
    const removeCookie = name => {
      for (const suffix of ['', ';domain=' + location.hostname, ';domain=.shpilka.sk'])
        document.cookie = name + '=;max-age=0;path=/' + suffix;
    };
    for (const raw of document.cookie.split(';')) {
      const name = raw.split('=')[0].trim();
      if ((!value.analytics && /^_ga($|_)/.test(name)) || (!value.marketing && /^_fb[pc]$/.test(name))) removeCookie(name);
    }
    if (value.analytics) loadAnalytics();
    if (value.marketing) loadMetaPixel();
    hideBanner();
  }

  function loadAnalytics() {
    if (!GA_MEASUREMENT_ID || window.__shpilkaGaLoaded) return;
    window.__shpilkaGaLoaded = true;
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_MEASUREMENT_ID);
    document.head.appendChild(script);
    window.dataLayer = window.dataLayer || [];
    window.gtag = function(){ dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_MEASUREMENT_ID, { anonymize_ip: true, send_page_view: true });
    window.gtag('event', 'consent_analytics_granted');
  }

  function loadMetaPixel() {
    if (!META_PIXEL_ID || window.__shpilkaMetaLoaded) return;
    window.__shpilkaMetaLoaded = true;

    !function(f,b,e,v,n,t,s) {
      if(f.fbq)return;
      n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};
      if(!f._fbq)f._fbq=n;
      n.push=n;
      n.loaded=!0;
      n.version='2.0';
      n.queue=[];
      t=b.createElement(e);
      t.async=!0;
      t.src=v;
      s=b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t,s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');

    window.fbq('init', META_PIXEL_ID);
    window.fbq('track', 'PageView');
  }



  function trackEvent(name, params) {
    const consent = getConsent();
    if (!consent || !consent.analytics) return;
    loadAnalytics();
    if (window.gtag) window.gtag('event', name, params || {});
  }

  function trackMetaEvent(name, params) {
    const consent = getConsent();
    if (!consent || !consent.marketing) return;
    loadMetaPixel();
    if (window.fbq) window.fbq('track', name, params || {});
  }

  function setupLeadTracking() {
    document.addEventListener('click', function (e) {
      const a = e.target.closest && e.target.closest('a');
      if (!a) return;
      const href = a.getAttribute('href') || '';
      if (href.startsWith('tel:')) trackEvent('click_phone', { link_url: href, link_text: (a.textContent || '').trim() });
      else if (/wa\.me|whatsapp\.com/i.test(href)) trackEvent('click_whatsapp', { link_url: href });
      else if (href.startsWith('mailto:')) trackEvent('click_email', { link_url: href });
      else if (/^\/dopyt\/?(?:$|[?#])/.test(href) || href.startsWith('https://calendar.app.google/')) trackEvent('begin_lead_form', { link_url: href });
    });
  }

  function hideBanner() {
    const el = document.getElementById('cookie-banner');
    if (el) el.remove();
  }

  function renderBanner(force) {
    if (document.getElementById('cookie-banner')) return;
    const current = getConsent();
    if (current && !force) {
      if (current.analytics) loadAnalytics();
      if (current.marketing) loadMetaPixel();
      return;
    }

    const wrap = document.createElement('div');
    wrap.id = 'cookie-banner';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-label', 'Nastavenia cookies');
    wrap.innerHTML = `
      <div class="cookie-box">
        <div class="cookie-copy">
          <strong>Používame súbory cookies</strong>
          <p>Nevyhnutné cookies sú potrebné na fungovanie webu. Analytické a marketingové cookies použijeme iba s vaším súhlasom.</p>
          <a href="/cookies/">Viac o cookies</a>
        </div>
        <div class="cookie-actions">
          <button type="button" class="cookie-btn secondary" data-cookie="reject">Odmietnuť</button>
          <button type="button" class="cookie-btn secondary" data-cookie="settings">Nastavenia</button>
          <button type="button" class="cookie-btn primary" data-cookie="accept">Prijať všetko</button>
        </div>
        <div class="cookie-settings" hidden>
          <label><span><b>Nevyhnutné</b><small>Vždy aktívne – zabezpečujú základné fungovanie stránky.</small></span><input type="checkbox" checked disabled></label>
          <label><span><b>Analytické</b><small>Google Analytics – iba po vašom súhlase.</small></span><input id="cookie-analytics" type="checkbox"></label>
          <label><span><b>Marketingové</b><small>Meta Pixel – meranie účinnosti reklamy a odoslaných dopytov.</small></span><input id="cookie-marketing" type="checkbox"></label>
          <button type="button" class="cookie-btn primary save" data-cookie="save">Uložiť nastavenia</button>
        </div>
      </div>`;
    document.body.appendChild(wrap);

    const settings = wrap.querySelector('.cookie-settings');
    const analytics = wrap.querySelector('#cookie-analytics');
    const marketing = wrap.querySelector('#cookie-marketing');
    if (current) analytics.checked = !!current.analytics;
    if (current) marketing.checked = !!current.marketing;
    wrap.querySelector('[data-cookie="accept"]').onclick = () => setConsent(true, true);
    wrap.querySelector('[data-cookie="reject"]').onclick = () => setConsent(false, false);
    wrap.querySelector('[data-cookie="settings"]').onclick = () => { settings.hidden = !settings.hidden; };
    wrap.querySelector('[data-cookie="save"]').onclick = () => setConsent(analytics.checked, marketing.checked);
  }

  window.ShpilkaCookies = { open: () => renderBanner(true), getConsent };
  window.ShpilkaAnalytics = { event: trackEvent };
  window.ShpilkaMeta = { event: trackMetaEvent };
  document.addEventListener('DOMContentLoaded', () => { renderBanner(false); setupLeadTracking(); });
})();

(() => {
  const button = document.querySelector('.navbtn');
  const menu = document.getElementById('navlinks');
  const year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
  if (!button || !menu) return;
  const toggle = open => {
    menu.classList.toggle('open',open);
    button.setAttribute('aria-expanded',String(open));
  };
  button.addEventListener('click',() => toggle(!menu.classList.contains('open')));
  document.addEventListener('click',e => { if (!button.contains(e.target)) toggle(false) });
  document.addEventListener('keydown',e => {
    if (e.key === 'Escape' && menu.classList.contains('open')) { toggle(false); button.focus() }
  });
})();
