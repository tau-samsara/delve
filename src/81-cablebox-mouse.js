  // ---------------------------------------------------------------------------
  // Cable box mouse: pointing highlights, a click selects, a right-click goes back, a middle-click opens
  // information (the banner, then the information panel, while watching), and the wheel turns pages or changes the channel. The screens mark what can be clicked with cableMouseTarget.
  // With Mouse Input off (the default) none of that happens and the browser's own mouse works: links, selecting text, its right-click menu.
  // Fingers are taken by 98's touch input, whether Mouse Input is on or not.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  // point highlights the element (left out when it has no highlight); press is a menu key or a function.
  // highlightsFirst: a finger's first tap only highlights it.
  function cableMouseTarget(element, { point = null, press = 'Enter', highlightsFirst = false }) {
    element.delveMouse = { point, press, highlightsFirst };
    return element;
  }
  function startCableMouseInput({ keptKey, keepSetting, hideMouseChanged }) {
    const offOrOn = [{ key: false }, { key: true }];
    let isOn = keptKey('cableBoxMouse', offOrOn), hidesMouse = keptKey('cableBoxHideMouse', offOrOn, true);
    return {
      isOn: () => isOn,
      hidesMouse: () => hidesMouse,
      settings: [{
        name: 'Mouse Input', about: 'Control your cable box with the mouse.', choices: ['Off', 'On'],
        get chosen() { return isOn ? 1 : 0; },
        change: index => { isOn = index === 1; keepSetting('cableBoxMouse', isOn); },
      }, {
        name: 'Hide Mouse', about: 'Hide the mouse pointer after 3 seconds without movement.', choices: ['Off', 'On'],
        get chosen() { return hidesMouse ? 1 : 0; },
        change: index => { hidesMouse = index === 1; keepSetting('cableBoxHideMouse', hidesMouse); hideMouseChanged(); },
      }],
    };
  }
  function startCableMouse({ touchBar, mouseInput, sleepTimer, screenSaver, turnSoundOn, waitsForSound, currentScreen, pressKey, openQuickMenu, pressInfo, hideBanner, changeChannel, cancelChannelInput, miniGuide, keybindings, isTypingText, turnPage }) {
    // Screens that leave others in view around them: a click outside closes them, except a reminder's notice.
    const BOXES = { keyList: '.delve-cablebox-key-list', quickMenu: '.delve-cablebox-quick', reactions: '.delve-cablebox-react', infoPanel: '.delve-cablebox-info-panel', miniGuide: '.delve-cablebox-mini',
      reminderChoice: '.delve-cablebox-reminder', reminderNotice: '.delve-cablebox-reminder', deleteList: '.delve-cablebox-reminder', factoryReset: '.delve-cablebox-reminder', nameList: '.delve-cablebox-name' };
    const HIGHLIGHTED = '[class*="--on"]';
    const NOTCH = 50, NOTCH_GAP_MS = 300, CHANNEL_WAIT_MS = 300;
    const PIXELS_PER_UNIT = [1, 33, 500];   // the wheel counts in pixels, lines or pages

    function targetAt(pressed) {
      const box = BOXES[currentScreen()];
      let element = pressed;
      while (element && !element.delveMouse) element = element.parentElement;
      return element && (!box || element.closest(box)) ? element : null;
    }
    const isWatching = screen => screen === 'watching' || screen === 'infoPanel';
    const isHighlighted = element => element.matches(HIGHLIGHTED) || !!element.querySelector(HIGHLIGHTED);

    // Browsers also send mousemove when the page changes under a still mouse.
    let lastX = null, lastY = null;
    function pointAt(event) {
      if (event.clientX === lastX && event.clientY === lastY) return;
      lastX = event.clientX;
      lastY = event.clientY;
      if (miniGuide.isOpen()) miniGuide.keepOpen();
      if (isTypingText() || keybindings.isCapturing()) return;
      const element = targetAt(event.target);
      if (element && element.delveMouse.point && !isHighlighted(element)) element.delveMouse.point();
    }

    function press(pressed, { isTouch = false } = {}) {
      if (!isTouch && waitsForSound()) { turnSoundOn(); return; }
      if (keybindings.isCapturing()) { if (isTouch) goBack(); return; }
      if (isTouch && touchBar.press(pressed)) return;
      cancelChannelInput();
      const screen = currentScreen(), element = targetAt(pressed);
      if (screen === 'watching') { if (!isTouch) openQuickMenu(); }
      else if (element) {
        const { point, press: action, highlightsFirst } = element.delveMouse;
        const onlyHighlights = isTouch && highlightsFirst && !isHighlighted(element);
        if (point) point();
        if (onlyHighlights) return;
        if (typeof action === 'function') action();
        else pressKey(action);
      } else if (BOXES[screen] && screen !== 'reminderNotice' && !pressed.closest(BOXES[screen])) pressKey('Escape');
    }
    // Middle-click: the banner or the information panel while watching, or the information of a program or channel in the guides.
    function openInfo(event) {
      const screen = currentScreen(), element = targetAt(event.target);
      if (isWatching(screen)) { cancelChannelInput(); pressInfo(); return; }
      if ((screen !== 'guide' && screen !== 'miniGuide') || !element || !element.delveMouse.point) return;
      cancelChannelInput();
      element.delveMouse.point();
      pressKey('Info');
    }
    function goBack() {
      if (keybindings.isCapturing()) keybindings.capture({ key: 'Escape' });
      else if (currentScreen() !== 'watching') pressKey('Escape');
      else { cancelChannelInput(); hideBanner(); }
    }

    let turned = 0, turnedAt = 0, wasSideways = false, channelChangedAt = 0;
    function turnWheel(event) {
      if (event.ctrlKey || event.altKey || event.metaKey || keybindings.isCapturing()) return;
      const now = Date.now(), isSideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      const distance = (isSideways ? event.deltaX : event.deltaY) * (PIXELS_PER_UNIT[event.deltaMode] || 1);
      if (now - turnedAt > NOTCH_GAP_MS || isSideways !== wasSideways || distance * turned < 0) turned = 0;
      turned += distance;
      turnedAt = now;
      wasSideways = isSideways;
      if (Math.abs(turned) < NOTCH) return;
      const direction = Math.sign(turned);
      turned = 0;
      moveBy(direction, isSideways);
    }
    function moveBy(direction, isSideways) {
      const screen = currentScreen();
      const isGuide = screen === 'guide' || screen === 'miniGuide';
      if (['keyList', 'quickMenu', 'reactions', 'reminderChoice', 'reminderNotice', 'deleteList', 'factoryReset', 'nameList'].includes(screen) || (isSideways && !isGuide)) return;
      if (miniGuide.isOpen()) miniGuide.keepOpen();
      if (isWatching(screen)) {
        if (Date.now() - channelChangedAt < CHANNEL_WAIT_MS) return;
        channelChangedAt = Date.now();
        cancelChannelInput();
        changeChannel(-direction);
        return;
      }
      cancelChannelInput();
      if (isSideways) pressKey(direction > 0 ? 'ArrowRight' : 'ArrowLeft');
      else turnPage(direction);
    }

    const touchInput = createCableTouchInput({
      tap: pressed => {
        touchBar.keepShown();
        press(pressed, { isTouch: true });
        turnSoundOn();
        touchBar.refresh();
      },
      swipeSideways: direction => moveBy(direction, true),
    });

    let isWakingClick = false;   // the rest of a click that woke the box is not a press
    function takeEvent(event) {
      if (!event.isTrusted) return;
      const wakes = sleepTimer.takesInput(event);
      const wakesScreenSaver = !wakes && screenSaver.takesInput(event);
      if (event.type === 'pointerdown') isWakingClick = wakes || wakesScreenSaver;
      if (wakes) return;
      if (wakesScreenSaver) {
        event.stopImmediatePropagation();
        return;
      }
      if (touchBar.isOn() && touchInput.take(event, isWakingClick)) {
        event.stopImmediatePropagation();
        return;
      }
      if (event.type === 'mousemove') { if (mouseInput.isOn()) pointAt(event); return; }
      event.stopImmediatePropagation();
      sleepTimer.countAsActivity(event);
      if (!mouseInput.isOn()) { if (event.type === 'click' && !isWakingClick) turnSoundOn(); return; }
      if (event.type === 'contextmenu') event.preventDefault();
      if (event.type === 'mousedown' && event.button <= 2) event.preventDefault();   // no text selection or autoscroll
      if (event.type === 'wheel') turnWheel(event);
      if (isWakingClick) return;
      if (event.type === 'click') turnSoundOn();
      // Not on click: a redraw between press and release would lose it.
      if (event.type === 'mousedown' && event.button === 0) press(event.target);
      if (event.type === 'mousedown' && event.button === 1) openInfo(event);
      if (event.type === 'contextmenu') goBack();
    }
    ['click', 'dblclick', 'auxclick', 'contextmenu', 'mousedown', 'mouseup', 'mousemove', 'pointerdown', 'pointerup', 'touchstart', 'touchend', 'wheel']
      .forEach(type => window.addEventListener(type, takeEvent, true));
    return { goBack };
  }
