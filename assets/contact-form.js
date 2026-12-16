/* Multi Techs Solutions contact form configuration (Backend API + FormSubmit fallback). */
const MTS_FORM_EMAIL = 'info@multitechsolutions.com';
const MTS_BOOKING_URL = '';

(function () {
  const form = document.getElementById('audit-form');
  if (!form) return;
  const status = document.getElementById('form-status');
  const button = form.querySelector('button[type="submit"]');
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

  const setFieldError = (field, message) => {
    if (!field) return;
    field.setAttribute('aria-invalid', message ? 'true' : 'false');
    let errEl = field.parentElement && field.parentElement.querySelector('.field-error[data-for="' + field.name + '"]');
    if (!errEl && message && field.parentElement) {
      errEl = document.createElement('span');
      errEl.className = 'field-error';
      errEl.dataset.for = field.name;
      errEl.setAttribute('role', 'status');
      field.insertAdjacentElement('afterend', errEl);
    }
    if (errEl) errEl.textContent = message || '';
  };

  const clearFieldError = (field) => setFieldError(field, '');

  form.querySelectorAll('input, select, textarea').forEach((el) => {
    el.addEventListener('input', () => clearFieldError(el));
    el.addEventListener('change', () => clearFieldError(el));
  });

  const validateClient = () => {
    const nameField = form.querySelector('[name="name"]');
    const emailField = form.querySelector('[name="email"]');
    const websiteField = form.querySelector('[name="website"]');
    const goalsField = form.querySelector('[name="goals"]');
    [nameField, emailField, websiteField, goalsField].forEach(clearFieldError);

    let firstInvalid = null;
    if (!nameField || nameField.value.trim().length < 2) {
      setFieldError(nameField, 'Please enter your full name.');
      firstInvalid = firstInvalid || nameField;
    }
    const emailVal = emailField ? emailField.value.trim() : '';
    if (!emailVal || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
      setFieldError(emailField, 'Please enter a valid business email address.');
      firstInvalid = firstInvalid || emailField;
    }
    const webVal = websiteField ? websiteField.value.trim() : '';
    if (webVal && !/^https?:\/\/.+\..+/i.test(webVal)) {
      setFieldError(websiteField, 'Please enter a valid URL starting with https:// or http://.');
      firstInvalid = firstInvalid || websiteField;
    }
    if (!goalsField || goalsField.value.trim().length < 20) {
      setFieldError(goalsField, 'Please share at least 20 characters about your project goals.');
      firstInvalid = firstInvalid || goalsField;
    }

    if (firstInvalid) {
      status.className = 'form-status error';
      status.textContent = 'Error: Please complete the highlighted fields before submitting.';
      firstInvalid.focus();
      return false;
    }
    return true;
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (form.querySelector('[name="_honey"]')?.value) return;
    if (!validateClient()) return;

    const data = new FormData(form);
    const payload = {
      name: String(data.get('name') || '').trim(),
      email: String(data.get('email') || '').trim(),
      phone: String(data.get('phone') || '').trim(),
      company: String(data.get('company') || '').trim(),
      website: String(data.get('website') || '').trim(),
      industry: String(data.get('industry') || '').trim(),
      services: data.getAll('services').map(String),
      goals: String(data.get('goals') || '').trim(),
      budget: String(data.get('budget') || '').trim(),
      timeline: String(data.get('timeline') || '').trim(),
      _honey: ''
    };

    button.disabled = true;
    status.className = 'form-status';
    status.textContent = 'Sending your consultation request…';

    try {
      if (!csrfToken) csrfToken = await fetchCsrfToken();

      if (csrfToken) {
        const res = await fetch('/api/contact', {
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
        if (!res.ok) throw new Error(result.message || 'Unable to submit enquiry.');
        status.className = 'form-status';
        status.textContent = 'Success: ' + (result.message || 'Your enquiry has been received by Multi Techs Solutions.');
        form.reset();
        return;
      }

      const emailPayload = {
        _subject: 'New technology enquiry – ' + (payload.company || payload.name),
        _template: 'table',
        _captcha: 'false',
        Name: payload.name,
        Email: payload.email,
        Phone: payload.phone,
        Company: payload.company,
        Website: payload.website,
        Industry: payload.industry,
        'Technology needs': payload.services.join(', ') || 'Not sure yet',
        'Project goals': payload.goals,
        Budget: payload.budget,
        Timeline: payload.timeline,
        Page: location.href
      };
      const res = await fetch('https://formsubmit.co/ajax/' + MTS_FORM_EMAIL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(emailPayload)
      });
      if (!res.ok) throw new Error('send failed');
      if (MTS_BOOKING_URL) {
        status.textContent = 'Thank you. Taking you to pick a time for your call…';
        const url = new URL(MTS_BOOKING_URL);
        url.searchParams.set('name', payload.name);
        url.searchParams.set('email', payload.email);
        setTimeout(() => { window.location.href = url.toString(); }, 900);
      } else {
        status.className = 'form-status';
        status.textContent = 'Success: Thank you. Your enquiry has been sent to Multi Techs Solutions.';
        form.reset();
      }
    } catch (err) {
      status.className = 'form-status error';
      status.textContent = 'Error: ' + (err.message || ('Something went wrong. Please contact Multi Techs Solutions at ' + MTS_FORM_EMAIL + '.'));
    } finally {
      button.disabled = false;
    }
  });
})();
