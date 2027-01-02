  // ---------------------------------------------------------------------------
  // Search: a button on the bar over the guide opens a popup that finds channels, and series, people, programs and movies of the next
  // 14 days (168 finds them). Each program is listed once per channel, soonest first. The window and its rows look like Program list's (1495).
  // Main site only. Hoisted functions only: 14-cablebox.js returns before this file runs. 62-start.js starts it.
  // ---------------------------------------------------------------------------
  function guideSearchCss() {
    return `
.delve-programs .delve-search-bar { display: block; }
.delve-search-line { display: flex; flex-wrap: wrap; gap: 8px; }
.delve-search-line .delve-select { flex: 0 1 200px; width: auto; height: 42px; min-height: 42px; }
.delve-search-bar .ssearch-input { display: block; flex: 1 1 220px; box-sizing: border-box; min-width: 0; height: 42px; min-height: 42px; margin: 0; padding: 0 12px; border: 0; border-radius: 0; box-shadow: inset 0 0 0 1px var(--border-color, #2a3a6a); background: var(--8s-deep, var(--bg-deep, #060b1e)); color: var(--text, #e8eaf0); font: inherit; font-size: 18px; line-height: 42px; }
.delve-search-bar .ssearch-input:focus-visible { outline: 2px solid var(--cyan, #00ccdd); outline-offset: 2px; }
.delve-search-bar .delve-programs-count { min-height: 1.4em; margin-top: 8px; }
.delve-search-channel { display: flex; align-items: center; gap: 8px; }
.delve-search-icon { flex: none; width: 24px; height: 24px; }
.delve-search-where { display: block; font-size: 14px; opacity: .8; }
.delve-program-details .delve-search-channel { margin-bottom: 12px; color: var(--gold, #ffd740); font-size: 22px; }
.delve-search .delve-programs-info { scrollbar-color: var(--border-color, #2a3a6a) transparent; }
.delve-search-season { min-height: 36px; font-size: 18px; }
.delve-search-back { min-height: 32px; margin-bottom: 12px; padding: 0 12px; }
.delve-search :is(.delve-search-tune, .delve-tape-save) { min-height: 36px; margin: 0 8px 14px 0; padding: 0 14px; text-transform: uppercase; }
@media (max-width: 768px) {
  .delve-search .delve-head .delve-title { order: 0; flex-basis: 0; }
  .delve-search-line .delve-select { flex-grow: 1; }
}
`;
  }

  function startGuideSearch() {
    const MOST_RESULTS = 200, LATER_TIMES = 3;
    const hasTwoPanels = window.matchMedia('(min-width: 769px)');
    hasTwoPanels.addEventListener('change', () => { if (isOpen()) { const reopened = selected; select(null); render(); select(reopened); } });
    const isOpen = () => !!scrim && !scrim.hidden;
    let scrim = null, input = null, genreSelect = null, count = null, list = null, info = null, lastFocus = null;
    let results = null, selected = null;

    function build() {
      scrim = el('div', 'delve-changelog-scrim');
      scrim.addEventListener('click', event => { if (event.target === scrim) close(); });
      const box = el('div', 'delve-changelog delve-programs delve-search');
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-label', 'Search');
      const head = el('div', 'delve-head'), closeButton = el('button', 'delve-close bbtn bbtn-outline', '✕');
      closeButton.type = 'button';
      closeButton.setAttribute('aria-label', 'Close search');
      closeButton.addEventListener('click', close);
      head.append(el('h2', 'delve-title', 'SEARCH'), closeButton);
      const searchBar = el('div', 'delve-programs-bar delve-search-bar'), line = el('div', 'delve-search-line');
      input = el('input', 'ssearch-input');
      input.type = 'search';
      input.placeholder = 'Channel, program or person';
      input.setAttribute('aria-label', 'Search channels, programs and people');
      input.addEventListener('input', searchChanged);
      genreSelect = makeGenreSelect();
      line.append(genreSelect, input);
      ['keydown', 'keyup', 'keypress'].forEach(type => line.addEventListener(type, event => event.stopPropagation()));   // typing must not trigger the site's keys
      count = el('div', 'delve-programs-count');
      count.setAttribute('aria-live', 'polite');
      searchBar.append(line, count);
      const panels = el('div', 'delve-programs-panels');
      list = el('div', 'delve-programs-body');
      info = el('div', 'delve-programs-info');
      panels.append(list, info);
      box.append(head, searchBar, panels);
      scrim.append(box);
      root.append(scrim);
      results = createGuideSearchResults({ changed: cableAtMostEvery(250, () => { if (isOpen()) render(); }) });
    }
    function makeGenreSelect() {
      const select = el('select', 'delve-select bbtn bbtn-outline');
      select.setAttribute('aria-label', 'Programs, series or movies');
      select.append(new Option('All programs', ''), new Option('All series', 'series'), new Option('All movies', 'all'), ...cableMovieGenres().map(({ key, name }) => new Option(name, key)));
      select.addEventListener('change', () => {
        if (movieGenre()) results.readMovies();
        searchChanged();
      });
      return select;
    }
    const isSeriesOnly = () => genreSelect.value === 'series';
    const movieGenre = () => (isSeriesOnly() ? '' : genreSelect.value);
    function searchChanged() {
      select(null);
      render();
      list.scrollTop = 0;
    }

    const counted = (number, noun, plural = noun + 's') => number + ' ' + (number === 1 ? noun : plural);
    function countText(found, isCut) {
      const genre = movieGenre(), programCount = found.titled.length + found.described.length;
      const counts = [
        found.channels.length && counted(found.channels.length, 'channel'),
        found.series.length && counted(found.series.length, 'series', 'series'),
        found.people.length && counted(found.people.length, 'person', 'people'),
      ].filter(Boolean);
      if (results.programStatus() === 'loading') return [...counts, 'Loading programs…'].join(' • ');
      if (results.programStatus() === 'unknown') return [...counts, "Couldn't load the programs. Try again later."].join(' • ');
      if (isSeriesOnly()) return seriesCountText(found.series.length, isCut);
      const status = genre ? results.movieStatus() : results.detailStatus();
      if (programCount || (!counts.length && status !== 'loading')) counts.push(counted(programCount, genre ? 'movie' : 'program') + ' in the next 14 days' + (isCut ? ' (first ' + MOST_RESULTS + ' shown)' : ''));
      if (status === 'loading') counts.push(genre ? 'Finding movies…' : 'Loading series, people and descriptions…');
      if (status === 'unknown') counts.push(genre ? "Couldn't check every program." : "Couldn't load some series, people and descriptions.");
      return counts.join(' • ');
    }
    function seriesCountText(number, isCut) {
      if (results.detailStatus() === 'loading') return 'Loading series…';
      const text = counted(number, 'series', 'series') + ' in the next 14 days' + (isCut ? ' (first ' + MOST_RESULTS + ' shown)' : '');
      return text + (results.detailStatus() === 'unknown' ? " • Couldn't load some series." : '');
    }
    // What was opened stays open while more is found.
    function render() {
      const isSearching = !!cablePlainWords(input.value).trim() || !!genreSelect.value;
      const found = results.find(input.value, genreSelect.value);
      const { channels, series, people, titled, described } = found;
      const roomForPeople = Math.max(0, MOST_RESULTS - channels.length - series.length - titled.length);
      const shown = [...channels, ...series, ...people.slice(0, roomForPeople), ...titled, ...described].slice(0, MOST_RESULTS);
      const isCut = shown.length < channels.length + series.length + people.length + titled.length + described.length;
      const openDetails = selected && selected.row.querySelector(':scope > .delve-program-details'), { scrollTop } = list;
      count.textContent = isSearching ? countText(found, isCut) : '';
      const inDescription = new Set(described);
      list.replaceChildren(...shown.map(result => makeRow(result, { onClick: toggle, note: inDescription.has(result) ? ' • in the description' : '' })));
      if (selected && !shown.includes(selected)) select(null);
      if (selected) {
        markSelected(selected, true);
        if (openDetails) selected.row.append(openDetails);
      }
      list.scrollTop = scrollTop;
    }

    const titleText = ({ title, series }) => (settings.seriesTitles && series) || title;
    const timeText = ({ start }) => (start <= Date.now() ? 'On now' : showingTime(start));
    function channelName(channel) {
      const name = el('span', 'delve-search-channel'), icon = cableChannelIcon(channel, 'delve-search-icon');
      name.append(cableChannelNumber(channel), ...(icon ? [icon] : []), channel.name);
      return name;
    }
    function twoLines(title, below) {
      const name = el('span', 'delve-program-title', title);
      name.append(el('span', 'delve-search-where', below));
      return name;
    }
    // A result's two parts: what it is, and its time or kind.
    function rowParts(result, note) {
      if (result.kind === 'channel') return [channelName(result.channel), 'Channel'];
      if (result.kind === 'series') return [twoLines(result.name, counted(result.listed.length, 'episode') + ' on ' + counted(result.channelCount, 'channel')), 'Series'];
      if (result.kind === 'person') return [twoLines(result.name, counted(result.listed.length, 'program')), 'Person'];
      const next = results.nextShowing(result);
      return [twoLines(result.shownTitle || titleText(result), cableChannelNumber(result.channel) + ' ' + result.channel.name + note), next ? timeText(next) : ''];
    }
    function makeRow(result, { onClick, note = '' }) {
      const row = el('div', 'delve-program'), button = el('button', 'delve-program-row'), [name, meta] = rowParts(result, note);
      button.type = 'button';
      button.append(name, el('span', 'delve-program-meta', meta));
      button.addEventListener('click', () => onClick(result));
      row.append(button);
      result.row = row;
      markSelected(result, false);
      return row;
    }
    const rowButton = ({ row }) => row.querySelector('.delve-program-row');
    function markSelected(result, isSelected) {
      const button = rowButton(result);
      button.classList.toggle('delve-program-row--selected', isSelected);
      button.setAttribute(hasTwoPanels.matches ? 'aria-pressed' : 'aria-expanded', String(isSelected));
    }
    function toggle(result) { select(result === selected && !hasTwoPanels.matches ? null : result); }
    function select(result) {
      if (selected) {
        markSelected(selected, false);
        closeUnder(selected);
      }
      selected = result;
      info.replaceChildren();
      if (!selected) return;
      markSelected(selected, true);
      (hasTwoPanels.matches ? info : selected.row).append(makeDetails(selected));
      info.scrollTop = 0;
    }
    function closeUnder({ row }) { row.querySelector(':scope > .delve-program-details')?.remove(); }

    function makeDetails(result) {
      if (result.kind === 'series' || result.kind === 'person') return makeGroup(result);
      const details = el('div', 'delve-program-details'), tuneButton = el('button', 'bbtn bbtn-gold delve-search-tune', 'Tune to channel');
      tuneButton.type = 'button';
      tuneButton.addEventListener('click', () => tune(result.channel));
      details.append(channelName(result.channel), tuneButton);
      if (result.kind === 'program') addProgram(details, result);
      else addChannel(details, result.channel);
      return details;
    }
    // A series' episodes or a person's programs. One opens in the list's place, or under its row on a phone.
    function makeGroup({ kind, name, listed }) {
      const isSeries = kind === 'series', details = el('div', 'delve-program-details');
      const facts = (isSeries ? 'Series · ' : '') + counted(listed.length, isSeries ? 'episode' : 'program') + ' in the next 14 days';
      const episodeTitle = ({ number, episode, title }) => [number, episode || title].filter(Boolean).join(' ');
      const entries = listed.map(program => ({ ...program, shownTitle: isSeries ? episodeTitle(program) : program.title }));
      let opened = null;
      function openUnder(entry) {
        const isClosing = entry === opened;
        if (opened) { closeUnder(opened); markSelected(opened, false); }
        opened = isClosing ? null : entry;
        if (!opened) return;
        opened.row.append(makeDetails(opened));
        markSelected(opened, true);
      }
      function openInPlace(entry) {
        const { scrollTop } = info, backButton = el('button', 'bbtn bbtn-outline delve-search-back', '‹ ' + name), entryDetails = makeDetails(entry);
        backButton.type = 'button';
        backButton.setAttribute('aria-label', 'Back to ' + name);
        backButton.addEventListener('click', () => {
          info.replaceChildren(details);
          info.scrollTop = scrollTop;
          rowButton(entry).focus({ preventScroll: true });
        });
        entryDetails.prepend(backButton);
        info.replaceChildren(entryDetails);
        info.scrollTop = 0;
        backButton.focus({ preventScroll: true });
      }
      const onClick = entry => (hasTwoPanels.matches ? openInPlace : openUnder)(entry);
      const rowsOf = listedEntries => listedEntries.map(entry => makeRow(entry, { onClick })), seasons = isSeries ? bySeason(entries) : [];
      details.append(el('h3', 'delve-program-heading', name), el('p', 'delve-program-facts', facts), ...(seasons.length > 1 ? makeSeasons(seasons, rowsOf) : rowsOf(entries)));
      return details;
    }
    // [[season, its episodes]] in order; the episodes without a season come last, under ''.
    function bySeason(episodes) {
      const seasons = new Map(), withoutSeason = [];
      episodes.forEach(entry => {
        const [, season] = /^S(\d+)/.exec(entry.number) || [];
        if (!season) withoutSeason.push(entry);
        else if (seasons.has(season)) seasons.get(season).push(entry);
        else seasons.set(season, [entry]);
      });
      return [...seasons, ...(withoutSeason.length ? [['', withoutSeason]] : [])];
    }
    // An expander for each season. The one with the next episode on starts open.
    function makeSeasons(seasons, rowsOf) {
      const firstStart = episodes => Math.min(...episodes.map(episode => results.nextShowing(episode)?.start ?? Infinity));
      const soonest = Math.min(...seasons.map(([, episodes]) => firstStart(episodes)));
      return seasons.flatMap(([season, episodes]) => {
        const heading = el('button', 'delve-group-head delve-search-season'), body = el('div', 'delve-group-body');
        heading.type = 'button';
        heading.innerHTML = GROUP_ARROW;
        heading.prepend(el('span', '', (season ? 'Season ' + season : 'Other episodes') + ' (' + episodes.length + ')'));
        body.append(...rowsOf(episodes));
        const setOpen = isExpanded => { heading.setAttribute('aria-expanded', String(isExpanded)); body.hidden = !isExpanded; };
        setOpen(firstStart(episodes) === soonest);
        heading.addEventListener('click', () => setOpen(body.hidden));
        return [heading, body];
      });
    }
    function addChannel(details, channel) {
      if (channel.description) details.append(el('p', '', channel.description));
      const playing = results.playingOn(channel);
      if (playing) details.append(el('p', 'delve-program-next', 'On now: ' + titleText(playing)));
    }
    function addProgram(details, program) {
      const { channel, title, showings } = program, lead = settings.seriesTitles ? cableEpisodeLead(program) : '';
      const [next, ...later] = showings.filter(({ end }) => end > Date.now());
      if (!next) return;
      const seconds = (next.end - next.start) / 1000;
      const facts = el('p', 'delve-program-facts', programFacts({ duration: seconds })), description = el('p', '', 'Loading…');
      details.append(el('h3', 'delve-program-heading', titleText(program)), facts, description, el('p', 'delve-program-next', next.start <= Date.now() ? 'On now' : 'Next on: ' + showingTime(next.start)));
      if (later.length) {
        const more = later.length - LATER_TIMES;
        details.append(el('p', '', 'Also on: ' + later.slice(0, LATER_TIMES).map(({ start }) => showingTime(start)).join(', ') + (more > 0 ? ' and ' + more + ' more' : '')));
      }
      findProgram(channel.id, title, seconds).then(({ item, detail }) => {
        if (item) facts.textContent = programFacts(item);
        description.textContent = [lead, (detail && detail.description) || 'No description available.'].filter(Boolean).join(' ');
        const links = makeLinks(detail, item, 'delve-program-links'), tapeButton = makeTapeButton({ item, detail });
        if (tapeButton) details.querySelector('.delve-search-tune').after(tapeButton);
        if (links) details.append(links);
      }).catch(err => {
        console.warn('[delve] data.spelunkr.tv line-up not loaded; Search details unavailable', err);
        description.textContent = "Couldn't load the details.";
      });
    }
    function tune(channel) {
      const row = guideRows().find(({ dataset }) => dataset.channel === channel.id), cell = row && row.querySelector('.grid-channel-info');
      if (!cell) { warnMissing('.grid-channel-info', 'Search: Tune to channel'); return; }
      close();
      cell.click();
    }

    function open() {
      if (!scrim) build();
      lastFocus = document.activeElement;
      scrim.hidden = false;
      results.read();
      render();
      input.focus({ preventScroll: true });
      input.select();
    }
    function close() {
      if (!scrim || scrim.hidden) return;
      scrim.hidden = true;
      if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
    }
    return { open };
  }
