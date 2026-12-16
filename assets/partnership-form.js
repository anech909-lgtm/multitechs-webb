/* Multi Techs Solutions — Partnership Application handler (Backend API + FormSubmit fallback). */
(() => {
  'use strict';

  const MTS_FORM_EMAIL = 'info@multitechsolutions.com';
  const form = document.getElementById('partnership-form');
  if (!form) return;

  const status = document.getElementById('form-status');
  const submitBtn = form.querySelector('button[type="submit"]');
  let csrfToken = '';

  const fetchCsrfToken = async () => {
    try {
      const res = await fetch('/api/csrf-token', {
        method: 'GET',
        credentials: 'same-origin',
        headers: { Accept: 'application/json' }
      });
      if (!res.ok) return '';
      const json = await res.json();
      return typeof json.csrfToken === 'string' ? json.csrfToken : '';
    } catch {
      return '';
    }
  };

  fetchCsrfToken().then((token) => { csrfToken = token; });

  // Pre-select partnership model when clicking model CTA links
  document.querySelectorAll('[data-select-model]').forEach((link) => {
    link.addEventListener('click', () => {
      const select = form.querySelector('[name="partnership_model"]');
      const firstInput = form.querySelector('[name="first_name"]');
      if (select && link.dataset.selectModel) {
        select.value = link.dataset.selectModel;
        clearFieldError(select);
      }
      if (firstInput) {
        setTimeout(() => firstInput.focus({ preventScroll: true }), 350);
      }
    });
  });

  const setFieldError = (field, message) => {
    const errorEl = document.getElementById(`err-${field.name}`);
    field.setAttribute('aria-invalid', message ? 'true' : 'false');
    if (errorEl) errorEl.textContent = message || '';
  };

  const clearFieldError = (field) => setFieldError(field, '');

  form.querySelectorAll('input, select, textarea').forEach((el) => {
    el.addEventListener('input', () => clearFieldError(el));
    el.addEventListener('change', () => clearFieldError(el));
  });

  const validateClient = () => {
    let firstInvalid = null;
    const fields = {
      first_name: form.querySelector('[name="first_name"]'),
      last_name: form.querySelector('[name="last_name"]'),
      email: form.querySelector('[name="email"]'),
      company: form.querySelector('[name="company"]'),
      website: form.querySelector('[name="website"]'),
      country: form.querySelector('[name="country"]'),
      partnership_model: form.querySelector('[name="partnership_model"]'),
      requirements: form.querySelector('[name="requirements"]'),
      privacy_consent: form.querySelector('[name="privacy_consent"]')
    };

    Object.values(fields).forEach((f) => f && clearFieldError(f));

    if (!fields.first_name.value.trim()) {
      setFieldError(fields.first_name, 'Please enter your first name.');
      firstInvalid = firstInvalid || fields.first_name;
    }
    if (!fields.last_name.value.trim()) {
      setFieldError(fields.last_name, 'Please enter your last name.');
      firstInvalid = firstInvalid || fields.last_name;
    }
    const emailVal = fields.email.value.trim();
    if (!emailVal || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
      setFieldError(fields.email, 'Please enter a valid business email address.');
      firstInvalid = firstInvalid || fields.email;
    }
    if (fields.company.value.trim().length < 2) {
      setFieldError(fields.company, 'Please enter your company name.');
      firstInvalid = firstInvalid || fields.company;
    }
    const webVal = fields.website.value.trim();
    if (webVal && !/^https?:\/\/.+\..+/i.test(webVal)) {
      setFieldError(fields.website, 'Please enter a valid URL starting with https:// or http://.');
      firstInvalid = firstInvalid || fields.website;
    }
    if (fields.country.value.trim().length < 2) {
      setFieldError(fields.country, 'Please enter your country.');
      firstInvalid = firstInvalid || fields.country;
    }
    if (!fields.partnership_model.value) {
      setFieldError(fields.partnership_model, 'Please choose a partnership model.');
      firstInvalid = firstInvalid || fields.partnership_model;
    }
    if (fields.requirements.value.trim().length < 20) {
      setFieldError(fields.requirements, 'Please share at least 20 characters about your business and requirements.');
      firstInvalid = firstInvalid || fields.requirements;
    }
    if (!fields.privacy_consent.checked) {
      setFieldError(fields.privacy_consent, 'Please accept the Privacy Policy before submitting.');
      firstInvalid = firstInvalid || fields.privacy_consent;
    }

    if (firstInvalid) {
      status.className = 'form-status error';
      status.textContent = 'Error: Please review the highlighted fields before submitting.';
      firstInvalid.focus();
      return false;
    }
    return true;
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (form.querySelector('[name="_honey"]').value) return;
    if (!validateClient()) return;

    const data = new FormData(form);
    const payload = {
      first_name: String(data.get('first_name') || '').trim(),
      last_name: String(data.get('last_name') || '').trim(),
      email: String(data.get('email') || '').trim(),
      company: String(data.get('company') || '').trim(),
      website: String(data.get('website') || '').trim(),
      country: String(data.get('country') || '').trim(),
      partnership_model: String(data.get('partnership_model') || '').trim(),
      requirements: String(data.get('requirements') || '').trim(),
      privacy_consent: form.querySelector('[name="privacy_consent"]').checked,
      _honey: ''
    };

    submitBtn.disabled = true;
    status.className = 'form-status';
    status.textContent = 'Submitting your partnership application…';

    try {
      if (!csrfToken) csrfToken = await fetchCsrfToken();

      if (csrfToken) {
        const res = await fetch('/api/partnerships', {
          method: 'POST',
          credentials: 'same-origin',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            'X-CSRF-Token': csrfToken
          },
          body: JSON.stringify(payload)
        });
        const result = await res.json().catch(() => ({}));
        if (!res.ok) {
          if (result.errors && typeof result.errors === 'object') {
            Object.entries(result.errors).forEach(([fieldName, msg]) => {
              const fieldEl = form.querySelector(`[name="${fieldName}"]`);
              if (fieldEl) setFieldError(fieldEl, String(msg));
            });
          }
          throw new Error(result.message || 'Unable to submit application.');
        }
        status.className = 'form-status';
        status.textContent = 'Success: ' + (result.message || 'Your partnership application has been received.');
        form.reset();
        return;
      }

      // Static-host fallback: FormSubmit email integration
      const emailPayload = {
        _subject: `New Partnership Application (${payload.partnership_model}) – ${payload.company}`,
        _template: 'table',
        _captcha: 'false',
        'First Name': payload.first_name,
        'Last Name': payload.last_name,
        'Business Email': payload.email,
        'Company Name': payload.company,
        Website: payload.website || 'Not provided',
        Country: payload.country,
        'Partnership Model': payload.partnership_model,
        'Business & Requirements': payload.requirements,
        'Privacy Consent': 'Agreed',
        Page: location.href
      };
      const res = await fetch('https://formsubmit.co/ajax/' + MTS_FORM_EMAIL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(emailPayload)
      });
      if (!res.ok) throw new Error('Submission failed.');
      status.className = 'form-status';
      status.textContent = 'Success: Thank you! Your partnership application has been sent to Multi Techs Solutions.';
      form.reset();
    } catch (err) {
      status.className = 'form-status error';
      status.textContent = 'Error: ' + (err.message || `Could not submit right now. Please email ${MTS_FORM_EMAIL}.`);
    } finally {
      submitBtn.disabled = false;
    }
  });
})();
