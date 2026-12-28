  // ---------------------------------------------------------------------------
  // Cable box scrolling rows: the highlight in a list with no buttons under it (Series Information, the Channel Selector,
  // Other Airtimes, Movies and Messages).
  // 14-cablebox.js returns before this file runs; its screens call these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function cableScrollingRowCount() { return 6; }
  function createCableScrollingRows({ count, selected = 0, firstShown = 0 }) {
    const ROWS = cableScrollingRowCount();
    // Scrolls no further than the highlight needs.
    function select(index) {
      selected = Math.max(0, Math.min(count() - 1, index));
      firstShown = Math.max(selected - ROWS + 1, Math.min(firstShown, selected));
    }
    // Another page, with the highlight on the same row.
    function turnPage(direction) {
      const row = selected - firstShown;
      firstShown = Math.max(0, Math.min(firstShown + direction * ROWS, count() - ROWS));
      select(firstShown + row);
    }
    select(selected);
    return {
      moves: {
        ArrowUp: () => select(selected - 1),
        ArrowDown: () => select(selected + 1),
        PageUp: () => select(selected - ROWS),
        PageDown: () => select(selected + ROWS),
      },
      select, turnPage,
      selected: () => selected,
      firstShown: () => firstShown,
      hasMore: () => firstShown + ROWS < count(),
      hasPages: () => count() > ROWS,
    };
  }
