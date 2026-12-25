  // ---------------------------------------------------------------------------
  // Cable box mini-guide: the guide's time row and two channel rows (four at single height) along the bottom while the
  // channel keeps playing. It closes after 10 seconds without a key. Keys come from 14-cablebox.js.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableMiniGuide({ schedule, seriesTitles, guideSetup, visibleChannels, currentChannelId, favorites, hasReminder, watch, showInfo, isCovered }) {
    const ROWS = 2;
    const IDLE_MS = 10000;
    const TICK_MS = 1000;
    const MINI_CSS = `
.delve-cablebox-mini {
  --u: var(--cb-u);
  position: fixed; left: var(--cb-left); right: var(--cb-left); bottom: var(--cb-top); z-index: 2147483646; visibility: visible !important;
  display: grid; grid-template-rows: calc(var(--u) * 5.7) calc(var(--u) * 17.93);
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.2 var(--cb-font); text-align: left;
}
.delve-cablebox-mini[hidden], html:is(.delve-cablebox-program-open, .delve-cablebox-airtimes-open, .delve-cablebox-list-open) .delve-cablebox-mini { display: none; }
`;

    const rows = createCableGuideRows({ doubleRowCount: ROWS, guideSetup, schedule, seriesTitles, visibleChannels, currentChannelId, favorites, hasReminder, onDetails: render });
    let strip = null, idleSince = 0, tickTimer = 0;
    function ensureStrip() {
      if (strip || !document.body) return strip;
      const style = document.createElement('style');
      style.textContent = MINI_CSS;
      root.appendChild(style);
      rows.addStyle();
      strip = document.createElement('div');
      strip.className = 'delve-cablebox-mini';
      strip.hidden = true;
      strip.append(rows.times, rows.list);
      document.body.appendChild(strip);
      return strip;
    }

    const isOpen = () => !!strip && !strip.hidden;
    const keepOpen = () => { idleSince = Date.now(); };
    function render() {
      if (isOpen()) rows.render();
    }
    function tick() {
      if (isCovered()) keepOpen();
      else if (Date.now() - idleSince >= IDLE_MS) close();
      else render();
    }
    // Does nothing until the channels and listings are in.
    function open() {
      if (!ensureStrip()) return false;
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

    // True when the mini-guide used the key.
    function key(name) {
      const channel = rows.selectedChannel();
      if (name === 'Escape') close();
      else if (name === 'Enter') { close(); watch(channel); }
      else if (name === 'Info') showInfo(channel, rows.selectedProgram());
      else if (rows.move(name)) render();
      else return false;
      return true;
    }
    schedule.onUpdate(render);
    return { open, close, isOpen, keepOpen, highlight, key, render };
  }

