/**
 * ui.js — Hamburger menu, smooth nav scroll, misc UI polish
 */
(function () {


  /* ── Hamburger / mobile nav ── */
  const hamburger = document.getElementById('hamburger');
  const navLinks  = document.getElementById('navLinks');


  if (hamburger && navLinks) {
    hamburger.addEventListener('click', () => {
      const open = navLinks.classList.toggle('open');
      hamburger.classList.toggle('open', open);
      hamburger.setAttribute('aria-expanded', String(open));
    });


    // Close on nav link click
    navLinks.querySelectorAll('.nav-link').forEach(link => {
      link.addEventListener('click', () => {
        navLinks.classList.remove('open');
        hamburger.classList.remove('open');
        hamburger.setAttribute('aria-expanded', 'false');
      });
    });


    // Close on outside click
    document.addEventListener('click', (e) => {
      if (!navLinks.contains(e.target) && !hamburger.contains(e.target)) {
        navLinks.classList.remove('open');
        hamburger.classList.remove('open');
        hamburger.setAttribute('aria-expanded', 'false');
      }
    });
  }


  /* ── Smooth scroll for anchor links ── */
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', (e) => {
      const href = link.getAttribute('href');
      if (href === '#') return;
      const target = document.querySelector(href);
      if (target) {
        e.preventDefault();
        const offset = 64; // navbar height
        const top = target.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top, behavior: 'smooth' });
      }
    });
  });


  /* ── Active nav link CSS (add .active style) ── */
  const style = document.createElement('style');
  style.textContent = `
    .nav-link.active { color: var(--accent) !important; }
    .navbar.scrolled { box-shadow: 0 4px 20px rgba(0,0,0,0.1); }
  `;
  document.head.appendChild(style);


  /* ── Input: clear error on type ── */
  document.querySelectorAll('.form-input').forEach(input => {
    input.addEventListener('input', () => {
      const id = input.id;
      const errorMap = {
        email:       'emailError',
        password:    'passwordError',
        regName:     'nameError',
        regEmail:    'regEmailError',
        regPassword: 'regPasswordError',
        resetEmail:  'resetEmailError',
      };
      const errEl = document.getElementById(errorMap[id]);
      if (errEl) errEl.textContent = '';
    });
  });


  /* ── Feature cards: stagger animation ── */
  const featureCards = document.querySelectorAll('.feature-card');
  featureCards.forEach((card, i) => {
    card.style.animationDelay = (i * 0.08) + 's';
  });


  /* ── Pricing cards: mark as data-animate ── */
  document.querySelectorAll('.pricing-card, .big-feature-card, .step-card').forEach(card => {
    if (!card.hasAttribute('data-animate')) {
      card.setAttribute('data-animate', 'fade-up');
    }
  });


})();





