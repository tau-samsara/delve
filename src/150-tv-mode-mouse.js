
  // ---------------------------------------------------------------------------
  // Show Mouse: a row in the menu of the site's TV mode (?tv), which otherwise always hides the mouse pointer. When on, the
  // pointer shows while it moves. 034-tv-mode.js calls this and returns before any other file runs: hoisted functions only.
  // ---------------------------------------------------------------------------
  function startTvModeMouse() {
    const HIDE_AFTER_MS = 3000;
    const POINTER_SHOWN = 'data-delve-tv-mouse';
    let isOn = savedSettings().tvModeShowMouse === true, hideTimer = 0, warned = false;

    function savedSettings() {
      try {
        const raw = GM_getValue('settings', null);
        const saved = typeof raw === 'string' ? JSON.parse(raw) : raw;
        return saved && typeof saved === 'object' ? saved : {};
      } catch (e) { return {}; }   // unreadable settings: the default
    }
    function keepChoice() {
      try { GM_setValue('settings', Object.assign(savedSettings(), { tvModeShowMouse: isOn })); }
      catch (e) { console.warn('[delve] could not save Show Mouse', e); }
    }

    function showPointer() {
      clearTimeout(hideTimer);
      root.toggleAttribute(POINTER_SHOWN, isOn);
      if (isOn) hideTimer = setTimeout(() => root.removeAttribute(POINTER_SHOWN), HIDE_AFTER_MS);
    }

    function showChoice(row) {
      row.classList.toggle('popup-toggle-btn--on', isOn);
      row.setAttribute('aria-pressed', String(isOn));
      row.querySelector('.tv-menu-val').textContent = isOn ? 'ON' : 'OFF';
    }
    function createRow() {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = 'popup-toggle-btn cc-panel-key tv-menu-row delve-tv-mouse-row';
      const name = document.createElement('span'), value = document.createElement('span');
      name.textContent = 'SHOW MOUSE';
      value.className = 'tv-menu-val';
      row.append(name, value);
      row.addEventListener('mousedown', event => event.preventDefault());   // as the site's rows do: a click moves no focus
      row.addEventListener('click', () => { isOn = !isOn; keepChoice(); showChoice(row); showPointer(); });
      showChoice(row);
      return row;
    }
    function ensureRow() {
      const isMenuOpen = document.querySelector('.menu-key[aria-expanded="true"]');
      if (!isMenuOpen) return;
      const panel = document.querySelector('.tv-menu-panel');
      if (panel && panel.dataset.page !== 'rows') return;   // one of the menu's inner pages
      const rows = panel && panel.querySelector(':scope > .cc-panel-keys');
      if (!rows) {
        if (!warned) console.warn('[delve] .tv-menu-panel rows not found; Show Mouse unavailable');
        warned = true;
        return;
      }
      if (!rows.querySelector('.delve-tv-mouse-row')) rows.append(createRow());
    }

    const style = document.createElement('style');
    const shown = `html.theme-8s.tv[${POINTER_SHOWN}]`;   // outranks the site's own !important rule
    style.textContent = `
${shown}, ${shown} *, ${shown} *::before, ${shown} *::after { cursor: default !important; }
${shown} :is(a[href], button, button *) { cursor: pointer !important; }
`;
    root.appendChild(style);
    window.addEventListener('mousemove', showPointer, true);
    new MutationObserver(ensureRow).observe(root, { childList: true, subtree: true });
    ensureRow();
  }
