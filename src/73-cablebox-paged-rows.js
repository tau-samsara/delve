  // ---------------------------------------------------------------------------
  // Cable box paged rows: the highlight in a list shown a page at a time, with a strip of buttons under it (a marathon's
  // line-up and Favorite Lists Setup).
  // 03-cablebox.js returns before this file runs; its screens call this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function createCablePagedRows({ rowsPerPage, count, selected = 0 }) {
    let inRows = true;
    const pageStart = () => Math.floor(selected / rowsPerPage) * rowsPerPage;
    const lastOnPage = () => Math.max(0, Math.min(pageStart() + rowsPerPage, count()) - 1);
    function turnPage(direction) {
      const start = pageStart() + direction * rowsPerPage;
      if (start >= 0 && start < count()) selected = start;
    }
    function select(index) {
      inRows = true;
      selected = Math.max(0, Math.min(count() - 1, index));
    }
    // Down from the page's last row goes to the buttons, and Up from them back to that row.
    const moves = {
      ArrowUp: () => select(inRows ? Math.max(pageStart(), selected - 1) : lastOnPage()),
      ArrowDown: () => {
        if (inRows && selected < lastOnPage()) selected++;
        else inRows = false;
      },
      PageUp: () => { inRows = true; turnPage(-1); },
      PageDown: () => { inRows = true; turnPage(1); },
    };
    return {
      moves, turnPage, select, pageStart,
      leaveRows: () => { inRows = false; },
      selected: () => selected,
      isInRows: () => inRows,
      hasPages: () => count() > rowsPerPage,
      hasMore: () => pageStart() + rowsPerPage < count(),
    };
  }
