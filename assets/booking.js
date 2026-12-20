(function () {
  'use strict';
  var settings = window.SHPILKA_BOOKING || {};
  var bookingPanel = document.getElementById('bookingPanel');
  var form = document.getElementById('mainForm');
  var typeField = document.getElementById('request-type');
  var externalLink = document.getElementById('bookingLink');
  var frame = document.getElementById('bookingFrame');
  var fallback = document.getElementById('bookingFallback');
  if (!bookingPanel || !form || !typeField || !externalLink || !frame) return;

  // A booking flow is enabled ONLY with a real, manually verified Google booking URL.
  function calendarUrl(input, inline) {
    if (!input || typeof input !== 'string') return '';
    try {
      var parsed = new URL(input.trim());
      if (parsed.protocol !== 'https:' || parsed.username || parsed.password) return '';
      if (inline) {
        if (parsed.hostname !== 'calendar.google.com' ||
            !parsed.pathname.startsWith('/calendar/appointments/schedules/')) return '';
      } else if (parsed.hostname !== 'calendar.google.com' &&
                 parsed.hostname !== 'calendar.app.google') return '';
      return parsed.href;
    } catch (e) { return ''; }
  }

  var url = calendarUrl(settings.bookingPageUrl, false);
  if (!url) return; // Safe by default: the existing form works as before.

  var embed = calendarUrl(settings.embedUrl, true);
  externalLink.href = url;
  externalLink.rel = 'noopener noreferrer';
  externalLink.target = '_blank';

  if (embed) {
    frame.src = embed;
    frame.hidden = false;
  }

  var useRequestForm = false;
  function showSelectedForm() {
    var wantsBooking = typeField.value === 'Obhliadka' && !useRequestForm;
    bookingPanel.hidden = !wantsBooking;
    form.hidden = wantsBooking;
    document.body.classList.toggle('booking-mode', wantsBooking);
    // Keep an on-page alternative for users whose browser blocks the embed.
    if (wantsBooking) document.getElementById('bookingHeading').focus({preventScroll:true});
  }
  typeField.addEventListener('change', function () { useRequestForm = false; showSelectedForm(); });
  if (fallback) fallback.addEventListener('click', function () {
    useRequestForm = true;
    showSelectedForm();
    var nameField = document.getElementById('name');
    if (nameField) nameField.focus();
  });
  showSelectedForm();
})();
