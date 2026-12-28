  // ---------------------------------------------------------------------------
  // Cable box Other Airtimes (the clock button on the program view): every showing of exactly the same title in the next
  // 14 days, on any channel, six at a time. It opens from the program view and the information panel.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableAirtimes({ keyLines, schedule, seriesTitles, marksOf, visibleChannels, showInfo }) {
    const REFRESH_MS = 15000;
    const AHEAD_MS = cableListingsAheadMs();
    const ROWS = cableScrollingRowCount();
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const AIRTIMES_CSS = `
.delve-cablebox-airtimes {
  --u: var(--cb-u);
  position: fixed; inset: var(--cb-top) var(--cb-right) var(--cb-bottom) var(--cb-left); z-index: 2147483645; visibility: visible !important;
  display: grid; grid-template-rows: var(--cb-header-height) 6.5% minmax(0, 1fr) 6.6%; background: var(--cb-bar);
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.2 var(--cb-font); text-align: left;
}
.delve-cablebox-airtimes[hidden] { display: none; }
.delve-cablebox-airtimes-desc {
  grid-column: 1 / 3; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden;
}
.delve-cablebox-airtimes-head {
  display: flex; align-items: center; justify-content: space-between; gap: calc(var(--u) * 2); padding: 0 calc(var(--cb-width) * 0.075) 0 var(--cb-text-left);
  border-top: var(--cb-divider-width) solid var(--cb-divider); line-height: calc(var(--u) * 4); white-space: nowrap;
}
.delve-cablebox-airtimes-head svg { width: var(--cb-list-icon-size); height: var(--cb-list-icon-size); margin-right: var(--cb-list-icon-gap); vertical-align: -0.3em; }
.delve-cablebox-airtimes-rows { display: grid; grid-template-rows: repeat(${ROWS}, minmax(0, 1fr)); min-height: 0; }
.delve-cablebox-airtimes-row { display: grid; grid-template-columns: 28% minmax(0, 1fr); min-width: 0; min-height: 0; }
.delve-cablebox-airtimes-channel, .delve-cablebox-airtimes-time {
  display: flex; align-items: center; min-width: 0; border-bottom: var(--cb-line-width) solid var(--cb-line);
}
.delve-cablebox-airtimes-channel {
  gap: calc(var(--u) * 1); padding: 0 calc(var(--u) * 1.8) 0 calc(var(--u) * 2.4); background: var(--cb-channel); color: var(--cb-channel-text); text-shadow: none;
  border-bottom-color: var(--cb-bar); border-right: var(--cb-edge-width) solid var(--cb-bar);
  box-shadow: inset calc(var(--cb-edge-width) * -1) 0 var(--cb-channel-edge);
}
.delve-cablebox-airtimes-channel-icon { flex: none; width: calc(var(--u) * 5); height: calc(var(--u) * 5); }
.delve-cablebox-airtimes-channel-number { flex: none; min-width: 3ch; text-align: right; }
.delve-cablebox-airtimes-channel-space { flex: 1; min-width: 0; overflow: hidden; text-align: center; }
.delve-cablebox-airtimes-channel-name { display: inline-block; white-space: nowrap; }
.delve-cablebox-airtimes-time { padding: 0 var(--cb-list-indent); background: var(--cb-program); border-bottom-color: var(--cb-bar); }
.delve-cablebox-airtimes-row--on > .delve-cablebox-airtimes-time { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
`;

    const node = (tag, className, text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text != null) element.textContent = text;
      return element;
    };

    let screen = null, parts = null, refreshTimer = 0;
    function ensureScreen() {
      if (screen || !document.body) return screen;
      addCableProgramHeaderStyle();
      const style = document.createElement('style');
      style.textContent = AIRTIMES_CSS;
      root.appendChild(style);
      parts = {
        clock: node('span', 'delve-cablebox-airtimes-clock'),
        title: node('div', 'delve-cablebox-program-title'),
        slot: node('div', 'delve-cablebox-program-slot'),
        icons: createCableProgramIcons('delve-cablebox-program-icons'),
        desc: node('div', 'delve-cablebox-airtimes-desc'),
        rows: node('div', 'delve-cablebox-airtimes-rows'),
        keyLine: node('div', 'delve-cablebox-key-line'),
      };
      const logo = node('img', 'delve-cablebox-program-logo');
      logo.src = LOGO_URL;
      logo.alt = '';
      const bar = node('div', 'delve-cablebox-program-bar');
      bar.append(node('span', 'delve-cablebox-program-name', 'Spelunkr'), parts.clock, logo);
      const info = node('div', 'delve-cablebox-program-info');
      info.append(parts.title, parts.slot, parts.icons.element, parts.desc);
      const panel = node('div', 'delve-cablebox-program-panel');
      panel.append(bar, info);
      const heading = node('span', 'delve-cablebox-airtimes-heading');
      heading.append(cablePathIcon(cableClockPath()), 'Other Airtimes');
      const head = node('div', 'delve-cablebox-airtimes-head');
      head.append(heading, node('span', 'delve-cablebox-airtimes-hint', 'Select to view information'));
      screen = node('div', 'delve-cablebox-airtimes');
      screen.hidden = true;
      screen.append(panel, head, parts.rows, parts.keyLine);
      return screen;
    }

    // opened: the showing the screen was opened from; airings: [{ channel, program }], soonest first.
    let opened = null, airings = [], rows = null, goBack = null;
    function readAirings() {
      const now = Date.now();
      airings = visibleChannels().flatMap(channel => schedule.programs(channel.id, now, now + AHEAD_MS, { groupMarathons: !!opened.program.shows })
        .filter(program => program.title === opened.program.title).map(program => ({ channel, program })))
        .sort((a, b) => a.program.start - b.program.start || a.channel.dial - b.channel.dial);
      if (!airings.length) airings = [opened];
    }
    const indexOfAiring = ({ channel, program }) =>
      airings.findIndex(airing => airing.channel.id === channel.id && airing.program.start === program.start);
    // New listings, or time passing: the highlighted showing stays highlighted until it ends.
    function refresh() {
      if (!isOpen()) return;
      const highlighted = airings[rows.selected()];
      readAirings();
      rows.select(indexOfAiring(highlighted));
      render();
    }

    const slotText = ({ start, end }) => cableTimeSlot(start, end);
    function channelCell(channel) {
      const name = node('span', 'delve-cablebox-airtimes-channel-name', channel.name);
      const space = node('div', 'delve-cablebox-airtimes-channel-space');
      space.append(name);
      const cell = node('div', 'delve-cablebox-airtimes-channel');
      cell.append(...[cableChannelIcon(channel, 'delve-cablebox-airtimes-channel-icon'), node('span', 'delve-cablebox-airtimes-channel-number', cableChannelNumber(channel)), space].filter(Boolean));
      return cell;
    }
    function render() {
      if (!isOpen()) return;
      const { channel, program } = airings[rows.selected()];
      const details = schedule.programDetails(channel, program.title, render);
      parts.clock.textContent = cableTimeNow();
      const series = seriesTitles.shown(channel, program.title, render);
      parts.title.textContent = series.title;
      parts.slot.textContent = slotText(program);
      parts.icons.show(details, marksOf(channel, program));
      parts.desc.textContent = details ? cableDescription(series.lead, details) : '';
      const start = rows.firstShown();
      parts.rows.replaceChildren(...airings.slice(start, start + ROWS).map((airing, offset) => {
        const row = node('div', 'delve-cablebox-airtimes-row');
        row.classList.toggle('delve-cablebox-airtimes-row--on', start + offset === rows.selected());
        row.append(channelCell(airing.channel), node('div', 'delve-cablebox-airtimes-time', slotText(airing.program)));
        return cableMouseTarget(row, { point: () => { rows.select(start + offset); render(); }, highlightsFirst: true });
      }));
      parts.rows.querySelectorAll('.delve-cablebox-airtimes-channel-name').forEach(scrollLongCableName);
      keyLines.draw(parts.keyLine, { hints: [['Move', ['up', 'down']], ['Open', ['select'], 'left']],
        hasPages: rows.hasPages(), hasMore: rows.hasMore(), turnPage: () => turnPage(1) });
    }

    function open(from, previous, highlighted = from, firstShown = 0) {
      if (!ensureScreen()) return;
      opened = from;
      goBack = previous;
      document.body.appendChild(screen);   // over the screens already open
      root.classList.add('delve-cablebox-airtimes-open');
      screen.hidden = false;
      readAirings();
      rows = createCableScrollingRows({ count: () => airings.length, selected: indexOfAiring(highlighted), firstShown });
      render();
      clearInterval(refreshTimer);
      refreshTimer = setInterval(refresh, REFRESH_MS);
      schedule.load().then(refresh);
    }
    function close() {
      clearInterval(refreshTimer);
      root.classList.remove('delve-cablebox-airtimes-open');
      if (screen) screen.hidden = true;
    }
    const isOpen = () => !!screen && !screen.hidden;

    function leave() {
      close();
      goBack();
    }
    // Its program screen, which opens this one again in the same place.
    function showAiring() {
      const from = opened, previous = goBack, highlighted = airings[rows.selected()], firstShown = rows.firstShown();
      close();
      showInfo(highlighted.channel, highlighted.program, () => open(from, previous, highlighted, firstShown));
    }
    function turnPage(direction) {
      rows.turnPage(direction);
      render();
    }

    // A key while the screen is open.
    function key(name) {
      if (name === 'Escape') leave();
      else if (name in rows.moves) rows.moves[name]();
      else if (name === 'Enter' || name === 'Info') showAiring();
      render();
    }
    schedule.onUpdate(refresh);
    return { open, close, isOpen, hasPages: () => rows.hasPages(), turnPage, key };
  }
  // Under a list: more rows follow.
  function cableMoreIcon(shape = 'M0 2h24L12 22z') {
    const icon = cablePathIcon(shape);
    icon.setAttribute('class', 'delve-cablebox-more-icon');
    return cableMouseTarget(icon, { press: 'PageDown' });
  }
  // A filled clock with its hands cut out, and a table with a narrow first column, on a 24-unit square.
  function cableClockPath() {
    return 'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20zM11 5h2.6v8l-4.7 4.7-1.8-1.8 3.9-3.9z';
  }
  function cableSeriesInfoPath() {
    return [3.5, 8.3, 13.1, 17.9].map(y => `M2 ${y}h6.5v3H2zM10 ${y}h12v3H10z`).join('');
  }

