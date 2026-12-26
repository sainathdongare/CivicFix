/* CivicFix — Homepage live stats & recent issues */
(function () {
  const { apiFetch, escapeHtml, statusBadgeClass, priorityClass, formatDate } = window.CivicFix;

  const CATEGORY_BLURBS = {
    'Roads & Potholes': 'Potholes, broken sidewalks, faded zebra crossings & road safety hazards.',
    'Street Lighting': 'Non-working street lamps, flickering poles & dark commuter stretches.',
    'Waste Management': 'Overflowing bins, missed garbage collection & illegal dumping spots.',
    'Water & Drainage': 'Pipeline leaks, clogged storm drains, waterlogging & supply concerns.',
    'Public Parks & Safety': 'Damaged park equipment, solar lamps, fallen branches & unsafe walkways.',
    'Air & Noise Pollution': 'Construction dust, open burning & late-night noise guideline violations.',
  };

  async function loadHomepageData() {
    try {
      const [stats, recentData] = await Promise.all([
        apiFetch('/api/complaints/stats'),
        apiFetch('/api/complaints?limit=3'),
      ]);

      const { summary, byCategory } = stats;
      const totalEl = document.getElementById('hero-total');
      const resolvedEl = document.getElementById('hero-resolved');
      const progressEl = document.getElementById('hero-progress');
      const pendingEl = document.getElementById('hero-pending');
      const rateEl = document.getElementById('hero-rate');
      const rateBar = document.getElementById('hero-rate-bar');

      if (totalEl) totalEl.textContent = String(summary.total);
      if (resolvedEl) resolvedEl.textContent = String(summary.resolved);
      if (progressEl) progressEl.textContent = String(summary.inProgress);
      if (pendingEl) pendingEl.textContent = String(summary.pending);
      if (rateEl) rateEl.textContent = `${summary.resolutionRate}%`;
      if (rateBar) rateBar.style.width = `${summary.resolutionRate}%`;

      const categoriesEl = document.getElementById('home-categories');
      if (categoriesEl) {
        categoriesEl.innerHTML = byCategory
          .map(
            (item) => `
            <a href="/dashboard?category=${encodeURIComponent(item.category)}" class="card card-hover category-card">
              <div class="category-card-top">
                <h3 style="margin:0;">${escapeHtml(item.category)}</h3>
                <span class="category-count">${item.count} ${item.count === 1 ? 'report' : 'reports'}</span>
              </div>
              <p>${escapeHtml(CATEGORY_BLURBS[item.category] || 'Community civic maintenance reports.')}</p>
              <span style="font-size:0.83rem;font-weight:700;color:var(--primary);margin-top:auto;">Explore category →</span>
            </a>`
          )
          .join('');
      }

      const recentEl = document.getElementById('recent-complaints');
      if (recentEl) {
        const list = recentData.complaints || [];
        if (list.length === 0) {
          recentEl.innerHTML = '<div class="card"><p>No complaints submitted yet. Be the first to report a local issue!</p></div>';
          return;
        }
        recentEl.innerHTML = list
          .map(
            (c) => `
            <article class="card card-hover" style="display:flex;flex-direction:column;">
              <div class="complaint-preview-meta">
                <span class="ref-code">${escapeHtml(c.reference_code)}</span>
                <span class="badge ${statusBadgeClass(c.status)}"><span class="badge-dot"></span>${escapeHtml(c.status)}</span>
              </div>
              <h3 style="margin:0 0 6px;font-size:1rem;">${escapeHtml(c.title)}</h3>
              <p style="font-size:0.85rem;color:var(--text-muted);margin:0 0 10px;">${escapeHtml(c.location)}</p>
              <div style="margin-top:auto;">
                <span class="badge ${priorityClass(c.priority)}">${escapeHtml(c.priority)} Priority</span>
              </div>
              <div class="preview-footer">
                <span>${escapeHtml(c.category)}</span>
                <span>${escapeHtml(formatDate(c.created_at))}</span>
              </div>
            </article>`
          )
          .join('');
      }
    } catch (err) {
      console.error('Homepage load error:', err.message);
    }
  }

  document.addEventListener('DOMContentLoaded', loadHomepageData);
})();

