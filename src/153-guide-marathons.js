  // ---------------------------------------------------------------------------
  // Group marathons: a marathon in the guide as the site draws it (On), as its name over a line per program (Container), or
  // as separate programs (Off). Its programs come from the site's scheduling functions (94); a click on one opens its card (154).
  // Hoisted functions only; started by 62-start.js.
  // ---------------------------------------------------------------------------
  function groupMarathonsChoices() {
    return [{ key: 'on', name: 'On' }, { key: 'container', name: 'Container' }, { key: 'off', name: 'Off' }];
  }
  function guideMarathonsCss() {
    return `
.tv-grid .grid-program[data-delve-marathon="off"] { visibility: hidden; pointer-events: none; }
.tv-grid .grid-program[data-delve-marathon="container"] > :not(.delve-marathon) { visibility: hidden; }
.delve-marathon { position: absolute; inset: 0; font-style: normal; text-align: left; }
.delve-marathon-name { position: absolute; inset: 0 0 50%; display: flex; align-items: center; gap: 10px; padding: 0 7px; overflow: hidden; white-space: nowrap; background: color-mix(in srgb, var(--bg-deep) 45%, transparent); }
.tv-grid.tv-grid .grid-program .delve-marathon-name > .grid-program-title { display: block !important; flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap !important; }
.tv-grid.tv-grid .grid-program .delve-marathon-name > .grid-program-duration { flex: 0 1000 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.delve-marathon > .delve-marathon-program { position: absolute; top: 50%; bottom: 0; box-sizing: border-box; }
.delve-marathon > .delve-marathon-program + .delve-marathon-program { border-left: 1px solid color-mix(in srgb, var(--text-mid) 45%, transparent); }
.delve-marathon > :is(.delve-marathon-name, .delve-marathon-program):hover { background: color-mix(in srgb, var(--text-mid) 25%, transparent); }
`;
  }

  function startGuideMarathons() {
    const HOUR_MS = 3600e3, REREAD_MS = HOUR_MS;
    const BEFORE_MS = 6 * HOUR_MS, AHEAD_MS = 34 * HOUR_MS;   // marathons on the edges come whole; the guide moves up to 24 hours ahead
    let siteListings = null, readAt = 0, isUnavailable = false;
    let marathons = new Map();   // channel id -> Map(start -> { title, start, end, shows })
    const drawnMarathons = new Map();   // the site's cell -> { key, elements }
    const programOf = new WeakMap();   // a drawn program's element -> { title, start, end, year }

    function readMarathons() {
      if (isUnavailable || Date.now() - readAt < REREAD_MS) return;
      readAt = Date.now();
      siteListings = siteListings || createCableSiteListings();
      siteListings.read(readAt - BEFORE_MS, readAt + AHEAD_MS)
        .then(channels => {
          marathons = new Map(Object.entries(channels).map(([id, programs]) =>
            [id, new Map(programs.filter(({ shows }) => shows.length).map(marathon => [marathon.start, marathon]))]));
          ensure();
        })
        .catch(err => {
          isUnavailable = true;
          console.warn('[delve] site schedule functions not usable (' + err.message + '); Group marathons unavailable');
        });
    }

    const startOf = cell => Number(cell.dataset.start), leftOf = cell => parseFloat(cell.style.left);
    const siteCells = track => [...track.querySelectorAll(':scope > .grid-program[data-start]')];
    // How much of the row one millisecond takes. A row's first cells may be drawn off their real start.
    function percentPerMs(tracks) {
      for (const track of tracks) {
        const cells = siteCells(track).slice(2);
        const first = cells[0], last = cells[cells.length - 1];
        if (first !== last) return (leftOf(last) - leftOf(first)) / (startOf(last) - startOf(first));
      }
      return 0;
    }

    // Where each program still in the marathon's cell is drawn, in percent of the row.
    function placedPrograms(marathon, cell, nextCell, perMs) {
      const isBreakShown = cell.hasAttribute('data-delve-break');
      const cellLeft = leftOf(cell), nextLeft = cellLeft + parseFloat(cell.style.width);
      const nextStart = nextCell ? startOf(nextCell) : marathon.end;
      const placeOf = time => Math.max(cellLeft, nextLeft - (nextStart - time) * perMs);
      const lastEnd = isBreakShown ? marathon.end : nextStart;
      return marathon.shows
        .map((show, index) => {
          const next = marathon.shows[index + 1], until = next ? next.start : lastEnd;
          return { show, left: placeOf(show.start), right: placeOf(until), isOn: show.start <= Date.now() && until > Date.now() };
        })
        .filter(({ left, right }) => right > left);
    }

    function programElement({ show, left, right }, cls, leftEdge, fullWidth) {
      const program = el('div', cls + ' delve-marathon-program');
      program.title = show.title + ' (' + guideLengthText(show.end - show.start) + ')';
      program.style.left = (left - leftEdge) / fullWidth * 100 + '%';
      program.style.width = (right - left) / fullWidth * 100 + '%';
      programOf.set(program, show);
      return program;
    }
    function drawContainer(marathon, cell, placed) {
      const name = el('div', 'delve-marathon-name');
      name.append(el('span', 'grid-program-title', marathon.title),
        el('span', 'grid-program-duration', marathon.shows.length + ' shows · ' + guideLengthText(marathon.end - marathon.start)));
      const box = el('div', 'delve-marathon'), left = placed[0].left, width = placed[placed.length - 1].right - left;
      box.append(name, ...placed.map(program => programElement(program, '', left, width)));
      cell.append(box);
      return [box];
    }
    // The markup of the site's own program cells, so its styles apply.
    function drawSeparate(cell, placed) {
      const programs = placed.map(program => {
        const { show, left, right, isOn } = program;
        const element = programElement(program, 'grid-program' + (isOn && cell.classList.contains('current') ? ' current' : ''), 0, 100);
        element.style.setProperty('--stv-cell-left', left + '%');
        element.style.setProperty('--stv-cell-width', right - left + '%');
        const title = el('span', 'grid-program-title', show.title), details = el('span', 'grid-program-duration');
        const when = el('span', 'grid-program-when' + (show.year ? ' grid-program-when--dated' : ''));
        if (show.year) {
          title.append(el('span', 'grid-program-year grid-program-year--title', show.year));
          when.append(el('span', 'grid-program-year grid-program-year--line', show.year));
        }
        when.append(el('span', 'grid-program-len', guideLengthText(show.end - show.start)));
        details.append(when);
        element.append(title, details);
        return element;
      });
      cell.after(...programs);
      return programs;
    }

    function erase(cell) {
      drawnMarathons.get(cell).elements.forEach(element => element.remove());
      drawnMarathons.delete(cell);
      cell.removeAttribute('data-delve-marathon');
    }
    function draw(cell, marathon, placed) {
      const mode = settings.groupMarathons;
      const key = JSON.stringify([mode, cell.className, placed]);
      const drawn = drawnMarathons.get(cell);
      if (drawn && drawn.key === key && drawn.elements.every(element => element.isConnected)) return;
      if (drawn) erase(cell);
      const elements = mode === 'container' ? drawContainer(marathon, cell, placed) : drawSeparate(cell, placed);
      drawnMarathons.set(cell, { key, elements });
      cell.setAttribute('data-delve-marathon', mode);
    }

    function ensure() {
      const tracks = settings.groupMarathons === 'on' ? [] : [...document.querySelectorAll('.tv-grid .grid-row[data-channel] .grid-track')];
      if (tracks.length) readMarathons();
      const perMs = percentPerMs(tracks), split = new Set();
      if (perMs > 0) tracks.forEach(track => {
        const listed = marathons.get(track.closest('.grid-row').dataset.channel);
        if (!listed) return;
        siteCells(track).forEach((cell, index, cells) => {
          const marathon = cell.matches('.marathon:not(.grid-program--bare)') && listed.get(startOf(cell));   // bare: too narrow for text
          const placed = marathon ? placedPrograms(marathon, cell, cells[index + 1], perMs) : [];
          if (!placed.length) return;
          split.add(cell);
          draw(cell, marathon, placed);
        });
      });
      [...drawnMarathons.keys()].filter(cell => !split.has(cell)).forEach(erase);
      programCard.ensure();
    }

    const programCard = startGuideProgramCard(element => programOf.get(element));
    return { ensure };
  }
