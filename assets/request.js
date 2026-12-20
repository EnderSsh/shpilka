(function () {
  const form = document.getElementById('mainForm');
  if (!form) return;
  const requestType = document.getElementById('request-type');
  const subject = document.getElementById('subject');
  const button = form.querySelector('.submit-btn');
  const requestedMode = new URLSearchParams(window.location.search).get('typ');
  const initialType = requestedMode === 'obhliadka' ? 'Obhliadka' : 'Cenová ponuka';

  requestType.value = initialType;
  function updateSubject() {
    // Identical subject for both request options avoids provider-specific filtering.
    subject.value = 'Novy dopyt z webu Shpilka';
  }
  updateSubject();
  requestType.addEventListener('change', updateSubject);

  // Let the browser submit the form directly. No JavaScript fetch/CORS dependency.
  // Formspree handles success and failure responses itself.
  form.addEventListener('submit', function (event) {
    if (!form.reportValidity()) {
      event.preventDefault();
      return;
    }
    updateSubject();
    button.disabled = true;
    button.textContent = 'Odosielam…';
    window.setTimeout(function () {
      // Restore if navigation was blocked or failed.
      button.disabled = false;
      button.textContent = 'Odoslať dopyt →';
    }, 10000);
  });
})();
