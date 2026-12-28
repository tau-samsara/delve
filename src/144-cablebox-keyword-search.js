  // ---------------------------------------------------------------------------
  // Cable box Keyword Search (from the Search Menu): letters to type and Search Now, then a page with every showing in the next
  // 14 days whose title or description has words starting with the typed ones. It shares Title Search's look (64).
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableKeywordSearch({ keyLines, schedule, seriesTitles, marksOf, visibleChannels, savedSearches, showInfo }) {
    const REFRESH_MS = 15000, AHEAD_MS = cableListingsAheadMs(), RESULT_ROWS = 7, DESCRIPTIONS_WAIT_MS = 15000;
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const DELETE = 'Delete', SPACE = 'Space';
    const KEYS = [[DELETE, SPACE], ...['ABCDEF', 'GHIJKL', 'MNOPQR', 'STUVWX', 'YZ1234', '567890'].map(letters => [...letters])];
    const LETTERS_PER_WIDE_KEY = 3;
    const TIPS = ['Enter a partial word (ex.: AMER) for more results.', 'Enter a complete word (ex.: AMERICAN) or multiple words for fewer results.'];
    const SORTS = { title: (a, b) => a.sortKey.localeCompare(b.sortKey) || a.program.start - b.program.start, date: (a, b) => a.program.start - b.program.start };
    const BUTTONS = [
      { name: 'Go Back', press: () => goBack() },
      { name: 'Sort Results', press: () => sortResults() },
      { name: 'Save Search', press: () => saveSearch() },
    ];
    const KEYWORD_CSS = `
.delve-cablebox-keyword .delve-cablebox-search-heads > span { border-left-color: transparent; }
.delve-cablebox-keyword .delve-cablebox-search-heads > span:last-child { display: flex; justify-content: space-between; padding-right: var(--search-right); }
.delve-cablebox-keyword .delve-cablebox-search-keys { grid-template-columns: 1fr 1fr; }
.delve-cablebox-keyword .delve-cablebox-search-result { justify-content: space-between; gap: calc(var(--u) * 2); padding-right: var(--search-right); }
.delve-cablebox-keyword .delve-cablebox-search-result > span:last-child { flex: none; }
.delve-cablebox-keyword-now { padding: calc(var(--u) * 1.6) var(--search-right) 0 calc(var(--u) * 3.2); min-width: 0; }
.delve-cablebox-keyword-button {
  padding: calc(var(--u) * 0.28) calc(var(--u) * 1); text-align: center; white-space: nowrap; background: var(--cb-button);
  border: calc(var(--u) * 0.5) solid var(--cb-line); border-radius: 999px;
}
.delve-cablebox-keyword-button > svg { width: 1em; height: 1em; margin-right: 0.4em; vertical-align: -0.12em; }
.delve-cablebox-keyword-button--on { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
.delve-cablebox-keyword-button--off { color: color-mix(in srgb, currentColor, transparent 60%); text-shadow: none; }
.delve-cablebox-keyword-tips { margin-top: calc(var(--u) * 1.6); }
.delve-cablebox-keyword-tips > div:first-child { text-align: center; }
.delve-cablebox-keyword-tips > div:not(:first-child) { padding-left: 0.8em; text-indent: -0.8em; }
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
      const style = document.createElement('style');
      style.textContent = KEYWORD_CSS;
      root.appendChild(style);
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
        now: cableMouseTarget(node('div', 'delve-cablebox-keyword-button', cablePathIcon(cableMagnifierPath()), 'Search Now'), { point: () => { focus = 'now'; render(); } }),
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
      parts.tips = node('div', 'delve-cablebox-keyword-now', parts.now,
        node('div', 'delve-cablebox-keyword-tips', node('div', '', 'Search Tips:'), ...TIPS.map(tip => node('div', '', '\u2022 ' + tip))));
      parts.entry = node('div', 'delve-cablebox-search-entry');
      parts.body = node('div', 'delve-cablebox-search-body', parts.entry);
      screen = node('div', 'delve-cablebox-search delve-cablebox-keyword',
        node('div', 'delve-cablebox-search-bar', node('span', 'delve-cablebox-search-name', 'Spelunkr'),
          node('span', 'delve-cablebox-search-heading', cablePathIcon(cableMagnifierPath()), 'Keyword Search'), parts.clock, logo),
        node('div', 'delve-cablebox-search-info', parts.title, parts.channel, parts.slot, parts.icons.element, parts.desc),
        node('div', 'delve-cablebox-search-heads', node('div', ''), node('span', ''), node('span', '', parts.count, parts.sort)),
        parts.body, parts.more);
      screen.hidden = true;
      return screen;
    }

    let text = '', focus = 'text';   // or 'letters' and 'now'; on the results page 'results' and 'buttons'
    let keyRow = 1, keyColumn = 0;
    let showsResults = false, isFromSavedSearch = false, isSearching = false, searchCount = 0;
    let results = [], sort = 'title', button = 0, resultIndex = 0, firstShown = 0;
    let notice = '';   // after Save Search, until the next key

    const typedWords = () => cablePlainWords(text).trim().split(' ').filter(Boolean);
    const searchableWords = (title, description) => ' ' + cablePlainWords(title + ' ' + description);
    const wordsByProgram = new Map();
    const programKey = (channel, program) => channel.id + '\n' + cableProgramKey(program);
    const upcoming = channel => {
      const now = Date.now();
      return schedule.programs(channel.id, now, now + AHEAD_MS).filter(({ title }) => title !== cableLockedTitle());
    };
    // Descriptions of the programs not read yet.
    const readWords = () => Promise.all(visibleChannels().map(async channel => {
      const unread = upcoming(channel).filter(program => !wordsByProgram.has(programKey(channel, program)));
      const descriptions = unread.length ? await cableWithinTime(schedule.programDescriptions(channel, unread), DESCRIPTIONS_WAIT_MS).catch(() => null) : null;
      if (descriptions) unread.forEach(program => wordsByProgram.set(programKey(channel, program), searchableWords(program.title, descriptions.get(cableProgramKey(program)))));
    }));
    function findResults() {
      const wanted = typedWords().map(word => ' ' + word);
      results = visibleChannels().flatMap(channel => {
        const matches = new Map();
        const isMatch = program => {
          const key = programKey(channel, program);
          if (!matches.has(key)) {
            const words = wordsByProgram.get(key) || searchableWords(program.title, '');
            matches.set(key, wanted.every(word => words.includes(word)));
          }
          return matches.get(key);
        };
        return upcoming(channel).filter(isMatch).map(program => ({ channel, program, title: program.title, sortKey: cableTitleSortKey(program.title) }));
      }).sort(SORTS[sort]);
    }
    async function searchNow() {
      if (!typedWords().length) return;
      const search = ++searchCount;
      showsResults = isSearching = true;
      results = [];
      sort = 'title';
      focus = 'results';
      button = resultIndex = firstShown = 0;
      render();
      await schedule.load();
      await readWords();
      if (search !== searchCount) return;
      isSearching = false;
      findResults();
      if (!results.length) focus = 'buttons';
      render();
    }
    // New listings, or time passing: the highlighted showing stays highlighted while it is listed.
    async function refresh() {
      if (!isOpen()) return;
      if (showsResults && !isSearching) {
        const search = searchCount;
        await readWords();
        if (search !== searchCount || !isOpen()) return;
        const highlighted = results[resultIndex];
        findResults();
        const index = highlighted ? results.findIndex(({ channel, program }) => channel.id === highlighted.channel.id && program.start === highlighted.program.start) : 0;
        highlightResult(index === -1 ? resultIndex : index);
        if (!results.length) focus = 'buttons';
      }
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
      parts.title.textContent = entry ? series.title : 'Keyword: ' + text;
      parts.channel.textContent = entry ? cableChannelNumber(entry.channel) + ' ' + entry.channel.name : '';
      parts.slot.textContent = entry ? cableTimeSlot(entry.program.start, entry.program.end) : showsResults ? notice : 'Enter a word, then select Search Now.';
      parts.desc.textContent = details ? cableDescription(series.lead, details) : '';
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
      parts.now.classList.toggle('delve-cablebox-keyword-button--on', focus === 'now');
      parts.now.classList.toggle('delve-cablebox-keyword-button--off', !typedWords().length);
      parts.count.textContent = parts.sort.textContent = '';
    }
    // In the text box the letter keys type.
    function drawKeyLine() {
      const typing = isTyping(), hasMore = showsResults && firstShown + RESULT_ROWS < results.length;
      const hints = typing ? [['Search Now', [{ always: 'Enter' }]]] : [['Move', ['up', 'left', 'down', 'right']], ['Select', ['select'], 'left']];
      keyLines.draw(parts.keyLine, { hints, escape: typing ? 'Letters' : 'Back', hasPages: hasPages(), showsAllKeys: !typing });
      const moreArrow = () => cableMouseTarget(cableMoreIcon('M0 0h22.7L11.35 10.7z'), { press: () => turnPage(1) });
      parts.more.replaceChildren(...(hasMore ? [moreArrow()] : []), parts.keyLine);
    }
    function render() {
      if (!isOpen()) return;
      parts.clock.textContent = cableTimeNow();
      parts.text.classList.toggle('delve-cablebox-search-text--on', isTyping());
      parts.text.replaceChildren(node('span', '', text), ...(isTyping() ? [node('span', 'delve-cablebox-search-cursor', '_')] : []));
      const left = showsResults ? [parts.text, parts.buttons] : [parts.text, parts.wideKeys, parts.letters];
      if (parts.entry.childElementCount !== left.length) {
        parts.entry.replaceChildren(...left);
        parts.body.replaceChildren(parts.entry, showsResults ? parts.results : parts.tips);
      }
      parts.text.scrollLeft = parts.text.scrollWidth;   // a long entry shows its end
      if (showsResults) renderResults();
      else renderEntry();
      renderInfo();
      drawKeyLine();
    }

    // With a saved keyword, straight to its results.
    function open(savedKeyword = '') {
      if (!ensureScreen()) return;
      document.body.appendChild(screen);   // over the Saved Search page
      root.classList.add('delve-cablebox-search-open');
      screen.hidden = false;
      text = savedKeyword;
      isFromSavedSearch = !!savedKeyword;
      showsResults = false;
      focus = 'text';
      keyRow = 1;
      keyColumn = 0;
      notice = '';
      render();
      clearInterval(refreshTimer);
      refreshTimer = setInterval(refresh, REFRESH_MS);
      if (savedKeyword) searchNow();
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
    const hasPages = () => showsResults && results.length > RESULT_ROWS;

    // From the results to the typed word, or to the Saved Search page they were opened from.
    function goBack() {
      if (!showsResults || isFromSavedSearch) { close(); return; }
      searchCount++;
      showsResults = false;
      focus = 'text';
    }
    function sortResults() {
      if (isSearching) return;
      sort = sort === 'title' ? 'date' : 'title';
      results.sort(SORTS[sort]);
      resultIndex = firstShown = 0;
    }
    function saveSearch() {
      notice = savedSearches.save(text.trim(), 'keyword') ? 'Search saved.' : 'Your list of saved searches is full.';
    }

    const setText = changed => { text = changed.slice(0, cableSearchLength()); };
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
      ArrowRight: () => { if (keyColumn + 1 < KEYS[keyRow].length) keyColumn++; else focus = 'now'; },
    };
    // In the text box the keyboard types, so Enter and Down keep their own meaning there whatever the menu keys are.
    function keyInText(name, pressedKey) {
      if (pressedKey.length === 1) type(pressedKey);
      else if (pressedKey === 'Enter') searchNow();
      else if (pressedKey === 'ArrowDown' || name === 'ArrowDown' || name === 'Escape') focus = 'letters';
    }
    function keyInEntry(name, pressedKey) {
      if (pressedKey === 'Backspace') press(DELETE);
      else if (isTyping()) keyInText(name, pressedKey);
      else if (name === 'Escape') goBack();
      else if (name === 'Enter' && focus === 'now') searchNow();
      else if (name === 'Enter') press(KEYS[keyRow][keyColumn]);
      else if (focus === 'now' && name === 'ArrowLeft') focus = 'letters';
      else if (focus === 'letters' && name in LETTER_MOVES) LETTER_MOVES[name]();
    }

    // Another page of results, with the highlight on the same row.
    function turnPage(direction) {
      if (!hasPages()) return;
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
