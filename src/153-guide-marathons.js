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

  function startGuideMarathons(guideGrid) {
    let usedListings = null, isUnavailable = false;
    let marathons = new Map();   // channel id -> Map(start -> { title, start, end, shows, showsText })
    const drawnMarathons = new Map();   // the site's cell -> { key, elements }
    const programOf = new WeakMap();   // a drawn program's element -> { title, start, end, year }

    function readMarathons() {
      if (isUnavailable || guideGrid.readListings() === usedListings) return;
      usedListings = guideGrid.readListings();
      usedListings
        .then(channels => {
          marathons = new Map(Object.entries(channels).map(([id, programs]) =>
            [id, new Map(programs.filter(({ shows }) => shows.length).map(marathon => [marathon.start, { ...marathon, showsText: JSON.stringify(marathon.shows) }]))]));
          ensure();
        })
        .catch(err => {
          isUnavailable = true;
          console.warn('[delve] site schedule functions not usable (' + err.message + '); Group marathons unavailable');
        });
    }

    // Where each program still in the marathon's cell is drawn, in percent of the row.
    function placedPrograms(marathon, cell, nextCell, perMs) {
      const isBreakShown = cell.element.hasAttribute('data-delve-break');
      const cellLeft = cell.left, nextLeft = cellLeft + parseFloat(cell.element.style.width);
      const nextStart = nextCell ? nextCell.start : marathon.end;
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
      const key = [mode, cell.className, marathon.showsText, ...placed.flatMap(({ left, right, isOn }) => [left, right, isOn])].join('\n');
      const drawn = drawnMarathons.get(cell);
      if (drawn && drawn.key === key && drawn.elements.every(element => element.isConnected)) return;
      if (drawn) erase(cell);
      const elements = mode === 'container' ? drawContainer(marathon, cell, placed) : drawSeparate(cell, placed);
      drawnMarathons.set(cell, { key, elements });
      cell.setAttribute('data-delve-marathon', mode);
    }

    function ensure() {
      const rows = settings.groupMarathons === 'on' ? [] : guideGrid.read();
      if (rows.length) readMarathons();
      const scale = rows.length ? guideGrid.timeScale() : null, split = new Set();
      if (scale && scale.percentPerMs > 0) rows.forEach(({ channelId, cells }) => {
        const listed = marathons.get(channelId);
        if (!listed) return;
        cells.forEach((cell, index) => {
          const { element } = cell;
          const marathon = element.matches('.marathon:not(.grid-program--bare)') && listed.get(cell.start);   // bare: too narrow for text
          const placed = marathon ? placedPrograms(marathon, cell, cells[index + 1], scale.percentPerMs) : [];
          if (!placed.length) return;
          split.add(element);
          draw(element, marathon, placed);
        });
      });
      [...drawnMarathons.keys()].filter(cell => !split.has(cell)).forEach(erase);
      programCard.ensure();
    }

    const programCard = startGuideProgramCard(element => programOf.get(element));
    return { ensure };
  }
