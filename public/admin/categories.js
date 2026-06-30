import {
  apiRequest,
  escapeHtml,
  initAdminShell,
  renderEmptyState,
  setFeedback,
} from './shared.js';

const pageRoot = document.getElementById('pageRoot');

initAdminShell('categories');

const state = {
  categories: [],
  editingId: null,
};

function getCategoryNameRu(category) {
  return String(category?.nameRu || category?.nameUz || '').trim();
}

function getCategoryNameUz(category) {
  return String(category?.nameUz || category?.nameRu || '').trim();
}

function getCategoryLabel(category) {
  const nameRu = getCategoryNameRu(category);
  const nameUz = getCategoryNameUz(category);
  return nameUz && nameUz !== nameRu ? `${nameRu} / ${nameUz}` : nameRu;
}

function renderCategoryCard(category) {
  const isVisibleOnSite = category.isVisibleOnSite !== false;
  const actionButtons = isVisibleOnSite
    ? `
          <button class="button button--secondary" type="button" data-action="edit-category" data-category-id="${category.id}">
            Редактировать
          </button>
          <button class="button button--danger" type="button" data-action="delete-category" data-category-id="${category.id}">
            Удалить
          </button>
      `
    : '';
  const nameRu = getCategoryNameRu(category);
  const nameUz = getCategoryNameUz(category);

  return `
    <article class="item-card">
      <div class="list-stack">
        <div>
          <h3 class="item-card__title">${escapeHtml(nameRu)}</h3>
          ${
            nameUz && nameUz !== nameRu
              ? `<p class="item-card__meta">${escapeHtml(nameUz)}</p>`
              : ''
          }
        </div>

        <div class="split-actions">
          <span class="status-pill ${isVisibleOnSite ? 'status-pill--done' : 'status-pill--in-progress'}">
            ${isVisibleOnSite ? 'На сайте' : 'Скрыта'}
          </span>
          ${actionButtons}
        </div>
      </div>
    </article>
  `;
}

function renderCategorySection({
  title,
  description,
  categories,
  emptyTitle,
  emptyText,
}) {
  return `
    <div class="list-stack">
      <div class="section-head">
        <div>
          <h2>${title}</h2>
          <p>${description}</p>
        </div>
      </div>

      ${
        categories.length
          ? `
            <div class="list-stack">
              ${categories.map((category) => renderCategoryCard(category)).join('')}
            </div>
          `
          : renderEmptyState(emptyTitle, emptyText)
      }
    </div>
  `;
}

function renderPage(feedbackMessage = '', feedbackType = '') {
  const visibleCategories = state.categories.filter(
    (category) => category.isVisibleOnSite !== false,
  );

  pageRoot.innerHTML = `
    <section class="page-hero">
      <p class="admin-label">Categories</p>
      <h1 class="page-title">Категории</h1>
      <p class="page-text">
        Создавайте двуязычные названия категорий и управляйте тем, что увидит пользователь на русском и узбекском.
      </p>
    </section>

    <section class="cards-grid">
      <article class="admin-card">
        <div class="section-head">
          <div>
            <h2>${state.editingId ? 'Редактирование категории' : 'Новая категория'}</h2>
            <p>${state.editingId ? 'Обновите оба перевода названия и сохраните.' : 'Добавьте название категории сразу на двух языках.'}</p>
          </div>
        </div>

        <form id="categoryForm" class="form-grid">
          <div class="form-grid form-grid--two">
            <label class="field" for="categoryNameRu">
              <span class="field__label">Название на русском</span>
              <input id="categoryNameRu" class="input" type="text" required />
            </label>

            <label class="field" for="categoryNameUz">
              <span class="field__label">Название на узбекском</span>
              <input id="categoryNameUz" class="input" type="text" required />
            </label>
          </div>

          <p id="categoryFeedback" class="feedback ${feedbackType}" aria-live="polite">${escapeHtml(feedbackMessage)}</p>

          <div class="split-actions">
            <button class="button button--primary" type="submit">${state.editingId ? 'Сохранить' : 'Создать'}</button>
            ${
              state.editingId
                ? '<button id="cancelCategoryEdit" class="button button--secondary" type="button">Отменить</button>'
                : ''
            }
          </div>
        </form>
      </article>

      <article class="admin-card">
        <div class="section-head">
          <div>
            <h2>Список категорий</h2>
            <p>Всего видимых категорий: ${visibleCategories.length}</p>
          </div>
        </div>

        ${
          visibleCategories.length
            ? `
              ${renderCategorySection({
                title: 'Основные категории',
                description: 'В карточке сверху показан русский вариант, снизу — узбекский.',
                categories: visibleCategories,
                emptyTitle: 'Видимых категорий пока нет',
                emptyText: 'Создайте первую категорию для каталога.',
              })}
            `
            : renderEmptyState(
                'Категорий пока нет',
                'Создайте первую категорию, чтобы каталог заработал полностью.',
              )
        }
      </article>
    </section>
  `;

  const form = document.getElementById('categoryForm');
  const nameRuInput = document.getElementById('categoryNameRu');
  const nameUzInput = document.getElementById('categoryNameUz');
  const feedbackNode = document.getElementById('categoryFeedback');

  if (state.editingId) {
    const currentCategory = state.categories.find(
      (category) => Number(category.id) === Number(state.editingId),
    );
    nameRuInput.value = getCategoryNameRu(currentCategory);
    nameUzInput.value = getCategoryNameUz(currentCategory);
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    setFeedback(feedbackNode, 'Сохраняем...');

    const payload = {
      nameRu: nameRuInput.value.trim(),
      nameUz: nameUzInput.value.trim(),
    };

    try {
      if (state.editingId) {
        await apiRequest(`/api/categories/update/${state.editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        await apiRequest('/api/categories', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }

      state.editingId = null;
      await loadCategories();
      renderPage('Категория успешно сохранена', 'is-success');
    } catch (error) {
      setFeedback(
        feedbackNode,
        error instanceof Error
          ? error.message
          : 'Не удалось сохранить категорию',
        'is-error',
      );
    }
  });

  document
    .getElementById('cancelCategoryEdit')
    ?.addEventListener('click', () => {
      state.editingId = null;
      renderPage();
    });

  document
    .querySelectorAll('[data-action="edit-category"]')
    .forEach((button) => {
      button.addEventListener('click', () => {
        state.editingId = Number(button.dataset.categoryId);
        renderPage();
      });
    });

  document
    .querySelectorAll('[data-action="delete-category"]')
    .forEach((button) => {
      button.addEventListener('click', async () => {
        const categoryId = Number(button.dataset.categoryId);
        const currentCategory = state.categories.find(
          (category) => Number(category.id) === categoryId,
        );
        const shouldDelete = window.confirm(
          `Удалить категорию «${getCategoryLabel(currentCategory)}»?`,
        );

        if (!shouldDelete) {
          return;
        }

        try {
          await apiRequest(`/api/categories/delete/${categoryId}`, {
            method: 'DELETE',
          });
          await loadCategories();
          renderPage('Категория удалена', 'is-success');
        } catch (error) {
          renderPage(
            error instanceof Error
              ? error.message
              : 'Не удалось удалить категорию',
            'is-error',
          );
        }
      });
    });
}

async function loadCategories() {
  const categories = await apiRequest('/api/categories/findAllVisibleForAdmin');
  state.categories = Array.isArray(categories) ? categories : [];
}

async function bootstrap() {
  try {
    await loadCategories();
    renderPage();
  } catch (error) {
    pageRoot.innerHTML = `
      <section class="page-hero">
        <p class="admin-label">Categories</p>
        <h1 class="page-title">Категории</h1>
        <p class="page-text">Не удалось загрузить список категорий.</p>
      </section>
      <section class="admin-card">
        <p class="feedback is-error">${escapeHtml(error instanceof Error ? error.message : 'Ошибка загрузки')}</p>
      </section>
    `;
  }
}

bootstrap();
