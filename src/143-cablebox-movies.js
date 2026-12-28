  // ---------------------------------------------------------------------------
  // Cable box Movies (from the Search Menu): the genres with movies in the next 14 days, and each genre's movies, A to Z, with
  // their next airing and channel. 142-cablebox-movie-lookup.js finds the movies.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function startCableMovies({ keyLines, schedule, marksOf, visibleChannels, showInfo }) {
    const REFRESH_MS = 15000, AHEAD_MS = cableListingsAheadMs(), ROWS = cableScrollingRowCount();
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const ALL = { key: 'all', name: 'All Movies' };
    const MOVIES_CSS = `
.delve-cablebox-movies {
  --u: var(--cb-u);
  position: fixed; inset: var(--cb-top) var(--cb-right) var(--cb-bottom) var(--cb-left); z-index: 2147483645; visibility: visible !important;
  display: grid; grid-template-rows: var(--cb-header-height) 6.5% minmax(0, 1fr) 6.6%; background: var(--cb-bar);
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.2 var(--cb-font); text-align: left;
}
.delve-cablebox-movies[hidden] { display: none; }
.delve-cablebox-movies-channel { grid-column: 1 / 3; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-movies-channel:empty { display: none; }
.delve-cablebox-movies-desc { grid-column: 1 / 3; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; }
.delve-cablebox-movies-head {
  display: flex; align-items: center; justify-content: space-between; gap: calc(var(--u) * 2); padding: 0 calc(var(--cb-width) * 0.075) 0 var(--cb-text-left);
  border-top: var(--cb-divider-width) solid var(--cb-divider); line-height: calc(var(--u) * 4); white-space: nowrap;
}
.delve-cablebox-movies-head svg { width: var(--cb-list-icon-size); height: var(--cb-list-icon-size); margin-right: var(--cb-list-icon-gap); vertical-align: -0.3em; }
.delve-cablebox-movies-rows { display: grid; grid-template-rows: repeat(${ROWS}, minmax(0, 1fr)); min-height: 0; }
.delve-cablebox-movies-row {
  display: grid; grid-template-columns: minmax(0, 1fr) 30% 20%; align-items: center; gap: calc(var(--u) * 2); min-width: 0; min-height: 0;
  padding: 0 calc(var(--u) * 2) 0 var(--cb-text-left); background: var(--cb-program); border-bottom: var(--cb-line-width) solid var(--cb-bar); white-space: nowrap;
}
.delve-cablebox-movies-row > span { overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-movies-row--genre { grid-template-columns: minmax(0, 1fr); }
.delve-cablebox-movies-row--movie { background: var(--cb-movie); }
.delve-cablebox-movies-row--on { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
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
      addCableProgramHeaderStyle();
      const style = document.createElement('style');
      style.textContent = MOVIES_CSS;
      root.appendChild(style);
      parts = {
        clock: node('span', 'delve-cablebox-movies-clock'),
        title: node('div', 'delve-cablebox-program-title'),
        channel: node('div', 'delve-cablebox-movies-channel'),
        slot: node('div', 'delve-cablebox-program-slot'),
        icons: createCableProgramIcons('delve-cablebox-program-icons'),
        desc: node('div', 'delve-cablebox-movies-desc'),
        heading: node('span', 'delve-cablebox-movies-heading'),
        count: node('span', 'delve-cablebox-movies-count'),
        rows: node('div', 'delve-cablebox-movies-rows'),
        keyLine: node('div', 'delve-cablebox-key-line'),
      };
      const logo = node('img', 'delve-cablebox-program-logo');
      logo.src = LOGO_URL;
      logo.alt = '';
      const head = node('div', 'delve-cablebox-movies-head', node('span', '', cablePathIcon(cableMovieCameraPath()), parts.heading), parts.count);
      screen = node('div', 'delve-cablebox-movies',
        node('div', 'delve-cablebox-program-panel',
          node('div', 'delve-cablebox-program-bar', node('span', 'delve-cablebox-program-name', 'Spelunkr'), parts.clock, logo),
          node('div', 'delve-cablebox-program-info', parts.title, parts.channel, parts.slot, parts.icons.element, parts.desc)),
        head, parts.rows, parts.keyLine);
      screen.hidden = true;
      return screen;
    }

    let movies = [];   // [{ title, channel, program, genres }], A to Z, each title once with its current or next showing
    let openGenre = null, genreRows = null, movieRows = null;
    function readMovies() {
      const now = Date.now(), byTitle = new Map();
      for (const channel of visibleChannels()) {
        const seen = new Set();
        for (const program of schedule.programs(channel.id, now, now + AHEAD_MS)) {
          const { title } = program, key = cableProgramKey(program);
          if (seen.has(key)) continue;
          seen.add(key);
          const genres = schedule.movieGenres(channel, program, refresh);
          const known = byTitle.get(title);
          if (genres && (!known || program.start < known.program.start)) byTitle.set(title, { title, channel, program, genres });
        }
      }
      movies = [...byTitle.values()].map(movie => ({ ...movie, sortKey: cableTitleSortKey(movie.title) })).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
    }
    const isIn = (movie, genre) => genre.key === ALL.key || movie.genres.includes(genre.key);
    const listedGenres = () => (movies.length ? [ALL, ...cableMovieGenres().filter(genre => movies.some(movie => isIn(movie, genre)))] : []);
    const listedMovies = () => movies.filter(movie => isIn(movie, openGenre));
    const rows = () => (openGenre ? movieRows : genreRows);
    const highlightedMovie = () => (openGenre ? listedMovies()[movieRows.selected()] : null);

    // New listings, newly found movies, or time passing: the highlight stays on its genre and movie.
    function refresh() {
      if (!isOpen()) return;
      const genre = listedGenres()[genreRows.selected()], movie = highlightedMovie();
      readMovies();
      const keep = (list, items, isSame) => { const index = items.findIndex(isSame); list.select(index === -1 ? list.selected() : index); };
      if (genre) keep(genreRows, listedGenres(), ({ key: each }) => each === genre.key);
      if (movie) keep(movieRows, listedMovies(), ({ title }) => title === movie.title);
      render();
    }

    function renderInfo() {
      const movie = highlightedMovie(), genre = listedGenres()[genreRows.selected()];
      const details = movie && schedule.programDetails(movie.channel, movie.program, render);
      parts.icons.show(details, movie ? marksOf(movie.channel, movie.program) : {});
      parts.title.textContent = movie ? movie.title : genre && !openGenre ? genre.name : '';
      parts.channel.textContent = movie ? cableChannelNumber(movie.channel) + ' ' + movie.channel.name : '';
      parts.slot.textContent = movie ? cableTimeSlot(movie.program.start, movie.program.end) : '';
      parts.desc.textContent = details ? cableDescription('', details) : genre && !openGenre ? 'View the upcoming movies in this category.' : '';
    }
    function movieRow({ title, channel, program }) {
      return node('div', 'delve-cablebox-movies-row delve-cablebox-movies-row--movie', node('span', '', title),
        node('span', '', cableChannelNumber(channel) + ' ' + channel.name), node('span', '', cableClockTime(new Date(program.start)) + cableDateAfterTime(program.start)));
    }
    const genreRow = ({ name }) => node('div', 'delve-cablebox-movies-row delve-cablebox-movies-row--genre', node('span', '', name));
    function render() {
      if (!isOpen()) return;
      const list = rows(), start = list.firstShown(), items = openGenre ? listedMovies() : listedGenres();
      const isFinding = !schedule.isReady() || schedule.isFindingMovies();
      parts.clock.textContent = cableTimeNow();
      parts.heading.textContent = openGenre ? openGenre.name : 'Movies';
      parts.count.textContent = isFinding ? 'Finding movies...' : !movies.length ? 'No movies found' : openGenre ? items.length + (items.length === 1 ? ' movie' : ' movies') : '';
      renderInfo();
      parts.rows.replaceChildren(...items.slice(start, start + ROWS).map((item, offset) => {
        const row = openGenre ? movieRow(item) : genreRow(item);
        row.classList.toggle('delve-cablebox-movies-row--on', start + offset === list.selected());
        return cableMouseTarget(row, { point: () => { list.select(start + offset); render(); }, highlightsFirst: true });
      }));
      keyLines.draw(parts.keyLine, { hints: [['Move', ['up', 'down']], ['Open', ['select'], 'left']],
        hasPages: list.hasPages(), hasMore: list.hasMore(), turnPage: () => turnPage(1) });
    }

    function show() {
      document.body.appendChild(screen);   // over the Main Menu
      screen.hidden = false;
      refresh();
      clearInterval(refreshTimer);
      refreshTimer = setInterval(refresh, REFRESH_MS);
    }
    function open() {
      if (!ensureScreen()) return;
      movies = [];
      openGenre = null;
      genreRows = createCableScrollingRows({ count: () => listedGenres().length });
      show();
      schedule.load().then(refresh);
    }
    function close() {
      clearInterval(refreshTimer);
      if (screen) screen.hidden = true;
    }
    const isOpen = () => !!screen && !screen.hidden;

    function select() {
      if (openGenre) {
        const movie = highlightedMovie();
        if (!movie) return;
        close();
        showInfo(movie.channel, movie.program, show);   // back to the same place
      } else if (listedGenres().length) {
        openGenre = listedGenres()[genreRows.selected()];
        movieRows = createCableScrollingRows({ count: () => listedMovies().length });
      }
    }
    function goBack() {
      if (openGenre) openGenre = null;
      else close();
    }
    function turnPage(direction) {
      rows().turnPage(direction);
      render();
    }
    // A key while the screen is open.
    function key(name) {
      if (name === 'Escape') goBack();
      else if (name in rows().moves) rows().moves[name]();
      else if (name === 'Enter' || (name === 'Info' && openGenre)) select();
      render();
    }
    schedule.onUpdate(refresh);
    return { open, close, isOpen, showsGenre: () => !!openGenre, hasPages: () => rows().hasPages(), turnPage, key };
  }
  // A movie camera, on a 24-unit square.
  function cableMovieCameraPath() {
    const reels = 'M6.5 2.7a4.3 3.8 0 1 1 0 7.6a4.3 3.8 0 1 1 0-7.6zM17.4 2.7a4.4 3.8 0 1 1 0 7.6a4.4 3.8 0 1 1 0-7.6z';
    const body = 'M5.2 7.4H18.7V11.4H22V14.6H18.7V16.4H5.2z', legs = 'M8.6 15.5H11.4L8.2 20.9 6 19.6zM12.6 15.5H15.4L18.3 19.6 16.1 20.9z';
    return reels + body + legs;
  }

