/* Google Analytics (GA4). Loaded synchronously in <head>, right after the async
   gtag.js tag, so the page_view is queued immediately instead of waiting for
   the deferred main.js. Click tracking is delegated on document, so it works
   before the DOM is parsed; section and read-progress tracking wait for it.

   Custom parameters to register in GA4 (Admin > Custom definitions > Create
   custom dimension, scope Event): method, location, section_name, case_study.
   link_text, link_url and percent_scrolled reuse GA's built-in dimensions. */

(function () {
const GA_ID = 'G-6V9RNG3QS4';

/* Self-exclusion: open the site once with ?ga=off to stop this browser being
   counted (remembered in localStorage); ?ga=on undoes it. Must run before
   config, since gtag reads the disable flag when the page_view fires. */
(function () {
  try {
    const flag = new URLSearchParams(location.search).get('ga');
    if (flag === 'off') localStorage.setItem('ga-off', '1');
    if (flag === 'on') localStorage.removeItem('ga-off');
    if (localStorage.getItem('ga-off')) window['ga-disable-' + GA_ID] = true;
  } catch (e) { /* storage blocked: count the visit */ }
})();

window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
window.gtag = gtag;
gtag('js', new Date());
gtag('config', GA_ID);

const isHome = () => document.body.classList.contains('home');
const caseStudy = () => (isHome() ? undefined : document.querySelector('h1')?.textContent.trim());
const text = (el) => el.textContent.replace(/\s+/g, ' ').trim();

/* Where on the page a link sits, so the same channel can be compared across
   placements (hero row vs closing contact band vs nav vs a case study). */
function locationOf(a) {
  if (a.closest('nav')) return 'nav';
  if (a.closest('.hero-contact')) return 'hero';
  if (a.closest('#contact')) return 'contact';
  if (a.closest('footer')) return 'footer';
  return isHome() ? 'body' : 'case_study';
}

/* Contact channel from the href. Scholar *profile* links count as contact;
   individual paper links (view_citation) are caught earlier as paper_click. */
function contactMethod(href) {
  if (href.startsWith('mailto:')) return 'email';
  if (href.startsWith('tel:')) return 'phone';
  if (href.includes('linkedin.com/in/')) return 'linkedin';
  if (href.includes('github.com/')) return 'github';
  if (href.includes('scholar.google.com/citations?user=')) return 'scholar';
  return null;
}

document.addEventListener('click', (e) => {
  /* The Earlier Experience toggle is a button; its own handler has already
     flipped aria-expanded by the time the click bubbles up here. */
  const toggle = e.target.closest('.early-toggle');
  if (toggle) {
    gtag('event', 'early_experience_toggle', { expanded: toggle.getAttribute('aria-expanded') === 'true' });
    return;
  }

  const a = e.target.closest('a[href]');
  if (!a) return;
  const href = a.getAttribute('href');
  const base = { link_text: text(a), link_url: a.href, location: locationOf(a) };

  if (href.endsWith('.pdf')) {
    gtag('event', 'resume_open', { location: base.location, case_study: caseStudy() });
  } else if (a.classList.contains('work-item')) {
    gtag('event', 'case_study_open', { case_study: text(a.querySelector('h3')) });
  } else if (a.closest('.research-item')) {
    gtag('event', 'paper_click', { ...base, link_text: text(a.closest('.research-item').querySelector('.research-title')) });
  } else if (a.closest('.media-feature')) {
    gtag('event', 'press_click', base);
  } else if (a.closest('.cert-list')) {
    const issuer = a.closest('div')?.querySelector('dt');
    gtag('event', 'certification_click', { ...base, link_text: (issuer ? text(issuer) + ': ' : '') + text(a) });
  } else {
    const method = contactMethod(href);
    if (method) gtag('event', 'contact_click', { method, location: base.location, case_study: caseStudy() });
  }
});

document.addEventListener('DOMContentLoaded', () => {
  if (!('IntersectionObserver' in window)) return;

  /* Homepage: one section_view per section per visit, fired when the section's
     top passes the upper 60% of the screen. Tall sections never fit a ratio
     threshold, so this watches the top edge instead. */
  if (isHome()) {
    const seen = new Set();
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        const id = entry.target.id;
        if (!entry.isIntersecting || seen.has(id)) return;
        seen.add(id);
        io.unobserve(entry.target);
        gtag('event', 'section_view', { section_name: id });
      });
    }, { rootMargin: '0px 0px -40% 0px' });
    document.querySelectorAll('section[id]:not(#about)').forEach((s) => io.observe(s));
    return;
  }

  /* Case studies: reading milestones at 25/50/75/100% of the article (nav to
     last section), each sent once. GA4 already records engagement time per
     page, so time-on-case-study needs no event of its own. */
  const title = caseStudy();
  const sections = document.querySelectorAll('body > section');
  if (!title || !sections.length) return;
  const end = sections[sections.length - 1];
  const marks = [25, 50, 75, 100];
  let next = 0;
  const check = () => {
    const total = end.offsetTop + end.offsetHeight - window.innerHeight;
    const pct = total <= 0 ? 100 : (window.scrollY / total) * 100;
    while (next < marks.length && pct >= marks[next] - 1) {
      gtag('event', 'read_progress', { case_study: title, percent_scrolled: marks[next] });
      next++;
    }
    if (next >= marks.length) window.removeEventListener('scroll', onScroll);
  };
  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; check(); });
  };
  window.addEventListener('scroll', onScroll, { passive: true });
  check();
});
})();
