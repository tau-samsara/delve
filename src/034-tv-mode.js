  // ---------------------------------------------------------------------------
  // TV mode (?tv)
  // ---------------------------------------------------------------------------
  // The features in TV_MODE_OFF don't fit here and are off; the rest run as on a normal page, plus the DELVE row in its
  // MENU (171-tv-mode-menu.js), Show Mouse (150-tv-mode-mouse.js) and the skins' TV sizes (160-tv-mode-skin.js).
  // The site decides TV mode once, at load, from the same test on the address.
  const isTvMode = /[?&]tv(=|&|$)/.test(location.search) || root.classList.contains('tv');
  const TV_MODE_OFF = {
    layout: 'default', scrollDownVideoSize: 'default', groupMarathons: 'on', guideTimeWindow: '3:00',
    favoritesOn: false, hideChannelsOn: false, sortOn: false, searchOn: false, showBreaks: false, showPlayHead: false, tapesOn: false,
    theater: false, volumePopup: false, autoSpelunkOn: false, crtOn: false, programInfo: false, programList: false, stayInWatch: false,
    showAired: true,   // the site's own look
  };
  const isOffInTvMode = setting => isTvMode && setting in TV_MODE_OFF;

  // Turns them off here only: save() writes the viewer's own choices back.
  function turnOffForTvMode(changes) {
    if (!isTvMode) return changes;
    for (const setting of Object.keys(TV_MODE_OFF)) {
      if (setting in changes) choicesKeptInTvMode[setting] = changes[setting];
    }
    return Object.assign({}, changes, TV_MODE_OFF);
  }
  settings = turnOffForTvMode(settings);

  // The Cable box guide reads /schedule in an unseen frame; Delve stays out of it.
  if (window !== window.top && /[?&]delve-schedule(&|$)/.test(location.search)) return;

