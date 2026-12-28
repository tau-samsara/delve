  // ---------------------------------------------------------------------------
  // Cable box Series Information (the table button on the program screen): every episode of a program's series in all
  // channels' line-ups, once each, with its number and next airing on any of them. The program screen (47) shows it in place of a description.
  // 14-cablebox.js returns before this file runs; its screens call these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function cableSeriesButtonLabel() { return 'View every episode of this series'; }
  function cableSeriesInformationCss() {
    return `
.delve-cablebox-program.delve-cablebox-program--series { grid-template-rows: var(--cb-header-height) minmax(0, 1fr) 6.6%; }
.delve-cablebox-program--series > .delve-cablebox-marathon { grid-template-rows: 13% repeat(${cableScrollingRowCount()}, minmax(0, 1fr)); }
.delve-cablebox-marathon-name > svg { width: var(--cb-list-icon-size); height: var(--cb-list-icon-size); margin-right: var(--cb-list-icon-gap); vertical-align: -0.3em; }
.delve-cablebox-list-row.delve-cablebox-series-row { grid-template-columns: 20% minmax(0, 1fr) auto; }
.delve-cablebox-list-row.delve-cablebox-series-row--plain { grid-template-columns: minmax(0, 1fr) auto; }
.delve-cablebox-series-row--plain > .delve-cablebox-list-title:first-child { padding-left: var(--cb-text-left); }
.delve-cablebox-series-row > .delve-cablebox-series-next { margin-left: calc(var(--u) * -0.5); padding-right: calc(var(--cb-width) * 0.075); white-space: nowrap; }   /* over the seam between the cells */
`;
  }
  // By season and episode; episodes without a number follow in the line-up's order.
  function cableSortedEpisodes(episodes) {
    const position = ({ number }) => {
      const [, season, episode] = /^(?:S(\d+))?\/?(?:Ep(\d+))?$/.exec(number);
      return number ? (Number(season) || 0) * 1e5 + (Number(episode) || 0) : Infinity;
    };
    return episodes.map(entry => ({ entry, at: position(entry) })).sort((a, b) => (a.at === b.at ? 0 : a.at - b.at)).map(({ entry }) => entry);
  }
  // channel, title and episodes: the program it was opened from. The other channels' episodes join as their line-ups are read.
  function createCableSeriesLineup({ schedule, channel, title, series, episodes, otherChannels }) {
    const AHEAD_MS = cableListingsAheadMs();
    const ROWS = cableScrollingRowCount();
    let listed = [], channelsWithSeries = [];   // listed: { title, episode, number, channel, key }
    const rows = createCableScrollingRows({ count: () => listed.length });
    const episodesByLineup = new Map();
    function episodesOn(otherChannel, onFound) {
      const byTitle = schedule.channelSeries(otherChannel, onFound);
      if (!byTitle) return [];
      const isOfSeries = entry => !!entry.series && cableSeriesKey(entry.series) === cableSeriesKey(series);
      if (!episodesByLineup.has(byTitle)) episodesByLineup.set(byTitle, [...byTitle.values()].filter(isOfSeries));
      return episodesByLineup.get(byTitle);
    }
    function readEpisodes(onFound) {
      const highlightedKey = listed.length ? listed[rows.selected()].key : cableSeriesKey(title);
      const byKey = new Map();
      channelsWithSeries = [];
      for (const source of [channel, ...otherChannels]) {
        const found = source === channel ? episodes : episodesOn(source, onFound);
        if (found.length) channelsWithSeries.push(source);
        const ownKeys = new Set();
        for (const entry of found) {
          const plainKey = cableSeriesKey(entry.title), key = ownKeys.has(plainKey) ? entry.title : plainKey;   // one line-up's titles stay apart
          ownKeys.add(key);
          const known = byKey.get(key);
          if (!known) byKey.set(key, { title: entry.title, episode: entry.episode, number: entry.number, channel: source, key });
          else if (!known.number) known.number = entry.number;
        }
      }
      listed = cableSortedEpisodes([...byKey.values()]);
      rows.select(listed.findIndex(({ key }) => key === highlightedKey));
    }
    // Each episode's key -> its next airing on any channel, as { channel, program }.
    function nextAirings() {
      const now = Date.now(), byKey = new Map(), listedKeys = new Map(listed.map(({ title: listedTitle, key }) => [listedTitle, key]));
      for (const source of channelsWithSeries) {
        for (const program of schedule.programs(source.id, now, now + AHEAD_MS)) {
          const key = listedKeys.get(program.title) || cableSeriesKey(program.title), known = byKey.get(key);
          if (!known || program.start < known.program.start) byKey.set(key, { channel: source, program });
        }
      }
      return byKey;
    }
    // The highlighted episode's next airing, or its title alone when there is none, and its channel.
    function selectedAiring() {
      const { title: selectedTitle, channel: selectedChannel, key } = listed[rows.selected()];
      return nextAirings().get(key) || { channel: selectedChannel, program: { title: selectedTitle } };
    }
    function draw(onPoint) {
      const cell = (className, text) => {
        const outer = document.createElement('span'), inner = document.createElement('span');
        outer.className = className;
        inner.textContent = text;
        outer.append(inner);
        return outer;
      };
      const airings = nextAirings(), hasNumbers = listed.some(({ number }) => number);
      const head = document.createElement('div');
      head.className = 'delve-cablebox-marathon-head';
      const name = cell('delve-cablebox-marathon-name', 'Series Information');
      name.prepend(cablePathIcon(cableListPath()));
      head.append(name, cell('delve-cablebox-marathon-length', listed.length + (listed.length === 1 ? ' episode' : ' episodes')));
      return [head, ...listed.slice(rows.firstShown(), rows.firstShown() + ROWS).map(({ episode, number, key }, offset) => {
        const { program: airing } = airings.get(key) || {};
        const row = document.createElement('div');
        row.className = 'delve-cablebox-list-row delve-cablebox-series-row' + (hasNumbers ? '' : ' delve-cablebox-series-row--plain');
        row.append(...(hasNumbers ? [cell('delve-cablebox-list-time', number)] : []), cell('delve-cablebox-list-title', episode),
          cell('delve-cablebox-list-title delve-cablebox-series-next', airing ? cableClockTime(new Date(airing.start)) + cableDateAfterTime(airing.start) : ''));
        row.classList.toggle('delve-cablebox-list-row--on', rows.firstShown() + offset === rows.selected());
        return cableMouseTarget(row, { point: () => { rows.select(rows.firstShown() + offset); onPoint(); }, highlightsFirst: true });
      })];
    }
    readEpisodes();
    return { ...rows, isSeries: true, isInRows: () => true, draw, readEpisodes, selectedAiring, selectedProgram: () => selectedAiring().program };
  }
