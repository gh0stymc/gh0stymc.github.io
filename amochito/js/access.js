// This screen is a surprise gate; it does not restrict access to public files.
const SESSION_KEY = 'amochito-unlocked';
const access = document.querySelector('#access');
const advent = document.querySelector('#advent');
const word = document.querySelector('#secret-word');
const error = document.querySelector('#access-error');

function showCalendar() {
  access.hidden = true;
  advent.hidden = false;
}

try {
  if (sessionStorage.getItem(SESSION_KEY) === 'yes') showCalendar();
} catch {
  // The word can still unlock this page if storage is unavailable.
}

access.querySelector('form').addEventListener('submit', event => {
  event.preventDefault();
  const normalized = word.value.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  if (normalized !== 'pinguinita') {
    error.textContent = 'Esa no es la palabra. Prueba otra vez ♡';
    word.setAttribute('aria-invalid', 'true');
    word.focus();
    word.select();
    return;
  }

  try {
    sessionStorage.setItem(SESSION_KEY, 'yes');
  } catch {
    // Keep the calendar usable even if the browser blocks storage.
  }
  word.value = '';
  showCalendar();
  advent.querySelector('h1').focus();
});

word.addEventListener('input', () => {
  error.textContent = '';
  word.removeAttribute('aria-invalid');
});
