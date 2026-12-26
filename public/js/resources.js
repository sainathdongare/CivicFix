/* CivicFix — Dedicated Civic Resources & SDG 11 Recommendations page */
(function () {
  const { apiFetch, escapeHtml, renderResourceCardHtml } = window.CivicFix;

  let allResources = {};
  let categories = [];

  function selectCategory(category) {
    const detailEl = document.getElementById('resource-detail');
    const resource = allResources[category];
    detailEl.innerHTML = renderResourceCardHtml(resource);

    document.querySelectorAll('#resource-tabs .tab-btn').forEach((btn) => {
      const active = btn.dataset.category === category;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
    });
  }

  async function initResourcesPage() {
    const tabsEl = document.getElementById('resource-tabs');
    const detailEl = document.getElementById('resource-detail');

    try {
      const data = await apiFetch('/api/resources');
      categories = data.categories || [];
      allResources = data.resources || {};

      tabsEl.innerHTML = categories
        .map(
          (cat) => `
          <button type="button" class="tab-btn" role="tab" data-category="${escapeHtml(cat)}">
            ${escapeHtml(cat)}
          </button>`
        )
        .join('');

      tabsEl.querySelectorAll('.tab-btn').forEach((btn) => {
        btn.addEventListener('click', () => selectCategory(btn.dataset.category));
      });

      const params = new URLSearchParams(window.location.search);
      const requested = params.get('category');
      const initial = requested && allResources[requested] ? requested : categories[0];
      if (initial) selectCategory(initial);
    } catch (err) {
      detailEl.innerHTML = `<div class="alert alert-error visible">${escapeHtml(err.message)}</div>`;
    }
  }

  document.addEventListener('DOMContentLoaded', initResourcesPage);
})();

