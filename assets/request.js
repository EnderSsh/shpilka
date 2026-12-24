(function () {
  const form = document.getElementById('mainForm');
  if (!form) return;
  const requestType = document.getElementById('request-type');
  const subject = document.getElementById('subject');
  const status = document.getElementById('form-status');
  const button = form.querySelector('.submit-btn');
  const files = form.querySelector('[role="uploadcare-uploader"]');
  const requestedMode = new URLSearchParams(window.location.search).get('typ');
  const initialType = requestedMode === 'obhliadka' ? 'Obhliadka' : 'Cenová ponuka';
  const idleLabel = button.textContent;
  let sending = false;

  requestType.value = initialType;
  function updateSubject() {
    // Identical subject for both request options avoids provider-specific filtering.
    subject.value = 'Novy dopyt z webu Shpilka';
  }
  updateSubject();
  requestType.addEventListener('change', updateSubject);

  function showStatus(message, error) {
    status.textContent = message;
    status.classList.toggle('error', error);
    status.hidden = false;
    status.focus({preventScroll: true});
    status.scrollIntoView({block: 'center', behavior: 'instant'});
  }

  function getUploader() {
    if (!files || !window.uploadcare) return null;
    try { return window.uploadcare.Widget('[role="uploadcare-uploader"]'); } catch (_) { return null; }
  }

  function clearSubmittedFields(uploader) {
    const currentType = requestType.value;
    // Reset the widget as well as the hidden URL; this does not delete uploaded
    // files from Uploadcare, so links in the received enquiry remain valid.
    try { uploader?.value(null); } catch (_) {}
    form.reset();
    for (const id of ['name', 'phone', 'email', 'location', 'message'])
      document.getElementById(id).value = '';
    if (files) files.value = '';
    document.getElementById('gdpr').checked = false;
    requestType.value = currentType;
    updateSubject();
  }

  // With JavaScript available, use Formspree's JSON response to distinguish
  // a successful submission from an error. The original HTML POST remains
  // available for browsers without fetch or JavaScript.
  form.addEventListener('submit', async function (event) {
    if (sending || !form.reportValidity()) {
      event.preventDefault();
      return;
    }
    updateSubject();
    if (!window.fetch || !window.FormData) return;
    event.preventDefault();
    const uploader = getUploader();
    if (uploader && uploader.value() && !files.value) {
      showStatus('Počkajte, kým sa dokončí nahrávanie príloh.', true);
      return;
    }
    const body = new FormData(form);
    sending = true;
    button.disabled = true;
    button.textContent = 'Odosielam…';
    form.inert = true;
    form.setAttribute('aria-busy', 'true');
    status.hidden = true;

    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 30000);
    let response, result;
    try {
      response = await window.fetch(form.action, {
        method: 'POST',
        body,
        headers: { Accept: 'application/json' },
        signal: controller.signal
      });
      result = await response.json().catch(() => null);
    } catch (_) {
      // The server might have received the request before the connection failed.
      // Keep the draft and never automatically send it again.
    } finally {
      window.clearTimeout(timer);
      sending = false;
      button.disabled = false;
      button.textContent = idleLabel;
      form.inert = false;
      form.removeAttribute('aria-busy');
    }

    if (response?.ok && result && (result.ok === true || typeof result.next === 'string') &&
        result.ok !== false && !result.error && !result.errors?.length) {
      clearSubmittedFields(uploader);
      showStatus('Ďakujeme! Váš dopyt bol úspešne odoslaný. Čoskoro vás budeme kontaktovať.', false);
    } else if (response?.status === 429) {
      showStatus('Príliš veľa požiadaviek. Skúste to o chvíľu znova. Vyplnené údaje zostali zachované.', true);
    } else if (response && !response.ok && response.status < 500) {
      showStatus('Dopyt sa nepodarilo odoslať. Skontrolujte údaje a skúste to znova. Vyplnené údaje zostali zachované.', true);
    } else {
      showStatus('Odoslanie dopytu sa nepodarilo overiť. Vyplnené údaje zostali zachované. Pre overenie nás kontaktujte na +421 951 729 585.', true);
    }
  });

  // Clear an old confirmation when a visitor begins writing a new enquiry.
  form.addEventListener('input', event => { if (!sending && event.isTrusted && event.target.type !== 'hidden') status.hidden = true; });
  form.addEventListener('change', event => { if (!sending && event.isTrusted && event.target.type !== 'hidden') status.hidden = true; });
})();
