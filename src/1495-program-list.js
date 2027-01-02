  // ---------------------------------------------------------------------------
  // Program list: a list button in every channel's cell of the guide opens a popup with every program in the channel's
  // line-up, once each, A to Z. NEW marks the ones the previous line-up did not have, and REMOVED lists the ones only it had. The selected program's details show beside
  // the list, or under the program where the window is too narrow for two panels. < and > step through the guide's channels.
  // Main site only. Hoisted functions only: 14-cablebox.js returns before this file runs. 62-start.js starts it.
  // ---------------------------------------------------------------------------
  function programListCss() {
    return `
.delve-programs { width: min(1392px, 100%); height: min(88vh, 940px); padding: 1px; }
html.theme-8s .delve-programs { padding: 8px; box-shadow: var(--8s-ring), 0 0 0 1px #141414; }
.delve-programs .delve-head { gap: 12px; padding: 8px 12px; background: var(--8s-head, transparent); }
.delve-programs .delve-title { flex: 1 1 auto; min-width: 0; font-size: 26px; line-height: 1.2; }
.delve-programs-steps { display: flex; flex: none; gap: 4px; }
.delve-programs-step { min-width: 36px; min-height: 30px; padding: 0 10px; }
.delve-programs-step:focus-visible { outline: 2px solid var(--cyan, #00ccdd); outline-offset: 2px; }
.delve-programs-channel { display: flex; align-items: center; gap: 10px; color: var(--gold, #ffd740); font-family: var(--8s-big-f, inherit); font-size: 32px; line-height: 1; }
.delve-programs-channel:empty { display: none; }
.delve-programs-icon { width: 32px; height: 32px; }
.delve-programs-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 12px; border-bottom: 1px solid var(--border-color, #2a3a6a); color: var(--gold, #ffd740); font-size: 16px; }
.delve-programs-version { margin-top: 6px; color: var(--8s-accent, #0cd); font-size: 14px; }
.delve-programs-version:empty { display: none; }
.delve-programs-filter { display: flex; flex: none; gap: 4px; }
.delve-programs-panels { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); flex: 1 1 0; min-height: 0; }
.delve-programs-body { min-height: 0; overflow-y: auto; padding: 6px; background: var(--8s-deep, transparent); scrollbar-color: var(--border-color, #2a3a6a) var(--8s-deep, transparent); }
.delve-programs-info { min-height: 0; overflow-y: auto; padding: 16px 20px; }
.delve-program { margin-bottom: 4px; background: color-mix(in srgb, var(--border-color, #2a3a6a) 40%, transparent); box-shadow: inset 0 0 0 1px var(--border-color, #2a3a6a); }
.delve-program-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; min-height: 44px; box-sizing: border-box; padding: 8px 12px; border: 0; background: none; color: var(--text, #e8eaf0); font: inherit; font-size: 18px; text-align: left; cursor: pointer; }
.delve-program-row:is(:hover, :focus-visible) { outline: 2px solid var(--8s-accent, #0cd); outline-offset: -2px; }
.delve-program-row--selected { background: var(--8s-orange-btn, rgba(255, 255, 255, .15)); box-shadow: inset 0 0 0 1px var(--gold, #ffd740); }
.delve-program-meta { flex: none; color: var(--8s-accent, #0cd); font-size: 14px; white-space: nowrap; }
.delve-program-row--selected .delve-program-meta { color: inherit; }
.delve-program-new { display: inline-block; margin-left: 8px; padding: 1px 4px; line-height: 1.2; background: var(--gold, #ffd740); color: var(--bg-deep, #060b1e); font-size: 12px; text-shadow: none; }
.delve-program-details { font-size: 18px; line-height: 1.5; }
.delve-program-details p { margin: 0 0 10px; }
.delve-program-heading { margin: 0; font-size: 26px; line-height: 1.4; color: var(--text, #e8eaf0); }
.delve-program-details .delve-program-facts { margin-bottom: 14px; padding-bottom: 14px; border-bottom: 1px solid var(--border-color, #2a3a6a); color: var(--8s-accent, #0cd); }
.delve-program-next { color: var(--gold, #ffd740); }
@media (max-width: 768px) {
  .delve-programs .delve-head { flex-wrap: wrap; row-gap: 4px; }
  .delve-programs .delve-close { margin-left: auto; }
  .delve-programs .delve-title { order: 1; flex-basis: 100%; font-size: 20px; }
  .delve-programs-bar { flex-wrap: wrap; }
  .delve-programs-bar > :first-child { flex-basis: 100%; }
  .delve-programs-panels { grid-template-columns: minmax(0, 1fr); }
  .delve-programs-info { display: none; }
  .delve-program-row { font-size: 16px; }
  .delve-program-details { padding: 10px 12px 12px; font-size: 16px; }
}
:root .grid-channel-info > .delve-programs-btn { display: flex; flex: 0 0 auto; align-items: center; justify-content: center; align-self: center; width: 28px; min-width: 0; height: 28px; min-height: 0; margin: 0 0 0 auto; padding: 0; cursor: pointer; }
@media (max-width: 600px) {
  :root .tv-grid .grid-row .grid-channel-info > .delve-programs-btn { position: absolute; right: 2px; bottom: 2px; width: 18px; height: 22px; }   /* the site's cell is a small grid here with no free column */
  :root .tv-grid .grid-row .grid-channel-info > .delve-star ~ .delve-hidebtn ~ .delve-programs-btn { height: 17px; }
}
.delve-programs-btn:focus-visible { outline: 2px solid var(--cyan, #00ccdd); outline-offset: 2px; }
`;
  }

  // Shared with Search (167).
  function programFacts(item) { return [item.year, fmtDur(item.duration)].filter(Boolean).join(' · '); }
  // "Tue 9:30 PM", with the date once the weekday alone could mean two days.
  function showingTime(start) {
    const isFar = start - Date.now() > 6 * 24 * 3600 * 1000;
    const day = new Date(start).toLocaleDateString('en-US', { weekday: 'short', ...(isFar ? { month: 'short', day: 'numeric' } : {}) });
    return day + ' ' + new Date(start).toLocaleTimeString('en-US', settings.clock24 ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } : { hour: 'numeric', minute: '2-digit' });
  }
  // A marathon's programs give only their start, so each one ends where the next begins.
  function showingsByProgram(listings) {
    const byProgram = new Map();
    const add = (title, tape, start, end) => {
      const key = cableProgramKey({ title, tape });
      if (!byProgram.has(key)) byProgram.set(key, []);
      byProgram.get(key).push({ start, end });
    };
    listings.forEach(({ title, tape, start, end, shows }) => {
      if (!shows.length) add(title, tape, start, end);
      shows.forEach((show, index) => add(show.title, show.tape, show.start, shows[index + 1] ? shows[index + 1].start : end));
    });
    return byProgram;
  }

  function startProgramList() {
    const AHEAD_MS = cableListingsAheadMs();
    const LIST_ICON = '<svg width="12" height="12" viewBox="0 0 12 12" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true"><path d="M0 1h2v2H0zM4 1h8v2H4zM0 5h2v2H0zM4 5h8v2H4zM0 9h2v2H0zM4 9h8v2H4z"/></svg>';

    function ensureProgramButtons() {
      if (!settings.programList) {
        document.querySelectorAll('.delve-programs-btn').forEach(button => button.remove());
        close();
        return;
      }
      guideRows().forEach(row => {
        if (row.dataset.channel === TAPES_CHANNEL_ID || row.classList.contains('coming-soon')) return;   // no line-up to list
        const info = row.querySelector('.grid-channel-info');
        if (!info) { warnMissing('.grid-channel-info', 'Program list'); return; }
        if (info.querySelector(':scope > .delve-programs-btn')) return;
        const button = el('button', 'delve-programs-btn bbtn bbtn-outline');
        button.type = 'button';
        button.title = 'Programs';
        button.setAttribute('aria-label', 'Programs');
        button.innerHTML = LIST_ICON;
        info.append(button);
      });
    }
    // Capture phase, before the site: the button must never tune the channel.
    document.addEventListener('click', event => {
      const button = event.target && event.target.closest && event.target.closest('.delve-programs-btn');
      if (!button) return;
      event.stopPropagation(); event.preventDefault();
      open(button.closest('.grid-row').dataset.channel);
    }, true);

    let scrim = null, parts = null, lastFocus = null;
    const hasTwoPanels = window.matchMedia('(min-width: 769px)');
    hasTwoPanels.addEventListener('change', () => { if (scrim && !scrim.hidden && programs.length) render(); });
    let guideChannels = [], shownChannel = null;
    let programs = [], selected = null, filter = 'all', newStatus = 'loading', shownVersion = null, seriesByTitle = new Map(), removedPrograms = null, removedStatus = 'unread', nextShowings = null, openedFor = 0;   // openedFor: tells a late answer for an earlier channel apart
    function build() {
      scrim = el('div', 'delve-changelog-scrim');
      scrim.hidden = true;
      scrim.addEventListener('click', event => { if (event.target === scrim) close(); });
      const box = el('div', 'delve-changelog delve-programs');
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-label', 'Program list');
      const head = el('div', 'delve-head'), closeButton = el('button', 'delve-close bbtn bbtn-outline', '✕');
      closeButton.type = 'button';
      closeButton.setAttribute('aria-label', 'Close program list');
      closeButton.addEventListener('click', close);
      const steps = el('div', 'delve-programs-steps');
      const bar = el('div', 'delve-programs-bar'), filters = el('span', 'delve-programs-filter');
      const panels = el('div', 'delve-programs-panels');
      parts = {
        steps: [['<', 'Previous channel', -1], ['>', 'Next channel', 1]].map(makeStep),
        channel: el('span', 'delve-programs-channel'), title: el('h2', 'delve-title'), count: el('div', 'delve-programs-count'), version: el('div', 'delve-programs-version'), filters: ['all', 'new', 'removed'].map(makeFilter),
        body: el('div', 'delve-programs-body'), info: el('div', 'delve-programs-info'),
      };
      steps.append(...parts.steps);
      head.append(steps, parts.channel, parts.title, closeButton);
      panels.append(parts.body, parts.info);
      filters.append(...parts.filters.map(({ button }) => button));
      const facts = el('div');
      facts.append(parts.count, parts.version);
      bar.append(facts, filters);
      box.append(head, bar, panels);
      scrim.append(box);
      root.append(scrim);
    }
    function makeStep([arrow, label, step]) {
      const button = el('button', 'delve-programs-step bbtn bbtn-outline', arrow);
      button.type = 'button';
      button.title = label;
      button.setAttribute('aria-label', label);
      button.addEventListener('click', () => showChannel(guideChannels.at((guideChannels.indexOf(shownChannel) + step) % guideChannels.length)));
      return button;
    }
    function makeFilter(name) {
      const button = el('button', 'popup-toggle-btn', name.toUpperCase());
      button.type = 'button';
      button.addEventListener('click', () => {
        filter = name;
        markFilter();
        if (!shownVersion) return;   // still loading, or it failed
        parts.body.scrollTop = 0;
        render();
        readRemoved();
      });
      return { button, name };
    }
    function markFilter() {
      parts.filters.forEach(({ button, name }) => {
        button.classList.toggle('popup-toggle-btn--on', name === filter);
        button.setAttribute('aria-pressed', String(name === filter));
      });
    }

    // Hours and minutes, with the hours running past 24: "Run Time: 101h 7m".
    function totalRunTime(listed) {
      const minutes = Math.round(listed.reduce((seconds, { item }) => seconds + (Number(item.duration) || 0), 0) / 60);
      return 'Run Time: ' + Math.floor(minutes / 60) + 'h ' + minutes % 60 + 'm';
    }
    // "Version 7 • Live since Dec 14, 2026", or only the version when the site gives no date.
    function versionText({ v, effectiveAtMs }) {
      if (!(effectiveAtMs > 0)) return 'Version ' + v;
      return 'Version ' + v + ' • Live since ' + new Date(effectiveAtMs).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
    const note = text => el('p', 'delve-changelog-note', text);
    const FILTER_NOTES = {
      new: { none: 'No new programs since the last line-up.', unknown: "Couldn't check what is new. Try again later." },
      removed: { none: 'No programs removed since the last line-up.', unknown: "Couldn't check what was removed. Try again later." },
    };
    function render() {
      const status = { all: 'known', new: newStatus, removed: removedStatus }[filter];
      if (status !== 'known') {
        parts.count.textContent = '';
        parts.info.replaceChildren();
        parts.body.replaceChildren(note(status === 'unknown' ? FILTER_NOTES[filter].unknown : 'Loading…'));
        return;
      }
      const shown = { all: programs, new: programs.filter(({ isNew }) => isNew), removed: removedPrograms }[filter];
      parts.count.textContent = shown.length + (filter === 'all' ? '' : ' ' + filter) + (shown.length === 1 ? ' program' : ' programs') + (shown.length ? ' • ' + totalRunTime(shown) : '');
      parts.body.replaceChildren(...(shown.length ? shown.map(makeRow) : [note(filter === 'all' ? 'No programs.' : FILTER_NOTES[filter].none)]));
      if (!shown.includes(selected)) selected = null;
      select(selected || (hasTwoPanels.matches ? shown[0] : null));
    }
    const newMark = () => el('span', 'delve-program-new', 'NEW');
    function makeRow(program) {
      const row = el('div', 'delve-program'), button = el('button', 'delve-program-row'), title = el('span', 'delve-program-title', program.item.title);
      button.type = 'button';
      if (program.isNew) title.append(newMark());
      button.append(title, el('span', 'delve-program-meta', programFacts(program.item)));
      button.addEventListener('click', () => select(program === selected && !hasTwoPanels.matches ? null : program));
      row.append(button);
      program.row = row;
      markSelected(program, false);
      return row;
    }
    function markSelected({ row }, isSelected) {
      const button = row.querySelector('.delve-program-row');
      button.classList.toggle('delve-program-row--selected', isSelected);
      button.setAttribute(hasTwoPanels.matches ? 'aria-pressed' : 'aria-expanded', String(isSelected));
    }
    function select(program) {
      if (selected) {
        markSelected(selected, false);
        selected.row.querySelector('.delve-program-details')?.remove();
      }
      selected = program || null;
      parts.info.replaceChildren();
      if (!selected) return;
      markSelected(selected, true);
      const details = makeDetails(selected);
      if (!hasTwoPanels.matches) { selected.row.append(details); return; }
      details.prepend(el('h3', 'delve-program-heading', seriesOf(selected).series || selected.item.title), el('p', 'delve-program-facts', programFacts(selected.item)));
      parts.info.append(details);
      parts.info.scrollTop = 0;
    }
    // With Series titles on, a program's { series, lead }; empty otherwise, and for the programs of another version (REMOVED).
    function seriesOf({ item }) {
      const entry = settings.seriesTitles && seriesByTitle.get(item.title);
      return entry ? { series: entry.series, lead: cableEpisodeLead(entry) } : { series: '', lead: '' };
    }
    function makeDetails(program) {
      const details = el('div', 'delve-program-details'), links = makeLinks(program.detail, program.item, 'delve-program-links');
      const { lead } = seriesOf(program), { description } = program.detail;
      if (lead || description) details.append(el('p', '', [lead, description].filter(Boolean).join(' ')));
      if (filter !== 'removed') {
        const next = el('p', 'delve-program-next');
        next.dataset.key = program.key;
        details.append(next);
        fillNext(next);
      }
      if (links) details.append(links);
      return details;
    }

    function fillNext(line) {
      line.hidden = !nextShowings;
      if (!nextShowings) return;
      const showing = (nextShowings.get(line.dataset.key) || []).find(({ end }) => end > Date.now());
      line.textContent = !showing ? 'Not on in the next 14 days' : showing.start <= Date.now() ? 'On now' : 'Next on: ' + showingTime(showing.start);
    }

    // Each program once, A to Z.
    function listPrograms({ m: lineup, d: details }, wantedItems = lineup.items) {
      const byKey = new Map(), wanted = new Set(wantedItems);
      lineup.items.forEach((item, index) => {
        if (!wanted.has(item)) return;
        const key = cableProgramKey({ title: item.title, tape: cableProgramTape(item) });
        if (!byKey.has(key)) byKey.set(key, { key, item, detail: (details.items || [])[index] || {}, isNew: false, sortKey: cableTitleSortKey(item.title) });
      });
      return [...byKey.values()].sort((a, b) => a.sortKey.localeCompare(b.sortKey, 'en', { numeric: true }));
    }
    // Read only when REMOVED is on, since it needs the whole previous version.
    async function readRemoved() {
      if (filter !== 'removed' || removedStatus !== 'unread') return;
      const version = shownVersion, reading = openedFor;
      removedStatus = 'loading';
      let found = null;
      try {
        found = version.v <= 1 ? [] : await listRemoved(version);
      } catch (err) { console.warn('[delve] data.spelunkr.tv previous line-up not loaded; Program list REMOVED unavailable', err); }
      if (reading !== openedFor) return;
      removedPrograms = found;
      removedStatus = found ? 'known' : 'unknown';
      if (filter === 'removed') render();
    }
    async function listRemoved(version) {
      const previousVersion = { manifest: cablePreviousPath(version.manifest, version), details: cablePreviousPath(version.details, version) };
      const [current, previous] = await Promise.all([getVersion(version), getVersion(previousVersion)]);
      return listPrograms(previous, cableItemsNotIn(previous.m.items, current.m.items));
    }
    let newPrograms = null, siteListings = null;
    async function readNew(channel, version) {
      newPrograms = newPrograms || createCableNewPrograms({ readLineup: async wanted => (await getVersion(wanted)).m, readPreviousLineup: path => getJSON(DATA_BASE + path), unavailable: 'Program list NEW unavailable' });
      return newPrograms.read(channel.id, version);
    }
    async function readShowings(channel) {
      siteListings = siteListings || createCableSiteListings();
      const now = Date.now(), channels = await siteListings.read(now, now + AHEAD_MS, channel.id);
      return showingsByProgram(channels[channel.id] || []);
    }

    // The channels with a list button, in the order the guide shows them.
    function channelsInGuideOrder() {
      const rows = guideRows().filter(row => !row.hasAttribute('data-delve-hide') && row.querySelector('.delve-programs-btn'));
      const ids = [...new Set(rows.map(row => row.dataset.channel))];
      return lastRanks ? ids.sort((a, b) => lastRanks.map.get(a) - lastRanks.map.get(b)) : ids;
    }
    function open(channelId) {
      if (!scrim) build();
      guideChannels = channelsInGuideOrder();
      parts.steps.forEach(button => { button.disabled = guideChannels.length < 2; });
      filter = 'all';
      lastFocus = document.activeElement;
      scrim.hidden = false;
      scrim.querySelector('.delve-close').focus({ preventScroll: true });
      return showChannel(channelId);
    }
    async function showChannel(channelId) {
      shownChannel = channelId;
      const opening = ++openedFor, isCurrent = () => opening === openedFor;
      programs = []; selected = null; newStatus = 'loading'; nextShowings = null; shownVersion = null; seriesByTitle = new Map(); removedPrograms = null; removedStatus = 'unread';
      markFilter();
      parts.info.replaceChildren();
      parts.channel.replaceChildren();
      parts.title.textContent = 'PROGRAMS';
      parts.count.textContent = parts.version.textContent = '';
      parts.body.replaceChildren(note('Loading…'));
      parts.body.scrollTop = 0;
      try {
        const channel = (await getLineup()).channels.find(({ id }) => id === channelId);
        const version = cableCurrentVersion(channel), files = await getVersion(version), found = listPrograms(files);
        if (!isCurrent()) return;
        programs = found;
        seriesByTitle = cableLineupSeries(channel, files.m.items, files.d.items || []);
        shownVersion = version;
        const icon = cableChannelIcon(channel, 'delve-programs-icon');
        parts.channel.replaceChildren(...(Number.isInteger(channel.dial) ? [cableChannelNumber(channel)] : []), ...(icon ? [icon] : []));
        parts.title.textContent = channel.name + ' PROGRAMS';
        parts.version.textContent = versionText(version);
        render();
        readRemoved();
        markNew(channel, version, isCurrent);
        addShowings(channel, isCurrent);
      } catch (err) {
        console.warn('[delve] data.spelunkr.tv line-up not loaded; Program list unavailable', err);
        if (isCurrent()) parts.body.replaceChildren(note("Couldn't load this channel's programs. Check your connection and try again."));
      }
    }
    async function markNew(channel, version, isCurrent) {
      const found = await readNew(channel, version);
      if (!isCurrent()) return;
      newStatus = found ? 'known' : 'unknown';
      const newKeys = new Set((found || []).map(cableProgramKey));
      programs.forEach(program => { program.isNew = newKeys.has(program.key); });
      if (filter === 'new') render();
      if (filter === 'all') programs.filter(({ isNew }) => isNew).forEach(({ row }) => row.querySelector('.delve-program-title').append(newMark()));
    }
    async function addShowings(channel, isCurrent) {
      try {
        const showings = await readShowings(channel);
        if (!isCurrent()) return;
        nextShowings = showings;
        scrim.querySelectorAll('.delve-program-next').forEach(fillNext);
      } catch (err) { console.warn('[delve] spelunkr.tv scheduling functions not available; Program list next showings unavailable', err); }
    }
    function close() {
      if (!scrim || scrim.hidden) return;
      openedFor++;
      scrim.hidden = true;
      if (lastFocus && lastFocus.isConnected) lastFocus.focus({ preventScroll: true });
    }
    return { ensure: ensureProgramButtons };
  }
