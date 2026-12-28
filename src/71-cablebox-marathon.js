  // ---------------------------------------------------------------------------
  // Cable box marathon line-up: the programs of a grouped marathon, on its program screen (07) and at the top of the guide (06).
  // 14-cablebox.js returns before this file runs; its screens call these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  // "What to Do on a Date, Date Etiquette, ..."
  function cableMarathonTitles(marathon) {
    return marathon.shows.map(show => show.title).join(', ');
  }
  // "6 shows, 1h 08m", as the site writes it.
  function cableMarathonLength({ shows, start, airEnd }) {
    const count = shows.length + (shows.length === 1 ? ' show' : ' shows');
    if (!Number.isFinite(airEnd)) return count;
    const minutes = Math.round((airEnd - start) / 60000), hours = Math.floor(minutes / 60);
    return count + ', ' + (hours ? hours + 'h ' + String(minutes % 60).padStart(2, '0') : minutes) + 'm';
  }
  // Its program screen: the marathon's name and length over its programs, in List by Channel's rows, and the
  // highlighted program in the panel, laid out as in the guide.
  function cableMarathonRowCount() { return 4; }
  function cableMarathonCss() {
    return `
.delve-cablebox-marathon { display: grid; grid-template-rows: 19% repeat(${cableMarathonRowCount()}, minmax(0, 1fr)); padding: 0; }
.delve-cablebox-marathon-head {
  display: flex; align-items: center; justify-content: space-between; gap: calc(var(--u) * 2); padding: 0 calc(var(--cb-width) * 0.075) 0 var(--cb-text-left); white-space: nowrap;
}
.delve-cablebox-marathon-name { overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-program-info--marathon { grid-template-columns: minmax(0, 1fr) auto; }
.delve-cablebox-program .delve-cablebox-program-info--marathon > .delve-cablebox-program-title { grid-area: 1 / 1; display: block; white-space: nowrap; }
.delve-cablebox-program-info--marathon > .delve-cablebox-program-channel { grid-area: 1 / 2; white-space: nowrap; }
.delve-cablebox-program-info--marathon > .delve-cablebox-program-slot { grid-area: 2 / 1 / auto / -1; }
.delve-cablebox-program-info--marathon > .delve-cablebox-program-icons { grid-area: 2 / 2; justify-self: end; }
.delve-cablebox-program-about { grid-column: 1 / 3; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }
${cableListRowCss()}`;
  }
  // The list and its highlight, starting on the program on now; the highlight is in the rows or on the buttons under them.
  function createCableMarathonLineup(marathon) {
    const ROWS = cableMarathonRowCount();
    const programs = marathon.shows.map(({ title, tape, start }, index) => {
      const next = marathon.shows[index + 1];
      return { title, tape, start, end: next ? next.start : marathon.end, shows: null };
    });
    const onNow = programs.findIndex(program => program.start <= Date.now() && program.end > Date.now());
    const rows = createCablePagedRows({ rowsPerPage: ROWS, count: () => programs.length, selected: Math.max(0, onNow) });
    function draw(onPoint, shownTitle) {
      const cell = (className, text) => {
        const element = document.createElement('span');
        element.className = className;
        element.textContent = text;
        return element;
      };
      const head = document.createElement('div');
      head.className = 'delve-cablebox-marathon-head';
      head.append(cell('delve-cablebox-marathon-name', marathon.title), cell('delve-cablebox-marathon-length', cableMarathonLength(marathon)));
      return [head, ...programs.slice(rows.pageStart(), rows.pageStart() + ROWS).map((program, offset) => {
        const row = cableListRow(program.start, shownTitle(program.title));
        row.classList.toggle('delve-cablebox-list-row--on', rows.isInRows() && rows.pageStart() + offset === rows.selected());
        return cableMouseTarget(row, { point: () => { rows.select(rows.pageStart() + offset); onPoint(); }, highlightsFirst: true });
      })];
    }
    return { ...rows, draw, selectedProgram: () => programs[rows.selected()] };
  }
