// Filter på klassificering, personuppgifter (PU), kravstatus och informationstyp — döljer icke-matchande rader och meddelar via aria-live.
// Återställer filtret när en ankarlänk pekar på ett dolt område eller en dold process och låter Escape stänga PU-förklaringar.
(function () {
  const buttons = document.querySelectorAll('.filter-btn');
  const selects = document.querySelectorAll('.filter-sel select');
  const body = document.body;
  const status = document.getElementById('filter-status');
  const state = { cls: 'all', pu: 'all', krav: 'all', info: 'all' };

  const clsLabels = {
    allmaen: 'allmänna',
    typisk: 'typiska',
    villkorad: 'villkorade',
    bransch: 'bransch- eller storleksberoende',
    mognads: 'mognadsberoende'
  };
  const puLabels = { pu: 'med PU eller PU?', normalt: 'med PU', mojligt: 'med PU?', nej: 'utan PU' };
  const kravLabels = { lagkrav: 'lagkrav', lagreglerad: 'lagreglerade', praxis: 'praxis' };
  const infoLabels = {
    grunddata: 'med grunddata',
    transaktioner: 'med transaktioner',
    arenden: 'med ärenden',
    beslut: 'med beslut',
    avtal: 'med avtal',
    kommunikation: 'med kommunikation',
    styrande: 'med styrande information',
    teknisk: 'med teknisk information',
    efterlevnad: 'med efterlevnadsinformation'
  };

  function isActive() {
    return state.cls !== 'all' || state.pu !== 'all' || state.krav !== 'all' || state.info !== 'all';
  }

  function matches(row) {
    if (state.cls !== 'all' && row.dataset.cls !== state.cls) return false;
    if (state.pu === 'pu') {
      if (row.dataset.pu === 'nej') return false;
    } else if (state.pu !== 'all' && row.dataset.pu !== state.pu) {
      return false;
    }
    if (state.krav !== 'all' && row.dataset.krav !== state.krav) return false;
    if (state.info !== 'all' && (row.dataset.info || '').split(' ').indexOf(state.info) === -1) return false;
    return true;
  }

  function applyFilter() {
    buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.f === state.cls ? 'true' : 'false'));
    selects.forEach(s => {
      s.value = state[s.dataset.dim];
      s.classList.toggle('is-set', s.value !== 'all');
    });

    const active = isActive();
    body.classList.toggle('filter-active', active);
    // Markera den valda typen av informationstillgång i raderna.
    if (state.info !== 'all') body.dataset.info = state.info;
    else delete body.dataset.info;
    let total = 0;
    document.querySelectorAll('.cat').forEach(cat => {
      let any = false;
      cat.querySelectorAll('tbody tr').forEach(row => {
        const m = !active || matches(row);
        row.classList.toggle('match', active && m);
        if (m) { any = true; total++; }
      });
      cat.classList.toggle('has-match', active && any);
    });

    if (status) {
      if (!active) {
        status.textContent = 'Visar samtliga ' + total + ' processer.';
      } else {
        const parts = [];
        if (state.cls !== 'all') parts.push(clsLabels[state.cls] || state.cls);
        if (state.krav !== 'all') parts.push(kravLabels[state.krav] || state.krav);
        if (state.pu !== 'all') parts.push(puLabels[state.pu] || state.pu);
        if (state.info !== 'all') parts.push(infoLabels[state.info] || state.info);
        status.textContent = 'Visar ' + total + ' ' + (total === 1 ? 'process' : 'processer') + ': ' + parts.join(', ') + '.';
      }
    }
  }

  function resetFilters() {
    state.cls = 'all';
    state.pu = 'all';
    state.krav = 'all';
    state.info = 'all';
    applyFilter();
  }

  buttons.forEach(b => {
    b.addEventListener('click', () => {
      state.cls = b.dataset.f;
      applyFilter();
    });
  });
  selects.forEach(s => {
    s.value = 'all';
    s.addEventListener('change', () => {
      state[s.dataset.dim] = s.value;
      applyFilter();
    });
  });

  // Räknaren står redan i HTML-koden. Skriv bara om den om antalet skiljer sig,
  // så att aria-live inte avbryter skärmläsaren vid sidladdning.
  const initialTotal = document.querySelectorAll('.proc-tbl tbody tr').length;
  const initialText = 'Visar samtliga ' + initialTotal + ' processer.';
  if (status && status.textContent.trim() !== initialText) status.textContent = initialText;

  // Ankarlänkar till ett område eller en process som filtret döljer: återställ filtret först,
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
      resetFilters();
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
