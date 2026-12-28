  // ---------------------------------------------------------------------------
  // Cable box Messages (from the Main Menu): what is new in Delve, a message for each version of the published changelog. An
  // envelope under the clock says the installed version's message is unread (Message Indicator in Guide Setup turns it off).
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function cableIsVersion(text) { return typeof text === 'string' && /^\d+\.\d+\.\d+$/.test(text); }
  // [{ first, name, date, sections: [{ name, changes }] }], newest first; first is the oldest version a message covers.
  function cableMessagesFrom(changelog) {
    const messages = [];
    for (const line of changelog.split(/\r?\n/)) {
      const [, first, last, year, month, day] = /^## \[([\d.]+)(?: to ([\d.]+))?\] - (\d{4})-(\d{2})-(\d{2})/.exec(line) || [];
      const message = messages.at(-1);
      if (first) {
        const date = new Date(year, month - 1, day).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
        messages.push({ first, name: last ? 'Versions ' + first + ' to ' + last : 'Version ' + first, date, sections: [] });
      } else if (message && line.startsWith('### ')) message.sections.push({ name: line.slice(4), changes: [] });
      else if (message && message.sections.length && line.startsWith('- ')) message.sections.at(-1).changes.push(line.slice(2));
    }
    return messages;
  }
  function cableEnvelopePath() { return 'M2 5h20l-10 8zM2 7.4V19h20V7.4l-10 8z'; }

  function startCableMessages({ keyLines, installedVersion, keptKey, savedSetting, keepSetting }) {
    const REFRESH_MS = 15000, ROWS = cableScrollingRowCount();
    const ENVELOPE_URL = `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='2 5 20 14'%3E%3Cpath d='${cableEnvelopePath()}'/%3E%3C/svg%3E")`;
    const CLOCK = '[class^="delve-cablebox-"][class$="-clock"]:not(.delve-cablebox-banner-clock)';
    const MESSAGES_CSS = `
html.delve-cablebox-new-message ${CLOCK} { position: relative; }
/* In the guide and the Channel Selector the clock is right under a name, so both make room. */
html.delve-cablebox-new-message :is(${CLOCK}:not(.delve-cablebox-guide-clock, .delve-cablebox-favorites-clock), .delve-cablebox-guide-heading, .delve-cablebox-favorites-corner) { position: relative; top: calc(var(--cb-u) * -3.6); }
html.delve-cablebox-new-message ${CLOCK}::before, html.delve-cablebox-new-message ${CLOCK}::after {
  content: ""; position: absolute; right: 0; top: calc(100% + var(--cb-u) * 0.4); width: calc(var(--cb-u) * 4.4); height: calc(var(--cb-u) * 3.1);
  background: currentColor; -webkit-mask: ${ENVELOPE_URL} center / 100% 100%; mask: ${ENVELOPE_URL} center / 100% 100%;
}
/* The envelope's shadow: a mask cuts off a filter's. */
html.delve-cablebox-new-message ${CLOCK}::before { background: #000; translate: calc(var(--cb-u) * 0.4) calc(var(--cb-u) * 0.4); }
.delve-cablebox-message-date { margin-left: auto; }
.delve-cablebox-message { height: round(down, 100%, 1lh); overflow: hidden; }   /* only whole lines */
.delve-cablebox-message-section { color: var(--cb-highlight); }
.delve-cablebox-message-change { padding-left: 1em; text-indent: -1em; }
.delve-cablebox-message-change::before { content: "\\2022"; display: inline-block; width: 1em; text-indent: 0; }
`;
    const style = document.createElement('style');
    style.textContent = MESSAGES_CSS;
    root.appendChild(style);

    const offOrOn = [{ key: false, name: 'Off' }, { key: true, name: 'On' }];
    let showsEnvelope = keptKey('cableBoxMessageIndicator', offOrOn, true), readVersion = savedSetting('cableBoxReadMessage');
    function refreshEnvelope() {
      root.classList.toggle('delve-cablebox-new-message', showsEnvelope && cableIsVersion(installedVersion) && readVersion !== installedVersion);
    }
    refreshEnvelope();
    const indicatorSetting = {
      name: 'Message Indicator', about: 'Show an envelope when there is a new message.', choices: offOrOn.map(({ name }) => name),
      get chosen() { return showsEnvelope ? 1 : 0; },
      change: index => { showsEnvelope = offOrOn[index].key; keepSetting('cableBoxMessageIndicator', showsEnvelope); refreshEnvelope(); },
    };

    const isAtMost = (version, limit) => version.localeCompare(limit, 'en', { numeric: true }) <= 0;
    // The installed version's message, or the newest one before it when it has none.
    const newMessage = () => messages.find(({ first }) => isAtMost(first, installedVersion));
    function markRead(message) {
      if (message !== newMessage() || !cableIsVersion(installedVersion) || readVersion === installedVersion) return;
      readVersion = installedVersion;
      keepSetting('cableBoxReadMessage', readVersion);
      refreshEnvelope();
    }

    const keyLine = document.createElement('div');
    keyLine.className = 'delve-cablebox-key-line';
    let page = null, rows = null, refreshTimer = 0;
    let messages = [], status = 'Loading...', shown = null, textBox = null;   // shown: the message being read
    const isOpen = () => !!page && page.isShown();
    const highlighted = () => messages[rows.selected()];

    function drawRows() {
      const start = rows.firstShown(), message = highlighted();
      page.draw({
        heading: 'Messages', name: message ? message.name : '', text: message ? 'Select this message to read it.' : '',
        rows: messages.slice(start, start + ROWS).map((each, offset) => {
          const date = document.createElement('span');
          date.className = 'delve-cablebox-message-date';
          date.textContent = each.date;
          return { content: [each.name, date], isOn: each === message, point: () => { rows.select(start + offset); render(); } };
        }),
        empty: status,
      });
      const hints = messages.length ? [['Move', ['up', 'down']], ['Open', ['select'], 'left']] : [];
      keyLines.draw(keyLine, { hints, hasPages: hasPages(), hasMore: rows.hasMore(), turnPage: () => turnPage(1) });
    }
    const block = (className, ...content) => {
      const element = document.createElement('div');
      element.className = className;
      element.append(...content);
      return element;
    };
    function openMessage(message) {
      shown = message;
      textBox = block('delve-cablebox-message', ...message.sections.flatMap(({ name, changes }) => [
        block('delve-cablebox-message-section', name), ...changes.map(change => block('delve-cablebox-message-change', change)),
      ]));
      markRead(message);
      page.draw({ heading: 'Messages', name: message.name, text: message.date, rows: [], empty: textBox });
      drawMessageKeys();
    }
    const hasMoreText = () => textBox.scrollTop + textBox.clientHeight < textBox.scrollHeight - 1;
    function drawMessageKeys() {
      page.clock.textContent = cableTimeNow();
      keyLines.draw(keyLine, { hints: hasPages() ? [['Scroll', ['up', 'down']]] : [], hasPages: hasPages(), hasMore: hasMoreText(), turnPage: () => turnPage(1) });
    }
    function render() {
      if (!isOpen()) return;
      if (shown) drawMessageKeys();
      else drawRows();
    }

    function load() {
      status = 'Loading...';
      fetchChangelog()
        .then(changelog => { messages = cableMessagesFrom(changelog); if (!messages.length) throw new Error('no versions'); })
        .catch(error => {
          console.warn('[delve] could not load CHANGELOG.md; Cable box Messages unavailable', error);
          status = 'Messages are not available right now.';
        })
        .then(() => { if (messages.length) rows.select(0); render(); });
    }
    function open() {
      if (!document.body) return;
      if (!page) page = createCableRowPage(cablePathIcon(cableEnvelopePath()), { keyLine });
      page.show();
      shown = null;
      rows = createCableScrollingRows({ count: () => messages.length });
      if (!messages.length) load();
      render();
      clearInterval(refreshTimer);
      refreshTimer = setInterval(render, REFRESH_MS);
    }
    function close() {
      clearInterval(refreshTimer);
      if (page) page.hide();
    }
    function scroll(name) {
      const part = { ArrowUp: -0.25, ArrowDown: 0.25, PageUp: -0.9, PageDown: 0.9 }[name];
      const lineHeight = parseFloat(getComputedStyle(textBox).lineHeight) || 1;
      const lineCount = Math.max(1, Math.floor(Math.abs(part) * textBox.clientHeight / lineHeight));
      textBox.scrollTop = (Math.round(textBox.scrollTop / lineHeight) + Math.sign(part) * lineCount) * lineHeight;
    }
    function goBack() {
      if (!shown) { close(); return; }
      shown = null;
      render();
    }
    function key(name) {
      if (name === 'Escape') { goBack(); return; }
      if (name === 'Enter' && !shown && messages.length) { openMessage(highlighted()); return; }
      if (name in rows.moves && shown) scroll(name);
      else if (name in rows.moves) rows.moves[name]();
      render();
    }
    function turnPage(direction) {
      if (shown) scroll(direction > 0 ? 'PageDown' : 'PageUp');
      else rows.turnPage(direction);
      render();
    }
    const hasPages = () => (shown ? textBox.scrollHeight > textBox.clientHeight : rows.hasPages());
    return { open, close, isOpen, showsMessage: () => !!shown, hasPages, turnPage, key, render, indicatorSetting };
  }
