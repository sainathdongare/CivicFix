/* CivicFix — Shared API, Auth & UI Helpers */
(function () {
  const TOKEN_KEY = 'civicfix_token';
  const USER_KEY = 'civicfix_user';

  function escapeHtml(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function getToken() {
    return localStorage.getItem(TOKEN_KEY) || '';
  }

  function getUser() {
    try {
      const raw = localStorage.getItem(USER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_err) {
      return null;
    }
  }

  function setSession(token, user) {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  }

  function clearSession() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  }

  async function apiFetch(url, options = {}) {
    const token = getToken();
    const headers = Object.assign(
      { 'Content-Type': 'application/json' },
      options.headers || {}
    );
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(url, {
      ...options,
      headers,
      credentials: 'same-origin',
    });

    let data = {};
    try {
      data = await response.json();
    } catch (_err) {
      data = {};
    }

    if (!response.ok) {
      const err = new Error(data.error || `Request failed (${response.status})`);
      err.status = response.status;
      err.data = data;
      throw err;
    }
    return data;
  }

  function ensureToastContainer() {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      container.setAttribute('aria-live', 'polite');
      document.body.appendChild(container);
    }
    return container;
  }

  function showToast(message, type = 'info') {
    const container = ensureToastContainer();
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, 3400);
  }

  function statusBadgeClass(status) {
    if (status === 'Resolved') return 'badge-resolved';
    if (status === 'In Progress') return 'badge-progress';
    return 'badge-pending';
  }

  function priorityClass(priority) {
    return `priority-${String(priority || 'Medium').toLowerCase()}`;
  }

  function formatDate(isoString) {
    if (!isoString) return '—';
    const normalized = isoString.includes('T') ? isoString : `${isoString.replace(' ', 'T')}Z`;
    const date = new Date(normalized);
    if (Number.isNaN(date.getTime())) return isoString;
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  }

  function formatDateTime(isoString) {
    if (!isoString) return '—';
    const normalized = isoString.includes('T') ? isoString : `${isoString.replace(' ', 'T')}Z`;
    const date = new Date(normalized);
    if (Number.isNaN(date.getTime())) return isoString;
    return date.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }

  function getInitials(name) {
    return String(name || 'U')
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0] || '')
      .join('')
      .toUpperCase();
  }

  async function logout() {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch (_err) {
      // Clear local session regardless
    }
    clearSession();
    showToast('Signed out successfully.', 'info');
    setTimeout(() => {
      window.location.href = '/';
    }, 300);
  }

  function renderNavbar() {
    const actionsEl = document.getElementById('nav-actions');
    const navEl = document.getElementById('main-navbar');
    const toggleBtn = document.getElementById('nav-toggle');

    if (toggleBtn && navEl) {
      toggleBtn.onclick = () => navEl.classList.toggle('menu-open');
    }

    const currentPath = window.location.pathname;
    document.querySelectorAll('.nav-link').forEach((link) => {
      const href = link.getAttribute('href');
      if (href === currentPath || (href === '/' && (currentPath === '/' || currentPath === '/index.html'))) {
        link.classList.add('active');
      } else {
        link.classList.remove('active');
      }
    });

    if (!actionsEl) return;
    const user = getUser();

    if (user) {
      const roleClass = user.role === 'admin' ? 'role-pill admin' : 'role-pill';
      actionsEl.innerHTML = `
        <span class="user-chip" title="${escapeHtml(user.email)}">
          <span class="user-avatar">${escapeHtml(getInitials(user.name))}</span>
          <span>${escapeHtml(user.name.split(' ')[0])}</span>
          <span class="${roleClass}">${escapeHtml(user.role)}</span>
        </span>
        <button type="button" class="btn btn-secondary btn-sm" id="logout-btn">Logout</button>
      `;
      const logoutBtn = document.getElementById('logout-btn');
      if (logoutBtn) logoutBtn.addEventListener('click', logout);
    } else {
      actionsEl.innerHTML = `
        <a href="/login" class="btn btn-ghost btn-sm">Sign In</a>
        <a href="/register" class="btn btn-primary btn-sm">Get Started</a>
      `;
    }
  }

  async function refreshUserSession() {
    if (!getToken()) return null;
    try {
      const { user } = await apiFetch('/api/auth/me');
      localStorage.setItem(USER_KEY, JSON.stringify(user));
      renderNavbar();
      return user;
    } catch (_err) {
      clearSession();
      renderNavbar();
      return null;
    }
  }

  function renderResourceCardHtml(resource) {
    if (!resource) {
      return '<p class="form-hint">Select a complaint category to view local helplines and sustainability guidance.</p>';
    }

    const helplinesHtml = (resource.helplines || [])
      .map(
        (h) => `
        <div class="helpline-item">
          <div>
            <div class="helpline-label">${escapeHtml(h.label)}</div>
            <div class="helpline-hours">${escapeHtml(h.hours)}</div>
          </div>
          <div class="helpline-contact">${escapeHtml(h.contact)}</div>
        </div>`
      )
      .join('');

    const tipsHtml = (resource.tips || [])
      .map((t) => `<li>${escapeHtml(t)}</li>`)
      .join('');

    const sdgTipsHtml = (resource.sustainability || [])
      .map((s) => `<li>${escapeHtml(s)}</li>`)
      .join('');

    return `
      <div class="resource-sdg-tag">${escapeHtml(resource.sdgTarget)}</div>
      <h3 style="margin:0 0 8px;">${escapeHtml(resource.category)}</h3>
      <p style="font-size:0.9rem;color:var(--text-secondary);margin:0;">${escapeHtml(resource.summary)}</p>

      <div class="resource-section">
        <h4>Civic Helplines & Desks</h4>
        ${helplinesHtml}
      </div>

      <div class="resource-section">
        <h4>Municipal Reporting Tips</h4>
        <ul class="tip-list">${tipsHtml}</ul>
      </div>

      <div class="resource-section">
        <h4>SDG 11 Sustainability Guide</h4>
        <ul class="tip-list">${sdgTipsHtml}</ul>
      </div>
    `;
  }

  document.addEventListener('DOMContentLoaded', () => {
    renderNavbar();
    refreshUserSession();
  });

  window.CivicFix = {
    escapeHtml,
    getToken,
    getUser,
    setSession,
    clearSession,
    apiFetch,
    showToast,
    statusBadgeClass,
    priorityClass,
    formatDate,
    formatDateTime,
    renderNavbar,
    refreshUserSession,
    renderResourceCardHtml,
    logout,
  };
})();

