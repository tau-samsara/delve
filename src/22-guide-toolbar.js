  // ---------------------------------------------------------------------------
  // Guide toolbar: Favorites, Sort, Search (167) and the tape stack's tabs (56) at the top of the guide, plus a star on every channel. Guide view only.
  // Channels are hidden / re-ordered with an attribute and CSS `order`, so the site's elements are never moved or rebuilt.
  // ---------------------------------------------------------------------------
  const BAR_CSS = `
.delve-bar { position: sticky; top: var(--dock-h, 0px); z-index: 8; flex: 0 0 auto; box-sizing: border-box; height: 52px; padding: 8px; display: flex; align-items: center; gap: 8px; background: inherit; }
.delve-bar button { min-height: 36px; padding: 0 14px; text-transform: uppercase; letter-spacing: 1px; font-weight: 700; cursor: pointer; }
.delve-bar .delve-select { display: inline-block; width: auto; min-width: 190px; }
.delve-searchbtn > svg { display: none; width: 18px; height: 18px; fill: currentColor; }
.delve-bar > [hidden] { display: none !important; }   /* the site's button classes set a display that beats [hidden] */
@media (max-width: 480px) {
  .delve-bar, .delve-bar > .delve-modebar { gap: 4px; }
  .delve-bar button { padding: 0 8px; letter-spacing: 0; }
  .delve-bar .delve-select { min-width: 0; flex: 1 1 0; width: 0; padding: 0 4px 0 8px !important; }   /* !important: the site's buttons have a heavier padding */
  .delve-bar .delve-fav-label, .delve-bar .delve-hidden-label, .delve-bar .delve-search-label { display: none; }
  .delve-searchbtn > svg { display: block; }
}
html[data-delve-bar] :is(.app--guide, .app--watch:not(.app--channel)) .tv-grid .grid-time-header { top: calc(var(--dock-h, 0px) + 52px) !important; }   /* !important: the site has a heavier rule in watch mode */
:is(.app--guide, .app--watch:not(.app--channel)) .grid-time-header { order: -1; }
:is(.app--guide, .app--watch:not(.app--channel)) :is(.grid-row[data-delve-hide], .grid-row[data-delve-hide] + .guide-card) { display: none !important; }
:is(.app--guide, .app--watch:not(.app--channel)) .grid-row[data-delve-dim] { opacity: .45; }
@keyframes delve-rise { from { background-color: color-mix(in srgb, var(--8s-yellow, #ffd740) 30%, transparent); } to { background-color: transparent; } }
:is(.app--guide, .app--watch:not(.app--channel)) .grid-row[data-delve-rise] { animation: delve-rise 2s ease-out; }
.delve-chan-actions { grid-column: 1 / -1; display: flex; gap: 8px; }
.delve-chan-actions button { flex: 1 1 0; }
.delve-chan-actions [hidden] { display: none; }
.delve-star, .delve-hidebtn { flex: 0 0 auto; align-self: center; width: 16px; height: 28px; margin: 0 0 0 -2px; padding: 0; border: 0; background: transparent; cursor: pointer; font-size: 16px; line-height: 28px; color: inherit; opacity: .35; }
/* The site's cell is a small grid here with no free column: the icons stack at its right edge, above the program list's button. */
@media (max-width: 600px) {
  :root .tv-grid .grid-row .grid-channel-info > :is(.delve-star, .delve-hidebtn) { position: absolute; top: 1px; right: 2px; width: 22px; height: 26px; margin: 0; line-height: 26px; }
  :root .tv-grid .grid-row .grid-channel-info > .delve-star ~ .delve-hidebtn { top: 27px; }
  :root .tv-grid .grid-row .grid-channel-info > .delve-star:has(~ .delve-hidebtn):has(~ .delve-programs-btn) { height: 17px; line-height: 17px; }
  :root .tv-grid .grid-row .grid-channel-info > .delve-star ~ .delve-hidebtn:has(~ .delve-programs-btn) { top: 18px; height: 16px; line-height: 16px; }
  .grid-channel-info:has(> :is(.delve-star, .delve-hidebtn, .delve-programs-btn)) .grid-channel-name { padding-right: 14px; }
}
.delve-star:hover, .delve-hidebtn:hover { opacity: 1; }
html[data-delve-favorites] .grid-channel-fav { display: none; }
.delve-star.on { opacity: 1; color: var(--8s-yellow, #ffd740); }
.delve-bar button:focus-visible, .delve-bar select:focus-visible, .delve-star:focus-visible, .delve-hidebtn:focus-visible { outline: 2px solid var(--cyan, #00ccdd); outline-offset: 2px; }
`;

  const guideRows = () => Array.from(document.querySelectorAll(':is(.app--guide, .app--watch:not(.app--channel)) .tv-grid .grid-row'));
  // Favorites are the site's own list: its Profile page edits the same one, and signed in it follows the account.
  function siteFavorites() {
    try {
      const list = JSON.parse(localStorage.getItem(SITE_FAVORITES_KEY) || '[]');
      return Array.isArray(list) ? list.filter(id => typeof id === 'string') : [];
    } catch (e) { return []; }
  }
  function setSiteFavorites(list) {
    try {
      if (list.length) localStorage.setItem(SITE_FAVORITES_KEY, JSON.stringify(list));
      else localStorage.removeItem(SITE_FAVORITES_KEY);
    } catch (e) { console.warn('[delve] could not save favorites', e); return; }
    window.dispatchEvent(new CustomEvent(SITE_SETTINGS_EVENT));
  }
  function addSiteFavorites(ids) {
    const list = siteFavorites();
    const added = ids.filter((id, i) => id && !list.includes(id) && ids.indexOf(id) === i);
    if (added.length) setSiteFavorites(list.concat(added));
  }
  const isFav = id => siteFavorites().includes(id);
  function toggleFav(id) {
    const list = siteFavorites();
    setSiteFavorites(list.includes(id) ? list.filter(other => other !== id) : list.concat(id));
    ensureGuide();
  }
  // The Profile page, another tab or a signed-in account can change the list too.
  window.addEventListener(SITE_SETTINGS_EVENT, () => ensureGuide());
  window.addEventListener('storage', e => { if (e.key === SITE_FAVORITES_KEY || e.key === null) ensureGuide(); });

  const isHiddenChannel = id => settings.hiddenChannels.indexOf(id) !== -1;
  function toggleHiddenChannel(id) {
    const list = settings.hiddenChannels.slice();
    const i = list.indexOf(id);
    if (i === -1) list.push(id); else list.splice(i, 1);
    setSettings({ hiddenChannels: list });
    ensureGuide();
  }

  let bar = null, favBtn = null, hiddenBtn = null, sortSel = null, searchBtn = null;
  function buildBar() {
    const b = el('div', 'delve-bar');
    favBtn = el('button', 'delve-favbtn popup-toggle-btn');
    favBtn.append('★', el('span', 'delve-fav-label', ' Favorites'));   // the label hides on phones (see BAR_CSS)
    favBtn.title = 'Favorites only';
    favBtn.type = 'button';
    favBtn.addEventListener('click', () => { setSettings({ favOnly: !settings.favOnly }); ensureGuide(); });
    hiddenBtn = el('button', 'delve-hiddenbtn popup-toggle-btn');
    hiddenBtn.append('⊘', el('span', 'delve-hidden-label', ' Hidden'));
    hiddenBtn.title = 'Show hidden channels';
    hiddenBtn.type = 'button';
    hiddenBtn.addEventListener('click', () => { setSettings({ showHidden: !settings.showHidden }); ensureGuide(); });
    sortSel = el('select', 'delve-select bbtn bbtn-outline');
    sortSel.setAttribute('aria-label', 'Sort channels');
    Object.keys(SORTS).forEach(k => { const o = el('option', null, (window.matchMedia('(max-width: 480px)').matches ? '' : 'Sort: ') + SORTS[k]); o.value = k; sortSel.append(o); });
    sortSel.addEventListener('change', () => { setSettings({ sort: sortSel.value }); ensureGuide(); });
    searchBtn = el('button', 'delve-searchbtn bbtn bbtn-outline');
    searchBtn.append(cablePathIcon(cableMagnifierPath()), el('span', 'delve-search-label', 'Search'));   // phones show the icon, others the word
    searchBtn.type = 'button';
    searchBtn.title = 'Search channels and programs';
    searchBtn.setAttribute('aria-label', 'Search channels and programs');
    searchBtn.addEventListener('click', () => guideSearch.open());
    b.append(favBtn, hiddenBtn, sortSel, searchBtn);
    return b;
  }
  // The sort in effect: Channel # when the Sort feature is off, or when "Favorites first" is chosen but Favorites is off.
  const effectiveSort = () => !settings.sortOn ? 'dial' : (settings.sort === 'favorites' && !settings.favoritesOn ? 'dial' : settings.sort);

  function ensureBar() {
    const grid = document.querySelector(':is(.app--guide, .app--watch:not(.app--channel)) .tv-grid');
    // With every tool switched off there is nothing to put on the bar, so there is no bar.
    if (!grid || !(settings.favoritesOn || settings.hideChannelsOn || settings.sortOn || settings.searchOn || settings.tapesOn)) {
      if (bar && bar.parentNode) bar.remove();
      root.removeAttribute('data-delve-bar');
      return;
    }
    if (!bar) bar = buildBar();
    if (grid.firstElementChild !== bar) grid.prepend(bar);
    root.setAttribute('data-delve-bar', '1');
    favBtn.hidden = !settings.favoritesOn;
    hiddenBtn.hidden = !settings.hideChannelsOn;
    hiddenBtn.classList.toggle('popup-toggle-btn--on', settings.showHidden);
    hiddenBtn.setAttribute('aria-pressed', String(settings.showHidden));
    sortSel.hidden = !settings.sortOn;
    searchBtn.hidden = !settings.searchOn;
    const favOpt = sortSel.querySelector('option[value="favorites"]');
    // Only when it changes: any write makes the browser redraw the open list.
    if (favOpt && favOpt.hidden === settings.favoritesOn) favOpt.disabled = favOpt.hidden = !settings.favoritesOn;
    favBtn.classList.toggle('popup-toggle-btn--on', settings.favOnly);
    favBtn.setAttribute('aria-pressed', String(settings.favOnly));
    if (sortSel.value !== effectiveSort()) sortSel.value = effectiveSort();
  }

  function ensureStars(rows) {
    if (root.hasAttribute('data-delve-favorites') !== settings.favoritesOn) root.toggleAttribute('data-delve-favorites', settings.favoritesOn);   // Delve's star replaces the site's
    if (!settings.favoritesOn) { document.querySelectorAll('.delve-star').forEach(n => n.remove()); return; }
    rows.forEach(row => {
      const info = row.querySelector('.grid-channel-info');
      if (!info) { warnMissing('.grid-channel-info', 'Favorites'); return; }
      let star = info.querySelector(':scope > .delve-star');
      if (!star) {
        star = el('button', 'delve-star');
        star.type = 'button';
        star.textContent = '★';
        info.prepend(star);   // left of the channel number
      }
      const on = isFav(row.dataset.channel);
      star.classList.toggle('on', on);
      star.setAttribute('aria-pressed', String(on));
      const label = on ? 'Remove from favorites' : 'Add to favorites';
      if (star.title !== label) { star.title = label; star.setAttribute('aria-label', label); }
    });
  }

  function ensureHideButtons(rows) {
    if (!settings.hideChannelsOn) { document.querySelectorAll('.delve-hidebtn').forEach(n => n.remove()); return; }
    rows.forEach(row => {
      const info = row.querySelector('.grid-channel-info');
      if (!info) { warnMissing('.grid-channel-info', 'Hide channels'); return; }
      let btn = info.querySelector(':scope > .delve-hidebtn');
      if (!btn) {
        btn = el('button', 'delve-hidebtn');
        btn.type = 'button';
        const star = info.querySelector(':scope > .delve-star');
        if (star) star.after(btn); else info.prepend(btn);
      }
      const hidden = isHiddenChannel(row.dataset.channel);
      const text = hidden ? '↺' : '✕';
      if (btn.textContent !== text) btn.textContent = text;
      const label = hidden ? 'Unhide channel' : 'Hide channel';
      if (btn.title !== label) { btn.title = label; btn.setAttribute('aria-label', label); }
    });
  }

  function applyFilter(rows) {
    rows.forEach(row => {
      const id = row.dataset.channel;
      const channelHidden = settings.hideChannelsOn && isHiddenChannel(id);
      const hide = (settings.favoritesOn && settings.favOnly && !isFav(id)) || (channelHidden && !settings.showHidden);
      if (hide !== row.hasAttribute('data-delve-hide')) row.toggleAttribute('data-delve-hide', hide);
      const dim = channelHidden && settings.showHidden;
      if (dim !== row.hasAttribute('data-delve-dim')) row.toggleAttribute('data-delve-dim', dim);
    });
  }

  let orderSig = '';
  let lastRanks = null;
  function flashRise(ids, rows) {
    const risen = rows.filter(row => ids.has(row.dataset.channel));
    if (!risen.length) return;
    risen.forEach(row => row.removeAttribute('data-delve-rise'));
    void risen[0].offsetWidth;   // restart the animations
    risen.forEach(row => {
      row.setAttribute('data-delve-rise', '');
      setTimeout(() => row.removeAttribute('data-delve-rise'), 2200);
    });
  }
  const rowViewers = row => {
    const v = row.querySelector('.grid-channel-viewers');
    if (!v) return 0;
    return parseInt(((v.getAttribute('title') || v.textContent) + '').replace(/[^\d]/g, ''), 10) || 0;
  };
  const rowName = row => (((row.querySelector('.grid-channel-name-text') || {}).textContent) || row.dataset.channel || '').trim().toLowerCase();
  function applyOrder(rows) {
    const sortKey = effectiveSort();
    let style = document.getElementById('delve-order');
    if (sortKey === 'dial') {
      if (orderSig !== 'dial' && style) style.textContent = '';
      orderSig = 'dial';
      lastRanks = null;
      return;
    }
    const seen = new Set();   // one order per channel
    const items = rows.filter(r => !seen.has(r.dataset.channel) && seen.add(r.dataset.channel))
      .map((row, i) => ({ id: row.dataset.channel, i, name: rowName(row), viewers: rowViewers(row), fav: isFav(row.dataset.channel) ? 0 : 1 }));
    // Names and viewer counts fill in after the rows appear, and change while watching: they belong in the signature.
    const sig = sortKey + '|' + items.map(it => [it.id, it.name, it.viewers, it.fav].join(':')).join(',');
    if (sig === orderSig && style && style.isConnected) return;
    orderSig = sig;
    if (!style) {
      style = document.createElement('style');
      style.id = 'delve-order';
    }
    if (!style.isConnected) (document.head || root).appendChild(style);
    const cmp = {
      name: (a, b) => a.name.localeCompare(b.name) || a.i - b.i,
      viewers: (a, b) => b.viewers - a.viewers || a.i - b.i,
      favorites: (a, b) => a.fav - b.fav || a.i - b.i,
    }[sortKey];
    items.sort(cmp);
    const ranks = new Map(items.map((it, n) => [it.id, n]));
    if (lastRanks && lastRanks.sortKey === sortKey) flashRise(new Set(items.map(it => it.id).filter(id => ranks.get(id) < lastRanks.map.get(id))), rows);
    lastRanks = { sortKey, map: ranks };
    const order = items.map(it => it.id).join('\n');
    if (style.textContent && style.dataset.order === order) return;   // only the counts changed
    style.dataset.order = order;
    // The site's program card is its own element right after the channel's row: it takes the row's order (ties keep page order).
    style.textContent = items.map((it, n) => {
      const id = CSS.escape(it.id), guide = ':is(.app--guide, .app--watch:not(.app--channel))';
      return guide + ' .grid-row[data-channel="' + id + '"], ' + guide + ' .guide-card:has(.scard[data-channel="' + id + '"]){order:' + (n + 1) + '}';
    }).join('\n');
  }

