/* CivicFix — Login & Registration validation and JWT auth */
(function () {
  const { apiFetch, setSession, showToast } = window.CivicFix;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function getSafeNextUrl() {
    const params = new URLSearchParams(window.location.search);
    const next = params.get('next') || '/dashboard';
    if (next.startsWith('/') && !next.startsWith('//')) {
      return next;
    }
    return '/dashboard';
  }

  function showFieldError(id, inputEl, message) {
    const errEl = document.getElementById(id);
    if (errEl) {
      errEl.textContent = message || '';
      errEl.classList.toggle('visible', Boolean(message));
    }
    if (inputEl) {
      inputEl.classList.toggle('is-invalid', Boolean(message));
    }
  }

  function showAlert(message) {
    const alertEl = document.getElementById('auth-alert');
    if (!alertEl) return;
    alertEl.textContent = message || '';
    alertEl.classList.toggle('visible', Boolean(message));
  }

  function bindLoginForm() {
    const form = document.getElementById('login-form');
    if (!form) return;

    const emailEl = document.getElementById('login-email');
    const passwordEl = document.getElementById('login-password');
    const submitBtn = document.getElementById('login-submit');

    const fillCitizenBtn = document.getElementById('fill-citizen');
    const fillAdminBtn = document.getElementById('fill-admin');

    if (fillCitizenBtn) {
      fillCitizenBtn.addEventListener('click', () => {
        emailEl.value = 'citizen@civicfix.local';
        passwordEl.value = 'Citizen@123';
        showAlert('');
      });
    }

    if (fillAdminBtn) {
      fillAdminBtn.addEventListener('click', () => {
        emailEl.value = 'admin@civicfix.local';
        passwordEl.value = 'Admin@123';
        showAlert('');
      });
    }

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      showAlert('');

      const email = emailEl.value.trim();
      const password = passwordEl.value;
      let valid = true;

      if (!EMAIL_RE.test(email)) {
        showFieldError('err-email', emailEl, 'Please enter a valid email address.');
        valid = false;
      } else {
        showFieldError('err-email', emailEl, '');
      }

      if (!password) {
        showFieldError('err-password', passwordEl, 'Please enter your password.');
        valid = false;
      } else {
        showFieldError('err-password', passwordEl, '');
      }

      if (!valid) return;

      submitBtn.disabled = true;
      submitBtn.textContent = 'Signing in...';

      try {
        const data = await apiFetch('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        });
        setSession(data.token, data.user);
        showToast(`Welcome back, ${data.user.name.split(' ')[0]}!`, 'success');
        setTimeout(() => {
          window.location.href = getSafeNextUrl();
        }, 350);
      } catch (err) {
        showAlert(err.message);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Sign In';
      }
    });
  }

  function bindRegisterForm() {
    const form = document.getElementById('register-form');
    if (!form) return;

    const nameEl = document.getElementById('reg-name');
    const emailEl = document.getElementById('reg-email');
    const neighborhoodEl = document.getElementById('reg-neighborhood');
    const passwordEl = document.getElementById('reg-password');
    const confirmEl = document.getElementById('reg-confirm');
    const submitBtn = document.getElementById('register-submit');

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      showAlert('');

      const name = nameEl.value.trim();
      const email = emailEl.value.trim();
      const neighborhood = neighborhoodEl.value.trim();
      const password = passwordEl.value;
      const confirm = confirmEl.value;
      let valid = true;

      if (name.length < 2) {
        showFieldError('err-name', nameEl, 'Please enter your full name (at least 2 characters).');
        valid = false;
      } else {
        showFieldError('err-name', nameEl, '');
      }

      if (!EMAIL_RE.test(email)) {
        showFieldError('err-email', emailEl, 'Please enter a valid email address.');
        valid = false;
      } else {
        showFieldError('err-email', emailEl, '');
      }

      if (password.length < 6) {
        showFieldError('err-password', passwordEl, 'Password must be at least 6 characters.');
        valid = false;
      } else {
        showFieldError('err-password', passwordEl, '');
      }

      if (password !== confirm) {
        showFieldError('err-confirm', confirmEl, 'Passwords do not match.');
        valid = false;
      } else {
        showFieldError('err-confirm', confirmEl, '');
      }

      if (!valid) return;

      submitBtn.disabled = true;
      submitBtn.textContent = 'Creating account...';

      try {
        const data = await apiFetch('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({ name, email, neighborhood, password }),
        });
        setSession(data.token, data.user);
        showToast('Account created! Welcome to CivicFix.', 'success');
        setTimeout(() => {
          window.location.href = getSafeNextUrl();
        }, 400);
      } catch (err) {
        showAlert(err.message);
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Create Citizen Account';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindLoginForm();
    bindRegisterForm();
  });
})();

