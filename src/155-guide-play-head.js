  // ---------------------------------------------------------------------------
  // Show play head: a red line at the current time down the whole guide, behind the programs' titles. The row's own line
  // shows between its cells; the cell it crosses draws its own. Hoisted functions only; started by 62-start.js.
  // ---------------------------------------------------------------------------
  function guidePlayHeadCss() {
    return `
.tv-grid [data-delve-play-head]::before { content: ''; position: absolute; top: 0; bottom: 0; left: var(--delve-play-head); width: 2px; background: #ff3030; pointer-events: none; }
.tv-grid .grid-program[data-delve-play-head] { isolation: isolate; }   /* keeps the line above the cell's background */
.tv-grid .grid-program[data-delve-play-head]::before { z-index: -1; }
`;
  }

  function startGuidePlayHead() {
    const MOVE_MS = 10e3;
    const startOf = cell => Number(cell.dataset.start), leftOf = cell => parseFloat(cell.style.left);

    // Where the current time is, in percent of the row. A row's first cells may be drawn off their real start.
    function currentTimePlace(tracks) {
      for (const track of tracks) {
        const cells = [...track.querySelectorAll(':scope > .grid-program[data-start]')].slice(2);
        const first = cells[0], last = cells[cells.length - 1];
        if (first === last) continue;
        const percentPerMs = (leftOf(last) - leftOf(first)) / (startOf(last) - startOf(first));
        return leftOf(first) + (Date.now() - startOf(first)) * percentPerMs;
      }
      return null;
    }

    // Moved onto a whole screen pixel, so rounding can't draw the line's parts a pixel apart.
    function onWholePixel(place, track) {
      const { left, width } = track.getBoundingClientRect();
      if (!width) return place;
      const x = Math.round((left + place / 100 * width) * devicePixelRatio) / devicePixelRatio;
      return (x - left) / width * 100;
    }
    // The time header has borders the rows don't, so the same percentage is a little off there.
    function placeInHeader(axisTrack, place, track) {
      const xIn = element => { const { left, width } = element.getBoundingClientRect(); return left + place / 100 * width; };
      return `calc(${place}% + ${xIn(track) - xIn(axisTrack)}px)`;
    }

    function placeInCell(cell, place) {
      const shownBreak = parseFloat(cell.style.getPropertyValue('--delve-break')) || 0;   // Show breaks shortens the cell
      const share = (place - leftOf(cell)) / (parseFloat(cell.style.width) - shownBreak);
      if (!(share >= 0 && share < 1)) return null;
      const borders = cell.offsetWidth - cell.clientWidth;   // the line is placed inside the cell's borders
      return `calc((100% + ${borders}px) * ${share} - ${cell.clientLeft}px)`;
    }

    function clear(element) {
      element.removeAttribute('data-delve-play-head');
      element.style.removeProperty('--delve-play-head');
    }

    function ensure() {
      const tracks = settings.showPlayHead ? [...document.querySelectorAll('.tv-grid .grid-row[data-channel] .grid-track')] : [];
      const timePlace = currentTimePlace(tracks), places = new Map();
      if (timePlace !== null && timePlace >= 0 && timePlace <= 100) {
        const shownTrack = tracks.find(track => track.offsetWidth) || tracks[0];
        const place = onWholePixel(timePlace, shownTrack);
        document.querySelectorAll('.tv-grid .grid-axis-track').forEach(axisTrack => places.set(axisTrack, placeInHeader(axisTrack, place, shownTrack)));
        tracks.forEach(track => places.set(track, place + '%'));
        tracks.flatMap(track => [...track.querySelectorAll(':scope > .grid-program')]).forEach(cell => {
          const cellPlace = placeInCell(cell, place);
          if (cellPlace) places.set(cell, cellPlace);
        });
      }
      document.querySelectorAll('[data-delve-play-head]').forEach(element => { if (!places.has(element)) clear(element); });
      places.forEach((left, element) => {
        element.setAttribute('data-delve-play-head', '');
        element.style.setProperty('--delve-play-head', left);
      });
    }

    setInterval(ensure, MOVE_MS);
    return { ensure };
  }
