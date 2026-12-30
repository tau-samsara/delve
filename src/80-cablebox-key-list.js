  // ---------------------------------------------------------------------------
  // Cable box key list: a box over any screen that lists the keys that work there, as they are set now, or the gamepad's buttons after a gamepad press.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  // Each screen's lines: what a key does, then a key action's id (78) or, for a key that never changes, { always: its label },
  // then the mouse button that does the same (97).
  function cableScreenKeys({ menuHasPages, isOnMainMenu, isGamepadInUse }) {
    const ESC = { always: 'Esc' }, DIGITS = { always: '0 to 9' };
    const VOLUME = [['Volume up', 'volumeUp'], ['Volume down', 'volumeDown'], ['Mute', 'mute']];
    const QUICK_MENU = ['Quick menu', 'quickMenu'], CLOSE = ['Close', ESC, 'right'];
    const PAGES = [['Previous page', 'previousPage', 'wheel'], ['Next page', 'nextPage', 'wheel']];
    const DAYS = [['A day earlier', 'previousDay'], ['A day later', 'nextDay']];
    const MENU_PAGES = menuHasPages ? PAGES : [];
    const BUTTONS = [['Previous button', 'left'], ['Next button', 'right'], ['Press the button', 'select', 'left']];
    const GO_BACK = [['Go back', ESC, 'right'], QUICK_MENU, ...VOLUME];
    const guideMoves = [['Previous channel', 'up'], ['Next channel', 'down'], ['Earlier / channel', 'left'], ['Later', 'right'], ...PAGES,
      ['Jump to a channel', DIGITS]];
    return {
      watching: { name: 'Watching', lines: [['Channel up', 'channelUp', 'wheel'], ['Channel down', 'channelDown', 'wheel'], ['Type a channel', DIGITS], ['Hide banner / mini-guide', 'miniGuide'],
        ['Guide', 'guide'], ['Banner / information', 'banner', 'middle'], ['Close the banner', ESC, 'right'], ['Next favorite', 'nextFavorite'], ['Last channel', 'lastChannel'], ['Pause / play', 'pause'], ['Back 15 seconds', 'rewind'],
        ['Forward 15 seconds', 'forward'], ['Go to start', 'start'], ['Go to live', 'live'], ['Hold level', 'holdLevel'], ['Subtitles', 'subtitles'], ['Send reactions', 'react'], ['Quick menu', 'quickMenu', 'left'], ...VOLUME] },
      guide: { name: 'Guide', lines: [...guideMoves, ...DAYS, ['Watch', 'select', 'left'], ['Information', 'info', 'middle'], ['Favorites / all', 'favorites'], ['Listings by channel', 'guide'], CLOSE, QUICK_MENU, ...VOLUME] },
      miniGuide: { name: 'Mini-Guide', lines: [...guideMoves, [isGamepadInUse ? 'Watch' : 'Open the program', 'select', 'left'], ['Information', 'info', 'middle'], ['Favorites / all', 'favorites'], ['Full guide', 'guide'], CLOSE, QUICK_MENU, ...VOLUME] },
      infoPanel: { name: 'Information', lines: [...BUTTONS, ['Channel up', 'channelUp', 'wheel'], ['Channel down', 'channelDown', 'wheel'], ['Close the panel', 'banner', 'middle'], CLOSE, QUICK_MENU, ...VOLUME] },
      reactions: { name: 'Reactions', lines: [['Previous reaction', 'left'], ['Next reaction', 'right'], ['Send', 'select', 'left'], CLOSE, QUICK_MENU, ...VOLUME] },
      quickMenu: { name: 'Quick Menu', lines: [...BUTTONS, ['Main Menu', 'quickMenu'], CLOSE, ...VOLUME] },
      menu: { name: 'Menu', lines: [['Button above', 'up'], ['Button below', 'down'], ...BUTTONS, ...MENU_PAGES, ...(isOnMainMenu ? [CLOSE, ['Close the menu', 'quickMenu'], ...VOLUME] : GO_BACK)] },
      settings: { name: 'Setup', lines: [['Previous setting', 'up'], ['Next setting', 'down'], ['Previous value', 'left', 'left'], ['Next value', 'right', 'left'], ...MENU_PAGES, ...GO_BACK] },
      settingsWithButton: { name: 'Setup', lines: [['Previous setting', 'up'], ['Next setting', 'down'], ['Previous value', 'left', 'left'], ['Next value', 'right', 'left'],
        ['Press the button', 'select', 'left'], ...MENU_PAGES, ...GO_BACK] },
      program: { name: 'Information', lines: [...BUTTONS, ...GO_BACK] },
      marathon: { name: 'Marathon', lines: [['Previous program', 'up'], ['Next program', 'down'], ...BUTTONS.slice(0, 2), ...PAGES, ['Open / press', 'select', 'left'], ['Information', 'info'], ...GO_BACK] },
      series: { name: 'Series Information', lines: [['Previous episode', 'up'], ['Next episode', 'down'], ...PAGES, ['Open the episode', 'select', 'left'], ['Information', 'info'], ...GO_BACK] },
      airtimes: { name: 'Other Airtimes', lines: [['Previous showing', 'up'], ['Next showing', 'down'], ...PAGES, ['Open the showing', 'select', 'left'], ['Information', 'info'], ...GO_BACK] },
      movieGenres: { name: 'Movies', lines: [['Previous category', 'up'], ['Next category', 'down'], ...PAGES, ['Open the category', 'select', 'left'], ...GO_BACK] },
      movies: { name: 'Movies', lines: [['Previous movie', 'up'], ['Next movie', 'down'], ...PAGES, ['Open the movie', 'select', 'left'], ['Information', 'info'], ...GO_BACK] },
      channelList: { name: 'TV Listings By Channel', lines: [['Previous program', 'up'], ['Next program', 'down'], ['Previous channel', 'left', 'left'], ['Next channel', 'right', 'left'],
        ...PAGES, ...DAYS, ['Jump to a channel', DIGITS], ['Open the program', 'select', 'left'], ['Information', 'info'], ['Grid guide', 'guide'], ...GO_BACK] },
      whatsNew: { name: 'What\'s New?', lines: [['Previous program', 'up'], ['Next program', 'down'], ['Previous channel', 'left', 'left'], ['Next channel', 'right', 'left'],
        ...PAGES, ['Open the program', 'select', 'left'], ['Information', 'info'], ...GO_BACK] },
      favoriteListsSetup: { name: 'Favorite Lists Setup', lines: [['Previous list', 'up'], ['Next list / buttons', 'down'], ...BUTTONS.slice(0, 2), ['Open / press', 'select', 'left'], ...GO_BACK] },
      favoriteList: { name: 'Favorite List', lines: [...BUTTONS, ...GO_BACK] },
      nameList: { name: 'Rename', lines: [['Up / text box', 'up'], ['Down', 'down'], ['Left', 'left'], ['Right', 'right'], ['Press', 'select', 'left'],
        ['Save while typing', { always: 'Enter' }], ['Delete a character', { always: 'Backspace' }], ['Go back', ESC, 'right'], QUICK_MENU] },
      deleteList: { name: 'Delete a List', lines: [['Previous choice', 'up'], ['Next choice', 'down'], ['Choose', 'select', 'left'], ['Go back', ESC, 'right'], QUICK_MENU, ...VOLUME] },
      factoryReset: { name: 'Factory Reset', lines: [['Previous choice', 'up'], ['Next choice', 'down'], ['Choose', 'select', 'left'], ['Go back', ESC, 'right'], QUICK_MENU, ...VOLUME] },
      savedSearches: { name: 'Saved Search', lines: [['Previous search', 'up'], ['Next search / buttons', 'down'], ['Previous button', 'left'], ['Buttons / next button', 'right'], ...PAGES, ['Open / press', 'select', 'left'], ...GO_BACK] },
      messages: { name: 'Messages', lines: [['Previous message', 'up'], ['Next message', 'down'], ...PAGES, ['Open the message', 'select', 'left'], ...GO_BACK] },
      message: { name: 'Message', lines: [['Scroll up', 'up'], ['Scroll down', 'down'], ...PAGES, ...GO_BACK] },
      favoritesSetup: { name: 'Channel Selector', lines: [['Previous channel', 'up'], ['Next channel', 'down'], ['Previous sort', 'left', 'left'], ['Next sort', 'right', 'left'],
        ...PAGES, ['Jump to a channel', DIGITS], ['Add or remove', 'select', 'left'], ...GO_BACK] },
      keybindings: { name: 'Keybindings Page', lines: [['Previous action', 'up'], ['Next action', 'down'], ['Primary / previous', 'left'], ['Secondary / next', 'right'],
        ...PAGES, ['Change / press', 'select', 'left'], ['Clear the key', { always: 'Delete' }], ...GO_BACK] },
      titleSearch: { name: 'Title Search', lines: [['Up / text box', 'up'], ['Down', 'down'], ['Left', 'left'], ['Right / results', 'right'], ...PAGES,
        ['Press / open', 'select', 'left'], ['Information', 'info'], ['Delete a character', { always: 'Backspace' }], ['Go back', ESC, 'right'], QUICK_MENU] },
      actorSearch: { name: 'Actor/Director Search', lines: [['Up / text box', 'up'], ['Down', 'down'], ['Left', 'left'], ['Right / names', 'right'], ...PAGES, ['Press / open', 'select', 'left'],
        ['Names while typing', { always: 'Enter' }], ['Delete a character', { always: 'Backspace' }], ['Go back', ESC, 'right'], QUICK_MENU] },
      actorResults: { name: 'Actor/Director Search', lines: [['Previous result / button', 'up'], ['Next result / button', 'down'], ['Buttons', 'left'], ['Results', 'right'], ...PAGES,
        ['Open / press', 'select', 'left'], ['Information', 'info'], ...GO_BACK] },
      keywordSearch: { name: 'Keyword Search', lines: [['Up / text box', 'up'], ['Down', 'down'], ['Left', 'left'], ['Right / Search Now', 'right'], ['Press', 'select', 'left'],
        ['Search while typing', { always: 'Enter' }], ['Delete a character', { always: 'Backspace' }], ['Go back', ESC, 'right'], QUICK_MENU] },
      keywordResults: { name: 'Keyword Search', lines: [['Previous result / button', 'up'], ['Next result / button', 'down'], ['Buttons', 'left'], ['Results', 'right'], ...PAGES,
        ['Open / press', 'select', 'left'], ['Information', 'info'], ...GO_BACK] },
    };
  }
  function startCableKeyList({ keys, mouseInput, gamepad, currentScreen, mainMenu, playbackLock }) {
    const KEY_LIST_CSS = `
.delve-cablebox-key-list {
  --u: var(--cb-u);
  position: fixed; top: var(--cb-center-y); left: var(--cb-center-x); transform: translate(-50%, -50%); z-index: 2147483647; visibility: visible !important;
  box-sizing: border-box; width: min(var(--cb-width) - var(--u) * 6, var(--u) * 126); padding: calc(var(--u) * 2.4) calc(var(--u) * 3);
  color: var(--cb-text); font: var(--cb-weight) calc(var(--u) * 3.2) / 1.2 var(--cb-font); text-align: left;
  background: linear-gradient(var(--cb-info-light), var(--cb-info-dark)); border: calc(var(--u) * 0.5) solid var(--cb-line);
}
.delve-cablebox-key-list[hidden] { display: none; }
.delve-cablebox-key-list-name { font-size: var(--cb-size-text); color: var(--cb-highlight); text-align: center; }
.delve-cablebox-key-list-lines { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); column-gap: calc(var(--u) * 4); margin: calc(var(--u) * 1.6) 0; }
.delve-cablebox-key-list-line {
  display: flex; justify-content: space-between; gap: calc(var(--u) * 1); padding: calc(var(--u) * 0.6) 0; white-space: nowrap;
  border-bottom: calc(var(--u) * 0.15) solid color-mix(in srgb, var(--cb-line), transparent 60%);
}
.delve-cablebox-key-list-keys { display: inline-flex; align-items: center; gap: calc(var(--u) * 0.5); }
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
    const keyboardLabels = key => (key.always ? key.always : keys.keysOf(key).filter(Boolean).map(cableKeyLabel).join(' or '));
    const labels = key => (gamepad.isInUse() ? cableGamepadLabel(key) : keyboardLabels(key));

    function open() {
      if (!box) {
        const style = document.createElement('style');
        style.textContent = KEY_LIST_CSS;
        root.appendChild(style);
        box = node('delve-cablebox-key-list');
        document.body.appendChild(box);
      }
      const { name, lines } = cableScreenKeys({ menuHasPages: mainMenu.hasPages(), isOnMainMenu: mainMenu.isOnFirstPage(), isGamepadInUse: gamepad.isInUse() })[currentScreen()];
      const mouseIcons = button => (button && mouseInput.isOn() && !gamepad.isInUse() ? [cableMouseIcon(button)] : []);
      const shown = lines.filter(([, key, mouseButton]) => !playbackLock.isBlocked(key) && (labels(key) || mouseIcons(mouseButton).length));
      const list = node('delve-cablebox-key-list-lines', ...shown.map(([does, key, mouseButton]) =>
        node('delve-cablebox-key-list-line', node('', playbackLock.isLocked() && key === 'pause' ? 'Play' : does), node('delve-cablebox-key-list-keys', labels(key), ...mouseIcons(mouseButton)))));
      list.style.gridTemplateRows = 'repeat(' + Math.ceil(shown.length / 2) + ', auto)';
      const closeKeys = gamepad.isInUse() ? cableGamepadLabel('showKeys') + ' or ' + cableGamepadLabel({ always: 'Esc' }) : keys.label('showKeys') + ' or Esc';
      box.replaceChildren(node('delve-cablebox-key-list-name', name + ' Keys'), list, node('delve-cablebox-key-list-close', node('delve-cablebox-key-list-keys', closeKeys, ...mouseIcons('right')), ' - Close'));
      box.hidden = false;
    }
    function close() {
      if (box) box.hidden = true;
    }
    return { open, close, isOpen, render: () => { if (isOpen()) open(); } };
  }
