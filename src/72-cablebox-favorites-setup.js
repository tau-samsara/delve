  // ---------------------------------------------------------------------------
  // Cable box Favorite Lists Setup (a button on the Setup page): every channel, four at a time; Enter adds the highlighted one
  // to the favorites or removes it, and Left and Right change the order. It opens over the Main Menu.
  // 03-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableFavoritesSetup({ visibleChannels, favorites }) {
    const REFRESH_MS = 15000;
    const ROWS = 4;
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const FAVORITES_CSS = `
.delve-cablebox-favorites {
  --u: var(--cb-u);
  position: fixed; inset: var(--cb-top) var(--cb-left); z-index: 2147483645; visibility: visible !important;
  display: grid; grid-template-rows: var(--cb-header-height) 6.5% minmax(0, 1fr) var(--cb-actions-height); background: var(--cb-bar);
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.2 var(--cb-font); text-align: left;
}
.delve-cablebox-favorites[hidden] { display: none; }
.delve-cablebox-favorites-panel { display: grid; grid-template-rows: var(--cb-header-rows); min-height: 0; min-width: 0; }
.delve-cablebox-favorites-bar {
  display: flex; align-items: last baseline; gap: var(--cb-bar-gap); padding: var(--cb-bar-padding);
  background: var(--cb-bar); border-bottom: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-favorites-name { flex: 1; font-size: var(--cb-size-name); font-weight: bold; line-height: 1; }
.delve-cablebox-favorites-logo { height: calc(var(--u) * 8); image-rendering: pixelated; }
.delve-cablebox-favorites-corner { display: flex; flex-direction: column; align-items: flex-end; line-height: 1.15; white-space: nowrap; }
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
.delve-cablebox-favorites-arrow { width: calc(var(--u) * 1.3); height: calc(var(--u) * 2.8); background: var(--cb-text); clip-path: polygon(0 0, 100% 50%, 0 100%); }
.delve-cablebox-favorites-arrow--left { transform: scaleX(-1); }
.delve-cablebox-favorites-rows { display: grid; grid-template-rows: repeat(${ROWS}, minmax(0, 1fr)); min-height: 0; }
${cableListRowCss()}
.delve-cablebox-favorites-rows .delve-cablebox-list-time { gap: calc(var(--u) * 2); }
.delve-cablebox-favorites-icon { flex: none; width: calc(var(--u) * 5); height: calc(var(--u) * 5); }
.delve-cablebox-favorites-number { min-width: 3ch; text-align: right; }
.delve-cablebox-favorites-rows .delve-cablebox-list-title > span { flex: 1; }
.delve-cablebox-favorites-mark { flex: none; width: calc(var(--u) * 3.8); height: calc(var(--u) * 3.8); margin-left: calc(var(--u) * 2); }
${cableButtonStripCss()}
`;
    const BUTTONS = {
      back: { icon: cableBackPath(), label: 'Go back to the previous screen', press: () => close() },
      nextPage: { icon: 'M2 7.5h20L12 17.5z', label: 'Next page', press: () => rows.turnPage(1) },
      previousPage: { icon: 'M2 16.5h20L12 6.5z', label: 'Previous page', press: () => rows.turnPage(-1) },
    };
    const byNumber = (a, b) => a.dial - b.dial;
    const watchers = channel => cableWatcherNumber(channel) || 0;
    const SORTS = [
      { name: 'Number', compare: byNumber },
      { name: 'Name', compare: (a, b) => a.name.localeCompare(b.name) || byNumber(a, b) },
      { name: 'Watchers', compare: (a, b) => watchers(b) - watchers(a) || byNumber(a, b) },
      { name: 'Favorites', compare: (a, b) => favorites.has(b.id) - favorites.has(a.id) || byNumber(a, b) },
    ];

    const node = (tag, className, ...content) => {
      const element = document.createElement(tag);
      element.className = className;
      element.append(...content);
      return element;
    };

    let screen = null, parts = null, refreshTimer = 0;
    function ensureScreen() {
      if (screen || !document.body) return screen;
      const style = document.createElement('style');
      style.textContent = FAVORITES_CSS;
      root.appendChild(style);
      parts = {
        clock: node('div', 'delve-cablebox-favorites-clock'),
        channel: node('div', 'delve-cablebox-favorites-channel'),
        sort: node('span', 'delve-cablebox-favorites-sort-name'),
        rows: node('div', 'delve-cablebox-favorites-rows'),
        buttons: node('div', 'delve-cablebox-program-buttons'),
        label: node('div', 'delve-cablebox-program-label'),
        more: node('div', 'delve-cablebox-program-more'),
      };
      const logo = node('img', 'delve-cablebox-favorites-logo');
      logo.src = LOGO_URL;
      logo.alt = '';
      const corner = node('div', 'delve-cablebox-favorites-corner',
        node('span', '', cableHeartMark('delve-cablebox-favorites-corner-icon'), 'Favorites'), parts.clock);
      const bar = node('div', 'delve-cablebox-favorites-bar', node('span', 'delve-cablebox-favorites-name', 'Spelunkr'), corner, logo);
      const info = node('div', 'delve-cablebox-favorites-info', parts.channel,
        node('div', 'delve-cablebox-favorites-text', 'Select a channel to add or remove it.'));
      const head = node('div', 'delve-cablebox-favorites-head',
        node('span', 'delve-cablebox-favorites-heading', cablePathIcon(cableHeartPath()), 'Channel Selector'),
        node('div', 'delve-cablebox-favorites-sort', node('span', 'delve-cablebox-favorites-arrow delve-cablebox-favorites-arrow--left'), parts.sort,
          node('span', 'delve-cablebox-favorites-arrow')));
      screen = node('div', 'delve-cablebox-favorites', node('div', 'delve-cablebox-favorites-panel', bar, info), head, parts.rows,
        node('div', 'delve-cablebox-program-actions', parts.buttons, parts.label, parts.more));
      screen.hidden = true;
      return screen;
    }

    let channels = [], sort = SORTS[0], rows = null, button = 'back', warnedWatchers = false;
    // The order holds until it is chosen again, so a channel stays put when its heart changes.
    function sortBy(chosen) {
      sort = chosen;
      channels = visibleChannels().slice().sort(sort.compare);
      rows = createCablePagedRows({ rowsPerPage: ROWS, count: () => channels.length });
      if (sort.name === 'Watchers' && !warnedWatchers && channels.every(channel => Number.isNaN(cableWatcherNumber(channel)))) {
        warnedWatchers = true;
        console.warn('[delve] .grid-channel-viewers not found; Cable box sorting by watchers unavailable');
      }
    }
    const changeSort = direction => sortBy(SORTS[(SORTS.indexOf(sort) + direction + SORTS.length) % SORTS.length]);
    const buttonNames = () => (rows.hasPages() ? Object.keys(BUTTONS) : ['back']);

    function channelRow(channel, isHighlighted) {
      const name = node('span', 'delve-cablebox-list-title', node('span', '', channel.name));
      if (favorites.has(channel.id)) name.append(cableHeartMark('delve-cablebox-favorites-mark'));
      const icon = cableChannelIcon(channel, 'delve-cablebox-favorites-icon');
      const number = node('span', 'delve-cablebox-list-time', ...(icon ? [icon] : []), node('span', 'delve-cablebox-favorites-number', cableChannelNumber(channel)));
      return node('div', 'delve-cablebox-list-row' + (isHighlighted ? ' delve-cablebox-list-row--on' : ''), number, name);
    }
    function render() {
      if (!isOpen()) return;
      if (!channels.length) sortBy(sort);   // opened before the lineup arrived
      const highlighted = channels[rows.selected()];
      parts.clock.textContent = cableTimeNow();
      parts.channel.textContent = highlighted ? cableChannelNumber(highlighted) + ' ' + highlighted.name : '';
      parts.sort.textContent = 'Sort by ' + sort.name;
      const start = rows.pageStart();
      parts.rows.replaceChildren(...channels.slice(start, start + ROWS)
        .map((channel, offset) => channelRow(channel, rows.isInRows() && start + offset === rows.selected())));
      parts.buttons.replaceChildren(...buttonNames().map(name => node('div',
        'delve-cablebox-program-button' + (!rows.isInRows() && name === button ? ' delve-cablebox-program-button--on' : ''), cablePathIcon(BUTTONS[name].icon))));
      parts.label.textContent = rows.isInRows() ? '' : BUTTONS[button].label;
      parts.more.replaceChildren(...(rows.hasMore() ? [cableMoreIcon()] : []));
    }

    function open() {
      if (!ensureScreen()) return;
      document.body.appendChild(screen);   // over the Main Menu
      screen.hidden = false;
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

    // A key while the page is open.
    function key(name) {
      const isAcross = name === 'ArrowLeft' || name === 'ArrowRight', direction = name === 'ArrowRight' ? 1 : -1;
      if (name === 'Escape') close();
      else if (name in rows.moves) {
        const wasInRows = rows.isInRows();
        rows.moves[name]();
        if (wasInRows && !rows.isInRows()) button = rows.hasPages() ? 'nextPage' : 'back';
      } else if (isAcross && rows.isInRows()) changeSort(direction);
      else if (isAcross) button = buttonNames()[buttonNames().indexOf(button) + direction] || button;
      else if (name === 'Enter' && !rows.isInRows()) BUTTONS[button].press();
      else if (name === 'Enter' && channels.length) favorites.toggle(channels[rows.selected()].id);
      render();
    }
    return { open, close, isOpen, highlight, key };
  }
