  // ---------------------------------------------------------------------------
  // Cable box grid guide (G): program info top left, the playing channel top right, four channel rows by three half-hours,
  // and a line of key hints. Listings come from startCableSchedule; keys come from 03-cablebox.js.
  // 03-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableGuide({ schedule, visibleChannels, currentChannelId, watch, showInfo }) {
    const ROWS = 4;
    const COLUMNS = 3;
    const COLUMN_MS = 30 * 60 * 1000;
    const WINDOW_MS = COLUMNS * COLUMN_MS;
    const AHEAD_MS = 24 * 3600 * 1000;
    const REFRESH_MS = 15000;
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    // The guide fills the window; --gu (text and borders) is 1% of the height, or less when the window is narrower than 4:3.
    const BOX = '--gw: 100vw; --gh: 100vh; --gu: min(1vh, 0.75vw);';
    const GUIDE_CSS = `
.delve-cablebox-guide {
  ${BOX}
  position: fixed; inset: 0; z-index: 2147483645; visibility: visible !important; background: #000;
  color: #fff; font: 400 calc(var(--gu) * 3.4) / 1.2 'Arial Rounded MT Bold', 'Arial Rounded MT', 'Helvetica Rounded', 'Arial Black', Arial, sans-serif;
  text-shadow: calc(var(--gu) * 0.25) calc(var(--gu) * 0.25) 0 #000; text-align: left;
}
.delve-cablebox-guide[hidden] { display: none; }
.delve-cablebox-guide-box {
  position: absolute; left: calc((100vw - var(--gw)) / 2); top: calc((100vh - var(--gh)) / 2); width: var(--gw); height: var(--gh);
  display: grid; grid-template-rows: 45% 6.5% 1fr 6%;
}
.delve-cablebox-guide-top { display: grid; grid-template-columns: 57.5% 1fr; min-height: 0; }
.delve-cablebox-guide-panel { display: grid; grid-template-rows: 43% 1fr; min-height: 0; }
.delve-cablebox-guide-bar {
  display: flex; align-items: center; justify-content: space-between; gap: calc(var(--gu) * 2); padding: 0 calc(var(--gu) * 2.4);
  background: #1d4068; border-bottom: calc(var(--gu) * 0.4) solid #0d2140;
}
.delve-cablebox-guide-name { flex: 1; font-size: calc(var(--gu) * 5.4); }
.delve-cablebox-guide-heading { display: flex; flex-direction: column; line-height: 1.15; }
.delve-cablebox-guide-heading > .delve-cablebox-guide-clock { align-self: flex-end; }
.delve-cablebox-guide-logo { height: calc(var(--gu) * 8); image-rendering: pixelated; }
.delve-cablebox-guide-info {
  display: grid; grid-template-columns: 1fr auto; grid-template-rows: auto auto 1fr; gap: calc(var(--gu) * 0.4) calc(var(--gu) * 2);
  padding: calc(var(--gu) * 1.2) calc(var(--gu) * 2.4); background: linear-gradient(#2a3f78, #4d6e9e); min-height: 0; overflow: hidden;
}
.delve-cablebox-guide-info-title, .delve-cablebox-guide-info-slot { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-guide-info-channel { text-align: right; white-space: nowrap; }
.delve-cablebox-guide-mature { justify-self: end; padding: 0 calc(var(--gu) * 0.6); background: #c00; font-size: calc(var(--gu) * 2.6); }
.delve-cablebox-guide-info-desc {
  grid-column: 1 / 3; align-self: start; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; min-height: 0;
}
.delve-cablebox-guide-times, .delve-cablebox-guide-row { display: grid; grid-template-columns: 20.5% 1fr 5%; }
.delve-cablebox-guide-times { align-items: center; background: #1a3d6a; border-top: calc(var(--gu) * 0.4) solid #0d2140; }
.delve-cablebox-guide-day { text-align: center; }
.delve-cablebox-guide-labels { display: grid; grid-template-columns: repeat(${COLUMNS}, 1fr); height: 100%; align-items: center; }
.delve-cablebox-guide-labels > span { padding-left: calc(var(--gu) * 1.2); border-left: calc(var(--gu) * 0.2) solid #9ab; }
.delve-cablebox-guide-arrow { text-align: center; }
.delve-cablebox-guide-rows { display: grid; grid-template-rows: repeat(${ROWS}, 1fr); gap: calc(var(--gu) * 0.4) 0; background: #999; min-height: 0; }
.delve-cablebox-guide-channel {
  display: flex; flex-direction: column; justify-content: center; align-items: center; text-align: center; line-height: 1.1;
  background: #6178d6; border-right: calc(var(--gu) * 0.6) solid #fff; overflow: hidden;
}
.delve-cablebox-guide-cells { position: relative; background: #999; overflow: hidden; }
.delve-cablebox-guide-cell {
  position: absolute; top: 0; bottom: 0; box-sizing: border-box; display: flex; align-items: center; padding: 0 calc(var(--gu) * 1.2);
  background: #1a3a50; border-right: calc(var(--gu) * 0.4) solid #999; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;
}
.delve-cablebox-guide-cell > span { overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-guide-cell > .delve-cablebox-guide-edge { flex: none; overflow: visible; }
.delve-cablebox-guide-cell--on { background: #d4e6a6; color: #1a2a10; text-shadow: none; }
.delve-cablebox-guide-end { background: #1a3a50; }
.delve-cablebox-guide-keys {
  display: flex; align-items: center; padding: 0 calc(var(--gu) * 2.4); background: linear-gradient(#3a4f88, #1c2668);
  font-size: calc(var(--gu) * 2.8); white-space: pre;
}
html.delve-cablebox.delve-cablebox-guide-open .stage-video-wrap {
  ${BOX}
  left: calc((100vw - var(--gw)) / 2 + var(--gw) * 0.575) !important; top: calc((100vh - var(--gh)) / 2) !important;
  right: auto !important; bottom: auto !important; width: calc(var(--gw) * 0.425) !important; height: calc(var(--gh) * 0.45) !important;
  box-sizing: border-box !important; border: calc(var(--gu) * 0.6) solid #0d2140 !important;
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
        mature: node('div', 'delve-cablebox-guide-mature', 'TV-MA'),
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
      heading.append(node('span', '', 'TV Guide'), parts.clock);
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

    function render() {
      if (!guide || guide.hidden) return;
      const now = new Date();
      parts.clock.textContent = clockTime(now);
      if (windowStart < firstColumn()) windowStart = firstColumn();
      if (focus < Date.now()) focus = Date.now();
      const windowEnd = windowStart + WINDOW_MS;
      const startDay = new Date(windowStart).toDateString();
      parts.day.textContent = startDay === now.toDateString() ? 'Today' : 'Tomorrow';
      parts.labels.replaceChildren(...Array.from({ length: COLUMNS }, (_, column) => node('span', '', clockTime(new Date(windowStart + column * COLUMN_MS)))));

      const channel = selectedChannel(), program = selectedProgram();
      parts.channel.textContent = channel ? channel.dial + ' ' + channel.name : '';
      parts.title.textContent = program ? program.title : '';
      parts.slot.textContent = program && Number.isFinite(program.end) ? clockTime(new Date(program.start)) + ' - ' + clockTime(new Date(program.end)) : '';
      const details = channel && program ? schedule.programDetails(channel, program.title, render) : null;
      parts.mature.hidden = !(details && details.mature);
      parts.desc.textContent = details ? (details.year ? '(' + details.year + ') ' : '') + details.description : '';

      const rows = [];
      for (let offset = 0; offset < Math.min(ROWS, channels.length); offset++) {
        const rowChannel = channelAt(offset);
        const line = node('div', 'delve-cablebox-guide-row');
        const name = node('div', 'delve-cablebox-guide-channel');
        name.append(node('span', '', String(rowChannel.dial)), node('span', '', rowChannel.name));
        const cells = node('div', 'delve-cablebox-guide-cells');
        for (const shown of schedule.programs(rowChannel.id, windowStart, windowEnd)) {
          const from = Math.max(shown.start, windowStart), to = Number.isFinite(shown.end) ? Math.min(shown.end, windowEnd) : windowEnd;
          const cell = node('div', 'delve-cablebox-guide-cell');
          cell.style.left = (from - windowStart) / WINDOW_MS * 100 + '%';
          cell.style.width = (to - from) / WINDOW_MS * 100 + '%';
          if (shown.start < windowStart) cell.appendChild(node('span', 'delve-cablebox-guide-edge', '\u25C0\u00A0'));
          cell.appendChild(node('span', '', shown.title));
          if (!(shown.end <= windowEnd)) cell.appendChild(node('span', 'delve-cablebox-guide-edge', '\u00A0\u25B6'));
          if (offset === row && program && shown.start === program.start) cell.classList.add('delve-cablebox-guide-cell--on');
          cells.appendChild(cell);
        }
        line.append(name, cells, node('div', 'delve-cablebox-guide-end'));
        rows.push(line);
      }
      parts.rows.replaceChildren(...rows);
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
      channels = visibleChannels();
      const index = channels.findIndex(channel => channel.id === currentChannelId());
      top = index === -1 ? 0 : index;
      row = 0;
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

    // A key while the guide is open; true when the guide used it.
    function key(name) {
      if (name === 'g' || name === 'G' || name === 'Escape') close();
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
    return { open, close, isOpen, key };
  }

