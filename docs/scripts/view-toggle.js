/* Plain / technical reading modes on case-study pages.
   Markup defaults to the technical view (body.view-tech), so crawlers and no-JS readers get everything.
   ?view=plain|tech skips the popup; otherwise the popup asks once per browser session. */
(function () {
  const KEY = 'caseView';
  const body = document.body;
  const dialog = document.getElementById('view-dialog');
  const caseStudy = (document.querySelector('.hero h1') || {}).textContent || document.title;

  const store = (v) => { try { sessionStorage.setItem(KEY, v); } catch (e) { /* private mode */ } };
  const read = () => { try { return sessionStorage.getItem(KEY); } catch (e) { return null; } };

  function setView(view, source) {
    const tech = view === 'tech';
    body.classList.toggle('view-tech', tech);
    body.classList.toggle('view-plain', !tech);
    document.querySelectorAll('[data-view-btn]').forEach((b) =>
      b.setAttribute('aria-pressed', String(b.dataset.viewBtn === view)));
    store(view);
    if (source && typeof window.gtag === 'function') {
      window.gtag('event', 'view_mode', { mode: view, source: source, case_study: caseStudy.trim() });
    }
  }

  const param = new URLSearchParams(location.search).get('view');
  const chosen = param === 'plain' || param === 'tech' ? param : read();
  setView(chosen || 'plain');

  document.querySelectorAll('[data-view-btn]').forEach((b) =>
    b.addEventListener('click', () => setView(b.dataset.viewBtn, 'toggle')));

  if (!dialog || chosen || typeof dialog.showModal !== 'function') return;

  dialog.querySelectorAll('[data-view-choice]').forEach((b) =>
    b.addEventListener('click', () => { setView(b.dataset.viewChoice, 'popup'); dialog.close(); }));
  // Esc or a click on the backdrop keeps the plain view and records the dismissal.
  dialog.addEventListener('cancel', () => setView('plain', 'popup_dismissed'));
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) { setView('plain', 'popup_dismissed'); dialog.close(); }
  });
  dialog.showModal();
})();
