  // ---------------------------------------------------------------------------
  // TV link: the last page in the site's Pages menu, opening its TV mode (/?tv). Always on; on phones DELVE stays below it.
  // Hoisted functions only; started by 62-start.js.
  // ---------------------------------------------------------------------------
  function startTvLink() {
    let warned = false;

    function warnIfMissing(pageMenu) {
      if (warned || !document.querySelector('.header-nav')) return;
      if (pageMenu && !pageMenu.matches('.page-menu--open')) return;   // the site only draws the list while the menu is open
      warned = true;
      console.warn('[delve] ' + (pageMenu ? '.page-menu-list' : '.page-menu') + ' not found; TV link unavailable');
    }

    function ensure() {
      const pageMenu = document.querySelector('.header-nav > .page-menu');
      const list = pageMenu && pageMenu.querySelector(':scope > .page-menu-list');
      if (!list) return warnIfMissing(pageMenu);
      if (list.querySelector('.delve-tv-link')) return;
      const link = document.createElement('a');
      link.href = '/?tv';
      link.className = 'page-menu-item delve-tv-link';
      link.textContent = 'TV';
      list.insertBefore(link, list.querySelector(':scope > [data-delve-btn]'));
    }
    return { ensure };
  }
