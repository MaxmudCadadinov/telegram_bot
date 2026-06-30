import {
  ADMIN_ROUTES,
  clearAdminSession,
  setAdminSession,
} from './shared.js';

const form = document.getElementById('loginForm');
const errorText = document.getElementById('error');
const submitButton = document.getElementById('submitButton');

async function restoreExistingSession() {
  try {
    const response = await fetch('/auth/session', {
      credentials: 'same-origin',
    });

    if (!response.ok) {
      clearAdminSession();
      return;
    }

    const data = await response.json();

    if (data?.admin) {
      setAdminSession(data.admin);
      window.location.replace(ADMIN_ROUTES.products);
    }
  } catch {
    clearAdminSession();
  }
}

await restoreExistingSession();

form.addEventListener('submit', async (event) => {
  event.preventDefault();

  const login = document.getElementById('login').value.trim();
  const password = document.getElementById('password').value.trim();

  errorText.textContent = '';
  submitButton.disabled = true;
  submitButton.textContent = 'Входим...';

  try {
    const response = await fetch('/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify({ login, password }),
    });

    const data = await response.json();

    if (!response.ok) {
      errorText.textContent = data.message || 'Ошибка входа';
      clearAdminSession();
      return;
    }

    setAdminSession(data.admin);
    window.location.replace(ADMIN_ROUTES.products);
  } catch {
    errorText.textContent = 'Сервер недоступен';
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = 'Войти';
  }
});
