import {
  apiRequest,
  escapeHtml,
  getAdminSession,
  initAdminShell,
  setAdminSession,
  setFeedback,
} from './shared.js';

const pageRoot = document.getElementById('pageRoot');

initAdminShell('security');

const state = {
  admin: null,
};

function renderPage(feedbackMessage = '', feedbackType = '') {
  const session = getAdminSession();
  const currentLogin = state.admin?.login || session.adminLogin || '—';

  pageRoot.innerHTML = `
    <section class="page-hero">
      <p class="admin-label">Security</p>
      <h1 class="page-title">Доступ администратора</h1>
      <p class="page-text">
        Здесь можно сменить логин и пароль администратора. Для подтверждения изменений нужно ввести текущий пароль.
      </p>
    </section>

    <section class="cards-grid">
      <article class="admin-card">
        <div class="section-head">
          <div>
            <h2>Текущие данные</h2>
            <p>Проверьте текущий логин перед тем, как сохранять новые данные для входа.</p>
          </div>
        </div>

        <div class="item-card__grid">
          <div class="meta-box">
            <span class="meta-box__label">Имя администратора</span>
            <div class="meta-box__value">${escapeHtml(state.admin?.name || session.adminName || 'Администратор')}</div>
          </div>
          <div class="meta-box">
            <span class="meta-box__label">Текущий логин</span>
            <div class="meta-box__value">${escapeHtml(currentLogin)}</div>
          </div>
        </div>
      </article>

      <article class="admin-card">
        <div class="section-head">
          <div>
            <h2>Смена логина и пароля</h2>
            <p>Новый пароль должен отличаться от текущего и содержать не меньше 8 символов.</p>
          </div>
        </div>

        <form id="securityForm" class="form-grid">
          <label class="field" for="newLogin">
            <span class="field__label">Новый логин</span>
            <input id="newLogin" class="input" type="text" value="${escapeHtml(currentLogin)}" required />
          </label>

          <div class="form-grid form-grid--two">
            <label class="field" for="currentPassword">
              <span class="field__label">Текущий пароль</span>
              <input id="currentPassword" class="input" type="password" autocomplete="current-password" required />
            </label>

            <label class="field" for="newPassword">
              <span class="field__label">Новый пароль</span>
              <input id="newPassword" class="input" type="password" autocomplete="new-password" minlength="8" required />
            </label>
          </div>

          <label class="field" for="confirmPassword">
            <span class="field__label">Подтверждение нового пароля</span>
            <input id="confirmPassword" class="input" type="password" autocomplete="new-password" minlength="8" required />
          </label>

          <p id="securityFeedback" class="feedback ${feedbackType}" aria-live="polite">${escapeHtml(feedbackMessage)}</p>

          <div class="split-actions">
            <button id="saveSecurityButton" class="button button--primary" type="submit">
              Сохранить новые данные
            </button>
          </div>
        </form>
      </article>
    </section>
  `;

  const form = document.getElementById('securityForm');
  const feedbackNode = document.getElementById('securityFeedback');
  const newLoginInput = document.getElementById('newLogin');
  const currentPasswordInput = document.getElementById('currentPassword');
  const newPasswordInput = document.getElementById('newPassword');
  const confirmPasswordInput = document.getElementById('confirmPassword');
  const saveButton = document.getElementById('saveSecurityButton');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const newLogin = newLoginInput.value.trim();
    const currentPassword = currentPasswordInput.value.trim();
    const newPassword = newPasswordInput.value.trim();
    const confirmPassword = confirmPasswordInput.value.trim();

    if (newPassword !== confirmPassword) {
      setFeedback(feedbackNode, 'Подтверждение пароля не совпадает', 'is-error');
      confirmPasswordInput.focus();
      return;
    }

    saveButton.disabled = true;
    setFeedback(feedbackNode, 'Сохраняем новые данные...');

    try {
      const response = await apiRequest('/auth/credentials', {
        method: 'PUT',
        body: JSON.stringify({
          currentPassword,
          newLogin,
          newPassword,
        }),
      });

      setAdminSession(response.admin);
      state.admin = response.admin;
      renderPage(response.message || 'Данные для входа обновлены', 'is-success');
    } catch (error) {
      setFeedback(
        feedbackNode,
        error instanceof Error
          ? error.message
          : 'Не удалось обновить данные для входа',
        'is-error',
      );
      saveButton.disabled = false;
    }
  });
}

async function loadAdminSession() {
  const data = await apiRequest('/auth/session');
  state.admin = data?.admin || null;
}

async function bootstrap() {
  try {
    await loadAdminSession();
    renderPage();
  } catch {
    renderPage('Не удалось загрузить текущие данные администратора', 'is-error');
  }
}

await bootstrap();
