/**
 * theme.js — Light / Dark mode toggle
 * Persists preference to localStorage.
 */
(function () {
  const root = document.documentElement;
  const toggle = document.getElementById('themeToggle');
  const icon   = document.getElementById('themeIcon');


  // Apply saved or system preference immediately (avoid flash)
  const saved  = localStorage.getItem('ctaTheme');
  const system = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const initial = saved || system;


  applyTheme(initial);


  function applyTheme(theme) {
    root.setAttribute('data-theme', theme);
    if (icon) icon.textContent = theme === 'dark' ? '☀️' : '🌙';
    if (toggle) toggle.setAttribute('aria-checked', theme === 'dark' ? 'true' : 'false');
  }


  function toggleTheme() {
    const current = root.getAttribute('data-theme');
    const next    = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    localStorage.setItem('ctaTheme', next);
  }


  if (toggle) {
    toggle.addEventListener('click', toggleTheme);
    toggle.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleTheme(); }
    });
  }


  // Sync when OS preference changes
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (e) => {
    if (!localStorage.getItem('ctaTheme')) applyTheme(e.matches ? 'dark' : 'light');
  });
})();

