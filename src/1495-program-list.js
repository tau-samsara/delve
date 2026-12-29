  // ---------------------------------------------------------------------------
  // Program list: a PROGRAMS button in the guide and on a channel's own page opens a popup with every program in the channel's
  // line-up, once each, A to Z. NEW marks the ones the previous line-up did not have, and a program opens to its details.
  // Main site only. Hoisted functions only: 14-cablebox.js returns before this file runs. 62-start.js starts it.
  // ---------------------------------------------------------------------------
  function programListCss() {
    return `
.delve-programs { height: min(84vh, 760px); }
.delve-programs .delve-head { padding: 0 0 var(--space-2, 8px); gap: 12px; }
.delve-programs-bar { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: var(--space-2, 8px); color: var(--gold, #ffd740); }
.delve-programs-filter { display: flex; gap: 4px; }
.delve-programs-body { flex: 1 1 0; min-height: 0; overflow-y: auto; }
.delve-program { border-bottom: 1px solid var(--border-color, #2a3a6a); }
.delve-program-row { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; width: 100%; box-sizing: border-box; padding: 7px 8px; border: 0; background: none; color: var(--text, #e8eaf0); font: inherit; font-size: 16px; text-align: left; cursor: pointer; }
.delve-program-row:hover, .delve-program-row[aria-expanded="true"] { background: var(--bg-panel, rgba(255, 255, 255, .08)); }
.delve-program-meta { flex: none; font-size: 13px; opacity: .75; white-space: nowrap; }
.delve-program-new { display: inline-block; margin-left: 8px; padding: 1px 4px; line-height: 1.2; background: var(--gold, #ffd740); color: var(--bg-deep, #060b1e); font-size: 12px; text-shadow: none; }
.delve-program-details { padding: 4px 8px 12px; font-size: 14px; line-height: 1.5; }
.delve-program-details p { margin: 0 0 6px; }
.delve-program-next { color: var(--gold, #ffd740); }
html.stv-1997 .guide-ctrl-actions .delve-programs-btn::after { content: "Programs"; }
`;
  }

  function startProgramList() {
    const AHEAD_MS = cableListingsAheadMs(), DAY_MS = 24 * 3600 * 1000;
    const channelInAddress = () => decodeURIComponent(location.pathname.split('/')[1] || '');
    const BUTTON_PLACES = [
      { after: '.guide-actions > .guide-channel-btn:not(.delve-programs-btn)', looksLike: 'guide-channel-btn', channelId: highlightedChannel },
      { after: '.guide-ctrl-actions > .guide-ctrl-channel', looksLike: '', channelId: highlightedChannel },   // the guide's buttons on phones
      { after: '.cv-keys > .cv-guide', looksLike: '', channelId: channelInAddress },
    ];
    const PAGES = [['.app--guide .guide-info-channel-name', '.guide-channel-btn'], ['.cv-box', '.cv-guide']];

    function ensureProgramButtons() {
      if (!settings.programList) {
        document.querySelectorAll('.delve-programs-btn').forEach(button => button.remove());
        close();
        return;
      }
      PAGES.forEach(([page, siteButton]) => {
        if (document.querySelector(page) && !document.querySelector(siteButton)) warnMissing(siteButton, 'Program list button');
      });
      BUTTON_PLACES.forEach(({ after, looksLike, channelId }) => document.querySelectorAll(after).forEach(siteButton => {
        if (siteButton.parentElement.querySelector('.delve-programs-btn')) return;
        const button = el('button', 'delve-programs-btn bbtn bbtn-outline ' + looksLike, 'PROGRAMS');
        button.type = 'button';
        button.addEventListener('click', () => open(channelId()));
        siteButton.after(button);
      }));
    }

    let scrim = null, parts = null, lastFocus = null;
    let programs = [], onlyNew = false, newStatus = 'loading', nextShowings = null, openedFor = 0;   // openedFor: tells a late answer for an earlier channel apart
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
      const bar = el('div', 'delve-programs-bar'), filter = el('span', 'delve-programs-filter');
      parts = { title: el('h2', 'delve-title'), count: el('span'), filters: [['ALL', false], ['NEW', true]].map(makeFilter), body: el('div', 'delve-programs-body') };
      head.append(parts.title, closeButton);
      filter.append(...parts.filters.map(({ button }) => button));
      bar.append(parts.count, filter);
      box.append(head, bar, parts.body);
      scrim.append(box);
      root.append(scrim);
    }
    function makeFilter([name, showsNew]) {
      const button = el('button', 'popup-toggle-btn', name);
      button.type = 'button';
      button.addEventListener('click', () => { onlyNew = showsNew; parts.body.scrollTop = 0; render(); });
      return { button, showsNew };
    }

    const note = text => el('p', 'delve-changelog-note', text);
    function render() {
      parts.filters.forEach(({ button, showsNew }) => {
        button.classList.toggle('popup-toggle-btn--on', showsNew === onlyNew);
        button.setAttribute('aria-pressed', String(showsNew === onlyNew));
      });
      const shown = onlyNew ? programs.filter(({ isNew }) => isNew) : programs;
      if (onlyNew && newStatus !== 'known') {
        parts.count.textContent = '';
        parts.body.replaceChildren(note(newStatus === 'loading' ? 'Loading…' : "Couldn't check what is new. Try again later."));
        return;
      }
      parts.count.textContent = shown.length + (onlyNew ? ' new' : '') + (shown.length === 1 ? ' program' : ' programs');
      parts.body.replaceChildren(...(shown.length ? shown.map(makeRow) : [note('No new programs since the last line-up.')]));
    }
    function makeRow(program) {
      const { item, isNew } = program;
      const row = el('div', 'delve-program'), button = el('button', 'delve-program-row'), title = el('span', 'delve-program-title', item.title);
      button.type = 'button';
      button.setAttribute('aria-expanded', 'false');
      if (isNew) title.append(el('span', 'delve-program-new', 'NEW'));
      button.append(title, el('span', 'delve-program-meta', [item.year, fmtDur(item.duration)].filter(Boolean).join(' · ')));
      button.addEventListener('click', () => {
        const wasOpen = button.getAttribute('aria-expanded') === 'true';
        closeDetails();
        if (wasOpen) return;
        button.setAttribute('aria-expanded', 'true');
        row.append(makeDetails(program));
      });
      row.append(button);
      return row;
    }
    function closeDetails() {
      parts.body.querySelectorAll('.delve-program-details').forEach(details => details.remove());
      parts.body.querySelectorAll('[aria-expanded="true"]').forEach(button => button.setAttribute('aria-expanded', 'false'));
    }
    function makeDetails(program) {
      const details = el('div', 'delve-program-details'), links = makeLinks(program.detail, program.item, 'delve-program-links');
      const next = el('p', 'delve-program-next');
      next.dataset.key = program.key;
      if (program.detail.description) details.append(el('p', '', program.detail.description));
      details.append(next);
      if (links) details.append(links);
      fillNext(next);
      return details;
    }

    function fillNext(line) {
      line.hidden = !nextShowings;
      if (!nextShowings) return;
      const showing = (nextShowings.get(line.dataset.key) || []).find(({ end }) => end > Date.now());
      line.textContent = !showing ? 'Not on in the next 14 days' : showing.start <= Date.now() ? 'On now' : 'Next on: ' + showingTime(showing.start);
    }
    // "Tue 9:30 PM", with the date once the weekday alone could mean two days.
    function showingTime(start) {
      const isFar = start - Date.now() > 6 * DAY_MS;
      const day = new Date(start).toLocaleDateString('en-US', { weekday: 'short', ...(isFar ? { month: 'short', day: 'numeric' } : {}) });
      return day + ' ' + new Date(start).toLocaleTimeString('en-US', settings.clock24 ? { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' } : { hour: 'numeric', minute: '2-digit' });
    }
    // A marathon's programs give only their start, so each one ends where the next begins.
    function showingsByProgram(listings) {
      const byProgram = new Map();
      const add = (title, tape, start, end) => {
        const key = cableProgramKey({ title, tape });
        byProgram.set(key, [...(byProgram.get(key) || []), { start, end }]);
      };
      listings.forEach(({ title, tape, start, end, shows }) => {
        if (!shows.length) add(title, tape, start, end);
        shows.forEach((show, index) => add(show.title, show.tape, show.start, shows[index + 1] ? shows[index + 1].start : end));
      });
      return byProgram;
    }

    async function readPrograms(version) {
      const { m: lineup, d: details } = await getVersion(version);
      const byKey = new Map();
      lineup.items.forEach((item, index) => {
        const key = cableProgramKey({ title: item.title, tape: cableProgramTape(item) });
        if (!byKey.has(key)) byKey.set(key, { key, item, detail: (details.items || [])[index] || {}, isNew: false, sortKey: cableTitleSortKey(item.title) });
      });
      return [...byKey.values()].sort((a, b) => a.sortKey.localeCompare(b.sortKey, 'en', { numeric: true }));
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

    async function open(channelId) {
      if (!scrim) build();
      const opening = ++openedFor, isCurrent = () => opening === openedFor;
      programs = []; onlyNew = false; newStatus = 'loading'; nextShowings = null;
      render();
      parts.title.textContent = 'PROGRAMS';
      parts.count.textContent = '';
      parts.body.replaceChildren(note('Loading…'));
      lastFocus = document.activeElement;
      scrim.hidden = false;
      scrim.querySelector('.delve-close').focus({ preventScroll: true });
      try {
        const channel = (await getLineup()).channels.find(({ id }) => id === channelId);
        const version = cableCurrentVersion(channel), found = await readPrograms(version);
        if (!isCurrent()) return;
        programs = found;
        parts.title.textContent = channel.name + ' PROGRAMS';
        render();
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
      const openTitle = parts.body.querySelector('[aria-expanded="true"]');
      const openIndex = openTitle ? [...parts.body.children].indexOf(openTitle.parentElement) : -1, scrolled = parts.body.scrollTop;
      if (!onlyNew && !newKeys.size) return;
      render();
      if (openIndex !== -1 && !onlyNew) parts.body.children[openIndex].querySelector('button').click();
      parts.body.scrollTop = scrolled;
    }
    async function addShowings(channel, isCurrent) {
      try {
        const showings = await readShowings(channel);
        if (!isCurrent()) return;
        nextShowings = showings;
        parts.body.querySelectorAll('.delve-program-next').forEach(fillNext);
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
