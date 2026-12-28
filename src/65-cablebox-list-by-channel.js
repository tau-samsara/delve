  // ---------------------------------------------------------------------------
  // Cable box List by Channel (TV Listings By Channel on the Main Menu): one channel's programs for the next 14 days, a row
  // each, under the guide's program panel and picture. It opens over the Main Menu, over the guide with the Guide key, or from a
  // channel's own screen.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function startCableChannelList({ keyLines, schedule, seriesTitles, marksOf, visibleChannels, currentChannelId, showInfo }) {
    const REFRESH_MS = 15000;
    const AHEAD_MS = cableListingsAheadMs();
    const ROWS = cableScrollingRowCount();
    let screen = null, parts = null, refreshTimer = 0;
    function ensureScreen() {
      if (!screen && document.body) ({ screen, parts } = createCableListScreen({ heading: 'List by Channel', icon: cableListByChannelPath() }));
      return screen;
    }

    // channel: the listed one; programs: from the one on now; selected and firstShown are indexes in programs.
    let channel = null, programs = [], selected = 0, firstShown = 0, goBack = null;
    function select(index) {
      selected = Math.max(0, Math.min(programs.length - 1, index));
      firstShown = Math.max(selected - ROWS + 1, Math.min(firstShown, selected));
    }
    // Another page, with the highlight on the same row.
    function turnPage(direction) {
      const row = selected - firstShown;
      firstShown = Math.max(0, Math.min(firstShown + direction * ROWS, programs.length - ROWS));
      select(firstShown + row);
      render();
    }
    function readPrograms() {
      programs = channel ? schedule.programs(channel.id, Date.now(), Date.now() + AHEAD_MS) : [];
    }
    function showChannel(shown) {
      channel = shown;
      readPrograms();
      select(0);
      render();
    }
    function showCurrentChannel() {
      const channels = visibleChannels();
      showChannel(channels.find(candidate => candidate.id === currentChannelId()) || channels[0] || null);
    }
    // The program on at the same time a day later or earlier, or the first or last one listed.
    function moveDay(direction) {
      if (!programs.length) return;
      const time = cableSameTimeOtherDay(Math.max(programs[selected].start, Date.now()), direction);
      const later = programs.findIndex(program => program.start > time);
      select(later === -1 ? programs.length - 1 : later - 1);
      render();
    }
    // New listings, or time passing: the highlighted program stays highlighted until it ends.
    function refresh() {
      if (!isOpen()) return;
      if (!channel) { showCurrentChannel(); return; }   // opened before the lineup arrived
      const highlighted = programs[selected];
      readPrograms();
      select(highlighted ? programs.findIndex(program => program.start === highlighted.start) : 0);
      render();
    }
    function changeChannel(direction) {
      const channels = visibleChannels();
      if (!channel || !channels.length) return;
      const index = channels.findIndex(candidate => candidate.id === channel.id);
      showChannel(channels[(index + direction + channels.length) % channels.length]);
    }

    function render() {
      if (!isOpen()) return;
      const program = programs[selected];
      const details = program && schedule.programDetails(channel, program, render);
      parts.clock.textContent = cableTimeNow();
      const series = program ? seriesTitles.shown(channel, program.title, render) : { title: '', lead: '' };
      parts.title.textContent = series.title;
      parts.infoChannel.textContent = channel ? cableChannelNumber(channel) + ' ' + channel.name : '';
      drawCableListChannel(parts.channel, channel);
      parts.slot.textContent = program ? cableTimeSlot(program.start, program.end) : '';
      parts.icons.show(details, program ? marksOf(channel, program) : {});
      parts.desc.textContent = details ? cableDescription(series.lead, details) : '';
      parts.rows.replaceChildren(...programs.slice(firstShown, firstShown + ROWS).map((listed, offset) => {
        const row = cableListRow(listed.start, seriesTitles.shown(channel, listed.title, render).title);
        row.classList.toggle('delve-cablebox-list-row--movie', !!schedule.movieGenres(channel, listed, render));
        row.classList.toggle('delve-cablebox-list-row--on', firstShown + offset === selected);
        return cableMouseTarget(row, { point: () => { select(firstShown + offset); render(); }, highlightsFirst: true });
      }));
      parts.foot.replaceChildren(...(firstShown + ROWS < programs.length ? [cableMouseTarget(cableMoreIcon(), { press: () => turnPage(1) })] : []), parts.keyLine);
      keyLines.draw(parts.keyLine, { hints: [['Move', ['up', 'down']], ['Channel', ['left', 'right'], 'left'], ['Open', ['select'], 'left']], hasPages: programs.length > ROWS });
    }

    // goBack: opens the screen this one replaced; without it, the screen underneath shows again.
    function open({ channel: listed = null, goBack: previous = null } = {}) {
      if (!ensureScreen()) return;
      goBack = previous;
      document.body.appendChild(screen);   // over the screens already open
      root.classList.add('delve-cablebox-list-open');
      screen.hidden = false;
      if (listed) showChannel(listed);
      else showCurrentChannel();
      clearInterval(refreshTimer);
      refreshTimer = setInterval(refresh, REFRESH_MS);
      schedule.load().then(refresh);
    }
    function close() {
      clearInterval(refreshTimer);
      root.classList.remove('delve-cablebox-list-open');
      if (screen) screen.hidden = true;
    }
    function leave() {
      close();
      if (goBack) goBack();
    }
    const isOpen = () => !!screen && !screen.hidden;

    // A key while the list is open.
    const ROW_MOVES = { ArrowUp: -1, ArrowDown: 1, PageUp: -ROWS, PageDown: ROWS };
    function key(name) {
      if (name === 'Escape') leave();
      else if (name === 'ArrowLeft' || name === 'ArrowRight') changeChannel(name === 'ArrowRight' ? 1 : -1);
      else if (name === 'NextDay' || name === 'PreviousDay') moveDay(name === 'NextDay' ? 1 : -1);
      else if (name in ROW_MOVES) {
        select(selected + ROW_MOVES[name]);
        render();
      } else if ((name === 'Enter' || name === 'Info') && programs[selected]) showInfo(channel, programs[selected]);
    }
    schedule.onUpdate(refresh);
    return { open, close, isOpen, highlight: showChannel, shownChannel: () => channel, hasPages: () => programs.length > ROWS, turnPage, key, render };
  }
  function cableListNode(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text != null) element.textContent = text;
    return element;
  }
  // The screen TV Listings By Channel and What's New? share: top bar, program panel, heading, channel with its arrows, rows and foot.
  function cableListScreenCss() {
    const ROWS = cableScrollingRowCount();
    return `.delve-cablebox-list {
  --u: var(--cb-u);
  position: fixed; inset: var(--cb-top) var(--cb-right) var(--cb-bottom) var(--cb-left); z-index: 2147483645; visibility: visible !important;
  display: grid; grid-template-rows: var(--cb-header-height) 6.5% minmax(0, 1fr) 11.5%; background: var(--cb-bar);
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.2 var(--cb-font); text-align: left;
}
.delve-cablebox-list[hidden], html.delve-cablebox-program-open .delve-cablebox-list { display: none; }
.delve-cablebox-list-panel { display: grid; grid-template-rows: var(--cb-header-rows); min-height: 0; min-width: 0; }
.delve-cablebox-list-bar {
  display: flex; align-items: last baseline; gap: var(--cb-bar-gap); padding: var(--cb-bar-padding);
  background: var(--cb-bar); border-bottom: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-list-name { flex: 1; font-size: var(--cb-size-name); font-weight: bold; line-height: 1; }
.delve-cablebox-list-logo { height: calc(var(--u) * 8); image-rendering: pixelated; }
.delve-cablebox-list-info {
  display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-rows: auto auto 1fr; gap: var(--cb-info-gap); line-height: var(--cb-info-line-height);
  padding: var(--cb-info-padding); background: linear-gradient(var(--cb-info-dark), var(--cb-info-light));
  color: var(--cb-info-text); min-height: 0; overflow: hidden;
}
.delve-cablebox-list-info-title { color: var(--cb-highlight); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-list-info-channel { text-align: right; white-space: nowrap; }
.delve-cablebox-list-info-slot { grid-area: 2 / 1 / auto / -1; white-space: nowrap; }   /* the whole line, so a long channel name can't wrap it */
.delve-cablebox-list-icons { grid-area: 2 / 2; justify-self: end; }
.delve-cablebox-list-info-desc {
  grid-column: 1 / 3; align-self: start; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; min-height: 0;
}
.delve-cablebox-list-head {
  display: grid; grid-template-columns: 57% 1fr; align-items: center; background: var(--cb-bar);
  border-top: var(--cb-divider-width) solid var(--cb-divider); line-height: calc(var(--u) * 4); white-space: nowrap;
}
.delve-cablebox-list-heading { padding-left: var(--cb-text-left); }
.delve-cablebox-list-heading > svg { width: var(--cb-list-icon-size); height: var(--cb-list-icon-size); margin-right: var(--cb-list-icon-gap); vertical-align: -0.3em; }
.delve-cablebox-list-channel {
  position: relative; align-self: stretch; margin-right: calc(var(--cb-width) * 0.092); min-width: 0;
  background: var(--cb-channel); color: var(--cb-channel-text); text-shadow: none;
}
.delve-cablebox-list-channel-label {
  display: flex; align-items: center; justify-content: center; gap: calc(var(--u) * 1); height: 100%; padding: 0 calc(var(--u) * 1); box-sizing: border-box;
}
.delve-cablebox-list-channel-icon { flex: none; width: calc(var(--u) * 5); height: calc(var(--u) * 5); }
.delve-cablebox-list-channel-space { min-width: 0; overflow: hidden; }
.delve-cablebox-list-channel-name { display: inline-block; }
/* Larger than the arrow drawn in it, for the mouse. */
.delve-cablebox-list-arrow { box-sizing: content-box; position: absolute; top: 0; bottom: 0; display: grid; align-items: center; width: calc(var(--u) * 1.3); padding: 0 calc(var(--u) * 2) 0 calc(var(--u) * 0.8); filter: drop-shadow(var(--cb-icon-shadow)); }
.delve-cablebox-list-arrow::before { content: ''; height: calc(var(--u) * 2.8); background: var(--cb-text); clip-path: polygon(0 0, 100% 50%, 0 100%); }
.delve-cablebox-list-arrow--left { right: 100%; padding: 0 calc(var(--u) * 0.8) 0 calc(var(--u) * 2); }
.delve-cablebox-list-arrow--left::before { transform: scaleX(-1); }
.delve-cablebox-list-arrow--right { left: 100%; }
.delve-cablebox-list-rows { display: grid; grid-template-rows: repeat(${ROWS}, minmax(0, 1fr)); min-height: 0; }
${cableListRowCss()}.delve-cablebox-list-foot {
  position: relative; display: flex; align-items: flex-end; border-top: var(--cb-divider-width) solid var(--cb-divider); background: linear-gradient(var(--cb-hints-top), var(--cb-hints-bottom));
}
.delve-cablebox-list-foot > .delve-cablebox-more-icon { position: absolute; top: calc(var(--u) * 0.7); left: 50%; transform: translateX(-50%); }
.delve-cablebox-list-foot > .delve-cablebox-key-line { width: 100%; padding-bottom: calc(var(--u) * 1); background: none; }
`;
  }
  function createCableListScreen({ heading, icon }) {
    const STYLE_ID = 'delve-cablebox-list-style', LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const node = cableListNode;
    if (!document.getElementById(STYLE_ID)) {
      const style = document.createElement('style');
      style.id = STYLE_ID;
      style.textContent = cableListScreenCss();
      root.appendChild(style);
    }
    const parts = {
      clock: node('span', 'delve-cablebox-list-clock'),
      title: node('div', 'delve-cablebox-list-info-title'),
      infoChannel: node('div', 'delve-cablebox-list-info-channel'),
      slot: node('div', 'delve-cablebox-list-info-slot'),
      icons: createCableProgramIcons('delve-cablebox-list-icons'),
      desc: node('div', 'delve-cablebox-list-info-desc'),
      channel: node('div', 'delve-cablebox-list-channel-label'),
      rows: node('div', 'delve-cablebox-list-rows'),
      foot: node('div', 'delve-cablebox-list-foot'),
      keyLine: node('div', 'delve-cablebox-key-line'),
    };
    const logo = node('img', 'delve-cablebox-list-logo');
    logo.src = LOGO_URL;
    logo.alt = '';
    const bar = node('div', 'delve-cablebox-list-bar');
    bar.append(node('span', 'delve-cablebox-list-name', 'Spelunkr'), parts.clock, logo);
    const info = node('div', 'delve-cablebox-list-info');
    info.append(parts.title, parts.infoChannel, parts.slot, parts.icons.element, parts.desc);
    const panel = node('div', 'delve-cablebox-list-panel');
    panel.append(bar, info);
    const headingLine = node('span', 'delve-cablebox-list-heading');
    headingLine.append(cablePathIcon(icon), heading);
    const channel = node('div', 'delve-cablebox-list-channel');
    channel.append(cableMouseTarget(node('span', 'delve-cablebox-list-arrow delve-cablebox-list-arrow--left'), { press: 'ArrowLeft' }), parts.channel,
      cableMouseTarget(node('span', 'delve-cablebox-list-arrow delve-cablebox-list-arrow--right'), { press: 'ArrowRight' }));
    const head = node('div', 'delve-cablebox-list-head');
    head.append(headingLine, channel);
    const screen = node('div', 'delve-cablebox-list');
    screen.hidden = true;
    screen.append(panel, head, parts.rows, parts.foot);
    document.body.appendChild(screen);
    return { screen, parts };
  }
  // The name scrolls when it is too long; the icon and number stay put.
  function drawCableListChannel(label, channel) {
    if (!channel) { label.replaceChildren(); return; }
    const name = cableListNode('span', 'delve-cablebox-list-channel-name', channel.name);
    const space = cableListNode('div', 'delve-cablebox-list-channel-space');
    space.append(name);
    const icon = cableChannelIcon(channel, 'delve-cablebox-list-channel-icon');
    label.replaceChildren(...[icon, cableListNode('span', '', cableChannelNumber(channel)), space].filter(Boolean));
    scrollLongCableName(name);
  }
  // A start time and a title: a row here and in a marathon's line-up.
  function cableListRowCss() {
    return `.delve-cablebox-list-row { display: grid; grid-template-columns: 20% minmax(0, 1fr); min-width: 0; }
.delve-cablebox-list-row > span {
  display: flex; align-items: center; min-width: 0; border-bottom: var(--cb-line-width) solid var(--cb-line);
}
.delve-cablebox-list-row > .delve-cablebox-list-time {
  justify-content: flex-end; padding-right: calc(var(--u) * 2.7); background: var(--cb-channel); color: var(--cb-channel-text); text-shadow: none;
  border-bottom-color: var(--cb-bar); border-right: var(--cb-edge-width) solid var(--cb-bar);
  box-shadow: inset calc(var(--cb-edge-width) * -1) 0 var(--cb-channel-edge);
}
.delve-cablebox-list-title { padding: 0 var(--cb-list-indent); background: var(--cb-program); }
.delve-cablebox-list-title > span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-list-row--movie > .delve-cablebox-list-title { background: var(--cb-movie); }
.delve-cablebox-list-row--on > .delve-cablebox-list-title { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
`;
  }
  function cableListRow(start, title) {
    const cell = (className, content) => {
      const element = document.createElement('span');
      element.className = className;
      element.append(content);
      return element;
    };
    const row = document.createElement('div');
    row.className = 'delve-cablebox-list-row';
    row.append(cell('delve-cablebox-list-time', cableClockTime(new Date(start))), cell('delve-cablebox-list-title', cell('', title)));
    return row;
  }

