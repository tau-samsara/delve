  // ---------------------------------------------------------------------------
  // DELVE button. At the right end of the site's top nav on every page; on the landing page it joins the corner links.
  // On phones the header has no room for it, so it goes in the site's Pages menu.
  // The site re-renders, so re-add it when missing.
  // ---------------------------------------------------------------------------
  function ensureButtons() {
    // Far right of the top bar: after the clock where there is one (guide view), else at the end of the nav links.
    const narrow = window.matchMedia('(max-width: 480px)').matches;
    document.querySelectorAll('.prevue-header-bar').forEach(bar => {
      const clock = bar.querySelector(':scope > .prevue-header-clock');
      const nav = bar.querySelector(':scope > .header-nav');
      if (!clock && !nav) return;
      const pageMenu = nav && nav.querySelector(':scope > .page-menu');
      if (narrow && pageMenu) {
        bar.querySelector('.header-nav-delve')?.remove();
        ensureMenuItem(pageMenu);
        return;
      }
      bar.querySelector('.page-menu-item[data-delve-btn]')?.remove();
      let b = bar.querySelector('[data-delve-btn]');
      if (!b) {
        b = document.createElement('button');
        b.type = 'button';
        b.className = 'header-nav-item header-nav-delve bbtn bbtn-outline';
        b.textContent = 'DELVE';
        b.setAttribute('data-delve-btn', '');
        b.setAttribute('aria-haspopup', 'dialog');
        b.setAttribute('aria-expanded', String(isOpen()));
      }
      if (clock && !(narrow && nav)) {
        if (clock.nextElementSibling !== b) clock.after(b);
      } else {
        if (nav) {
          if (b.parentNode !== nav || b.nextElementSibling !== pageMenu) nav.insertBefore(b, pageMenu);
        }
      }
    });
    document.querySelectorAll('.hp-corner').forEach(corner => {
      if (corner.querySelector(':scope > [data-delve-btn]')) return;
      corner.append(delveLink('hp-about-link hp-delve-link'));
    });
  }

  function delveLink(className) {
    const a = document.createElement('a');
    a.href = '#';
    a.setAttribute('role', 'button');
    a.className = className;
    a.textContent = 'DELVE';
    a.setAttribute('data-delve-btn', '');
    a.setAttribute('aria-haspopup', 'dialog');
    a.setAttribute('aria-expanded', String(isOpen()));
    return a;
  }

  // The site only draws the list while the menu is open.
  function ensureMenuItem(pageMenu) {
    const list = pageMenu.querySelector(':scope > .page-menu-list');
    if (list && !list.querySelector('[data-delve-btn]')) list.append(delveLink('page-menu-item'));
  }

  function closePageMenu(pageMenu) {
    const key = pageMenu.querySelector(':scope > .page-menu-key');
    if (!key) return;
    key.focus({ preventScroll: true });   // the drawer gives focus back to it on closing
    key.click();
  }

  document.addEventListener('click', e => {
    const t = e.target;
    if (!t || !t.closest || !t.closest('[data-delve-btn]')) return;
    e.preventDefault();
    e.stopPropagation();
    const pageMenu = t.closest('.page-menu');
    if (pageMenu) closePageMenu(pageMenu);
    if (isOpen()) closeDrawer(); else openDrawer();
  }, true);

