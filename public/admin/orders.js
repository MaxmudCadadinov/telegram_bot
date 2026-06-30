import {
  apiRequest,
  escapeHtml,
  formatDate,
  getStatusMeta,
  getTelegramHref,
  initAdminShell,
  renderEmptyState,
} from './shared.js';

const pageRoot = document.getElementById('pageRoot');

initAdminShell('orders');

const state = {
  period: new URL(window.location.href).searchParams.get('period') || 'all',
  applications: [],
};

const PERIOD_OPTIONS = [
  { value: 'all', label: 'Все' },
  { value: 'today', label: 'Сегодня' },
  { value: '3days', label: '3 дня' },
  { value: '7days', label: '7 дней' },
];

const STATUS_OPTIONS = [
  { value: 'new', label: 'Новая' },
  { value: 'in_progress', label: 'В работе' },
  { value: 'done', label: 'Завершена' },
];

function isTelegramApplication(application) {
  const telegramId = String(application?.telegramId ?? '').trim();
  const telegramUsername = String(application?.telegramUsername ?? '')
    .trim()
    .toLowerCase();

  if (!telegramId) {
    return false;
  }

  if (telegramId.startsWith('web-')) {
    return false;
  }

  if (telegramUsername === 'web-user') {
    return false;
  }

  return true;
}

function getDisplayComment(comment) {
  const normalizedComment = String(comment ?? '')
    .replace(/\[Источник:\s*web\]/gi, '')
    .trim();

  return normalizedComment || 'Без комментария';
}

function renderTelegramBadge() {
  return `
    <span class="source-badge" aria-label="Заявка из Telegram">
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <path d="M21.2 4.4 3.8 11.1c-1.2.5-1.2 1.2-.2 1.5l4.5 1.4 1.7 5.3c.2.6.1.9.8.9.5 0 .8-.2 1.1-.5l2.6-2.5 5.4 4c1 .6 1.7.3 1.9-.9l3-14.1c.3-1.5-.5-2.1-1.4-1.8Zm-3.2 3.1-7.3 6.6-.3 3.3-.8-2.7-3.4-1.1 11.8-6.1Z"></path>
      </svg>
      <span>Telegram</span>
    </span>
  `;
}

function renderTelegramMeta(application) {
  if (!isTelegramApplication(application)) {
    return '';
  }

  const telegramHref = getTelegramHref(application);
  const telegramLabel =
    application.telegramUsername || application.telegramId || 'Открыть';

  return `
    <div class="meta-box">
      <span class="meta-box__label">Telegram</span>
      <span class="meta-box__value">
        ${
          telegramHref
            ? `<a class="admin-link" href="${telegramHref}" target="_blank" rel="noreferrer noopener">${escapeHtml(telegramLabel)}</a>`
            : escapeHtml(telegramLabel)
        }
      </span>
    </div>
  `;
}

function renderApplications() {
  if (!state.applications.length) {
    return renderEmptyState(
      'Заявок пока нет',
      'Новые обращения появятся здесь автоматически.',
    );
  }

  return `
    <div class="list-stack">
      ${state.applications
        .map((application) => {
          const status = getStatusMeta(application.status);
          const fromTelegram = isTelegramApplication(application);
          const commentText = getDisplayComment(application.comment);

          return `
            <article class="item-card">
              <div class="item-card__top">
                <div>
                  <h3 class="item-card__title">Заявка #${application.id}</h3>
                  <p class="item-card__meta">${escapeHtml(application.product?.nameRu || application.product?.nameUz || 'Без товара')}</p>
                </div>

                <div class="toolbar-group">
                  ${fromTelegram ? renderTelegramBadge() : ''}
                  <span class="${status.className}">${status.label}</span>
                </div>
              </div>

              <div class="item-card__grid">
                <div class="meta-box">
                  <span class="meta-box__label">Телефон</span>
                  <span class="meta-box__value">${escapeHtml(application.telephone || '-')}</span>
                </div>
                ${renderTelegramMeta(application)}
                <div class="meta-box">
                  <span class="meta-box__label">Дата</span>
                  <span class="meta-box__value">${escapeHtml(formatDate(application.createdAt))}</span>
                </div>
                <div class="meta-box">
                  <span class="meta-box__label">Комментарий</span>
                  <span class="meta-box__value">${escapeHtml(commentText)}</span>
                </div>
              </div>

              <div class="item-card__footer">
                <div class="toolbar-group">
                  <select class="select" data-status-select="${application.id}">
                    ${STATUS_OPTIONS.map(
                      (option) => `
                        <option value="${option.value}" ${option.value === application.status ? 'selected' : ''}>
                          ${option.label}
                        </option>
                      `,
                    ).join('')}
                  </select>
                  <button class="button button--primary" type="button" data-save-status="${application.id}">
                    Сохранить статус
                  </button>
                </div>
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;
}

function renderPage(feedbackMessage = '', feedbackType = '') {
  pageRoot.innerHTML = `
    <section class="page-hero">
      <p class="admin-label">Orders</p>
      <h1 class="page-title">Заявки</h1>
    </section>

    <section class="admin-card">
      <div class="section-head">
        <div>
          <h2>Фильтр периода</h2>
          <p>Выберите нужный промежуток времени для списка заявок.</p>
        </div>
      </div>

      <div class="chip-list">
        ${PERIOD_OPTIONS.map(
          (option) => `
            <button
              class="chip ${option.value === state.period ? 'is-active' : ''}"
              type="button"
              data-period="${option.value}"
            >
              ${option.label}
            </button>
          `,
        ).join('')}
      </div>

      <p class="feedback ${feedbackType}">${escapeHtml(feedbackMessage)}</p>
    </section>

    <section class="admin-card">
      <div class="section-head">
        <div>
          <h2>Список заявок</h2>
          <p>Найдено заявок: ${state.applications.length}</p>
        </div>
      </div>

      ${renderApplications()}
    </section>
  `;

  document.querySelectorAll('[data-period]').forEach((button) => {
    button.addEventListener('click', async () => {
      state.period = button.dataset.period;
      const url = new URL(window.location.href);
      url.searchParams.set('period', state.period);
      window.history.replaceState({}, '', url);
      await loadApplications();
      renderPage();
    });
  });

  document.querySelectorAll('[data-save-status]').forEach((button) => {
    button.addEventListener('click', async () => {
      const applicationId = Number(button.dataset.saveStatus);
      const select = document.querySelector(
        `[data-status-select="${applicationId}"]`,
      );

      button.disabled = true;

      try {
        await apiRequest(`/applications/${applicationId}`, {
          method: 'PATCH',
          body: JSON.stringify({ status: select.value }),
        });
        await loadApplications();
        renderPage('Статус обновлён', 'is-success');
      } catch (error) {
        renderPage(
          error instanceof Error
            ? error.message
            : 'Не удалось обновить статус',
          'is-error',
        );
      }
    });
  });
}

async function loadApplications() {
  const response = await apiRequest(
    `/applications?page=1&limit=200&period=${state.period}`,
  );
  state.applications = Array.isArray(response.items) ? response.items : [];
}

async function bootstrap() {
  try {
    await loadApplications();
    renderPage();
  } catch (error) {
    pageRoot.innerHTML = `
      <section class="page-hero">
        <p class="admin-label">Orders</p>
        <h1 class="page-title">Заявки</h1>
        <p class="page-text">Не удалось загрузить список заявок.</p>
      </section>
      <section class="admin-card">
        <p class="feedback is-error">${escapeHtml(error instanceof Error ? error.message : 'Ошибка загрузки')}</p>
      </section>
    `;
  }
}

bootstrap();
