  // ---------------------------------------------------------------------------
  // Cable box quick menu (Tab): a strip across the bottom over any Cable box screen, with Main Menu, Guide, Search and
  // Favorites buttons and the highlighted button's label. Search and Favorites do nothing so far.
  // 03-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableQuickMenu({ openMainMenu, openGuide }) {
    const MENU_CSS = `
.delve-cablebox-quick {
  --u: var(--cb-u);
  position: fixed; left: var(--cb-left); right: var(--cb-left); bottom: var(--cb-top); z-index: 2147483647; visibility: visible !important; background: var(--cb-divider);
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-large) / 1.25 var(--cb-font);
  text-shadow: calc(var(--u) * 0.25) calc(var(--u) * 0.25) 0 var(--cb-shadow); text-align: center;
}
.delve-cablebox-quick[hidden] { display: none; }
.delve-cablebox-quick-title {
  padding: calc(var(--u) * 1.2) 0; background: linear-gradient(var(--cb-info-light), var(--cb-info-dark));
  border-bottom: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-quick-body {
  display: flex; flex-direction: column; align-items: center; gap: calc(var(--u) * 1.2); padding: calc(var(--u) * 2) 0 calc(var(--u) * 3);
  background: linear-gradient(var(--cb-hints-top), var(--cb-hints-bottom));
}
.delve-cablebox-quick-buttons { display: flex; gap: calc(var(--u) * 1.2); }
.delve-cablebox-quick-button {
  display: flex; align-items: center; justify-content: center; box-sizing: border-box; width: calc(var(--u) * 9.5); height: calc(var(--u) * 8.5);
  background: var(--cb-bar); border: var(--cb-line-width) solid var(--cb-divider); border-radius: calc(var(--u) * 1);
  filter: drop-shadow(calc(var(--u) * 0.25) calc(var(--u) * 0.25) 0 var(--cb-shadow));
}
.delve-cablebox-quick-button > svg { width: 60%; height: 60%; }
.delve-cablebox-quick-button--on { background: var(--cb-highlight); color: var(--cb-highlight-text); }
`;
    const SVG = 'http://www.w3.org/2000/svg';
    const BUTTONS = [   // icon shapes as [tag, attributes] on a 24-unit square; press is null until the button's screen exists
      { label: 'Main Menu - Go to the Main Menu.', press: () => openMainMenu(),
        icon: [['rect', { x: 3, y: 3, width: 18, height: 18, rx: 2 }], ['path', { d: 'M7 9h10M7 13h10M7 17h10' }]] },
      { label: 'Guide - Go to the TV Guide.', press: () => openGuide(),
        icon: [['path', { d: 'M3 6h12M3 11h8M3 16h6' }], ['circle', { cx: 17, cy: 16, r: 4.5 }], ['path', { d: 'M17 13.5V16h2' }]] },
      { label: 'Search - Search for programs.', press: null,
        icon: [['circle', { cx: 10.5, cy: 10.5, r: 6.5 }], ['path', { d: 'M15.5 15.5L21 21' }]] },
      { label: 'Favorites - Go to your favorite channels.', press: null,
        icon: [['path', { d: 'M12 20s-8-4.6-8-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 8 2.4C20 15.4 12 20 12 20z', fill: 'currentColor' }]] },
    ];

    const node = (tag, className, text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text != null) element.textContent = text;
      return element;
    };
    function icon(shapes) {
      const svg = document.createElementNS(SVG, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', '2.4');
      svg.setAttribute('stroke-linecap', 'round');
      svg.setAttribute('stroke-linejoin', 'round');
      svg.setAttribute('aria-hidden', 'true');
      for (const [tag, attributes] of shapes) {
        const shape = document.createElementNS(SVG, tag);
        for (const attribute in attributes) shape.setAttribute(attribute, attributes[attribute]);
        svg.appendChild(shape);
      }
      return svg;
    }

    let menu = null, buttons = null, label = null, selected = 0;
    function ensureMenu() {
      if (menu || !document.body) return menu;
      const style = document.createElement('style');
      style.textContent = MENU_CSS;
      root.appendChild(style);
      buttons = node('div', 'delve-cablebox-quick-buttons');
      buttons.append(...BUTTONS.map(button => {
        const element = node('div', 'delve-cablebox-quick-button');
        element.appendChild(icon(button.icon));
        return element;
      }));
      label = node('div', 'delve-cablebox-quick-label');
      const body = node('div', 'delve-cablebox-quick-body');
      body.append(buttons, label);
      menu = node('div', 'delve-cablebox-quick');
      menu.hidden = true;
      menu.append(node('div', 'delve-cablebox-quick-title', 'Quick Menu'), body);
      document.body.appendChild(menu);
      return menu;
    }
    function render() {
      [...buttons.children].forEach((element, index) => element.classList.toggle('delve-cablebox-quick-button--on', index === selected));
      label.textContent = BUTTONS[selected].label;
    }
    function open() {
      if (!ensureMenu()) return;
      selected = 0;
      menu.hidden = false;
      render();
    }
    function close() {
      if (menu) menu.hidden = true;
    }
    const isOpen = () => !!menu && !menu.hidden;

    // A key while the menu is open.
    function key(name) {
      if (name === 'Tab' || name === 'Escape') close();
      else if (name === 'ArrowLeft' || name === 'ArrowRight') {
        selected = Math.max(0, Math.min(BUTTONS.length - 1, selected + (name === 'ArrowRight' ? 1 : -1)));
        render();
      } else if (name === 'Enter' && BUTTONS[selected].press) {
        close();
        BUTTONS[selected].press();
      }
    }
    return { open, close, isOpen, key };
  }
