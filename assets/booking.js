(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const panel = byId('bookingPanel');
  const request = byId('requestPanel');
  const type = byId('request-type');
  const frame = byId('bookingFrame');
  const progress = byId('bookingProgress');
  const manual = byId('visitByRequest');
  const heading = byId('requestHeading');
  const normalHeading = heading.textContent;
  const title = document.title;
  if (!panel || !request || !type || !frame || !manual || !progress) return;

  // If the booking configuration is absent, keep the ordinary enquiry form usable.
  let url;
  try {
    url = new URL(window.SHPILKA_BOOKING?.embedUrl);
    if (url.origin !== 'https://calendar.google.com' || url.username || url.password ||
        !/^\/calendar\/appointments\/schedules\/[\w-]+$/.test(url.pathname)) return;
  } catch (_) { return; }

  function loadSchedule() {
    if (frame.hasAttribute('src')) return;
    progress.hidden = false;
    // A cross-origin frame's load event cannot confirm an appointment, or even
    // distinguish an error page. Keep the alternative form and phone visible.
    const stop = () => { progress.hidden = true; };
    const timer = window.setTimeout(stop, 8000);
    frame.addEventListener('load', () => {
      clearTimeout(timer);
      stop();
    }, { once: true });
    frame.src = url.href;
  }

  function currentMode() {
    const params = new URLSearchParams(location.search);
    if (params.get('typ') !== 'obhliadka') return 'quote';
    return params.get('termin') === 'dohodou' ? 'manual' : 'booking';
  }

  function render(moveFocus) {
    const mode = currentMode();
    const booking = mode === 'booking';
    type.value = mode === 'quote' ? 'Cenová ponuka' : 'Obhliadka';
    byId('requestIntro').hidden = booking;
    byId('visitMeta').hidden = !booking;
    byId('requestHead').classList.toggle('visit-head', booking);
    heading.textContent = booking ? 'Bezplatná obhliadka' : normalHeading;
    request.hidden = booking;
    panel.hidden = !booking;
    manual.hidden = mode !== 'manual';
    document.title = booking ? 'Bezplatná obhliadka | Shpilka' : title;
    if (booking) loadSchedule();
    if (moveFocus) {
      heading.focus({preventScroll: true});
      heading.scrollIntoView({block: 'start', behavior: 'instant'});
    }
  }

  // Retain both the enquiry draft and browser Back/Forward across type switches.
  function show(mode) {
    if (mode === currentMode()) return render(true);
    const dest = new URL(location.href);
    dest.hash = '';
    dest.searchParams.set('typ', mode === 'quote' ? 'ponuka' : 'obhliadka');
    if (mode === 'manual') dest.searchParams.set('termin', 'dohodou');
    else dest.searchParams.delete('termin');
    history.pushState(null, '', dest);
    render(true);
  }

  type.addEventListener('change', () => {
    if (type.value === 'Obhliadka') {
      window.ShpilkaAnalytics?.event('begin_lead_form', {link_url:'/dopyt/?typ=obhliadka'});
      show('booking');
    } else show('quote');
  });
  function bind(link, mode) {
    if (!link) return;
    link.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.ctrlKey ||
          event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      show(mode);
    });
  }
  bind(byId('bookingFallback'), 'manual');
  bind(byId('selectVisitTime'), 'booking');
  bind(document.querySelector('.header a[href="/dopyt/?typ=ponuka"]'), 'quote');
  window.addEventListener('popstate', () => render(false));
  window.addEventListener('pageshow', event => { if (event.persisted) render(false); });
  render(false);
})();
