  // ---------------------------------------------------------------------------
  // Cable box search pages, shared by Keyword Search (144) and Actor/Director Search (146): a page to type on, with letters to pick, and a
  // results page with Go Back, Sort Results and Save Search. They have Title Search's look (64).
  // 14-cablebox.js returns before this file runs; its searches call these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function cableSearchRowCount() { return 7; }
  // search: { className, heading, label, savedKind, textLength, createSide, resultsFor, load, find }. load reads what find needs; find gives the
  // matching showings [{ channel, program }], of which each program's first is listed; resultsFor names what they are for. createSide gives the typing page's right side:
  // { element, canFocus, draw(isOn), key(name), enterFromText, textChanged, textHint, info, focusAfterResults, hasPages, hasMore, turnPage, open, refresh }.
  function createCableSearchPages({ keyLines, schedule, seriesTitles, marksOf, savedSearches, showInfo }, search) {
    const REFRESH_MS = 15000, RESULT_ROWS = cableSearchRowCount();
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const DELETE = 'Delete', SPACE = 'Space';
    const KEYS = [[DELETE, SPACE], ...['ABCDEF', 'GHIJKL', 'MNOPQR', 'STUVWX', 'YZ1234', '567890'].map(letters => [...letters])];
    const LETTERS_PER_WIDE_KEY = 3;
    const SORTS = { title: (a, b) => a.sortKey.localeCompare(b.sortKey) || a.program.start - b.program.start, date: (a, b) => a.program.start - b.program.start };
    const BUTTONS = [
      { name: 'Go Back', press: () => goBack() },
      { name: 'Sort Results', press: () => sortResults() },
      { name: 'Save Search', press: () => saveSearch() },
    ];
    const STYLE_ID = 'delve-cablebox-search-pages-style';
    const PAGES_CSS = `
.delve-cablebox-search-pages .delve-cablebox-search-heads > span { border-left-color: transparent; }
.delve-cablebox-search-pages .delve-cablebox-search-heads > span:last-child { display: flex; justify-content: space-between; padding-right: var(--search-right); }
.delve-cablebox-search-pages .delve-cablebox-search-keys { grid-template-columns: 1fr 1fr; }
.delve-cablebox-search-pages .delve-cablebox-search-result { justify-content: space-between; gap: calc(var(--u) * 2); padding-right: var(--search-right); }
.delve-cablebox-search-pages .delve-cablebox-search-result > span:last-child { flex: none; }
.delve-cablebox-keyword-button {
  padding: calc(var(--u) * 0.28) calc(var(--u) * 1); text-align: center; white-space: nowrap; background: var(--cb-button);
  border: calc(var(--u) * 0.5) solid var(--cb-line); border-radius: 999px;
}
.delve-cablebox-keyword-button > svg { width: 1em; height: 1em; margin-right: 0.4em; vertical-align: -0.12em; }
.delve-cablebox-keyword-button--on { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
.delve-cablebox-keyword-buttons { display: grid; align-content: start; gap: calc(var(--u) * 1.4); padding: calc(var(--u) * 1.4) calc(var(--u) * 0.8); }
.delve-cablebox-keyword-buttons > .delve-cablebox-keyword-button { padding-inline: 0; font-size: 0.85em; }
`;
    const node = (tag, className, ...content) => {
      const element = document.createElement(tag);
      element.className = className;
      element.append(...content);
      return element;
    };

    let screen = null, parts = null, refreshTimer = 0;
    function ensureScreen() {
      if (screen || !document.body) return screen;
      addCableSearchStyle();
      if (!document.getElementById(STYLE_ID)) {
        const style = document.createElement('style');
        style.id = STYLE_ID;
        style.textContent = PAGES_CSS;
        root.appendChild(style);
      }
      parts = {
        clock: node('span', 'delve-cablebox-search-clock'),
        title: node('div', 'delve-cablebox-search-info-title'),
        channel: node('div', 'delve-cablebox-search-info-channel'),
        slot: node('div', 'delve-cablebox-search-info-slot'),
        icons: createCableProgramIcons('delve-cablebox-search-icons'),
        desc: node('div', 'delve-cablebox-search-info-desc'),
        count: node('span', 'delve-cablebox-keyword-count'),
        sort: node('span', 'delve-cablebox-keyword-sort'),
        text: cableMouseTarget(node('div', 'delve-cablebox-search-text'), { press: () => { if (!showsResults) { focus = 'text'; render(); } } }),
        results: node('div', 'delve-cablebox-search-results'),
        more: node('div', 'delve-cablebox-search-more'),
        keyLine: node('div', 'delve-cablebox-key-line'),
      };
      const logo = node('img', 'delve-cablebox-search-logo');
      logo.src = LOGO_URL;
      logo.alt = '';
      const keyElement = name => {
        const element = node('div', 'delve-cablebox-search-key', name);
        element.dataset.key = name;
        return cableMouseTarget(element, { point: () => pointAtKey(name) });
      };
      const [wideKeys, ...letterRows] = KEYS;
      parts.wideKeys = node('div', 'delve-cablebox-search-keys', ...wideKeys.map(keyElement));
      parts.letters = node('div', 'delve-cablebox-search-letters', ...letterRows.flat().map(keyElement));
      parts.buttons = node('div', 'delve-cablebox-keyword-buttons', ...BUTTONS.map(({ name }, index) =>
        cableMouseTarget(node('div', 'delve-cablebox-keyword-button', name), { point: () => { focus = 'buttons'; button = index; render(); } })));
      parts.entry = node('div', 'delve-cablebox-search-entry');
      parts.body = node('div', 'delve-cablebox-search-body', parts.entry);
      screen = node('div', 'delve-cablebox-search delve-cablebox-search-pages ' + search.className,
        node('div', 'delve-cablebox-search-bar', node('span', 'delve-cablebox-search-name', 'Spelunkr'),
          node('span', 'delve-cablebox-search-heading', cablePathIcon(cableMagnifierPath()), search.heading), parts.clock, logo),
        node('div', 'delve-cablebox-search-info', parts.title, parts.channel, parts.slot, parts.icons.element, parts.desc),
        node('div', 'delve-cablebox-search-heads', node('div', ''), node('span', ''), node('span', '', parts.count, parts.sort)),
        parts.body, parts.more);
      screen.hidden = true;
      return screen;
    }

    let text = '', focus = 'text';   // or 'letters' and 'side'; on the results page 'results' and 'buttons'
    let keyRow = 1, keyColumn = 0;
    let showsResults = false, isFromSavedSearch = false, isSearching = false, searchCount = 0;
    let results = [], sort = 'title', button = 0, resultIndex = 0, firstShown = 0;
    let notice = '';   // after Save Search, until the next key

    const side = search.createSide({ text: () => text, render, showResults, focus: () => { focus = 'side'; } });
    const programOf = ({ program }) => cableProgramKey(program);
    function eachProgramOnce(showings) {
      const firstShowings = new Map();
      for (const showing of showings) {
        const known = firstShowings.get(programOf(showing));
        if (!known || showing.program.start < known.program.start) firstShowings.set(programOf(showing), showing);
      }
      return [...firstShowings.values()];
    }
    function findResults() {
      results = eachProgramOnce(search.find(text)).map(entry => ({ ...entry, title: entry.program.title, sortKey: cableTitleSortKey(entry.program.title) })).sort(SORTS[sort]);
    }
    async function showResults() {
      const thisSearch = ++searchCount;
      showsResults = isSearching = true;
      results = [];
      sort = 'title';
      focus = 'results';
      button = resultIndex = firstShown = 0;
      render();
      await schedule.load();
      await search.load();
      if (thisSearch !== searchCount) return;
      isSearching = false;
      findResults();
      if (!results.length) focus = 'buttons';
      render();
    }
    // New listings, or time passing: the highlighted program stays highlighted while it is listed.
    async function refresh() {
      if (!isOpen()) return;
      if (showsResults && !isSearching) {
        const thisSearch = searchCount;
        await search.load();
        if (thisSearch !== searchCount || !isOpen()) return;
        const highlighted = results[resultIndex];
        findResults();
        const index = highlighted ? results.findIndex(result => programOf(result) === programOf(highlighted)) : 0;
        highlightResult(index === -1 ? resultIndex : index);
        if (!results.length) focus = 'buttons';
      } else if (!showsResults) side.refresh();
      render();
    }
    function highlightResult(index) {
      resultIndex = Math.max(0, Math.min(results.length - 1, index));
      firstShown = Math.max(resultIndex - RESULT_ROWS + 1, Math.min(firstShown, resultIndex));
    }

    function renderInfo() {
      const entry = focus === 'results' ? results[resultIndex] : null;
      const details = entry && schedule.programDetails(entry.channel, entry.program, render);
      parts.icons.show(details, entry ? marksOf(entry.channel, entry.program) : {});
      const series = entry && seriesTitles.shown(entry.channel, entry.title, render);
      const info = showsResults ? { slot: notice, desc: '' } : side.info(isTyping());
      parts.title.textContent = entry ? series.title : search.label + ': ' + (showsResults ? search.resultsFor(text) : text);
      parts.channel.textContent = entry ? cableChannelNumber(entry.channel) + ' ' + entry.channel.name : '';
      parts.slot.textContent = entry ? cableTimeSlot(entry.program.start, entry.program.end) : info.slot;
      parts.desc.textContent = details ? cableDescription(series.lead, details) : entry ? '' : info.desc;
    }
    const airing = ({ start }) => cableDateAfterTime(start).trim() || cableClockTime(new Date(start));
    function renderResults() {
      const shown = results.slice(firstShown, firstShown + RESULT_ROWS).map((entry, offset) => {
        const row = node('div', 'delve-cablebox-search-result', node('span', '', seriesTitles.shown(entry.channel, entry.title, render).title), node('span', '', airing(entry.program)));
        row.classList.toggle('delve-cablebox-search-result--movie', !!schedule.movieGenres(entry.channel, entry.program, render));
        row.classList.toggle('delve-cablebox-search-result--on', focus === 'results' && firstShown + offset === resultIndex);
        return cableMouseTarget(row, { point: () => { focus = 'results'; highlightResult(firstShown + offset); render(); }, highlightsFirst: true });
      });
      if (!results.length && !isSearching) shown.push(node('div', 'delve-cablebox-search-none', 'No programs found'));
      parts.results.replaceChildren(...shown);
      parts.count.textContent = isSearching ? 'Searching...' : results.length + (results.length === 1 ? ' result' : ' results');
      parts.sort.textContent = isSearching ? '' : 'Sorted by ' + sort;
      [...parts.buttons.children].forEach((element, index) => element.classList.toggle('delve-cablebox-keyword-button--on', focus === 'buttons' && index === button));
    }
    function renderEntry() {
      const highlightedKey = focus === 'letters' ? KEYS[keyRow][keyColumn] : null;
      parts.entry.querySelectorAll('.delve-cablebox-search-key').forEach(element =>
        element.classList.toggle('delve-cablebox-search-key--on', element.dataset.key === highlightedKey));
      side.draw(focus === 'side');
      parts.count.textContent = parts.sort.textContent = '';
    }
    // In the text box the letter keys type.
    function drawKeyLine() {
      const typing = isTyping(), hasMore = showsResults ? firstShown + RESULT_ROWS < results.length : side.hasMore();
      const hints = typing ? side.textHint() : [['Move', ['up', 'left', 'down', 'right']], ['Select', ['select'], 'left']];
      keyLines.draw(parts.keyLine, { hints, escape: typing ? 'Letters' : 'Back', hasPages: hasPages(), showsAllKeys: !typing });
      const moreArrow = () => cableMouseTarget(cableMoreIcon('M0 0h22.7L11.35 10.7z'), { press: () => turnPage(1) });
      parts.more.replaceChildren(...(hasMore ? [moreArrow()] : []), parts.keyLine);
    }
    function render() {
      if (!isOpen()) return;
      if (focus === 'side' && !side.canFocus()) focus = 'letters';   // its names are gone
      parts.clock.textContent = cableTimeNow();
      parts.text.classList.toggle('delve-cablebox-search-text--on', isTyping());
      parts.text.replaceChildren(node('span', '', text), ...(isTyping() ? [node('span', 'delve-cablebox-search-cursor', '_')] : []));
      const left = showsResults ? [parts.text, parts.buttons] : [parts.text, parts.wideKeys, parts.letters];
      if (parts.entry.childElementCount !== left.length) {
        parts.entry.replaceChildren(...left);
        parts.body.replaceChildren(parts.entry, showsResults ? parts.results : side.element);
      }
      parts.text.scrollLeft = parts.text.scrollWidth;   // a long entry shows its end
      if (showsResults) renderResults();
      else renderEntry();
      renderInfo();
      drawKeyLine();
    }

    // With a saved search's text; when that opens on its results, Esc there closes the page.
    function open(savedText = '', { opensResults = false } = {}) {
      if (!ensureScreen()) return;
      document.body.appendChild(screen);   // over the Saved Search page
      root.classList.add('delve-cablebox-search-open');
      screen.hidden = false;
      text = savedText;
      isFromSavedSearch = opensResults;
      showsResults = false;
      focus = 'text';
      keyRow = 1;
      keyColumn = 0;
      notice = '';
      side.open();
      render();
      clearInterval(refreshTimer);
      refreshTimer = setInterval(refresh, REFRESH_MS);
      if (opensResults) showResults();
    }
    function close() {
      clearInterval(refreshTimer);
      searchCount++;
      if (!isOpen()) return;
      root.classList.remove('delve-cablebox-search-open');
      screen.hidden = true;
    }
    const isOpen = () => !!screen && !screen.hidden;
    const isTyping = () => focus === 'text';
    const hasPages = () => (showsResults ? results.length > RESULT_ROWS : side.hasPages());

    // From the results to the typing page, or to the Saved Search page they were opened from.
    function goBack() {
      if (!showsResults || isFromSavedSearch) { close(); return; }
      searchCount++;
      showsResults = false;
      focus = side.focusAfterResults;
    }
    function sortResults() {
      if (isSearching) return;
      sort = sort === 'title' ? 'date' : 'title';
      results.sort(SORTS[sort]);
      resultIndex = firstShown = 0;
    }
    function saveSearch() {
      notice = savedSearches.save(text.trim(), search.savedKind) ? 'Search saved.' : 'Your list of saved searches is full.';
    }

    function setText(changed) {
      text = changed.slice(0, search.textLength);
      side.textChanged();
    }
    function press(name) {
      if (name === DELETE) setText(text.slice(0, -1));
      else setText(text + (name === SPACE ? ' ' : name));
    }
    function type(character) {
      const plain = character.normalize('NFD')[0].toUpperCase();
      if (plain === ' ' || parts.letters.textContent.includes(plain)) setText(text + plain);
    }
    function pointAtKey(name) {
      focus = 'letters';
      keyRow = KEYS.findIndex(row => row.includes(name));
      keyColumn = KEYS[keyRow].indexOf(name);
      render();
    }
    // Between the wide keys and the letters, to the key above or below the middle of this one.
    function moveToRow(row) {
      if (keyRow === 0 && row > 0) keyColumn = keyColumn * LETTERS_PER_WIDE_KEY + 1;
      else if (keyRow > 0 && row === 0) keyColumn = Math.floor(keyColumn / LETTERS_PER_WIDE_KEY);
      keyRow = row;
    }
    const LETTER_MOVES = {
      ArrowUp: () => { if (keyRow === 0) focus = 'text'; else moveToRow(keyRow - 1); },
      ArrowDown: () => moveToRow(Math.min(KEYS.length - 1, keyRow + 1)),
      ArrowLeft: () => { keyColumn = Math.max(0, keyColumn - 1); },
      ArrowRight: () => { if (keyColumn + 1 < KEYS[keyRow].length) keyColumn++; else if (side.canFocus()) focus = 'side'; },
    };
    // In the text box the keyboard types, so Enter and Down keep their own meaning there whatever the menu keys are.
    function keyInText(name, pressedKey) {
      if (pressedKey.length === 1) type(pressedKey);
      else if (pressedKey === 'Enter') side.enterFromText();
      else if (pressedKey === 'ArrowDown' || name === 'ArrowDown' || name === 'Escape') focus = 'letters';
    }
    function keyInEntry(name, pressedKey) {
      if (pressedKey === 'Backspace') press(DELETE);
      else if (isTyping()) keyInText(name, pressedKey);
      else if (name === 'Escape') goBack();
      else if (focus === 'side' && name === 'ArrowLeft') focus = 'letters';
      else if (focus === 'side') side.key(name);
      else if (name === 'Enter') press(KEYS[keyRow][keyColumn]);
      else if (focus === 'letters' && name in LETTER_MOVES) LETTER_MOVES[name]();
    }

    // Another page of results, with the highlight on the same row.
    function turnPage(direction) {
      if (!hasPages()) return;
      if (!showsResults) { side.turnPage(direction); render(); return; }
      const row = resultIndex - firstShown;
      firstShown = Math.max(0, Math.min(firstShown + direction * RESULT_ROWS, results.length - RESULT_ROWS));
      highlightResult(firstShown + row);
      render();
    }
    const RESULT_MOVES = { ArrowUp: -1, ArrowDown: 1, PageUp: -RESULT_ROWS, PageDown: RESULT_ROWS };
    function keyInResults(name) {
      const entry = results[resultIndex];
      if (name === 'Escape') goBack();
      else if (focus === 'buttons') {
        if (name === 'Enter') BUTTONS[button].press();
        else if (name === 'ArrowUp') button = Math.max(0, button - 1);
        else if (name === 'ArrowDown') button = Math.min(BUTTONS.length - 1, button + 1);
        else if (name === 'ArrowRight' && results.length) focus = 'results';
      } else if (name === 'ArrowLeft') focus = 'buttons';
      else if (name in RESULT_MOVES) highlightResult(resultIndex + RESULT_MOVES[name]);
      else if (entry && (name === 'Enter' || name === 'Info')) showInfo(entry.channel, entry.program);
    }
    // A key while the search is open: its menu name and the key itself.
    function key(name, pressedKey) {
      notice = '';
      if (showsResults) keyInResults(name);
      else keyInEntry(name, pressedKey);
      render();
    }
    schedule.onUpdate(refresh);
    return { open, close, isOpen, isTyping, showsResults: () => isOpen() && showsResults, hasPages, turnPage, key, render };
  }
