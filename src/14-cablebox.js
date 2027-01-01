  // ---------------------------------------------------------------------------
  // Cable box (?cablebox): the site's video fills the window. 78-cablebox-keys.js says what each key does;
  // the rest do nothing. The mouse is in 81-cablebox-mouse.js. Nothing else of Delve runs here.
  // ---------------------------------------------------------------------------
  function startCableBox() {
    const SITE_LAST_CHANNEL_KEY = 'spelunkr-last-channel';
    const SITE_DIAL_DIGITS = 3;   // the site tunes at once when this many digits are typed
    const CURSOR_IDLE_MS = 3000;
    const SCHEDULE_DELAY_MS = 5000;   // the guide's listings load once the channel has had time to start

    root.classList.add('delve-cablebox');
    const style = document.createElement('style');
    style.textContent = cableBoxCss();
    root.appendChild(style);

    const currentChannelId = () => decodeURIComponent(location.pathname.split('/')[1] || '');
    const { hiddenChannelIds, keptKey, savedSetting, keepSetting, keptVolume } = createCableSavedSettings();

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

    let subtitlesPath = '';
    const schedule = startCableSchedule(cableGetJSON, () => subtitlesPath);
    const keys = createCableKeys({ savedKeys: savedSetting('cableBoxKeys'), keep: changed => keepSetting('cableBoxKeys', changed) });
    const favorites = createCableFavorites({ savedSetting, keepSetting });
    const seriesTitles = createCableSeriesTitles({ schedule, isOn: () => guideSetup.usesSeriesTitles() });
    const mouseInput = startCableMouseInput({ keptKey, keepSetting, hideMouseChanged: () => showCursor() });
    const [mouseInputSetting, hideMouseSetting] = mouseInput.settings;
    const gamepad = startCableGamepad({
      keptKey, keepSetting, wakes: once => gamepadWakes(once), press: press => usePress(press),
      release: () => videoControls.watchHeldKey({ type: 'keyup' }),
      inUseChanged: () => { keyLines.redraw(); miniGuide.render(); banner.redrawKeys(); keyList.render(); },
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
    function visibleChannels() {
      const hidden = hiddenChannelIds();
      return (dialOrder || []).filter(channel => !hidden.includes(channel.id));
    }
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
    const keptPaletteKey = () => keptKey('cableBoxPalette', cableBoxPalettes());
    function showPalette(key) {
      const palette = cableBoxPalettes().find(candidate => candidate.key === key) || cableBoxPalettes()[0];
      for (const name in palette.colors) root.style.setProperty('--cb-' + name, palette.colors[name]);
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
      schedule, seriesTitles, guideSetup, visibleChannels, currentChannelId, favorites, keyLines, gamepad, screenTimes, watch: watchChannel,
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
    loadCableLineup()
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
          const first = last || visibleChannels()[0];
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
    // The rest waits for the changes of a frame's time. A timer, because a page in the background has no frames.
    const PAGE_CHANGE_MS = 16;
    let pageChangeTimer = 0;
    function followPageChanges() {
      pageChangeTimer = 0;
      volume.refresh();
      audioSetup.refresh();
      subtitles.refresh();
    }
    new MutationObserver(() => {
      closeSiteCards();
      if (document.querySelector('.stage-video') !== watchedVideo) { guardHiddenChannel(); audioSetup.refresh(); }
      if (!pageChangeTimer) pageChangeTimer = setTimeout(followPageChanges, PAGE_CHANGE_MS);
    }).observe(root, { childList: true, subtree: true });

    // The site has a TAP FOR SOUND button (unseen here) while the browser blocks sound; the first click or key presses it.
    // Browsers don't count every key (Esc), and pause a video unmuted too soon.
    function turnSoundOn() {
      if (navigator.userActivation && !navigator.userActivation.isActive) return;
      audioSetup.resumeSound();
      const prompt = document.querySelector('.stage-sound-prompt');
      if (prompt && !volume.isMuted()) prompt.click();
    }

    const volume = startCableVolume({
      keptVolume, keepVolume: value => keepSetting('volume', value), turnSoundOn,
      keptMuted: keptKey('cableBoxMuted', [{ key: false }, { key: true }]), keepMuted: isMuted => keepSetting('cableBoxMuted', isMuted),
    });

    const { gamepadWakes, usePress, pressKey, turnPage, openQuickMenu, textScreenInUse, openGuide } = startCableKeyPresses({
      guide, miniGuide, channelList, quickMenu, mainMenu, programView, airtimes, movies, whatsNew, messages,
      titleSearch, keywordSearch, actorSearch, savedSearchPage, favoritesSetup, favoriteListsSetup, keybindings,
      factoryReset, infoPanel, sendReactions, keyList, reminders,
      keys, banner, volume, videoControls, audioSetup, subtitles, sleepTimer, screenSaver, channelInput,
      currentScreen, openListings, canTypeChannel, switchTo, hideBanner, pressInfo, changeChannel, nextFavorite, goToLastChannel, turnSoundOn,
    });

    const frontScreen = () => (reminders.isOpen() ? (reminders.isNotice() ? 'reminderNotice' : 'reminderChoice') : keyList.isOpen() ? 'keyList' : currentScreen());
    const PAGED_SCREENS = { guide, channelList, titleSearch, keywordResults: keywordSearch, actorSearch, actorResults: actorSearch, savedSearches: savedSearchPage, messages, message: messages, airtimes, whatsNew, movies, movieGenres: movies, favoritesSetup, keybindings, series: programView, marathon: programView, menu: mainMenu, settings: mainMenu, settingsWithButton: mainMenu };
    const isOverPicture = () => ![guide, mainMenu, programView, airtimes, movies, titleSearch, keywordSearch, actorSearch, savedSearchPage, messages, whatsNew, channelList, favoritesSetup, favoriteListsSetup, keybindings].some(screen => screen.isOpen());
    const touchBar = startCableTouchBar({
      currentScreen: frontScreen, isOverPicture,
      hasPages: () => { const screen = PAGED_SCREENS[currentScreen()]; return !!screen && screen.hasPages(); },
      actions: {
        back: () => mouse.goBack(), menu: openQuickMenu, guide: () => (isOverPicture() ? openGuide() : switchTo(guide)),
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
  if (!isTvMode && /[?&]cablebox(=|&|$)/.test(location.search)) {
    startCableBox();
    return;
  }

