import {
  ADMIN_ROUTES,
  apiRequest,
  clearAdminSession,
  escapeHtml,
  formatPrice,
  initAdminShell,
  renderEmptyState,
  setFeedback,
  updateSearchParam,
} from './shared.js';

const pageRoot = document.getElementById('pageRoot');
const modal = document.getElementById('productModal');
const modalTitle = document.getElementById('productModalTitle');
const productForm = document.getElementById('productForm');
const closeProductModalButton = document.getElementById('closeProductModal');
const deleteProductButton = document.getElementById('deleteProductButton');
const saveProductButton = document.getElementById('saveProductButton');
const productModalFeedback = document.getElementById('productModalFeedback');

const productNameRuInput = document.getElementById('productNameRu');
const productNameUzInput = document.getElementById('productNameUz');
const productArticleInput = document.getElementById('productArticle');
const productPriceInput = document.getElementById('productPrice');
const productCategoryInput = document.getElementById('productCategory');
const productPhotoInput = document.getElementById('productPhoto');
const productIsActiveInput = document.getElementById('productIsActive');

const state = {
  categories: [],
  visibleCategories: [],
  products: [],
  filteredProducts: [],
  activeCategoryId: null,
  search: '',
  currentProductId: null,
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

function getProductNameRu(product) {
  return String(product?.nameRu || product?.nameUz || '').trim();
}

function getProductNameUz(product) {
  return String(product?.nameUz || product?.nameRu || '').trim();
}

async function downloadImportTemplate() {
  const response = await fetch('/products/template', {
    credentials: 'same-origin',
  });

  if (response.status === 401) {
    clearAdminSession();
    window.location.replace(ADMIN_ROUTES.login);
    throw new Error('Сессия истекла');
  }

  if (!response.ok) {
    throw new Error('Не удалось скачать шаблон Excel');
  }

  const blob = await response.blob();
  const downloadUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = downloadUrl;
  link.download = 'products-import-template.xlsx';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(downloadUrl);
}

initAdminShell('products');

pageRoot.innerHTML = `
  <section class="page-hero">
    <p class="admin-label">Products</p>
    <h1 class="page-title">Товары</h1>
    <p class="page-text">
      Управление карточками товаров, двуязычными названиями и импортом из Excel.
    </p>
  </section>
  <section class="admin-card">
    <p class="feedback">Загружаем товары...</p>
  </section>
`;

function fillCategorySelect(product = null) {
  const visibleCategories = Array.isArray(state.visibleCategories)
    ? state.visibleCategories
    : [];
  const selectableCategories = [...visibleCategories];
  const currentCategory = product?.category;

  if (
    currentCategory &&
    !selectableCategories.some(
      (category) => Number(category.id) === Number(currentCategory.id),
    )
  ) {
    selectableCategories.unshift(currentCategory);
  }

  productCategoryInput.innerHTML = selectableCategories
    .map(
      (category) =>
        `<option value="${category.id}">${escapeHtml(getCategoryLabel(category))}</option>`,
    )
    .join('');
}

function closeModal() {
  modal.classList.add('hidden');
  productForm.reset();
  state.currentProductId = null;
  setFeedback(productModalFeedback);
  deleteProductButton.style.display = 'none';
  productIsActiveInput.checked = true;
}

function openModal(product = null) {
  fillCategorySelect(product);
  setFeedback(productModalFeedback);
  state.currentProductId = product?.id ?? null;
  modalTitle.textContent = product ? 'Редактировать товар' : 'Новый товар';
  deleteProductButton.style.display = product ? 'inline-flex' : 'none';
  saveProductButton.textContent = product ? 'Сохранить' : 'Создать';

  productNameRuInput.value = getProductNameRu(product);
  productNameUzInput.value = getProductNameUz(product);
  productArticleInput.value = product?.article || '';
  productPriceInput.value = product?.price ?? '';
  productCategoryInput.value = String(
    product?.category?.id ||
      state.activeCategoryId ||
      state.categories[0]?.id ||
      '',
  );
  productPhotoInput.value = product?.photo || '';
  productIsActiveInput.checked = product?.isActive ?? true;

  modal.classList.remove('hidden');
}

function applyFilters() {
  const normalizedQuery = state.search.trim().toLowerCase();

  state.filteredProducts = state.products.filter((product) => {
    const matchesCategory = state.activeCategoryId
      ? Number(product.category?.id) === Number(state.activeCategoryId)
      : true;

    const haystack = [
      product.nameRu,
      product.nameUz,
      product.article,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    const matchesSearch = normalizedQuery
      ? haystack.includes(normalizedQuery)
      : true;
    return matchesCategory && matchesSearch;
  });
}

function renderCategoryChips() {
  return `
    <div class="chip-list">
      ${state.categories
        .map(
          (category) => `
            <button
              class="chip ${Number(category.id) === Number(state.activeCategoryId) ? 'is-active' : ''}"
              type="button"
              data-category-id="${category.id}"
            >
              ${escapeHtml(getCategoryLabel(category))}
            </button>
          `,
        )
        .join('')}
    </div>
  `;
}

function renderProductsList() {
  if (!state.filteredProducts.length) {
    return renderEmptyState(
      'Товары не найдены',
      'Выберите другую категорию, измените поиск или создайте новый товар.',
    );
  }

  return `
    <div class="list-stack">
      ${state.filteredProducts
        .map((product) => {
          const nameRu = getProductNameRu(product);
          const nameUz = getProductNameUz(product);

          return `
            <article class="item-card" data-product-id="${product.id}">
              <div class="product-row">
                <div class="product-thumb">
                  <img src="${escapeHtml(product.photo || 'https://via.placeholder.com/600x400?text=Product')}" alt="${escapeHtml(nameRu)}" />
                </div>

                <div class="list-stack">
                  <div class="item-card__top">
                    <div>
                      <h3 class="item-card__title">${escapeHtml(nameRu)}</h3>
                      ${
                        nameUz && nameUz !== nameRu
                          ? `<p class="item-card__meta">${escapeHtml(nameUz)}</p>`
                          : ''
                      }
                      <p class="item-card__meta">Артикул: ${escapeHtml(product.article || '-')}</p>
                    </div>
                    <span class="status-pill ${product.isActive ? 'status-pill--done' : 'status-pill--in-progress'}">
                      ${product.isActive ? 'Активен' : 'Скрыт'}
                    </span>
                  </div>

                  <div class="item-card__grid">
                    <div class="meta-box">
                      <span class="meta-box__label">Цена</span>
                      <span class="meta-box__value">${escapeHtml(formatPrice(product.price))}</span>
                    </div>
                    <div class="meta-box">
                      <span class="meta-box__label">Категория</span>
                      <span class="meta-box__value">${escapeHtml(getCategoryLabel(product.category) || '-')}</span>
                    </div>
                  </div>

                  <div class="split-actions">
                    <button class="button button--secondary" type="button" data-action="edit-product" data-product-id="${product.id}">
                      Редактировать
                    </button>
                  </div>
                </div>
              </div>
            </article>
          `;
        })
        .join('')}
    </div>
  `;
}

function bindProductToolbar(feedbackNode) {
  const createProductButton = document.getElementById('createProductButton');
  const importProductsButton = document.getElementById('importProductsButton');
  const importProductsInput = document.getElementById('importProductsInput');

  let downloadTemplateButton = document.getElementById('downloadTemplateButton');

  if (!downloadTemplateButton && importProductsButton) {
    downloadTemplateButton = document.createElement('button');
    downloadTemplateButton.id = 'downloadTemplateButton';
    downloadTemplateButton.type = 'button';
    downloadTemplateButton.className = 'button button--secondary';
    downloadTemplateButton.textContent = 'Шаблон Excel';
    importProductsButton.parentNode?.insertBefore(
      downloadTemplateButton,
      importProductsButton,
    );
  }

  createProductButton?.addEventListener('click', () => openModal());

  downloadTemplateButton?.addEventListener('click', async () => {
    try {
      setFeedback(feedbackNode, 'Готовим шаблон Excel...');
      await downloadImportTemplate();
      setFeedback(feedbackNode, 'Шаблон Excel скачан', 'is-success');
    } catch (error) {
      setFeedback(
        feedbackNode,
        error instanceof Error
          ? error.message
          : 'Не удалось скачать шаблон Excel',
        'is-error',
      );
    }
  });

  importProductsButton?.addEventListener('click', () => {
    importProductsInput.click();
  });

  importProductsInput?.addEventListener('change', async (event) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    try {
      renderPage(`Загружаем файл: ${file.name}`);
      await apiRequest('/products/upload', {
        method: 'POST',
        body: formData,
      });
      await loadProducts();
      renderPage('Товары успешно импортированы', 'is-success');
    } catch (error) {
      renderPage(
        error instanceof Error
          ? error.message
          : 'Не удалось импортировать товары',
        'is-error',
      );
    }
  });
}

function renderPage(feedbackMessage = '', feedbackType = '') {
  applyFilters();

  if (!state.categories.length) {
    pageRoot.innerHTML = `
      <section class="page-hero">
        <p class="admin-label">Products</p>
        <h1 class="page-title">Товары</h1>
        <p class="page-text">
          Каталог можно наполнить сразу через Excel: категории создадутся автоматически из строк файла.
        </p>
      </section>
      <section class="admin-card">
        <div class="admin-toolbar">
          <div class="toolbar-group">
            <button id="importProductsButton" class="button button--secondary" type="button">Импорт из Excel</button>
            <input id="importProductsInput" type="file" accept=".xlsx,.xls" hidden />
          </div>
        </div>

        <p id="productsFeedback" class="feedback ${feedbackType}">${escapeHtml(feedbackMessage)}</p>
      </section>
      <section class="admin-card">
        ${renderEmptyState(
          'Категории ещё не созданы',
          'Скачайте шаблон, заполните товары и загрузите Excel-файл. Или создайте категорию вручную.',
          'Перейти к категориям',
          '/admin/categories.html',
        )}
      </section>
    `;

    const feedbackNode = document.getElementById('productsFeedback');
    setFeedback(feedbackNode, feedbackMessage, feedbackType);
    bindProductToolbar(feedbackNode);
    return;
  }

  pageRoot.innerHTML = `
    <section class="page-hero">
      <p class="admin-label">Products</p>
      <h1 class="page-title">Товары</h1>
      <p class="page-text">
        Здесь можно редактировать карточки, менять переводы названия и загружать Excel-файл нового формата.
      </p>
    </section>

    <section class="admin-card">
      <div class="admin-toolbar">
        <div class="toolbar-group">
          <button id="createProductButton" class="button button--primary" type="button">Новый товар</button>
          <button id="importProductsButton" class="button button--secondary" type="button">Импорт из Excel</button>
          <input id="importProductsInput" type="file" accept=".xlsx,.xls" hidden />
        </div>

        <div class="toolbar-group">
          <input
            id="productSearchInput"
            class="input"
            type="search"
            placeholder="Поиск по названию, переводу или артикулу"
            value="${escapeHtml(state.search)}"
          />
        </div>
      </div>

      <p id="productsFeedback" class="feedback ${feedbackType}">${escapeHtml(feedbackMessage)}</p>
    </section>

    <section class="admin-card">
      <div class="section-head">
        <div>
          <h2>Категории</h2>
          <p>Фильтр по категориям для текущего списка товаров.</p>
        </div>
      </div>
      ${renderCategoryChips()}
    </section>

    <section class="admin-card">
      <div class="section-head">
        <div>
          <h2>Список товаров</h2>
          <p>Найдено позиций: ${state.filteredProducts.length}</p>
        </div>
      </div>
      ${renderProductsList()}
    </section>
  `;

  const feedbackNode = document.getElementById('productsFeedback');
  setFeedback(feedbackNode, feedbackMessage, feedbackType);
  bindProductToolbar(feedbackNode);

  document.querySelectorAll('[data-category-id]').forEach((button) => {
    button.addEventListener('click', () => {
      state.activeCategoryId = Number(button.dataset.categoryId);
      updateSearchParam('category', state.activeCategoryId);
      renderPage();
    });
  });

  document
    .getElementById('productSearchInput')
    ?.addEventListener('input', (event) => {
      state.search = event.target.value;
      renderPage();
    });

  document
    .querySelectorAll('[data-action="edit-product"]')
    .forEach((button) => {
      button.addEventListener('click', () => {
        const productId = Number(button.dataset.productId);
        const product = state.products.find(
          (item) => Number(item.id) === productId,
        );
        if (product) {
          openModal(product);
        }
      });
    });
}

async function loadProducts() {
  const [categories, visibleCategories, productsResponse] = await Promise.all([
    apiRequest('/api/categories'),
    apiRequest('/api/categories/findAllVisibleForAdmin'),
    apiRequest('/products?page=1&limit=100'),
  ]);

  state.categories = Array.isArray(categories) ? categories : [];
  state.visibleCategories = Array.isArray(visibleCategories)
    ? visibleCategories
    : [];
  state.products = Array.isArray(productsResponse.items)
    ? productsResponse.items
    : [];

  const categoryFromUrl = Number(
    new URL(window.location.href).searchParams.get('category'),
  );
  const initialCategory =
    state.categories.find(
      (category) => Number(category.id) === categoryFromUrl,
    ) || state.categories[0];

  state.activeCategoryId = initialCategory?.id || null;
}

productForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const payload = {
    nameRu: productNameRuInput.value.trim(),
    nameUz: productNameUzInput.value.trim(),
    article: productArticleInput.value.trim(),
    price: Number(productPriceInput.value || 0),
    categoryId: Number(productCategoryInput.value),
    photo: productPhotoInput.value.trim(),
    isActive: productIsActiveInput.checked,
  };

  saveProductButton.disabled = true;
  setFeedback(productModalFeedback, 'Сохраняем...');

  try {
    if (state.currentProductId) {
      await apiRequest(`/products/update/${state.currentProductId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
    } else {
      await apiRequest('/products', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
    }

    await loadProducts();
    closeModal();
    renderPage('Товар успешно сохранён', 'is-success');
  } catch (error) {
    setFeedback(
      productModalFeedback,
      error instanceof Error ? error.message : 'Не удалось сохранить товар',
      'is-error',
    );
  } finally {
    saveProductButton.disabled = false;
  }
});

deleteProductButton.addEventListener('click', async () => {
  if (!state.currentProductId) {
    return;
  }

  const currentProduct = state.products.find(
    (product) => Number(product.id) === Number(state.currentProductId),
  );
  const shouldDelete = window.confirm(
    `Удалить товар «${getProductNameRu(currentProduct)}»?`,
  );

  if (!shouldDelete) {
    return;
  }

  deleteProductButton.disabled = true;
  setFeedback(productModalFeedback, 'Удаляем...');

  try {
    await apiRequest(`/products/delete/${state.currentProductId}`, {
      method: 'DELETE',
    });
    await loadProducts();
    closeModal();
    renderPage('Товар удалён', 'is-success');
  } catch (error) {
    setFeedback(
      productModalFeedback,
      error instanceof Error ? error.message : 'Не удалось удалить товар',
      'is-error',
    );
  } finally {
    deleteProductButton.disabled = false;
  }
});

closeProductModalButton.addEventListener('click', closeModal);
modal.addEventListener('click', (event) => {
  if (event.target === modal) {
    closeModal();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !modal.classList.contains('hidden')) {
    closeModal();
  }
});

async function bootstrap() {
  try {
    await loadProducts();
    renderPage();
  } catch (error) {
    pageRoot.innerHTML = `
      <section class="page-hero">
        <p class="admin-label">Products</p>
        <h1 class="page-title">Товары</h1>
        <p class="page-text">Не удалось загрузить раздел товаров.</p>
      </section>
      <section class="admin-card">
        <p class="feedback is-error">${escapeHtml(error instanceof Error ? error.message : 'Ошибка загрузки')}</p>
      </section>
    `;
  }
}

bootstrap();
