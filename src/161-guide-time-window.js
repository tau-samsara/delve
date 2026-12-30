  // ---------------------------------------------------------------------------
  // Time window: how many hours the guide shows at once. The site draws the programs beyond the edges too, so only the
  // drawn row's size changes. Hoisted functions only; called by 62-start.js and 17-menu.js.
  // ---------------------------------------------------------------------------
  function guideTimeWindowChoices() {
    return [{ key: '1:30', name: '1:30' }, { key: '3:00', name: '3:00' }, { key: '6:00', name: '6:00' }];
  }
  function guideTimeWindowCss() {
    const GRID = 'html[data-delve-time-window] .tv-grid.tv-grid--drag[data-hours="3"]';   // phones have 1 hour, too few programs drawn for these
    return `
html[data-delve-time-window="1:30"] { --delve-three-hours: 2; }   /* the size of three hours, 1 is the visible width */
html[data-delve-time-window="6:00"] { --delve-three-hours: .5; }
${GRID} .tv-grid-body { overflow-x: clip; }
${GRID} :is(.grid-programs, .grid-time-axis) { width: calc(100% * var(--delve-three-hours)); overflow: visible; clip-path: inset(0 calc(100% - 100% / var(--delve-three-hours)) 0 0); }
${GRID} :is(.grid-coming-soon, .grid-time-notice, .grid-program--loading) { right: auto; width: calc(100% / var(--delve-three-hours)) !important; }   /* !important: the site sets a width inline */
html[data-delve-time-window="6:00"] .tv-grid--drag[data-hours="3"] :is(.grid-programs, .grid-time-axis)::after { content: ''; z-index: -1; position: absolute; top: 0; bottom: 0; left: 100%; width: 100%; background: inherit; box-shadow: inherit; }   /* the right half */
html[data-delve-time-window="6:00"] .tv-grid--drag[data-hours="3"] .grid-axis-tick--half { display: none; }
/* !important: the site's 1997 and 2007 looks widen the row themselves */
html[data-delve-time-window].theme-spelunktv .tv-grid--drag[data-hours="3"] :is(.grid-time-header, .grid-row) { grid-template-columns: var(--channel) minmax(0, 1fr) !important; --visible: calc(100cqi / var(--delve-three-hours)) !important; }
`;
  }

  function applyGuideTimeWindow() {
    const chosen = settings.guideTimeWindow === '3:00' ? null : settings.guideTimeWindow;   // 3:00 is the site's own
    if (root.getAttribute('data-delve-time-window') === chosen) return;
    if (chosen) root.setAttribute('data-delve-time-window', chosen);
    else root.removeAttribute('data-delve-time-window');
    window.dispatchEvent(new Event('resize'));   // the site measures the row again, to fit the narrow programs
  }
