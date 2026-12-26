/* CivicFix — Complaint submission & live category resource recommendations */
(function () {
  const { apiFetch, getUser, showToast, renderResourceCardHtml } = window.CivicFix;

  let resourceCache = {};

  async function loadResourceForCategory(category) {
    const panel = document.getElementById('live-resource-panel');
    if (!panel) return;

    if (resourceCache[category]) {
      panel.innerHTML = renderResourceCardHtml(resourceCache[category]);
      return;
    }

    try {
      const { resource } = await apiFetch(`/api/resources/${encodeURIComponent(category)}`);
      resourceCache[category] = resource;
      panel.innerHTML = renderResourceCardHtml(resource);
    } catch (_err) {
      panel.innerHTML = '<p class="form-hint">Unable to load civic resources right now.</p>';
    }
  }

  function showFieldError(id, el, msg) {
    const err = document.getElementById(id);
    if (err) {
      err.textContent = msg || '';
      err.classList.toggle('visible', Boolean(msg));
    }
    if (el) el.classList.toggle('is-invalid', Boolean(msg));
  }

  function setAlert(id, msg) {
    const el = document.getElementById(id);
    if (!el) return;
    el.innerHTML = msg || '';
    el.classList.toggle('visible', Boolean(msg));
  }

  document.addEventListener('DOMContentLoaded', () => {
    const user = getUser();
    const loginNotice = document.getElementById('login-notice');
    const submitBtn = document.getElementById('submit-btn');
    const form = document.getElementById('complaint-form');
    const categoryEl = document.getElementById('c-category');
    const titleEl = document.getElementById('c-title');
    const priorityEl = document.getElementById('c-priority');
    const locationEl = document.getElementById('c-location');
    const descEl = document.getElementById('c-description');
    const counterEl = document.getElementById('desc-counter');

    if (!user && loginNotice) {
      loginNotice.classList.add('visible');
      if (submitBtn) {
        submitBtn.textContent = 'Sign In Required to Submit';
      }
    }

    const params = new URLSearchParams(window.location.search);
    const presetCategory = params.get('category');
    if (presetCategory && Array.from(categoryEl.options).some((o) => o.value === presetCategory)) {
      categoryEl.value = presetCategory;
    }

    loadResourceForCategory(categoryEl.value);
    categoryEl.addEventListener('change', () => loadResourceForCategory(categoryEl.value));

    descEl.addEventListener('input', () => {
      counterEl.textContent = `${descEl.value.length} / 1500`;
    });

    form.addEventListener('reset', () => {
      setTimeout(() => {
        counterEl.textContent = '0 / 1500';
        loadResourceForCategory(categoryEl.value);
      }, 0);
    });

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      setAlert('submit-error', '');
      setAlert('submit-success', '');

      if (!getUser()) {
        window.location.href = '/login?next=/submit';
        return;
      }

      const title = titleEl.value.trim();
      const category = categoryEl.value;
      const priority = priorityEl.value;
      const location = locationEl.value.trim();
      const description = descEl.value.trim();

      let valid = true;
      if (title.length < 5) {
        showFieldError('err-title', titleEl, 'Title must be at least 5 characters.');
        valid = false;
      } else {
        showFieldError('err-title', titleEl, '');
      }

      if (location.length < 4) {
        showFieldError('err-location', locationEl, 'Please enter a specific location or landmark.');
        valid = false;
      } else {
        showFieldError('err-location', locationEl, '');
      }

      if (description.length < 15) {
        showFieldError('err-description', descEl, 'Please provide at least 15 characters describing the issue.');
        valid = false;
      } else {
        showFieldError('err-description', descEl, '');
      }

      if (!valid) return;

      submitBtn.disabled = true;
      submitBtn.textContent = 'Submitting...';

      try {
        const result = await apiFetch('/api/complaints', {
          method: 'POST',
          body: JSON.stringify({ title, category, priority, location, description }),
        });

        form.reset();
        categoryEl.value = category;
        counterEl.textContent = '0 / 1500';
        showToast(result.message, 'success');
        setAlert(
          'submit-success',
          `<strong>${result.complaint.reference_code}</strong> submitted successfully! Status is set to <strong>Pending</strong>. <a href="/dashboard" style="text-decoration:underline;font-weight:700;">Track on Dashboard →</a>`
        );
      } catch (err) {
        setAlert('submit-error', err.message);
        if (err.status === 401) {
          setTimeout(() => {
            window.location.href = '/login?next=/submit';
          }, 900);
        }
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Submit Complaint';
      }
    });
  });
})();

