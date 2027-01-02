  // ---------------------------------------------------------------------------
  // Delve menu: a window with a list of pages on the left and the open page on the right, over the undimmed site so theme
  // and layout changes show at once. Colors, fonts and borders come from the site's CSS variables.
  // ---------------------------------------------------------------------------
  const MENU_CSS = `
/* Everything Delve adds; text fields stay selectable. */
:is([class^="delve-"], [class*=" delve-"], [id^="delve-"], [data-delve-btn]) { -webkit-user-select: none; user-select: none; }
:is([class^="delve-"], [class*=" delve-"]) input[type="text"] { -webkit-user-select: text; user-select: text; }
/* The site does not scroll under the open menu; the scrollbar's space stays, so nothing shifts. */
html[data-delve-menu-open] { overflow: hidden !important; }
html[data-delve-menu-open="keeps-scrollbar-space"] { scrollbar-gutter: stable; }
/* Shared with Delve's other windows and the player popups. */
.delve-head { display: flex; align-items: center; justify-content: space-between; padding: var(--space-4, 16px); }
.delve-title { margin: 0; font-size: 20px; letter-spacing: .08em; color: var(--gold, #ffd740); }
.delve-group-head { display: flex; align-items: center; justify-content: space-between; width: 100%; margin: var(--space-3, 12px) 0 var(--space-2, 8px); padding: 0 0 4px; background: none; border: 0; border-bottom: 1px solid var(--border-color, rgb(38, 82, 178)); color: var(--gold, #ffd740); font: inherit; font-size: 13px; letter-spacing: .08em; text-transform: uppercase; cursor: pointer; }
.delve-group-head .desc-toggle-arrow { color: #fff; }
.delve-group-head[aria-expanded="true"] .desc-toggle-arrow { color: var(--8s-yellow, #ffd740); }
.delve-group-head[aria-expanded="true"] .desc-toggle-arrow svg { transform: rotate(180deg); }
.delve-group-head:focus-visible { outline: 2px solid var(--cyan, #00ccdd); outline-offset: 2px; }
.delve-row { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3, 12px); margin: 0 0 var(--space-2, 8px); }
.delve-close { min-height: 30px; padding: 0 10px; }
.delve-select { display: block; box-sizing: border-box; height: 36px; min-height: 36px; padding: 0 10px; line-height: normal; text-align: left; color-scheme: dark; }
.delve-select option { color: #fff; background: var(--bg-deep, #060b1e); }
.delve-seg { display: flex; gap: var(--space-2, 8px); }
/* The site's toggle buttons: grey when off, blue with gold text when on (popup-toggle-btn--on). */
.delve-seg button { flex: 1 1 0; text-transform: uppercase; letter-spacing: 1px; font-weight: 700; cursor: pointer; }
.delve-select:focus-visible, .delve-seg button:focus-visible, .delve-close:focus-visible { outline: 2px solid var(--cyan, #00ccdd); outline-offset: 2px; }

.delve-scrim { position: fixed; inset: 0; z-index: 2147483000; display: none; }
.delve-scrim.open { display: block; }
.delve-menu {
  --menu-panel: var(--8s-box, var(--bg-panel, #0d1638)); --menu-deep: var(--8s-deep, var(--bg-deep, #060b1e)); --menu-line: var(--border-color, rgb(38, 82, 178)); --menu-gold: var(--gold, #ffd740);
  position: fixed; inset: 0; z-index: 2147483001; box-sizing: border-box; margin: auto;
  width: min(1040px, calc(100vw - 32px)); height: min(700px, 90vh); display: none; flex-direction: column;
  background: var(--menu-panel); color: var(--text, #e8eaf0); border: 1px solid var(--menu-line);
  font-family: var(--font-mono, "Courier New", monospace); font-size: 15px; line-height: 1.35;
}
.delve-menu.open { display: flex; }
html.theme-8s .delve-menu { padding: 8px; border: 0; box-shadow: var(--8s-ring), 0 0 0 1px #141414; }
.delve-menu *, .delve-menu *::before { box-sizing: border-box; }
.delve-menu .delve-head { padding: 10px 12px; background: var(--8s-head, transparent); }
.delve-menu .delve-title { font-size: 24px; line-height: 1; }
.delve-menu :focus-visible { outline: 2px solid var(--cyan, #00ccdd); outline-offset: 2px; }
.delve-menu .bbtn { flex: none; justify-content: center; min-width: 0; height: auto; min-height: 36px; padding: 4px 14px; text-decoration: none; cursor: pointer; }
.delve-menu-body { display: grid; grid-template-columns: 210px minmax(0, 1fr); flex: 1; min-height: 0; }
.delve-menu-nav { display: flex; flex-direction: column; gap: 2px; padding: 10px 8px; background: var(--menu-deep); }
.delve-menu-nav > * { display: flex; justify-content: space-between; gap: 8px; padding: 10px 12px; border: 0; background: none; color: var(--text-mid, #c0c8dc); font: inherit; font-size: 17px; text-align: left; text-decoration: none; cursor: pointer; }
.delve-menu-nav > :hover { color: var(--text, #e8eaf0); }
.delve-menu-nav > [aria-selected="true"] { background: var(--menu-panel); box-shadow: inset 4px 0 0 var(--menu-gold); color: var(--menu-gold); }
.delve-menu-nav > .delve-cablebox-link { margin-top: auto; color: var(--menu-gold); }
.delve-menu-new { color: var(--menu-gold); }
.delve-menu-scroll { min-height: 0; padding: 16px 20px; overflow-y: auto; scrollbar-color: var(--menu-line) var(--menu-deep); }
.delve-menu-section { display: grid; gap: 8px; margin: 0 0 20px; }
.delve-menu-section h3 { margin: 0; color: var(--menu-gold); font-size: 15px; font-weight: normal; letter-spacing: .06em; text-transform: uppercase; }
.delve-menu-section p { margin: 0; }
:root .delve-menu .delve-seg button { min-height: 36px; font: inherit; font-size: 16px; letter-spacing: 0; text-transform: none; }
.delve-menu-note { color: var(--text-mid, #c0c8dc); font-size: 14px; }
.delve-menu-page[data-page="about"] { display: flex; flex-direction: column; height: 100%; }
.delve-menu-about { display: flex; flex-wrap: wrap; column-gap: 32px; }
.delve-menu-about .delve-menu-section { align-content: start; margin-bottom: 14px; }
.delve-menu-actions { display: flex; flex-wrap: wrap; gap: 8px; }
/* A feature: its name, what it does and a switch. Its box and its ? are in 170; the gap before the switch leaves room for the ?. */
.delve-menu-features { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 10px; grid-auto-flow: dense; margin-bottom: 20px; }
.delve-menu-feature { display: flex; flex: 1; align-items: flex-start; gap: 52px; padding: 12px; border: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.delve-menu-feature > span:first-child { flex: 1; min-width: 0; }
.delve-menu-feature-name { display: block; color: var(--cyan, #00ccdd); font-size: 17px; }
.delve-menu-feature[aria-pressed="true"] .delve-menu-feature-name { color: var(--menu-gold); }
.delve-menu-switch { flex: none; width: 46px; height: 24px; padding: 3px; background: var(--menu-deep); box-shadow: inset 0 0 0 1px var(--menu-line); }
.delve-menu-switch::before { content: ''; display: block; width: 18px; height: 18px; background: var(--text-dim, #9aa4c0); transition: transform .12s; }
[aria-pressed="true"] > .delve-menu-switch { box-shadow: inset 0 0 0 1px var(--menu-gold); }
[aria-pressed="true"] > .delve-menu-switch::before { background: var(--menu-gold); transform: translateX(22px); }
/* Choices with a drawing: the view types' plans and the palettes' colors. */
.delve-menu-page button:disabled { opacity: .45; cursor: default; }
.delve-menu-cards { display: grid; gap: 8px; }
.delve-menu-cards[data-choice="layout"] { grid-template-columns: repeat(4, minmax(0, 1fr)); }
.delve-menu-cards[data-choice="palette"] { grid-template-columns: repeat(5, minmax(0, 1fr)); }
.delve-menu-card { display: flex; flex-direction: column; align-items: center; gap: 6px; min-width: 0; padding: 8px 4px; border: 0; background: var(--menu-deep); box-shadow: inset 0 0 0 1px var(--menu-line); color: var(--text-mid, #c0c8dc); font: inherit; font-size: 14px; cursor: pointer; }
.delve-menu-card:hover { color: var(--text, #e8eaf0); }
.delve-menu-card[aria-pressed="true"] { box-shadow: inset 0 0 0 2px var(--menu-gold); color: var(--menu-gold); }
.delve-menu-plan { display: grid; gap: 2px; width: 56px; height: 36px; }
.delve-menu-plan i { background: var(--menu-line); }
.delve-menu-plan i:first-child { background: var(--menu-gold); }
.delve-menu-plan--default { grid: 12px 1fr / 1fr 1.3fr; padding: 0 7px; }
.delve-menu-plan--wide { grid: 14px 1fr / 1fr 1.3fr; }
.delve-menu-plan--split { grid: 1.5fr 1fr / 1fr 1fr; }
.delve-menu-plan:is(.delve-menu-plan--default, .delve-menu-plan--wide) i:last-child { grid-column: 1 / -1; }
.delve-menu-plan--split i:last-child { grid-area: 1 / 2 / 3 / 3; }
.delve-menu-plan--adaptive { place-content: center; }
.delve-menu-swatch { display: flex; width: calc(100% - 8px); height: 26px; }
.delve-menu-swatch i { flex: 1; }
.delve-menu [hidden] { display: none; }
@media (max-width: 700px) {
  .delve-menu { width: 100vw; height: 100vh; height: 100dvh; margin: 0; }
  .delve-menu-body { display: flex; flex-direction: column; }
  .delve-menu-nav { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); flex: none; padding: 6px; }
  .delve-menu-nav > * { padding: 9px 8px; font-size: 15px; }
  .delve-menu-scroll { flex: 1; padding: 12px 8px; }
  .delve-menu-cards[data-choice="palette"] { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}

.header-nav-delve { cursor: pointer; }
/* A newer version is published: the DELVE button pulses with a gold glow. */
@keyframes delve-update-glow {
  0%, 100% { box-shadow: 0 0 3px 0 var(--gold, #ffd740), 0 0 6px 1px rgba(255, 215, 64, .35); }
  50% { box-shadow: 0 0 8px 2px var(--gold, #ffd740), 0 0 16px 4px rgba(255, 215, 64, .55); }
}
html[data-delve-update] [data-delve-btn] { border-color: var(--gold, #ffd740); animation: delve-update-glow 2s ease-in-out infinite; }
@media (max-width: 480px) { html[data-delve-update] .page-menu-key { animation: delve-update-glow 2s ease-in-out infinite; } }   /* DELVE is inside this menu */
@media (prefers-reduced-motion: reduce) {
  html[data-delve-update] [data-delve-btn] { animation: none; box-shadow: 0 0 8px 2px var(--gold, #ffd740); }
  @media (max-width: 480px) { html[data-delve-update] .page-menu-key { animation: none; box-shadow: 0 0 8px 2px var(--gold, #ffd740); } }
}
/* The site orders header items with flex "order" (clock last), so give the button the highest. */
html .prevue-header-bar > .header-nav-item.header-nav-delve { order: 99; margin-left: var(--space-2, 8px); }
`;

  const PANEL_CSS = `
html .delve-prog-links { -webkit-line-clamp: unset; overflow: visible; }
.delve-card-links { margin-top: 6px; }
.delve-prog-links a { color: var(--8s-yellow, var(--gold, #ffd740)); text-decoration: underline; }
.delve-link { display: inline-flex; align-items: center; gap: 4px; margin-right: 18px; white-space: nowrap; }
.delve-link a { display: inline-flex; align-items: center; gap: 5px; }
.delve-copy { display: inline-flex; align-items: center; padding: 2px; margin: 0; border: 0; background: none; color: var(--8s-yellow, var(--gold, #ffd740)); opacity: .75; cursor: pointer; }
.delve-copy:hover, .delve-copy:focus-visible { opacity: 1; }
.delve-icon { flex: 0 0 auto; }
`;

  const LAYOUT_NAMES = { default: 'Default', wide: 'Wide', split: 'Split', adaptive: 'Adaptive' };
  const LAYOUT_NOTES = { default: "The site's normal layout.", wide: 'Uses the full window width.', split: 'Video on one half, guide on the other. Needs a wide window.', adaptive: "Picks a view for the window's width." };
  const SIDE_NAMES = { left: 'Left', right: 'Right' };
  const SKIN_NOTES = { classic: "The site's own look.", minimal: 'Plain, larger type and flat panels without frames.' };

  const STYLE_ID = 'delve-style', SKIN_STYLE_ID = 'delve-skin-style';
  function addStyle(id, css) {
    const style = document.createElement('style');
    style.id = id;
    style.textContent = css;
    (isTvMode ? root : document.head || root).appendChild(style);   // after the head, to outrank the site's TV mode rules
  }
  function applyStyle() {
    if (document.getElementById(STYLE_ID)) return;
    addStyle(STYLE_ID, LAYOUT_CSS + MENU_CSS + featureInformationCss() + PANEL_CSS + BAR_CSS + CHANGELOG_CSS + THEATER_CSS + KEY_ICON_CSS + PICTURE_CSS + CRT_CSS + AUDIO_CSS + AUTO_SPELUNK_CSS + WATERMARK_CSS + VOLUME_POPUP_CSS + TAPES_CSS + playbackLockCss() + maxReactionsCss() + programListCss() + guideSearchCss() + watcherTotalCss() + guideBreaksCss() + guideAiredCss() + guideTitlesOnlyCss() + guideMarathonsCss() + guidePlayHeadCss() + guideTimeWindowCss() + guideNarrowProgramsCss() + disclaimerCss());
    addStyle(PALETTE_STYLE_ID, '');
    addStyle(SKIN_STYLE_ID, MINIMAL_CSS + (isTvMode ? tvModeCss() : ''));   // after the palette, which it outranks
    applyPalette();
  }

  let menu = null, scrim = null, lastFocus = null, whatsNew = null;
  const RESET_LABEL = 'Reset all settings';
  // The site's expander chevron (as on the program description toggle), wrapped in its arrow button class.
  const GROUP_ARROW = '<span class="desc-toggle-arrow" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M12.53 16.28a.75.75 0 0 1-1.06 0l-7.5-7.5a.75.75 0 0 1 1.06-1.06L12 14.69l6.97-6.97a.75.75 0 1 1 1.06 1.06l-7.5 7.5Z" fill-rule="evenodd" clip-rule="evenodd"/></svg></span>';

  const swatches = { site: ['#001040', '#21285A', '#2652B2', '#FFFF00'] };
  // The palette's background, panel, border and highlight colors in the current mode.
  function paletteSwatch(palette) {
    const look = paletteLook(palette, settings.mode);
    if (!swatches[look]) {
      const css = buildPaletteCss(look);
      swatches[look] = ['--8s-deep', '--8s-box', '--border-color', '--8s-yellow'].map(name => Array.from(css.matchAll(new RegExp(name + ': ?([^;]+)', 'g'))).pop()[1]);   // the last one wins
    }
    return swatches[look];
  }

  function menuButton(cls, text, onClick) {
    const button = el('button', cls, text);
    button.type = 'button';
    button.addEventListener('click', onClick);
    return button;
  }

  // One button per choice of a setting; syncMenu lights the chosen one.
  const GUIDE_CHOICES = ['layout', 'splitSide', 'groupMarathons', 'guideTimeWindow'];   // the ones that change or resize the guide
  function choiceButton(setting, value, cls, content) {
    const button = menuButton(cls, '', () => {
      setSettings({ [setting]: value });
      if (!GUIDE_CHOICES.includes(setting)) return;
      applyGuideTimeWindow();
      guideMarathons.ensure();
      guidePlayHead.ensure();
    });
    button.dataset.value = value;
    button.disabled = isOffInTvMode(setting);
    button.append(...content);
    return button;
  }
  function choiceGroup(setting, cls, title, buttons) {
    const group = el('div', cls);
    group.dataset.choice = setting;
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', title);
    group.append(...buttons);
    return group;
  }
  const segmented = (setting, title, choices) => choiceGroup(setting, 'delve-seg', title, choices.map(([value, name]) => choiceButton(setting, value, 'popup-toggle-btn', [name])));
  const cards = (setting, title, choices, drawing) => choiceGroup(setting, 'delve-menu-cards', title, choices.map(([value, name]) => choiceButton(setting, value, 'delve-menu-card', [drawing(value), el('span', '', name)])));

  function layoutPlan(layout) {
    const plan = el('span', 'delve-menu-plan delve-menu-plan--' + layout, layout === 'adaptive' ? 'AUTO' : '');
    if (layout !== 'adaptive') plan.append(el('i'), el('i'), el('i'));
    return plan;
  }
  function swatch() {
    const strip = el('span', 'delve-menu-swatch');
    strip.append(el('i'), el('i'), el('i'), el('i'));
    return strip;
  }

  function menuSection(title, ...content) {
    const section = el('section', 'delve-menu-section');
    section.append(el('h3', '', title), ...content);
    return section;
  }
  const choiceNote = setting => {
    const note = el('p', 'delve-menu-note');
    note.dataset.note = setting;
    return note;
  };

  function ensureFeatures() {
    ensureGuide();
    ensureTheater();
    ensurePicture();
    ensureAudio();
    ensureClock24();
    watcherTotal.ensure();
    guideBreaks.ensure();
    guideMarathons.ensure();
    guidePlayHead.ensure();
    applyGuideAired();
    applyGuideTitlesOnly();
    seriesTitles.ensure();
    applyGuideTimeWindow();
    ensureTapes();
  }

  const OFF_IN_TV_MODE = 'Off in TV mode.';
  function featureCards(group) {
    const list = el('div', 'delve-menu-features');
    FEATURES.filter(feature => feature[2] === group).forEach(([key, name, , description]) => {
      const box = el('div', 'delve-menu-feature-box'), card = menuButton('delve-menu-feature', '', () => {
        setSettings({ [key]: !settings[key] });
        ensureFeatures();
      });
      card.dataset.feature = key;
      card.disabled = !canUseFeature(key);
      const text = el('span');
      text.append(el('span', 'delve-menu-feature-name', name), el('span', 'delve-menu-note', isOffInTvMode(key) ? OFF_IN_TV_MODE : description));
      card.append(text, el('span', 'delve-menu-switch'));
      box.append(card);
      addFeatureInformation(box, key, name);
      list.append(box);
    });
    return list;
  }

  function updateButton() {
    const button = el('a', 'delve-update-btn bbtn bbtn-outline');
    button.href = updateCheck.scriptUrl;
    if (cableUsedByFinger().matches) {
      button.target = '_blank';
      button.rel = 'noopener';
    }
    button.addEventListener('click', e => {
      if (updateCheck.isAvailable()) { updateCheck.reloadOnReturn(); return; }   // the link installs
      e.preventDefault();
      updateCheck.check(true);
    });
    return button;
  }

  function githubLink() {
    const link = el('a', 'delve-github-link bbtn bbtn-outline', 'Delve on GitHub');
    link.href = 'https://github.com/tau-samsara/delve';
    link.target = '_blank';
    link.rel = 'noopener';
    return link;
  }

  function resetButton() {
    let resetTimer = 0;
    const button = menuButton('delve-reset-btn bbtn bbtn-outline', RESET_LABEL, () => {
      clearTimeout(resetTimer);
      if (button.textContent === RESET_LABEL) {
        button.textContent = 'Click again to confirm';
        resetTimer = setTimeout(() => { button.textContent = RESET_LABEL; }, 4000);
        return;
      }
      button.textContent = RESET_LABEL;
      setSettings(JSON.parse(JSON.stringify(DEFAULTS)));
      ensureFeatures();
    });
    return button;
  }

  function menuActions(...buttons) {
    const row = el('div', 'delve-menu-actions');
    row.append(...buttons);
    return row;
  }

  function aboutSections(...sections) {
    const row = el('div', 'delve-menu-about');
    row.append(...sections);
    return row;
  }

  const MENU_PAGE_CONTENT = {
    layout: () => [
      menuSection('View type', cards('layout', 'View type', LAYOUTS.map(layout => [layout, LAYOUT_NAMES[layout]]), layoutPlan), choiceNote('layout')),
      menuSection('Video side', segmented('splitSide', 'Video side', SIDES.map(side => [side, SIDE_NAMES[side]]))),
      menuSection('Scroll-down video size', segmented('scrollDownVideoSize', 'Scroll-down video size', scrollDownVideoSizes().map(({ key, name }) => [key, name])),
        el('p', 'delve-menu-note', isTvMode ? OFF_IN_TV_MODE : 'The size the video shrinks to when you scroll down in Watch, in Default and Wide.')),
    ],
    theme: () => [
      menuSection('Palette', cards('palette', 'Palette', PALETTES, swatch)),
      menuSection('Mode', segmented('mode', 'Mode', MODES)),
      menuSection('Skin', segmented('skin', 'Skin', SKINS), choiceNote('skin')),
    ],
    guide: () => [
      featureCards('guide'),
      menuSection('Group marathons', segmented('groupMarathons', 'Group marathons', groupMarathonsChoices().map(({ key, name }) => [key, name])),
        ...(isTvMode ? [el('p', 'delve-menu-note', OFF_IN_TV_MODE)] : [])),
      menuSection('Time window', segmented('guideTimeWindow', 'Time window', guideTimeWindowChoices().map(({ key, name }) => [key, name])),
        el('p', 'delve-menu-note', isTvMode ? OFF_IN_TV_MODE : 'The hours the guide shows at once. Phones always show one hour.')),
    ],
    player: () => [
      featureCards('player'),
      menuSection('Max reactions', segmented('maxReactions', 'Max reactions', maxReactionsChoices().map(({ key, name }) => [key, name]))),
    ],
    about: () => [
      aboutSections(menuSection('Version', el('p', 'delve-update-status'), menuActions(updateButton(), menuButton('delve-news-btn bbtn bbtn-outline', "What's new", openWhatsNew), githubLink())),
        menuSection('Start over', el('p', 'delve-menu-note', 'Puts every setting back to its default, the Cable box included.'), menuActions(resetButton()))),
      createDisclaimer(),
    ],
  };

  let menuPage = 'about';   // a MENU_PAGES key
  function buildMenu() {
    scrim = el('div', 'delve-scrim');
    scrim.addEventListener('click', closeMenu);
    menu = el('div', 'delve-menu');
    menu.setAttribute('role', 'dialog');
    menu.setAttribute('aria-label', 'Delve');

    const head = el('div', 'delve-head'), close = menuButton('delve-close bbtn bbtn-outline', '✕', closeMenu);
    close.setAttribute('aria-label', 'Close Delve');
    head.append(el('h2', 'delve-title', 'DELVE'), close);

    const nav = el('nav', 'delve-menu-nav'), scroll = el('div', 'delve-menu-scroll');
    nav.setAttribute('role', 'tablist');
    MENU_PAGES.forEach(([key, name]) => {
      const tab = menuButton('delve-menu-tab', '', () => selectMenuPage(key));
      tab.dataset.page = key;
      tab.setAttribute('role', 'tab');
      tab.append(el('span', '', name), el('span', 'delve-menu-count'));
      nav.append(tab);
      const page = el('div', 'delve-menu-page');
      page.dataset.page = key;
      page.setAttribute('role', 'tabpanel');
      page.setAttribute('aria-label', name);
      page.append(...MENU_PAGE_CONTENT[key]());
      scroll.append(page);
    });
    // A link, not a switch; it opens in this tab so Back returns here.
    const cableBoxLink = el('a', 'delve-cablebox-link', 'Cable box');
    cableBoxLink.href = '/?cablebox';
    nav.querySelector('[data-page="about"]').before(cableBoxLink);

    const body = el('div', 'delve-menu-body');
    body.append(nav, scroll);
    whatsNew = createWhatsNew(() => {
      showMenuPages();
      menu.querySelector('.delve-news-btn').focus({ preventScroll: true });
    });
    menu.append(head, body, whatsNew.view);
    root.append(scrim, menu);
  }

  function setMenuView(title, showsPages) {
    menu.querySelector('.delve-title').textContent = title;
    menu.querySelector('.delve-menu-body').hidden = !showsPages;   // the first body holds the pages, the second What's new
    whatsNew.view.hidden = showsPages;
  }
  function showMenuPages() { setMenuView('DELVE', true); }
  function openWhatsNew() {
    setMenuView("WHAT'S NEW", false);
    whatsNew.open();
  }

  function selectMenuPage(key) {
    menuPage = key;
    syncMenu();
    menu.querySelector('.delve-menu-scroll').scrollTop = 0;
  }

  const canUseFeature = feature => !isOffInTvMode(feature) && (feature !== 'preloadFavorites' || settings.audioOn);
  const isFeatureOn = feature => !!settings[feature] && canUseFeature(feature);
  function syncPages() {
    menu.querySelectorAll('.delve-menu-tab').forEach(tab => tab.setAttribute('aria-selected', String(tab.dataset.page === menuPage)));
    menu.querySelectorAll('.delve-menu-page').forEach(page => { page.hidden = page.dataset.page !== menuPage; });
    ['guide', 'player'].forEach(group => {
      const features = FEATURES.filter(feature => feature[2] === group);
      menu.querySelector(`.delve-menu-tab[data-page="${group}"] .delve-menu-count`).textContent = features.filter(([key]) => isFeatureOn(key)).length + '/' + features.length;
    });
  }

  function syncChoices() {
    menu.querySelectorAll('[data-choice]').forEach(group => {
      for (const button of group.children) {
        const on = button.dataset.value === settings[group.dataset.choice];
        button.setAttribute('aria-pressed', String(on));
        if (button.classList.contains('popup-toggle-btn')) button.classList.toggle('popup-toggle-btn--on', on);
      }
    });
    menu.querySelectorAll('[data-choice="palette"] > button').forEach(button => {
      paletteSwatch(button.dataset.value).forEach((color, i) => { button.querySelectorAll('i')[i].style.background = color; });
    });
    menu.querySelector('[data-note="layout"]').textContent = isTvMode ? OFF_IN_TV_MODE : LAYOUT_NOTES[settings.layout];
    menu.querySelector('[data-note="skin"]').textContent = SKIN_NOTES[settings.skin];
    menu.querySelectorAll('.delve-menu-feature').forEach(card => {
      card.disabled = !canUseFeature(card.dataset.feature);
      card.setAttribute('aria-pressed', String(isFeatureOn(card.dataset.feature)));
    });
  }

  function syncUpdateStatus() {
    const { installedVersion } = updateCheck, latest = updateCheck.latestVersion(), available = updateCheck.isAvailable();
    menu.querySelector('.delve-update-status').textContent = available
      ? latest + ' available (installed ' + installedVersion + ')'
      : installedVersion + (latest ? ' (up to date)' : '');
    const button = menu.querySelector('.delve-update-btn');
    button.textContent = available ? 'Update Available' : 'Check for Updates';
    button.classList.toggle('bbtn-gold', available);
    button.classList.toggle('bbtn-outline', !available);
    const aboutCount = menu.querySelector('.delve-menu-tab[data-page="about"] .delve-menu-count');
    aboutCount.textContent = available ? 'Update' : '';
    aboutCount.classList.toggle('delve-menu-new', available);
  }

  function syncMenu() {
    if (!menu) return;
    syncPages();
    syncChoices();
    syncUpdateStatus();
  }

  function isOpen() { return !!menu && menu.classList.contains('open'); }

  function lockSiteScroll() {
    const hasScrollbar = window.innerWidth > root.clientWidth;
    root.setAttribute('data-delve-menu-open', hasScrollbar ? 'keeps-scrollbar-space' : '');
  }
  function unlockSiteScroll() { root.removeAttribute('data-delve-menu-open'); }

  function openMenu() {
    if (!menu) buildMenu();
    showMenuPages();
    selectMenuPage('about');
    lastFocus = document.activeElement;
    lockSiteScroll();
    scrim.classList.add('open');
    menu.classList.add('open');
    menu.querySelector('.delve-menu-tab[aria-selected="true"]').focus({ preventScroll: true });
    setExpanded(true);
  }

  function closeMenu() {
    if (!isOpen()) return;
    scrim.classList.remove('open');
    menu.classList.remove('open');
    unlockSiteScroll();
    setExpanded(false);
    // preventScroll: the DELVE button is at the top; focusing it must not scroll the page up
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }

  function setExpanded(v) {
    document.querySelectorAll('[data-delve-btn]').forEach(b => b.setAttribute('aria-expanded', String(v)));
  }

