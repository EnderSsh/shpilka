/* Each service shows only the published rates. Never fall back to a draft. */
(() => {
  'use strict';
  const panel = document.querySelector('[data-service]');
  if (!panel) return;
  const slug = panel.dataset.service;
  const prices = [...panel.querySelectorAll('[data-rate]')];
  const format = new Intl.NumberFormat('sk-SK', { maximumFractionDigits: 2 });
  function render(data) {
    const group = data?.services?.[slug];
    if (data.version !== 1 || group?.visible !== true) return;
    const values = group.values;
    if (!Array.isArray(values) || values.length !== prices.length ||
        !values.every(v => Number.isFinite(v) && v > 0 && v <= 100000 &&
          Math.abs(v * 100 - Math.round(v * 100)) < 1e-7)) return;
    const cents = key => {
      const [service, index] = key.split(':');
      if (service !== slug || !Number.isInteger(+index) || values[index] === undefined)
        throw new Error('Invalid rate');
      return Math.round(values[index] * 100);
    };
    const total = panel.querySelector('[data-total]');
    const sum = total.dataset.total.split(',').reduce((n, term) => {
      const [key, count] = term.split('=');
      return n + cents(key) * Number(count);
    }, 0);
    if (!Number.isFinite(sum) || sum <= 0) return;
    prices.forEach(el => {
      el.textContent = 'od ' + format.format(cents(el.dataset.rate) / 100) + ' € / ' + el.dataset.unit;
    });
    total.textContent = 'od ' + format.format(sum / 100) + ' €';
    panel.querySelectorAll('[data-price-only]').forEach(el => {el.hidden = false});
    panel.hidden = false;
    const link = document.querySelector('a[href="#cennik"]');
    if (link) link.hidden = false;
    if (location.hash === '#cennik' && window.scrollY < 10) panel.scrollIntoView();
  }
  fetch('/assets/cennik.json', { cache: 'no-store', credentials: 'omit' })
    .then(r => {if (!r.ok) throw new Error('Price list unavailable');return r.json()})
    .then(render).catch(() => { /* Keep the quote form available without stale prices. */ });
})();
