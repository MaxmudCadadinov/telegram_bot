const tg = window.Telegram?.WebApp;
const hasTelegramContext = Boolean(
  tg?.initData || tg?.initDataUnsafe?.user || tg?.initDataUnsafe?.query_id,
);

if (!hasTelegramContext) {
  window.setTimeout(() => {
    const currentTelegramContext = Boolean(
      window.Telegram?.WebApp?.initData ||
        window.Telegram?.WebApp?.initDataUnsafe?.user ||
        window.Telegram?.WebApp?.initDataUnsafe?.query_id,
    );

    if (!currentTelegramContext) {
      document.documentElement.innerHTML = '';
      window.location.replace('/__not_found__storefront');
    }
  }, 1200);
}

const PHONE_PREFIX = '+998';
const PHONE_DIGITS_COUNT = 9;
const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1519710164239-da123dc03ef4?auto=format&fit=crop&w=1200&q=80';
const LANGUAGE_STORAGE_KEY = 'sendvich_site_language';
const DEFAULT_LANGUAGE = 'uz';

const TRANSLATIONS = {
  uz: {
    page_title: 'Mahsulotlar katalogi',
    categories: 'Kategoriyalar',
    showcase: 'Vitrina',
    products: 'Mahsulotlar',
    products_with_category: 'Mahsulotlar: {category}',
    search_button: 'Qidiruv',
    open_search: 'Qidiruvni ochish',
    search_label: 'Tovarlar qidiruvi',
    search_placeholder: 'Tovar nomi yoki artiqul',
    search_results: 'Qidiruv natijalari',
    contacts: 'Kontaktlar',
    open_contacts: 'Kontaktlarni ochish',
    close: 'Yopish',
    close_contacts: 'Kontaktlarni yopish',
    language: 'Til',
    switch_language: 'Tilni almashtirish',
    application_kicker: 'Rasmiylashtirish',
    leave_request: "So'rov qoldirish",
    application_description_telegram:
      "Aloqa uchun telefon raqamingizni kiriting. So'rov admin panelga Telegram profilingiz bilan yuboriladi.",
    application_description_browser:
      "Aloqa uchun telefon raqamingizni kiriting. So'rov admin panelga Telegramsiz yuboriladi.",
    phone: 'Telefon',
    comment: 'Izoh',
    comment_placeholder:
      "Agar buyurtma bo'yicha istaklaringiz bo'lsa, yozib qoldiring",
    cancel: 'Bekor qilish',
    submit_request: "So'rov yuborish",
    loading_submit: 'Yuborilmoqda...',
    order_loading: 'Yuborilmoqda...',
    order_sent: "So'rov yuborildi",
    contacts_kicker: "A'loqa",
    contacts_description:
      "Bog'lanish, shikoyat, taklif va buyurtmalar bo'yicha har qanday savollar uchun xodimlarimiz kontaktlari.",
    loading_contacts: 'Kontaktlar yuklanmoqda...',
    contacts_empty_title: "Hozircha kontaktlar qo'shilmagan",
    contacts_empty_text:
      "Tez orada bu yerda bog'lanish uchun xodimlar kartalari paydo bo'ladi.",
    contact_position_fallback: 'Menejer',
    price_pending: 'Narx aniqlanadi',
    currency_suffix: "so'm",
    category_empty: "Bu kategoriyada hozircha faol mahsulotlar yo'q.",
    shown_products: "Ko'rsatilgan mahsulotlar: {count}",
    article: 'Artikul',
    without_category: 'Kategoriyasiz',
    search_found: 'Topilgan mahsulotlar: {count}',
    search_not_found: '"{query}" so\'rovi bo\'yicha hech narsa topilmadi.',
    search_empty_title: 'Hech narsa topilmadi',
    search_empty_text: "Qidiruv so'rovini o'zgartirib ko'ring.",
    loading_products: 'Mahsulotlar yuklanmoqda...',
    products_load_failed_title: 'Mahsulotlar yuklanmadi',
    products_load_failed_text:
      "Ulanishni tekshirib, yana bir bor urinib ko'ring.",
    products_load_failed: "Mahsulotlarni yuklab bo'lmadi",
    loading_categories: 'Kategoriyalar yuklanmoqda...',
    catalog_loading: 'Katalog yuklanmoqda',
    categories_empty_label: "Kategoriyalar hozircha qo'shilmagan",
    categories_empty_title: "Hozircha kategoriyalar yo'q",
    categories_empty_text:
      "Kategoriya va mahsulotlarni admin panelda qo'shing.",
    categories_not_created: 'Kategoriyalar hali yaratilmagan.',
    catalog_unavailable: 'Katalog vaqtincha mavjud emas',
    catalog_not_loaded: 'Katalog yuklanmadi',
    catalog_not_loaded_text:
      "Ko'rinishicha, server vaqtincha mavjud emas.",
    categories_load_failed: "Kategoriyalarni yuklab bo'lmadi",
    enter_full_phone: "Raqamni to'liq kiriting",
    request_send_failed: "So'rovni yuborib bo'lmadi",
    contacts_load_failed: "Kontaktlarni yuklab bo'lmadi",
    data_load_failed: "Ma'lumotlarni yuklab bo'lmadi",
    telegram_mode: 'Telegram Web App',
    browser_mode: 'Oddiy brauzer',
  },
  ru: {
    page_title: 'Каталог товаров',
    categories: 'Категории',
    showcase: 'Витрина',
    products: 'Товары',
    products_with_category: 'Товары: {category}',
    search_label: 'Поиск товаров',
    search_placeholder: 'Название товара или артикул',
    search_results: 'Результаты поиска',
    contacts: 'Контакты',
    open_contacts: 'Открыть контакты',
    close: 'Закрыть',
    close_contacts: 'Закрыть контакты',
    language: 'Язык',
    switch_language: 'Сменить язык',
    application_kicker: 'Оформление',
    leave_request: 'Оставить заявку',
    application_description_telegram:
      'Укажите телефон для связи. Заявка отправится в админку вместе с вашим Telegram-профилем.',
    application_description_browser:
      'Укажите телефон для связи. Заявка отправится в админку и без Telegram.',
    phone: 'Телефон',
    comment: 'Комментарий',
    comment_placeholder:
      'Напишите пожелания по заказу, если они есть',
    cancel: 'Отмена',
    submit_request: 'Отправить заявку',
    loading_submit: 'Отправка...',
    order_loading: 'Отправка...',
    order_sent: 'Заявка отправлена',
    contacts_kicker: 'Связь',
    contacts_description:
      'Контакты наших сотрудников для связи, а также для жалоб, предложений и любых вопросов по заказам.',
    loading_contacts: 'Загружаем контакты...',
    contacts_empty_title: 'Контакты пока не добавлены',
    contacts_empty_text:
      'Скоро здесь появятся карточки сотрудников для связи.',
    contact_position_fallback: 'Менеджер',
    price_pending: 'Цена уточняется',
    currency_suffix: 'сум',
    category_empty: 'В этой категории пока нет активных товаров.',
    shown_products: 'Показано товаров: {count}',
    article: 'Артикул',
    without_category: 'Без категории',
    search_found: 'Найдено товаров: {count}',
    search_not_found: 'По запросу «{query}» ничего не найдено.',
    search_empty_title: 'Ничего не найдено',
    search_empty_text: 'Попробуйте изменить поисковый запрос.',
    loading_products: 'Загружаем товары...',
    products_load_failed_title: 'Товары не загрузились',
    products_load_failed_text:
      'Проверьте подключение и попробуйте ещё раз.',
    products_load_failed: 'Не удалось загрузить товары',
    loading_categories: 'Загружаем категории...',
    catalog_loading: 'Каталог загружается',
    categories_empty_label: 'Категории пока не добавлены',
    categories_empty_title: 'Категорий пока нет',
    categories_empty_text: 'Добавьте категории и товары в админке.',
    categories_not_created: 'Категории ещё не созданы.',
    catalog_unavailable: 'Каталог временно недоступен',
    catalog_not_loaded: 'Каталог не загрузился',
    catalog_not_loaded_text:
      'Похоже, сервер временно недоступен.',
    categories_load_failed: 'Не удалось загрузить категории',
    enter_full_phone: 'Введите номер полностью',
    request_send_failed: 'Не удалось отправить заявку',
    contacts_load_failed: 'Не удалось загрузить контакты',
    data_load_failed: 'Не удалось загрузить данные',
    telegram_mode: 'Telegram Web App',
    browser_mode: 'Обычный браузер',
  },
};

function getStoredLanguage() {
  const savedLanguage = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
  return savedLanguage === 'ru' || savedLanguage === 'uz'
    ? savedLanguage
    : DEFAULT_LANGUAGE;
}

const state = {
  language: getStoredLanguage(),
  categories: [],
  products: [],
  allProducts: [],
  searchResults: [],
  activeCategoryId: null,
  currentApplicationRequest: null,
  contacts: [],
  contactsLoading: false,
  contactsError: '',
};

const applicationModal = document.getElementById('applicationModal');
const applicationModalTitle = document.getElementById('applicationModalTitle');
const applicationForm = document.getElementById('applicationForm');
const applicationPhoneInput = document.getElementById('applicationPhone');
const applicationCommentInput = document.getElementById('applicationComment');
const applicationError = document.getElementById('applicationError');
const applicationSubmitBtn = document.getElementById('applicationSubmitBtn');
const applicationCancelBtn = document.getElementById('applicationCancelBtn');
const applicationCloseBtn = document.getElementById('applicationCloseBtn');
const applicationModalText = document.querySelector('.application-modal__text');
const searchFab = document.getElementById('searchFab');
const searchModal = document.getElementById('searchModal');
const searchCloseBtn = document.getElementById('searchCloseBtn');
const contactsFab = document.getElementById('contactsFab');
const languageFab = document.getElementById('languageFab');
const contactsModal = document.getElementById('contactsModal');
const contactsCloseBtn = document.getElementById('contactsCloseBtn');
const contactsList = document.getElementById('contactsList');
const contactsFeedback = document.getElementById('contactsFeedback');
const categoriesContainer = document.getElementById('categories');
const productsContainer = document.getElementById('products');
const searchResultsSection = document.getElementById('searchResultsSection');
const searchResultsContainer = document.getElementById('searchResults');
const searchResultsFeedback = document.getElementById('searchResultsFeedback');
const productsTitle = document.getElementById('productsTitle');
const catalogFeedback = document.getElementById('catalogFeedback');
const categoriesCount = document.getElementById('categoriesCount');
const productsCount = document.getElementById('productsCount');
const currentCategoryName = document.getElementById('currentCategoryName');
const modeChip = document.getElementById('modeChip');
const productSearchInput = document.getElementById('productSearch');

function t(key, params = {}) {
  const dictionary = TRANSLATIONS[state.language] || TRANSLATIONS[DEFAULT_LANGUAGE];
  const template = dictionary[key] ?? TRANSLATIONS[DEFAULT_LANGUAGE][key] ?? key;

  return Object.entries(params).reduce((value, [paramKey, paramValue]) => {
    return value.replaceAll(`{${paramKey}}`, String(paramValue));
  }, template);
}

function setTextContent(node, value) {
  if (node) {
    node.textContent = value;
  }
}

function getSearchButtonText() {
  return state.language === 'ru' ? 'Поиск' : 'Qidiruv';
}

function setLabelText(inputId, value) {
  setTextContent(
    document.querySelector(`label[for="${inputId}"] span`),
    value,
  );
}

function syncViewportHeight() {
  const viewportHeight = window.visualViewport?.height || window.innerHeight;
  document.documentElement.style.setProperty(
    '--app-height',
    `${viewportHeight}px`,
  );
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getLocalizedName(entity) {
  if (!entity) {
    return '';
  }

  const preferred =
    state.language === 'ru'
      ? entity.nameRu || entity.nameUz
      : entity.nameUz || entity.nameRu;

  return String(preferred || '').trim();
}

function getCategoryDisplayName(category) {
  return getLocalizedName(category);
}

function getProductDisplayName(product) {
  return getLocalizedName(product);
}

function getActiveCategory() {
  return state.categories.find((category) => category.id === state.activeCategoryId);
}

function syncActiveCategoryHeading() {
  const activeCategory = getActiveCategory();

  if (!activeCategory) {
    if (productsTitle) {
      productsTitle.textContent = t('products');
    }
    return;
  }

  const categoryName = getCategoryDisplayName(activeCategory);

  if (productsTitle) {
    productsTitle.textContent = t('products_with_category', {
      category: categoryName,
    });
  }

  updateCurrentCategoryLabel(categoryName);
}

function isModalVisible(node) {
  return Boolean(node) && !node.classList.contains('hidden');
}

function syncModalBodyState() {
  document.body.classList.toggle(
    'modal-open',
    isModalVisible(applicationModal) ||
      isModalVisible(contactsModal) ||
      isModalVisible(searchModal),
  );
}

function isSearchModalOpen() {
  return Boolean(searchModal) && !searchModal.classList.contains('hidden');
}

function setSearchModalOpen(isOpen) {
  if (!searchModal || !searchFab) {
    return;
  }

  searchModal.classList.toggle('hidden', !isOpen);
  searchModal.setAttribute('aria-hidden', String(!isOpen));
  searchFab.setAttribute('aria-expanded', String(isOpen));
  syncModalBodyState();
}

function openSearchModal() {
  setSearchModalOpen(true);
  renderSearchResults();

  requestAnimationFrame(() => {
    productSearchInput?.focus();
    productSearchInput?.select();
  });
}

function closeSearchModal() {
  setSearchModalOpen(false);
}

function toggleSearchModal() {
  if (isSearchModalOpen()) {
    closeSearchModal();
    return;
  }

  openSearchModal();
}

if (hasTelegramContext) {
  try {
    tg.ready();
  } catch (error) {
    console.warn('Telegram Web App ready is not available here:', error);
  }

  if (typeof tg?.expand === 'function') {
    try {
      tg.expand();
    } catch (error) {
      console.warn('Telegram Web App expand is not supported here:', error);
    }
  }
}

function getTelegramUser() {
  if (!hasTelegramContext) {
    return null;
  }

  return window.Telegram?.WebApp?.initDataUnsafe?.user || null;
}

function getVisitorId() {
  const storageKey = 'sendvich_web_visitor_id';
  const existingId = window.localStorage.getItem(storageKey);

  if (existingId) {
    return existingId;
  }

  const generatedId =
    typeof crypto?.randomUUID === 'function'
      ? `web-${crypto.randomUUID()}`
      : `web-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;

  window.localStorage.setItem(storageKey, generatedId);
  return generatedId;
}

function getClientProfile() {
  const telegramUser = getTelegramUser();

  if (telegramUser) {
    return {
      mode: 'telegram',
      telegramId: String(telegramUser.id),
      telegramUsername: telegramUser.username || null,
      telegramFirstName: telegramUser.first_name || null,
      telegramLastName: telegramUser.last_name || null,
    };
  }

  return {
    mode: 'browser',
    telegramId: getVisitorId(),
    telegramUsername: 'web-user',
    telegramFirstName: 'Web',
    telegramLastName: 'Visitor',
  };
}

function showUserMessage(message) {
  if (hasTelegramContext && typeof tg?.showAlert === 'function') {
    try {
      tg.showAlert(message);
      return;
    } catch (error) {
      console.warn('Telegram Web App alert is not supported here:', error);
    }
  }

  window.alert(message);
}

function normalizePhoneValue(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  const phoneDigits = digits.startsWith('998') ? digits.slice(3) : digits;

  return `${PHONE_PREFIX}${phoneDigits.slice(0, PHONE_DIGITS_COUNT)}`;
}

function isPhoneComplete(value) {
  return /^\+998\d{9}$/.test(value);
}

function setApplicationError(message = '') {
  if (applicationError) {
    applicationError.textContent = message;
  }
}

function setCatalogFeedback(message = '', isError = false) {
  if (!catalogFeedback) {
    return;
  }

  catalogFeedback.textContent = message;
  catalogFeedback.classList.toggle('is-error', Boolean(message) && isError);
}

function updateModeChip() {
  const profile = getClientProfile();
  document.body.dataset.clientMode = profile.mode;

  if (!modeChip) {
    return;
  }

  modeChip.textContent =
    profile.mode === 'telegram' ? t('telegram_mode') : t('browser_mode');
}

function updateCurrentCategoryLabel(label) {
  if (currentCategoryName) {
    currentCategoryName.textContent = label;
  }
}

function updateApplicationModalDescription() {
  if (!applicationModalText) {
    return;
  }

  const profile = getClientProfile();
  applicationModalText.textContent =
    profile.mode === 'telegram'
      ? t('application_description_telegram')
      : t('application_description_browser');
}

function updateSubmitButtonState() {
  if (!applicationSubmitBtn || !applicationPhoneInput) {
    return;
  }

  const isLoading = applicationSubmitBtn.dataset.loading === 'true';
  applicationSubmitBtn.disabled =
    isLoading ||
    !state.currentApplicationRequest ||
    !isPhoneComplete(applicationPhoneInput.value);
  applicationSubmitBtn.textContent = isLoading
    ? t('loading_submit')
    : t('submit_request');
}

function resetApplicationForm() {
  if (!applicationForm || !applicationPhoneInput || !applicationCommentInput) {
    return;
  }

  applicationForm.reset();
  applicationPhoneInput.value = PHONE_PREFIX;
  applicationCommentInput.value = '';

  if (applicationSubmitBtn) {
    applicationSubmitBtn.dataset.loading = 'false';
  }

  setApplicationError('');
  updateSubmitButtonState();
}

function updateStaticTranslations() {
  document.documentElement.lang = state.language;
  document.title = t('page_title');

  setTextContent(document.querySelector('.categories-rail__kicker'), t('showcase'));
  setTextContent(document.querySelector('.panel-kicker'), t('showcase'));
  setTextContent(searchFab?.querySelector('.contacts-fab__text'), getSearchButtonText());
  searchFab?.setAttribute('aria-label', t('search_label'));
  setTextContent(document.querySelector('.search-modal__kicker'), getSearchButtonText());
  setTextContent(document.getElementById('searchModalTitle'), t('search_label'));
  setTextContent(document.querySelector('.search-shell__label'), t('search_label'));
  setTextContent(
    document.querySelector('#searchResultsSection h3'),
    t('search_results'),
  );

  if (productSearchInput) {
    productSearchInput.placeholder = t('search_placeholder');
  }

  if (!state.activeCategoryId && productsTitle) {
    productsTitle.textContent = t('products');
  }

  if (contactsFab) {
    setTextContent(contactsFab.querySelector('.contacts-fab__text'), t('contacts'));
    contactsFab.setAttribute('aria-label', t('open_contacts'));
  }

  searchCloseBtn?.setAttribute('aria-label', t('close'));

  if (languageFab) {
    setTextContent(languageFab.querySelector('.contacts-fab__text'), t('language'));
    languageFab.setAttribute('aria-label', t('switch_language'));
  }

  if (applicationCloseBtn) {
    applicationCloseBtn.setAttribute('aria-label', t('close'));
  }

  setTextContent(
    document.querySelector('.application-modal__kicker'),
    t('application_kicker'),
  );

  if (!state.currentApplicationRequest && applicationModalTitle) {
    applicationModalTitle.textContent = t('leave_request');
  }

  updateApplicationModalDescription();

  setLabelText('applicationPhone', t('phone'));
  setLabelText('applicationComment', t('comment'));

  if (applicationCommentInput) {
    applicationCommentInput.placeholder = t('comment_placeholder');
  }

  setTextContent(applicationCancelBtn, t('cancel'));

  if (contactsCloseBtn) {
    contactsCloseBtn.setAttribute('aria-label', t('close_contacts'));
  }

  setTextContent(
    document.querySelector('.contacts-modal__kicker'),
    t('contacts_kicker'),
  );
  setTextContent(document.getElementById('contactsModalTitle'), t('contacts'));
  setTextContent(
    document.getElementById('contactsModalDescription'),
    t('contacts_description'),
  );
}

function setLanguage(language) {
  const normalizedLanguage = language === 'ru' ? 'ru' : 'uz';
  state.language = normalizedLanguage;
  window.localStorage.setItem(LANGUAGE_STORAGE_KEY, normalizedLanguage);

  updateStaticTranslations();
  updateModeChip();
  updateSubmitButtonState();
  renderCategories();
  syncActiveCategoryHeading();
  renderContacts();
  renderSearchResults();
  renderProducts();
}

function toggleLanguage() {
  setLanguage(state.language === 'uz' ? 'ru' : 'uz');
}

function getContactInitials(name) {
  const initials = String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  return initials || 'CT';
}

function renderContactAvatar(contact) {
  if (contact?.photoName) {
    return `
      <div class="contact-mini-card__photo">
        <img src="${escapeHtml(contact.photoName)}" alt="${escapeHtml(contact.name || t('contacts'))}" loading="lazy" decoding="async" />
      </div>
    `;
  }

  return `
    <div class="contact-mini-card__photo contact-mini-card__photo--fallback" aria-hidden="true">
      <span>${escapeHtml(getContactInitials(contact?.name))}</span>
    </div>
  `;
}

function renderContacts() {
  if (!contactsList || !contactsFeedback) {
    return;
  }

  if (state.contactsLoading) {
    contactsFeedback.textContent = t('loading_contacts');
    contactsFeedback.classList.remove('is-error');
    contactsList.innerHTML = '';
    return;
  }

  if (state.contactsError) {
    contactsFeedback.textContent = state.contactsError;
    contactsFeedback.classList.add('is-error');
    contactsList.innerHTML = '';
    return;
  }

  contactsFeedback.textContent = '';
  contactsFeedback.classList.remove('is-error');

  if (!state.contacts.length) {
    contactsList.innerHTML = `
      <article class="contacts-empty">
        <h3>${escapeHtml(t('contacts_empty_title'))}</h3>
        <p>${escapeHtml(t('contacts_empty_text'))}</p>
      </article>
    `;
    return;
  }

  contactsList.innerHTML = state.contacts
    .map((contact) => {
      return `
        <article class="contact-mini-card">
          ${renderContactAvatar(contact)}
          <div class="contact-mini-card__body">
            <h3 class="contact-mini-card__name">${escapeHtml(contact.name)}</h3>
            <p class="contact-mini-card__position">${escapeHtml(contact.position || t('contact_position_fallback'))}</p>
            <span class="contact-mini-card__phone">${escapeHtml(contact.phoneNumber || '-')}</span>
          </div>
        </article>
      `;
    })
    .join('');
}

function openContactsModal() {
  if (!contactsModal) {
    return;
  }

  renderContacts();
  contactsModal.classList.remove('hidden');
  syncModalBodyState();
}

function closeContactsModal() {
  if (!contactsModal) {
    return;
  }

  contactsModal.classList.add('hidden');
  syncModalBodyState();
}

function formatPrice(value) {
  const amount = Number(value);

  if (!Number.isFinite(amount) || amount <= 0) {
    return t('price_pending');
  }

  const locale = state.language === 'uz' ? 'uz-UZ' : 'ru-RU';
  return `${amount.toLocaleString(locale)} ${t('currency_suffix')}`;
}

function updateUrlCategory(categoryId) {
  const url = new URL(window.location.href);

  if (categoryId) {
    url.searchParams.set('category', String(categoryId));
  } else {
    url.searchParams.delete('category');
  }

  window.history.replaceState({}, '', url);
}

function getPreferredCategoryId() {
  const categoryFromUrl = Number(
    new URL(window.location.href).searchParams.get('category'),
  );
  return Number.isFinite(categoryFromUrl) && categoryFromUrl > 0
    ? categoryFromUrl
    : null;
}

function setCounters() {
  if (categoriesCount) {
    categoriesCount.textContent = String(state.categories.length);
  }

  if (productsCount) {
    productsCount.textContent = String(state.products.length);
  }
}

function updateCatalogSummary() {
  if (!state.products.length) {
    setCatalogFeedback(t('category_empty'));
    return;
  }

  setCatalogFeedback(t('shown_products', { count: state.products.length }));
}

function scrollActiveCategoryIntoView() {
  if (!categoriesContainer) {
    return;
  }

  const activeButton = categoriesContainer.querySelector(
    '.category-card.is-active',
  );

  activeButton?.scrollIntoView({
    behavior: 'smooth',
    block: 'nearest',
    inline: 'center',
  });
}

function setupCategoriesRailInteraction() {
  if (!categoriesContainer) {
    return;
  }

  const dragState = {
    active: false,
    moved: false,
    startX: 0,
    startScrollLeft: 0,
    pointerId: null,
    suppressClick: false,
  };

  const hasOverflow = () =>
    categoriesContainer.scrollWidth > categoriesContainer.clientWidth + 4;

  const stopDrag = () => {
    if (!dragState.active) {
      return;
    }

    if (
      dragState.pointerId !== null &&
      categoriesContainer.hasPointerCapture?.(dragState.pointerId)
    ) {
      categoriesContainer.releasePointerCapture(dragState.pointerId);
    }

    dragState.active = false;
    dragState.pointerId = null;
    categoriesContainer.classList.remove('is-dragging');

    if (dragState.moved) {
      dragState.suppressClick = true;
      window.setTimeout(() => {
        dragState.suppressClick = false;
      }, 0);
    }
  };

  categoriesContainer.addEventListener(
    'wheel',
    (event) => {
      if (!hasOverflow()) {
        return;
      }

      const delta =
        Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;

      if (!delta) {
        return;
      }

      categoriesContainer.scrollLeft += delta;
      event.preventDefault();
    },
    { passive: false },
  );

  categoriesContainer.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'touch' || event.button !== 0 || !hasOverflow()) {
      return;
    }

    dragState.active = true;
    dragState.moved = false;
    dragState.startX = event.clientX;
    dragState.startScrollLeft = categoriesContainer.scrollLeft;
    dragState.pointerId = event.pointerId;
    categoriesContainer.classList.add('is-dragging');
    categoriesContainer.setPointerCapture?.(event.pointerId);
  });

  categoriesContainer.addEventListener('pointermove', (event) => {
    if (!dragState.active) {
      return;
    }

    const deltaX = event.clientX - dragState.startX;

    if (!dragState.moved && Math.abs(deltaX) > 6) {
      dragState.moved = true;
    }

    if (!dragState.moved) {
      return;
    }

    categoriesContainer.scrollLeft = dragState.startScrollLeft - deltaX;
    event.preventDefault();
  });

  categoriesContainer.addEventListener('pointerup', stopDrag);
  categoriesContainer.addEventListener('pointercancel', stopDrag);
  categoriesContainer.addEventListener('lostpointercapture', stopDrag);
  categoriesContainer.addEventListener(
    'click',
    (event) => {
      if (!dragState.suppressClick) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      dragState.suppressClick = false;
    },
    true,
  );
}

function openApplicationModal(product, button) {
  if (
    !applicationModal ||
    !applicationModalTitle ||
    !applicationPhoneInput ||
    !applicationSubmitBtn
  ) {
    return;
  }

  state.currentApplicationRequest = { product, button };
  applicationModalTitle.textContent = getProductDisplayName(product);
  updateApplicationModalDescription();
  resetApplicationForm();
  applicationModal.classList.remove('hidden');
  syncModalBodyState();

  requestAnimationFrame(() => {
    applicationPhoneInput.focus();
    applicationPhoneInput.setSelectionRange(
      applicationPhoneInput.value.length,
      applicationPhoneInput.value.length,
    );
  });
}

function closeApplicationModal() {
  if (
    !applicationModal ||
    (applicationSubmitBtn && applicationSubmitBtn.dataset.loading === 'true')
  ) {
    return;
  }

  state.currentApplicationRequest = null;
  resetApplicationForm();
  if (applicationModalTitle) {
    applicationModalTitle.textContent = t('leave_request');
  }
  updateApplicationModalDescription();
  applicationModal.classList.add('hidden');
  syncModalBodyState();
}

function syncPhoneInput() {
  if (!applicationPhoneInput) {
    return;
  }

  applicationPhoneInput.value = normalizePhoneValue(
    applicationPhoneInput.value,
  );

  if (applicationPhoneInput.value === PHONE_PREFIX) {
    setApplicationError('');
  } else if (!isPhoneComplete(applicationPhoneInput.value)) {
    setApplicationError(t('enter_full_phone'));
  } else {
    setApplicationError('');
  }

  updateSubmitButtonState();
}

async function readResponseBody(response) {
  const contentType = response.headers.get('content-type') || '';

  if (contentType.includes('application/json')) {
    return response.json();
  }

  return response.text();
}

async function requestJson(url) {
  const response = await fetch(url);
  const responseBody = await readResponseBody(response);

  if (!response.ok) {
    const message =
      typeof responseBody === 'object' && responseBody?.message
        ? Array.isArray(responseBody.message)
          ? responseBody.message.join(', ')
          : responseBody.message
        : t('data_load_failed');

    throw new Error(message);
  }

  return responseBody;
}

async function loadContacts() {
  state.contactsLoading = true;
  state.contactsError = '';
  renderContacts();

  try {
    const contacts = await requestJson('/contacts/get-all');
    state.contacts = Array.isArray(contacts) ? contacts : [];
  } catch (error) {
    state.contacts = [];
    state.contactsError =
      error instanceof Error ? error.message : t('contacts_load_failed');
  } finally {
    state.contactsLoading = false;
    renderContacts();
  }
}

function renderCategories() {
  if (!categoriesContainer) {
    return;
  }

  categoriesContainer.innerHTML = '';

  state.categories.forEach((category) => {
    const isActive = category.id === state.activeCategoryId;
    const button = document.createElement('button');

    button.type = 'button';
    button.className = 'category-card';
    button.dataset.categoryId = String(category.id);
    button.classList.toggle('is-active', isActive);
    button.setAttribute('aria-pressed', String(isActive));
    button.innerHTML = `
      <span class="category-card__shine"></span>
      <span class="category-card__body">
        <span class="category-card__name">${escapeHtml(getCategoryDisplayName(category))}</span>
      </span>
    `;

    button.addEventListener('click', async () => {
      if (category.id === state.activeCategoryId) {
        return;
      }

      await activateCategory(category.id);
    });

    categoriesContainer.appendChild(button);
  });

  scrollActiveCategoryIntoView();
}

function renderEmptyProducts(title, description) {
  if (!productsContainer) {
    return;
  }

  productsContainer.classList.remove('product-grid--single');
  productsContainer.innerHTML = `
    <article class="product-empty">
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(description)}</p>
    </article>
  `;
}

function createProductCard(product, showCategory = false) {
  const card = document.createElement('article');
  const imageSrc = product.photo || FALLBACK_IMAGE;
  const productName = getProductDisplayName(product);
  const categoryName =
    getCategoryDisplayName(product.category) || t('without_category');

  card.className = 'product-card';
  card.innerHTML = `
    <div class="product-card__media">
      <img
        src="${escapeHtml(imageSrc)}"
        alt="${escapeHtml(productName)}"
        loading="lazy"
        decoding="async"
      />
    </div>

    <div class="product-card__body">
      <div class="product-card__meta">
        <span class="product-card__article">
          ${escapeHtml(t('article'))}: ${escapeHtml(product.article || '-')}
        </span>
        ${
          showCategory
            ? `<span class="product-card__mode">${escapeHtml(categoryName)}</span>`
            : ''
        }
      </div>

      <div>
        <h3 class="product-card__name">${escapeHtml(productName)}</h3>
      </div>

      <div class="product-card__footer">
        <span class="price">${escapeHtml(formatPrice(product.price))}</span>
        <button class="order-btn" type="button">${escapeHtml(t('leave_request'))}</button>
      </div>
    </div>
  `;

  const orderButton = card.querySelector('.order-btn');
  if (orderButton) {
    orderButton.setAttribute(
      'aria-label',
      `${t('leave_request')} ${productName}`,
    );
    orderButton.addEventListener('click', () =>
      openApplicationModal(product, orderButton),
    );
  }

  return card;
}

function renderSearchResults() {
  if (!searchResultsSection || !searchResultsContainer || !searchResultsFeedback) {
    return;
  }

  const query = productSearchInput?.value.trim() || '';

  if (!query) {
    searchResultsSection.classList.add('hidden');
    searchResultsContainer.innerHTML = '';
    searchResultsContainer.classList.remove('product-grid--single');
    searchResultsFeedback.textContent = '';
    return;
  }

  searchResultsSection.classList.remove('hidden');
  searchResultsContainer.classList.toggle(
    'product-grid--single',
    state.searchResults.length === 1,
  );

  if (!state.searchResults.length) {
    searchResultsFeedback.textContent = t('search_not_found', { query });
    searchResultsContainer.innerHTML = `
      <article class="product-empty">
        <h3>${escapeHtml(t('search_empty_title'))}</h3>
        <p>${escapeHtml(t('search_empty_text'))}</p>
      </article>
    `;
    return;
  }

  searchResultsFeedback.textContent = t('search_found', {
    count: state.searchResults.length,
  });
  searchResultsContainer.innerHTML = '';
  state.searchResults.forEach((product) => {
    searchResultsContainer.appendChild(createProductCard(product, true));
  });
}

function filterProducts() {
  const query = productSearchInput?.value.trim().toLowerCase() || '';

  if (!query) {
    state.searchResults = [];
    renderSearchResults();
    return;
  }

  state.searchResults = state.allProducts.filter((product) => {
    const haystack =
      `${product.nameRu ?? ''} ${product.nameUz ?? ''} ${product.article ?? ''}`
        .toLowerCase()
        .trim();

    return haystack.includes(query);
  });

  renderSearchResults();
}

function renderProducts() {
  if (!productsContainer) {
    return;
  }

  setCounters();
  updateCatalogSummary();

  if (!state.products.length) {
    renderEmptyProducts(t('search_empty_title'), t('category_empty'));
    return;
  }

  productsContainer.classList.toggle(
    'product-grid--single',
    state.products.length === 1,
  );
  productsContainer.innerHTML = '';

  state.products.forEach((product) => {
    productsContainer.appendChild(createProductCard(product));
  });
}

async function loadProducts(categoryId) {
  const category = state.categories.find((item) => item.id === categoryId);
  const categoryName = getCategoryDisplayName(category);

  if (productsTitle) {
    productsTitle.textContent = t('products_with_category', {
      category: categoryName,
    });
  }

  updateCurrentCategoryLabel(categoryName);
  setCatalogFeedback(t('loading_products'));

  try {
    const products = await requestJson(`/products/get_category/${categoryId}`);
    state.products = Array.isArray(products) ? products : [];
    renderProducts();
  } catch (error) {
    state.products = [];
    setCounters();
    renderEmptyProducts(
      t('products_load_failed_title'),
      t('products_load_failed_text'),
    );
    setCatalogFeedback(
      error instanceof Error ? error.message : t('products_load_failed'),
      true,
    );
  }
}

async function loadAllProducts() {
  const products = await requestJson('/products/public');
  state.allProducts = Array.isArray(products) ? products : [];

  if (productSearchInput?.value.trim()) {
    filterProducts();
  }
}

async function activateCategory(categoryId) {
  const category = state.categories.find((item) => item.id === categoryId);

  if (!category) {
    return;
  }

  state.activeCategoryId = categoryId;
  renderCategories();
  updateUrlCategory(categoryId);
  await loadProducts(categoryId);
}

async function loadCategories() {
  setCatalogFeedback(t('loading_categories'));
  updateCurrentCategoryLabel(t('catalog_loading'));

  try {
    const categories = await requestJson('/api/categories/public');
    state.categories = Array.isArray(categories) ? categories : [];

    if (!state.categories.length) {
      renderCategories();
      state.products = [];
      state.allProducts = [];
      state.searchResults = [];
      setCounters();
      updateCurrentCategoryLabel(t('categories_empty_label'));
      renderEmptyProducts(
        t('categories_empty_title'),
        t('categories_empty_text'),
      );
      setCatalogFeedback(t('categories_not_created'));
      renderSearchResults();
      return;
    }

    const preferredCategoryId = getPreferredCategoryId();
    const initialCategory =
      state.categories.find((item) => item.id === preferredCategoryId) ||
      state.categories[0];

    state.activeCategoryId = initialCategory.id;
    renderCategories();

    await Promise.all([
      loadProducts(initialCategory.id),
      loadAllProducts(),
    ]);
  } catch (error) {
    state.categories = [];
    state.products = [];
    state.allProducts = [];
    state.searchResults = [];
    setCounters();
    updateCurrentCategoryLabel(t('catalog_unavailable'));
    renderEmptyProducts(
      t('catalog_not_loaded'),
      t('catalog_not_loaded_text'),
    );
    setCatalogFeedback(
      error instanceof Error ? error.message : t('categories_load_failed'),
      true,
    );
    renderSearchResults();
  }
}

async function submitApplicationForm(event) {
  event.preventDefault();

  if (
    !state.currentApplicationRequest ||
    !applicationPhoneInput ||
    !applicationCommentInput ||
    !applicationSubmitBtn
  ) {
    return;
  }

  const telephone = normalizePhoneValue(applicationPhoneInput.value);
  applicationPhoneInput.value = telephone;

  if (!isPhoneComplete(telephone)) {
    setApplicationError(t('enter_full_phone'));
    updateSubmitButtonState();
    applicationPhoneInput.focus();
    return;
  }

  const { product, button } = state.currentApplicationRequest;
  const comment = applicationCommentInput.value.trim();
  const profile = getClientProfile();
  const commentWithMode =
    profile.mode === 'browser'
      ? [comment, '[Источник: web]'].filter(Boolean).join(' ')
      : comment || null;

  applicationSubmitBtn.dataset.loading = 'true';
  updateSubmitButtonState();
  setApplicationError('');
  button.disabled = true;
  button.textContent = t('order_loading');

  try {
    const response = await fetch('/applications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        productId: product.id,
        telegramId: profile.telegramId,
        telegramUsername: profile.telegramUsername,
        telegramFirstName: profile.telegramFirstName,
        telegramLastName: profile.telegramLastName,
        comment: commentWithMode,
        telephone,
      }),
    });

    const responseBody = await readResponseBody(response);

    if (!response.ok) {
      const message =
        typeof responseBody === 'object' && responseBody?.message
          ? Array.isArray(responseBody.message)
            ? responseBody.message.join(', ')
            : responseBody.message
          : t('request_send_failed');

      throw new Error(message);
    }

    button.textContent = t('order_sent');
    applicationSubmitBtn.dataset.loading = 'false';
    closeApplicationModal();
    showUserMessage(t('order_sent'));
  } catch (error) {
    button.disabled = false;
    button.textContent = t('leave_request');
    applicationSubmitBtn.dataset.loading = 'false';
    setApplicationError(
      error instanceof Error ? error.message : t('request_send_failed'),
    );
    updateSubmitButtonState();
  }
}

applicationPhoneInput?.addEventListener('input', syncPhoneInput);
applicationPhoneInput?.addEventListener('focus', () => {
  applicationPhoneInput.value = normalizePhoneValue(
    applicationPhoneInput.value,
  );
  applicationPhoneInput.setSelectionRange(
    applicationPhoneInput.value.length,
    applicationPhoneInput.value.length,
  );
});

productSearchInput?.addEventListener('input', filterProducts);
applicationForm?.addEventListener('submit', submitApplicationForm);
applicationCancelBtn?.addEventListener('click', closeApplicationModal);
applicationCloseBtn?.addEventListener('click', closeApplicationModal);
searchFab?.addEventListener('click', toggleSearchModal);
searchCloseBtn?.addEventListener('click', closeSearchModal);
contactsFab?.addEventListener('click', openContactsModal);
languageFab?.addEventListener('click', toggleLanguage);
contactsCloseBtn?.addEventListener('click', closeContactsModal);
applicationModal?.addEventListener('click', (event) => {
  if (event.target === applicationModal) {
    closeApplicationModal();
  }
});
contactsModal?.addEventListener('click', (event) => {
  if (event.target === contactsModal) {
    closeContactsModal();
  }
});
searchModal?.addEventListener('click', (event) => {
  if (event.target === searchModal) {
    closeSearchModal();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') {
    return;
  }

  if (applicationModal && !applicationModal.classList.contains('hidden')) {
    closeApplicationModal();
    return;
  }

  if (contactsModal && !contactsModal.classList.contains('hidden')) {
    closeContactsModal();
    return;
  }

  if (searchModal && !searchModal.classList.contains('hidden')) {
    closeSearchModal();
  }
});

syncViewportHeight();
updateStaticTranslations();
updateModeChip();
setupCategoriesRailInteraction();
window.addEventListener('resize', syncViewportHeight);
window.visualViewport?.addEventListener('resize', syncViewportHeight);

resetApplicationForm();
loadContacts();
loadCategories();
