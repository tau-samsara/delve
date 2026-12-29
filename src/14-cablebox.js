  // ---------------------------------------------------------------------------
  // Cable box (?cablebox): the site's video fills the window. 78-cablebox-keys.js says what each key does;
  // the rest do nothing. The mouse is in 81-cablebox-mouse.js. Nothing else of Delve runs here.
  // ---------------------------------------------------------------------------
  function startCableBox() {
    const LINEUP_URL = 'https://data.spelunkr.tv/lineup.json';
    const LINEUP_WAIT_MS = 20000;
    const LINEUP_RETRY_DELAYS_MS = [2000, 5000, 15000, 30000, 60000];
    const SITE_LAST_CHANNEL_KEY = 'spelunkr-last-channel';
    const SITE_DIAL_DIGITS = 3;   // the site tunes at once when this many digits are typed
    const CURSOR_IDLE_MS = 3000;
    const SCHEDULE_DELAY_MS = 5000;   // the guide's listings load once the channel has had time to start
    const CABLE_BOX_CSS = `
html.delve-cablebox, html.delve-cablebox body { background: #000 !important; overflow: hidden !important; }
/* The look of every Cable box screen; the palette colors here are Topaz Blue's, and the kept palette replaces them.
   The Cable box screen is --cb-width by --cb-height, centered in the room there is (the window, less the touch bar on a phone, 98): all of it, or the chosen aspect ratio.
   --cb-u is 1% of its height, less when narrower than 4:3. */
html.delve-cablebox {
  --cb-window-height: 100vh; --cb-room-width: 100vw; --cb-room-height: var(--cb-window-height);
  --cb-width: var(--cb-room-width); --cb-height: var(--cb-room-height);
  --cb-left: calc((var(--cb-room-width) - var(--cb-width)) / 2); --cb-top: calc((var(--cb-room-height) - var(--cb-height)) / 2);
  --cb-right: calc(100vw - var(--cb-left) - var(--cb-width)); --cb-bottom: calc(var(--cb-window-height) - var(--cb-top) - var(--cb-height));
  --cb-center-x: calc(var(--cb-room-width) / 2); --cb-center-y: calc(var(--cb-room-height) / 2);
  --cb-u: min(var(--cb-height) / 100, var(--cb-width) * 0.0075);
  --cb-font: Verdana, Geneva, sans-serif; --cb-weight: normal;
  --cb-text: #cfe9f6;
  --cb-bar: #094071; --cb-divider: #03060c; --cb-info-dark: #16272f; --cb-info-light: #376594; --cb-info-text: #e6e8ea;
  --cb-program: #033e6e; --cb-movie: #3a2050; --cb-marathon: #17503a; --cb-mature: #5a1f2b; --cb-offline: #3d444c; --cb-offline-text: #aebac2; --cb-button: #385c95; --cb-channel: #89aad1; --cb-channel-text: #040e28;
  --cb-channel-edge: color-mix(in srgb, var(--cb-channel), #fff 80%);
  --cb-text-shadow: calc(var(--cb-u) * 0.25) calc(var(--cb-u) * 0.25) 0 #000;   /* light text, arrows and the key line */
  --cb-large-shadow: calc(var(--cb-u) * 0.4) calc(var(--cb-u) * 0.4) 0 #000;   /* light icons, large text and square buttons */
  --cb-icon-shadow: var(--cb-large-shadow);
  --cb-line: #89aad1; --cb-reaction: #67a7f3; --cb-highlight: #f5f6b6; --cb-highlight-text: #060801;
  --cb-hints-top: #396192; --cb-hints-bottom: #203649;
  --cb-size-name: calc(var(--cb-u) * 8); --cb-size-text: calc(var(--cb-u) * 3.8);
  --cb-size-hint: calc(var(--cb-u) * 2.8);
  --cb-divider-width: calc(var(--cb-u) * 0.7); --cb-line-width: calc(var(--cb-u) * 0.35);
  --cb-header-height: 43.4%; --cb-header-rows: 44.7% 1fr; --cb-picture-width: calc(var(--cb-width) * 0.398); --cb-actions-height: 22.4%;
  --cb-text-left: calc(var(--cb-width) * 0.06); --cb-text-right: calc(var(--cb-picture-width) + var(--cb-u));   /* clear of the picture */
  --cb-bar-padding: 0 var(--cb-text-right) calc(var(--cb-u) * 2) var(--cb-text-left); --cb-bar-gap: calc(var(--cb-u) * 1.2);
  --cb-info-padding: calc(var(--cb-u) * 0.4) var(--cb-text-right) 0 var(--cb-text-left); --cb-info-gap: 0 calc(var(--cb-u) * 2); --cb-info-line-height: 1.2;
  --cb-heading-icon-size: 1.2em; --cb-heading-icon-gap: 0.3em; --cb-cell-indent: calc(var(--cb-u) * 0.5);
  --cb-list-icon-size: 1.3em; --cb-list-icon-gap: calc(var(--cb-u) * 3.4); --cb-list-indent: calc(var(--cb-u) * 1.9);
  --cb-edge-width: calc(var(--cb-u) * 0.55); --cb-tick-width: calc(var(--cb-u) * 0.5);
}
html.delve-cablebox.delve-cablebox-aspect { --cb-width: min(var(--cb-room-width), var(--cb-room-height) * var(--cb-aspect)); --cb-height: min(var(--cb-room-height), var(--cb-room-width) / var(--cb-aspect)); }
html.delve-cablebox body { visibility: hidden !important; }
html.delve-cablebox body > [class^="delve-cablebox-"] { text-shadow: var(--cb-text-shadow); }   /* not the one the site's theme puts on body */
html.delve-cablebox body > :is(.delve-cablebox-volume, .delve-cablebox-status) { text-shadow: none; }
html.delve-cablebox body > [class^="delve-cablebox-"] svg { filter: drop-shadow(var(--cb-icon-shadow)); text-shadow: none; }   /* letters in an icon get only the icon's shadow */
:is(.delve-cablebox-key-line, .delve-cablebox-mouse-icon, .delve-cablebox-more-icon, .delve-cablebox-main-more-arrow, .delve-cablebox-guide-arrow, .delve-cablebox-guide-earlier, .delve-cablebox-list-arrow, .delve-cablebox-favorites-arrow, .delve-cablebox-search-key, .delve-cablebox-name-key) { --cb-icon-shadow: var(--cb-text-shadow); }
/* Not on dark or dimmed icons, the television's own display, the channels' icons or the site's reactions. */
:is([class*="--on"]:not(.delve-cablebox-search-key--on, .delve-cablebox-name-key--on), .delve-cablebox-keyword-button--off, .delve-cablebox-guide-channel, .delve-cablebox-volume, [class$="-channel-icon"], .delve-cablebox-guide-about-icon, .delve-cablebox-favorites-icon) { --cb-icon-shadow: 0 0 0 transparent; }
.delve-cablebox-icons { display: inline-flex; align-items: center; gap: 0.2em; }
.delve-cablebox-badge { flex: none; height: 1.12em; }
:is(.delve-cablebox-icons, .delve-cablebox-badge)[hidden] { display: none; }
.delve-cablebox-more-icon { width: calc(var(--cb-u) * 3.6); height: calc(var(--cb-u) * 3.6); }
/* The name sits a little above the clock's line. */
:is(.delve-cablebox-guide-name, .delve-cablebox-main-name, .delve-cablebox-program-name, .delve-cablebox-list-name, .delve-cablebox-favorites-name, .delve-cablebox-keybindings-name, .delve-cablebox-search-name, .delve-cablebox-lists-site) {
  position: relative; top: calc(var(--cb-u) * -1.3); text-shadow: var(--cb-large-shadow);
}
html.delve-cablebox .stage-video-wrap {
  visibility: visible !important; position: fixed !important; inset: var(--cb-top) var(--cb-right) var(--cb-bottom) var(--cb-left) !important; z-index: 2147483646 !important;
  width: var(--cb-width) !important; height: var(--cb-height) !important; min-height: 0 !important; max-width: none !important; max-height: none !important;
  margin: 0 !important; padding: 0 !important; border: 0 !important; border-radius: 0 !important;
  box-shadow: none !important; transform: none !important; aspect-ratio: auto !important; background: #000 !important;
}
/* The picture in the header the guide, menus and program screens share. */
html.delve-cablebox:is(.delve-cablebox-guide-open, .delve-cablebox-main-open, .delve-cablebox-program-open, .delve-cablebox-airtimes-open, .delve-cablebox-list-open) .stage-video-wrap {
  left: calc(var(--cb-left) + var(--cb-width) - var(--cb-picture-width)) !important; top: var(--cb-top) !important; right: auto !important; bottom: auto !important;
  width: var(--cb-picture-width) !important; height: calc(var(--cb-height) * 0.434) !important; box-sizing: border-box !important;
}
html.delve-cablebox :is(.stage-video-wrap, .stage-pic) > * { visibility: hidden !important; }
html.delve-cablebox :is(.stage-video-wrap, .stage-pic) > :is(.stage-video, .bump-renderer, .up-next-card) { visibility: visible !important; }
html.delve-cablebox :is(.stage-video-wrap, .stage-pic) > .stage-video {
  position: absolute !important; inset: 0 !important; width: 100% !important; height: 100% !important;
  object-fit: contain !important; background: #000 !important;
}
html.delve-cablebox .stage-video-wrap.switching .stage-video { visibility: hidden !important; }
html.delve-cablebox, html.delve-cablebox * { cursor: default !important; }
html.delve-cablebox { -webkit-user-select: none; user-select: none; }
html.delve-cablebox:not(.delve-cablebox-idle) a[href] { cursor: pointer !important; }
html.delve-cablebox.delve-cablebox-idle, html.delve-cablebox.delve-cablebox-idle * { cursor: none !important; }
`;

    root.classList.add('delve-cablebox');
    const style = document.createElement('style');
    style.textContent = CABLE_BOX_CSS;
    root.appendChild(style);

    const currentChannelId = () => decodeURIComponent(location.pathname.split('/')[1] || '');
    function hiddenChannelIds() {
      try {
        const raw = GM_getValue('settings', null);
        const saved = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (!saved || saved.hideChannelsOn !== true || !Array.isArray(saved.hiddenChannels)) return [];
        return saved.hiddenChannels.filter(id => typeof id === 'string');
      } catch (e) { return []; }
    }

    const wasOpenedWithoutChannel = !currentChannelId();
    // Start on the site's Watch screen for the Startup Channel or the site's last one; replacing the address adds no history entry, so Back leaves.
    let siteLastChannel = null;
    try { siteLastChannel = localStorage.getItem(SITE_LAST_CHANNEL_KEY); } catch (e) { /* storage blocked */ }
    const startupChannel = createCableStartupChannel({ savedSetting, keepSetting, hiddenChannelIds, visibleChannels: () => visibleChannels() });
    const startedOn = currentChannelId() ? '' : startupChannel.id();
    const firstChannelId = startedOn || siteLastChannel;
    if (!currentChannelId() && firstChannelId) {
      history.replaceState(history.state, '', '/' + encodeURIComponent(firstChannelId) + location.search + location.hash);
    }

    function getJSON(url) {
      return fetch(url)
        .then(response => { if (!response.ok) throw new Error('HTTP ' + response.status); return response.json(); })
        .catch(err => {
          if (typeof GM_xmlhttpRequest !== 'function') throw err;
          return new Promise((resolve, reject) => GM_xmlhttpRequest({
            method: 'GET', url, responseType: 'json',
            onload: r => {
              if (r.status >= 300) return reject(new Error('HTTP ' + r.status));
              try { resolve(typeof r.response === 'string' ? JSON.parse(r.response) : r.response); }
              catch (e) { reject(e); }
            },
            onerror: reject,
          }));
        });
    }
    async function loadLineup() {
      for (let failures = 0; ; failures++) {
        try {
          const lineup = await cableWithinTime(getJSON(LINEUP_URL), LINEUP_WAIT_MS);
          if (!lineup || !Array.isArray(lineup.channels)) throw new Error('no channels');
          return lineup;
        } catch (err) {
          if (failures === LINEUP_RETRY_DELAYS_MS.length) throw err;
          await new Promise(resolve => setTimeout(resolve, LINEUP_RETRY_DELAYS_MS[failures]));
        }
      }
    }
    let subtitlesPath = '';
    const schedule = startCableSchedule(getJSON, () => subtitlesPath);
    const keys = createCableKeys({ savedKeys: savedSetting('cableBoxKeys'), keep: changed => keepSetting('cableBoxKeys', changed) });
    const favorites = createCableFavorites({ savedSetting, keepSetting });
    const seriesTitles = createCableSeriesTitles({ schedule, isOn: () => guideSetup.usesSeriesTitles() });
    const mouseInput = startCableMouseInput({ keptKey, keepSetting, hideMouseChanged: () => showCursor() });
    const [mouseInputSetting, hideMouseSetting] = mouseInput.settings;
    const gamepad = startCableGamepad({
      keptKey, keepSetting, wakes: gamepadWakes, press: usePress,
      release: () => videoControls.watchHeldKey({ type: 'keyup' }),
      inUseChanged: () => { keyLines.redraw(); banner.redrawKeys(); keyList.render(); },
    });
    const keyLines = createCableKeyLines({ keys, mouseInput, gamepad, openKeyList: () => keyList.open() });
    const screenTimes = createCableScreenTimes({ keptKey, keepSetting });
    const bannerPosition = startCableBannerPosition({ keptKey, keepSetting });
    const channelEntry = createCableChannelEntry({ keptKey, keepSetting });
    // A program's icons that don't come from its details.
    const marksOf = (channel, program) => ({
      isFavorite: favorites.has(channel.id), hasReminder: [program, ...(program.shows || [])].some(each => reminders.find(channel, each)),
    });
    const banner = startCableBanner(schedule, keyLines, marksOf, seriesTitles, screenTimes, channel => pictureNotices.tapeWontPlay(channel), () => infoPanel.close());
    const playbackLock = createCablePlaybackLock({ keptKey, keepSetting });
    const videoControls = startCableVideoControls({ hideBanner, isBlocked: playbackLock.isBlocked });
    let dialOrder = null;   // [{ id, dial, name, versions, description, color, logomark, family }] in dial order
    const visibleChannels = () => (dialOrder ? dialOrder.filter(channel => hiddenChannelIds().indexOf(channel.id) === -1) : []);
    const comparisonBy = createCableChannelSorter(favorites);
    const updateCheck = createUpdateCheck(() => {});   // the quick menu asks when it opens
    const messages = startCableMessages({ keyLines, installedVersion: updateCheck.installedVersion, keptKey, savedSetting, keepSetting });
    const savedSearches = createCableSavedSearches({ savedSetting, keepSetting });
    const guideSetup = createCableGuideSetup({ keptKey, keepSetting, comparisonBy, messageIndicator: messages.indicatorSetting });
    const guide = startCableGuide({
      schedule, seriesTitles, guideSetup, visibleChannels, currentChannelId, favorites, marksOf, keys, keyLines, watch: watchChannel,
      showInfo: (channel, program) => programView.open(channel, program),
    });
    // Guide colors: the kept palette is saved in Delve's settings; Guide Colors Setup previews others on the way.
    function keptKey(name, choices, defaultKey = choices[0].key) {
      try {
        const raw = GM_getValue('settings', null);
        const saved = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (saved && choices.some(choice => choice.key === saved[name])) return saved[name];
      } catch (e) { /* unreadable settings: the default */ }
      return defaultKey;
    }
    function savedSetting(name) {
      try {
        const raw = GM_getValue('settings', null);
        const saved = typeof raw === 'string' ? JSON.parse(raw) : raw;
        return saved && saved[name];
      } catch (e) { return null; }   // unreadable settings: the defaults
    }
    const keptPaletteKey = () => keptKey('cableBoxPalette', cableBoxPalettes());
    function showPalette(key) {
      const palette = cableBoxPalettes().find(candidate => candidate.key === key) || cableBoxPalettes()[0];
      for (const name in palette.colors) root.style.setProperty('--cb-' + name, palette.colors[name]);
    }
    function keepSetting(name, value) {
      try {
        const raw = GM_getValue('settings', null);
        const saved = typeof raw === 'string' ? JSON.parse(raw) : raw;
        GM_setValue('settings', Object.assign(saved && typeof saved === 'object' ? saved : {}, { [name]: value }));
      } catch (e) { console.warn('[delve] could not save the Cable box setting ' + name, e); }
    }
    showPalette(keptPaletteKey());
    let aspectKey = keptKey('cableBoxAspect', cableBoxAspects());
    function showAspect(key) {
      const { ratio } = cableBoxAspects().find(aspect => aspect.key === key);
      root.classList.toggle('delve-cablebox-aspect', ratio !== null);
      if (ratio !== null) root.style.setProperty('--cb-aspect', ratio);
    }
    showAspect(aspectKey);
    // The clock is Delve's own 24-hour clock setting.
    const showClock24 = on => root.classList.toggle('delve-cablebox-clock24', on);
    showClock24(keptKey('clock24', [{ key: false }, { key: true }]));
    const sleepTimer = startCableSleepTimer({ onChange: () => mainMenu.render() });
    const commentsAndReactions = startCableCommentsAndReactions({ keptKey, keepSetting });
    const maxReactions = startCableMaxReactions({ keptKey, keepSetting });
    const reminders = startCableReminders({
      schedule, savedReminders: () => savedSetting('cableBoxReminders'), keptKey, keepSetting, visibleChannels, currentChannelId, isAsleep: sleepTimer.isAsleep,
      beforeNotice: () => { screenSaver.wake(); if (keybindings.isCapturing()) keybindings.capture({ key: 'Escape' }); },
      closeScreens: () => { channelInput.cancel(); closeMenus(); [keyList, quickMenu, miniGuide].forEach(screen => screen.close()); },
      watch: watchChannel, changed: () => [guide, miniGuide, programView, mainMenu].forEach(screen => screen.render()),
    });
    const audioSetup = startCableAudioSetup({ keepSetting, onChange: () => mainMenu.render(), openAdvanced: () => mainMenu.openSubpage('advancedAudio') });
    const subtitles = startCableSubtitles({ showStatus: audioSetup.showStatus });
    const contentControl = startCableContentControl({
      schedule, seriesTitles, currentChannel: () => (dialOrder || []).find(channel => channel.id === currentChannelId()),
      onChange: () => mainMenu.render(),
    });
    const pictureNotices = startCablePictureNotices({ hiddenChannelIds, currentChannelId, nextProgramText: contentControl.whenBack });
    const screenSaver = startCableScreenSaver({
      keptKey, keepSetting,
      canCover: () => !isOverPicture() && !quickMenu.isOpen() && !reminders.isNotice() && !sleepTimer.isAsleep(),
    });
    const factoryReset = startCableFactoryReset();
    const mainMenu = startCableMainMenu({
      keyLines,
      palettes: cableBoxPalettes(), keptPalette: keptPaletteKey, previewPalette: showPalette,
      keepPalette: key => keepSetting('cableBoxPalette', key),
      aspects: cableBoxAspects(), keptAspect: () => aspectKey,
      changeAspect: key => { aspectKey = key; showAspect(key); keepSetting('cableBoxAspect', key); },
      isClock24: () => root.classList.contains('delve-cablebox-clock24'),
      changeClock24: on => { showClock24(on); keepSetting('clock24', on); },
      sleepTimer,
      guideSettings: [bannerPosition.setting, screenTimes.bannerSetting, channelEntry.setting, screenTimes.miniGuideSetting, ...reminders.settings, ...guideSetup.settings],
      commentSettings: [...commentsAndReactions.settings, ...maxReactions.settings], subtitleSettings: subtitles.settings, mouseSettings: [mouseInputSetting, gamepad.setting, hideMouseSetting], startupSettings: startupChannel.settings, playbackLockSettings: playbackLock.settings, resetSettings: factoryReset.settings, audioSettings: audioSetup.settings, advancedAudioSettings: audioSetup.advancedSettings, contentSettings: contentControl.settings,
      screenSaverSettings: screenSaver.settings,
      openTitleSearch: () => titleSearch.open(), openActorSearch: () => actorSearch.open(), openKeywordSearch: () => keywordSearch.open(), openMovies: () => movies.open(), openSavedSearches: () => savedSearchPage.open(), openMessages: () => messages.open(), openWhatsNew: () => whatsNew.open(), openGuide: (goBack, favoritesOnly) => switchTo(guide, { goBack, favoritesOnly }), favorites, openChannelList: () => channelList.open(), openUserGuide: openCableUserGuide,
      openFavoriteListsSetup: () => favoriteListsSetup.open(), openKeybindings: () => keybindings.open(),
    });
    updateCheck.start();
    const quickMenu = startCableQuickMenu({
      isUpdateAvailable: updateCheck.isAvailable,
      installUpdate: () => { updateCheck.reloadOnReturn(); window.open(updateCheck.scriptUrl, '_blank', 'noopener,noreferrer'); },
      openMainMenu: () => switchTo(mainMenu), openGuide: () => switchTo(guide), openWhatsNew: () => switchTo(whatsNew),
      openSearch: () => switchTo(mainMenu, { page: 'search' }),
      openFavorites: () => switchTo(mainMenu, { page: 'favoriteLists', highlight: favorites.lists().indexOf(favorites.active()) }),
      openAudioSetup: () => switchTo(mainMenu, { page: 'audio' }),
      openUserGuide: openCableUserGuide,
      openSignIn: () => location.assign('/profile'),   // the site's page with its sign-in button
      isSignedIn: () => !!document.querySelector('.header-user'),   // the account button in the site's header
      exitCableBox: () => location.assign(location.pathname),   // the same channel on the normal site
    });
    const closeMenus = () => [factoryReset, sendReactions, programView, airtimes, movies, titleSearch, keywordSearch, actorSearch, savedSearchPage, messages, whatsNew, channelList, favoritesSetup, favoriteListsSetup, keybindings, guide, mainMenu].forEach(screen => screen.close());
    function switchTo(screen, options) {
      closeMenus();
      screen.open(options);
    }
    const programView = startCableProgramView({
      keyLines, schedule, seriesTitles, favorites, marksOf, visibleChannels, reminders, openAirtimes: (airing, goBack) => airtimes.open(airing, goBack),
      openListings: (channel, goBack) => channelList.open({ channel, goBack }), openWhatsNew: (channel, goBack) => whatsNew.open({ channel, goBack }), closed: () => {
        [guide, miniGuide].forEach(screen => screen.refreshChannels());
        [titleSearch, keywordSearch, actorSearch, channelList].forEach(screen => screen.render());   // the heart and bell can have changed
      },
      watch: channel => {
        [guide, miniGuide, titleSearch, keywordSearch, actorSearch, savedSearchPage, channelList, mainMenu].forEach(screen => screen.close());
        watchChannel(channel);
      },
    });
    const showInfoFromMenu = (channel, program, goBack) => programView.open(channel, program, { goBack });
    const titleSearch = startCableTitleSearch({ keyLines, schedule, seriesTitles, marksOf, visibleChannels, savedSearches, showInfo: showInfoFromMenu });
    const keywordSearch = startCableKeywordSearch({ keyLines, schedule, seriesTitles, marksOf, visibleChannels, savedSearches, showInfo: showInfoFromMenu });
    const actorSearch = startCableActorSearch({ keyLines, schedule, seriesTitles, marksOf, visibleChannels, savedSearches, showInfo: showInfoFromMenu });
    const movies = startCableMovies({ keyLines, schedule, marksOf, visibleChannels, showInfo: showInfoFromMenu });
    const savedSearchPage = startCableSavedSearchPage({ savedSearches, openSearch: (kind, text) => {
      if (kind === 'keyword') keywordSearch.open(text, { opensResults: true });
      else (kind === 'person' ? actorSearch : titleSearch).open(text);
    } });
    const channelList = startCableChannelList({ keyLines, schedule, seriesTitles, marksOf, visibleChannels, currentChannelId, showInfo: showInfoFromMenu });
    const whatsNew = startCableWhatsNew({ keyLines, schedule, seriesTitles, marksOf, visibleChannels, currentChannelId, showInfo: showInfoFromMenu });
    const favoritesSetup = startCableFavoritesSetup({ keyLines, visibleChannels, favorites, comparisonBy, closed: () => favoriteListsSetup.render() });
    const favoriteListsSetup = startCableFavoriteListsSetup({ favorites, openChannelSelector: list => favoritesSetup.open(list) });
    const keybindings = startCableKeybindings({ keys });
    const airtimes = startCableAirtimes({ keyLines, schedule, seriesTitles, marksOf, visibleChannels, showInfo: showInfoFromMenu });
    const miniGuide = startCableMiniGuide({
      schedule, seriesTitles, guideSetup, visibleChannels, currentChannelId, favorites, keyLines, screenTimes,
      showInfo: (channel, program) => programView.open(channel, program),
      isCovered: () => [programView, airtimes, channelList, whatsNew, keyList].some(screen => screen.isOpen()),
    });
    const infoPanel = startCableInfoPanel({
      banner, schedule, favorites, openAirtimes: airtimes.open, openSeries: programView.openSeries,
    });
    function hideBanner() {
      banner.hide();
      infoPanel.close();
    }
    loadLineup()
      .then(lineup => {
        subtitlesPath = typeof lineup.subtitles === 'string' ? lineup.subtitles : '';
        dialOrder = lineup.channels
          .filter(channel => channel && typeof channel.id === 'string' && Number.isInteger(channel.dial) && !channel.comingSoon)
          .sort((a, b) => a.dial - b.dial)
          .map(channel => ({
            id: channel.id, dial: channel.dial, name: typeof channel.name === 'string' ? channel.name : '',
            versions: Array.isArray(channel.versions) ? channel.versions : [],
            description: typeof channel.description === 'string' ? channel.description : '',
            color: typeof channel.color === 'string' ? channel.color : '', logomark: channel.logomark || null, family: channel.family,
          }));
        guide.render();
        setTimeout(() => schedule.load(), SCHEDULE_DELAY_MS);
        if (!dialOrder.length) throw new Error('no channels');
        const startupIsGone = !!startedOn && currentChannelId() === startedOn && !dialOrder.some(channel => channel.id === startedOn);
        if (!currentChannelId() || startupIsGone) {
          const last = startupIsGone && dialOrder.find(channel => channel.id === siteLastChannel);
          const first = last || dialOrder.find(channel => hiddenChannelIds().indexOf(channel.id) === -1);
          if (first) location.replace('/' + encodeURIComponent(first.id) + location.search + location.hash);
          return;
        }
        guardHiddenChannel();
        const current = dialOrder.find(channel => channel.id === currentChannelId());
        if (current && currentScreen() === 'watching') banner.show(current);
      })
      .catch(() => console.warn('[delve] data.spelunkr.tv lineup.json not loaded; Cable box channel keys unavailable'));

    const lastChannel = createCableLastChannel({ visibleChannels, currentChannelId });
    // The site's own direct dial: typed digits tune that channel.
    function tune(dial) {
      lastChannel.remember();
      for (const key of String(dial).padStart(SITE_DIAL_DIGITS, '0')) {
        document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      }
    }
    function nextVisibleChannel(direction, isWanted = () => true) {
      if (!dialOrder) return null;
      const hidden = hiddenChannelIds();
      const count = dialOrder.length;
      let index = dialOrder.findIndex(channel => channel.id === currentChannelId());
      if (index === -1) index = direction > 0 ? -1 : 0;
      for (let step = 1; step <= count; step++) {
        const channel = dialOrder[((index + direction * step) % count + count) % count];
        if (hidden.indexOf(channel.id) === -1 && isWanted(channel)) return channel;
      }
      return null;
    }
    function changeChannel(direction) {
      const channel = nextVisibleChannel(direction);
      if (!channel || channel.id === currentChannelId()) return;
      tune(channel.dial);
      banner.show(channel, true);
    }

    // Enter in the guide: tune the highlighted channel, or just show the banner when it is already on.
    function watchChannel(channel, { favoriteList } = {}) {
      if (channel.id !== currentChannelId()) tune(channel.dial);
      banner.show(channel, channel.id !== currentChannelId(), favoriteList);
    }

    function nextFavorite() {
      const favorite = nextVisibleChannel(1, channel => favorites.has(channel.id));
      const current = visibleChannels().find(channel => channel.id === currentChannelId());
      const favoriteList = favorites.active();
      if (favorite) watchChannel(favorite, { favoriteList });
      else if (current) banner.showMessage(current, 'No favorite channels', favoriteList);
    }

    function goToLastChannel() {
      const last = lastChannel.channel(), current = visibleChannels().find(channel => channel.id === currentChannelId());
      if (last) watchChannel(last);
      else if (current) banner.showMessage(current, 'No last channel');
    }

    const sendReactions = startCableSendReactions();
    const keyList = startCableKeyList({ keys, mouseInput, gamepad, currentScreen, mainMenu, playbackLock });
    function currentScreen() {
      if (quickMenu.isOpen()) return 'quickMenu';
      if (factoryReset.isOpen()) return 'factoryReset';
      if (programView.isOpen()) return programView.showsSeries() ? 'series' : programView.showsMarathon() ? 'marathon' : 'program';
      if (mainMenu.isOpen() && ![airtimes, movies, titleSearch, keywordSearch, actorSearch, savedSearchPage, messages, whatsNew, keybindings, favoritesSetup, favoriteListsSetup, channelList].some(screen => screen.isOpen())) {
        return !mainMenu.isSettingsPage() ? 'menu' : mainMenu.hasButton() ? 'settingsWithButton' : 'settings';
      }
      if (favoriteListsSetup.isOpen() && !favoritesSetup.isOpen()) {
        if (favoriteListsSetup.isAskingToDelete()) return 'deleteList';
        return favoriteListsSetup.isNaming() ? 'nameList' : favoriteListsSetup.showsList() ? 'favoriteList' : 'favoriteListsSetup';
      }
      if (movies.isOpen()) return movies.showsGenre() ? 'movies' : 'movieGenres';
      if (keywordSearch.isOpen()) return keywordSearch.showsResults() ? 'keywordResults' : 'keywordSearch';
      if (actorSearch.isOpen()) return actorSearch.showsResults() ? 'actorResults' : 'actorSearch';
      if (messages.isOpen()) return messages.showsMessage() ? 'message' : 'messages';
      const screens = { airtimes, whatsNew, titleSearch, savedSearches: savedSearchPage, keybindings, favoritesSetup, channelList, guide, miniGuide, reactions: sendReactions, infoPanel };
      return Object.keys(screens).find(name => screens[name].isOpen()) || 'watching';
    }

    const openListings = () => [favoritesSetup, channelList, miniGuide, guide].find(screen => screen.isOpen());
    const channelInput = startCableChannelInput({
      waitsForSelect: channelEntry.waitsForSelect, maxDigits: SITE_DIAL_DIGITS, banner,
      guide: {
        isOpen: () => !!openListings(),
        highlight: channel => openListings().highlight(channel),
      },
      channelNumbered: number => {
        const listings = openListings();
        return (!listings ? dialOrder : listings === guide || listings === miniGuide ? listings.listedChannels() : visibleChannels()).find(channel => channel.dial === number);
      },
      watch: watchChannel,
    });
    const canTypeChannel = () => !!dialOrder && !(guide.isOpen() && guide.isLoading());

    // The banner, then the information panel, then neither.
    function pressInfo() {
      if (infoPanel.isOpen()) {
        infoPanel.close();
        return;
      }
      const current = dialOrder && dialOrder.find(channel => channel.id === currentChannelId());
      if (!current) return;
      if (!banner.showsProgram()) banner.show(current);
      else {
        sendReactions.close();
        banner.hide();
        infoPanel.open(current);
      }
    }

    // A hidden channel never plays: its picture notice shows. Only a Cable box that was opened without a channel moves on to the next visible one.
    let watchedVideo = null, movesOn = wasOpenedWithoutChannel;
    function guardHiddenChannel() {
      const video = document.querySelector('.stage-video');
      if (video && video !== watchedVideo) {
        watchedVideo = video;
        new MutationObserver(guardHiddenChannel).observe(video, { attributes: true, attributeFilter: ['src'] });
      }
      const channel = currentChannelId();
      if (hiddenChannelIds().indexOf(channel) === -1) return;
      if (video && video.getAttribute('src')) { video.pause(); video.removeAttribute('src'); video.load(); }
      if (!dialOrder || !movesOn) return;
      movesOn = false;
      changeChannel(1);
    }
    // The site's cards (welcome, how-to, what's new) open unseen here and take every key, also the digits Delve types. A click beside a card closes it.
    function closeSiteCards() {
      document.querySelectorAll('.welcome-backdrop, .onboarding-backdrop, .release-backdrop').forEach(backdrop => backdrop.click());
    }
    closeSiteCards();
    new MutationObserver(() => {
      closeSiteCards();
      if (document.querySelector('.stage-video') !== watchedVideo) guardHiddenChannel();
      volume.refresh();
      audioSetup.refresh();
      subtitles.refresh();
    }).observe(root, { childList: true, subtree: true });

    // The site has a TAP FOR SOUND button (unseen here) while the browser blocks sound; the first click or key presses it.
    // Browsers don't count every key (Esc), and pause a video unmuted too soon.
    function turnSoundOn() {
      if (navigator.userActivation && !navigator.userActivation.isActive) return;
      audioSetup.resumeSound();
      const prompt = document.querySelector('.stage-sound-prompt');
      if (prompt && !volume.isMuted()) prompt.click();
    }

    // The volume Delve remembers for the normal site.
    function keptVolume() {
      try {
        const raw = GM_getValue('settings', null);
        const saved = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (saved && typeof saved.volume === 'number' && saved.volume >= 0 && saved.volume <= 1) return saved.volume;
      } catch (e) { /* unreadable settings: the default */ }
      return 0.5;
    }
    const volume = startCableVolume({
      keptVolume, keepVolume: value => keepSetting('volume', value), turnSoundOn,
      keptMuted: keptKey('cableBoxMuted', [{ key: false }, { key: true }]), keepMuted: isMuted => keepSetting('cableBoxMuted', isMuted),
    });

    // Capture on window runs before any of the site's listeners; the site sees only the digits Delve types.
    const UP_DOWN_AND_PAGES = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'];   // these repeat while held, even where Left and Right don't
    const WATCHING_ACTIONS = {
      miniGuide: () => { sendReactions.close(); if (miniGuide.open()) banner.hide(); },
      guide: () => { sendReactions.close(); hideBanner(); guide.open(); },
      banner: pressInfo,
      nextFavorite,
      lastChannel: goToLastChannel,
      holdLevel: audioSetup.pressHoldKey,
      subtitles: subtitles.pressKey,
      react: () => { infoPanel.close(); sendReactions.toggle(); },
    };
    function openQuickMenu() {
      channelInput.cancel();
      hideBanner();
      miniGuide.close();
      sendReactions.close();
      quickMenu.open();
    }
    // The Guide key in the grid guide or TV Listings By Channel opens the other one.
    function switchListings() {
      const listedChannel = channelList.shownChannel();
      if (!channelList.isOpen()) channelList.open({ channel: guide.selectedChannel() });
      else if (guide.isOpen()) {
        channelList.close();
        const isListedInGuide = guide.listedChannels().includes(listedChannel);   // the guide may show only favorites
        if (isListedInGuide && listedChannel !== guide.selectedChannel()) guide.highlight(listedChannel);
      } else {
        miniGuide.close();
        switchTo(guide);
        if (listedChannel) guide.highlight(listedChannel);
      }
    }
    // The screen in front that takes typed text.
    function textScreenInUse() {
      if ([programView, airtimes, quickMenu].some(screen => screen.isOpen())) return null;
      if (favoriteListsSetup.isNaming()) return favoriteListsSetup;
      return [keywordSearch, actorSearch].find(screen => screen.isOpen() && !screen.showsResults()) || (titleSearch.isOpen() ? titleSearch : null);
    }
    const BROWSER_NAVIGATION_KEYS = ['BrowserBack', 'BrowserForward'];
    function blockKey(event) {
      if (event.isTrusted) videoControls.watchHeldKey(event);
      if (!event.isTrusted || sleepTimer.takesInput(event)) return;
      event.stopImmediatePropagation();
      sleepTimer.countAsActivity(event);
      const isForScreenSaver = screenSaver.takesInput(event);
      const browserShortcut = event.ctrlKey || event.altKey || event.metaKey || /^F\d+$/.test(event.key)
        || BROWSER_NAVIGATION_KEYS.indexOf(event.key) !== -1;
      if (browserShortcut) return;
      event.preventDefault();
      if (event.type !== 'keydown' || isForScreenSaver) return;
      if (keybindings.isCapturing()) {
        if (!event.repeat) keybindings.capture(event);
        return;
      }
      usePress({
        name: keys.menuKey(event), key: event.key, once: !event.repeat, isTypable: true,
        watchingAction: keys.actionFor('Watching', event), everywhereAction: keys.actionFor('Everywhere', event),
      });
    }
    // True when the gamepad button only woke the site or the screen.
    function gamepadWakes(once) {
      if (sleepTimer.isAsleep()) {
        if (once) sleepTimer.wake();
        return true;
      }
      const keyPress = { type: 'keydown', repeat: !once };
      sleepTimer.countAsActivity(keyPress);
      return screenSaver.takesInput(keyPress);
    }
    // A key or a gamepad button: its menu name, the key itself, and its actions. A typable one is a character in a text box.
    function usePress({ name, key, once, isTypable = false, watchingAction: action, everywhereAction: pressedEverywhereAction }) {
      if (!isTypable) videoControls.watchHeldKey({ type: 'keydown', key });
      const textScreen = textScreenInUse();
      const typesCharacter = isTypable && !!textScreen && textScreen.isTyping() && key.length === 1;
      if (reminders.isOpen()) {
        if (typesCharacter || volume.key(pressedEverywhereAction, once)) return;
        turnSoundOn();
        if (once) reminders.key(name);
        return;
      }
      if (keybindings.isCapturing()) {   // the new key comes from the keyboard
        if (once && name === 'Escape') keybindings.capture({ key: 'Escape' });
        return;
      }
      if (miniGuide.isOpen()) miniGuide.keepOpen();
      const everywhereAction = typesCharacter ? '' : pressedEverywhereAction;
      if (!(textScreen && isTypable) && volume.key(everywhereAction, once)) return;
      turnSoundOn();
      if (keyList.isOpen()) {
        if (once && (everywhereAction === 'showKeys' || name === 'Escape')) keyList.close();
        return;
      }
      if (everywhereAction === 'showKeys') {
        if (once) { channelInput.cancel(); keyList.open(); }
        return;
      }
      const isMove = name.startsWith('Arrow') || name.startsWith('Page');
      if (quickMenu.isOpen()) {
        if (once && everywhereAction === 'quickMenu') { quickMenu.close(); switchTo(mainMenu); }
        else if (once) quickMenu.key(name);
        return;
      }
      if (everywhereAction === 'quickMenu') {
        if (once && currentScreen() === 'menu' && mainMenu.isOnFirstPage()) mainMenu.close();
        else if (once) openQuickMenu();
        return;
      }
      if (factoryReset.isOpen()) {
        if (once) factoryReset.key(name);
        return;
      }
      if (programView.isOpen()) {
        if (once || (programView.showsSeries() && UP_DOWN_AND_PAGES.includes(name))) programView.key(name);
        return;
      }
      if (airtimes.isOpen()) {
        if (once || UP_DOWN_AND_PAGES.includes(name)) airtimes.key(name);
        return;
      }
      if (movies.isOpen()) {
        if (once || UP_DOWN_AND_PAGES.includes(name)) movies.key(name);
        return;
      }
      if (whatsNew.isOpen()) {
        if (once || isMove) whatsNew.key(name);
        return;
      }
      const searchResults = [keywordSearch, actorSearch].find(screen => screen.showsResults());
      if (searchResults) {
        if (once || UP_DOWN_AND_PAGES.includes(name)) searchResults.key(name);
        return;
      }
      if (textScreen) {
        if (once || key === 'Backspace' || (isMove && !typesCharacter)) textScreen.key(name, key);
        return;
      }
      if (favoriteListsSetup.isOpen() && !favoritesSetup.isOpen()) {
        if (once || UP_DOWN_AND_PAGES.includes(name)) favoriteListsSetup.key(name, key);
        return;
      }
      const rowPage = [savedSearchPage, messages].find(screen => screen.isOpen());
      if (rowPage) {
        if (once || UP_DOWN_AND_PAGES.includes(name)) rowPage.key(name);
        return;
      }
      if (keybindings.isOpen()) {
        if (once || UP_DOWN_AND_PAGES.includes(name)) keybindings.key(name);
        return;
      }
      if (mainMenu.isOpen() && !channelList.isOpen() && !favoritesSetup.isOpen()) {
        if (once || mainMenu.repeats(name)) mainMenu.key(name);
        return;
      }
      const wasBannerOpen = banner.isOpen();   // a key drops a typed number and its banner
      const watchingKey = action === 'miniGuide' ? 'Enter' : key;   // the Mini-guide key tunes a typed number too
      if (once && canTypeChannel() && channelInput.key(openListings() ? name : watchingKey)) return;
      if (favoritesSetup.isOpen()) {
        if (once || UP_DOWN_AND_PAGES.includes(name)) favoritesSetup.key(name);
        return;
      }
      if (once && !name && action === 'guide' && (channelList.isOpen() || (guide.isOpen() && !guide.isLoading()))) {
        switchListings();
        return;
      }
      if (channelList.isOpen()) {
        if (once || isMove) channelList.key(name);
        return;
      }
      if (guide.isOpen()) {
        if (once || isMove) guide.key(name);
        return;
      }
      if (miniGuide.isOpen()) {
        const used = (once || isMove) && miniGuide.key(name);
        if (once && !used && action === 'guide') { miniGuide.close(); guide.open(); }
        return;
      }
      if (sendReactions.isOpen() && action !== 'react' && sendReactions.key(name, once)) return;
      if (infoPanel.isOpen() && name !== 'Info' && infoPanel.key(name, once)) return;   // the Banner key closes it while watching
      if (once && name === 'Escape') banner.hide();
      if (videoControls.key(action, key, once)) return;
      if (action === 'channelUp' || action === 'channelDown') changeChannel(action === 'channelUp' ? 1 : -1);
      else if (once && action === 'miniGuide' && wasBannerOpen) banner.hide();
      else if (once && WATCHING_ACTIONS[action]) WATCHING_ACTIONS[action]();
    }
    ['keydown', 'keypress', 'keyup'].forEach(type => window.addEventListener(type, blockKey, true));

    // The mouse presses a menu key on the current screen.
    function pressKey(name) {
      if (reminders.isOpen()) {
        reminders.key(name);
        return;
      }
      if (keyList.isOpen()) {
        if (name === 'Escape') keyList.close();
        return;
      }
      const LISTINGS = { favoritesSetup, channelList, guide, miniGuide };
      const SCREENS = { ...LISTINGS, favoriteListsSetup, favoriteList: favoriteListsSetup, nameList: favoriteListsSetup, deleteList: favoriteListsSetup, factoryReset, quickMenu, reactions: sendReactions, infoPanel, airtimes, whatsNew, movies, movieGenres: movies, titleSearch, keywordSearch, keywordResults: keywordSearch, actorSearch, actorResults: actorSearch, savedSearches: savedSearchPage, messages, message: messages, keybindings,
        program: programView, marathon: programView, series: programView, menu: mainMenu, settings: mainMenu, settingsWithButton: mainMenu };
      const current = currentScreen();
      if (name === 'Escape' && LISTINGS[current] && canTypeChannel() && channelInput.key(name)) return;
      if (SCREENS[current]) SCREENS[current].key(name, name);
    }
    const frontScreen = () => (reminders.isOpen() ? (reminders.isNotice() ? 'reminderNotice' : 'reminderChoice') : keyList.isOpen() ? 'keyList' : currentScreen());
    const PAGED_SCREENS = { guide, channelList, titleSearch, keywordResults: keywordSearch, actorSearch, actorResults: actorSearch, savedSearches: savedSearchPage, messages, message: messages, airtimes, whatsNew, movies, movieGenres: movies, favoritesSetup, keybindings, series: programView, marathon: programView, menu: mainMenu, settings: mainMenu, settingsWithButton: mainMenu };
    // The wheel. These screens have no page keys, or ones that move the highlight.
    function turnPage(direction) {
      const OWN_PAGES = { menu: mainMenu, settings: mainMenu, settingsWithButton: mainMenu, channelList, titleSearch, keywordResults: keywordSearch, actorSearch, actorResults: actorSearch, messages, message: messages, airtimes, whatsNew, movies, movieGenres: movies, favoritesSetup, series: programView };
      const screen = OWN_PAGES[currentScreen()];
      if (screen) screen.turnPage(direction);
      else pressKey(direction > 0 ? 'PageDown' : 'PageUp');
    }
    const isOverPicture = () => ![guide, mainMenu, programView, airtimes, movies, titleSearch, keywordSearch, actorSearch, savedSearchPage, messages, whatsNew, channelList, favoritesSetup, favoriteListsSetup, keybindings].some(screen => screen.isOpen());
    const touchBar = startCableTouchBar({
      currentScreen: frontScreen, isOverPicture,
      hasPages: () => { const screen = PAGED_SCREENS[currentScreen()]; return !!screen && screen.hasPages(); },
      actions: {
        back: () => mouse.goBack(), menu: openQuickMenu, guide: () => (isOverPicture() ? WATCHING_ACTIONS.guide() : switchTo(guide)),
        info: () => (currentScreen() === 'watching' ? pressInfo() : pressKey('Info')),
        channelUp: () => changeChannel(1), channelDown: () => changeChannel(-1), previousPage: () => turnPage(-1), nextPage: () => turnPage(1),
      },
    });
    const mouse = startCableMouse({
      touchBar,
      mouseInput, sleepTimer, screenSaver, turnSoundOn, waitsForSound: volume.waitsForSound, pressKey, openQuickMenu, pressInfo, hideBanner, changeChannel, miniGuide, keybindings, turnPage,
      isTypingText: () => { const textScreen = textScreenInUse(); return !!textScreen && textScreen.isTyping(); },
      currentScreen: frontScreen,
      cancelChannelInput: channelInput.cancel,
    });

    let cursorTimer = 0;
    function showCursor() {
      root.classList.remove('delve-cablebox-idle');
      clearTimeout(cursorTimer);
      if (mouseInput.hidesMouse()) cursorTimer = setTimeout(() => root.classList.add('delve-cablebox-idle'), CURSOR_IDLE_MS);
    }
    window.addEventListener('mousemove', showCursor, true);
    showCursor();
  }
  function cableWithinTime(promise, ms) {
    let timer = 0;
    const timeLimit = new Promise((resolve, reject) => { timer = setTimeout(() => reject(new Error('no answer in time')), ms); });
    return Promise.race([promise, timeLimit]).finally(() => clearTimeout(timer));
  }
  // Cable Box Setup's aspect ratios; the first is the default and fills the window.
  function cableBoxAspects() {
    return [{ key: 'auto', name: 'Auto', ratio: null }, { key: '16:9', name: '16:9', ratio: 16 / 9 }, { key: '4:3', name: '4:3', ratio: 4 / 3 }];
  }
  // The guide color palettes: 13 sampled from an Explorer guide's Guide Colors Setup, then Delve's own; the first is the default.
  // Each sets the theme's palette colors; the guide's channel cells and grid lines take the menu's button border.
  // Program cells keep one blue in every palette.
  function cableBoxPalettes() {
    return [   // key (saved), name, top bar, panel top, panel bottom, button fill, button border, bottom strip top and bottom, text, floating reactions (the button border unless given)
      ['topaz-blue', 'Topaz Blue', '#094071', '#16272f', '#376594', '#385c95', '#89aad1', '#396192', '#203649', '#cfe9f6', '#67a7f3'],
      ['navy-blue', 'Navy Blue', '#202741', '#0c0f1c', '#272c59', '#333659', '#a1a6bb', '#2a2f53', '#151a2e', '#e0e2f0', '#8a98d2'],
      ['big-sky-blue', 'Big Sky Blue', '#205f82', '#051d26', '#195676', '#326a8c', '#7aa7bc', '#1a5677', '#0e2f3d', '#cbe9f3', '#56b4e1'],
      ['peacock-blue', 'Peacock Blue', '#074151', '#17272f', '#40688e', '#345d81', '#87abc0', '#3d6a8b', '#1e3b4a', '#cee8ed', '#66b4e1'],
      ['pewter', 'Pewter', '#202741', '#0d1017', '#1e2137', '#3a3a4e', '#9ba0b4', '#1d2137', '#0e151c', '#dfe2ed', '#8392cc'],
      ['black-onyx', 'Black Onyx', '#4c5149', '#171c16', '#464b45', '#2e3032', '#a2a7a1', '#454a44', '#282823', '#e6e6e2', '#9fab9c'],
      ['eggplant', 'Eggplant', '#2f2b42', '#050c0f', '#17152e', '#3d394d', '#a7a3b5', '#19152a', '#0d0f15', '#e5e2ec', '#9b8eca'],
      ['purple-royale', 'Purple Royale', '#3b2251', '#161420', '#473257', '#53396a', '#ad9ec1', '#483059', '#261d33', '#e9ddf1', '#a985da'],
      ['burgundy', 'Burgundy', '#4a2131', '#140f10', '#482638', '#583340', '#b49ba7', '#492736', '#26161c', '#eedbe5', '#cc83a6'],
      ['mountain-silver', 'Mountain Silver', '#294853', '#141d1b', '#385862', '#435d6b', '#93a8b0', '#3b5662', '#202f35', '#d6e7ec', '#79b4ca'],
      ['arctic-silver', 'Arctic Silver', '#495d98', '#202b2f', '#5a70a7', '#54638d', '#8c9dc2', '#5c70a5', '#343e50', '#d7e4f6', '#6d91e1'],
      ['evergreen', 'Evergreen', '#0a514a', '#041d15', '#064b40', '#08584f', '#83b8b4', '#064a40', '#072a22', '#c8eae6', '#62d9d0'],
      ['sage', 'Sage', '#416030', '#151f0f', '#375626', '#546e3c', '#93ab85', '#3a5627', '#1e2e13', '#e2ebd1', '#8bc967'],
      ['copper', 'Copper', '#5a341f', '#1c120c', '#7a4b2e', '#7d4d30', '#c9a288', '#744729', '#33200f', '#f5e3d4'],
      ['cherry-red', 'Cherry Red', '#661c22', '#1d0b0c', '#842b31', '#8a3036', '#cf9a9a', '#7c282e', '#360f12', '#f7dedd'],
      ['harvest-gold', 'Harvest Gold', '#57471a', '#1a160a', '#746026', '#766127', '#c8b782', '#6e5a22', '#2f270f', '#f4ecce'],
      ['dusty-rose', 'Dusty Rose', '#6b3550', '#1d1017', '#874868', '#8a4b6b', '#d0a4ba', '#7f4361', '#381b2a', '#f7dfeb'],
      ['hot-pink', 'Hot Pink', '#a80f63', '#2b0419', '#b81a70', '#c2207a', '#ff9ccf', '#b81a70', '#4d0a2e', '#ffe6f3'],
      ['tangerine', 'Tangerine', '#9c3f06', '#2a1002', '#a8470a', '#b3500f', '#ffb57a', '#a8470a', '#471c03', '#fff0e2'],
      ['slime-green', 'Slime Green', '#2c6a0c', '#0c1f04', '#317210', '#3a7d14', '#a6e86a', '#317210', '#143305', '#efffdc'],
      ['electric-violet', 'Electric Violet', '#4d1fa8', '#12052e', '#5c2cc0', '#6636cc', '#bfa3ff', '#5c2cc0', '#220d50', '#efe6ff'],
    ].map(([key, name, bar, panelTop, panelBottom, button, border, stripTop, stripBottom, text, reaction = border]) => ({ key, name, colors: {
      bar, 'info-dark': panelTop, 'info-light': panelBottom, button, channel: border,
      line: border, 'hints-top': stripTop, 'hints-bottom': stripBottom, text, reaction,
    } }));
  }
  if (/[?&]cablebox(=|&|$)/.test(location.search)) {
    startCableBox();
    return;
  }

