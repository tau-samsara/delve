  // ---------------------------------------------------------------------------
  // Show previously aired program: switched off, a program in the guide that already ended is an empty cell.
  // Empty cells and breaks (151) ignore clicks. Hoisted functions only; called by 62-start.js.
  // ---------------------------------------------------------------------------
  function guideAiredCss() {
    return `
html[data-delve-hide-aired] .tv-grid .grid-program:has(~ .grid-program.current) { pointer-events: none; }   /* no tooltip or highlight; clicks land on the track */
html[data-delve-hide-aired] .tv-grid .grid-program:has(~ .grid-program.current) > * { visibility: hidden; }
`;
  }
  // The site tunes the channel on a click anywhere in its row, the space between programs included.
  function startEmptyCellClickGuard() {
    document.addEventListener('click', e => {
      const hasEmptyCells = settings.showBreaks || !settings.showAired;
      if (!hasEmptyCells || !e.target.matches || !e.target.matches('.tv-grid .grid-track')) return;
      e.stopPropagation();
      e.preventDefault();
    }, true);
  }
  function applyGuideAired() { root.toggleAttribute('data-delve-hide-aired', !settings.showAired); }
