  // ---------------------------------------------------------------------------
  // Cable box grid guide: program info top left, the playing channel top right, five channel rows by three half-hours,
  // and a line of key hints. Opened from Favorite Lists, or after the Favorites key, it lists only one list's channels. Listings come from startCableSchedule; keys come from 140-cablebox-key-presses.js.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableGuide({ schedule, seriesTitles, guideSetup, visibleChannels, currentChannelId, favorites, marksOf, keys, keyLines, watch, showInfo }) {
    const ROW_COUNTS = { double: 5, single: 10 };
    const noFavoritesText = () => (favorites.active().isSite ? 'You have no favorite channels.' : 'This list has no channels.') + ' To add one, open a program\'s information in the guide' + (keys.label('info') ? ' (' + keys.label('info') + ')' : '') + ' and choose the heart, or open Favorite Lists Setup in the Main Menu, under Setup.';
    const REFRESH_MS = 15000;
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const GUIDE_CSS = `
.delve-cablebox-guide {
  --u: var(--cb-u);
  position: fixed; inset: var(--cb-top) var(--cb-right) var(--cb-bottom) var(--cb-left); z-index: 2147483645; visibility: visible !important; background: #000;
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.2 var(--cb-font);
  text-align: left;
}
.delve-cablebox-guide[hidden] { display: none; }
.delve-cablebox-guide-box { position: absolute; inset: 0; display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: var(--cb-header-height) 5.7% 1fr 6.6%; }
.delve-cablebox-guide-panel { display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: var(--cb-header-rows); min-height: 0; }
.delve-cablebox-guide-bar {
  display: flex; align-items: last baseline; justify-content: space-between; gap: var(--cb-bar-gap); padding: var(--cb-bar-padding);
  background: var(--cb-bar); border-bottom: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-guide-name { flex: 1; font-size: var(--cb-size-name); font-weight: bold; line-height: 1; }
.delve-cablebox-guide-heading { display: flex; flex-direction: column; min-width: 0; margin-left: calc(var(--u) * -0.6); line-height: 1.15; white-space: nowrap; }
.delve-cablebox-guide-heading > .delve-cablebox-guide-clock { align-self: flex-end; }
.delve-cablebox-guide-heading > :not(.delve-cablebox-guide-clock) { overflow-x: clip; text-overflow: ellipsis; }
.delve-cablebox-guide-logo { flex: none; height: calc(var(--u) * 8); image-rendering: pixelated; }
.delve-cablebox-guide-info {
  display: grid; grid-template-columns: 1fr auto; grid-template-rows: auto auto 1fr; gap: var(--cb-info-gap); line-height: var(--cb-info-line-height);
  padding: var(--cb-info-padding); background: linear-gradient(var(--cb-info-dark), var(--cb-info-light));
  color: var(--cb-info-text); min-height: 0; overflow: hidden;
}
.delve-cablebox-guide-info-title { color: var(--cb-highlight); }
.delve-cablebox-guide-info-title, .delve-cablebox-guide-info-slot { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-guide-info-channel { text-align: right; white-space: nowrap; }
.delve-cablebox-guide-info-slot { grid-area: 2 / 1 / auto / -1; }   /* the whole line, so a long channel name can't cut it off */
.delve-cablebox-guide-icons { grid-area: 2 / 2; justify-self: end; }
.delve-cablebox-guide-info-desc {
  grid-column: 1 / 3; align-self: start; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; min-height: 0;
}
.delve-cablebox-guide-info--channel > :not(.delve-cablebox-guide-about, .delve-cablebox-guide-info-desc), .delve-cablebox-guide-about[hidden] { display: none; }
.delve-cablebox-guide-about { grid-column: 1 / 3; display: flex; align-items: center; gap: calc(var(--u) * 1.2); }
.delve-cablebox-guide-about-icon { flex: none; width: calc(var(--u) * 7.2); height: calc(var(--u) * 7.2); }
.delve-cablebox-guide-about-text { flex: 1; min-width: 0; }
.delve-cablebox-guide-about-text > .delve-cablebox-guide-about-number { display: flex; justify-content: space-between; }
.delve-cablebox-guide-about-number svg { width: 1em; height: 1em; margin-right: .3em; vertical-align: -.12em; }
.delve-cablebox-guide-about-text > div { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
/* On a tall window the rows have room to keep a cut-off third title line out of view. */
@media (max-aspect-ratio: 1) { html:not(.delve-cablebox-aspect) .delve-cablebox-guide .delve-cablebox-guide-cell > span { line-height: 1.2; padding-bottom: 0; } }
/* Until the channels and listings are in: only the top bar and the time row. */
.delve-cablebox-guide--loading .delve-cablebox-guide-rows { background: var(--cb-bar); }
.delve-cablebox-guide--loading .delve-cablebox-guide-info > * { visibility: hidden; }
.delve-cablebox-guide--loading:not(.delve-cablebox-guide--no-favorites) .delve-cablebox-guide-keys > * { visibility: hidden; }
`;

    const node = (tag, className, text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text != null) element.textContent = text;
      return element;
    };

    const watcherCount = createCableWatcherCount();
    const listSteps = createCableListSteps(favorites);
    const listedChannels = () => (listSteps.showsList() ? visibleChannels().filter(channel => favorites.has(channel.id)) : visibleChannels());
    const noFavorites = () => listSteps.showsList() && visibleChannels().length > 0 && !listedChannels().length;
    const rows = createCableGuideRows({ rowCounts: ROW_COUNTS, isSingleHeight: guideSetup.isGridSingleHeight, guideSetup, schedule, seriesTitles, visibleChannels: listedChannels, currentChannelId, favorites, isFavoritesOnly: listSteps.showsList, onDetails: render });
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
        icons: createCableProgramIcons('delve-cablebox-guide-icons'),
        about: node('div', 'delve-cablebox-guide-about'),
        desc: node('div', 'delve-cablebox-guide-info-desc'),
        info: node('div', 'delve-cablebox-guide-info'),
        keys: node('div', 'delve-cablebox-key-line delve-cablebox-guide-keys'),
      };
      const logo = node('img', 'delve-cablebox-guide-logo');
      logo.src = LOGO_URL;
      logo.alt = '';
      const bar = node('div', 'delve-cablebox-guide-bar');
      const heading = node('div', 'delve-cablebox-guide-heading');
      heading.append(parts.heading, parts.clock);
      bar.append(node('span', 'delve-cablebox-guide-name', 'Spelunkr'), heading, logo);
      parts.info.append(parts.title, parts.channel, parts.slot, parts.icons.element, parts.about, parts.desc);
      const panel = node('div', 'delve-cablebox-guide-panel');
      panel.append(bar, parts.info);
      const box = node('div', 'delve-cablebox-guide-box');
      box.append(panel, rows.times, rows.list, parts.keys);
      guide = node('div', 'delve-cablebox-guide');
      guide.hidden = true;
      guide.appendChild(box);
      document.body.appendChild(guide);
      return guide;
    }

    function drawKeyLine() {
      const switchList = [listSteps.nextName(), ['favorites']];
      if (noFavorites()) keyLines.draw(parts.keys, { hints: [switchList], escape: 'Close' });
      else keyLines.drawGuideKeys(parts.keys, { hints: [['Watch', ['select'], 'left'], ['Information', ['info'], 'middle']], hintsIfRoom: [switchList], hasPages: rows.hasPages() });
    }
    const renderDetails = () => render(true);   // the rows don't show them
    // isMove: the rows are the same, and only the highlight or its program's details may have changed.
    function render(isMove = false) {
      if (!guide || guide.hidden) return;
      parts.clock.textContent = cableTimeNow();
      parts.heading.textContent = listSteps.showsList() ? favorites.active().name : 'TV Listings';
      if (!rows.render(isMove)) drawKeyLine();
      if (noFavorites()) rows.list.replaceChildren(node('div', 'delve-cablebox-guide-empty', noFavoritesText()));
      guide.classList.toggle('delve-cablebox-guide--loading', rows.isLoading());
      guide.classList.toggle('delve-cablebox-guide--no-favorites', noFavorites());
      if (rows.isLoading()) return;
      const channel = selectedChannel(), program = selectedProgram();
      const showsChannel = !!channel && rows.isOnChannel();
      parts.info.classList.toggle('delve-cablebox-guide-info--channel', showsChannel);
      parts.about.hidden = !showsChannel;
      if (showsChannel) {
        const text = node('div', 'delve-cablebox-guide-about-text');
        const number = node('div', 'delve-cablebox-guide-about-number');
        number.append(node('span', '', cableChannelNumber(channel)), watcherCount(channel));
        text.append(number, node('div', '', channel.name));
        parts.about.replaceChildren(...[cableChannelIcon(channel, 'delve-cablebox-guide-about-icon'), text].filter(Boolean));
        parts.desc.textContent = channel.description;
        return;
      }
      parts.channel.textContent = channel ? cableChannelNumber(channel) + ' ' + channel.name : '';
      const series = channel && program && !program.shows ? seriesTitles.shown(channel, program.title, render) : null;
      parts.title.textContent = series ? series.title : program ? program.title : '';
      parts.slot.textContent = program && Number.isFinite(program.end) ? cableTimeSlot(program.start, program.end) : '';
      const details = channel && program && !program.shows ? schedule.programDetails(channel, program, renderDetails) : null;
      parts.icons.show(details, channel && program ? marksOf(channel, program) : {});
      if (program && program.shows) parts.desc.textContent = cableMarathonTitles(program);
      else parts.desc.textContent = details ? cableDescription(series.lead, details) : '';
    }

    // goBack: opens the screen Esc returns to; without it, Esc closes to the picture.
    let goBack = null;
    function open({ favoritesOnly: onlyFavorites = false, goBack: previous = null } = {}) {
      if (!ensureGuide()) return;
      if (onlyFavorites) listSteps.showActive();
      else listSteps.showAll();
      goBack = previous;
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
    function leave() {
      close();
      if (goBack) goBack();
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
      let isMove = false;
      if (name === 'Escape') leave();
      else if (name === 'Favorites' && !isLoading()) {
        listSteps.step();
        rows.changeList();
      } else if (rows.isLoading()) return false;
      else if (name === 'Enter') {
        const channel = selectedChannel();
        close();
        if (channel) watch(channel);
        return true;
      } else if (name === 'Info') {
        const channel = selectedChannel(), program = selectedProgram();
        if (channel) showInfo(channel, program);
        return true;
      } else if (name === 'NextDay' || name === 'PreviousDay') rows.moveDay(name === 'NextDay' ? 1 : -1);
      else if (rows.move(name)) isMove = true;
      else return false;
      render(isMove);
      return true;
    }
    schedule.onUpdate(render);
    return { open, close, isOpen, isLoading, hasPages: rows.hasPages, listedChannels, selectedChannel, highlight, refreshChannels, key, render };
  }

