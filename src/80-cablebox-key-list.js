  // ---------------------------------------------------------------------------
  // Cable box key list: a box over any screen that lists the keys that work there, as they are set now.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  // Each screen's lines: what a key does, then a key action's id (78) or, for a key that never changes, { always: its label }.
  function cableScreenKeys() {
    const ESC = { always: 'Esc' }, DIGITS = { always: '0 to 9' };
    const VOLUME = [['Volume up', 'volumeUp'], ['Volume down', 'volumeDown'], ['Mute', 'mute']];
    const QUICK_MENU = ['Quick menu', 'quickMenu'];
    const PAGES = [['Previous page', 'previousPage'], ['Next page', 'nextPage']];
    const BUTTONS = [['Previous button', 'left'], ['Next button', 'right'], ['Press the button', 'select']];
    const GO_BACK = [['Go back', ESC], QUICK_MENU, ...VOLUME];
    const guideKeys = [['Previous channel', 'up'], ['Next channel', 'down'], ['Earlier / channel', 'left'], ['Later', 'right'], ...PAGES,
      ['Jump to a channel', DIGITS], ['Watch', 'select'], ['Information', 'info']];
    return {
      watching: { name: 'Watching', lines: [['Channel up', 'channelUp'], ['Channel down', 'channelDown'], ['Type a channel', DIGITS], ['Mini-guide', 'miniGuide'],
        ['Guide', 'guide'], ['Banner', 'banner'], ['Close the banner', ESC], ['Next favorite', 'nextFavorite'], ['Last channel', 'lastChannel'], ['Pause / play', 'pause'], ['Back 15 seconds', 'rewind'],
        ['Forward 15 seconds', 'forward'], ['Go to start', 'start'], ['Go to live', 'live'], ['Hold level', 'holdLevel'], ['Subtitles', 'subtitles'], ['Send reactions', 'react'], QUICK_MENU, ...VOLUME] },
      guide: { name: 'Guide', lines: [...guideKeys, ['Favorites / all', 'favorites'], ['Close', ESC], QUICK_MENU, ...VOLUME] },
      miniGuide: { name: 'Mini-Guide', lines: [...guideKeys, ['Full guide', 'guide'], ['Close', ESC], QUICK_MENU, ...VOLUME] },
      reactions: { name: 'Reactions', lines: [['Previous reaction', 'left'], ['Next reaction', 'right'], ['Send', 'select'], ['Close', ESC], QUICK_MENU, ...VOLUME] },
      quickMenu: { name: 'Quick Menu', lines: [...BUTTONS, ['Close', ESC], ...VOLUME] },
      menu: { name: 'Menu', lines: [['Button above', 'up'], ['Button below', 'down'], ...BUTTONS, ...GO_BACK] },
      settings: { name: 'Setup', lines: [['Previous setting', 'up'], ['Next setting', 'down'], ['Previous value', 'left'], ['Next value', 'right'], ...GO_BACK] },
      settingsWithButton: { name: 'Setup', lines: [['Previous setting', 'up'], ['Next setting', 'down'], ['Previous value', 'left'], ['Next value', 'right'],
        ['Press the button', 'select'], ...GO_BACK] },
      program: { name: 'Information', lines: [...BUTTONS, ...GO_BACK] },
      marathon: { name: 'Marathon', lines: [['Previous program', 'up'], ['Next program', 'down'], ...BUTTONS.slice(0, 2), ...PAGES, ['Open / press', 'select'], ...GO_BACK] },
      series: { name: 'Series Information', lines: [['Previous episode', 'up'], ['Next episode', 'down'], ...BUTTONS.slice(0, 2), ...PAGES, ['Open / press', 'select'], ...GO_BACK] },
      airtimes: { name: 'Other Airtimes', lines: [['Previous showing', 'up'], ['Next showing', 'down'], ...BUTTONS.slice(0, 2), ...PAGES, ['Open / press', 'select'], ...GO_BACK] },
      channelList: { name: 'TV Listings By Channel', lines: [['Previous program', 'up'], ['Next program', 'down'], ['Previous channel', 'left'], ['Next channel', 'right'],
        ...PAGES, ['Jump to a channel', DIGITS], ['Open the program', 'select'], ...GO_BACK] },
      favoritesSetup: { name: 'Favorite Lists Setup', lines: [['Previous channel', 'up'], ['Next channel', 'down'], ['Previous sort / button', 'left'], ['Next sort / button', 'right'],
        ...PAGES, ['Jump to a channel', DIGITS], ['Add or remove / press', 'select'], ...GO_BACK] },
      keybindings: { name: 'Keybindings Page', lines: [['Previous action', 'up'], ['Next action', 'down'], ['Primary / previous', 'left'], ['Secondary / next', 'right'],
        ...PAGES, ['Change / press', 'select'], ['Clear the key', { always: 'Delete' }], ...GO_BACK] },
      titleSearch: { name: 'Title Search', lines: [['Up / text box', 'up'], ['Down', 'down'], ['Left', 'left'], ['Right / results', 'right'], ...PAGES,
        ['Press / open', 'select'], ['Delete a character', { always: 'Backspace' }], ['Go back', ESC], QUICK_MENU] },
    };
  }
  function startCableKeyList({ keys, currentScreen }) {
    const KEY_LIST_CSS = `
.delve-cablebox-key-list {
  --u: var(--cb-u);
  position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%); z-index: 2147483647; visibility: visible !important;
  box-sizing: border-box; width: min(var(--cb-width) - var(--u) * 6, var(--u) * 126); padding: calc(var(--u) * 2.4) calc(var(--u) * 3);
  color: var(--cb-text); font: var(--cb-weight) calc(var(--u) * 3.2) / 1.2 var(--cb-font); text-align: left;
  background: linear-gradient(var(--cb-info-light), var(--cb-info-dark)); border: calc(var(--u) * 0.5) solid var(--cb-line);
}
.delve-cablebox-key-list[hidden] { display: none; }
.delve-cablebox-key-list-name { font-size: var(--cb-size-text); color: var(--cb-highlight); text-align: center; }
.delve-cablebox-key-list-lines { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); column-gap: calc(var(--u) * 5); margin: calc(var(--u) * 1.6) 0; }
.delve-cablebox-key-list-line {
  display: flex; justify-content: space-between; gap: calc(var(--u) * 2); padding: calc(var(--u) * 0.6) 0; white-space: nowrap;
  border-bottom: calc(var(--u) * 0.15) solid color-mix(in srgb, var(--cb-line), transparent 60%);
}
.delve-cablebox-key-list-close { font-size: var(--cb-size-hint); text-align: center; }
`;
    const node = (className, ...content) => {
      const element = document.createElement('div');
      element.className = className;
      element.append(...content);
      return element;
    };
    let box = null;
    const isOpen = () => !!box && !box.hidden;
    const labels = key => (key.always ? key.always : keys.keysOf(key).filter(Boolean).map(cableKeyLabel).join(' or '));

    function open() {
      if (!box) {
        const style = document.createElement('style');
        style.textContent = KEY_LIST_CSS;
        root.appendChild(style);
        box = node('delve-cablebox-key-list');
        document.body.appendChild(box);
      }
      const { name, lines } = cableScreenKeys()[currentScreen()];
      const shown = lines.filter(([, key]) => labels(key));
      const list = node('delve-cablebox-key-list-lines', ...shown.map(([does, key]) => node('delve-cablebox-key-list-line', node('', does), node('', labels(key)))));
      list.style.gridTemplateRows = 'repeat(' + Math.ceil(shown.length / 2) + ', auto)';
      box.replaceChildren(node('delve-cablebox-key-list-name', name + ' Keys'), list, node('delve-cablebox-key-list-close', keys.label('showKeys') + ' or Esc - Close'));
      box.hidden = false;
    }
    function close() {
      if (box) box.hidden = true;
    }
    return { open, close, isOpen };
  }
