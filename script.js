/* Preferred Pet Grooming — interactions
   - sets the hidden _page field to the current URL on load
   - progressively enhances the booking form with a fetch() submission
     (plain HTML POST still works without JavaScript)
   - shows the "message sent" confirmation for ?submitted=1 and JSON {ok:true}
   - mobile navigation toggle
*/
(function () {
  'use strict';

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------------------------------------------------------------
     Hidden _page field: send visitors back to the right page
     --------------------------------------------------------------- */
  function setPageFields() {
    var href = window.location.href;
    var fields = document.querySelectorAll('input[name="_page"]');
    for (var i = 0; i < fields.length; i++) {
      fields[i].value = href;
    }
  }

  /* ---------------------------------------------------------------
     Success + reset helpers
     --------------------------------------------------------------- */
  function getWrap(form) {
    return form.closest('[data-form-wrap]') || form.parentNode;
  }

  function showSuccess(form) {
    var wrap = getWrap(form);
    var box = wrap.querySelector('.form-success');
    wrap.classList.add('form-sent');
    if (box) {
      box.hidden = false;
      try {
        box.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'center' });
      } catch (e) {
        box.scrollIntoView();
      }
      box.setAttribute('tabindex', '-1');
      box.focus({ preventScroll: true });
    }
  }

  function resetForm(form) {
    var wrap = getWrap(form);
    var box = wrap.querySelector('.form-success');
    var err = wrap.querySelector('.form-error');
    wrap.classList.remove('form-sent');
    if (box) box.hidden = true;
    if (err) err.hidden = true;
    form.reset();
    setPageFields();
    var first = form.querySelector('input:not([type="hidden"]), select, textarea');
    if (first) first.focus();
  }

  /* ---------------------------------------------------------------
     Plain submission fallback: ?submitted=1
     --------------------------------------------------------------- */
  function checkSubmitted() {
    var params = new URLSearchParams(window.location.search);
    if (params.get('submitted') !== '1') return;
    var forms = document.querySelectorAll('form[method="POST"], form[method="post"]');
    for (var i = 0; i < forms.length; i++) {
      showSuccess(forms[i]);
    }
  }

  /* ---------------------------------------------------------------
     fetch() enhanced submission
     --------------------------------------------------------------- */
  function enhance(form) {
    form.addEventListener('submit', function (event) {
      // If fetch isn't available, let the browser submit normally.
      if (!window.fetch || !window.FormData) return;

      event.preventDefault();

      if (typeof form.checkValidity === 'function' && !form.checkValidity()) {
        if (typeof form.reportValidity === 'function') form.reportValidity();
        return;
      }

      var btn = form.querySelector('[type="submit"]');
      var original = btn ? btn.textContent : '';
      var err = form.querySelector('.form-error');

      if (err) err.hidden = true;
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Sending\u2026';
      }

      var data = new FormData(form);
      // Make sure the return page is included in the payload.
      data.set('_page', window.location.href);

      fetch(form.action, {
        method: 'POST',
        body: data,
        headers: { 'Accept': 'application/json' }
      })
        .then(function (response) {
          return response.json().catch(function () {
            return { ok: response.ok };
          });
        })
        .then(function (result) {
          if (result && result.ok === false) {
            throw new Error('Submission rejected');
          }
          // Reflect the plain-submission URL so the state is shareable/reloadable.
          try {
            var url = new URL(window.location.href);
            url.searchParams.set('submitted', '1');
            window.history.replaceState({}, '', url.toString());
          } catch (e) { /* ignore */ }
          showSuccess(form);
        })
        .catch(function () {
          if (btn) {
            btn.disabled = false;
            btn.textContent = original;
          }
          if (err) err.hidden = false;
        });
    });
  }

  /* ---------------------------------------------------------------
     Mobile navigation
     --------------------------------------------------------------- */
  function initNav() {
    var toggle = document.querySelector('.nav-toggle');
    var header = document.querySelector('.site-header');
    if (!toggle || !header) return;

    toggle.addEventListener('click', function () {
      var open = header.classList.toggle('nav-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    });

    header.addEventListener('click', function (event) {
      var link = event.target.closest ? event.target.closest('.nav a') : null;
      if (link && header.classList.contains('nav-open')) {
        header.classList.remove('nav-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Open menu');
      }
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && header.classList.contains('nav-open')) {
        header.classList.remove('nav-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Open menu');
        toggle.focus();
      }
    });
  }

  /* ---------------------------------------------------------------
     Boot
     --------------------------------------------------------------- */
  function init() {
    setPageFields();

    var forms = document.querySelectorAll('form[method="POST"], form[method="post"]');
    for (var i = 0; i < forms.length; i++) {
      enhance(forms[i]);
    }

    var resets = document.querySelectorAll('[data-reset]');
    for (var j = 0; j < resets.length; j++) {
      (function (button) {
        button.addEventListener('click', function () {
          var form = button.closest('[data-form-wrap]');
          var target = form ? form.querySelector('form') : null;
          if (target) resetForm(target);
        });
      })(resets[j]);
    }

    checkSubmitted();
    initNav();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
