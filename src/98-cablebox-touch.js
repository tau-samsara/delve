  // ---------------------------------------------------------------------------
  // Cable box touch: on a device used by finger, a bar of five buttons that change with the screen, in place of the key line;
  // taps, where the first on a program only highlights it; and a sideways swipe in the guide. In portrait the bar is a row at
  // the bottom; in landscape a column at the right, which goes away while watching until the picture is tapped.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function cableTouchCss() {
    const TOUCH = 'html.delve-cablebox.delve-cablebox-touch';
    return `
.delve-cablebox-touch-bar { display: none; z-index: 2147483646; }
${TOUCH} { --cb-window-height: 100dvh; -webkit-text-size-adjust: 100%; }
${TOUCH}, ${TOUCH} * { touch-action: pinch-zoom; -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; }
${TOUCH} .delve-cablebox-touch-bar {
  position: fixed; right: 0; bottom: 0; visibility: visible !important; box-sizing: border-box; display: grid; gap: 6px; padding: 6px;
  background: linear-gradient(var(--cb-hints-top), var(--cb-hints-bottom)); color: var(--cb-text); font: var(--cb-weight) 13px / 1.1 var(--cb-font); text-align: center;
}
.delve-cablebox-touch-button {
  display: flex; align-items: center; justify-content: center; min-width: 0; background: var(--cb-button);
  border: 1px solid var(--cb-line); border-radius: 10px;
}
.delve-cablebox-touch-button--none { visibility: hidden; }
@media (orientation: portrait) {
  ${TOUCH} { --cb-touch-bar-size: calc(60px + env(safe-area-inset-bottom, 0px)); --cb-room-height: calc(var(--cb-window-height) - var(--cb-touch-bar-size)); }
  ${TOUCH} .delve-cablebox-touch-bar { left: 0; height: var(--cb-touch-bar-size); padding-bottom: calc(6px + env(safe-area-inset-bottom, 0px)); grid-template-columns: repeat(5, minmax(0, 1fr)); }
}
@media (orientation: landscape) {
  ${TOUCH} { --cb-touch-bar-size: calc(72px + env(safe-area-inset-right, 0px)); }
  ${TOUCH}:not(.delve-cablebox-touch-over-picture) { --cb-room-width: calc(100vw - var(--cb-touch-bar-size)); }
  ${TOUCH} .delve-cablebox-touch-bar { top: 0; width: var(--cb-touch-bar-size); padding-right: calc(6px + env(safe-area-inset-right, 0px)); grid-template-rows: repeat(5, minmax(0, 1fr)); }
  ${TOUCH}.delve-cablebox-touch-away .delve-cablebox-touch-bar { display: none; }
  ${TOUCH}.delve-cablebox-touch-over-picture:not(.delve-cablebox-touch-away) :is(.delve-cablebox-banner, .delve-cablebox-quick) { right: max(var(--cb-right), var(--cb-touch-bar-size)); }
  ${TOUCH}.delve-cablebox-touch-over-picture:not(.delve-cablebox-touch-away) .delve-cablebox-volume--muted { right: calc(max(var(--cb-right), var(--cb-touch-bar-size)) + var(--cb-u) * 3); }
}
/* The bar stands in for the key line, and its page buttons for the arrow under a list. */
${TOUCH} :is(.delve-cablebox-key-line, .delve-cablebox-search-more, .delve-cablebox-list-foot, .delve-cablebox-banner-keys) { display: none; }
${TOUCH} .delve-cablebox-banner-body { padding-bottom: calc(var(--cb-u) * 2); }
${TOUCH} .delve-cablebox-guide-box { grid-template-rows: var(--cb-header-height) 5.7% 1fr; }
${TOUCH} .delve-cablebox-main { grid-template-rows: var(--cb-header-height) 1fr; }
${TOUCH} .delve-cablebox-search { grid-template-rows: 19.35% 17.65% 6.5% minmax(0, 1fr); }
${TOUCH} :is(.delve-cablebox-list, .delve-cablebox-favorites, .delve-cablebox-airtimes) { grid-template-rows: var(--cb-header-height) 6.5% minmax(0, 1fr); }
${TOUCH} .delve-cablebox-program.delve-cablebox-program--series { grid-template-rows: var(--cb-header-height) minmax(0, 1fr); }
/* Room for a finger; in portrait there is height to spare. */
${TOUCH} .delve-cablebox-main-setting > span:not(:first-child) { padding: 0 calc(var(--cb-u) * 2.5); }
${TOUCH} .delve-cablebox-reminder-arrow { padding: calc(var(--cb-u) * 1.5) calc(var(--cb-u) * 2.5); }
@media (orientation: portrait) {
  ${TOUCH} :is(.delve-cablebox-main-button, .delve-cablebox-keyword-button) { padding-block: calc(var(--cb-u) * 3.4); }
  ${TOUCH} .delve-cablebox-reminder-button { padding-block: calc(var(--cb-u) * 3.4); }
  ${TOUCH} .delve-cablebox-main-more { padding-block: calc(var(--cb-u) * 3); }
  ${TOUCH} :is(.delve-cablebox-program-button, .delve-cablebox-quick-button) { width: calc(var(--cb-u) * 15); height: calc(var(--cb-u) * 14.5); }
  ${TOUCH} .delve-cablebox-quick-buttons { gap: calc(var(--cb-u) * 1); }
  ${TOUCH} .delve-cablebox-quick { grid-template-rows: calc(var(--cb-u) * 6.9) calc(var(--cb-u) * 31.5); }
  ${TOUCH} .delve-cablebox-search { --search-columns: 3% 52% 1fr; }
  /* Its long heading only fits between the name and the clock without the icon. */
  ${TOUCH} .delve-cablebox-actor .delve-cablebox-search-heading { left: 53.5%; }
  ${TOUCH} .delve-cablebox-actor .delve-cablebox-search-heading > svg { display: none; }
}
`;
  }
  function cableUsedByFinger() {
    return window.matchMedia('(hover: none) and (pointer: coarse)');
  }
  function startCableTouchBar({ currentScreen, isOverPicture, hasPages, actions }) {
    const REFRESH_MS = 250, SHOWN_MS = 5000;
    const LABELS = { back: 'Back', menu: 'Menu', guide: 'Guide', info: 'Info', channelDown: 'Ch \u2212', channelUp: 'Ch +', previousPage: 'Page \u25b2', nextPage: 'Page \u25bc' };
    const PAGES = ['previousPage', 'nextPage'];
    const LIST = ['back', 'menu', 'info', ...PAGES], MENU = ['back', 'menu', 'guide', ...PAGES];
    const WATCHING = ['menu', 'guide', 'info', 'channelDown', 'channelUp'];
    const SCREENS = {
      watching: WATCHING, infoPanel: WATCHING,
      guide: LIST, channelList: LIST, whatsNew: LIST, titleSearch: LIST, keywordSearch: MENU, keywordResults: LIST, actorSearch: MENU, actorResults: LIST, airtimes: LIST, movies: LIST, movieGenres: MENU, series: LIST, marathon: LIST,
      menu: MENU, settings: MENU, settingsWithButton: MENU, favoritesSetup: MENU, favoriteListsSetup: MENU, favoriteList: MENU, savedSearches: MENU, messages: MENU, message: MENU, keybindings: MENU, program: MENU,
    };
    const PLACES = 5;
    const usedByFinger = cableUsedByFinger();
    let bar = null, drawn = '', shownUntil = Date.now() + SHOWN_MS;

    const isOn = () => usedByFinger.matches;
    const keepShown = () => { shownUntil = Date.now() + SHOWN_MS; };
    function buttonNames() {
      const names = SCREENS[currentScreen()] || ['back'];
      const shown = hasPages() ? names : names.filter(name => !PAGES.includes(name));
      return Array.from({ length: PLACES }, (_, place) => shown[place] || '');
    }
    function ensureBar() {
      if (bar || !document.body) return bar;
      const style = document.createElement('style');
      style.textContent = cableTouchCss();
      root.appendChild(style);
      bar = document.createElement('div');
      bar.className = 'delve-cablebox-touch-bar';
      document.body.appendChild(bar);
      return bar;
    }
    function drawButton(name) {
      const button = document.createElement('div');
      button.className = 'delve-cablebox-touch-button' + (name ? '' : ' delve-cablebox-touch-button--none');
      button.textContent = LABELS[name] || '';
      button.dataset.action = name;
      return button;
    }
    function refresh() {
      if (!ensureBar()) return;
      root.classList.toggle('delve-cablebox-touch', isOn());
      root.classList.toggle('delve-cablebox-touch-over-picture', isOverPicture());
      root.classList.toggle('delve-cablebox-touch-away', currentScreen() === 'watching' && Date.now() > shownUntil);
      const names = buttonNames();
      if (names.join() === drawn) return;
      drawn = names.join();
      bar.replaceChildren(...names.map(drawButton));
    }
    // True when the tap was on the bar.
    function press(pressed) {
      if (!bar || !bar.contains(pressed)) return false;
      const button = pressed.closest('.delve-cablebox-touch-button');
      const action = button && actions[button.dataset.action];
      if (action) action();
      return true;
    }
    let refreshTimer = 0;
    function refreshWhileOn() {
      clearInterval(refreshTimer);
      refreshTimer = isOn() ? setInterval(refresh, REFRESH_MS) : 0;
      refresh();
    }
    refreshWhileOn();
    usedByFinger.addEventListener('change', refreshWhileOn);
    return { isOn, keepShown, refresh, press };
  }
  // Taps come from touchend: iPhones send no mouse events for elements without a click listener of their own.
  function createCableTouchInput({ tap, swipeSideways }) {
    const TAP_PX = 12, SWIPE_PX = 50;
    let start = null;
    // True when the event is used up. A tap that woke the box does nothing more.
    function take(event, isWaking) {
      if (event.type === 'contextmenu') {   // a long press
        event.preventDefault();
        return true;
      }
      if (event.type === 'touchstart') {
        start = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
        return true;
      }
      if (event.type !== 'touchend') return false;
      event.preventDefault();   // no mouse events after it
      if (!start || isWaking) return true;
      const { clientX, clientY } = event.changedTouches[0];
      const across = clientX - start.x, down = clientY - start.y;
      start = null;
      if (Math.hypot(across, down) <= TAP_PX) tap(document.elementFromPoint(clientX, clientY) || event.target);   // the touched element may have been redrawn
      else if (Math.abs(across) >= SWIPE_PX && Math.abs(across) > Math.abs(down) * 1.5) swipeSideways(across < 0 ? 1 : -1);
      return true;
    }
    return { take };
  }
