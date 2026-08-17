// ============================================================
//  NEXUS — Main JavaScript
// ============================================================

/* ---------- Theme ---------- */
const html = document.documentElement;
const themeToggle = document.getElementById('themeToggle');
const themeIcon = document.getElementById('themeIcon');

function getTheme() { return localStorage.getItem('nexus-theme') || 'light'; }
function applyTheme(t) {
  html.setAttribute('data-theme', t);
  themeIcon.textContent = t === 'dark' ? '☀️' : '🌙';
  localStorage.setItem('nexus-theme', t);
}

applyTheme(getTheme());

themeToggle.addEventListener('click', () => {
  applyTheme(getTheme() === 'dark' ? 'light' : 'dark');
});

/* ---------- Navbar ---------- */
const navbar = document.getElementById('navbar');
const navLinks = document.querySelectorAll('.nav-link[data-section]');

window.addEventListener('scroll', () => {
  navbar.classList.toggle('scrolled', window.scrollY > 20);
  updateActiveLink();
  scrollTopBtn.classList.toggle('visible', window.scrollY > 400);
});

function updateActiveLink() {
  const sections = document.querySelectorAll('section[id]');
  let current = '';
  sections.forEach(s => {
    if (window.scrollY >= s.offsetTop - 120) current = s.id;
  });
  navLinks.forEach(a => a.classList.toggle('active', a.dataset.section === current));
}

navLinks.forEach(link => {
  link.addEventListener('click', () => {
    const id = link.dataset.section;
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
    closeMobileMenu();
  });
});

/* ---------- Mobile Menu ---------- */
const hamburger = document.getElementById('hamburger');
const mobileMenu = document.getElementById('mobileMenu');
const mobileLinks = mobileMenu.querySelectorAll('.nav-link');

function openMobileMenu() {
  hamburger.classList.add('open');
  mobileMenu.classList.add('open');
  document.body.style.overflow = 'hidden';
}
function closeMobileMenu() {
  hamburger.classList.remove('open');
  mobileMenu.classList.remove('open');
  document.body.style.overflow = '';
}

hamburger.addEventListener('click', () => {
  hamburger.classList.contains('open') ? closeMobileMenu() : openMobileMenu();
});
mobileLinks.forEach(l => l.addEventListener('click', () => {
  const id = l.dataset.section;
  if (id) { document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }); }
  closeMobileMenu();
}));

/* ---------- Scroll Reveal ---------- */
const revealObserver = new IntersectionObserver((entries) => {
  entries.forEach((e, i) => {
    if (e.isIntersecting) {
      setTimeout(() => e.target.classList.add('revealed'), i * 80);
      revealObserver.unobserve(e.target);
    }
  });
}, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

document.querySelectorAll('[data-reveal]').forEach(el => revealObserver.observe(el));

/* ---------- Counter Animation ---------- */
function animateCounter(el) {
  const target = parseFloat(el.dataset.target);
  const suffix = el.dataset.suffix || '';
  const prefix = el.dataset.prefix || '';
  const duration = 2000;
  const start = performance.now();
  function update(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const value = Math.floor(eased * target);
    el.textContent = prefix + (target % 1 !== 0 ? (eased * target).toFixed(1) : value) + suffix;
    if (progress < 1) requestAnimationFrame(update);
  }
  requestAnimationFrame(update);
}

const counterObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting && !e.target.classList.contains('counted')) {
      e.target.classList.add('counted');
      animateCounter(e.target);
    }
  });
}, { threshold: 0.5 });
document.querySelectorAll('[data-target]').forEach(el => counterObserver.observe(el));

/* ---------- Pricing Toggle ---------- */
const billingSwitch = document.getElementById('billingSwitch');
const monthlyLabel = document.getElementById('monthlyLabel');
const annualLabel = document.getElementById('annualLabel');

const prices = {
  starter: { monthly: 0, annual: 0 },
  pro: { monthly: 29, annual: 19 },
  enterprise: { monthly: 99, annual: 69 }
};

let isAnnual = false;

billingSwitch.addEventListener('click', () => {
  isAnnual = !isAnnual;
  billingSwitch.classList.toggle('annual', isAnnual);
  monthlyLabel.classList.toggle('active', !isAnnual);
  annualLabel.classList.toggle('active', isAnnual);

  Object.entries(prices).forEach(([plan, p]) => {
    const el = document.getElementById(`price-${plan}`);
    if (!el) return;
    const val = isAnnual ? p.annual : p.monthly;
    el.textContent = val === 0 ? 'Free' : `$${val}`;
    // animate
    el.style.transform = 'scale(0.8)';
    el.style.opacity = '0';
    setTimeout(() => {
      el.style.transition = 'all 0.3s cubic-bezier(0.34,1.56,0.64,1)';
      el.style.transform = 'scale(1)';
      el.style.opacity = '1';
    }, 50);
  });
});

/* ---------- FAQ Accordion ---------- */
document.querySelectorAll('.faq-question').forEach(btn => {
  btn.addEventListener('click', () => {
    const item = btn.closest('.faq-item');
    const isOpen = item.classList.contains('open');

    // Close all
    document.querySelectorAll('.faq-item.open').forEach(el => {
      el.classList.remove('open');
      el.querySelector('.faq-answer').style.maxHeight = null;
    });

    // Open clicked
    if (!isOpen) {
      item.classList.add('open');
      const answer = item.querySelector('.faq-answer');
      answer.style.maxHeight = answer.scrollHeight + 32 + 'px';
    }
  });
});

/* ---------- Newsletter Form ---------- */
const newsletterForm = document.getElementById('newsletterForm');
if (newsletterForm) {
  newsletterForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = newsletterForm.querySelector('input');
    const msg = document.getElementById('newsletterMsg');
    const success = document.getElementById('newsletterSuccess');
    if (!input.value.trim() || !input.value.includes('@')) {
      input.style.borderColor = '#FF6058';
      setTimeout(() => input.style.borderColor = '', 2000);
      return;
    }
    msg.style.display = 'none';
    success.style.display = 'block';
    input.value = '';
    newsletterForm.querySelector('button').textContent = 'Subscribed!';
  });
}

/* ---------- Scroll To Top ---------- */
const scrollTopBtn = document.getElementById('scrollTop');
scrollTopBtn.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

/* ---------- Hero Chart Animation ---------- */
const bars = document.querySelectorAll('.chart-bar');
const barHeights = [40, 60, 35, 80, 55, 70, 90, 65, 85, 75];
bars.forEach((bar, i) => {
  bar.style.height = barHeights[i % barHeights.length] + '%';
  bar.style.animationDelay = `${i * 0.08}s`;
});

/* ---------- Typing Effect ---------- */
const typingEl = document.getElementById('typingText');
if (typingEl) {
  const words = ['Smarter', 'Faster', 'Scalable', 'Beautiful', 'Powerful'];
  let wi = 0, ci = 0, deleting = false;

  function type() {
    const word = words[wi];
    if (!deleting) {
      typingEl.textContent = word.slice(0, ++ci);
      if (ci === word.length) { deleting = true; setTimeout(type, 2000); return; }
    } else {
      typingEl.textContent = word.slice(0, --ci);
      if (ci === 0) { deleting = false; wi = (wi + 1) % words.length; }
    }
    setTimeout(type, deleting ? 60 : 100);
  }
  type();
}

/* ---------- Testimonial Carousel (manual) ---------- */
// Track is auto-scrolling via CSS; adding pause-on-hover is already in CSS.
// Duplicate items for seamless loop
const track = document.querySelector('.testimonials-track');
if (track) {
  const clone = track.innerHTML;
  track.innerHTML += clone;
}

/* ---------- Stats Ticker Duplicate ---------- */
const statsTrack = document.querySelector('.stats-track');
if (statsTrack) {
  statsTrack.innerHTML += statsTrack.innerHTML;
}

/* ---------- Feature Tabs ---------- */
const tabBtns = document.querySelectorAll('[data-tab-btn]');
const tabPanels = document.querySelectorAll('[data-tab-panel]');

tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.tabBtn;
    tabBtns.forEach(b => b.classList.toggle('active', b.dataset.tabBtn === target));
    tabPanels.forEach(p => p.classList.toggle('active', p.dataset.tabPanel === target));
  });
});

/* ---------- Progress Bars (dashboard) ---------- */
const fillObserver = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.querySelectorAll('.dp-fill').forEach(bar => {
        bar.style.width = bar.dataset.width;
      });
    }
  });
}, { threshold: 0.3 });
document.querySelectorAll('.dashboard-progress').forEach(el => fillObserver.observe(el.closest('.hero-mockup') || el));

/* ---------- Smooth anchor fallback ---------- */
document.querySelectorAll('a[href^="#"]').forEach(a => {
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href').slice(1);
    const target = document.getElementById(id);
    if (target) { e.preventDefault(); target.scrollIntoView({ behavior: 'smooth' }); }
  });
});

/* ---------- CTA Button Ripple ---------- */
document.querySelectorAll('.btn').forEach(btn => {
  btn.addEventListener('click', function(e) {
    const rect = this.getBoundingClientRect();
    const ripple = document.createElement('span');
    const size = Math.max(rect.width, rect.height);
    ripple.style.cssText = `
      position:absolute; border-radius:50%;
      width:${size}px; height:${size}px;
      left:${e.clientX - rect.left - size/2}px;
      top:${e.clientY - rect.top - size/2}px;
      background:rgba(255,255,255,0.3);
      transform:scale(0); animation:ripple 0.6s ease-out;
      pointer-events:none;
    `;
    this.style.overflow = 'hidden';
    this.appendChild(ripple);
    setTimeout(() => ripple.remove(), 600);
  });
});

// CSS for ripple
const rippleStyle = document.createElement('style');
rippleStyle.textContent = '@keyframes ripple { to { transform: scale(2); opacity: 0; } }';
document.head.appendChild(rippleStyle);

/* ---------- Cursor glow (desktop only) ---------- */
if (window.matchMedia('(pointer: fine)').matches) {
  const glow = document.createElement('div');
  glow.style.cssText = `
    position:fixed; pointer-events:none; z-index:9999;
    width:300px; height:300px; border-radius:50%;
    background:radial-gradient(circle, rgba(91,95,239,0.06) 0%, transparent 70%);
    transform:translate(-50%,-50%); transition:left 0.15s ease,top 0.15s ease;
    mix-blend-mode:screen;
  `;
  document.body.appendChild(glow);
  window.addEventListener('mousemove', e => {
    glow.style.left = e.clientX + 'px';
    glow.style.top = e.clientY + 'px';
  });
  [data-theme=="dark"] && (glow.style.background = 'radial-gradient(circle, rgba(123,127,245,0.1) 0%, transparent 70%)');
}

/* ---------- Notification toast helper ---------- */
function showToast(msg, type = 'success') {
  const toast = document.createElement('div');
  toast.style.cssText = `
    position:fixed; bottom:90px; left:50%; transform:translateX(-50%) translateY(20px);
    background:${type === 'success' ? 'var(--accent2)' : 'var(--accent)'};
    color:${type === 'success' ? '#000' : '#fff'};
    padding:14px 24px; border-radius:100px; font-size:0.88rem; font-weight:600;
    z-index:9999; box-shadow:var(--shadow-lg);
    animation:toastIn 0.4s cubic-bezier(0.34,1.56,0.64,1) forwards;
  `;
  toast.textContent = msg;
  document.body.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transform = 'translateX(-50%) translateY(20px)'; toast.style.transition = '0.3s ease'; setTimeout(() => toast.remove(), 300); }, 3000);
}
const toastStyle = document.createElement('style');
toastStyle.textContent = '@keyframes toastIn { from { opacity:0; transform:translateX(-50%) translateY(20px);} to { opacity:1; transform:translateX(-50%) translateY(0);} }';
document.head.appendChild(toastStyle);

/* Hook trial/demo/get-started buttons */
document.querySelectorAll('[data-action]').forEach(btn => {
  btn.addEventListener('click', () => {
    const action = btn.dataset.action;
    if (action === 'trial') showToast('🚀 Starting your free trial...');
    if (action === 'demo') showToast('📅 Opening demo scheduler...');
    if (action === 'contact') showToast('✉️ Opening contact form...');
    if (action === 'docs') showToast('📖 Opening documentation...');
  });
});