/* Shared behaviour for every page. Each block is guarded, so a page only runs
   what its markup contains. Loaded with `defer`, so the DOM is ready. */

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Scroll-linked chrome: nav hairline and name, active nav link, margin rails ----------
   One listener, one frame: the hairline hides while the homepage hero fills the
   screen, the nav's copy of the name hides while the hero's is on screen, the nav
   marks the section being read, and each rail label inks in by how far the bottom
   of the screen has travelled into its section. */
(function () {
  const nav = document.querySelector('body > nav');
  if (!nav) return;
  const hero = document.querySelector('.hero-home');
  const heroName = hero?.querySelector('h1');
  const sections = document.querySelectorAll('body.home section[id]');
  const links = nav.querySelectorAll('.right a[href^="#"]');
  const rails = document.querySelectorAll('.rail');
  if (!hero) nav.classList.add('scrolled');

  const update = () => {
    const y = window.scrollY;
    if (hero) nav.classList.toggle('scrolled', y > 12);
    if (heroName) nav.classList.toggle('name-in-hero', heroName.getBoundingClientRect().bottom > nav.offsetHeight);

    let current = '';
    sections.forEach((s) => {
      const top = s.offsetTop - 100;
      if (y >= top && y < top + s.clientHeight) current = s.id;
    });
    links.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + current));

    const h = window.innerHeight;
    rails.forEach((rail) => {
      const r = rail.getBoundingClientRect();
      rail.style.setProperty('--fill', Math.min(1, Math.max(0, (h - r.top) / r.height)) * 100 + '%');
    });
  };

  let queued = false;
  const onScroll = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; update(); });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  update();
})();

/* ---------- Mobile nav toggle ---------- */
(function () {
  const right = document.querySelector('nav .right');
  const toggle = document.querySelector('.nav-toggle');
  if (!right || !toggle) return;

  const set = (open) => {
    right.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
  };
  toggle.addEventListener('click', () => set(!right.classList.contains('open')));
  right.querySelectorAll('.nav-links a').forEach((a) => a.addEventListener('click', () => set(false)));
})();

/* ---------- Magnet scroll: the first downward scroll glides the whole hero out
   to the next section in one motion (and snaps back up near the top). ---------- */
(function () {
  const hero = document.querySelector('.hero-home');
  const first = document.querySelector('.hero-home ~ section');
  const nav = document.querySelector('nav');
  if (!hero || !first || !nav || reduceMotion) return;

  let animating = false;
  const targetTop = () => Math.max(0, first.getBoundingClientRect().top + window.scrollY - nav.offsetHeight);
  const glideTo = (y) => {
    animating = true;
    window.scrollTo({ top: y, behavior: 'smooth' });
    setTimeout(() => { animating = false; }, 780);
  };

  window.addEventListener('wheel', (e) => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
    const t = targetTop();
    if (animating) { e.preventDefault(); return; }
    if (e.deltaY > 0 && window.scrollY < t - 40) {
      e.preventDefault();
      glideTo(t);
    } else if (e.deltaY < 0 && window.scrollY > 30 && window.scrollY < t + 60) {
      e.preventDefault();
      glideTo(0);
    }
  }, { passive: false });
})();

/* ---------- Earlier experience: condensed rows that unfold ----------
   The toggle is built here rather than in the markup, so a visitor without
   scripting is never left with a dead control: they just get the full list. */
(function () {
  const wrap = document.querySelector('#early-experience');
  const list = wrap?.querySelector('.early-list');
  const eyebrow = wrap?.querySelector('.sub-eyebrow');
  if (!wrap || !list || !eyebrow) return;

  const count = list.querySelectorAll('.role-row').length;
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'early-toggle';
  btn.setAttribute('aria-controls', list.id);
  eyebrow.insertAdjacentElement('afterend', btn);

  const label = (condensed) => {
    btn.textContent = condensed ? `Show ${count} earlier roles` : 'Hide earlier roles';
    btn.setAttribute('aria-expanded', String(!condensed));
  };
  wrap.classList.add('is-condensed');
  label(true);

  let animating = false;
  btn.addEventListener('click', () => {
    if (animating) return;
    const from = list.offsetHeight;
    const condensed = wrap.classList.toggle('is-condensed');
    label(condensed);
    if (reduceMotion) return;

    const to = list.offsetHeight;
    animating = true;
    if (!condensed) wrap.classList.add('is-unfolding');
    list.style.overflow = 'hidden';
    list.style.height = from + 'px';
    void list.offsetHeight; /* flush, so the height below is a change to animate from */
    list.style.transition = 'height 0.42s cubic-bezier(0.22, 1, 0.36, 1)';
    list.style.height = to + 'px';

    const settle = () => {
      if (!animating) return;
      animating = false;
      ['height', 'overflow', 'transition'].forEach((p) => list.style.removeProperty(p));
      wrap.classList.remove('is-unfolding');
    };
    list.addEventListener('transitionend', function onEnd(e) {
      if (e.target !== list || e.propertyName !== 'height') return;
      list.removeEventListener('transitionend', onEnd);
      settle();
    });
    setTimeout(settle, 700);
  });
})();

/* ---------- Soft reveal: a section's rows fade and rise in as it enters view ----------
   Section headers are left out so they stay put. */
(function () {
  const rows = '.sub-eyebrow, .role-row, .work-item, .research-item, .media-feature, .cert-list, #contact p, .contact-links';
  const targets = document.querySelectorAll('body.home ' + rows.split(', ').join(', body.home '));
  if (!targets.length || reduceMotion || !('IntersectionObserver' in window)) return;

  targets.forEach((el) => el.classList.add('reveal'));
  const io = new IntersectionObserver((entries, obs) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.querySelectorAll('.reveal').forEach((el, i) => {
        el.style.transitionDelay = Math.min(i * 70, 350) + 'ms';
        el.classList.add('is-visible');
      });
      obs.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.01 });
  document.querySelectorAll('body.home section[id]').forEach((sec) => io.observe(sec));
})();

/* ---------- Case studies: the side index marks the section being read ---------- */
(function () {
  const links = document.querySelectorAll('.case-index a[href^="#"]');
  if (!links.length || !('IntersectionObserver' in window)) return;

  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      links.forEach((a) => a.classList.toggle('is-current', a.getAttribute('href') === '#' + entry.target.id));
    });
  }, { rootMargin: '-20% 0px -70% 0px' });
  links.forEach((a) => {
    const section = document.querySelector(a.getAttribute('href'));
    if (section) io.observe(section);
  });
})();
