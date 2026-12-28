  // ---------------------------------------------------------------------------
  // Cable box Favorite Lists Setup (a button on the Setup page): a row for each favorite list with NEW under them, and the page
  // of one list, whose buttons change its channels (72), rename it (996) or delete it. It opens over the Main Menu.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function startCableFavoriteListsSetup({ favorites, openChannelSelector }) {
    const REFRESH_MS = 15000;
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const node = (tag, className, ...content) => {
      const element = document.createElement(tag);
      element.className = className;
      element.append(...content);
      return element;
    };

    let list = null;   // the one whose page shows, or null for the rows
    let rows = null, button = 'back';
    const LISTS_BUTTONS = {
      back: { label: 'Go back to the previous screen', press: () => close() },
      newList: { label: 'Add a new Favorite List', text: 'NEW', press: () => openList(favorites.create()) },
    };
    const LIST_BUTTONS = {
      back: { label: 'Go back to the previous screen', press: () => openRows() },
      favorite: { label: 'Add or remove favorite channels', press: () => openChannelSelector(list) },
      renameList: { label: 'Rename this Favorites List', press: () => nameBox.open() },
      deleteList: { label: 'Delete this Favorites List', press: () => askToDelete() },
    };
    const buttons = () => (list ? LIST_BUTTONS : LISTS_BUTTONS);
    function buttonNames() {
      if (!list) return favorites.canCreate() ? ['back', 'newList'] : ['back'];
      return list.isSite ? ['back', 'favorite'] : ['back', 'favorite', 'renameList', 'deleteList'];
    }

    let screen = null, parts = null, nameBox = null, refreshTimer = 0;
    function ensureScreen() {
      if (screen || !document.body) return screen;
      const style = document.createElement('style');
      style.textContent = cableRowPageCss() + cableReminderBoxCss();
      root.appendChild(style);
      parts = {
        clock: node('span', 'delve-cablebox-lists-clock'),
        heading: node('div', 'delve-cablebox-lists-heading', cablePathIcon(cableFavoriteListingsPath()), 'Favorite Lists Setup'),
        name: node('div', 'delve-cablebox-lists-name'),
        text: node('div', 'delve-cablebox-lists-text'),
        body: node('div', 'delve-cablebox-lists-body'),
        buttons: node('div', 'delve-cablebox-program-buttons'),
        label: node('div', 'delve-cablebox-program-label'),
      };
      const logo = node('img', 'delve-cablebox-lists-logo');
      logo.src = LOGO_URL;
      logo.alt = '';
      nameBox = createCableNameBox({ save: name => { favorites.rename(list, name); render(); } });
      screen = node('div', 'delve-cablebox-lists',
        node('div', 'delve-cablebox-lists-panel',
          node('div', 'delve-cablebox-lists-bar', node('span', 'delve-cablebox-lists-site', 'Spelunkr'), parts.clock, logo),
          node('div', 'delve-cablebox-lists-info', parts.heading, parts.name, parts.text)),
        parts.body, node('div', 'delve-cablebox-program-actions', parts.buttons, parts.label), nameBox.element);
      screen.hidden = true;
      return screen;
    }

    const countText = ({ channels }) => 'Contains ' + channels.length + (channels.length === 1 ? ' channel.' : ' channels.');
    const heart = () => cablePathIcon(cableHeartPath());
    function drawRows() {
      const lists = favorites.lists(), highlighted = rows.isInRows() ? lists[rows.selected()] : null;
      parts.name.textContent = highlighted ? highlighted.name + ': ' + countText(highlighted) : '';
      parts.text.replaceChildren(...(highlighted ? ['Select this list to edit it.'] : []),
        ...(highlighted && favorites.canCreate() ? [document.createElement('br'), 'Select NEW to add a new list.'] : []));
      parts.body.replaceChildren(...lists.map((each, index) => cableMouseTarget(
        node('div', 'delve-cablebox-lists-row' + (each === highlighted ? ' delve-cablebox-lists-row--on' : ''), each.name),
        { point: () => { rows.select(index); render(); } })));
    }
    function drawList() {
      parts.name.textContent = list.name;
      parts.text.replaceChildren(countText(list), document.createElement('br'), 'Select an icon below to modify this list.');
      parts.body.replaceChildren('To add channels to this list, select the ', heart(),
        ' below. You can also add a channel to your Favorite List from a program information screen by selecting the ', heart(), ' .');
    }
    function render() {
      if (!isOpen()) return;
      if (list) list = favorites.find(list.id);   // its channels and name can have changed
      parts.clock.textContent = cableTimeNow();
      parts.heading.hidden = !!list;
      parts.body.className = 'delve-cablebox-lists-body delve-cablebox-lists-body--' + (list ? 'text' : 'rows');
      (list ? drawList : drawRows)();
      const isOnButtons = !!list || !rows.isInRows();
      parts.buttons.replaceChildren(...buttonNames().map(name => cableMouseTarget(
        node('div', 'delve-cablebox-program-button' + (isOnButtons && name === button ? ' delve-cablebox-program-button--on' : ''), buttons()[name].text || cableButtonIcon(name)),
        { point: () => { if (!list) rows.leaveRows(); button = name; render(); } })));
      parts.label.textContent = isOnButtons ? buttons()[button].label : '';
    }

    // Opening a list makes it the active one.
    function openList(opened) {
      list = opened;
      favorites.activate(list);
      button = 'favorite';
      render();
    }
    function openRows() {
      list = null;
      button = 'back';
      const lists = favorites.lists();
      rows = createCablePagedRows({ rowsPerPage: cableFavoriteListLimit(), count: () => favorites.lists().length, selected: lists.indexOf(favorites.active()) });
      render();
    }
    function open() {
      if (!ensureScreen()) return;
      document.body.appendChild(screen);   // over the Main Menu
      screen.hidden = false;
      openRows();
      clearInterval(refreshTimer);
      refreshTimer = setInterval(render, REFRESH_MS);
    }
    function close() {
      clearInterval(refreshTimer);
      closeDeleteBox();
      if (!screen) return;
      nameBox.close();
      screen.hidden = true;
    }
    const isOpen = () => !!screen && !screen.hidden;

    // The box that asks before a list is deleted, in the look of the reminder boxes.
    let deleteBox = null, choices = [], choiceIndex = 0;
    const isAskingToDelete = () => !!deleteBox;
    function chooseAt(index) {
      choiceIndex = Math.max(0, Math.min(choices.length - 1, index));
      choices.forEach(({ element }, each) => element.classList.toggle('delve-cablebox-reminder-row--on', each === choiceIndex));
    }
    function askToDelete() {
      const choice = (icon, label, press) => ({ element: node('div', 'delve-cablebox-reminder-button', cableButtonIcon(icon), node('div', '', label)), press });
      choices = [
        choice('deleteList', 'Delete', () => { favorites.remove(list); openRows(); }),
        choice('cancel', "Don't Delete", () => {}),
      ];
      deleteBox = node('div', 'delve-cablebox-reminder',
        node('div', 'delve-cablebox-reminder-heading', 'DELETE THIS LIST?'), node('div', 'delve-cablebox-reminder-title', list.name),
        node('div', 'delve-cablebox-reminder-choices', ...choices.map(({ element }, index) => cableMouseTarget(element, { point: () => chooseAt(index) }))));
      document.body.appendChild(deleteBox);
      chooseAt(choices.length - 1);
    }
    function closeDeleteBox() {
      if (deleteBox) deleteBox.remove();
      deleteBox = null;
    }
    function deleteBoxKey(name) {
      if (name === 'ArrowUp' || name === 'ArrowDown') chooseAt(choiceIndex + (name === 'ArrowDown' ? 1 : -1));
      else if (name === 'Escape') closeDeleteBox();
      else if (name === 'Enter') {
        closeDeleteBox();
        choices[choiceIndex].press();
      }
    }

    // A key while the page is open: its menu name and the key itself.
    function key(name, pressedKey) {
      if (isAskingToDelete()) { deleteBoxKey(name); return; }
      if (nameBox.isOpen()) { nameBox.key(name, pressedKey); return; }
      if (name === 'Escape') { buttons().back.press(); return; }
      if (!list && name in rows.moves) {
        const wasInRows = rows.isInRows();
        rows.moves[name]();
        if (wasInRows && !rows.isInRows()) button = buttonNames().at(-1);
      } else if ((name === 'ArrowLeft' || name === 'ArrowRight') && (list || !rows.isInRows())) {
        const names = buttonNames();
        button = names[names.indexOf(button) + (name === 'ArrowRight' ? 1 : -1)] || button;
      } else if (name === 'Enter') {
        if (!list && rows.isInRows()) openList(favorites.lists()[rows.selected()]);
        else buttons()[button].press();
        return;
      }
      render();
    }
    const isNaming = () => isOpen() && nameBox.isOpen();
    return { open, close, isOpen, isNaming, isTyping: () => isNaming() && nameBox.isTyping(), isAskingToDelete, showsList: () => !!list, key, render };
  }
  // The pages of rows over a strip of buttons, this one and Saved Search (998), or over a key line: Messages (141).
  function cableRowPageCss() {
    return `.delve-cablebox-lists {
  --u: var(--cb-u);
  position: fixed; inset: var(--cb-top) var(--cb-right) var(--cb-bottom) var(--cb-left); z-index: 2147483645; visibility: visible !important;
  display: grid; grid-template-rows: var(--cb-header-height) minmax(0, 1fr) var(--cb-actions-height); background: var(--cb-bar);
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.2 var(--cb-font); text-align: left;
}
.delve-cablebox-lists[hidden] { display: none; }
.delve-cablebox-lists-panel { display: grid; grid-template-rows: var(--cb-header-rows); min-height: 0; min-width: 0; }
.delve-cablebox-lists-bar {
  display: flex; align-items: last baseline; gap: var(--cb-bar-gap); padding: var(--cb-bar-padding);
  background: var(--cb-bar); border-bottom: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-lists-site { flex: 1; font-size: var(--cb-size-name); font-weight: bold; line-height: 1; }
.delve-cablebox-lists-logo { height: calc(var(--u) * 8); image-rendering: pixelated; }
.delve-cablebox-lists-info {
  padding: var(--cb-info-padding); background: linear-gradient(var(--cb-info-dark), var(--cb-info-light));
  color: var(--cb-info-text); line-height: var(--cb-info-line-height); min-height: 0; overflow: hidden;
}
.delve-cablebox-lists-heading { display: flex; align-items: center; justify-content: center; gap: var(--cb-heading-icon-gap); margin-left: calc(var(--u) - var(--cb-text-left)); }
.delve-cablebox-lists-heading > svg { flex: none; width: var(--cb-heading-icon-size); height: var(--cb-heading-icon-size); }
.delve-cablebox-lists-heading[hidden] { display: none; }
.delve-cablebox-lists-name { color: var(--cb-highlight); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-lists-body { min-height: 0; border-top: var(--cb-divider-width) solid var(--cb-divider); }
.delve-cablebox-lists-body--rows { display: grid; grid-template-rows: repeat(${cableFavoriteListLimit()}, minmax(0, 1fr)); }
.delve-cablebox-lists--key-line { grid-template-rows: var(--cb-header-height) minmax(0, 1fr) 6.6%; }
.delve-cablebox-lists--key-line > .delve-cablebox-lists-body--rows { grid-template-rows: repeat(${cableScrollingRowCount()}, minmax(0, 1fr)); }
.delve-cablebox-lists-body--text { padding: calc(var(--u) * 1.4) calc(var(--cb-width) * 0.09) 0 var(--cb-text-left); }
.delve-cablebox-lists-body--text > svg { width: 1.1em; height: 1em; vertical-align: -0.12em; }
.delve-cablebox-lists-row {
  display: flex; align-items: center; padding: 0 var(--cb-text-left); background: var(--cb-program); border-bottom: var(--cb-line-width) solid var(--cb-line);
}
.delve-cablebox-saved-kind { margin-left: auto; }
.delve-cablebox-lists-row--on { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
.delve-cablebox-lists .delve-cablebox-program-button { font-size: var(--cb-size-hint); font-weight: bold; }
${cableButtonStripCss()}
`;
  }
