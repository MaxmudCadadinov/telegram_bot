import {
  apiRequest,
  escapeHtml,
  initAdminShell,
  renderEmptyState,
  setFeedback,
} from './shared.js';

const pageRoot = document.getElementById('pageRoot');

initAdminShell('contacts');

const state = {
  contacts: [],
  editingId: null,
};

function getInitials(name) {
  const initials = String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return initials || 'CT';
}

function getPhoneHref(phoneNumber) {
  const normalized = String(phoneNumber ?? '').replace(/[^\d+]/g, '');
  return normalized ? `tel:${normalized}` : '';
}

function getEditablePhotoValue(photoName) {
  const normalized = String(photoName ?? '').trim();
  return /^https?:\/\//i.test(normalized) ? normalized : '';
}

function renderPreviewMarkup(src, name) {
  if (src) {
    return `
      <div class="contact-photo">
        <img src="${escapeHtml(src)}" alt="${escapeHtml(name || 'Контакт')}" />
      </div>
    `;
  }

  return `
    <div class="contact-photo contact-photo--placeholder" aria-hidden="true">
      <span class="contact-photo__initials">${escapeHtml(getInitials(name))}</span>
    </div>
  `;
}

function renderContactCard(contact) {
  const phoneHref = getPhoneHref(contact.phoneNumber);

  return `
    <article class="item-card">
      <div class="contact-row">
        ${renderPreviewMarkup(contact.photoName, contact.name)}

        <div class="list-stack">
          <div class="item-card__top">
            <div>
              <h3 class="item-card__title">${escapeHtml(contact.name)}</h3>
              <p class="item-card__meta">${escapeHtml(contact.position || 'Должность не указана')}</p>
            </div>

            <div class="toolbar-group">
              <span class="status-pill ${contact.photoName ? 'status-pill--done' : 'status-pill--new'}">
                ${contact.photoName ? 'Фото указано' : 'Без фото'}
              </span>
            </div>
          </div>

          <div class="item-card__grid">
            <div class="meta-box">
              <span class="meta-box__label">Телефон</span>
              <span class="meta-box__value">
                ${
                  phoneHref
                    ? `<a class="admin-link" href="${phoneHref}">${escapeHtml(contact.phoneNumber)}</a>`
                    : escapeHtml(contact.phoneNumber || '-')
                }
              </span>
            </div>
            <div class="meta-box">
              <span class="meta-box__label">Должность</span>
              <span class="meta-box__value">${escapeHtml(contact.position || '-')}</span>
            </div>
          </div>

          <div class="split-actions">
            <button class="button button--secondary" type="button" data-action="edit-contact" data-contact-id="${contact.id}">
              Редактировать
            </button>
            <button class="button button--danger" type="button" data-action="delete-contact" data-contact-id="${contact.id}">
              Удалить
            </button>
          </div>
        </div>
      </div>
    </article>
  `;
}

function renderPage(feedbackMessage = '', feedbackType = '') {
  const currentContact = state.contacts.find(
    (contact) => Number(contact.id) === Number(state.editingId),
  );

  pageRoot.innerHTML = `
    <section class="cards-grid">
      <article id="contactFormCard" class="admin-card">
        <div class="section-head">
          <div>
            <h2>${state.editingId ? 'Редактирование контакта' : 'Новый контакт'}</h2>
            <p>
              ${
                state.editingId
                  ? 'Обновите данные карточки и сохраните изменения.'
                  : 'Добавьте нового сотрудника для блока контактов.'
              }
            </p>
          </div>
        </div>

        <form id="contactForm" class="form-grid">
          <div class="form-grid form-grid--two">
            <label class="field" for="contactName">
              <span class="field__label">Имя</span>
              <input
                id="contactName"
                class="input"
                type="text"
                required
                value="${escapeHtml(currentContact?.name || '')}"
              />
            </label>

            <label class="field" for="contactPosition">
              <span class="field__label">Должность</span>
              <input
                id="contactPosition"
                class="input"
                type="text"
                required
                value="${escapeHtml(currentContact?.position || '')}"
              />
            </label>
          </div>

          <label class="field" for="contactPhone">
            <span class="field__label">Телефон</span>
            <input
              id="contactPhone"
              class="input"
              type="text"
              required
              placeholder="+998 90 123 45 67"
              value="${escapeHtml(currentContact?.phoneNumber || '')}"
            />
          </label>

          <label class="field" for="contactPhoto">
            <span class="field__label">Ссылка на фото</span>
            <input
              id="contactPhoto"
              class="input"
              type="url"
              inputmode="url"
              placeholder="https://example.com/photo.jpg"
              value="${escapeHtml(getEditablePhotoValue(currentContact?.photoName))}"
            />
            <span class="field__hint">Укажите прямую http/https-ссылку на изображение. Если оставить поле пустым, фото будет убрано.</span>
          </label>

          <div id="contactPreview" class="contact-preview">
            ${renderPreviewMarkup(currentContact?.photoName || '', currentContact?.name || '')}
          </div>

          <p id="contactFeedback" class="feedback ${feedbackType}" aria-live="polite">${escapeHtml(feedbackMessage)}</p>

          <div class="split-actions">
            <button class="button button--primary" type="submit">
              ${state.editingId ? 'Сохранить' : 'Создать'}
            </button>
            ${
              state.editingId
                ? '<button id="cancelContactEdit" class="button button--secondary" type="button">Отменить</button>'
                : ''
            }
          </div>
        </form>
      </article>
    </section>

    <section class="admin-card">
      <div class="section-head">
        <div>
          <h2>Список контактов</h2>
          <p>Найдено карточек: ${state.contacts.length}</p>
        </div>
      </div>

      ${
        state.contacts.length
          ? `<div class="list-stack">${state.contacts
              .map((contact) => renderContactCard(contact))
              .join('')}</div>`
          : renderEmptyState(
              'Контактов пока нет',
              'Добавьте первую карточку сотрудника, чтобы раздел начал работать.',
            )
      }
    </section>
  `;

  const form = document.getElementById('contactForm');
  const nameInput = document.getElementById('contactName');
  const positionInput = document.getElementById('contactPosition');
  const phoneInput = document.getElementById('contactPhone');
  const photoInput = document.getElementById('contactPhoto');
  const previewNode = document.getElementById('contactPreview');
  const feedbackNode = document.getElementById('contactFeedback');

  const syncPreview = () => {
    previewNode.innerHTML = renderPreviewMarkup(
      photoInput.value.trim() || '',
      nameInput.value.trim() || currentContact?.name || '',
    );
  };

  photoInput.addEventListener('input', syncPreview);
  nameInput.addEventListener('input', syncPreview);

  form.addEventListener('submit', async (event) => {
    event.preventDefault();

    const payload = {
      name: nameInput.value.trim(),
      position: positionInput.value.trim(),
      phoneNumber: phoneInput.value.trim(),
      photoName: photoInput.value.trim() || null,
    };

    setFeedback(feedbackNode, 'Сохраняем...');

    try {
      if (state.editingId) {
        await apiRequest(`/contacts/update/${state.editingId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/contacts/create', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      state.editingId = null;
      await loadContacts();
      renderPage('Контакт успешно сохранён', 'is-success');
    } catch (error) {
      setFeedback(
        feedbackNode,
        error instanceof Error
          ? error.message
          : 'Не удалось сохранить контакт',
        'is-error',
      );
    }
  });

  document
    .getElementById('cancelContactEdit')
    ?.addEventListener('click', () => {
      state.editingId = null;
      renderPage();
    });

  document.querySelectorAll('[data-action="edit-contact"]').forEach((button) => {
    button.addEventListener('click', () => {
      state.editingId = Number(button.dataset.contactId);
      renderPage();
      document
        .getElementById('contactFormCard')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  document
    .querySelectorAll('[data-action="delete-contact"]')
    .forEach((button) => {
      button.addEventListener('click', async () => {
        const contactId = Number(button.dataset.contactId);
        const shouldDelete = window.confirm('Удалить этот контакт?');

        if (!shouldDelete) {
          return;
        }

        try {
          await apiRequest(`/contacts/delete/${contactId}`, {
            method: 'DELETE',
          });

          if (Number(state.editingId) === contactId) {
            state.editingId = null;
          }

          await loadContacts();
          renderPage('Контакт удалён', 'is-success');
        } catch (error) {
          renderPage(
            error instanceof Error
              ? error.message
              : 'Не удалось удалить контакт',
            'is-error',
          );
        }
      });
    });
}

async function loadContacts() {
  const contacts = await apiRequest('/contacts/admin/all');
  state.contacts = Array.isArray(contacts) ? contacts : [];
}

async function bootstrap() {
  try {
    await loadContacts();
    renderPage();
  } catch (error) {
    pageRoot.innerHTML = `
      <section class="admin-card">
        <p class="feedback is-error">${escapeHtml(error instanceof Error ? error.message : 'Ошибка загрузки')}</p>
      </section>
    `;
  }
}

bootstrap();
