const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EMAIL_MAX_LENGTH = 254;
const REQUEST_TIMEOUT_MS = 30000;

const form = document.getElementById('cancel-form');
const emailInput = document.getElementById('email');
const emailError = document.getElementById('email-error');
const submitButton = document.getElementById('submit-button');
const message = document.getElementById('form-message');

function validateEmail(value) {
  if (!value) {
    return 'Email is required';
  }
  if (value.length > EMAIL_MAX_LENGTH || !EMAIL_PATTERN.test(value)) {
    return 'Enter a valid email, for example name@example.com';
  }
  return '';
}

function showEmailError(text) {
  emailError.textContent = text;

  if (text) {
    emailInput.setAttribute('aria-invalid', 'true');
  } else {
    emailInput.removeAttribute('aria-invalid');
  }
}

function showMessage(text, type) {
  message.textContent = text;
  message.className = `message message-${type}`;
  message.hidden = false;
}

function setLoading(isLoading) {
  submitButton.disabled = isLoading;
  submitButton.textContent = isLoading
    ? 'Deleting...'
    : 'Delete my registration';
  form.setAttribute('aria-busy', String(isLoading));
}

async function sendCancellation(email) {
  setLoading(true);

  try {
    const response = await fetch('/api/registrations', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (response.status === 204) {
      showMessage('Your registration has been deleted.', 'success');
      form.reset();
      return;
    }

    const result = await response.json().catch(() => ({}));

    if (response.status === 400 && result.fields?.email) {
      showEmailError(result.fields.email);
      emailInput.focus();
    } else if (response.status === 404) {
      showEmailError(result.error);
      emailInput.focus();
    }

    showMessage(
      result.error || 'Something went wrong. Please try again.',
      'error',
    );
  } catch (err) {
    if (err.name === 'TimeoutError') {
      showMessage(
        'The server took too long to answer. Please try again in a moment.',
        'error',
      );
    } else {
      showMessage('Could not reach the server. Please try again later.', 'error');
    }
  } finally {
    setLoading(false);
  }
}

emailInput.addEventListener('blur', () => {
  if (emailInput.value) {
    showEmailError(validateEmail(emailInput.value.trim()));
  }
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  message.hidden = true;

  if (submitButton.disabled) {
    return;
  }

  const email = emailInput.value.trim();
  const error = validateEmail(email);
  showEmailError(error);

  if (error) {
    emailInput.focus();
    return;
  }

  const confirmed = window.confirm(
    `Delete the registration for ${email}? This cannot be undone.`,
  );

  if (!confirmed) {
    return;
  }

  sendCancellation(email);
});
