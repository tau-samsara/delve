  // ---------------------------------------------------------------------------
  // Cable box grid guide (G): program info top left, the playing channel top right, five channel rows by three half-hours,
  // and a line of key hints. Opened from Favorites it lists only favorite channels. Listings come from startCableSchedule; keys come from 03-cablebox.js.
  // 03-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableGuide({ schedule, visibleChannels, currentChannelId, favorites, watch, showInfo }) {
    const ROWS = 5;
    const NO_FAVORITES = 'You have no favorite channels. To add one, press I on a program in the guide, then choose the heart.';
    const REFRESH_MS = 15000;
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const GUIDE_CSS = `
.delve-cablebox-guide {
  --u: var(--cb-u);
  position: fixed; inset: var(--cb-top) var(--cb-left); z-index: 2147483645; visibility: visible !important; background: #000;
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.2 var(--cb-font);
  text-align: left;
}
.delve-cablebox-guide[hidden] { display: none; }
.delve-cablebox-guide-box { position: absolute; inset: 0; display: grid; grid-template-rows: 45% 4.5% 1fr 6%; }
.delve-cablebox-guide-top { display: grid; grid-template-columns: 57.5% 1fr; min-height: 0; }
.delve-cablebox-guide-panel { display: grid; grid-template-rows: 43% 1fr; min-height: 0; }
.delve-cablebox-guide-bar {
  display: flex; align-items: last baseline; justify-content: space-between; gap: calc(var(--u) * 2); padding: 0 calc(var(--u) * 2.4) calc(var(--u) * 1.2);
  background: var(--cb-bar); border-bottom: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-guide-name { flex: 1; font-size: var(--cb-size-name); font-weight: bold; line-height: 1; }
.delve-cablebox-guide-heading { display: flex; flex-direction: column; line-height: 1.15; }
.delve-cablebox-guide-heading > .delve-cablebox-guide-clock { align-self: flex-end; }
.delve-cablebox-guide-logo { height: calc(var(--u) * 8); image-rendering: pixelated; }
.delve-cablebox-guide-info {
  display: grid; grid-template-columns: 1fr auto; grid-template-rows: auto auto 1fr; gap: var(--cb-info-gap); line-height: var(--cb-info-line-height);
  padding: var(--cb-info-padding); background: linear-gradient(var(--cb-info-dark), var(--cb-info-light));
  color: var(--cb-info-text); min-height: 0; overflow: hidden;
}
.delve-cablebox-guide-info-title { color: var(--cb-highlight); }
.delve-cablebox-guide-info-title, .delve-cablebox-guide-info-slot { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-guide-info-channel { text-align: right; white-space: nowrap; }
.delve-cablebox-guide-mature { justify-self: end; width: 1.2em; height: 1.2em; }
.delve-cablebox-guide-mature[hidden] { display: none; }
.delve-cablebox-guide-info-desc {
  grid-column: 1 / 3; align-self: start; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; min-height: 0;
}
.delve-cablebox-guide-info--channel > :not(.delve-cablebox-guide-about, .delve-cablebox-guide-info-desc), .delve-cablebox-guide-about[hidden] { display: none; }
.delve-cablebox-guide-about { grid-column: 1 / 3; display: flex; align-items: center; gap: calc(var(--u) * 1.2); }
.delve-cablebox-guide-about-icon { flex: none; width: calc(var(--u) * 7.2); height: calc(var(--u) * 7.2); }
.delve-cablebox-guide-about-text { min-width: 0; }
.delve-cablebox-guide-about-text > div { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-guide-keys {
  display: flex; align-items: center; padding: 0 calc(var(--u) * 2.4); background: linear-gradient(var(--cb-hints-top), var(--cb-hints-bottom));
  border-top: var(--cb-divider-width) solid var(--cb-divider); font-size: var(--cb-size-hint); white-space: pre;
}
.delve-cablebox-guide-empty { grid-row: 1 / -1; align-self: center; padding: 0 calc(var(--u) * 8); text-align: center; line-height: 1.3; }
/* Until the channels and listings are in: only the top bar and the time row. */
.delve-cablebox-guide--loading .delve-cablebox-guide-rows { background: var(--cb-bar); }
.delve-cablebox-guide--loading .delve-cablebox-guide-info > * { visibility: hidden; }
.delve-cablebox-guide--loading .delve-cablebox-guide-keys { color: transparent; }
html.delve-cablebox.delve-cablebox-guide-open .stage-video-wrap {
  left: calc(var(--cb-left) + var(--cb-width) * 0.575) !important; top: var(--cb-top) !important; right: auto !important; bottom: auto !important;
  width: calc(var(--cb-width) * 0.425) !important; height: calc(var(--cb-height) * 0.45) !important;
  box-sizing: border-box !important;
}
`;

    const clockTime = cableClockTime;
    const node = (tag, className, text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text != null) element.textContent = text;
      return element;
    };

    let favoritesOnly = false;
    const listedChannels = () => (favoritesOnly ? visibleChannels().filter(channel => favorites.has(channel.id)) : visibleChannels());
    const noFavorites = () => favoritesOnly && visibleChannels().length > 0 && !listedChannels().length;
    const rows = createCableGuideRows({ rowCount: ROWS, schedule, visibleChannels: listedChannels, currentChannelId, favorites });
    const isLoading = () => rows.isLoading() && !noFavorites();
    const { selectedChannel, selectedProgram } = rows;
    let guide = null, parts = null, refreshTimer = 0;
    function ensureGuide() {
      if (guide || !document.body) return guide;
      const style = document.createElement('style');
      style.textContent = GUIDE_CSS;
      root.appendChild(style);
      rows.addStyle();
      parts = {
        heading: node('span'),
        clock: node('span', 'delve-cablebox-guide-clock'),
        title: node('div', 'delve-cablebox-guide-info-title'),
        channel: node('div', 'delve-cablebox-guide-info-channel'),
        slot: node('div', 'delve-cablebox-guide-info-slot'),
        mature: cableMatureIcon('delve-cablebox-guide-mature'),
        about: node('div', 'delve-cablebox-guide-about'),
        desc: node('div', 'delve-cablebox-guide-info-desc'),
        info: node('div', 'delve-cablebox-guide-info'),
      };
      const logo = node('img', 'delve-cablebox-guide-logo');
      logo.src = LOGO_URL;
      logo.alt = '';
      const bar = node('div', 'delve-cablebox-guide-bar');
      const heading = node('div', 'delve-cablebox-guide-heading');
      heading.append(parts.heading, parts.clock);
      bar.append(node('span', 'delve-cablebox-guide-name', 'Spelunkr'), heading, logo);
      parts.info.append(parts.title, parts.channel, parts.slot, parts.mature, parts.about, parts.desc);
      const panel = node('div', 'delve-cablebox-guide-panel');
      panel.append(bar, parts.info);
      const top = node('div', 'delve-cablebox-guide-top');
      top.append(panel, node('div'));
      const keys = node('div', 'delve-cablebox-guide-keys', 'Arrows - Move    PgUp/PgDn - Page    Enter - Watch    G/Esc - Close');
      const box = node('div', 'delve-cablebox-guide-box');
      box.append(top, rows.times, rows.list, keys);
      guide = node('div', 'delve-cablebox-guide');
      guide.hidden = true;
      guide.appendChild(box);
      document.body.appendChild(guide);
      return guide;
    }

    function render() {
      if (!guide || guide.hidden) return;
      parts.clock.textContent = clockTime(new Date());
      parts.heading.textContent = favoritesOnly ? 'Favorites' : 'TV Listings';
      rows.render();
      if (noFavorites()) rows.list.replaceChildren(node('div', 'delve-cablebox-guide-empty', NO_FAVORITES));
      guide.classList.toggle('delve-cablebox-guide--loading', rows.isLoading());
      if (rows.isLoading()) return;
      const channel = selectedChannel(), program = selectedProgram();
      const showsChannel = !!channel && rows.isOnChannel();
      parts.info.classList.toggle('delve-cablebox-guide-info--channel', showsChannel);
      parts.about.hidden = !showsChannel;
      if (showsChannel) {
        const text = node('div', 'delve-cablebox-guide-about-text');
        text.append(node('div', '', String(channel.dial)), node('div', '', channel.name));
        parts.about.replaceChildren(...[cableChannelIcon(channel, 'delve-cablebox-guide-about-icon'), text].filter(Boolean));
        parts.desc.textContent = channel.description;
        return;
      }
      parts.channel.textContent = channel ? channel.dial + ' ' + channel.name : '';
      parts.title.textContent = program ? program.title : '';
      parts.slot.textContent = program && Number.isFinite(program.end) ? clockTime(new Date(program.start)) + ' - ' + clockTime(new Date(program.end)) : '';
      const details = channel && program ? schedule.programDetails(channel, program.title, render) : null;
      parts.mature.toggleAttribute('hidden', !(details && details.mature));   // an svg has no .hidden property
      parts.desc.textContent = details ? (details.year ? '(' + details.year + ') ' : '') + details.description : '';
    }

    function open(options) {
      if (!ensureGuide()) return;
      favoritesOnly = !!options && options.favoritesOnly;
      rows.startNow();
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

    function highlight(channel) {
      rows.highlight(channel);
      render();
    }

    // After the program screen, where a favorite can be removed.
    function refreshChannels() {
      if (!isOpen() || rows.isLoading()) return;
      rows.refreshChannels();
      render();
    }

    // A key while the guide is open; true when the guide used it.
    function key(name) {
      if (name === 'g' || name === 'G' || name === 'Escape') close();
      else if (rows.isLoading()) return false;
      else if (name === 'Enter') {
        const channel = selectedChannel();
        close();
        if (channel) watch(channel);
        return true;
      } else if (name === 'i' || name === 'I') {
        const channel = selectedChannel(), program = selectedProgram();
        if (channel) showInfo(channel, program);
        return true;
      } else if (!rows.move(name)) return false;
      render();
      return true;
    }
    schedule.onUpdate(render);
    return { open, close, isOpen, isLoading, listedChannels, highlight, refreshChannels, key, render };
  }

