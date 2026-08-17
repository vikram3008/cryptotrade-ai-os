// ============================================================
// FEATURES ONLY
// ============================================================

/* ---------- Scroll Reveal ---------- */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((e, i) => {
    if (e.isIntersecting) {
      setTimeout(() => {
        e.target.classList.add('revealed');
      }, i * 80);

      revealObserver.unobserve(e.target);
    }
  });
}, {
  threshold: 0.1,
  rootMargin: '0px 0px -40px 0px'
});

document.querySelectorAll('[data-reveal]')
  .forEach(el => revealObserver.observe(el));

/* ---------- Feature Actions ---------- */
function showFeatureToast(message) {
  const toast = document.createElement('div');

  toast.style.cssText = `
    position:fixed;
    bottom:40px;
    left:50%;
    transform:translateX(-50%);
    background:var(--accent);
    color:#fff;
    padding:14px 24px;
    border-radius:100px;
    font-size:0.85rem;
    font-weight:600;
    z-index:9999;
    box-shadow:var(--shadow-lg);
  `;

  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.remove();
  }, 2500);
}

document.querySelectorAll('[data-action]')
  .forEach(btn => {
    btn.addEventListener('click', () => {

      const action = btn.dataset.action;

      if (action === 'docs')
        showFeatureToast('📖 Opening documentation...');

      if (action === 'trial')
        showFeatureToast('🚀 Starting free trial...');

      if (action === 'demo')
        showFeatureToast('📅 Opening demo...');
    });
  });

  