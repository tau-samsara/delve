  // ---------------------------------------------------------------------------
  // Cable box key presses: which screen gets each key, gamepad button and mouse press, in the order the screens lie over each other.
  // 78-cablebox-keys.js says which key does what.
  // 14-cablebox.js returns before this file runs, so it holds hoisted functions only.
  // ---------------------------------------------------------------------------
  function startCableKeyPresses({
    guide, miniGuide, channelList, quickMenu, mainMenu, programView, airtimes, movies, whatsNew, messages,
    titleSearch, keywordSearch, actorSearch, savedSearchPage, favoritesSetup, favoriteListsSetup, keybindings,
    factoryReset, infoPanel, sendReactions, keyList, reminders,
    keys, banner, volume, videoControls, audioSetup, subtitles, sleepTimer, screenSaver, channelInput,
    currentScreen, openListings, canTypeChannel, switchTo, hideBanner, pressInfo, changeChannel, nextFavorite, goToLastChannel, turnSoundOn,
  }) {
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
    // The wheel. These screens have no page keys, or ones that move the highlight.
    function turnPage(direction) {
      const OWN_PAGES = { menu: mainMenu, settings: mainMenu, settingsWithButton: mainMenu, channelList, titleSearch, keywordResults: keywordSearch, actorSearch, actorResults: actorSearch, messages, message: messages, airtimes, whatsNew, movies, movieGenres: movies, favoritesSetup, series: programView };
      const screen = OWN_PAGES[currentScreen()];
      if (screen) screen.turnPage(direction);
      else pressKey(direction > 0 ? 'PageDown' : 'PageUp');
    }
    return { gamepadWakes, usePress, pressKey, turnPage, openQuickMenu, textScreenInUse, openGuide: WATCHING_ACTIONS.guide };
  }
