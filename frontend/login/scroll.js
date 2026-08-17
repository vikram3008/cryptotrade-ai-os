/**
 * scroll.js — Intersection Observer for reveal animations & navbar state
 */
(function () {
  /* ── Reveal on scroll ── */
  const targets = document.querySelectorAll('[data-animate]');


  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });


    targets.forEach(el => observer.observe(el));
  } else {
    // Fallback: just show everything
    targets.forEach(el => el.classList.add('visible'));
  }


  /* ── Navbar scroll style ── */
  const navbar = document.getElementById('navbar');
  if (navbar) {
    window.addEventListener('scroll', () => {
      navbar.classList.toggle('scrolled', window.scrollY > 20);
    }, { passive: true });
  }


  /* ── Active nav link highlight ── */
  const sections  = document.querySelectorAll('section[id]');
  const navLinks  = document.querySelectorAll('.nav-link');


  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const id = entry.target.getAttribute('id');
        navLinks.forEach(link => {
          link.classList.toggle('active', link.getAttribute('href') === '#' + id);
        });
      }
    });
  }, { threshold: 0.35 });


  sections.forEach(s => sectionObserver.observe(s));
})();
