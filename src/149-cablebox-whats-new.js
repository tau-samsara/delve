  // ---------------------------------------------------------------------------
  // Cable box What's New?: one channel's programs that its previous line-up did not have (148), each once, A to Z, on the screen
  // of TV Listings By Channel (65). Left and Right stop only at channels with new programs. It opens over the Main Menu, from the
  // quick menu, or from a channel's own screen.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableWhatsNew({ keyLines, schedule, seriesTitles, marksOf, visibleChannels, currentChannelId, showInfo }) {
    const REFRESH_MS = 15000, AHEAD_MS = cableListingsAheadMs(), ROWS = cableScrollingRowCount();
    const { newPrograms } = schedule;
    const WHATS_NEW_CSS = `
.delve-cablebox-whats-new .delve-cablebox-list-row { grid-template-columns: minmax(0, 1fr); }
.delve-cablebox-whats-new .delve-cablebox-list-title { padding-left: var(--cb-text-left); }
`;
    let screen = null, parts = null, refreshTimer = 0;
    function ensureScreen() {
      if (screen || !document.body) return screen;
      ({ screen, parts } = createCableListScreen({ heading: 'What\'s New?', icon: cableWhatsNewPath() }));
      screen.classList.add('delve-cablebox-whats-new');
      const style = document.createElement('style');
      style.textContent = WHATS_NEW_CSS;
      root.appendChild(style);
      return screen;
    }

    // wantedId: the channel to open on; programs: the shown channel's [{ title, tape }]; airings: cableProgramKey() -> its next showing.
    let channel = null, programs = [], airings = new Map(), rows = null, goBack = null, wantedId = '', search = 'none';
    function newProgramsOf(listed) {
      const version = cableCurrentVersion(listed);
      const found = (version && newPrograms.known(listed.id, version)) || [];
      return cableLocksMature() ? found.filter(program => !program.mature) : found;
    }
    const channelsWithNew = () => visibleChannels().filter(listed => newProgramsOf(listed).length);
    async function findNewPrograms() {
      const versions = visibleChannels().map(listed => [listed.id, cableCurrentVersion(listed)]).filter(([, version]) => version);
      if (!versions.length) return;   // the lineup has not arrived
      search = 'under way';
      const found = await Promise.all(versions.map(([id, version]) => newPrograms.read(id, version)));
      search = found.includes(null) ? 'incomplete' : 'done';
      if (!channel) showFirstChannel();
    }
    function showFirstChannel() {
      const channels = channelsWithNew();
      showChannel(channels.find(({ id }) => id === wantedId) || channels[0] || null);
    }
    function showChannel(shown) {
      channel = shown;
      const byKey = new Map((channel ? newProgramsOf(channel) : []).map(program => [cableProgramKey(program), program]));
      programs = [...byKey.values()].map(program => ({ ...program, sortKey: cableTitleSortKey(program.title) }))
        .sort((a, b) => a.sortKey.localeCompare(b.sortKey));
      rows = createCableScrollingRows({ count: () => programs.length });
      readAirings();
      render();
    }
    function readAirings() {
      airings = new Map();
      if (!channel) return;
      for (const airing of schedule.programs(channel.id, Date.now(), Date.now() + AHEAD_MS)) {
        const key = cableProgramKey(airing);   // listings from the /schedule grid have no tape
        if (!airings.has(key)) airings.set(key, airing);
      }
    }
    const withAiring = ({ title, tape }) => airings.get(cableProgramKey({ title, tape })) || airings.get(cableProgramKey({ title })) || { title, tape };
    const selectedProgram = () => (programs.length ? withAiring(programs[rows.selected()]) : null);
    function refresh() {
      if (!isOpen()) return;
      if (search === 'none') findNewPrograms();
      readAirings();
      render();
    }
    function changeChannel(direction) {
      const channels = channelsWithNew(), index = channels.findIndex(({ id }) => channel && id === channel.id);
      if (index !== -1) showChannel(channels[(index + direction + channels.length) % channels.length]);
    }

    function emptyText() {
      if (search === 'incomplete') return 'New programs could not be loaded.';
      return search === 'done' ? 'No new programs.' : 'Finding new programs...';
    }
    function airingText(program) {
      if (!program || !schedule.isReady()) return '';
      return program.start ? cableTimeSlot(program.start, program.end) : 'Not on in the next 14 days';
    }
    function render() {
      if (!isOpen()) return;
      const program = selectedProgram();
      const details = program && schedule.programDetails(channel, program, render);
      const series = program ? seriesTitles.shown(channel, program.title, render) : { title: emptyText(), lead: '' };
      parts.clock.textContent = cableTimeNow();
      parts.title.textContent = series.title;
      parts.infoChannel.textContent = channel ? cableChannelNumber(channel) + ' ' + channel.name : '';
      drawCableListChannel(parts.channel, channel);
      parts.slot.textContent = airingText(program);
      parts.icons.show(details, program ? marksOf(channel, program) : {});
      parts.desc.textContent = details ? cableDescription(series.lead, details) : '';
      const firstShown = rows ? rows.firstShown() : 0;
      parts.rows.replaceChildren(...programs.slice(firstShown, firstShown + ROWS).map((listed, offset) => {
        const row = cableListNode('div', 'delve-cablebox-list-row'), title = cableListNode('span', 'delve-cablebox-list-title');
        title.append(cableListNode('span', '', seriesTitles.shown(channel, listed.title, render).title));
        row.append(title);
        row.classList.toggle('delve-cablebox-list-row--movie', !!schedule.movieGenres(channel, listed, render));
        row.classList.toggle('delve-cablebox-list-row--on', firstShown + offset === rows.selected());
        return cableMouseTarget(row, { point: () => { rows.select(firstShown + offset); render(); }, highlightsFirst: true });
      }));
      parts.foot.replaceChildren(...(rows && rows.hasMore() ? [cableMouseTarget(cableMoreIcon(), { press: () => turnPage(1) })] : []), parts.keyLine);
      keyLines.draw(parts.keyLine, { hints: [['Move', ['up', 'down']], ['Channel', ['left', 'right'], 'left'], ['Open', ['select'], 'left']], hasPages: hasPages() });
    }

    function show() {
      document.body.appendChild(screen);   // over the screens already open
      root.classList.add('delve-cablebox-list-open');
      screen.hidden = false;
      refresh();
      clearInterval(refreshTimer);
      refreshTimer = setInterval(refresh, REFRESH_MS);
    }
    // goBack: opens the screen this one replaced; without it, the screen underneath shows again.
    function open({ channel: wanted = null, goBack: previous = null } = {}) {
      if (!ensureScreen()) return;
      goBack = previous;
      wantedId = wanted ? wanted.id : currentChannelId();
      channel = null;
      programs = [];
      rows = null;
      search = 'none';
      show();
      schedule.load().then(refresh);
    }
    function close() {
      if (!isOpen()) return;
      clearInterval(refreshTimer);
      root.classList.remove('delve-cablebox-list-open');
      screen.hidden = true;
    }
    function leave() {
      close();
      if (goBack) goBack();
    }
    const isOpen = () => !!screen && !screen.hidden;
    const hasPages = () => !!rows && rows.hasPages();
    function turnPage(direction) {
      if (!rows) return;
      rows.turnPage(direction);
      render();
    }

    // A key while the page is open.
    function key(name) {
      if (name === 'Escape') leave();
      else if (name === 'ArrowLeft' || name === 'ArrowRight') changeChannel(name === 'ArrowRight' ? 1 : -1);
      else if (!programs.length) return;
      else if (name in rows.moves) {
        rows.moves[name]();
        render();
      } else if (name === 'Enter' || name === 'Info') {
        const program = selectedProgram();
        close();
        showInfo(channel, program, show);   // back to the same place
      }
    }
    schedule.onUpdate(refresh);
    return { open, close, isOpen, hasPages, turnPage, key };
  }
