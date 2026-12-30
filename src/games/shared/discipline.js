/** Reuse the cup's actual event, controls and scoring in single-event practice.
 * Only completed cups write to the game's overall record. */
export function createPractice(game, id, events, maximum, select) {
  let single = false;
  const records = events.map(({ kind }) => {
    const key = `pp-${id}-event-${kind}`;
    let best = 0;
    try {
      const saved = Number(localStorage.getItem(key));
      if (Number.isInteger(saved) && saved > 0 && saved <= maximum) best = saved;
    } catch { /* Session records still work without storage. */ }
    return { key, best };
  });
  const format = (n) => n.toLocaleString('sv-SE');
  function choose(index, practice) {
    single = practice;
    game.root.classList.toggle('arcade-practice', single);
    select(index);
  }
  function menu() {
    return `<div class="discipline-menu"><strong>Träna en gren</strong>${events.map(({ name }, i) =>
      `<button type="button" data-practice="${i}"><span>0${i + 1}</span>${name}<small>${records[i].best ? `${format(records[i].best)} p` : ''}</small></button>`
    ).join('')}</div>`;
  }
  game.listen(game.ui.querySelector('.arcade-overlay'), 'click', (e) => {
    const button = e.target.closest('[data-practice]');
    if (!button || game.paused) return;
    if (button.dataset.practice === 'menu') {
      game.showPanel({
        title: 'Välj gren', eyebrow: 'Träning · personbästa', body: menu(),
        button: 'Spela hela tävlingen', onStart: () => choose(0, false)
      });
    } else choose(Number(button.dataset.practice), true);
  });
  function result(index, points, summary) {
    const record = records[index];
    const improved = points > record.best;
    if (improved) {
      record.best = points;
      try { localStorage.setItem(record.key, String(points)); } catch { /* private mode */ }
    }
    if (!single) return false;
    game.showPanel({
      eyebrow: `Träning · ${events[index].name}`, title: `${format(points)} av ${format(maximum)} p`,
      body: `<p><b>${improved ? 'Nytt grenrekord!' : `Grenrekord ${format(record.best)} p`}</b></p>
        <p>${summary}</p><button class="discipline-back" type="button" data-practice="menu">Byt gren eller spela hela tävlingen</button>`,
      button: 'Träna igen', onStart: () => choose(index, true)
    });
    return true;
  }
  return { menu, result, get active() { return single; } };
}
