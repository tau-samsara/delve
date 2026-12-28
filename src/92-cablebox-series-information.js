  // ---------------------------------------------------------------------------
  // Cable box Series Information (the table button on the program screen): every episode of a program's series in the channel's
  // line-up, with its number and next airing. The program screen (47) shows it in place of a description.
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
  function createCableSeriesLineup({ schedule, channel, title, episodes }) {
    const AHEAD_MS = cableListingsAheadMs();
    const ROWS = cableScrollingRowCount();
    const listed = cableSortedEpisodes(episodes), hasNumbers = listed.some(({ number }) => number);
    const rows = createCableScrollingRows({ count: () => listed.length, selected: Math.max(0, listed.findIndex(episode => episode.title === title)) });
    function nextAirings() {
      const now = Date.now(), byTitle = new Map();
      for (const program of schedule.programs(channel.id, now, now + AHEAD_MS)) if (!byTitle.has(program.title)) byTitle.set(program.title, program);
      return byTitle;
    }
    // The highlighted episode's next airing, or its title alone when there is none.
    function selectedProgram() {
      const { title: selectedTitle } = listed[rows.selected()];
      return nextAirings().get(selectedTitle) || { title: selectedTitle };
    }
    function draw(onPoint) {
      const cell = (className, text) => {
        const outer = document.createElement('span'), inner = document.createElement('span');
        outer.className = className;
        inner.textContent = text;
        outer.append(inner);
        return outer;
      };
      const airings = nextAirings();
      const head = document.createElement('div');
      head.className = 'delve-cablebox-marathon-head';
      const name = cell('delve-cablebox-marathon-name', 'Series Information');
      name.prepend(cablePathIcon(cableSeriesInfoPath()));
      head.append(name, cell('delve-cablebox-marathon-length', listed.length + (listed.length === 1 ? ' episode' : ' episodes')));
      return [head, ...listed.slice(rows.firstShown(), rows.firstShown() + ROWS).map(({ title: rowTitle, episode, number }, offset) => {
        const airing = airings.get(rowTitle);
        const row = document.createElement('div');
        row.className = 'delve-cablebox-list-row delve-cablebox-series-row' + (hasNumbers ? '' : ' delve-cablebox-series-row--plain');
        row.append(...(hasNumbers ? [cell('delve-cablebox-list-time', number)] : []), cell('delve-cablebox-list-title', episode),
          cell('delve-cablebox-list-title delve-cablebox-series-next', airing ? cableClockTime(new Date(airing.start)) + cableDateAfterTime(airing.start) : ''));
        row.classList.toggle('delve-cablebox-list-row--on', rows.firstShown() + offset === rows.selected());
        return cableMouseTarget(row, { point: () => { rows.select(rows.firstShown() + offset); onPoint(); }, highlightsFirst: true });
      })];
    }
    return { ...rows, isSeries: true, isInRows: () => true, draw, selectedProgram };
  }
