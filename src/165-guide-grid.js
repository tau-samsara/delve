  // ---------------------------------------------------------------------------
  // Guide grid: the rows, the time scale and the listings that Show breaks (151), Group marathons (153) and Show play head (155)
  // share, so each page pass reads them once. Hoisted functions only; started by 62-start.js.
  // ---------------------------------------------------------------------------
  function startGuideGrid() {
    const HOUR_MS = 3600e3, REREAD_MS = HOUR_MS;
    const BEFORE_MS = 6 * HOUR_MS, AHEAD_MS = 34 * HOUR_MS;   // marathons on the edges come whole; the guide moves up to 24 hours ahead
    let siteListings = null, listings = null, listingsReadAt = 0;
    let rows = null;

    function readRow(track) {
      const cells = [...track.querySelectorAll(':scope > .grid-program[data-start]')]
        .map(element => ({ element, start: Number(element.dataset.start), left: parseFloat(element.style.left) }));
      return { track, channelId: track.closest('.grid-row').dataset.channel, cells };
    }
    // [{ track, channelId, cells: [{ element, start, left }] }] of the site's own cells, kept until the running code ends.
    function read() {
      if (!rows) {
        rows = [...document.querySelectorAll('.tv-grid .grid-row[data-channel] .grid-track')].map(readRow);
        Promise.resolve().then(() => { rows = null; });
      }
      return rows;
    }

    // { percentPerMs, placeOf(time) } in percent of the row, or null. A row's first cells may be drawn off their real start.
    function timeScale() {
      for (const { cells } of read()) {
        const first = cells[2], last = cells[cells.length - 1];
        if (!first || first === last) continue;
        const percentPerMs = (last.left - first.left) / (last.start - first.start);
        return { percentPerMs, placeOf: time => first.left + (time - first.start) * percentPerMs };
      }
      return null;
    }

    // Every channel's programs around now (94), as one promise an hour.
    function readListings() {
      if (!listings || Date.now() - listingsReadAt >= REREAD_MS) {
        listingsReadAt = Date.now();
        siteListings = siteListings || createCableSiteListings();
        listings = siteListings.read(listingsReadAt - BEFORE_MS, listingsReadAt + AHEAD_MS);
      }
      return listings;
    }
    return { read, timeScale, readListings };
  }
