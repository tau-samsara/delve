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

    function titleFits(cell) {
      const title = cell.querySelector(':scope > .grid-program-title');
      if (!title || !title.offsetWidth) return false;
      if (title.scrollWidth <= title.clientWidth) return true;
      return title.clientWidth > NARROW_EMS * parseFloat(getComputedStyle(title).fontSize);
    }

    function ensure() {
      const cells = [...document.querySelectorAll('.tv-grid .grid-row[data-channel] .grid-program:not(.grid-program--loading, [data-delve-marathon])')];
      const narrow = new Set(cells.filter(cell => cell.offsetWidth && !titleFits(cell)));
      document.querySelectorAll('.grid-program[data-delve-narrow]').forEach(cell => { if (!narrow.has(cell)) cell.removeAttribute('data-delve-narrow'); });
      narrow.forEach(cell => cell.setAttribute('data-delve-narrow', ''));
    }
    return { ensure };
  }
