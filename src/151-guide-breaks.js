  // ---------------------------------------------------------------------------
  // Show breaks: the break between two programs in the guide, as a pale strip. The site draws each program up to the next
  // one's start; the real ends come from its scheduling functions (94). Hoisted functions only; started by 62-start.js.
  // ---------------------------------------------------------------------------
  function guideBreaksCss() {
    return `
.tv-grid .grid-program[data-delve-break] { width: calc(var(--stv-cell-width) - var(--delve-break)) !important; }   /* !important: the site sets the width inline */
.tv-grid { --delve-break-color: color-mix(in srgb, var(--text-mid) 28%, transparent); --delve-break-shift: 2px; }   /* the site's cells end 4px early: the strip sits in the middle */
html[data-delve-skin="minimal"] .tv-grid { --delve-break-shift: 0px; }   /* its cells end 1px early on both sides */
.tv-grid .grid-track[data-delve-breaks] { padding: 2px 0; background: var(--delve-breaks) no-repeat content-box; }
`;
  }

  function startGuideBreaks() {
    const HOUR_MS = 3600e3, REREAD_MS = HOUR_MS;
    const BEFORE_MS = HOUR_MS, AHEAD_MS = 34 * HOUR_MS;   // the guide moves up to 24 hours ahead
    let siteListings = null, readAt = 0, isUnavailable = false;
    let breakStarts = new Map();   // channel id -> Map(start of the program after the break -> start of the break)

    function readBreaks() {
      if (isUnavailable || Date.now() - readAt < REREAD_MS) return;
      readAt = Date.now();
      siteListings = siteListings || createCableSiteListings();
      siteListings.read(readAt - BEFORE_MS, readAt + AHEAD_MS)
        .then(channels => {
          breakStarts = new Map(Object.entries(channels).map(([id, programs]) => [id, breaksBetween(programs)]));
          ensure();
          guidePlayHead.ensure();
        })
        .catch(err => {
          isUnavailable = true;
          console.warn('[delve] site schedule functions not usable (' + err.message + '); Show breaks unavailable');
        });
    }
    function breaksBetween(programs) {
      const found = new Map();
      programs.slice(1).forEach((next, index) => {
        if (programs[index].end < next.start) found.set(next.start, programs[index].end);
      });
      return found;
    }

    const startOf = cell => Number(cell.dataset.start), leftOf = cell => parseFloat(cell.style.left);
    const programCells = track => [...track.querySelectorAll(':scope > .grid-program[data-start]')];
    // How much of the row one millisecond takes. A row's first cells may be drawn off their real start.
    function percentPerMs(tracks) {
      for (const track of tracks) {
        const cells = programCells(track).slice(2);
        const first = cells[0], last = cells[cells.length - 1];
        if (first !== last) return (leftOf(last) - leftOf(first)) / (startOf(last) - startOf(first));
      }
      return 0;
    }

    function drawBreaks(track, perMs) {
      const starts = breakStarts.get(track.closest('.grid-row').dataset.channel);
      const cells = programCells(track), strips = [];
      cells.forEach((cell, index) => {
        const next = cells[index + 1], breakEnd = next && startOf(next);
        const breakStart = starts && next ? starts.get(breakEnd) : undefined;
        const isBreakOn = breakStart <= Date.now() && breakEnd > Date.now();   // the site keeps the last program current
        if (breakStart === undefined || isBreakOn) { clearCell(cell); return; }
        const size = (breakEnd - breakStart) * perMs, end = leftOf(next);
        cell.setAttribute('data-delve-break', '');
        cell.style.setProperty('--delve-break', size + '%');
        const from = `calc(${end - size}% - var(--delve-break-shift))`, to = `calc(${end}% - var(--delve-break-shift))`;
        strips.push(`transparent ${from}, var(--delve-break-color) ${from}, var(--delve-break-color) ${to}, transparent ${to}`);
      });
      if (!strips.length) { clearTrack(track); return; }
      track.setAttribute('data-delve-breaks', '');
      track.style.setProperty('--delve-breaks', `linear-gradient(90deg, ${strips.join(', ')})`);
    }
    function clearCell(cell) {
      if (!cell.hasAttribute('data-delve-break')) return;
      cell.removeAttribute('data-delve-break');
      cell.style.removeProperty('--delve-break');
    }
    function clearTrack(track) {
      if (!track.hasAttribute('data-delve-breaks')) return;
      track.removeAttribute('data-delve-breaks');
      track.style.removeProperty('--delve-breaks');
    }

    function ensure() {
      if (!settings.showBreaks) {
        document.querySelectorAll('.grid-program[data-delve-break]').forEach(clearCell);
        document.querySelectorAll('.grid-track[data-delve-breaks]').forEach(clearTrack);
        return;
      }
      const tracks = [...document.querySelectorAll('.tv-grid .grid-row[data-channel] .grid-track')];
      if (!tracks.length) return;
      readBreaks();
      const perMs = percentPerMs(tracks);
      if (perMs > 0) tracks.forEach(track => drawBreaks(track, perMs));
    }
    return { ensure };
  }
