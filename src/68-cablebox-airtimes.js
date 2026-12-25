  // ---------------------------------------------------------------------------
  // Cable box Other Airtimes (the clock button on the program view): every showing of exactly the same title in the next
  // 24 hours, on any channel, four to a page, and a strip of buttons. It opens from the program view (07) and uses its styles.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableAirtimes({ schedule, seriesTitles, visibleChannels, showInfo, openSeries }) {
    const REFRESH_MS = 15000;
    const AHEAD_MS = 24 * 3600 * 1000;
    const ROWS = 4;
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const AIRTIMES_CSS = `
.delve-cablebox-airtimes {
  --u: var(--cb-u);
  position: fixed; inset: var(--cb-top) var(--cb-left); z-index: 2147483645; visibility: visible !important;
  display: grid; grid-template-rows: var(--cb-header-height) 6.5% minmax(0, 1fr) var(--cb-actions-height); background: var(--cb-bar);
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
.delve-cablebox-airtimes .delve-cablebox-program-actions { position: relative; line-height: 1.25; }
.delve-cablebox-airtimes .delve-cablebox-program-label { min-height: 1.25em; white-space: nowrap; }
.delve-cablebox-airtimes-more { position: absolute; left: max(50%, var(--u) * 50); top: calc(var(--u) * 6.15); transform: translate(-50%, -50%); }   /* level with the buttons, clear of them on a narrow screen */
.delve-cablebox-airtimes-row--on > .delve-cablebox-airtimes-time { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
`;
    const BUTTONS = {
      back: { icon: cableBackPath(), label: 'Go back to the previous screen', press: () => leave() },
      down: { icon: 'M2 7.5h20L12 17.5z', label: 'Next page', press: () => turnPage(1) },
      up: { icon: 'M2 16.5h20L12 6.5z', label: 'Previous page', press: () => turnPage(-1) },
      seriesInfo: { icon: cableSeriesInfoPath(), label: cableSeriesButtonLabel(), press: () => showSeries() },
    };
    const buttonNames = () => Object.keys(BUTTONS).filter(name => name !== 'seriesInfo' || hasSeries());

    const node = (tag, className, text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text != null) element.textContent = text;
      return element;
    };

    let screen = null, parts = null, refreshTimer = 0;
    function ensureScreen() {
      if (screen || !document.body) return screen;
      const style = document.createElement('style');
      style.textContent = AIRTIMES_CSS;
      root.appendChild(style);
      parts = {
        clock: node('span', 'delve-cablebox-airtimes-clock'),
        title: node('div', 'delve-cablebox-program-title'),
        slot: node('div', 'delve-cablebox-program-slot'),
        icons: createCableProgramIcons('delve-cablebox-program-icons'),
        desc: node('div', 'delve-cablebox-airtimes-desc'),
        hint: node('span', 'delve-cablebox-airtimes-hint'),
        rows: node('div', 'delve-cablebox-airtimes-rows'),
        buttons: node('div', 'delve-cablebox-program-buttons'),
        label: node('div', 'delve-cablebox-program-label'),
        more: node('div', 'delve-cablebox-airtimes-more'),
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
      head.append(heading, parts.hint);
      const actions = node('div', 'delve-cablebox-program-actions');
      actions.append(parts.buttons, parts.label, parts.more);
      screen = node('div', 'delve-cablebox-airtimes');
      screen.hidden = true;
      screen.append(panel, head, parts.rows, actions);
      return screen;
    }

    // opened: the showing the screen was opened from; airings: [{ channel, program }], soonest first.
    let opened = null, airings = [], selected = 0, focus = 'rows', goBack = null;
    function select(index) {
      selected = Math.max(0, Math.min(airings.length - 1, index));
    }
    const pageStart = () => Math.floor(selected / ROWS) * ROWS;
    function turnPage(direction) {
      const start = pageStart() + direction * ROWS;
      if (start >= 0 && start < airings.length) select(start);
    }
    const lastOnPage = () => Math.min(pageStart() + ROWS, airings.length) - 1;
    // Down from the page's last row goes to the buttons under it, and Up from them back to that row.
    function moveUp() {
      if (focus !== 'rows') {
        focus = 'rows';
        select(lastOnPage());
      } else select(Math.max(pageStart(), selected - 1));
    }
    function moveDown() {
      if (focus !== 'rows') return;
      if (selected < lastOnPage()) select(selected + 1);
      else focus = airings.length > ROWS ? 'down' : 'back';
    }
    function moveAcross(direction) {
      const names = buttonNames();
      if (focus !== 'rows') focus = names[names.indexOf(focus) + direction] || focus;
    }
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
      const highlighted = airings[selected];
      readAirings();
      select(indexOfAiring(highlighted));
      render();
    }

    function hasSeries() {
      const { channel, program } = airings[selected];
      const found = program.shows ? null : schedule.programSeries(channel, program.title, render);
      return !!found && !!found.series;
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
      const { channel, program } = airings[selected];
      const details = schedule.programDetails(channel, program.title, render);
      parts.clock.textContent = cableTimeNow();
      const series = seriesTitles.shown(channel, program.title, render);
      parts.title.textContent = series.title;
      parts.slot.textContent = slotText(program);
      parts.icons.show(details);
      parts.desc.textContent = details ? cableYearAndDescription(series.lead, details.year, details.description) : '';
      parts.hint.textContent = focus === 'rows' ? 'Select to view information' : '';
      parts.label.textContent = focus === 'rows' ? '' : BUTTONS[focus].label;
      const start = pageStart();
      parts.more.replaceChildren(...(start + ROWS < airings.length ? [cableMoreIcon()] : []));
      parts.rows.replaceChildren(...airings.slice(start, start + ROWS).map((airing, offset) => {
        const row = node('div', 'delve-cablebox-airtimes-row');
        row.classList.toggle('delve-cablebox-airtimes-row--on', start + offset === selected && focus === 'rows');
        row.append(channelCell(airing.channel), node('div', 'delve-cablebox-airtimes-time', slotText(airing.program)));
        return cableMouseTarget(row, { point: () => { focus = 'rows'; select(start + offset); render(); } });
      }));
      parts.rows.querySelectorAll('.delve-cablebox-airtimes-channel-name').forEach(scrollLongCableName);
      parts.buttons.replaceChildren(...buttonNames().map(name => {
        const button = node('div', 'delve-cablebox-program-button' + (name === focus ? ' delve-cablebox-program-button--on' : ''));
        button.appendChild(cablePathIcon(BUTTONS[name].icon));
        return cableMouseTarget(button, { point: () => { focus = name; render(); } });
      }));
    }

    function open(from, previous, highlighted = from) {
      if (!ensureScreen()) return;
      opened = from;
      goBack = previous;
      focus = 'rows';
      document.body.appendChild(screen);   // over the screens already open
      root.classList.add('delve-cablebox-airtimes-open');
      screen.hidden = false;
      readAirings();
      select(indexOfAiring(highlighted));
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
    function showAiring() {
      const from = opened, previous = goBack, highlighted = airings[selected];
      close();
      showInfo(highlighted.channel, highlighted.program, () => open(from, previous, highlighted));
    }

    function showSeries() {
      const from = opened, previous = goBack, highlighted = airings[selected];
      close();
      openSeries(highlighted.channel, highlighted.program, () => {
        open(from, previous, highlighted);
        focus = 'seriesInfo';
        render();
      });
    }

    // A key while the screen is open.
    function key(name) {
      if (name === 'Escape') leave();
      else if (name === 'ArrowUp') moveUp();
      else if (name === 'ArrowDown') moveDown();
      else if (name === 'ArrowLeft') moveAcross(-1);
      else if (name === 'ArrowRight') moveAcross(1);
      else if (name === 'PageUp' || name === 'PageDown') {
        focus = 'rows';
        turnPage(name === 'PageDown' ? 1 : -1);
      } else if (name === 'Enter' && focus === 'rows') showAiring();
      else if (name === 'Enter') BUTTONS[focus].press();
      render();
    }
    schedule.onUpdate(refresh);
    return { open, close, isOpen, key };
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

