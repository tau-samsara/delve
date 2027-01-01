  // ---------------------------------------------------------------------------
  // Cable box guide rows: the time row and the channel rows by three half-hours, with the highlighted program or
  // channel and the moves between them. The guide (06) and the mini-guide (12) each
  // make their own set.
  // 14-cablebox.js returns before this file runs; the guides call this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function createCableGuideRows({ rowCounts, isSingleHeight, guideSetup, schedule, seriesTitles, visibleChannels, currentChannelId, favorites, isFavoritesOnly, startsWithClock = false, onDetails }) {
    const COLUMNS = 3;
    const COLUMN_MS = 30 * 60 * 1000;
    const WINDOW_MS = COLUMNS * COLUMN_MS;
    const CHANNEL_COLUMN = 20.5, END_COLUMN = 7.6;   // % of the guide width
    const END_SHARE = END_COLUMN / (100 - CHANNEL_COLUMN - END_COLUMN);   // the end column, as a share of the listings
    const AHEAD_MS = cableListingsAheadMs();
    const ROWS_CSS = `
.delve-cablebox-guide-times, .delve-cablebox-guide-row { display: grid; grid-template-columns: ${CHANNEL_COLUMN}% 1fr ${END_COLUMN}%; }
.delve-cablebox-guide-times { align-items: center; background: var(--cb-bar); border-top: var(--cb-divider-width) solid var(--cb-divider); line-height: 1; min-height: 0; }
.delve-cablebox-guide-day { position: relative; text-align: center; white-space: nowrap; }
.delve-cablebox-guide-list-icon { position: absolute; left: calc(var(--u) * 1); top: 50%; transform: translateY(-50%); width: calc(var(--u) * 4); height: calc(var(--u) * 4); }
.delve-cablebox-guide-labels { position: relative; display: grid; grid-template-columns: repeat(${COLUMNS}, 1fr); text-align: center; }
.delve-cablebox-guide-labels > span, .delve-cablebox-guide-arrow {
  position: relative; left: calc((var(--cb-tick-width) + var(--cb-line-width)) / -2);   /* centered on the program lines */
  border-left: var(--cb-tick-width) solid; line-height: calc(var(--u) * 4.2);
}
/* The arrow's line, drawn here because the arrow's shadow would also fall from it. */
.delve-cablebox-guide-labels::after {
  content: ''; position: absolute; left: calc(100% - (var(--cb-tick-width) + var(--cb-line-width)) / 2); top: 50%; transform: translateY(-50%);
  width: var(--cb-tick-width); height: calc(var(--u) * 4.2); background: currentColor;
}
.delve-cablebox-guide-arrow { height: calc(var(--u) * 4.2); border-left-color: transparent; }
:is(.delve-cablebox-guide-arrow, .delve-cablebox-guide-earlier) { filter: drop-shadow(var(--cb-icon-shadow)); }
.delve-cablebox-guide-arrow::before {
  content: ''; position: absolute; left: calc(var(--u) * 1.1); top: calc(var(--u) * 0.95); width: calc(var(--u) * 1.25); height: calc(var(--u) * 2.3);
  background: currentColor; clip-path: polygon(0 0, 100% 50%, 0 100%);
}
/* Larger than the arrow drawn in it, for the mouse. */
.delve-cablebox-guide-earlier { position: absolute; right: 0; top: 50%; transform: translateY(-50%); width: calc(var(--u) * 3); height: calc(var(--u) * 4.2); }
.delve-cablebox-guide-earlier[hidden] { display: none; }
.delve-cablebox-guide-earlier::before {
  content: ''; position: absolute; right: calc(var(--u) * 1.1); top: calc(var(--u) * 0.95); width: calc(var(--u) * 1.25); height: calc(var(--u) * 2.3);
  background: currentColor; clip-path: polygon(100% 0, 0 50%, 100% 100%);
}
.delve-cablebox-guide-rows {
  display: grid; gap: var(--cb-line-width) 0; padding: var(--cb-line-width) 0; line-height: 1.02; min-height: 0;
  background: linear-gradient(to right, var(--cb-bar) ${CHANNEL_COLUMN}%, var(--cb-line) 0);   /* the lines between rows */
}
.delve-cablebox-guide-row { min-height: 0; }
.delve-cablebox-guide-channel-icon { flex: none; width: calc(var(--u) * 6.4); height: calc(var(--u) * 6.4); }
.delve-cablebox-guide-channel-text { flex: 1; min-width: 0; }
.delve-cablebox-guide-channel-text {
  white-space: nowrap; overflow: hidden; padding: 0.1em 0; text-shadow: 0.015em 0, -0.015em 0, 0 0.015em, 0 -0.015em;   /* between regular and bold; a text stroke leaves gaps in the 5s */
  --8s-ls: 0.015em; letter-spacing: var(--8s-ls);   /* the site's theme sets every element's spacing from --8s-ls */
}
.delve-cablebox-guide-channel-name { display: inline-block; }
.delve-cablebox-guide-channel {
  display: flex; align-items: center; gap: calc(var(--u) * 0.8); text-align: center; line-height: 1.02;
  background: var(--cb-channel); color: var(--cb-channel-text); text-shadow: none;
  padding: 0 calc(var(--cb-edge-width) + var(--u) * 0.8) 0 var(--cb-edge-width); overflow: hidden;
  border-right: var(--cb-edge-width) solid var(--cb-bar); box-shadow: inset calc(var(--cb-edge-width) * -1) 0 var(--cb-channel-edge);
}
.delve-cablebox-guide-channel--on { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
.delve-cablebox-guide-cells { position: relative; background: var(--cb-line); }
.delve-cablebox-guide-cell {
  position: absolute; top: 0; bottom: 0; box-sizing: border-box; display: flex; align-items: center; padding: 0 var(--cb-cell-indent);
  background: var(--cb-program); border-right: var(--cb-line-width) solid var(--cb-line); overflow: hidden;
}
.delve-cablebox-guide-cell > span { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; text-overflow: ellipsis; padding: 0.1em 0; }   /* room for the tails of letters */
.delve-cablebox-guide-cell--past-end { border-right: 0; }
.delve-cablebox-guide-break { position: absolute; top: 0; bottom: 0; background: var(--cb-divider); }
.delve-cablebox-guide-rows--single .delve-cablebox-guide-cell > span { -webkit-line-clamp: 1; padding: 0; }
.delve-cablebox-guide-rows--single .delve-cablebox-guide-channel-icon { width: calc(var(--u) * 3.8); height: calc(var(--u) * 3.8); }
.delve-cablebox-guide-rows--single .delve-cablebox-guide-channel-text { display: flex; gap: 0.4em; padding: 0; text-align: left; }
.delve-cablebox-guide-rows--single .delve-cablebox-guide-channel-name-space { flex: 1; min-width: 0; overflow: hidden; }
.delve-cablebox-guide-cell { container-type: inline-size; }
@container (max-width: 4ch) {
  .delve-cablebox-guide-cell > span { font-size: 0; margin-left: calc(-1 * var(--cb-cell-indent)); overflow: visible; }   /* a dash from the cell line replaces the title */
  .delve-cablebox-guide-cell > span::before {
    content: ''; display: block; width: calc(var(--u) * 2.65); height: var(--cb-line-width);
    background: var(--cb-line); transform: translateY(var(--u));
  }
  .delve-cablebox-guide-cell--on > span::before { background: currentColor; }
}
.delve-cablebox-guide-cell--movie { background: var(--cb-movie); }
.delve-cablebox-guide-cell--marathon { background: var(--cb-marathon); }
/* TV-MA, and a tape whose archive.org server is offline */
.delve-cablebox-guide-cell--mature { background: var(--cb-mature); }
.delve-cablebox-guide-cell--offline { background: var(--cb-offline); color: var(--cb-offline-text); }
.delve-cablebox-guide-cell--on { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
.delve-cablebox-guide-heart { width: 0.75em; height: 0.75em; margin-left: 0.3em; }
.delve-cablebox-guide-blank { background: var(--cb-bar); margin-bottom: calc(var(--cb-line-width) * -1); }   /* below the last of fewer channels than rows, over the bottom line */
.delve-cablebox-guide-end { background: var(--cb-program); }
.delve-cablebox-guide-rows:has(> .delve-cablebox-guide-empty) { background: var(--cb-bar); }
.delve-cablebox-guide-empty { grid-row: 1 / -1; align-self: center; padding: 0 calc(var(--u) * 8); text-align: center; line-height: 1.3; }
`;

    const clockTime = cableClockTime;
    const halfHourFloor = ms => Math.floor(ms / COLUMN_MS) * COLUMN_MS;
    const node = (tag, className, text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text != null) element.textContent = text;
      return element;
    };

    const parts = {
      day: node('span', 'delve-cablebox-guide-day'),
      dayText: node('span', 'delve-cablebox-guide-day-text'),
      earlier: cableMouseTarget(node('span', 'delve-cablebox-guide-earlier'), { press: scrollEarlier }),
      labels: node('div', 'delve-cablebox-guide-labels'),
      rows: node('div', 'delve-cablebox-guide-rows'),
    };
    const times = node('div', 'delve-cablebox-guide-times');
    parts.day.append(parts.dayText, parts.earlier);
    times.append(parts.day, parts.labels, cableMouseTarget(node('span', 'delve-cablebox-guide-arrow'), { press: scrollLater }));
    function addStyle() {
      if (root.querySelector('.delve-cablebox-guide-rows-style')) return;
      const style = document.createElement('style');
      style.className = 'delve-cablebox-guide-rows-style';
      style.textContent = ROWS_CSS;
      root.appendChild(style);
    }

    // channels: the visible channels when the guide opened; top: the first row's index; row: the highlighted one;
    // windowStart: the first column's time; focus: a time inside the highlighted program;
    // onChannel: the channel cell is highlighted instead.
    let channels = [], top = 0, row = 0, windowStart = 0, focus = 0, onChannel = false;
    const rowCount = () => (isSingleHeight() ? rowCounts.single : rowCounts.double);
    const firstColumn = () => halfHourFloor(Date.now());
    const lastStart = () => firstColumn() + AHEAD_MS;
    const hasPages = () => channels.length > rowCount();
    const lastTop = () => Math.max(0, channels.length - rowCount());   // the list ends on a full screen
    const selectedChannel = () => channels[top + row] || null;
    function openAt(index) {
      top = Math.min(index, lastTop());
      row = index - top;
    }
    function scrollTo(index) {
      if (index < top) top = index;
      else if (index >= top + rowCount()) top = index - rowCount() + 1;
      row = index - top;
    }
    const listedPrograms = (channel, from, to) => schedule.programs(channel.id, from, to, { groupMarathons: guideSetup.groupsMarathons() });
    function programAt(channel, time) {
      const list = listedPrograms(channel, time, time + 1);
      return list.find(program => program.start <= time) || null;
    }
    const selectedProgram = () => (selectedChannel() && !onChannel ? programAt(selectedChannel(), focus) : null);
    // A program lasts until the next one starts, or with breaks shown until its own end. A break on now is not shown.
    function shownEnd(program) {
      const isOnBreak = program.airEnd <= Date.now() && program.end > Date.now();
      return guideSetup.showsBreaks() && !isOnBreak ? program.airEnd : program.end;
    }
    function programToOpen() {
      const program = selectedProgram();
      return program && { ...program, end: shownEnd(program) };
    }

    const isLoading = () => !channels.length || !schedule.isReady();
    let comparison = guideSetup.channelComparison();   // renewed when the guide opens, so the order holds while it is open
    function startAtCurrentChannel() {
      channels = visibleChannels().slice().sort(comparison);
      openAt(Math.max(0, channels.findIndex(channel => channel.id === currentChannelId())));
    }
    function startNow() {
      comparison = guideSetup.channelComparison();
      startAtCurrentChannel();
      windowStart = firstColumn();
      focus = Date.now();
      onChannel = false;
    }
    // The row's programs. The site's schedule may leave out one that just finished: an untitled block stands in for it.
    function rowPrograms(channel, windowEnd) {
      const programs = listedPrograms(channel, windowStart, windowEnd);
      const first = programs[0];
      if (first && first.start > windowStart && first.start <= Date.now()) programs.unshift({ title: '', start: windowStart, end: first.start, airEnd: first.start });
      return programs;
    }
    // Places a block of the row; true when it runs on into the end column.
    function place(block, from, until) {
      const windowEnd = windowStart + WINDOW_MS;
      const start = Math.max(from, windowStart), pastEnd = !(until <= windowEnd);
      block.style.left = (start - windowStart) / WINDOW_MS * 100 + '%';
      block.style.width = (((pastEnd ? windowEnd : until) - start) / WINDOW_MS + (pastEnd ? END_SHARE : 0)) * 100 + '%';
      return pastEnd;
    }
    function listIcon() {
      const icon = cablePathIcon(isFavoritesOnly() ? cableFavoriteListingsPath() : cableListingsPath());
      icon.setAttribute('class', 'delve-cablebox-guide-list-icon');
      return icon;
    }
    let drawnRowCount = 0;
    function fitRowCount() {
      if (drawnRowCount === rowCount()) return;
      drawnRowCount = rowCount();
      parts.rows.style.gridTemplateRows = 'repeat(' + drawnRowCount + ', minmax(0, 1fr))';
      parts.rows.classList.toggle('delve-cablebox-guide-rows--single', isSingleHeight());
      const index = top + row;
      top = Math.min(top, lastTop());
      scrollTo(index);
    }
    let drawn = null;   // { channels, top, windowStart, names, cells: [{ element, offset, start }] } of the rows on screen
    window.addEventListener('resize', () => { drawn = null; });   // the key line may have more or less room
    // After a move within the rows on screen; false when they have to be drawn again.
    function moveHighlight() {
      const showsSameRows = drawn && drawn.channels === channels && drawn.top === top && drawn.windowStart === windowStart && drawnRowCount === rowCount();
      if (!showsSameRows || Date.now() >= changesAt) return false;
      if (focus < Date.now()) focus = Date.now();
      const program = selectedProgram();
      drawn.names.forEach((name, offset) => name.classList.toggle('delve-cablebox-guide-channel--on', offset === row && onChannel));
      drawn.cells.forEach(({ element, offset, start }) => element.classList.toggle('delve-cablebox-guide-cell--on', offset === row && !!program && start === program.start));
      return true;
    }
    let changesAt = 0;   // when the rows next look different: the minute's end, or a shown program's start or end
    // isMove: only the highlight may have changed since the last drawing. True when that was all there was to draw.
    function render(isMove = false) {
      if (isMove && moveHighlight()) return true;
      drawn = null;
      if (!channels.length) startAtCurrentChannel();   // opened before the lineup arrived
      fitRowCount();
      const now = new Date();
      changesAt = new Date(now).setSeconds(60, 0);
      if (windowStart < firstColumn()) windowStart = firstColumn();
      if (focus < Date.now()) focus = Date.now();
      const windowEnd = windowStart + WINDOW_MS;
      const day = cableDayName(new Date(windowStart));
      parts.dayText.textContent = day === 'Today' && startsWithClock ? cableTimeNow() : day;
      parts.earlier.hidden = windowStart === firstColumn();
      parts.labels.replaceChildren(...Array.from({ length: COLUMNS }, (_, column) => node('span', '', clockTime(new Date(windowStart + column * COLUMN_MS)))));
      parts.labels.firstChild.prepend(listIcon());

      if (isLoading()) { parts.rows.replaceChildren(); return false; }

      const program = selectedProgram();
      const rows = [], names = [], drawnCells = [];
      for (let offset = 0; offset < Math.min(drawnRowCount, channels.length); offset++) {
        const rowChannel = channels[top + offset];
        const line = node('div', 'delve-cablebox-guide-row');
        const name = node('div', 'delve-cablebox-guide-channel');
        name.classList.toggle('delve-cablebox-guide-channel--on', offset === row && onChannel);
        cableMouseTarget(name, { point: () => { row = offset; onChannel = true; onDetails(true); }, highlightsFirst: true });
        const icon = cableChannelIcon(rowChannel, 'delve-cablebox-guide-channel-icon');
        if (icon) name.appendChild(icon);
        const text = node('div', 'delve-cablebox-guide-channel-text');
        const number = node('div', '', cableChannelNumber(rowChannel));
        if (favorites.has(rowChannel.id)) number.appendChild(cableHeartMark('delve-cablebox-guide-heart'));
        const nameSpace = node('div', 'delve-cablebox-guide-channel-name-space');
        nameSpace.append(node('span', 'delve-cablebox-guide-channel-name', rowChannel.name));
        text.append(number, nameSpace);
        name.appendChild(text);
        names.push(name);
        const cells = node('div', 'delve-cablebox-guide-cells');
        for (const shown of rowPrograms(rowChannel, windowEnd)) {
          changesAt = Math.min(changesAt, ...[shown.start, shown.airEnd, shown.end].filter(time => time > now));
          const programEnd = shownEnd(shown);
          if (programEnd < shown.end && programEnd < windowEnd) {
            const gap = node('div', 'delve-cablebox-guide-break');
            place(gap, programEnd, shown.end);
            cells.appendChild(gap);
          }
          if (programEnd <= windowStart) continue;
          const cell = node('div', 'delve-cablebox-guide-cell');
          cell.classList.toggle('delve-cablebox-guide-cell--past-end', place(cell, shown.start, programEnd));   // no line at the edge
          const finished = shown.end <= now;
          if (!finished) {
            cell.classList.toggle('delve-cablebox-guide-cell--movie', !shown.shows && !!schedule.movieGenres(rowChannel, shown, onDetails));
            cell.classList.toggle('delve-cablebox-guide-cell--marathon', !!shown.shows);
            const notice = shown.shows ? '' : schedule.programNotice(rowChannel, shown, onDetails);
            if (notice) cell.classList.add('delve-cablebox-guide-cell--' + notice);
            cell.appendChild(node('span', '', shown.shows ? shown.title : seriesTitles.shown(rowChannel, shown.title, onDetails).title));
            cableMouseTarget(cell, { point: () => pointAt(offset, shown), highlightsFirst: true });
          }
          if (offset === row && program && shown.start === program.start) cell.classList.add('delve-cablebox-guide-cell--on');
          cells.appendChild(cell);
          drawnCells.push({ element: cell, offset, start: shown.start });
        }
        line.append(name, cells, node('div', 'delve-cablebox-guide-end'));
        rows.push(line);
      }
      if (rows.length < drawnRowCount) {
        const blank = node('div', 'delve-cablebox-guide-blank');
        blank.style.gridRow = rows.length + 1 + ' / -1';
        rows.push(blank);
      }
      parts.rows.replaceChildren(...rows);
      parts.rows.querySelectorAll('.delve-cablebox-guide-channel-name').forEach(scrollLongCableName);
      drawn = { channels, top, windowStart, names, cells: drawnCells };
      return false;
    }

    function pointAt(offset, program) {
      row = offset;
      onChannel = false;
      focus = Math.max(program.start, windowStart, Date.now());
      onDetails(true);
    }
    // The arrow after the times: half an hour later.
    function scrollLater() {
      if (isLoading() || windowStart + WINDOW_MS >= lastStart()) return;
      windowStart += COLUMN_MS;
      focus = Math.max(focus, windowStart);
      onDetails();
    }
    // The arrow before the times: half an hour earlier.
    function scrollEarlier() {
      if (isLoading() || windowStart <= firstColumn()) return;
      windowStart -= COLUMN_MS;
      focus = Math.min(focus, windowStart + WINDOW_MS - 1);
      onDetails();
    }

    // Left / Right: the program before or after the highlighted one, scrolling the half-hours at the edges.
    // Left of the program on now is the channel cell.
    function moveAcross(direction) {
      const channel = selectedChannel();
      if (!channel) return;
      if (onChannel) {
        onChannel = direction < 0;
        return;
      }
      const program = selectedProgram();
      let target;
      if (direction > 0) {
        const next = program && Number.isFinite(program.end) ? programAt(channel, program.end) : null;
        target = next ? next.start : (program && Number.isFinite(program.end) ? program.end : focus + COLUMN_MS);
        if (target >= lastStart()) return;
      } else {
        if ((program ? program.start : focus) <= Date.now()) {
          onChannel = true;
          return;
        }
        const previous = program ? programAt(channel, program.start - 1) : null;
        target = previous ? Math.max(previous.start, Date.now()) : Math.max(focus - COLUMN_MS, Date.now());
        if (program && target >= program.start) return;
      }
      focus = target;
      while (focus >= windowStart + WINDOW_MS) windowStart += COLUMN_MS;
      while (focus < windowStart && windowStart > firstColumn()) windowStart -= COLUMN_MS;
    }
    // The same time a day later or earlier, no earlier than now and no later than the last listings.
    function moveDay(direction) {
      const lastWindowStart = lastStart() - WINDOW_MS;
      const newStart = Math.max(firstColumn(), Math.min(cableSameTimeOtherDay(windowStart, direction), lastWindowStart));
      if (newStart === windowStart) return;
      const newFocus = cableSameTimeOtherDay(focus, direction);
      windowStart = newStart;
      focus = Math.max(newStart, Date.now(), Math.min(newFocus, newStart + WINDOW_MS - 1));
    }
    // Down from the last channel goes to the first, and Up from the first to the last.
    function moveDown(step) {
      if (channels.length) scrollTo((top + row + step + channels.length) % channels.length);
    }
    function turnPage(direction) {
      const end = direction > 0 ? lastTop() : 0;
      if (top === end) top = lastTop() - end;   // the other end
      else top = Math.max(0, Math.min(top + direction * rowCount(), lastTop()));
    }

    // A typed channel number: that channel becomes the top row, or as near it as the end of the list allows, at the same time of day.
    function highlight(channel) {
      const index = channels.findIndex(candidate => candidate.id === channel.id);
      if (index === -1) startAtCurrentChannel();
      else openAt(index);
    }

    // Reads the channels again; when the highlighted one is gone, the next one takes its place, or the last.
    function refreshChannels() {
      const fromHighlighted = channels.slice(top + row);
      channels = visibleChannels().slice().sort(comparison);
      const next = channels.indexOf(fromHighlighted.find(channel => channels.includes(channel)));
      top = Math.min(top, lastTop());
      scrollTo(next === -1 ? Math.max(0, channels.length - 1) : next);
    }

    // After switching to another list: the highlighted channel stays, or the next one in the list takes its place.
    function changeList() {
      const fromHighlighted = [...channels.slice(top + row), ...channels.slice(0, top + row)];
      startAtCurrentChannel();
      const index = channels.indexOf(fromHighlighted.find(channel => channels.includes(channel)));
      if (index !== -1) openAt(index);
    }

    // True when the key moved the highlight.
    function move(name) {
      if (name === 'ArrowUp') moveDown(-1);
      else if (name === 'ArrowDown') moveDown(1);
      else if (name === 'PageUp') turnPage(-1);
      else if (name === 'PageDown') turnPage(1);
      else if (name === 'ArrowLeft') moveAcross(-1);
      else if (name === 'ArrowRight') moveAcross(1);
      else return false;
      return true;
    }
    return { times, list: parts.rows, addStyle, startNow, isLoading, hasPages, render, isOutdated: () => Date.now() >= changesAt, highlight, refreshChannels, changeList, move, moveDay, selectedChannel, selectedProgram: programToOpen, isOnChannel: () => onChannel };
  }

  // A name wider than its space slides to its end and back, with the timing of the site's own guide.
  function scrollLongCableName(name) {
    const NAME_SCROLL_MS = 4000;
    const space = name.parentElement;
    let overflow = 0, scrolling = null;
    function fit() {
      const newOverflow = Math.max(0, name.offsetWidth - space.clientWidth);
      if (newOverflow === overflow) return;
      overflow = newOverflow;
      if (scrolling) scrolling.cancel();
      scrolling = null;
      if (!overflow) return;
      const start = 'translateX(0)', end = 'translateX(' + -overflow + 'px)';
      scrolling = name.animate([
        { transform: start, offset: 0 }, { transform: start, offset: 0.2 }, { transform: end, offset: 0.45 },
        { transform: end, offset: 0.55 }, { transform: start, offset: 0.8 }, { transform: start, offset: 1 },
      ], { duration: NAME_SCROLL_MS, iterations: Infinity });
      scrolling.startTime = 0;   // one shared clock, so redrawing the rows doesn't restart it
    }
    fit();
    const sizeObserver = new ResizeObserver(fit);
    sizeObserver.observe(name);
    sizeObserver.observe(space);
  }

