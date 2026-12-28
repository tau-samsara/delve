  // ---------------------------------------------------------------------------
  // Cable box saved searches: what Save in Title Search (64), Keyword Search (144) and Actor/Director Search (146) keeps, and the Saved Search page (from the Search Menu) that opens
  // or deletes them, in the look of Favorite Lists Setup (995).
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function cableSavedSearchLimit() { return 16; }
  function cableSearchLength() { return 40; }
  // A title search is saved as its text, a keyword search as { keyword }, an Actor/Director search as { person }.
  function cableSavedSearchKind(search) { return !search || typeof search !== 'object' ? 'title' : 'person' in search ? 'person' : 'keyword'; }
  function cableSavedSearch(text, kind) { return kind === 'title' ? text : { [kind]: text }; }
  function cableSavedSearchText(search) { return cableSavedSearchKind(search) === 'title' ? search : search[cableSavedSearchKind(search)]; }
  function cableIsSameSearch(a, b) { return cableSavedSearchKind(a) === cableSavedSearchKind(b) && cableSavedSearchText(a) === cableSavedSearchText(b); }
  function cableValidSavedSearches(saved) {
    if (!Array.isArray(saved)) return [];
    const isValid = search => {
      const text = cableSavedSearchText(search);
      return typeof text === 'string' && !!text.trim() && text.length <= cableSearchLength();
    };
    return saved.filter(isValid).map(search => cableSavedSearch(cableSavedSearchText(search), cableSavedSearchKind(search)))
      .filter((search, index, all) => all.findIndex(other => cableIsSameSearch(other, search)) === index).slice(0, cableSavedSearchLimit());
  }
  function createCableSavedSearches({ savedSetting, keepSetting }) {
    let searches = cableValidSavedSearches(savedSetting('cableBoxSavedSearches'));
    function keep(changed) {
      searches = changed;
      keepSetting('cableBoxSavedSearches', searches);
    }
    const without = removed => searches.filter(search => !cableIsSameSearch(search, removed));
    // Newest first; false when the list is full.
    function save(text, kind = 'title') {
      const search = cableSavedSearch(text, kind);
      const others = without(search);
      if (others.length >= cableSavedSearchLimit()) return false;
      keep([search, ...others]);
      return true;
    }
    return { all: () => searches, save, remove: search => keep(without(search)) };
  }

  function startCableSavedSearchPage({ savedSearches, openSearch }) {
    const KIND_NAMES = { title: 'Title', keyword: 'Keyword', person: 'Actor/Director' };
    const REFRESH_MS = 15000, ROWS = cableFavoriteListLimit();
    const BUTTONS = {
      back: { label: 'Go back to the previous screen', press: () => close() },
      deleteList: { label: 'Delete this search', press: deleteSearch },
    };
    let page = null, rows = null, button = 'back', refreshTimer = 0;
    const highlighted = () => savedSearches.all()[rows.selected()];
    function kindOf(search) {
      const kind = document.createElement('span');
      kind.className = 'delve-cablebox-saved-kind';
      kind.textContent = KIND_NAMES[cableSavedSearchKind(search)];
      return kind;
    }
    const buttonNames = () => (highlighted() ? ['back', 'deleteList'] : ['back']);

    function render() {
      if (!isOpen()) return;
      const isInRows = rows.isInRows(), start = rows.pageStart(), search = highlighted();
      page.draw({
        heading: 'Saved Search',
        name: search ? cableSavedSearchText(search) : '',
        text: search ? 'Select this search to restart it.' : '',
        rows: savedSearches.all().slice(start, start + ROWS).map((each, offset) => ({
          content: [cableSavedSearchText(each), kindOf(each)], isOn: isInRows && each === search, point: () => { rows.select(start + offset); render(); },
        })),
        empty: 'You have no saved searches.',
        buttons: buttonNames().map(name => ({ icon: name, isOn: !isInRows && name === button, point: () => { rows.leaveRows(); button = name; render(); } })),
        label: isInRows ? '' : BUTTONS[button].label,
        hasMore: rows.hasMore(),
        turnPage: () => key('PageDown'),
      });
    }
    function deleteSearch() {
      savedSearches.remove(highlighted());
      rows.select(rows.selected());   // the next one, or the last
      rows.leaveRows();
      if (!highlighted()) button = 'back';
      render();
    }
    function open() {
      if (!document.body) return;
      if (!page) page = createCableRowPage(cablePathIcon(cableMagnifierPath()));
      page.show();
      rows = createCablePagedRows({ rowsPerPage: ROWS, count: () => savedSearches.all().length });
      button = 'back';
      if (!highlighted()) rows.leaveRows();
      render();
      clearInterval(refreshTimer);
      refreshTimer = setInterval(render, REFRESH_MS);
    }
    function close() {
      clearInterval(refreshTimer);
      if (page) page.hide();
    }
    const isOpen = () => !!page && page.isShown();

    function key(name) {
      const names = buttonNames();
      if (name === 'Escape') { close(); return; }
      if (name in rows.moves) {
        if (!highlighted()) return;
        const wasInRows = rows.isInRows();
        rows.moves[name]();
        if (wasInRows && !rows.isInRows()) button = names.at(-1);
      } else if (name === 'ArrowRight' && rows.isInRows()) {
        rows.leaveRows();
        button = names.at(-1);
      } else if ((name === 'ArrowLeft' || name === 'ArrowRight') && !rows.isInRows()) {
        button = names[names.indexOf(button) + (name === 'ArrowRight' ? 1 : -1)] || button;
      } else if (name === 'Enter') {
        if (rows.isInRows()) openSearch(cableSavedSearchKind(highlighted()), cableSavedSearchText(highlighted()));
        else BUTTONS[button].press();
        return;
      }
      render();
    }
    return { open, close, isOpen, hasPages: () => rows.hasPages(), key, render };
  }

  // A page of rows, or text, over a strip of buttons or, for a page without any, the given key line (97); drawn anew each time.
  function createCableRowPage(headingIcon, { keyLine = null } = {}) {
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const node = (tag, className, ...content) => {
      const element = document.createElement(tag);
      element.className = className;
      element.append(...content);
      return element;
    };
    const style = document.createElement('style');
    style.textContent = cableRowPageCss();
    root.appendChild(style);
    const logo = node('img', 'delve-cablebox-lists-logo');
    logo.src = LOGO_URL;
    logo.alt = '';
    const clock = node('span', 'delve-cablebox-lists-clock'), heading = node('div', 'delve-cablebox-lists-heading');
    const name = node('div', 'delve-cablebox-lists-name'), text = node('div', 'delve-cablebox-lists-text'), body = node('div', 'delve-cablebox-lists-body');
    const buttonStrip = node('div', 'delve-cablebox-program-buttons'), label = node('div', 'delve-cablebox-program-label'), more = node('div', 'delve-cablebox-program-more');
    const screen = node('div', 'delve-cablebox-lists' + (keyLine ? ' delve-cablebox-lists--key-line' : ''),
      node('div', 'delve-cablebox-lists-panel',
        node('div', 'delve-cablebox-lists-bar', node('span', 'delve-cablebox-lists-site', 'Spelunkr'), clock, logo),
        node('div', 'delve-cablebox-lists-info', heading, name, text)),
      body, keyLine || node('div', 'delve-cablebox-program-actions', buttonStrip, label, more));
    screen.hidden = true;

    const rowElement = ({ content, isOn, point }) => cableMouseTarget(
      node('div', 'delve-cablebox-lists-row' + (isOn ? ' delve-cablebox-lists-row--on' : ''), ...content), { point });
    const buttonElement = ({ icon, isOn, point }) => cableMouseTarget(
      node('div', 'delve-cablebox-program-button' + (isOn ? ' delve-cablebox-program-button--on' : ''), cableButtonIcon(icon)), { point });
    // rows: [{ content, isOn, point }]; without any, the body shows `empty`.
    function draw({ heading: title, name: shownName, text: shownText, rows, empty, buttons, label: buttonLabel, hasMore, turnPage }) {
      clock.textContent = cableTimeNow();
      heading.replaceChildren(headingIcon, title);
      name.textContent = shownName;
      text.textContent = shownText;
      body.className = 'delve-cablebox-lists-body delve-cablebox-lists-body--' + (rows.length ? 'rows' : 'text');
      body.replaceChildren(...(rows.length ? rows.map(rowElement) : [empty]));
      if (keyLine) return;
      buttonStrip.replaceChildren(...buttons.map(buttonElement));
      label.textContent = buttonLabel;
      more.replaceChildren(...(hasMore ? [cableMouseTarget(cableMoreIcon(), { press: turnPage })] : []));
    }
    return {
      body, clock, draw,
      show: () => { document.body.appendChild(screen); screen.hidden = false; },   // over the Main Menu
      hide: () => { screen.hidden = true; },
      isShown: () => !screen.hidden,
    };
  }
