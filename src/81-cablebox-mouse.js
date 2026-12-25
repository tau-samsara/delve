  // ---------------------------------------------------------------------------
  // Cable box mouse: pointing highlights, a click selects, a right-click goes back, a middle-click in the guides opens
  // information, and the wheel turns pages or changes the channel. The screens mark what can be clicked with cableMouseTarget.
  // With Mouse Input off (the default) none of that happens and the browser's own mouse works: links, selecting text, its right-click menu.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  // point highlights the element (left out when it has no highlight); press is a menu key or a function.
  function cableMouseTarget(element, { point = null, press = 'Enter' }) {
    element.delveMouse = { point, press };
    return element;
  }
  function startCableMouseInput({ keptKey, keepSetting }) {
    let isOn = keptKey('cableBoxMouse', [{ key: false }, { key: true }]);
    return {
      isOn: () => isOn,
      settings: [{
        name: 'Mouse Input', about: 'Control your cable box with the mouse.', choices: ['Off', 'On'],
        get chosen() { return isOn ? 1 : 0; },
        change: index => { isOn = index === 1; keepSetting('cableBoxMouse', isOn); },
      }],
    };
  }
  function startCableMouse({ mouseInput, sleepTimer, turnSoundOn, currentScreen, pressKey, openQuickMenu, changeChannel, cancelChannelInput, miniGuide, keybindings, titleSearch, turnPage }) {
    // Screens that leave others in view around them: a click outside closes them, except a reminder's notice.
    const BOXES = { keyList: '.delve-cablebox-key-list', quickMenu: '.delve-cablebox-quick', reactions: '.delve-cablebox-react', miniGuide: '.delve-cablebox-mini',
      reminderChoice: '.delve-cablebox-reminder', reminderNotice: '.delve-cablebox-reminder' };
    const HIGHLIGHTED = '[class*="--on"]';
    const NOTCH = 50, NOTCH_GAP_MS = 300, CHANNEL_WAIT_MS = 300;
    const PIXELS_PER_UNIT = [1, 33, 500];   // the wheel counts in pixels, lines or pages

    function targetAt(event) {
      const box = BOXES[currentScreen()];
      let element = event.target;
      while (element && !element.delveMouse) element = element.parentElement;
      return element && (!box || element.closest(box)) ? element : null;
    }
    const isHighlighted = element => element.matches(HIGHLIGHTED) || !!element.querySelector(HIGHLIGHTED);

    // Browsers also send mousemove when the page changes under a still mouse.
    let lastX = null, lastY = null;
    function pointAt(event) {
      if (event.clientX === lastX && event.clientY === lastY) return;
      lastX = event.clientX;
      lastY = event.clientY;
      if (miniGuide.isOpen()) miniGuide.keepOpen();
      const isTypingTitle = currentScreen() === 'titleSearch' && titleSearch.isTyping();
      if (isTypingTitle || keybindings.isCapturing()) return;
      const element = targetAt(event);
      if (element && element.delveMouse.point && !isHighlighted(element)) element.delveMouse.point();
    }

    function press(event) {
      if (document.querySelector('.stage-sound-prompt')) { turnSoundOn(); return; }
      if (keybindings.isCapturing()) return;
      cancelChannelInput();
      const screen = currentScreen(), element = targetAt(event);
      if (screen === 'watching') openQuickMenu();
      else if (element) {
        const { point, press: action } = element.delveMouse;
        if (point) point();
        if (typeof action === 'function') action();
        else pressKey(action);
      } else if (BOXES[screen] && screen !== 'reminderNotice' && !event.target.closest(BOXES[screen])) pressKey('Escape');
    }
    // Middle-click: the information of a program or channel in the guides.
    function openInfo(event) {
      const screen = currentScreen(), element = targetAt(event);
      if ((screen !== 'guide' && screen !== 'miniGuide') || !element || !element.delveMouse.point) return;
      cancelChannelInput();
      element.delveMouse.point();
      pressKey('Info');
    }
    function goBack() {
      if (keybindings.isCapturing()) keybindings.capture({ key: 'Escape' });
      else if (currentScreen() !== 'watching') pressKey('Escape');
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
      if (['keyList', 'quickMenu', 'reactions', 'reminderChoice', 'reminderNotice'].includes(screen) || (isSideways && !isGuide)) return;
      if (miniGuide.isOpen()) miniGuide.keepOpen();
      if (screen === 'watching') {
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

    let isWakingClick = false;   // the rest of a click that woke the box is not a press
    function takeEvent(event) {
      if (!event.isTrusted) return;
      const wakes = sleepTimer.takesInput(event);
      if (event.type === 'pointerdown') isWakingClick = wakes;
      if (wakes) return;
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
      if (event.type === 'mousedown' && event.button === 0) press(event);
      if (event.type === 'mousedown' && event.button === 1) openInfo(event);
      if (event.type === 'contextmenu') goBack();
    }
    ['click', 'dblclick', 'auxclick', 'contextmenu', 'mousedown', 'mouseup', 'mousemove', 'pointerdown', 'pointerup', 'touchstart', 'touchend', 'wheel']
      .forEach(type => window.addEventListener(type, takeEvent, true));
  }
