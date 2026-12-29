  // ---------------------------------------------------------------------------
  // Cable box Channel Selector (the heart on a list's page in Favorite Lists Setup, 995): every channel, six at a time; Enter adds the
  // highlighted one to the list or removes it, and Left and Right change the order. It opens over that page.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableFavoritesSetup({ keyLines, visibleChannels, favorites, comparisonBy, closed }) {
    const REFRESH_MS = 15000;
    const ROWS = cableScrollingRowCount();
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const FAVORITES_CSS = `
.delve-cablebox-favorites {
  --u: var(--cb-u);
  position: fixed; inset: var(--cb-top) var(--cb-right) var(--cb-bottom) var(--cb-left); z-index: 2147483645; visibility: visible !important;
  display: grid; grid-template-rows: var(--cb-header-height) 6.5% minmax(0, 1fr) 6.6%; background: var(--cb-bar);
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.2 var(--cb-font); text-align: left;
}
.delve-cablebox-favorites[hidden] { display: none; }
.delve-cablebox-favorites-panel { display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: var(--cb-header-rows); min-height: 0; min-width: 0; }
.delve-cablebox-favorites-bar {
  display: flex; align-items: last baseline; gap: var(--cb-bar-gap); padding: var(--cb-bar-padding);
  background: var(--cb-bar); border-bottom: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-favorites-name { flex: 1; font-size: var(--cb-size-name); font-weight: bold; line-height: 1; }
.delve-cablebox-favorites-logo { flex: none; height: calc(var(--u) * 8); image-rendering: pixelated; }
.delve-cablebox-favorites-corner { display: flex; flex-direction: column; align-items: flex-end; min-width: 0; line-height: 1.15; white-space: nowrap; }
.delve-cablebox-favorites-list-line { max-width: 100%; overflow-x: clip; text-overflow: ellipsis; }
.delve-cablebox-favorites-corner svg { height: 0.85em; width: 0.93em; margin-right: 0.4em; vertical-align: -0.08em; }
.delve-cablebox-favorites-info {
  padding: var(--cb-info-padding); background: linear-gradient(var(--cb-info-dark), var(--cb-info-light));
  color: var(--cb-info-text); line-height: var(--cb-info-line-height); min-height: 0; overflow: hidden;
}
.delve-cablebox-favorites-channel { color: var(--cb-highlight); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-favorites-head {
  display: flex; align-items: center; justify-content: space-between; padding: 0 calc(var(--cb-width) * 0.075) 0 var(--cb-text-left);
  border-top: var(--cb-divider-width) solid var(--cb-divider); line-height: calc(var(--u) * 4); white-space: nowrap;
}
.delve-cablebox-favorites-heading > svg { width: var(--cb-list-icon-size); height: var(--cb-list-icon-size); margin-right: var(--cb-list-icon-gap); vertical-align: -0.3em; }
.delve-cablebox-favorites-sort {
  display: flex; align-items: center; justify-content: space-between; gap: calc(var(--u) * 1.2); align-self: stretch; box-sizing: border-box; width: calc(var(--u) * 48);
  padding: 0 calc(var(--u) * 2.5); background: var(--cb-program); border: solid var(--cb-text); border-width: 0 var(--cb-edge-width);
}
/* Larger than the arrow drawn in it, for the mouse. */
.delve-cablebox-favorites-arrow { box-sizing: content-box; display: grid; align-items: center; align-self: stretch; width: calc(var(--u) * 1.3); padding: 0 calc(var(--u) * 2); margin: 0 calc(var(--u) * -2); filter: drop-shadow(var(--cb-icon-shadow)); }
.delve-cablebox-favorites-arrow::before { content: ''; height: calc(var(--u) * 2.8); background: var(--cb-text); clip-path: polygon(0 0, 100% 50%, 0 100%); }
.delve-cablebox-favorites-arrow--left::before { transform: scaleX(-1); }
.delve-cablebox-favorites-rows { display: grid; grid-template-rows: repeat(${ROWS}, minmax(0, 1fr)); min-height: 0; }
${cableListRowCss()}
.delve-cablebox-favorites-rows .delve-cablebox-list-time { gap: calc(var(--u) * 2); }
.delve-cablebox-favorites-icon { flex: none; width: calc(var(--u) * 5); height: calc(var(--u) * 5); }
.delve-cablebox-favorites-number { min-width: 3ch; text-align: right; }
.delve-cablebox-favorites-rows .delve-cablebox-list-title > span { flex: 1; }
.delve-cablebox-favorites-mark { flex: none; width: calc(var(--u) * 3.8); height: calc(var(--u) * 3.8); margin-left: calc(var(--u) * 2); }
`;
    const SORTS = cableChannelSorts();

    const node = (tag, className, ...content) => {
      const element = document.createElement(tag);
      element.className = className;
      element.append(...content);
      return element;
    };

    const sortArrow = (side, direction) => cableMouseTarget(node('span', 'delve-cablebox-favorites-arrow' + side), { press: () => { changeSort(direction); render(); } });
    let screen = null, parts = null, refreshTimer = 0;
    function ensureScreen() {
      if (screen || !document.body) return screen;
      const style = document.createElement('style');
      style.textContent = FAVORITES_CSS;
      root.appendChild(style);
      parts = {
        listName: node('span', 'delve-cablebox-favorites-list'),
        clock: node('div', 'delve-cablebox-favorites-clock'),
        channel: node('div', 'delve-cablebox-favorites-channel'),
        sort: node('span', 'delve-cablebox-favorites-sort-name'),
        rows: node('div', 'delve-cablebox-favorites-rows'),
        keyLine: node('div', 'delve-cablebox-key-line'),
      };
      const logo = node('img', 'delve-cablebox-favorites-logo');
      logo.src = LOGO_URL;
      logo.alt = '';
      const corner = node('div', 'delve-cablebox-favorites-corner',
        node('span', 'delve-cablebox-favorites-list-line', cablePathIcon(cableFavoriteListingsPath()), parts.listName), parts.clock);
      const bar = node('div', 'delve-cablebox-favorites-bar', node('span', 'delve-cablebox-favorites-name', 'Spelunkr'), corner, logo);
      const info = node('div', 'delve-cablebox-favorites-info', parts.channel,
        node('div', 'delve-cablebox-favorites-text', 'Select a channel to add or remove it.'));
      const head = node('div', 'delve-cablebox-favorites-head',
        node('span', 'delve-cablebox-favorites-heading', cablePathIcon(cableHeartPath()), 'Channel Selector'),
        node('div', 'delve-cablebox-favorites-sort', sortArrow(' delve-cablebox-favorites-arrow--left', -1), parts.sort, sortArrow('', 1)));
      screen = node('div', 'delve-cablebox-favorites', node('div', 'delve-cablebox-favorites-panel', bar, info), head, parts.rows, parts.keyLine);
      screen.hidden = true;
      return screen;
    }

    let list = null, channels = [], sort = SORTS[0], rows = null;
    // The order holds until it is chosen again, so a channel stays put when its heart changes.
    function sortBy(chosen) {
      sort = chosen;
      channels = visibleChannels().slice().sort(comparisonBy(sort.key, list));
      rows = createCableScrollingRows({ count: () => channels.length });
    }
    const changeSort = direction => sortBy(SORTS[(SORTS.indexOf(sort) + direction + SORTS.length) % SORTS.length]);

    function channelRow(channel, isHighlighted) {
      const name = node('span', 'delve-cablebox-list-title', node('span', '', channel.name));
      if (favorites.has(channel.id, list)) name.append(cableHeartMark('delve-cablebox-favorites-mark'));
      const icon = cableChannelIcon(channel, 'delve-cablebox-favorites-icon');
      const number = node('span', 'delve-cablebox-list-time', ...(icon ? [icon] : []), node('span', 'delve-cablebox-favorites-number', cableChannelNumber(channel)));
      return node('div', 'delve-cablebox-list-row' + (isHighlighted ? ' delve-cablebox-list-row--on' : ''), number, name);
    }
    function render() {
      if (!isOpen()) return;
      if (!channels.length) sortBy(sort);   // opened before the lineup arrived
      list = favorites.find(list.id);
      parts.listName.textContent = list.name;
      const highlighted = channels[rows.selected()];
      parts.clock.textContent = cableTimeNow();
      parts.channel.textContent = highlighted ? cableChannelNumber(highlighted) + ' ' + highlighted.name : '';
      parts.sort.textContent = 'Sort by ' + sort.name;
      const start = rows.firstShown();
      parts.rows.replaceChildren(...channels.slice(start, start + ROWS)
        .map((channel, offset) => cableMouseTarget(channelRow(channel, start + offset === rows.selected()),
          { point: () => { rows.select(start + offset); render(); }, highlightsFirst: true })));
      keyLines.draw(parts.keyLine, { hints: [['Move', ['up', 'down']], ['Sort', ['left', 'right'], 'left'], ['Add/Remove', ['select'], 'left']],
        hasPages: rows.hasPages(), hasMore: rows.hasMore(), turnPage: () => turnPage(1) });
    }

    function open(opened) {
      if (!ensureScreen()) return;
      document.body.appendChild(screen);   // over the list's page
      screen.hidden = false;
      list = opened;
      sortBy(SORTS[0]);
      render();
      clearInterval(refreshTimer);
      refreshTimer = setInterval(render, REFRESH_MS);
    }
    function close() {
      clearInterval(refreshTimer);
      if (screen) screen.hidden = true;
    }
    const isOpen = () => !!screen && !screen.hidden;
    function highlight(channel) {
      rows.select(channels.findIndex(listed => listed.id === channel.id));
      render();
    }

    function turnPage(direction) {
      rows.turnPage(direction);
      render();
    }

    // A key while the page is open.
    function key(name) {
      if (name === 'Escape') { close(); closed(); }
      else if (name in rows.moves) rows.moves[name]();
      else if (name === 'ArrowLeft' || name === 'ArrowRight') changeSort(name === 'ArrowRight' ? 1 : -1);
      else if (name === 'Enter' && channels.length) favorites.toggle(channels[rows.selected()].id, list);
      render();
    }
    return { open, close, isOpen, highlight, hasPages: () => rows.hasPages(), turnPage, key };
  }
