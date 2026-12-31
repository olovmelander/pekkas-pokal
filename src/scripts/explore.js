/** The archive is small enough to search locally. Keep the original Swedish
 * spelling for display, but let a keyboard without å/ä/ö find it too. */
function fold(text) {
  return String(text).toLocaleLowerCase('sv').normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

export function matches(query, ...values) {
  const text = fold(values.join(' '));
  return fold(query).split(' ').every((word) => text.includes(word));
}

export function searchIndex({ data, games, songs, links, linksForPlayer, awards = [] }) {
  const { competitions, participants } = data;
  const years = competitions.filter((c) => c.isCovid || c.participantCount);
  const venues = new Map(years.map((c) => [c.year, c.location]));
  return [
    ...links,
    ...participants.map(({ id, name }) => ({
      title: name, type: 'Deltagare', url: linksForPlayer(id)
    })),
    ...years.map((c) => ({
      title: `${c.year} · ${c.isCovid ? 'Inställt' : c.name}`, type: c.isCovid ? 'Historik' : 'Resultat',
      detail: c.location,
      keywords: c.winner, url: `#/ar/${c.year}`
    })),
    ...games.map((g) => ({
      title: g.title, type: 'Spel', detail: String(g.year),
      keywords: [g.competition, g.tagline, venues.get(g.year)], url: `#/spel/${g.year}`
    })),
    ...awards.map((award) => ({
      title: award.name, type: 'Utmärkelse', url: `#/utmarkelser/${encodeURIComponent(award.id)}`
    })),
    ...songs.map((s) => ({
      title: s.title, type: 'Sång', detail: String(s.year),
      keywords: [s.subtitle, s.author], url: `#/sangbok/${s.id}`
    }))
  ];
}

export function searchResults(index, query) {
  const term = fold(query);
  if (!term) return index.filter((item) => item.type === 'Sida');
  const rank = ({ title, detail }) => {
    const name = fold(title);
    if (name === term) return 0;
    if (name.startsWith(term)) return 1;
    return matches(term, title, detail) ? 2 : 3;
  };
  return index.filter((item) => matches(term, item.title, item.type, item.detail, item.keywords))
    .sort((a, b) => rank(a) - rank(b));
}

function renderHits(list, items) {
  const links = items.map(({ title, url, type, detail }) => {
    const link = document.createElement('a');
    link.href = url;
    const label = document.createElement('strong');
    label.textContent = title;
    const meta = document.createElement('span');
    meta.textContent = [type, detail].filter(Boolean).join(' · ');
    link.append(label, meta);
    return link;
  });
  list.replaceChildren(...links);
  list.scrollTop = 0;
}

export function initSearch(index) {
  const dialog = document.getElementById('site-search');
  const query = document.getElementById('global-query');
  const list = document.getElementById('search-hits');
  const status = document.getElementById('search-status');

  function update() {
    const hits = searchResults(index, query.value);
    status.textContent = !query.value.trim() ? 'Gå till' :
      hits.length ? `${hits.length} träff${hits.length === 1 ? '' : 'ar'}` : 'Inga träffar. Prova ett annat namn eller år.';
    renderHits(list, hits);
  }
  function open() {
    query.value = '';
    update();
    dialog.showModal();
    query.focus();
  }
  document.getElementById('search-open').addEventListener('click', open);
  document.getElementById('search-close').addEventListener('click', () => dialog.close());
  query.addEventListener('input', update);
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog || e.target.closest('a')) dialog.close();
  });
  dialog.addEventListener('keydown', (e) => {
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Enter' && e.target === query) {
      e.preventDefault();
      list.firstElementChild?.click();
    }
    if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return;
    e.preventDefault();
    const down = e.key === 'ArrowDown';
    const current = e.target.closest('a');
    const next = current ? (down ? current.nextElementSibling : current.previousElementSibling)
      : (down ? list.firstElementChild : list.lastElementChild);
    (next || query).focus();
  });
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || !document.getElementById('game-stage').hidden) return;
    if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (e.repeat) return;
      if (dialog.open) dialog.close();
      else open();
    }
  });
  window.addEventListener('popstate', () => dialog.close());
}

/** Filter the existing items in place, keeping loaded covers, listeners and
 * the correct return destination after a visit to a game or detail page. */
export function bindCollection(form, entries, accept, unit, onUpdate) {
  const { query, resetFilters } = form.elements;
  const count = form.querySelector('output');
  const chips = form.querySelectorAll('button[data-category]');
  let category = '';
  function select(value) {
    category = value;
    chips.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.category === category)));
  }
  function update() {
    let n = 0;
    for (const { element, item } of entries) {
      element.hidden = !accept(item, query.value, category);
      if (!element.hidden) n++;
    }
    count.textContent = n ? `${n} av ${entries.length} ${unit}` : 'Inga träffar';
    onUpdate?.(n);
    resetFilters.disabled = !query.value && !category && !form.querySelector('select')?.selectedIndex;
  }
  form.addEventListener('submit', (e) => e.preventDefault());
  query.addEventListener('input', update);
  form.addEventListener('change', update);
  form.addEventListener('reset', () => {
    select('');
    // Native reset restores the controls after the event has been dispatched.
    requestAnimationFrame(update);
    query.focus();
  });
  chips.forEach((b) => b.addEventListener('click', () => {
    select(b.dataset.category);
    update();
  }));
  update();
}
