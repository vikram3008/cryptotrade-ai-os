/**
 * auth.js — Login, Register, Forgot Password form logic
 */
(function () {

  const API_BASE_URL = 'http://localhost:8000';

  // If already signed in, skip the landing/login page entirely.
  if (localStorage.getItem('access_token')) {
    window.location.href = '../index.html';
    return;
  }

  function showToast(msg, type = '') {
    const t = document.getElementById('toast');
    if (!t) return;
    t.textContent = msg;
    t.className = 'toast visible ' + type;
    clearTimeout(t._timer);
    t._timer = setTimeout(() => { t.className = 'toast'; }, 3000);
  }

  function setLoading(btn, on) {
    if (!btn) return;
    btn.classList.toggle('loading', on);
    btn.disabled = on;
  }

  function validateEmail(val) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());
  }

  function setError(id, msg) {
    const el = document.getElementById(id);
    if (el) el.textContent = msg;
  }

  function clearErrors(...ids) {
    ids.forEach(id => setError(id, ''));
  }

  function showForm(id) {
    ['loginForm', 'registerForm', 'forgotForm'].forEach(f => {
      const el = document.getElementById(f);
      if (el) el.classList.toggle('hidden', f !== id);
    });
  }

  const showRegister = document.getElementById('showRegister');
  const showLogin = document.getElementById('showLogin');
  const forgotLink = document.getElementById('forgotLink');
  const backToLogin = document.getElementById('backToLogin');

  if (showRegister) showRegister.addEventListener('click', () => showForm('registerForm'));
  if (showLogin) showLogin.addEventListener('click', () => showForm('loginForm'));
  if (forgotLink) forgotLink.addEventListener('click', (e) => { e.preventDefault(); showForm('forgotForm'); });
  if (backToLogin) backToLogin.addEventListener('click', () => showForm('loginForm'));

  function bindTogglePwd(btnId, inputId) {
    const btn = document.getElementById(btnId);
    const input = document.getElementById(inputId);
    if (!btn || !input) return;
    btn.addEventListener('click', () => {
      const showing = input.type === 'text';
      input.type = showing ? 'password' : 'text';
      btn.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
    });
  }

  bindTogglePwd('togglePwd', 'password');
  bindTogglePwd('toggleRegPwd', 'regPassword');

  const regPwd = document.getElementById('regPassword');
  const strengthFill = document.getElementById('strengthFill');
  const strengthLabel = document.getElementById('strengthLabel');

  function calcStrength(pwd) {
    let score = 0;
    if (pwd.length >= 8) score++;
    if (pwd.length >= 12) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    return score;
  }

  if (regPwd && strengthFill && strengthLabel) {
    regPwd.addEventListener('input', () => {
      const score = calcStrength(regPwd.value);
      const pct = (score / 5) * 100;
      const colors = ['#EF4444', '#F97316', '#EAB308', '#22C55E', '#16A34A'];
      const labels = ['Weak', 'Fair', 'Okay', 'Good', 'Strong'];
      strengthFill.style.width = pct + '%';
      strengthFill.style.background = colors[Math.max(0, score - 1)] || '#EF4444';
      strengthLabel.textContent = score === 0 ? '—' : labels[score - 1];
      strengthLabel.style.color = colors[Math.max(0, score - 1)] || '#EF4444';
    });
  }

  const signInBtn = document.getElementById('signInBtn');
  if (signInBtn) {
    signInBtn.addEventListener('click', async () => {
      const email = document.getElementById('email');
      const pwd = document.getElementById('password');
      clearErrors('emailError', 'passwordError');

      let valid = true;
      if (!email.value.trim()) { setError('emailError', 'Email is required.'); valid = false; }
      else if (!validateEmail(email.value)) { setError('emailError', 'Enter a valid email address.'); valid = false; }
      if (!pwd.value) { setError('passwordError', 'Password is required.'); valid = false; }
      if (!valid) return;

      setLoading(signInBtn, true);

try {
  const response = await fetch(API_BASE_URL + '/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      email: email.value.trim(),
      password: pwd.value
    })
  });

  const data = await response.json();

  if (!response.ok) {
    showToast(data.detail || 'Invalid email or password.', 'error');
    return;
  }

  localStorage.setItem('access_token', data.access_token);
  localStorage.setItem('token_type', data.token_type);

  showToast('Signed in successfully!', 'success');

  setTimeout(() => {
    window.location.href = '../index.html';
  }, 800);

} catch (error) {
  showToast('Backend server not reachable.', 'error');
} finally {
  setLoading(signInBtn, false);
}
    });
  }

  const createAccountBtn = document.getElementById('createAccountBtn');
  if (createAccountBtn) {
    createAccountBtn.addEventListener('click', async () => {
      const name = document.getElementById('regName');
      const email = document.getElementById('regEmail');
      const pwd = document.getElementById('regPassword');
      clearErrors('nameError', 'regEmailError', 'regPasswordError');

      let valid = true;
      if (!name.value.trim()) { setError('nameError', 'Name is required.'); valid = false; }
      if (!validateEmail(email.value)) { setError('regEmailError', 'Enter a valid email address.'); valid = false; }
      if (pwd.value.length < 8) { setError('regPasswordError', 'Password must be at least 8 characters.'); valid = false; }
      if (!valid) return;

      setLoading(createAccountBtn, true);

try {
  const response = await fetch(API_BASE_URL + '/auth/register', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      full_name: name.value.trim(),
      email: email.value.trim(),
      password: pwd.value
    })
  });

  const data = await response.json();

  if (!response.ok) {
    showToast(data.detail || 'Registration failed.', 'error');
    return;
  }

  showToast('Account created! Please sign in.', 'success');

  setTimeout(() => {
    showForm('loginForm');
    document.getElementById('email').value = email.value.trim();
    document.getElementById('password').focus();
  }, 800);

} catch (error) {
  showToast('Backend server not reachable.', 'error');
} finally {
  setLoading(createAccountBtn, false);
}
    });
  }

  const sendResetBtn = document.getElementById('sendResetBtn');
  if (sendResetBtn) {
    sendResetBtn.addEventListener('click', async () => {
      const email = document.getElementById('resetEmail');
      clearErrors('resetEmailError');

      if (!validateEmail(email.value)) {
        setError('resetEmailError', 'Enter a valid email address.');
        return;
      }

      setLoading(sendResetBtn, true);
      await delay(1200);
      setLoading(sendResetBtn, false);

      showModal('📬', 'Reset Link Sent!', "We've emailed a password reset link to " + email.value.trim() + ". Check your inbox (and spam folder).");
    });
  }

  document.querySelectorAll('.btn-social.google').forEach(btn => {
    btn.addEventListener('click', () => {
      showToast('Google OAuth would open here.', '');
    });
  });

  const paperBtn = document.getElementById('paperBtn');
  if (paperBtn) {
    paperBtn.addEventListener('click', () => {
      showModal('📈', 'Paper Trading Mode', "You're entering Paper Trading Mode. Practice with $100,000 in virtual funds against live market data — no signup needed!");
    });
  }

  const guestBtn = document.getElementById('guestBtn');
  if (guestBtn) {
    guestBtn.addEventListener('click', () => {
      showModal('👋', 'Continue as Guest', "You're browsing as a guest with Paper Trading access. Create a free account anytime to save your strategies and unlock full features.");
    });
  }

  function showModal(emoji, title, body) {
    const overlay = document.getElementById('modalOverlay');
    const mBody = document.getElementById('modalBody');
    if (!overlay || !mBody) return;
    mBody.innerHTML = `<span class="modal-emoji">${emoji}</span><h3>${title}</h3><p>${body}</p>`;
    overlay.classList.remove('hidden');
  }

  const modalClose = document.getElementById('modalClose');
  const modalOverlay = document.getElementById('modalOverlay');

  if (modalClose) modalClose.addEventListener('click', () => modalOverlay.classList.add('hidden'));
  if (modalOverlay) {
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) modalOverlay.classList.add('hidden');
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalOverlay && !modalOverlay.classList.contains('hidden')) {
      modalOverlay.classList.add('hidden');
    }
  });

  const contactSubmitBtn = document.getElementById('contactSubmitBtn');
  if (contactSubmitBtn) {
    contactSubmitBtn.addEventListener('click', async () => {
      const name = document.getElementById('contactName').value.trim();
      const email = document.getElementById('contactEmail').value.trim();
      const msg = document.getElementById('contactMsg').value.trim();

      if (!name || !validateEmail(email) || !msg) {
        showToast('Please fill in all fields correctly.', 'error');
        return;
      }

      setLoading(contactSubmitBtn, true);
      await delay(1200);
      setLoading(contactSubmitBtn, false);

      showToast("Message sent! We'll get back to you soon.", 'success');
      document.getElementById('contactName').value = '';
      document.getElementById('contactEmail').value = '';
      document.getElementById('contactMsg').value = '';
    });
  }

  document.querySelectorAll('.btn-plan').forEach(btn => {
    btn.addEventListener('click', () => {
      const planName = btn.closest('.pricing-card').querySelector('.plan-name').textContent;

      if (planName === 'Enterprise') {
        showModal('🤝', 'Contact Sales', "Our enterprise team will reach out within one business day. Send us a message through the contact form below for faster response.");
      } else {
        showModal('✅', planName + ' Plan Selected', 'You selected the ' + planName + ' plan. In a real app this would redirect you to checkout. For now, enjoy exploring CryptoTrade AI OS!');
      }
    });
  });

  const loginBtn = document.getElementById('loginBtn');
  const startFreeBtn = document.getElementById('startFreeBtn');

  if (loginBtn) {
    loginBtn.addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById('home')?.scrollIntoView({ behavior: 'smooth' });
      showForm('loginForm');
      setTimeout(() => document.getElementById('email')?.focus(), 600);
    });
  }

  if (startFreeBtn) {
    startFreeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      document.getElementById('home')?.scrollIntoView({ behavior: 'smooth' });
      showForm('registerForm');
      setTimeout(() => document.getElementById('regName')?.focus(), 600);
    });
  }

  function delay(ms) {
    return new Promise(r => setTimeout(r, ms));
  }

})();