/* Google Analytics (GA4). Loaded synchronously in <head>, right after the async
   gtag.js tag, so the page_view is queued immediately instead of waiting for
   the deferred main.js. Click tracking is delegated on document, so it works
   before the DOM is parsed; section and read-progress tracking wait for it.
   Dashboard setup, events and the bots-vs-people reports are in ANALYTICS.md. */

(function () {
const GA_ID = 'G-6V9RNG3QS4';

/* Self-exclusion: open the site once with ?ga=off to stop this browser being
   counted (remembered in localStorage); ?ga=on undoes it. Must run before
   config, since gtag reads the disable flag when the page_view fires. */
try {
  const flag = new URLSearchParams(location.search).get('ga');
  if (flag === 'off') localStorage.setItem('ga-off', '1');
  if (flag === 'on') localStorage.removeItem('ga-off');
  if (localStorage.getItem('ga-off')) window['ga-disable-' + GA_ID] = true;
} catch (e) { /* storage blocked: count the visit */ }

/* Bots that run JavaScript (headless browsers, link scanners, audit tools) are
   labelled, not dropped: every event they send carries traffic_type "bot", and
   a GA data filter on that value excludes or isolates them. GA4 already drops
   the crawlers on the IAB list before this ever runs. */
const looksAutomated =
  navigator.webdriver === true ||
  /(?:^|[^a-z])(?:bot|crawler|spider)(?:[^a-z]|$)|[a-z]bot\/|headless|lighthouse|pagespeed|gtmetrix|pingdom|phantomjs|puppeteer|playwright|selenium/i.test(navigator.userAgent) ||
  !navigator.languages || navigator.languages.length === 0;

window.dataLayer = window.dataLayer || [];
function gtag() { dataLayer.push(arguments); }
window.gtag = gtag;
gtag('js', new Date());
gtag('config', GA_ID, looksAutomated ? { traffic_type: 'bot' } : {});

/* The positive signal: one human_signal event on the first real input. A
   session that contains it had a person behind it. Scroll is left out because
   scripts can trigger it; isTrusted rules out synthetic events. */
const inputs = ['pointermove', 'pointerdown', 'keydown', 'touchstart', 'wheel'];
function onInput(e) {
  if (!e.isTrusted) return;
  inputs.forEach((type) => window.removeEventListener(type, onInput, true));
  gtag('event', 'human_signal', { signal: e.type, ms_since_load: Math.round(performance.now()) });
}
inputs.forEach((type) => window.addEventListener(type, onInput, { capture: true, passive: true }));

const isHome = () => document.body.classList.contains('home');
const caseStudy = () => (isHome() ? undefined : document.querySelector('h1')?.textContent.trim());
const text = (el) => el.textContent.replace(/\s+/g, ' ').trim();

/* Where on the page a link sits, so the same channel can be compared across
   placements (hero plate vs closing contact band vs nav vs a case study). */
function locationOf(a) {
  if (a.closest('nav')) return 'nav';
  if (a.closest('.hero-contact')) return 'hero';
  if (a.closest('#contact')) return 'contact';
  if (a.closest('footer')) return 'footer';
  return isHome() ? 'body' : 'case_study';
}

/* Contact channel from the href. A link to one of the project repos counts as
   GitHub; individual paper links are caught earlier as paper_click. */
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

  if (a.classList.contains('work-link')) {
    gtag('event', 'case_study_open', { case_study: text(a) });
  } else if (a.closest('.research-item')) {
    gtag('event', 'paper_click', base);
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
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        gtag('event', 'section_view', { section_name: entry.target.id });
      });
    }, { rootMargin: '0px 0px -40% 0px' });
    document.querySelectorAll('section[id]:not(#about)').forEach((s) => io.observe(s));
    return;
  }

  /* Case studies: reading milestones at 25/50/75/100% of the article, each
     sent once. GA4 already records engagement time per page, so time on a
     case study needs no event of its own. */
  const title = caseStudy();
  const article = document.querySelector('.case-body');
  if (!title || !article) return;
  const marks = [25, 50, 75, 100];
  let next = 0;
  const check = () => {
    const total = article.offsetTop + article.offsetHeight - window.innerHeight;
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
