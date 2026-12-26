/* CivicFix — Data Dashboard: KPIs, Charts, Filterable Table, Admin Controls & Detail Modal */
(function () {
  const {
    apiFetch,
    getUser,
    escapeHtml,
    showToast,
    statusBadgeClass,
    priorityClass,
    formatDate,
    formatDateTime,
  } = window.CivicFix;

  const { STATUS_COLORS, renderCategoryBarChart, renderStatusDoughnutChart } = window.CivicCharts;

  let onlyMine = false;
  let lastStats = null;
  let searchTimer = null;

  function isAdmin() {
    const user = getUser();
    return Boolean(user && user.role === 'admin');
  }

  function renderKpis(summary) {
    document.getElementById('kpi-total').textContent = String(summary.total);
    document.getElementById('kpi-pending').textContent = String(summary.pending);
    document.getElementById('kpi-progress').textContent = String(summary.inProgress);
    document.getElementById('kpi-resolved').textContent = String(summary.resolved);
    document.getElementById('kpi-rate').textContent = `${summary.resolutionRate}% resolved`;
  }

  function renderCharts(stats) {
    lastStats = stats;
    const catCanvas = document.getElementById('category-chart');
    const statusCanvas = document.getElementById('status-chart');
    renderCategoryBarChart(catCanvas, stats.byCategory);
    renderStatusDoughnutChart(statusCanvas, stats.byStatus, stats.summary.total);

    const legendEl = document.getElementById('status-legend');
    const total = stats.summary.total || 0;
    legendEl.innerHTML = stats.byStatus
      .map((item) => {
        const pct = total > 0 ? Math.round((item.count / total) * 100) : 0;
        return `
          <div class="legend-item">
            <span class="legend-left">
              <span class="legend-swatch" style="background:${STATUS_COLORS[item.status] || '#64748b'};"></span>
              ${escapeHtml(item.status)}
            </span>
            <span><strong>${item.count}</strong> (${pct}%)</span>
          </div>`;
      })
      .join('');
  }

  function renderTable(complaints) {
    const tbody = document.getElementById('complaints-tbody');
    const emptyEl = document.getElementById('table-empty');
    const countEl = document.getElementById('table-count');
    const admin = isAdmin();
    const currentUser = getUser();

    countEl.textContent = `Showing ${complaints.length} ${complaints.length === 1 ? 'complaint' : 'complaints'}`;

    if (complaints.length === 0) {
      tbody.innerHTML = '';
      emptyEl.style.display = 'block';
      return;
    }

    emptyEl.style.display = 'none';
    tbody.innerHTML = complaints
      .map((c) => {
        const canDelete = admin || (currentUser && currentUser.id === c.user_id && c.status === 'Pending');
        const statusCell = admin
          ? `<select class="status-select" data-id="${c.id}" aria-label="Update status for ${escapeHtml(c.reference_code)}">
               <option value="Pending" ${c.status === 'Pending' ? 'selected' : ''}>Pending</option>
               <option value="In Progress" ${c.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
               <option value="Resolved" ${c.status === 'Resolved' ? 'selected' : ''}>Resolved</option>
             </select>`
          : `<span class="badge ${statusBadgeClass(c.status)}"><span class="badge-dot"></span>${escapeHtml(c.status)}</span>`;

        return `
          <tr>
            <td><span class="ref-code">${escapeHtml(c.reference_code)}</span></td>
            <td>
              <div class="issue-title-cell">${escapeHtml(c.title)}</div>
              <div class="issue-location-cell">${escapeHtml(c.location)}</div>
            </td>
            <td>${escapeHtml(c.category)}</td>
            <td><span class="badge ${priorityClass(c.priority)}">${escapeHtml(c.priority)}</span></td>
            <td>${statusCell}</td>
            <td style="white-space:nowrap;color:var(--text-muted);font-size:0.83rem;">${escapeHtml(formatDate(c.created_at))}</td>
            <td>
              <div class="table-actions">
                <button type="button" class="btn btn-secondary btn-sm view-btn" data-id="${c.id}">View</button>
                ${
                  canDelete
                    ? `<button type="button" class="btn btn-danger btn-sm delete-btn" data-id="${c.id}" data-ref="${escapeHtml(c.reference_code)}" title="Delete complaint">Delete</button>`
                    : ''
                }
              </div>
            </td>
          </tr>`;
      })
      .join('');

    // Bind inline admin status selects
    tbody.querySelectorAll('.status-select').forEach((sel) => {
      sel.addEventListener('change', async (e) => {
        const id = e.target.dataset.id;
        const newStatus = e.target.value;
        try {
          await apiFetch(`/api/complaints/${id}/status`, {
            method: 'PATCH',
            body: JSON.stringify({ status: newStatus }),
          });
          showToast(`Status updated to ${newStatus}.`, 'success');
          await refreshDashboard();
        } catch (err) {
          showToast(err.message, 'error');
          await refreshDashboard();
        }
      });
    });

    // Bind View detail modal buttons
    tbody.querySelectorAll('.view-btn').forEach((btn) => {
      btn.addEventListener('click', () => openDetailModal(btn.dataset.id));
    });

    // Bind Delete buttons
    tbody.querySelectorAll('.delete-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        const ref = btn.dataset.ref;
        if (!window.confirm(`Delete complaint ${ref}? This cannot be undone.`)) return;
        try {
          const res = await apiFetch(`/api/complaints/${id}`, { method: 'DELETE' });
          showToast(res.message, 'info');
          await refreshDashboard();
        } catch (err) {
          showToast(err.message, 'error');
        }
      });
    });
  }

  async function refreshDashboard() {
    const search = document.getElementById('filter-search').value.trim();
    const category = document.getElementById('filter-category').value;
    const status = document.getElementById('filter-status').value;

    const query = new URLSearchParams();
    if (search) query.set('search', search);
    if (category && category !== 'All') query.set('category', category);
    if (status && status !== 'All') query.set('status', status);
    if (onlyMine) query.set('mine', 'true');

    const statsQuery = onlyMine ? '?mine=true' : '';

    try {
      const [stats, listData] = await Promise.all([
        apiFetch(`/api/complaints/stats${statsQuery}`),
        apiFetch(`/api/complaints?${query.toString()}`),
      ]);
      renderKpis(stats.summary);
      renderCharts(stats);
      renderTable(listData.complaints || []);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function closeModal() {
    document.getElementById('detail-modal').classList.remove('open');
  }

  async function openDetailModal(id) {
    const backdrop = document.getElementById('detail-modal');
    const refEl = document.getElementById('modal-ref');
    const titleEl = document.getElementById('modal-title');
    const bodyEl = document.getElementById('modal-body');

    backdrop.classList.add('open');
    titleEl.textContent = 'Loading...';
    bodyEl.innerHTML = '<p class="form-hint">Fetching complaint details and timeline...</p>';

    try {
      const { complaint, history } = await apiFetch(`/api/complaints/${id}`);
      let helplineTip = null;
      try {
        const resData = await apiFetch(`/api/resources/${encodeURIComponent(complaint.category)}`);
        helplineTip = resData.resource?.helplines?.[0] || null;
      } catch (_err) {
        helplineTip = null;
      }

      refEl.textContent = complaint.reference_code;
      titleEl.textContent = complaint.title;

      const historyHtml = (history || [])
        .map(
          (h) => `
          <div class="timeline-item">
            <div class="timeline-head">
              <span class="badge ${statusBadgeClass(h.status)}">${escapeHtml(h.status)}</span>
              <span class="timeline-time">${escapeHtml(formatDateTime(h.created_at))}</span>
            </div>
            <div class="timeline-note">${escapeHtml(h.note || 'Status updated.')} — <em>${escapeHtml(h.updated_by)}</em></div>
          </div>`
        )
        .join('');

      const adminBoxHtml = isAdmin()
        ? `
          <div class="admin-update-box">
            <h4 style="margin:0 0 10px;font-size:0.9rem;">Admin Status Update</h4>
            <div class="form-row">
              <div class="form-group" style="margin-bottom:10px;">
                <label for="modal-status">New Status</label>
                <select id="modal-status" class="form-control">
                  <option value="Pending" ${complaint.status === 'Pending' ? 'selected' : ''}>Pending</option>
                  <option value="In Progress" ${complaint.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
                  <option value="Resolved" ${complaint.status === 'Resolved' ? 'selected' : ''}>Resolved</option>
                </select>
              </div>
              <div class="form-group" style="margin-bottom:10px;">
                <label for="modal-notes">Official Update Note</label>
                <input type="text" id="modal-notes" class="form-control" maxlength="600" placeholder="e.g., Crew assigned for tomorrow" value="${escapeHtml(complaint.admin_notes || '')}" />
              </div>
            </div>
            <button type="button" class="btn btn-primary btn-sm" id="modal-save-status">Save Status Update</button>
          </div>`
        : '';

      const helplineHtml = helplineTip
        ? `
          <div class="helpline-item" style="margin-top:16px;">
            <div>
              <div class="helpline-label">Relevant Helpline: ${escapeHtml(helplineTip.label)}</div>
              <div class="helpline-hours">${escapeHtml(helplineTip.hours)}</div>
            </div>
            <div class="helpline-contact">${escapeHtml(helplineTip.contact)}</div>
          </div>`
        : '';

      bodyEl.innerHTML = `
        <div class="meta-grid">
          <div class="meta-box">
            <div class="meta-box-label">Category</div>
            <div class="meta-box-value">${escapeHtml(complaint.category)}</div>
          </div>
          <div class="meta-box">
            <div class="meta-box-label">Current Status</div>
            <div class="meta-box-value"><span class="badge ${statusBadgeClass(complaint.status)}"><span class="badge-dot"></span>${escapeHtml(complaint.status)}</span></div>
          </div>
          <div class="meta-box">
            <div class="meta-box-label">Priority</div>
            <div class="meta-box-value"><span class="badge ${priorityClass(complaint.priority)}">${escapeHtml(complaint.priority)}</span></div>
          </div>
          <div class="meta-box">
            <div class="meta-box-label">Reported By</div>
            <div class="meta-box-value">${escapeHtml(complaint.reporter_name)}</div>
          </div>
        </div>

        <div style="margin-bottom:14px;">
          <div class="meta-box-label" style="margin-bottom:4px;">Location / Landmark</div>
          <div style="font-weight:600;font-size:0.93rem;">${escapeHtml(complaint.location)}</div>
        </div>

        <div style="margin-bottom:14px;">
          <div class="meta-box-label" style="margin-bottom:4px;">Description</div>
          <p style="margin:0;color:var(--text-secondary);font-size:0.92rem;white-space:pre-line;">${escapeHtml(complaint.description)}</p>
        </div>

        ${helplineHtml}

        <div style="margin-top:20px;">
          <div class="meta-box-label" style="margin-bottom:8px;">Status Timeline</div>
          <div class="timeline">${historyHtml || '<p class="form-hint">No updates recorded yet.</p>'}</div>
        </div>

        ${adminBoxHtml}
      `;

      const saveBtn = document.getElementById('modal-save-status');
      if (saveBtn) {
        saveBtn.addEventListener('click', async () => {
          const newStatus = document.getElementById('modal-status').value;
          const adminNotes = document.getElementById('modal-notes').value.trim();
          saveBtn.disabled = true;
          saveBtn.textContent = 'Saving...';
          try {
            await apiFetch(`/api/complaints/${complaint.id}/status`, {
              method: 'PATCH',
              body: JSON.stringify({ status: newStatus, adminNotes }),
            });
            showToast(`Updated ${complaint.reference_code} to "${newStatus}".`, 'success');
            await refreshDashboard();
            await openDetailModal(complaint.id);
          } catch (err) {
            showToast(err.message, 'error');
            saveBtn.disabled = false;
            saveBtn.textContent = 'Save Status Update';
          }
        });
      }
    } catch (err) {
      bodyEl.innerHTML = `<div class="alert alert-error visible">${escapeHtml(err.message)}</div>`;
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    const categoryEl = document.getElementById('filter-category');
    const statusEl = document.getElementById('filter-status');
    const searchEl = document.getElementById('filter-search');
    const resetBtn = document.getElementById('reset-filters-btn');
    const scopeBtn = document.getElementById('scope-toggle-btn');
    const subtitleEl = document.getElementById('dashboard-subtitle');

    const presetCategory = params.get('category');
    if (presetCategory && Array.from(categoryEl.options).some((o) => o.value === presetCategory)) {
      categoryEl.value = presetCategory;
    }

    const user = getUser();
    if (user && user.role === 'admin') {
      subtitleEl.textContent = `Admin Console (${user.name}) — Review all reports, update statuses, and record resolution notes.`;
    } else if (user) {
      scopeBtn.style.display = 'inline-flex';
      scopeBtn.addEventListener('click', () => {
        onlyMine = !onlyMine;
        scopeBtn.textContent = onlyMine ? 'Showing: My Reports' : 'Showing: All Reports';
        scopeBtn.classList.toggle('btn-primary', onlyMine);
        scopeBtn.classList.toggle('btn-secondary', !onlyMine);
        refreshDashboard();
      });
    }

    categoryEl.addEventListener('change', refreshDashboard);
    statusEl.addEventListener('change', refreshDashboard);
    searchEl.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(refreshDashboard, 220);
    });

    resetBtn.addEventListener('click', () => {
      searchEl.value = '';
      categoryEl.value = 'All';
      statusEl.value = 'All';
      onlyMine = false;
      if (scopeBtn) {
        scopeBtn.textContent = 'Showing: All Reports';
        scopeBtn.classList.remove('btn-primary');
        scopeBtn.classList.add('btn-secondary');
      }
      refreshDashboard();
    });

    document.getElementById('modal-close').addEventListener('click', closeModal);
    document.getElementById('detail-modal').addEventListener('click', (e) => {
      if (e.target.id === 'detail-modal') closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeModal();
    });

    window.addEventListener('resize', () => {
      if (lastStats) renderCharts(lastStats);
    });

    refreshDashboard();
  });
})();

