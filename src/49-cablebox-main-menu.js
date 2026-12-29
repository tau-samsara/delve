  // ---------------------------------------------------------------------------
  // Cable box Main Menu (from the quick menu) and its Setup, Guide Setup, Guide Colors Setup, Cable Box Setup, Comments and Reactions, Audio Setup and Advanced Audio pages, plus
  // the Search Menu and Favorite Lists, which the quick menu also opens directly: the top bar, a panel naming the highlighted button with the
  // picture over its right side, and a grid of pill buttons, 10 to a sheet (a long list of settings: 5). Placeholder buttons do nothing.
  // Guide Setup, Cable Box Setup, Comments and Reactions, Audio Setup and Advanced Audio list settings instead: Left and Right pick a value. A change applies and is saved at once.
  // On Guide Colors Setup the highlighted palette is shown at once, Enter keeps it, and Esc puts back the kept one.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableMainMenu({ keyLines, palettes, keptPalette, previewPalette, keepPalette, aspects, keptAspect, changeAspect,
    isClock24, changeClock24, sleepTimer, guideSettings, commentSettings, subtitleSettings, mouseSettings, startupSettings, playbackLockSettings, resetSettings, audioSettings, advancedAudioSettings, contentSettings, favorites, openFavoriteListsSetup, screenSaverSettings, openMessages, openWhatsNew, openKeybindings, openTitleSearch, openActorSearch, openKeywordSearch, openMovies, openSavedSearches, openGuide, openChannelList, openUserGuide }) {
    const REFRESH_MS = 15000;
    const COLUMNS = 2;
    const SHEET_SIZE = 10, SETTINGS_ON_ONE_SHEET = 7, SETTINGS_PER_SHEET = 5;
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const MENU_CSS = `
.delve-cablebox-main {
  --u: var(--cb-u);
  position: fixed; inset: var(--cb-top) var(--cb-right) var(--cb-bottom) var(--cb-left); z-index: 2147483645; visibility: visible !important; display: grid; grid-template-rows: var(--cb-header-height) 1fr 7%;
  background: var(--cb-bar); color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.25 var(--cb-font);
  text-align: left;
}
.delve-cablebox-main[hidden] { display: none; }
.delve-cablebox-main-panel { display: grid; grid-template-rows: var(--cb-header-rows); min-height: 0; }
.delve-cablebox-main-bar {
  display: flex; align-items: last baseline; gap: var(--cb-bar-gap); padding: var(--cb-bar-padding);
  background: var(--cb-bar); border-bottom: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-main-name { flex: 1; font-size: var(--cb-size-name); font-weight: bold; line-height: 1; }
.delve-cablebox-main-logo { height: calc(var(--u) * 8); image-rendering: pixelated; }
.delve-cablebox-main-about {
  display: grid; align-content: start; gap: var(--cb-info-gap); line-height: var(--cb-info-line-height);
  padding: var(--cb-info-padding);
  background: linear-gradient(var(--cb-info-dark), var(--cb-info-light)); color: var(--cb-info-text); min-height: 0; overflow: hidden;
}
.delve-cablebox-main-heading, .delve-cablebox-main-item { display: flex; align-items: center; gap: var(--cb-heading-icon-gap); }
.delve-cablebox-main-heading { justify-content: center; margin-left: calc(var(--u) - var(--cb-text-left)); }   /* centered beside the picture */
.delve-cablebox-main-item { color: var(--cb-highlight); }
.delve-cablebox-main-heading > svg, .delve-cablebox-main-item > svg { flex: none; width: var(--cb-heading-icon-size); height: var(--cb-heading-icon-size); }
.delve-cablebox-main-lower {
  display: flex; flex-direction: column; gap: calc(var(--u) * 3.4); min-height: 0;
  padding: calc(var(--u) * 1.7) calc(var(--cb-width) * 0.0725) 0; border-top: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-main-buttons { display: grid; grid-template-columns: repeat(${COLUMNS}, 1fr); gap: calc(var(--u) * 1.17) calc(var(--cb-width) * 0.0125);
  align-content: start; min-height: calc(var(--u) * 35.4);   /* a full sheet, so More Choices stays put */
}
.delve-cablebox-main-more { display: flex; justify-content: center; align-items: center; gap: calc(var(--u) * 2.1); }
.delve-cablebox-main-more-arrow { width: calc(var(--u) * 5.6); height: calc(var(--u) * 2.8); filter: drop-shadow(var(--cb-icon-shadow)); }
.delve-cablebox-main-more-arrow::before { content: ''; display: block; height: 100%; background: currentColor; clip-path: polygon(0 0, 100% 0, 50% 100%); }
.delve-cablebox-main-more-arrow--up::before { transform: scaleY(-1); }
.delve-cablebox-main-more[hidden] { display: none; }
.delve-cablebox-main-button {
  padding: calc(var(--u) * 0.28) 0; text-align: center; background: var(--cb-button);
  border: calc(var(--u) * 0.5) solid var(--cb-line); border-radius: 999px;
}
.delve-cablebox-main-button--on { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
.delve-cablebox-main-setting { grid-column: 1 / -1; display: grid; grid-template-columns: 1fr auto 42% auto; align-items: center; gap: calc(var(--u) * 1); }
.delve-cablebox-main-buttons:has(> .delve-cablebox-main-setting:nth-child(7)) { row-gap: calc(var(--u) * 0.4); }   /* seven settings still fit */
.delve-cablebox-main-arrow--off { visibility: hidden; }
`;
    const SVG = 'http://www.w3.org/2000/svg';
    const WRENCH = cableWrenchPath();
    const LISTINGS_BY_CHANNEL = { name: 'TV Listings By Channel', about: 'View a list of TV shows by channel and time.',
      icon: cableListByChannelPath(), press: () => openChannelList() };
    // Esc in the guide returns to the button that opened it.
    function openListings() {
      const highlight = selected;
      openGuide(() => open({ highlight }));
    }
    // Opening a favorite list makes it the active one.
    function openFavoriteList(list) {
      const before = [...placesBefore];
      favorites.activate(list);
      openGuide(() => {
        open({ page: 'favoriteLists', highlight: activeListIndex() });
        placesBefore.push(...before);
        render();
      }, true);
    }
    const openFavoriteLists = () => openSubpage('favoriteLists', activeListIndex());
    const activeListIndex = () => favorites.lists().indexOf(favorites.active());
    // highlight runs when a button is highlighted, leave when the page is left.
    // A button with choices is a setting; chosen is the index of its value, change applies it.
    // repeats lets a held Left or Right keep changing it.
    // On a page of settings a button is drawn as one, with pressLabel in place of a value.
    const PAGES = {
      main: { heading: 'Main Menu', buttons: [
        { name: 'Find Shows', about: 'Search for shows.', icon: cableMagnifierPath(), press: () => openSubpage('search') },
        { name: 'TV Listings', about: 'View the TV listings grid.', icon: cableListingsPath(), press: openListings },
        LISTINGS_BY_CHANNEL,
        { name: 'Messages', about: 'Read what is new in Delve.', icon: cableEnvelopePath(), press: () => openMessages() },
        { name: 'Setup', about: 'Access guide, favorites and other settings.', icon: WRENCH, press: () => openSubpage('setup') },
        { name: 'Favorites', about: 'Browse your favorite channels.', icon: cableHeartPath(), press: openFavoriteLists },
        { name: 'What\'s New?', about: 'View the programs new to each channel.', icon: cableWhatsNewPath(), press: () => openWhatsNew() },
        { name: 'Content Control', about: 'Choose which programs to hide.', icon: cableLockPath(), press: () => openSubpage('content') },
        { name: 'User Guide', about: 'Read how to use your cable box.', icon: cableUserGuidePath(), press: () => openUserGuide() },
      ] },
      favoriteLists: { heading: 'Favorite Lists', icon: cableFavoriteListingsPath(),
        get buttons() {
          return favorites.lists().map(list => ({ name: list.name, about: 'Select to view the channels in this Favorite List.', icon: cableHeartPath(), press: () => openFavoriteList(list) }));
        } },
      setup: { heading: 'Setup', icon: WRENCH, buttons: [
        { name: 'Guide Setup', about: 'Configure the general settings for your program guide.', press: () => openSubpage('guide') },
        { name: 'Favorite Lists Setup', about: 'Manage your Favorite Lists.', press: () => openFavoriteListsSetup() },
        { name: 'Cable Box Setup', about: 'Configure the general settings for your cable box.', press: () => openSubpage('cableBox') },
        { name: 'Screen Saver Setup', about: 'Configure the settings for your screen saver.', press: () => openSubpage('screenSaver') },
        { name: 'Audio Setup', about: 'Adjust the sound of your programs.', press: () => openSubpage('audio') },
        { name: 'Content Control Setup', about: 'Choose which programs to hide.', press: () => openSubpage('content') },
        { name: 'Guide Colors Setup', about: 'Choose the colors for your program guide.',
          press: () => openSubpage('colors', palettes.findIndex(palette => palette.key === keptPalette())) },
        { name: 'Comments and Reactions', about: 'Choose what viewers add to the picture.', press: () => openSubpage('comments') },
      ] },
      search: { heading: 'Search Menu', icon: cableMagnifierPath(), buttons: [
        { name: 'Movies', about: 'View upcoming movies by category.', icon: cableMovieCameraPath(), press: () => openMovies() },
        { name: 'TV Title Search', about: 'Find a program by entering any part of a title.', icon: cableListPath(), press: () => openTitleSearch() },
        { name: 'Actor/Director Search', about: 'Find programs by an actor or director.', icon: cableMagnifierPath(), press: () => openActorSearch() },
        { name: 'Keyword Search', about: 'Find a program by any word in its title or description.', icon: cableMagnifierPath(), press: () => openKeywordSearch() },
        { name: 'Saved Search', about: 'View your saved searches.', icon: cableMagnifierPath(), press: () => openSavedSearches() },
      ] },
      screenSaver: { heading: 'Screen Saver Setup', icon: WRENCH, buttons: screenSaverSettings },
      guide: { heading: 'Guide Setup', icon: WRENCH, buttons: guideSettings },
      cableBox: { heading: 'Cable Box Setup', icon: WRENCH, buttons: [
        { name: 'Aspect Ratio', about: 'Choose the shape of your screen.', choices: aspects.map(aspect => aspect.name),
          get chosen() { return aspects.findIndex(aspect => aspect.key === keptAspect()); }, change: index => changeAspect(aspects[index].key) },
        { name: 'Clock', about: 'Choose 12-hour or 24-hour times.', choices: ['12-Hour', '24-Hour'],
          get chosen() { return isClock24() ? 1 : 0; }, change: index => changeClock24(index === 1) },
        { name: 'Sleep Timer', choices: sleepTimer.choices,
          get about() {
            const left = sleepTimer.minutesLeft();
            return 'Turn off after a set time.' + (left ? ' ' + left + (left === 1 ? ' minute' : ' minutes') + ' left.' : '');
          },
          get chosen() { return sleepTimer.chosenIndex(); }, change: sleepTimer.choose },
        { name: 'Keybindings', about: 'Change the keys of your cable box.', pressLabel: 'Change', press: () => openKeybindings() },
        ...mouseSettings,
        ...startupSettings,
        ...subtitleSettings,
        ...playbackLockSettings,
        ...resetSettings,
      ] },
      comments: { heading: 'Comments and Reactions', icon: WRENCH, buttons: commentSettings },
      audio: { heading: 'Audio Setup', icon: WRENCH, buttons: audioSettings },
      advancedAudio: { heading: 'Advanced Audio', icon: WRENCH, buttons: advancedAudioSettings },
      content: { heading: 'Content Control', icon: cableLockPath(), buttons: contentSettings },
      colors: { heading: 'Guide Colors Setup',
        highlight: button => previewPalette(button.key), leave: () => previewPalette(keptPalette()),
        buttons: palettes.map(({ key, name }) => ({ key, name, about: `Change your guide's color palette to ${name}.`, press: () => keepPalette(key) })) },
    };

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

    let menu = null, parts = null, page = 'main', selected = 0, refreshTimer = 0;
    const placesBefore = [];   // where Esc returns to, last first; none: it closes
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
        more: node('div', 'delve-cablebox-main-more'),
        keyLine: node('div', 'delve-cablebox-key-line'),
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
      menu = node('div', 'delve-cablebox-main');
      menu.hidden = true;
      const lower = node('div', 'delve-cablebox-main-lower');
      lower.append(parts.buttons, parts.more);
      menu.append(panel, lower, parts.keyLine);
      document.body.appendChild(menu);
      return menu;
    }
    const iconAndName = (path, name) => path ? [icon(path), node('span', '', name)] : [node('span', '', name)];
    function showPage(name, highlight = 0) {
      page = name;
      selected = highlight;
      shownSheet = -1;
      parts.heading.replaceChildren(...iconAndName(PAGES[page].icon, PAGES[page].heading));
      highlightChanged();
    }
    function openSubpage(name, highlight = 0) {
      placesBefore.push({ page, highlight: selected });
      showPage(name, Math.max(0, highlight));
    }
    const isSettingsPage = () => PAGES[page].buttons.some(button => button.choices);
    const sheetSize = () => (isSettingsPage() && PAGES[page].buttons.length > SETTINGS_ON_ONE_SHEET ? SETTINGS_PER_SHEET : SHEET_SIZE);
    function point(index) {
      if (selected === index) return;
      selected = index;
      highlightChanged();
    }
    // Another sheet, with the highlight in the same place or on its last button.
    function turnPage(direction) {
      const last = PAGES[page].buttons.length - 1, sheet = shownSheet + direction;
      if (sheet >= 0 && sheet <= Math.floor(last / sheetSize())) point(Math.min(last, selected + direction * sheetSize()));
    }
    function settingRow(setting, index) {
      const { name, choices, chosen, pressLabel } = setting;
      const arrow = (symbol, available, step) => cableMouseTarget(node('span', 'delve-cablebox-main-arrow' + (available ? '' : ' delve-cablebox-main-arrow--off'), symbol),
        { point: () => point(index), press: () => changeSetting(setting, step) });
      const row = node('div', 'delve-cablebox-main-setting');
      row.append(node('span', '', name + ':'), arrow('◀', !!choices && chosen > 0, -1),
        node('div', 'delve-cablebox-main-button', choices ? choices[chosen] : pressLabel), arrow('▶', !!choices && chosen < choices.length - 1, 1));
      return row;
    }
    // Buttons are drawn a sheet at a time; More Choices points to the other sheets.
    let shownSheet = -1;
    function drawSheet(sheet) {
      const buttons = PAGES[page].buttons;
      const lastSheet = Math.ceil(buttons.length / sheetSize()) - 1;
      shownSheet = sheet;
      parts.buttons.replaceChildren(...buttons.slice(sheet * sheetSize(), (sheet + 1) * sheetSize())
        .map((button, offset) => {
          const index = sheet * sheetSize() + offset;
          const element = isSettingsPage() ? settingRow(button, index) : node('div', 'delve-cablebox-main-button', button.name);
          return cableMouseTarget(element, { point: () => point(index) });
        }));
      parts.more.hidden = lastSheet === 0;
      cableMouseTarget(parts.more, { press: () => (sheet === lastSheet ? point(0) : turnPage(1)) });
      const arrow = node('span', 'delve-cablebox-main-more-arrow');
      arrow.classList.toggle('delve-cablebox-main-more-arrow--up', sheet === lastSheet);
      parts.more.replaceChildren(node('span', '', 'More'), arrow, node('span', '', 'Choices'));
    }
    function drawKeyLine() {
      const { choices, press } = PAGES[page].buttons[selected];
      const hints = !isSettingsPage() ? [['Move', ['up', 'left', 'down', 'right']], ['Select', ['select'], 'left']]
        : [['Move', ['up', 'down']], ...(choices ? [['Change', ['left', 'right'], 'left']] : []), ...(press ? [['Press', ['select'], 'left']] : [])];
      keyLines.draw(parts.keyLine, { hints, escape: placesBefore.length ? 'Back' : 'Close', hasPages: hasPages() });
    }
    function highlightChanged() {
      if (PAGES[page].highlight) PAGES[page].highlight(PAGES[page].buttons[selected]);
      render();
    }
    function render() {
      if (!isOpen()) return;
      const button = PAGES[page].buttons[selected];
      parts.clock.textContent = cableTimeNow();
      parts.item.replaceChildren(...iconAndName(button.icon, button.name));
      parts.about.textContent = button.about;
      const sheet = Math.floor(selected / sheetSize());
      if (sheet !== shownSheet || isSettingsPage()) drawSheet(sheet);   // a setting can change by itself
      parts.buttons.querySelectorAll('.delve-cablebox-main-button').forEach((element, index) =>
        element.classList.toggle('delve-cablebox-main-button--on', sheet * sheetSize() + index === selected));
      drawKeyLine();
    }
    function open(options) {
      if (!ensureMenu()) return;
      root.classList.add('delve-cablebox-main-open');
      menu.hidden = false;
      placesBefore.length = 0;
      showPage(options && options.page || 'main', options && options.highlight);
      clearInterval(refreshTimer);
      refreshTimer = setInterval(render, REFRESH_MS);
    }
    function close() {
      if (isOpen() && PAGES[page].leave) PAGES[page].leave();
      clearInterval(refreshTimer);
      root.classList.remove('delve-cablebox-main-open');
      if (menu) menu.hidden = true;
    }
    const isOpen = () => !!menu && !menu.hidden;
    const isOnFirstPage = () => isOpen() && page === 'main';

    // A key while the menu is open: arrows move through the grid, Up and Down across sheets; Left and Right stay in the row.
    const MOVES = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLUMNS, ArrowDown: COLUMNS };
    function changeSetting(setting, step) {
      const next = setting.chosen + step;
      if (!setting.choices[next]) return;
      setting.change(next);
      render();
    }
    function key(name) {
      const { buttons } = PAGES[page];
      if (name === 'Escape') {
        if (!placesBefore.length) close();
        else {
          if (PAGES[page].leave) PAGES[page].leave();
          const before = placesBefore.pop();
          showPage(before.page, before.highlight);
        }
      } else if (name === 'PageUp' || name === 'PageDown') {
        turnPage(name === 'PageDown' ? 1 : -1);
      } else if (buttons[selected].choices && (name === 'ArrowLeft' || name === 'ArrowRight')) {
        changeSetting(buttons[selected], MOVES[name]);
      } else if (isSettingsPage() && name in MOVES) {   // one setting to a row
        if (name === 'ArrowLeft' || name === 'ArrowRight') return;
        const next = selected + Math.sign(MOVES[name]);
        if (buttons[next]) { selected = next; highlightChanged(); }
      } else if (name in MOVES) {
        let next = selected + MOVES[name];
        const last = buttons.length - 1;
        if (next > last && Math.floor(last / sheetSize()) > shownSheet) next = last;   // a lone button on the next sheet
        const sameRow = Math.floor(next / COLUMNS) === Math.floor(selected / COLUMNS);
        if (next >= 0 && next < buttons.length && (Math.abs(MOVES[name]) === COLUMNS || sameRow)) { selected = next; highlightChanged(); }
      } else if (name === 'Enter' && buttons[selected].press) buttons[selected].press();
    }
    const hasPages = () => PAGES[page].buttons.length > sheetSize();
    const hasButton = () => PAGES[page].buttons.some(button => button.press);
    const repeats = name => (name === 'ArrowLeft' || name === 'ArrowRight') && !!PAGES[page].buttons[selected].repeats;
    return { open, openSubpage, close, isOpen, isOnFirstPage, isSettingsPage, hasPages, hasButton, turnPage, repeats, key, render };
  }
  // A wrench, on a 24-unit square.
  function cableWrenchPath() {
    return 'M3.1 5.9A5.5 5.5 0 0 0 9.8 13.3L16.2 19.8A2.5 2.5 0 0 0 19.8 16.2L13.3 9.8A5.5 5.5 0 0 0 5.9 3.1L9.9 7 7 9.9z';
  }

