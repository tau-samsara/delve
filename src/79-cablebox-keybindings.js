  // ---------------------------------------------------------------------------
  // Cable box Keybindings (from Cable Box Setup): every action with its primary and secondary key, four at a time. Select waits
  // for the new key, Delete clears one, and a key already in use is refused. It opens over the Main Menu.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableKeybindings({ keys }) {
    const REFRESH_MS = 15000;
    const ROWS = 4;
    const SLOTS = ['Primary', 'Secondary'];
    const MODIFIERS = ['Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock', 'NumLock', 'ScrollLock', 'Dead', 'Process', 'Unidentified'];
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const KEYBINDINGS_CSS = `
.delve-cablebox-keybindings {
  --u: var(--cb-u); --columns: minmax(0, 1fr) 27% 27%;
  position: fixed; inset: var(--cb-top) var(--cb-right) var(--cb-bottom) var(--cb-left); z-index: 2147483645; visibility: visible !important;
  display: grid; grid-template-rows: var(--cb-header-height) 6.5% minmax(0, 1fr) var(--cb-actions-height); background: var(--cb-bar);
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.2 var(--cb-font); text-align: left;
}
.delve-cablebox-keybindings[hidden] { display: none; }
.delve-cablebox-keybindings-panel { display: grid; grid-template-rows: var(--cb-header-rows); min-height: 0; min-width: 0; }
.delve-cablebox-keybindings-bar {
  display: flex; align-items: last baseline; gap: var(--cb-bar-gap); padding: var(--cb-bar-padding);
  background: var(--cb-bar); border-bottom: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-keybindings-name { flex: 1; font-size: var(--cb-size-name); font-weight: bold; line-height: 1; }
.delve-cablebox-keybindings-logo { height: calc(var(--u) * 8); image-rendering: pixelated; }
.delve-cablebox-keybindings-info {
  padding: var(--cb-info-padding); background: linear-gradient(var(--cb-info-dark), var(--cb-info-light));
  color: var(--cb-info-text); line-height: var(--cb-info-line-height); min-height: 0; overflow: hidden;
}
.delve-cablebox-keybindings-action { color: var(--cb-highlight); }
.delve-cablebox-keybindings-head, .delve-cablebox-keybindings-row { display: grid; grid-template-columns: var(--columns); min-width: 0; }
.delve-cablebox-keybindings-head { align-items: center; border-top: var(--cb-divider-width) solid var(--cb-divider); line-height: calc(var(--u) * 4); white-space: nowrap; }
.delve-cablebox-keybindings-head > :first-child, .delve-cablebox-keybindings-row > :first-child { padding-left: var(--cb-text-left); }
.delve-cablebox-keybindings-head > :not(:first-child) { text-align: center; border-left: var(--cb-tick-width) solid; }
.delve-cablebox-keybindings-rows { display: grid; grid-template-rows: repeat(${ROWS}, minmax(0, 1fr)); min-height: 0; }
.delve-cablebox-keybindings-row > span {
  display: flex; align-items: center; min-width: 0; white-space: nowrap; overflow: hidden;
  background: var(--cb-program); border-bottom: var(--cb-line-width) solid var(--cb-line);
}
.delve-cablebox-keybindings-row > .delve-cablebox-keybindings-key { justify-content: center; border-left: var(--cb-line-width) solid var(--cb-line); }
.delve-cablebox-keybindings-row > .delve-cablebox-keybindings-key--on { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
${cableButtonStripCss()}
`;
    const RESET_PATH = 'M12 3.5a8.5 8.5 0 1 1-8.3 10.4l2.9-.7A5.5 5.5 0 1 0 8 8.2l2.6 2.6H2.5V2.7l3.4 3.4A8.5 8.5 0 0 1 12 3.5z';
    const BUTTONS = {
      back: { icon: cableBackPath(), label: 'Go back to the previous screen', press: () => close() },
      nextPage: { icon: 'M2 7.5h20L12 17.5z', label: 'Next page', press: () => rows.turnPage(1) },
      previousPage: { icon: 'M2 16.5h20L12 6.5z', label: 'Previous page', press: () => rows.turnPage(-1) },
      reset: { icon: RESET_PATH, label: 'Reset every key', press: () => { keys.reset(); message = 'Every key is back to its default.'; } },
    };
    const buttonNames = Object.keys(BUTTONS);

    const node = (tag, className, ...content) => {
      const element = document.createElement(tag);
      element.className = className;
      element.append(...content);
      return element;
    };

    let screen = null, parts = null, refreshTimer = 0;
    function ensureScreen() {
      if (screen || !document.body) return screen;
      const style = document.createElement('style');
      style.textContent = KEYBINDINGS_CSS;
      root.appendChild(style);
      parts = {
        clock: node('span', 'delve-cablebox-keybindings-clock'),
        action: node('div', 'delve-cablebox-keybindings-action'),
        text: node('div', 'delve-cablebox-keybindings-text'),
        group: node('span', 'delve-cablebox-keybindings-group'),
        rows: node('div', 'delve-cablebox-keybindings-rows'),
        buttons: node('div', 'delve-cablebox-program-buttons'),
        label: node('div', 'delve-cablebox-program-label'),
        more: node('div', 'delve-cablebox-program-more'),
      };
      const logo = node('img', 'delve-cablebox-keybindings-logo');
      logo.src = LOGO_URL;
      logo.alt = '';
      const bar = node('div', 'delve-cablebox-keybindings-bar', node('span', 'delve-cablebox-keybindings-name', 'Spelunkr'), parts.clock, logo);
      const info = node('div', 'delve-cablebox-keybindings-info', parts.action, parts.text);
      const head = node('div', 'delve-cablebox-keybindings-head', parts.group, ...SLOTS.map(slot => node('span', '', slot)));
      screen = node('div', 'delve-cablebox-keybindings', node('div', 'delve-cablebox-keybindings-panel', bar, info), head, parts.rows,
        node('div', 'delve-cablebox-program-actions', parts.buttons, parts.label, parts.more));
      screen.hidden = true;
      return screen;
    }

    let rows = null, slot = 0, button = 'back', capturing = false, message = '';
    const selectedAction = () => keys.actions[rows.selected()];

    function point(index, slotIndex) {
      rows.select(index);
      slot = slotIndex;
      message = '';
      render();
    }
    function actionRow(action, rowIndex, isHighlighted) {
      const cells = keys.keysOf(action.id).map((key, index) => {
        const isOn = isHighlighted && index === slot;
        const cell = node('span', 'delve-cablebox-keybindings-key' + (isOn ? ' delve-cablebox-keybindings-key--on' : ''),
          isOn && capturing ? 'Press a key' : key ? cableKeyLabel(key) : 'None');
        return cableMouseTarget(cell, { point: () => point(rowIndex, index), highlightsFirst: true });
      });
      return node('div', 'delve-cablebox-keybindings-row', node('span', '', action.name), ...cells);
    }
    function helpText() {
      if (capturing) return [message, message ? 'Press another key, or Esc to cancel.' : 'Press the new key, or Esc to cancel.'].filter(Boolean).join(' ');
      if (message) return message;
      return rows.isInRows() ? 'Press ' + keys.label('select') + ' to change this key, or Delete to clear it.' : '';
    }
    function render() {
      if (!isOpen()) return;
      const inRows = rows.isInRows(), start = rows.pageStart();
      parts.clock.textContent = cableTimeNow();
      parts.action.textContent = inRows ? selectedAction().name + ': ' + SLOTS[slot] : 'Keybindings';
      parts.text.textContent = helpText();
      parts.group.textContent = selectedAction().group;
      parts.rows.replaceChildren(...keys.actions.slice(start, start + ROWS)
        .map((action, offset) => actionRow(action, start + offset, inRows && start + offset === rows.selected())));
      parts.buttons.replaceChildren(...buttonNames.map(name => cableMouseTarget(node('div',
        'delve-cablebox-program-button' + (!inRows && name === button ? ' delve-cablebox-program-button--on' : ''), cablePathIcon(BUTTONS[name].icon)),
        { point: () => { rows.leaveRows(); button = name; render(); } })));
      parts.label.textContent = inRows ? '' : BUTTONS[button].label;
      parts.more.replaceChildren(...(rows.hasMore() ? [cableMoreIcon()] : []));
    }

    function open() {
      if (!ensureScreen()) return;
      document.body.appendChild(screen);   // over the Main Menu
      screen.hidden = false;
      rows = createCablePagedRows({ rowsPerPage: ROWS, count: () => keys.actions.length });
      slot = 0;
      message = '';
      render();
      clearInterval(refreshTimer);
      refreshTimer = setInterval(render, REFRESH_MS);
    }
    function close() {
      clearInterval(refreshTimer);
      capturing = false;
      if (screen) screen.hidden = true;
    }
    const isOpen = () => !!screen && !screen.hidden;
    const isCapturing = () => capturing;

    // The key pressed as the new one.
    function capture(event) {
      if (MODIFIERS.includes(event.key)) return;
      message = '';
      if (event.key === 'Escape') capturing = false;
      else {
        message = keys.assign(selectedAction().id, slot, cablePressedKey(event));
        capturing = !!message;
      }
      render();
    }
    // A key while the page is open.
    function key(name) {
      const isAcross = name === 'ArrowLeft' || name === 'ArrowRight', direction = name === 'ArrowRight' ? 1 : -1;
      if (name === 'Escape') { close(); return; }
      message = '';
      if (name in rows.moves) {
        const wasInRows = rows.isInRows();
        rows.moves[name]();
        if (wasInRows && !rows.isInRows()) button = 'nextPage';
      } else if (isAcross && rows.isInRows()) slot = name === 'ArrowRight' ? 1 : 0;
      else if (isAcross) button = buttonNames[buttonNames.indexOf(button) + direction] || button;
      else if (name === 'Enter' && !rows.isInRows()) BUTTONS[button].press();
      else if (name === 'Enter') capturing = true;
      else if (name === 'Delete' && rows.isInRows()) message = keys.clear(selectedAction().id, slot);
      render();
    }
    return { open, close, isOpen, isCapturing, hasPages: () => rows.hasPages(), capture, key };
  }
