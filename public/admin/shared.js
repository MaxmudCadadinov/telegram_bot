const STORAGE_KEYS = {
  accessToken: 'accessToken',
  refreshToken: 'refreshToken',
  adminId: 'adminId',
  adminName: 'adminName',
  adminLogin: 'adminLogin',
};

export const ADMIN_ROUTES = {
  login: '/admin/login.html',
  products: '/admin/products.html',
  categories: '/admin/categories.html',
  orders: '/admin/orders.html',
  contacts: '/admin/contacts.html',
  security: '/admin/security.html',
};

function parseResponseBody(response) {
  const contentType = response.headers.get('content-type') || '';
  return contentType.includes('application/json')
    ? response.json()
    : response.text();
}

export function getAdminSession() {
  return {
    accessToken: window.localStorage.getItem(STORAGE_KEYS.accessToken),
    refreshToken: window.localStorage.getItem(STORAGE_KEYS.refreshToken),
    adminId: window.localStorage.getItem(STORAGE_KEYS.adminId),
    adminName: window.localStorage.getItem(STORAGE_KEYS.adminName),
    adminLogin: window.localStorage.getItem(STORAGE_KEYS.adminLogin),
  };
}

export function setAdminSession(admin) {
  if (!admin) {
    return;
  }

  window.localStorage.removeItem(STORAGE_KEYS.accessToken);
  window.localStorage.removeItem(STORAGE_KEYS.refreshToken);
  window.localStorage.setItem(STORAGE_KEYS.adminId, String(admin.id ?? ''));
  window.localStorage.setItem(STORAGE_KEYS.adminName, String(admin.name ?? ''));
  window.localStorage.setItem(
    STORAGE_KEYS.adminLogin,
    String(admin.login ?? ''),
  );
}

export function clearAdminSession() {
  Object.values(STORAGE_KEYS).forEach((key) =>
    window.localStorage.removeItem(key),
  );
}

export function ensureAdminSession() {
  const session = getAdminSession();

  if (!session.adminId) {
    window.location.replace(ADMIN_ROUTES.login);
    throw new Error('Admin session is required');
  }

  return session;
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getErrorMessage(responseBody, fallback) {
  if (typeof responseBody === 'object' && responseBody?.message) {
    return Array.isArray(responseBody.message)
      ? responseBody.message.join(', ')
      : responseBody.message;
  }

  if (typeof responseBody === 'string' && responseBody.trim()) {
    return responseBody;
  }

  return fallback;
}

export async function apiRequest(url, options = {}) {
  const headers = new Headers(options.headers || {});

  if (
    !(options.body instanceof FormData) &&
    options.body !== undefined &&
    !headers.has('Content-Type')
  ) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(url, {
    ...options,
    headers,
    credentials: 'same-origin',
  });

  const responseBody = await parseResponseBody(response);

  if (response.status === 401) {
    clearAdminSession();
    window.location.replace(ADMIN_ROUTES.login);
    throw new Error('Сессия истекла');
  }

  if (!response.ok) {
    throw new Error(
      getErrorMessage(responseBody, 'Не удалось выполнить запрос'),
    );
  }

  return responseBody;
}

export function formatPrice(value) {
  if (!value) {
    return 'Цена не указана';
  }

  return `${Number(value).toLocaleString('ru-RU')} сум`;
}

export function formatDate(value) {
  try {
    return new Date(value).toLocaleString('ru-RU');
  } catch {
    return String(value ?? '-');
  }
}

export function getStatusMeta(status) {
  if (status === 'in_progress') {
    return {
      label: 'В работе',
      className: 'status-pill status-pill--in-progress',
    };
  }

  if (status === 'done') {
    return { label: 'Завершена', className: 'status-pill status-pill--done' };
  }

  return { label: 'Новая', className: 'status-pill status-pill--new' };
}

export function getTelegramHref(application) {
  const username =
    typeof application?.telegramUsername === 'string'
      ? application.telegramUsername.replace(/^@/, '').trim()
      : '';

  if (username) {
    return `https://t.me/${username}`;
  }

  if (application?.telegramId) {
    return `tg://openmessage?user_id=${application.telegramId}`;
  }

  return '';
}

export function renderEmptyState(
  title,
  description,
  actionLabel = '',
  actionHref = '',
) {
  const actionHtml =
    actionLabel && actionHref
      ? `<a class="button button--primary" href="${actionHref}">${escapeHtml(actionLabel)}</a>`
      : '';

  return `
    <section class="empty-state">
      <h3>${escapeHtml(title)}</h3>
      <p>${escapeHtml(description)}</p>
      ${actionHtml}
    </section>
  `;
}

export function setFeedback(node, message = '', type = '') {
  if (!node) {
    return;
  }

  node.textContent = message;
  node.classList.remove('is-error', 'is-success');

  if (type) {
    node.classList.add(type);
  }
}

export function updateSearchParam(key, value) {
  const url = new URL(window.location.href);

  if (value === null || value === undefined || value === '') {
    url.searchParams.delete(key);
  } else {
    url.searchParams.set(key, String(value));
  }

  window.history.replaceState({}, '', url);
}

function bindShellToggle() {
  const toggle = document.getElementById('shellToggle');
  const sidebar = document.getElementById('adminSidebar');
  const overlay = document.getElementById('shellOverlay');

  if (!toggle || !sidebar || !overlay) {
    return;
  }

  const closeSidebar = () => {
    sidebar.classList.remove('is-open');
    overlay.classList.remove('is-visible');
  };

  toggle.addEventListener('click', () => {
    sidebar.classList.toggle('is-open');
    overlay.classList.toggle('is-visible');
  });

  overlay.addEventListener('click', closeSidebar);

  document.querySelectorAll('.admin-nav__link').forEach((link) => {
    link.addEventListener('click', closeSidebar);
  });
}

function bindLogout() {
  document.querySelectorAll('[data-action="logout"]').forEach((button) => {
    button.addEventListener('click', async () => {
      const session = getAdminSession();

      try {
        if (session.adminId) {
          await fetch('/auth/logout', {
            method: 'POST',
            credentials: 'same-origin',
          });
        }
      } catch {}

      clearAdminSession();
      window.location.replace(ADMIN_ROUTES.login);
    });
  });
}

export function initAdminShell(activePage) {
  const session = ensureAdminSession();
  const adminNameNode = document.getElementById('adminName');

  if (adminNameNode) {
    adminNameNode.textContent = session.adminName || 'Администратор';
  }

  document.querySelectorAll('.admin-nav__link').forEach((link) => {
    link.classList.toggle('is-active', link.dataset.page === activePage);
  });

  bindShellToggle();
  bindLogout();
  return session;
}
