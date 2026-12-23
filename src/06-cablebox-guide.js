  // ---------------------------------------------------------------------------
  // Cable box grid guide (G): program info top left, the playing channel top right, five channel rows by three half-hours,
  // and a line of key hints. Listings come from startCableSchedule; keys come from 03-cablebox.js.
  // 03-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableGuide({ schedule, visibleChannels, currentChannelId, watch, showInfo }) {
    const ROWS = 5;
    const COLUMNS = 3;
    const COLUMN_MS = 30 * 60 * 1000;
    const WINDOW_MS = COLUMNS * COLUMN_MS;
    const CHANNEL_COLUMN = 20.5, END_COLUMN = 5;   // % of the guide width
    const END_SHARE = END_COLUMN / (100 - CHANNEL_COLUMN - END_COLUMN);   // the end column, as a share of the listings
    const AHEAD_MS = 24 * 3600 * 1000;
    const REFRESH_MS = 15000;
    const NAME_SCROLL_MS = 4000;
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const GUIDE_CSS = `
.delve-cablebox-guide {
  --u: var(--cb-u);
  position: fixed; inset: var(--cb-top) var(--cb-left); z-index: 2147483645; visibility: visible !important; background: #000;
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-large) / 1.2 var(--cb-font);
  text-shadow: calc(var(--u) * 0.25) calc(var(--u) * 0.25) 0 var(--cb-shadow); text-align: left;
}
.delve-cablebox-guide[hidden] { display: none; }
.delve-cablebox-guide-box { position: absolute; inset: 0; display: grid; grid-template-rows: 45% 4.5% 1fr 6%; }
.delve-cablebox-guide-top { display: grid; grid-template-columns: 57.5% 1fr; min-height: 0; }
.delve-cablebox-guide-panel { display: grid; grid-template-rows: 43% 1fr; min-height: 0; }
.delve-cablebox-guide-bar {
  display: flex; align-items: last baseline; justify-content: space-between; gap: calc(var(--u) * 2); padding: 0 calc(var(--u) * 2.4) calc(var(--u) * 1.2);
  background: var(--cb-bar); border-bottom: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-guide-name { flex: 1; font-size: var(--cb-size-name); line-height: 1; }
.delve-cablebox-guide-heading { display: flex; flex-direction: column; line-height: 1.15; }
.delve-cablebox-guide-heading > .delve-cablebox-guide-clock { align-self: flex-end; }
.delve-cablebox-guide-logo { height: calc(var(--u) * 8); image-rendering: pixelated; }
.delve-cablebox-guide-info {
  display: grid; grid-template-columns: 1fr auto; grid-template-rows: auto auto 1fr; gap: calc(var(--u) * 0.4) calc(var(--u) * 2);
  padding: calc(var(--u) * 1.2) calc(var(--u) * 2.4); background: linear-gradient(var(--cb-info-dark), var(--cb-info-light));
  color: var(--cb-info-text); font-size: var(--cb-size-body); min-height: 0; overflow: hidden;
}
.delve-cablebox-guide-info-title { color: var(--cb-highlight); }
.delve-cablebox-guide-info-title, .delve-cablebox-guide-info-slot { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-guide-info-channel { text-align: right; white-space: nowrap; }
.delve-cablebox-guide-mature { justify-self: end; width: 1.2em; height: 1.2em; filter: drop-shadow(calc(var(--u) * 0.25) calc(var(--u) * 0.25) 0 var(--cb-shadow)); }
.delve-cablebox-guide-mature[hidden] { display: none; }
.delve-cablebox-guide-info-desc {
  grid-column: 1 / 3; align-self: start; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; min-height: 0;
}
.delve-cablebox-guide-times, .delve-cablebox-guide-row { display: grid; grid-template-columns: ${CHANNEL_COLUMN}% 1fr ${END_COLUMN}%; }
.delve-cablebox-guide-times { align-items: center; background: var(--cb-bar); border-top: var(--cb-divider-width) solid var(--cb-divider); line-height: 1; min-height: 0; }
.delve-cablebox-guide-day { text-align: center; }
.delve-cablebox-guide-labels {
  grid-area: 1 / 2; display: grid; grid-template-columns: repeat(${COLUMNS}, 1fr); height: 100%; align-items: center;
  border-right: var(--cb-tick-width) solid var(--cb-line);
}
.delve-cablebox-guide-labels > span { padding-left: calc(var(--u) * 1.2); border-left: var(--cb-tick-width) solid var(--cb-line); }
.delve-cablebox-guide-arrow { grid-area: 1 / 2; justify-self: end; padding-right: calc(var(--u) * 1.2); }
.delve-cablebox-guide-rows {
  display: grid; grid-template-rows: repeat(${ROWS}, minmax(0, 1fr)); gap: var(--cb-line-width) 0; padding-top: var(--cb-line-width); line-height: 1.1; min-height: 0;
  background: linear-gradient(to right, var(--cb-bar) ${CHANNEL_COLUMN}%, var(--cb-line) 0);   /* the lines between rows */
}
.delve-cablebox-guide-row { min-height: 0; }
.delve-cablebox-guide-channel-icon { flex: none; width: calc(var(--u) * 6.4); height: calc(var(--u) * 6.4); }
.delve-cablebox-guide-channel-text { flex: 1; min-width: 0; }
.delve-cablebox-guide-channel-text { white-space: nowrap; overflow: hidden; }
.delve-cablebox-guide-channel-name { display: inline-block; }
.delve-cablebox-guide-channel {
  display: flex; align-items: center; gap: calc(var(--u) * 0.8); text-align: center; line-height: 1.1;
  background: var(--cb-channel); color: var(--cb-channel-text); text-shadow: none;
  --strip-width: calc(var(--cb-edge-width) * 2); padding: 0 calc(var(--strip-width) + var(--u) * 0.8) 0 var(--strip-width); overflow: hidden;
  border-right: var(--cb-edge-width) solid var(--cb-bar); box-shadow: inset calc(var(--strip-width) * -1) 0 var(--cb-channel-edge);
}
.delve-cablebox-guide-channel--on { box-shadow: inset calc(var(--strip-width) * -1) 0 var(--cb-highlight); }
.delve-cablebox-guide-cells { position: relative; background: var(--cb-line); }
.delve-cablebox-guide-cell {
  position: absolute; top: 0; bottom: 0; box-sizing: border-box; display: flex; align-items: center; padding: 0 calc(var(--u) * 1.2);
  background: var(--cb-program); border-right: var(--cb-line-width) solid var(--cb-line); overflow: hidden;
}
.delve-cablebox-guide-cell > span { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-guide-cell { container-type: inline-size; }
@container (max-width: 4ch) {
  .delve-cablebox-guide-cell > span { font-size: 0; margin-left: calc(var(--u) * -1.2); }   /* the underscore starts at the cell line */
  .delve-cablebox-guide-cell > span::before {
    content: '_'; font-size: var(--cb-size-large); font-weight: bold;
  }
}
.delve-cablebox-guide-cell--on { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
.delve-cablebox-guide-end { background: var(--cb-program); }
.delve-cablebox-guide-keys {
  display: flex; align-items: center; padding: 0 calc(var(--u) * 2.4); background: linear-gradient(var(--cb-hints-top), var(--cb-hints-bottom));
  font-size: var(--cb-size-hint); white-space: pre;
}
/* Until the channels and listings are in: only the top bar and the time row. */
.delve-cablebox-guide--loading .delve-cablebox-guide-rows { background: var(--cb-bar); }
.delve-cablebox-guide--loading .delve-cablebox-guide-info > * { visibility: hidden; }
.delve-cablebox-guide--loading .delve-cablebox-guide-keys { color: transparent; text-shadow: none; }
html.delve-cablebox.delve-cablebox-guide-open .stage-video-wrap {
  left: calc(var(--cb-left) + var(--cb-width) * 0.575) !important; top: var(--cb-top) !important; right: auto !important; bottom: auto !important;
  width: calc(var(--cb-width) * 0.425) !important; height: calc(var(--cb-height) * 0.45) !important;
  box-sizing: border-box !important;
}
`;

    const clockTime = date => (date.getHours() % 12 || 12) + ':' + String(date.getMinutes()).padStart(2, '0') + (date.getHours() < 12 ? 'a' : 'p');
    const halfHourFloor = ms => Math.floor(ms / COLUMN_MS) * COLUMN_MS;
    const node = (tag, className, text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text != null) element.textContent = text;
      return element;
    };

    let guide = null, parts = null;
    function ensureGuide() {
      if (guide || !document.body) return guide;
      const style = document.createElement('style');
      style.textContent = GUIDE_CSS;
      root.appendChild(style);
      parts = {
        clock: node('span', 'delve-cablebox-guide-clock'),
        title: node('div', 'delve-cablebox-guide-info-title'),
        channel: node('div', 'delve-cablebox-guide-info-channel'),
        slot: node('div', 'delve-cablebox-guide-info-slot'),
        mature: cableMatureIcon('delve-cablebox-guide-mature'),
        desc: node('div', 'delve-cablebox-guide-info-desc'),
        day: node('span', 'delve-cablebox-guide-day'),
        labels: node('div', 'delve-cablebox-guide-labels'),
        rows: node('div', 'delve-cablebox-guide-rows'),
      };
      const logo = node('img', 'delve-cablebox-guide-logo');
      logo.src = LOGO_URL;
      logo.alt = '';
      const bar = node('div', 'delve-cablebox-guide-bar');
      const heading = node('div', 'delve-cablebox-guide-heading');
      heading.append(node('span', '', 'TV Listings'), parts.clock);
      bar.append(node('span', 'delve-cablebox-guide-name', 'Spelunkr'), heading, logo);
      const info = node('div', 'delve-cablebox-guide-info');
      info.append(parts.title, parts.channel, parts.slot, parts.mature, parts.desc);
      const panel = node('div', 'delve-cablebox-guide-panel');
      panel.append(bar, info);
      const top = node('div', 'delve-cablebox-guide-top');
      top.append(panel, node('div'));
      const times = node('div', 'delve-cablebox-guide-times');
      times.append(parts.day, parts.labels, node('span', 'delve-cablebox-guide-arrow', '\u25B8'));
      const keys = node('div', 'delve-cablebox-guide-keys', 'Arrows - Move    PgUp/PgDn - Page    Enter - Watch    G/Esc - Close');
      const box = node('div', 'delve-cablebox-guide-box');
      box.append(top, times, parts.rows, keys);
      guide = node('div', 'delve-cablebox-guide');
      guide.hidden = true;
      guide.appendChild(box);
      document.body.appendChild(guide);
      return guide;
    }

    // channels: the visible channels when the guide opened; top: the first row's index; row: 0..3;
    // windowStart: the first column's time; focus: a time inside the highlighted program.
    let channels = [], top = 0, row = 0, windowStart = 0, focus = 0, refreshTimer = 0;
    const firstColumn = () => halfHourFloor(Date.now());
    const lastStart = () => firstColumn() + AHEAD_MS;
    const channelAt = offset => channels[((top + offset) % channels.length + channels.length) % channels.length];
    const selectedChannel = () => (channels.length ? channelAt(row) : null);
    function programAt(channel, time) {
      const list = schedule.programs(channel.id, time, time + 1);
      return list.find(program => program.start <= time) || null;
    }
    const selectedProgram = () => (selectedChannel() ? programAt(selectedChannel(), focus) : null);

    const isLoading = () => !channels.length || !schedule.isReady();
    function startAtCurrentChannel() {
      channels = visibleChannels();
      const index = channels.findIndex(channel => channel.id === currentChannelId());
      top = index === -1 ? 0 : index;
      row = 0;
    }
    function render() {
      if (!guide || guide.hidden) return;
      if (!channels.length) startAtCurrentChannel();   // opened before the lineup arrived
      const now = new Date();
      parts.clock.textContent = clockTime(now);
      if (windowStart < firstColumn()) windowStart = firstColumn();
      if (focus < Date.now()) focus = Date.now();
      const windowEnd = windowStart + WINDOW_MS;
      const startDay = new Date(windowStart).toDateString();
      parts.day.textContent = startDay === now.toDateString() ? 'Today' : 'Tomorrow';
      parts.labels.replaceChildren(...Array.from({ length: COLUMNS }, (_, column) => node('span', '', clockTime(new Date(windowStart + column * COLUMN_MS)))));

      guide.classList.toggle('delve-cablebox-guide--loading', isLoading());
      if (isLoading()) { parts.rows.replaceChildren(); return; }

      const channel = selectedChannel(), program = selectedProgram();
      parts.channel.textContent = channel ? channel.dial + ' ' + channel.name : '';
      parts.title.textContent = program ? program.title : '';
      parts.slot.textContent = program && Number.isFinite(program.end) ? clockTime(new Date(program.start)) + ' - ' + clockTime(new Date(program.end)) : '';
      const details = channel && program ? schedule.programDetails(channel, program.title, render) : null;
      parts.mature.toggleAttribute('hidden', !(details && details.mature));   // an svg has no .hidden property
      parts.desc.textContent = details ? (details.year ? '(' + details.year + ') ' : '') + details.description : '';

      const rows = [];
      for (let offset = 0; offset < Math.min(ROWS, channels.length); offset++) {
        const rowChannel = channelAt(offset);
        const line = node('div', 'delve-cablebox-guide-row');
        const name = node('div', 'delve-cablebox-guide-channel');
        name.classList.toggle('delve-cablebox-guide-channel--on', offset === row && !!program);
        const icon = cableChannelIcon(rowChannel, 'delve-cablebox-guide-channel-icon');
        if (icon) name.appendChild(icon);
        const text = node('div', 'delve-cablebox-guide-channel-text');
        text.append(node('div', '', String(rowChannel.dial)), node('span', 'delve-cablebox-guide-channel-name', rowChannel.name));
        name.appendChild(text);
        const cells = node('div', 'delve-cablebox-guide-cells');
        for (const shown of schedule.programs(rowChannel.id, windowStart, windowEnd)) {
          const from = Math.max(shown.start, windowStart), to = Number.isFinite(shown.end) ? Math.min(shown.end, windowEnd) : windowEnd;
          const cell = node('div', 'delve-cablebox-guide-cell');
          cell.style.left = (from - windowStart) / WINDOW_MS * 100 + '%';
          const pastEnd = !(shown.end <= windowEnd);   // runs on into the end column, with no line at the edge
          cell.style.width = ((to - from) / WINDOW_MS + (pastEnd ? END_SHARE : 0)) * 100 + '%';
          cell.appendChild(node('span', '', shown.title));
          if (offset === row && program && shown.start === program.start) cell.classList.add('delve-cablebox-guide-cell--on');
          cells.appendChild(cell);
        }
        line.append(name, cells, node('div', 'delve-cablebox-guide-end'));
        rows.push(line);
      }
      parts.rows.replaceChildren(...rows);
      parts.rows.querySelectorAll('.delve-cablebox-guide-channel-name').forEach(scrollLongName);
    }
    // A name wider than its space slides to its end and back, with the timing of the site's own guide.
    function scrollLongName(name) {
      const overflow = name.offsetWidth - name.parentElement.clientWidth;
      if (overflow <= 0) return;
      const start = 'translateX(0)', end = 'translateX(' + -overflow + 'px)';
      const scrolling = name.animate([
        { transform: start, offset: 0 }, { transform: start, offset: 0.2 }, { transform: end, offset: 0.45 },
        { transform: end, offset: 0.55 }, { transform: start, offset: 0.8 }, { transform: start, offset: 1 },
      ], { duration: NAME_SCROLL_MS, iterations: Infinity });
      scrolling.startTime = 0;   // one shared clock, so redrawing the rows doesn't restart it
    }

    // Left / Right: the program before or after the highlighted one, scrolling the half-hours at the edges.
    function moveAcross(direction) {
      const channel = selectedChannel();
      if (!channel) return;
      const program = selectedProgram();
      let target;
      if (direction > 0) {
        const next = program && Number.isFinite(program.end) ? programAt(channel, program.end) : null;
        target = next ? next.start : (program && Number.isFinite(program.end) ? program.end : focus + COLUMN_MS);
        if (target >= lastStart()) return;
      } else {
        if (program && program.start <= Date.now()) return;
        const previous = program ? programAt(channel, program.start - 1) : null;
        target = previous ? Math.max(previous.start, Date.now()) : Math.max(focus - COLUMN_MS, Date.now());
        if (program && target >= program.start) return;
      }
      focus = target;
      while (focus >= windowStart + WINDOW_MS) windowStart += COLUMN_MS;
      while (focus < windowStart && windowStart > firstColumn()) windowStart -= COLUMN_MS;
    }
    function moveDown(rows) {
      if (!channels.length) return;
      const next = row + rows;
      if (Math.abs(rows) === 1 && next >= 0 && next < Math.min(ROWS, channels.length)) row = next;
      else top = ((top + rows) % channels.length + channels.length) % channels.length;
    }

    function open() {
      if (!ensureGuide()) return;
      startAtCurrentChannel();
      windowStart = firstColumn();
      focus = Date.now();
      root.classList.add('delve-cablebox-guide-open');
      guide.hidden = false;
      render();
      clearInterval(refreshTimer);
      refreshTimer = setInterval(render, REFRESH_MS);
      schedule.load().then(render);
    }
    function close() {
      clearInterval(refreshTimer);
      root.classList.remove('delve-cablebox-guide-open');
      if (guide) guide.hidden = true;
    }
    const isOpen = () => !!guide && !guide.hidden;

    // A typed channel number: that channel becomes the top row, highlighted at the same time of day.
    function highlight(channel) {
      top = channels.findIndex(candidate => candidate.id === channel.id);
      if (top === -1) startAtCurrentChannel();
      row = 0;
      render();
    }

    // A key while the guide is open; true when the guide used it.
    function key(name) {
      if (name === 'g' || name === 'G' || name === 'Escape') close();
      else if (isLoading()) return false;
      else if (name === 'ArrowUp') moveDown(-1);
      else if (name === 'ArrowDown') moveDown(1);
      else if (name === 'PageUp') moveDown(-ROWS);
      else if (name === 'PageDown') moveDown(ROWS);
      else if (name === 'ArrowLeft') moveAcross(-1);
      else if (name === 'ArrowRight') moveAcross(1);
      else if (name === 'Enter') {
        const channel = selectedChannel();
        close();
        if (channel) watch(channel);
        return true;
      } else if (name === 'i' || name === 'I') {
        const channel = selectedChannel(), program = selectedProgram();
        if (channel) showInfo(channel, program);
        return true;
      } else return false;
      render();
      return true;
    }
    schedule.onUpdate(render);
    return { open, close, isOpen, isLoading, highlight, key, render };
  }

