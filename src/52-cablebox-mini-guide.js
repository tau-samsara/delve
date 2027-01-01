  // ---------------------------------------------------------------------------
  // Cable box mini-guide: the guide's time row and two channel rows (three at single height) and a key line along the
  // bottom while the channel keeps playing. Select opens the highlighted program's information, or watches its channel
  // on a gamepad, which has its own Information button; the Favorites key goes through the favorite lists and back to all channels. It closes after Mini-Guide Time without a key. Keys come from 140-cablebox-key-presses.js.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableMiniGuide({ schedule, seriesTitles, guideSetup, visibleChannels, currentChannelId, favorites, keyLines, gamepad, screenTimes, watch, showInfo, isCovered }) {
    const ROW_COUNTS = { double: 2, single: 3 };
    const TICK_MS = 1000;
    const MINI_CSS = `
.delve-cablebox-mini {
  --u: var(--cb-u);
  position: fixed; left: var(--cb-left); right: var(--cb-right); bottom: var(--cb-bottom); z-index: 2147483646; visibility: visible !important;
  display: grid; grid-template-rows: calc(var(--u) * 5.7) calc(var(--u) * 17.93);
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.2 var(--cb-font); text-align: left;
}
.delve-cablebox-mini:has(> .delve-cablebox-guide-rows--single) { grid-template-rows: calc(var(--u) * 5.7) calc(var(--u) * 13.45); }
.delve-cablebox-mini > .delve-cablebox-key-line { height: calc(var(--u) * 6.6); }
.delve-cablebox-mini[hidden], html:is(.delve-cablebox-program-open, .delve-cablebox-airtimes-open, .delve-cablebox-list-open) .delve-cablebox-mini { display: none; }
`;

    const listSteps = createCableListSteps(favorites);
    const listedChannels = () => (listSteps.showsList() ? visibleChannels().filter(channel => favorites.has(channel.id)) : visibleChannels());
    const noFavorites = () => listSteps.showsList() && visibleChannels().length > 0 && !listedChannels().length;
    const rows = createCableGuideRows({ rowCounts: ROW_COUNTS, isSingleHeight: guideSetup.isMiniGuideSingleHeight, guideSetup, schedule, seriesTitles, visibleChannels: listedChannels, currentChannelId, favorites, isFavoritesOnly: listSteps.showsList, startsWithClock: true, onDetails: render });
    let strip = null, keyLine = null, idleSince = 0, tickTimer = 0;
    function ensureStrip() {
      if (strip || !document.body) return strip;
      const style = document.createElement('style');
      style.textContent = MINI_CSS;
      root.appendChild(style);
      rows.addStyle();
      strip = document.createElement('div');
      strip.className = 'delve-cablebox-mini';
      strip.hidden = true;
      keyLine = document.createElement('div');
      keyLine.className = 'delve-cablebox-key-line';
      strip.append(rows.times, rows.list, keyLine);
      document.body.appendChild(strip);
      return strip;
    }

    const isOpen = () => !!strip && !strip.hidden;
    const keepOpen = () => { idleSince = Date.now(); };
    let wasCovered = false, drawnForGamepad = false;
    // isMove: after a key or the mouse moved the highlight.
    function render(isMove = false) {
      if (!isOpen()) return;
      const hasSameKeys = gamepad.isInUse() === drawnForGamepad;
      wasCovered = false;
      drawnForGamepad = gamepad.isInUse();
      if (rows.render(isMove && hasSameKeys)) return;
      const switchList = [listSteps.nextName(), ['favorites']], fullGuide = ['Full Guide', ['guide']];
      const programKeys = gamepad.isInUse() ? [['Watch', ['select']], ['Information', ['info']]] : [['Information', ['select'], 'left']];
      if (noFavorites()) {
        const message = document.createElement('div');
        message.className = 'delve-cablebox-guide-empty';
        message.textContent = 'No favorite channels';
        rows.list.replaceChildren(message);
        keyLines.draw(keyLine, { hints: [switchList, fullGuide], escape: 'Close' });
      } else keyLines.drawGuideKeys(keyLine, { hints: programKeys, hintsIfRoom: [switchList, fullGuide], hasPages: rows.hasPages() });
    }
    function tick() {
      if (isCovered()) {
        keepOpen();
        wasCovered = true;
      } else if (Date.now() - idleSince >= screenTimes.miniGuideMs()) close();
      else if (wasCovered || rows.isOutdated() || gamepad.isInUse() !== drawnForGamepad) render();
    }
    // Does nothing until the channels and listings are in.
    function open() {
      if (!ensureStrip()) return false;
      listSteps.showAll();
      rows.startNow();
      if (rows.isLoading()) return false;
      strip.hidden = false;
      render();
      keepOpen();
      clearInterval(tickTimer);
      tickTimer = setInterval(tick, TICK_MS);
      schedule.load().then(render);
      return true;
    }
    function close() {
      clearInterval(tickTimer);
      if (strip) strip.hidden = true;
    }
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

    // True when the mini-guide used the key.
    function key(name) {
      const channel = rows.selectedChannel();
      if (name === 'Escape') close();
      else if (name === 'Enter' && gamepad.isInUse()) {
        if (channel) {
          close();
          watch(channel);
        }
      } else if (name === 'Enter' || name === 'Info') {
        if (channel) showInfo(channel, rows.selectedProgram());
      } else if (name === 'Favorites') {
        listSteps.step();
        rows.changeList();
        render();
      } else if (rows.move(name)) render(true);
      else return false;
      return true;
    }
    schedule.onUpdate(render);
    return { open, close, isOpen, keepOpen, listedChannels, highlight, refreshChannels, key, render };
  }

