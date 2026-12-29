  // ---------------------------------------------------------------------------
  // Cable box quick menu (Tab): a strip across the bottom over any Cable box screen, with Main Menu, Guide, What's New?, Search,
  // Favorites, Audio Setup, User Guide, Sign In and Exit Cable Box buttons and the highlighted button's label.
  // Sign In is left out for a signed-in viewer. While a newer Delve is published, the title says so and an Update Available button comes before Exit.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableQuickMenu({ openMainMenu, openGuide, openWhatsNew, openSearch, openFavorites, openAudioSetup, openUserGuide, openSignIn, isSignedIn, isUpdateAvailable, installUpdate, exitCableBox }) {
    const MENU_CSS = `
.delve-cablebox-quick {
  --u: var(--cb-u);
  position: fixed; left: var(--cb-left); right: var(--cb-right); bottom: var(--cb-bottom); z-index: 2147483646; visibility: visible !important; background: var(--cb-divider);
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.25 var(--cb-font);
  display: grid; grid-template-rows: calc(var(--u) * 6.9) calc(var(--u) * 24.8); text-align: center;
}
.delve-cablebox-quick[hidden] { display: none; }
.delve-cablebox-quick-title {
  display: flex; align-items: center; justify-content: center; white-space: pre; background: linear-gradient(var(--cb-bar), color-mix(in srgb, var(--cb-bar), #000 32%) 62%, var(--cb-bar));
  border-bottom: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-quick-body {
  display: flex; flex-direction: column; align-items: center; min-width: 0; padding-top: calc(var(--u) * 1.5);
  background: linear-gradient(var(--cb-hints-top), var(--cb-hints-bottom));
}
.delve-cablebox-quick-buttons { display: flex; gap: calc(var(--u) * 2); max-width: 100%; }   /* ten shrink to fit an upright phone */
.delve-cablebox-quick-button {
  display: flex; align-items: center; justify-content: center; width: calc(var(--u) * 9); height: calc(var(--u) * 8);
  background: var(--cb-bar); border-radius: calc(var(--u) * 1); box-shadow: var(--cb-large-shadow);
}
.delve-cablebox-quick-button > svg { width: 78%; height: 78%; }
.delve-cablebox-quick-button--on { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
:is(.delve-cablebox-quick-label-name, .delve-cablebox-quick-update) { color: var(--cb-highlight); }
`;
    const SVG = 'http://www.w3.org/2000/svg';
    // The word MENU over two columns of lines.
    const MENU_WORD = 'M2 11.4V2h5v9.4M4.5 2v7M12.2 2H9.4v8.6h2.8M9.4 6.3h2.4M14.2 11.4V1.2M14.2 2h.9l1.9 8.6h.8M17.6 11.4V1.2M20 1.2v9.4h2.6V1.2';
    const MENU_LINES = 'M2 13.6h9.3v2.2H2zM12.7 13.6H22v2.2h-9.3zM2 17.2h9.3v2.2H2zM12.7 17.2H22v2.2h-9.3zM2 20.8h9.3V23H2zM12.7 20.8H22V23h-9.3z';
    const ARROW_DOWN = 'M9.9 2H14.1V8.4H18.6L12 15.6 5.4 8.4H9.9z', TRAY = 'M2 14.5H5.4V18.6H18.6V14.5H22V22H2z';
    const OPEN_DOOR = 'M2 4L11.4 1.6V22.4L2 20zM8.6 10.6a1.4 1.4 0 1 0 0 2.8a1.4 1.4 0 1 0 0-2.8z', ARROW_OUT = 'M12.8 9.9H16.6V6.2L22.8 12 16.6 17.8V14.1H12.8z';
    const BUTTONS = [   // icon shapes as [tag, attributes] on a 24-unit square
      { name: 'Main Menu', about: 'Go to the Main Menu.', press: () => openMainMenu(),
        icon: [['path', { d: MENU_WORD, 'stroke-width': 1.6, 'stroke-linecap': 'butt', 'stroke-linejoin': 'miter' }],
          ['path', { d: MENU_LINES, fill: 'currentColor', stroke: 'none' }]] },
      { name: 'Guide', about: 'Go to the TV Guide.', press: () => openGuide(),
        icon: [['path', { d: cableListingsPath(), fill: 'currentColor', stroke: 'none' }]] },
      { name: 'What\'s New?', about: 'See what is new on your channels.', press: () => openWhatsNew(),
        icon: [['path', { d: cableWhatsNewPath(), fill: 'currentColor', stroke: 'none' }]] },
      { name: 'Search', about: 'Search for programs.', press: () => openSearch(),
        icon: [['path', { d: cableMagnifierPath(), fill: 'currentColor', stroke: 'none' }]] },
      { name: 'Favorites', about: 'Browse your favorite channels.', press: () => openFavorites(),
        icon: [['path', { d: cableHeartPath(), fill: 'currentColor', stroke: 'none' }]] },
      { name: 'Audio Setup', about: 'Adjust the sound of your programs.', press: () => openAudioSetup(),
        icon: [['path', { d: 'M2 9h4.5L12 4.5v15L6.5 15H2z', fill: 'currentColor', stroke: 'none' }],
          ['path', { d: 'M15.4 8.8a4.6 4.6 0 0 1 0 6.4M18.6 5.8a8.8 8.8 0 0 1 0 12.4', 'stroke-width': 2 }]] },
      { name: 'User Guide', about: 'Read how to use your cable box.', press: () => openUserGuide(),
        icon: [['path', { d: cableUserGuidePath(), fill: 'currentColor', stroke: 'none' }]] },
      { name: 'Sign In', about: 'Sign in on the Spelunkr site.', press: () => openSignIn(), isShown: () => !isSignedIn(),
        icon: [['path', { d: 'M12 2.5a4.8 4.8 0 1 1 0 9.6a4.8 4.8 0 0 1 0-9.6zM2.8 21.5c0-4.6 3.7-7.6 9.2-7.6s9.2 3 9.2 7.6z', fill: 'currentColor', stroke: 'none' }]] },
      { name: 'Update Available', about: 'Install the new version of Delve.', press: () => installUpdate(), isShown: () => isUpdateAvailable(),
        icon: [['path', { d: ARROW_DOWN + TRAY, fill: 'currentColor', stroke: 'none' }]] },
      { name: 'Exit Cable Box', about: 'Return to the Spelunkr site.', press: () => exitCableBox(),
        icon: [['path', { d: OPEN_DOOR + ARROW_OUT, 'fill-rule': 'evenodd', fill: 'currentColor', stroke: 'none' }]] },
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

    let menu = null, title = null, buttons = null, label = null, shownButtons = [], selected = 0;
    function ensureMenu() {
      if (menu || !document.body) return menu;
      const style = document.createElement('style');
      style.textContent = MENU_CSS;
      root.appendChild(style);
      buttons = node('div', 'delve-cablebox-quick-buttons');
      title = node('div', 'delve-cablebox-quick-title');
      label = node('div', 'delve-cablebox-quick-label');
      const body = node('div', 'delve-cablebox-quick-body');
      body.append(buttons, label);
      menu = node('div', 'delve-cablebox-quick');
      menu.hidden = true;
      menu.append(title, body);
      document.body.appendChild(menu);
      return menu;
    }
    function drawButtons() {
      shownButtons = BUTTONS.filter(button => !button.isShown || button.isShown());
      buttons.replaceChildren(...shownButtons.map((button, index) => {
        const element = node('div', 'delve-cablebox-quick-button');
        element.appendChild(icon(button.icon));
        return cableMouseTarget(element, { point: () => { selected = index; render(); } });
      }));
      title.replaceChildren('Quick Menu', ...(isUpdateAvailable() ? [' - ', node('span', 'delve-cablebox-quick-update', 'Delve update available')] : []));
    }
    function render() {
      [...buttons.children].forEach((element, index) => element.classList.toggle('delve-cablebox-quick-button--on', index === selected));
      label.replaceChildren(node('span', 'delve-cablebox-quick-label-name', shownButtons[selected].name), ' - ' + shownButtons[selected].about);
    }
    function open() {
      if (!ensureMenu()) return;
      selected = 0;
      drawButtons();
      menu.hidden = false;
      render();
    }
    function close() {
      if (menu) menu.hidden = true;
    }
    const isOpen = () => !!menu && !menu.hidden;

    // A key while the menu is open.
    function key(name) {
      if (name === 'Escape') close();
      else if (name === 'ArrowLeft' || name === 'ArrowRight') {
        selected = (selected + (name === 'ArrowRight' ? 1 : -1) + shownButtons.length) % shownButtons.length;
        render();
      } else if (name === 'Enter') {
        close();
        shownButtons[selected].press();
      }
    }
    return { open, close, isOpen, key };
  }
