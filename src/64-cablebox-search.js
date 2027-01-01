  // ---------------------------------------------------------------------------
  // Cable box Title Search (from the Search Menu): letters type while the text box is selected; below it, letters or special
  // characters to pick with the menu keys, and on the right the matching program titles of the next 14 days. Select on a title opens its program screen.
  // With Series Titles on, a series is one result, found by its own name and not its episodes', and opens its earliest showing.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableTitleSearch({ keyLines, schedule, seriesTitles, marksOf, visibleChannels, savedSearches, showInfo }) {
    const REFRESH_MS = 15000, REDRAW_MS = 250;
    const AHEAD_MS = cableListingsAheadMs();
    const RESULT_ROWS = 7;
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const BACKSPACE = 'Backspace', SPACE = ' ', SWITCH_PAGE = 'SwitchPage', SAVE = 'Save';
    const LETTER_ROWS = ['ABCDEF', 'GHIJKL', 'MNOPQR', 'STUVWX', 'YZ1234', '567890'];
    const SYMBOL_ROWS = ['!"#$%&', '\'()*+,', '-./:;<', '=>?@[\\', ']^_`{|', '}~'];
    const COLUMNS = 6;
    const WIDE_KEYS = [BACKSPACE, SPACE, SWITCH_PAGE, SAVE];
    const LETTER_PAGE = [WIDE_KEYS, ...LETTER_ROWS.map(letters => [...letters])];
    const SYMBOL_PAGE = [WIDE_KEYS, ...SYMBOL_ROWS.map(symbols => [...symbols])];
    const node = (tag, className, text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text != null) element.textContent = text;
      return element;
    };

    let screen = null, parts = null, refreshTimer = 0;
    function ensureScreen() {
      if (screen || !document.body) return screen;
      addCableSearchStyle();
      parts = {
        clock: node('span', 'delve-cablebox-search-clock'),
        title: node('div', 'delve-cablebox-search-info-title'),
        channel: node('div', 'delve-cablebox-search-info-channel'),
        slot: node('div', 'delve-cablebox-search-info-slot'),
        icons: createCableProgramIcons('delve-cablebox-search-icons'),
        desc: node('div', 'delve-cablebox-search-info-desc'),
        text: node('div', 'delve-cablebox-search-text'),
        results: node('div', 'delve-cablebox-search-results'),
        more: node('div', 'delve-cablebox-search-more'),
        keyLine: node('div', 'delve-cablebox-key-line'),
      };
      const logo = node('img', 'delve-cablebox-search-logo');
      logo.src = LOGO_URL;
      logo.alt = '';
      const heading = node('span', 'delve-cablebox-search-heading');
      heading.append(cablePathIcon(cableMagnifierPath()), 'Title Search');
      const bar = node('div', 'delve-cablebox-search-bar');
      bar.append(node('span', 'delve-cablebox-search-name', 'Spelunkr'), heading, parts.clock, logo);
      const info = node('div', 'delve-cablebox-search-info');
      info.append(parts.title, parts.channel, parts.slot, parts.icons.element, parts.desc);
      const heads = node('div', 'delve-cablebox-search-heads');
      heads.append(node('div'), node('span', '', 'Title'), node('span', '', 'Results'));

      const keyElement = name => {
        const element = node('div', 'delve-cablebox-search-key', name === SPACE ? 'Sp' : name);
        if (name === BACKSPACE) element.replaceChildren(cablePathIcon('M18 0v24L6 12z'));
        element.dataset.key = name;
        return cableMouseTarget(element, { point: () => pointAtKey(name) });
      };
      cableMouseTarget(parts.text, { press: () => { focus = 'text'; render(); } });
      const wideKeys = node('div', 'delve-cablebox-search-keys');
      parts.switchPage = keyElement(SWITCH_PAGE);
      parts.save = keyElement(SAVE);
      wideKeys.append(keyElement(BACKSPACE), keyElement(SPACE), parts.switchPage, parts.save);
      const keyGrid = rows => {
        const grid = node('div', 'delve-cablebox-search-letters');
        grid.append(...rows.flatMap(row => [...row]).map(keyElement));
        return grid;
      };
      parts.letters = keyGrid(LETTER_ROWS);
      parts.symbols = keyGrid(SYMBOL_ROWS);
      const entry = node('div', 'delve-cablebox-search-entry');
      entry.append(parts.text, wideKeys, parts.letters, parts.symbols);
      const body = node('div', 'delve-cablebox-search-body');
      body.append(entry, parts.results);

      screen = node('div', 'delve-cablebox-search');
      screen.hidden = true;
      screen.append(bar, info, heads, body, parts.more);
      document.body.appendChild(screen);
      return screen;
    }

    const withoutAccents = cableWithoutAccents, plainWords = cablePlainWords;
    // Punctuation kept, with curly quotes and long dashes as the keyboard types them.
    const exactWords = title => withoutAccents(title).replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"')
      .replace(/[\u2010-\u2015]/g, '-').replace(/\s+/g, ' ');
    // Every title once, with its current or next showing: [{ title, channel, program }].
    function readShowings() {
      const now = Date.now(), byTitle = new Map();
      for (const channel of visibleChannels()) {
        for (const program of schedule.programs(channel.id, now, now + AHEAD_MS)) {
          if (program.title === cableLockedTitle()) continue;
          const known = byTitle.get(program.title);
          if (!known || program.start < known.program.start) byTitle.set(program.title, { title: program.title, channel, program });
        }
      }
      return [...byTitle.values()];
    }
    // What can be found, by its name: the series with Series Titles on, else the title. A to Z.
    function nameShowings() {
      return seriesTitles.eachSeriesOnce(showings, seriesFoundSoon).map(entry => {
        const name = entry.series || entry.title;
        return { ...entry, name, words: plainWords(name).trim() + ' ', exact: exactWords(name).trim() + ' ', sortKey: cableTitleSortKey(name) };
      }).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
    }

    let text = '', showings = [], named = [], results = [];
    let notice = '';   // after Save, until the next key
    let focus = 'text';   // or 'letters' or 'results'
    let resultIndex = 0, firstShown = 0, keyPage = LETTER_PAGE, keyRow = 1, keyColumn = 0;
    function findResults() {
      const hasSymbol = /[^\p{L}\p{N} ]/u.test(text);
      const wanted = (hasSymbol ? exactWords : plainWords)(text).trimStart();
      results = wanted ? named.filter(entry => (hasSymbol ? entry.exact : entry.words).includes(wanted)) : [];
    }
    // More line-ups are read. The highlighted title, or its series, stays highlighted while it is listed.
    function seriesFound() {
      if (!isOpen()) return;
      const highlighted = results[resultIndex];
      named = nameShowings();
      findResults();
      const index = highlighted ? results.findIndex(({ name, title }) => name === highlighted.name || title === highlighted.title) : 0;
      highlightResult(index === -1 ? resultIndex : index);
      if (!results.length && focus === 'results') focus = 'letters';
      render();
    }
    const seriesFoundSoon = cableAtMostEvery(REDRAW_MS, seriesFound);
    function setText(changed) {
      text = changed.slice(0, cableSearchLength());
      if (focus === 'results') focus = 'letters';
      resultIndex = firstShown = 0;
      findResults();
    }
    // New listings, or time passing.
    function refresh() {
      if (!isOpen()) return;
      showings = readShowings();
      seriesFound();
    }
    function highlightResult(index) {
      resultIndex = Math.max(0, Math.min(results.length - 1, index));
      firstShown = Math.max(resultIndex - RESULT_ROWS + 1, Math.min(firstShown, resultIndex));
    }

    function renderInfo() {
      const entry = focus === 'results' ? results[resultIndex] : null;
      const details = entry && schedule.programDetails(entry.channel, entry.program, render);
      parts.icons.show(details, entry ? marksOf(entry.channel, entry.program) : {});
      if (!entry) {
        parts.title.textContent = 'Title: ' + text;
        parts.channel.textContent = '';
        parts.slot.textContent = notice ? notice : results.length ? 'Select any listing to see program information.' : focus === 'text' ? 'Type a title.' : 'Select a letter.';
        parts.desc.textContent = results.length && !notice ? 'You may change your title entry at any time.' : '';
        return;
      }
      const { start, end } = entry.program;
      const series = seriesTitles.shown(entry.channel, entry.title, render);
      parts.title.textContent = series.title;
      parts.channel.textContent = cableChannelNumber(entry.channel) + ' ' + entry.channel.name;
      parts.slot.textContent = cableTimeSlot(start, end);
      parts.desc.textContent = details ? cableDescription(series.lead, details) : '';
    }
    function renderResults() {
      const shown = results.slice(firstShown, firstShown + RESULT_ROWS).map((entry, offset) => {
        const row = node('div', 'delve-cablebox-search-result');
        row.classList.toggle('delve-cablebox-search-result--movie', !!schedule.movieGenres(entry.channel, entry.program, render));
        row.classList.toggle('delve-cablebox-search-result--on', focus === 'results' && firstShown + offset === resultIndex);
        row.appendChild(node('span', '', seriesTitles.shown(entry.channel, entry.title, render).title));
        return cableMouseTarget(row, { point: () => { focus = 'results'; highlightResult(firstShown + offset); render(); }, highlightsFirst: true });
      });
      if (!results.length && text.trim() && schedule.isReady()) shown.push(node('div', 'delve-cablebox-search-none', 'No titles found'));
      parts.results.replaceChildren(...shown);
      parts.more.replaceChildren(...(firstShown + RESULT_ROWS < results.length ? [moreArrow()] : []), parts.keyLine);
    }
    // In the text box the letter keys type.
    function drawKeyLine() {
      const hints = focus === 'text' ? (results.length ? [['Results', [{ always: 'Enter' }]]] : [])
        : [['Move', ['up', 'left', 'down', 'right']], ['Select', ['select'], 'left']];
      keyLines.draw(parts.keyLine, { hints, escape: focus === 'text' ? 'Letters' : 'Back', hasPages: results.length > RESULT_ROWS, showsAllKeys: focus !== 'text' });
    }
    const moreArrow = () => cableMouseTarget(cableMoreIcon('M0 0h22.7L11.35 10.7z'), { press: () => turnPage(1) });
    function render() {
      if (!isOpen()) return;
      parts.clock.textContent = cableTimeNow();
      const typing = focus === 'text';
      parts.text.classList.toggle('delve-cablebox-search-text--on', typing);
      parts.text.replaceChildren(node('span', '', text), ...(typing ? [node('span', 'delve-cablebox-search-cursor', '_')] : []));
      parts.text.scrollLeft = parts.text.scrollWidth;   // a long entry shows its end
      parts.letters.hidden = keyPage !== LETTER_PAGE;
      parts.symbols.hidden = keyPage !== SYMBOL_PAGE;
      parts.switchPage.textContent = keyPage === LETTER_PAGE ? '?!&' : 'ABC';
      parts.save.classList.toggle('delve-cablebox-search-key--off', !text.trim());
      const highlightedKey = focus === 'letters' ? keyPage[keyRow][keyColumn] : null;
      screen.querySelectorAll('.delve-cablebox-search-key').forEach(element =>
        element.classList.toggle('delve-cablebox-search-key--on', element.dataset.key === highlightedKey));
      renderInfo();
      renderResults();
      drawKeyLine();
    }

    function open(startText = '') {
      if (!ensureScreen()) return;
      document.body.appendChild(screen);   // over the Saved Search page
      root.classList.add('delve-cablebox-search-open');
      screen.hidden = false;
      keyPage = LETTER_PAGE;
      keyRow = 1;
      keyColumn = 0;
      focus = 'text';
      showings = readShowings();
      named = nameShowings();
      notice = '';
      setText(startText);
      render();
      clearInterval(refreshTimer);
      refreshTimer = setInterval(refresh, REFRESH_MS);
      schedule.load().then(refresh);
    }
    function close() {
      clearInterval(refreshTimer);
      if (!isOpen()) return;
      root.classList.remove('delve-cablebox-search-open');
      screen.hidden = true;
    }
    const isOpen = () => !!screen && !screen.hidden;
    const isTyping = () => focus === 'text';

    const otherPage = () => (keyPage === LETTER_PAGE ? SYMBOL_PAGE : LETTER_PAGE);
    function press(name) {
      if (name === SAVE) saveSearch();
      else if (name === SWITCH_PAGE) keyPage = otherPage();
      else setText(name === BACKSPACE ? text.slice(0, -1) : text + name);
    }
    function saveSearch() {
      const search = text.trim();
      if (search) notice = savedSearches.save(search) ? 'Search saved.' : 'Your list of saved searches is full.';
    }
    const isOnPage = (page, name) => page.some(row => row.includes(name));
    function type(character) {
      const plain = character.normalize('NFD')[0].toUpperCase();
      if (isOnPage(LETTER_PAGE, plain) || isOnPage(SYMBOL_PAGE, plain)) setText(text + plain);
    }
    function goToResults() {
      if (results.length) focus = 'results';
    }
    function pointAtKey(name) {
      notice = '';
      focus = 'letters';
      keyRow = keyPage.findIndex(row => row.includes(name));
      keyColumn = keyPage[keyRow].indexOf(name);
      render();
    }
    // Another page of results, with the highlight on the same row; typing goes on.
    function turnPage(direction) {
      const row = resultIndex - firstShown;
      firstShown = Math.max(0, Math.min(firstShown + direction * RESULT_ROWS, results.length - RESULT_ROWS));
      highlightResult(firstShown + row);
      render();
    }
    // Between the wide keys and the letters, to the key above or below the middle of this one.
    function moveToRow(row) {
      const widthOf = index => (index === 0 ? COLUMNS / WIDE_KEYS.length : 1);
      keyColumn = Math.floor((keyColumn + 0.5) * widthOf(keyRow) / widthOf(row));
      keyRow = row;
    }
    function moveOnLetters(name) {
      if (name === 'ArrowUp' && keyRow === 0) focus = 'text';
      else if (name === 'ArrowUp') moveToRow(keyRow - 1);
      else if (name === 'ArrowDown') moveToRow(Math.min(keyPage.length - 1, keyRow + 1));
      else if (name === 'ArrowLeft') keyColumn = Math.max(0, keyColumn - 1);
      else if (name === 'ArrowRight' && keyColumn + 1 < keyPage[keyRow].length) keyColumn++;
      else if (name === 'ArrowRight') goToResults();
      keyColumn = Math.min(keyColumn, keyPage[keyRow].length - 1);   // the last row of symbols is short
    }
    const RESULT_MOVES = { ArrowUp: -1, ArrowDown: 1, PageUp: -RESULT_ROWS, PageDown: RESULT_ROWS };

    // In the text box the keyboard types, so Enter and Down keep their own meaning there whatever the menu keys are.
    function keyInText(name, pressedKey) {
      if (pressedKey.length === 1) type(pressedKey);
      else if (pressedKey === 'Enter') goToResults();
      else if (pressedKey === 'ArrowDown' || name === 'ArrowDown' || name === 'Escape') focus = 'letters';
    }
    // A key while the search is open: its menu name and the key itself.
    function key(name, pressedKey) {
      notice = '';
      if (pressedKey === 'Backspace') setText(text.slice(0, -1));
      else if (focus === 'text') keyInText(name, pressedKey);
      else if (name === 'Escape') { close(); return; }
      else if ((name === 'Enter' || name === 'Info') && focus === 'results') showInfo(results[resultIndex].channel, results[resultIndex].program);
      else if (name === 'Enter') press(keyPage[keyRow][keyColumn]);
      else if (focus === 'results' && name === 'ArrowLeft') focus = 'letters';
      else if (focus === 'results' && name in RESULT_MOVES) highlightResult(resultIndex + RESULT_MOVES[name]);
      else if (focus === 'letters' && name.startsWith('Arrow')) moveOnLetters(name);
      render();
    }
    schedule.onUpdate(refresh);
    return { open, close, isOpen, isTyping, hasPages: () => results.length > RESULT_ROWS, turnPage, key, render };
  }
