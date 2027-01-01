  // ---------------------------------------------------------------------------
  // Narrow programs in the guide: a short line from the cell's edge, as in the Cable box's guide, in place of a title that
  // doesn't fit. Always on. Hoisted functions only; started by 62-start.js.
  // ---------------------------------------------------------------------------
  function guideNarrowProgramsCss() {
    return `
@container guide-cell (max-width: 44px) { .tv-grid .grid-program > .grid-program-title { display: block; } }   /* TV mode hides it there, and the line with it */
.tv-grid .grid-program[data-delve-narrow] > * { visibility: hidden; }   /* still laid out, to measure the title again */
.tv-grid .grid-program[data-delve-narrow] > :is(.grid-program-title, .grid-program-cut) { clip-path: none !important; }
.tv-grid .grid-program[data-delve-narrow] > :is(.grid-program-title, .grid-program-cut)::after {
  content: ''; visibility: visible; position: absolute; left: 0; top: calc(50% + 5px); width: min(14px, 75%); height: 2px; background: currentColor;
}
`;
  }

  function startGuideNarrowPrograms() {
    const NARROW_EMS = 4.2;   // the width where the site stops shortening titles with "..."
    const CELLS = '.tv-grid .grid-row[data-channel] .grid-program:not(.grid-program--loading, [data-delve-marathon])';
    const titleOf = cell => cell.querySelector(':scope > .grid-program-title');
    const measured = new WeakMap();   // cell -> the { title, text, look } it was measured with

    function titleFits(cell) {
      const title = titleOf(cell);
      if (!title || !title.offsetWidth) return false;
      if (title.scrollWidth <= title.clientWidth) return true;
      return title.clientWidth > NARROW_EMS * parseFloat(getComputedStyle(title).fontSize);
    }

    function forget(cell) {
      cell.removeAttribute('data-delve-narrow');
      measured.delete(cell);
    }
    function measure(cells) {
      const narrow = new Map(cells.map(cell => [cell, cell.offsetWidth > 0 && !titleFits(cell)]));
      narrow.forEach((isNarrow, cell) => cell.toggleAttribute('data-delve-narrow', isNarrow));
    }
    // A cell or title that changed size; also each one's first size.
    const sizeWatcher = new ResizeObserver(entries => {
      const cells = [...new Set(entries.map(({ target }) => target.closest('.grid-program')).filter(Boolean))];
      cells.filter(cell => !cell.matches(CELLS)).forEach(forget);
      measure(cells.filter(cell => cell.matches(CELLS)));
    });
    document.fonts?.addEventListener('loadingdone', () => measure([...document.querySelectorAll(CELLS)]));

    // Measures the cells that are new or have another title. The look is what can change the text's size.
    function ensure() {
      document.querySelectorAll('.grid-program[data-delve-narrow]').forEach(cell => { if (!cell.matches(CELLS)) forget(cell); });
      const look = root.className + '|' + root.getAttribute('data-delve-skin');
      const changed = [...document.querySelectorAll(CELLS)].filter(cell => {
        const title = titleOf(cell), text = title && title.textContent, last = measured.get(cell);
        if (last && last.title === title && last.text === text && last.look === look) return false;
        if (!last) sizeWatcher.observe(cell);
        if (title && (!last || last.title !== title)) sizeWatcher.observe(title);
        measured.set(cell, { title, text, look });
        return true;
      });
      measure(changed);
    }
    return { ensure };
  }
