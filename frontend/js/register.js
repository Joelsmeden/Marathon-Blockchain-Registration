const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_MIN_LENGTH = 2;
const NAME_MAX_LENGTH = 100;
const EMAIL_MAX_LENGTH = 254;
const REQUEST_TIMEOUT_MS = 60000;

const form = document.getElementById('registration-form');
const nameInput = document.getElementById('name');
const emailInput = document.getElementById('email');
const submitButton = document.getElementById('submit-button');
const message = document.getElementById('form-message');
const ticket = document.getElementById('ticket');

const startTimeFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'Europe/Stockholm',
});

function validateName(value) {
  if (!value) {
    return 'Name is required';
  }
  if (value.length < NAME_MIN_LENGTH || value.length > NAME_MAX_LENGTH) {
    return `Name must be between ${NAME_MIN_LENGTH} and ${NAME_MAX_LENGTH} characters`;
  }
  return '';
}

function validateEmail(value) {
  if (!value) {
    return 'Email is required';
  }
  if (value.length > EMAIL_MAX_LENGTH || !EMAIL_PATTERN.test(value)) {
    return 'Enter a valid email, for example name@example.com';
  }
  return '';
}

function showFieldError(input, text) {
  const error = document.getElementById(`${input.id}-error`);
  error.textContent = text;

  if (text) {
    input.setAttribute('aria-invalid', 'true');
  } else {
    input.removeAttribute('aria-invalid');
  }
}

function showMessage(text, type) {
  message.textContent = text;
  message.className = `message message-${type}`;
  message.hidden = false;
}

function validateForm() {
  const nameError = validateName(nameInput.value.trim());
  const emailError = validateEmail(emailInput.value.trim());

  showFieldError(nameInput, nameError);
  showFieldError(emailInput, emailError);

  if (nameError) {
    nameInput.focus();
  } else if (emailError) {
    emailInput.focus();
  }

  return !nameError && !emailError;
}

function setLoading(isLoading) {
  submitButton.disabled = isLoading;
  submitButton.textContent = isLoading ? 'Registering...' : 'Register';
  form.setAttribute('aria-busy', String(isLoading));
}

function showTicket(result) {
  document.getElementById('ticket-id').textContent = `#${result.ticketId}`;
  document.getElementById('ticket-wave').textContent = result.startWave;
  document.getElementById('ticket-time').textContent = startTimeFormat.format(
    new Date(result.startTime),
  );
  document.getElementById('ticket-tx').textContent = result.txHash;
  ticket.hidden = false;
}

function showServerError(status, result) {
  if (status === 400 && result.fields) {
    if (result.fields.name) {
      showFieldError(nameInput, result.fields.name);
    }
    if (result.fields.email) {
      showFieldError(emailInput, result.fields.email);
    }
    (result.fields.name ? nameInput : emailInput).focus();
    showMessage('Please fix the fields marked in red.', 'error');
    return;
  }

  if (status === 409) {
    showFieldError(emailInput, result.error);
    emailInput.focus();
  }

  showMessage(result.error || 'Something went wrong. Please try again.', 'error');
}

async function sendRegistration() {
  setLoading(true);
  showMessage(
    'Saving your ticket on the blockchain. This can take a few seconds...',
    'info',
  );

  try {
    const response = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: nameInput.value.trim(),
        email: emailInput.value.trim(),
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    const result = await response.json().catch(() => ({}));

    if (!response.ok) {
      showServerError(response.status, result);
      return;
    }

    showMessage(
      'You are registered! Your ticket is stored on the blockchain.',
      'success',
    );
    showTicket(result);
    form.reset();
  } catch (err) {
    if (err.name === 'TimeoutError') {
      showMessage(
        'The server took too long to answer. Please try again in a moment.',
        'error',
      );
    } else {
      showMessage(
        'Could not reach the server. Please try again later.',
        'error',
      );
    }
  } finally {
    setLoading(false);
  }
}

nameInput.addEventListener('blur', () => {
  if (nameInput.value) {
    showFieldError(nameInput, validateName(nameInput.value.trim()));
  }
});

emailInput.addEventListener('blur', () => {
  if (emailInput.value) {
    showFieldError(emailInput, validateEmail(emailInput.value.trim()));
  }
});

form.addEventListener('submit', (event) => {
  event.preventDefault();
  message.hidden = true;
  ticket.hidden = true;

  if (submitButton.disabled || !validateForm()) {
    return;
  }

  sendRegistration();
});
