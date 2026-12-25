const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_MIN_LENGTH = 2;
const NAME_MAX_LENGTH = 100;
const EMAIL_MAX_LENGTH = 254;

const form = document.getElementById('registration-form');
const nameInput = document.getElementById('name');
const emailInput = document.getElementById('email');
const message = document.getElementById('form-message');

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

  if (!validateForm()) {
    return;
  }

  showMessage(
    'The form is valid. Sending it to the backend is added in task 3.1.',
    'info',
  );
});
