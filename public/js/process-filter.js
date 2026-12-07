// Filter på klassificering — döljer icke-matchande rader och meddelar via aria-live.
// Återställer filtret när en ankarlänk pekar på ett dolt område eller en dold process och låter Escape stänga PU-förklaringar.
(function () {
  const buttons = document.querySelectorAll('.filter-btn');
  const body = document.body;
  const status = document.getElementById('filter-status');

  const labels = {
    all: 'samtliga processer',
    allmaen: 'allmänna processer',
    typisk: 'typiska processer',
    villkorad: 'villkorade processer',
    bransch: 'bransch- eller storleksberoende processer',
    mognads: 'mognadsberoende processer'
  };

  function applyFilter(f) {
    buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.f === f ? 'true' : 'false'));

    let total = 0;
    if (f === 'all') {
      body.classList.remove('filter-active');
      document.querySelectorAll('.proc-tbl tbody tr').forEach(r => {
        r.classList.remove('match');
        total++;
      });
      document.querySelectorAll('.cat').forEach(c => c.classList.remove('has-match'));
    } else {
      body.classList.add('filter-active');
      document.querySelectorAll('.cat').forEach(cat => {
        let any = false;
        cat.querySelectorAll('tbody tr').forEach(r => {
          const m = r.dataset.cls === f;
          r.classList.toggle('match', m);
          if (m) { any = true; total++; }
        });
        cat.classList.toggle('has-match', any);
      });
    }

    if (status) {
      if (f === 'all') {
        status.textContent = 'Visar samtliga ' + total + ' processer.';
      } else {
        status.textContent = 'Visar ' + total + ' ' + (labels[f] || 'processer') + '.';
      }
    }
  }

  buttons.forEach(b => {
    b.addEventListener('click', () => applyFilter(b.dataset.f));
  });

  // Räknaren står redan i HTML-koden. Skriv bara om den om antalet skiljer sig,
  // så att aria-live inte avbryter skärmläsaren vid sidladdning.
  const initialTotal = document.querySelectorAll('.proc-tbl tbody tr').length;
  const initialText = 'Visar samtliga ' + initialTotal + ' processer.';
  if (status && status.textContent.trim() !== initialText) status.textContent = initialText;

  // Ankarlänkar till ett område som filtret döljer: återställ filtret först,
  // annars finns det inget att rulla till.
  function revealTarget(hash, scroll) {
    if (!hash || hash.length < 2 || !body.classList.contains('filter-active')) return;
    let target = null;
    try { target = document.getElementById(decodeURIComponent(hash.slice(1))); } catch (e) { return; }
    if (!target) return;
    // Målet kan vara ett område eller en enskild process (rad med permanent ID).
    const row = target.closest('tr');
    const cat = target.closest('.cat');
    const hidden = row ? !row.classList.contains('match') : (cat && !cat.classList.contains('has-match'));
    if (hidden) {
      applyFilter('all');
      if (scroll) target.scrollIntoView();
    }
  }
  document.addEventListener('click', e => {
    const a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (a) revealTarget(a.getAttribute('href'), false);
  });
  window.addEventListener('hashchange', () => revealTarget(location.hash, true));

  // PU-förklaringar: Escape stänger den synliga förklaringen utan att flytta fokus.
  const pdSelector = '.pd-tag[aria-label]';
  let hovered = null;
  document.addEventListener('mouseover', e => {
    const t = e.target.closest ? e.target.closest(pdSelector) : null;
    if (t) hovered = t;
  });
  document.addEventListener('mouseout', e => {
    const t = e.target.closest ? e.target.closest(pdSelector) : null;
    if (t) {
      t.classList.remove('is-dismissed');
      if (hovered === t) hovered = null;
    }
  });
  document.addEventListener('focusout', e => {
    if (e.target.classList && e.target.classList.contains('pd-tag')) e.target.classList.remove('is-dismissed');
  });
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const active = document.activeElement;
    if (active && active.classList && active.classList.contains('pd-tag')) active.classList.add('is-dismissed');
    if (hovered) hovered.classList.add('is-dismissed');
  });
})();
