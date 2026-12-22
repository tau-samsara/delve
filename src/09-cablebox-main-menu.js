  // ---------------------------------------------------------------------------
  // Cable box Main Menu (from the quick menu) and its Setup page: the guide's top bar and picture, a panel naming the
  // highlighted button, and a grid of pill buttons. Setup's buttons do nothing until their screens exist.
  // 03-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableMainMenu() {
    const REFRESH_MS = 15000;
    const COLUMNS = 2;
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const MENU_CSS = `
.delve-cablebox-main {
  --u: var(--cb-u);
  position: fixed; inset: 0; z-index: 2147483645; visibility: visible !important; display: grid; grid-template-rows: 45% 1fr;
  background: var(--cb-bar); color: var(--cb-text); font: var(--cb-weight) var(--cb-size-large) / 1.25 var(--cb-font);
  text-shadow: calc(var(--u) * 0.25) calc(var(--u) * 0.25) 0 var(--cb-shadow); text-align: left;
}
.delve-cablebox-main[hidden] { display: none; }
.delve-cablebox-main-top { display: grid; grid-template-columns: 57.5% 1fr; min-height: 0; background: #000; }
.delve-cablebox-main-panel { display: grid; grid-template-rows: 43% 1fr; min-height: 0; }
.delve-cablebox-main-bar {
  display: flex; align-items: center; gap: calc(var(--u) * 2); padding: 0 calc(var(--u) * 2.4);
  background: var(--cb-bar); border-bottom: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-main-name { flex: 1; font-size: var(--cb-size-name); line-height: 1; }
.delve-cablebox-main-logo { height: calc(var(--u) * 8); image-rendering: pixelated; }
.delve-cablebox-main-about {
  display: grid; align-content: start; gap: calc(var(--u) * 0.6); padding: calc(var(--u) * 1.2) calc(var(--u) * 2.4);
  background: linear-gradient(var(--cb-info-dark), var(--cb-info-light)); min-height: 0; overflow: hidden;
}
.delve-cablebox-main-heading, .delve-cablebox-main-item { display: flex; align-items: center; gap: calc(var(--u) * 1); }
.delve-cablebox-main-heading { justify-content: center; }
.delve-cablebox-main-item { color: var(--cb-highlight); }
.delve-cablebox-main-heading > svg, .delve-cablebox-main-item > svg { width: 1em; height: 1em; filter: drop-shadow(calc(var(--u) * 0.25) calc(var(--u) * 0.25) 0 var(--cb-shadow)); }
.delve-cablebox-main-buttons {
  display: grid; grid-template-columns: repeat(${COLUMNS}, 1fr); align-content: start; gap: calc(var(--u) * 1.6) calc(var(--u) * 2.4);
  padding: calc(var(--u) * 3) calc(var(--u) * 6); border-top: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-main-button {
  padding: calc(var(--u) * 0.8) 0; text-align: center; background: var(--cb-bar);
  border: calc(var(--u) * 0.5) solid var(--cb-line); border-radius: 999px;
}
.delve-cablebox-main-button--on { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
html.delve-cablebox.delve-cablebox-main-open .stage-video-wrap {
  left: 57.5vw !important; top: 0 !important; right: auto !important; bottom: auto !important;
  width: 42.5vw !important; height: 45vh !important; box-sizing: border-box !important;
}
`;
    const SVG = 'http://www.w3.org/2000/svg';
    const WRENCH = 'M14.5 3.5a5 5 0 0 0-5.6 6.7L3.4 15.7a2 2 0 0 0 2.9 2.9l5.5-5.5a5 5 0 0 0 6.7-5.6l-3 3-2.6-.6-.6-2.6z';
    const PAGES = {   // back is the page Esc returns to (none: Esc closes); press is null until the button's screen exists
      main: { heading: 'Main Menu', back: null, buttons: [
        { name: 'Setup', about: 'Access guide, favorites and other settings.', icon: WRENCH, press: () => openSubpage('setup') },
      ] },
      setup: { heading: 'Setup', icon: WRENCH, back: 'main', buttons: [
        { name: 'Guide Setup', about: 'Configure the general settings for your program guide.', press: null },
        { name: 'Favorite Lists Setup', about: 'Create and edit your lists of favorite channels.', press: null },
        { name: 'Guide Colors Setup', about: 'Choose the colors for your program guide.', press: null },
      ] },
    };

    const clockTime = date => (date.getHours() % 12 || 12) + ':' + String(date.getMinutes()).padStart(2, '0') + (date.getHours() < 12 ? 'a' : 'p');
    const node = (tag, className, text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text != null) element.textContent = text;
      return element;
    };
    function icon(path) {
      const svg = document.createElementNS(SVG, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      const shape = document.createElementNS(SVG, 'path');
      shape.setAttribute('d', path);
      shape.setAttribute('fill', 'currentColor');
      svg.appendChild(shape);
      return svg;
    }

    let menu = null, parts = null, page = 'main', selected = 0, backHighlight = 0, refreshTimer = 0;
    function ensureMenu() {
      if (menu || !document.body) return menu;
      const style = document.createElement('style');
      style.textContent = MENU_CSS;
      root.appendChild(style);
      parts = {
        clock: node('span', 'delve-cablebox-main-clock'),
        heading: node('div', 'delve-cablebox-main-heading'),
        item: node('div', 'delve-cablebox-main-item'),
        about: node('div', 'delve-cablebox-main-text'),
        buttons: node('div', 'delve-cablebox-main-buttons'),
      };
      const logo = node('img', 'delve-cablebox-main-logo');
      logo.src = LOGO_URL;
      logo.alt = '';
      const bar = node('div', 'delve-cablebox-main-bar');
      bar.append(node('span', 'delve-cablebox-main-name', 'Spelunkr'), parts.clock, logo);
      const about = node('div', 'delve-cablebox-main-about');
      about.append(parts.heading, parts.item, parts.about);
      const panel = node('div', 'delve-cablebox-main-panel');
      panel.append(bar, about);
      const top = node('div', 'delve-cablebox-main-top');
      top.append(panel, node('div'));
      menu = node('div', 'delve-cablebox-main');
      menu.hidden = true;
      menu.append(top, parts.buttons);
      document.body.appendChild(menu);
      return menu;
    }
    const iconAndName = (path, name) => path ? [icon(path), node('span', '', name)] : [node('span', '', name)];
    function showPage(name, highlight = 0) {
      page = name;
      selected = highlight;
      parts.heading.replaceChildren(...iconAndName(PAGES[page].icon, PAGES[page].heading));
      parts.buttons.replaceChildren(...PAGES[page].buttons.map(button => node('div', 'delve-cablebox-main-button', button.name)));
      render();
    }
    function openSubpage(name) {
      backHighlight = selected;
      showPage(name);
    }
    function render() {
      if (!isOpen()) return;
      const button = PAGES[page].buttons[selected];
      parts.clock.textContent = clockTime(new Date());
      parts.item.replaceChildren(...iconAndName(button.icon, button.name));
      parts.about.textContent = button.about;
      [...parts.buttons.children].forEach((element, index) => element.classList.toggle('delve-cablebox-main-button--on', index === selected));
    }
    function open() {
      if (!ensureMenu()) return;
      root.classList.add('delve-cablebox-main-open');
      menu.hidden = false;
      showPage('main');
      clearInterval(refreshTimer);
      refreshTimer = setInterval(render, REFRESH_MS);
    }
    function close() {
      clearInterval(refreshTimer);
      root.classList.remove('delve-cablebox-main-open');
      if (menu) menu.hidden = true;
    }
    const isOpen = () => !!menu && !menu.hidden;

    // A key while the menu is open: arrows move through the grid; Left and Right stay in the row.
    const MOVES = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLUMNS, ArrowDown: COLUMNS };
    function key(name) {
      const { back, buttons } = PAGES[page];
      if (name === 'Escape') {
        if (!back) close();
        else showPage(back, backHighlight);
      } else if (name in MOVES) {
        const next = selected + MOVES[name];
        const sameRow = Math.floor(next / COLUMNS) === Math.floor(selected / COLUMNS);
        if (next >= 0 && next < buttons.length && (Math.abs(MOVES[name]) === COLUMNS || sameRow)) { selected = next; render(); }
      } else if (name === 'Enter' && buttons[selected].press) buttons[selected].press();
    }
    return { open, close, isOpen, key };
  }
