  // ---------------------------------------------------------------------------
  // Cable box information panel (the Banner key while the banner shows): the banner's lines with the whole description and a
  // row of action buttons, over the full picture. It stays until closed; the banner replaces it when the channel changes.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableInfoPanel({ banner, schedule, favorites, openAirtimes, openSeries }) {
    const REFRESH_MS = 1000;
    const AHEAD_MS = 24 * 3600 * 1000;
    const PANEL_CSS = `${cableButtonStripCss()}
.delve-cablebox-info-panel .delve-cablebox-banner-title { white-space: normal; overflow: visible; }
.delve-cablebox-info-panel .delve-cablebox-banner-desc { display: block; overflow: visible; min-height: 0; }
.delve-cablebox-info-panel-actions { display: grid; gap: calc(var(--u) * 0.5); padding: calc(var(--u) * 1.8) var(--cb-text-left) calc(var(--u) * 2.6); }
`;
    let links = {}, channel = null, airing = null, selected = 'back';
    const ACTIONS = {
      back: { label: 'Go back to the previous screen', press: close },
      airtimes: { label: 'View upcoming times for this title', press: () => openAirtimes({ channel, program: airing }, closeForNow()) },
      seriesInfo: { label: cableSeriesButtonLabel(), press: () => openSeries(channel, airing, closeForNow()) },
      favorite: {
        get label() { return cableFavoriteLabel(favorites, channel); },
        press: () => { favorites.toggle(channel.id); render(); },
      },
      ...cableLinkActions(() => links),
    };

    let band = null, buttons = null, label = null, buttonNames = [], refreshTimer = 0;
    const isOpen = () => !!band && !band.element.hidden;
    function ensurePanel() {
      if (band) return;
      const style = document.createElement('style');
      style.textContent = PANEL_CSS;
      root.appendChild(style);
      const node = className => { const element = document.createElement('div'); element.className = className; return element; };
      buttons = node('delve-cablebox-program-buttons');
      label = node('delve-cablebox-program-label');
      const actions = node('delve-cablebox-info-panel-actions');
      actions.append(buttons, label);
      band = banner.createBand();
      band.clock.remove();
      band.element.classList.add('delve-cablebox-info-panel');
      band.element.append(actions);
      document.body.appendChild(band.element);
    }
    // The program's place in the listings, or undefined until they are in.
    function findAiring(title) {
      const now = Date.now();
      return schedule.programs(channel.id, now, now + AHEAD_MS).find(program => program.title === title);
    }
    function render() {
      if (!isOpen()) return;
      const program = banner.fillBand(band, channel, { allStars: true });
      const isLocked = !!program && program.listedTitle === cableLockedTitle();
      airing = program && !isLocked ? findAiring(program.listedTitle) : null;
      const found = airing && schedule.programSeries(channel, airing.title, render);
      links = cableProgramLinks(program && program.details);
      buttonNames = ['back', airing && 'airtimes', found && found.series && 'seriesInfo', 'favorite', ...Object.keys(links)].filter(Boolean);
      if (!buttonNames.includes(selected)) selected = 'back';   // the program changed
      buttons.replaceChildren(...buttonNames.map(name => {
        const button = document.createElement('div');
        button.className = 'delve-cablebox-program-button' + (name === selected ? ' delve-cablebox-program-button--on' : '');
        button.appendChild(cableButtonIcon(name));
        return cableMouseTarget(button, { point: () => { selected = name; render(); } });
      }));
      label.textContent = ACTIONS[selected].label;
    }
    function open(shownChannel, button = 'back') {
      ensurePanel();
      channel = shownChannel;
      selected = button;
      band.element.hidden = false;
      render();
      clearInterval(refreshTimer);
      refreshTimer = setInterval(render, REFRESH_MS);
    }
    function close() {
      clearInterval(refreshTimer);
      if (band) band.element.hidden = true;
    }
    // Closes, and returns what opens it again on the same button.
    function closeForNow() {
      const shownChannel = channel, button = selected;
      close();
      return () => open(shownChannel, button);
    }
    function move(direction) {
      selected = buttonNames[buttonNames.indexOf(selected) + direction] || selected;
      render();
    }
    // A key while the panel is open; true when it was for the panel.
    function key(name, once = true) {
      const uses = { Escape: close, Info: close, ArrowLeft: () => move(-1), ArrowRight: () => move(1), Enter: () => ACTIONS[selected].press() };
      if (!uses[name]) return false;
      if (once) uses[name]();
      return true;
    }
    return { open, close, isOpen, key };
  }

