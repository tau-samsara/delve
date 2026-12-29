  // ---------------------------------------------------------------------------
  // Cable box gamepad: a controller with the standard button layout works the Cable box like a remote, with the Gamepad Input setting
  // on and the window in front. While it was used last, the key line (97) and the key list (80) name its buttons.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  // Each button's action ids (78) while watching, in the guides and menus, and everywhere; `fixedKey` is a key with no action of its own.
  function cableGamepadButtons() {
    return [
      { label: 'A', index: 0, watching: 'miniGuide', menus: 'select', fixedKey: 'Enter' },
      { label: 'B', index: 1, fixedKey: 'Escape' },
      { label: 'X', index: 2, watching: 'banner', menus: 'info' },
      { label: 'Y', index: 3, watching: 'guide' },
      { label: 'LB', index: 4, watching: 'lastChannel', menus: 'previousPage' },
      { label: 'RB', index: 5, watching: 'pause', menus: 'nextPage' },
      { label: 'LT', index: 6, watching: 'start', menus: 'previousDay' },
      { label: 'RT', index: 7, watching: 'live', menus: 'nextDay' },
      { label: 'View', index: 8, watching: 'nextFavorite', menus: 'favorites' },
      { label: 'Menu', index: 9, everywhere: 'quickMenu' },
      { label: 'LS Click', index: 10, everywhere: 'showKeys' },
      { label: 'RS Click', index: 11, everywhere: 'mute' },
      { label: 'D-pad Up', index: 12, stick: 'left', side: 'up', watching: 'channelUp', menus: 'up' },
      { label: 'D-pad Down', index: 13, stick: 'left', side: 'down', watching: 'channelDown', menus: 'down' },
      { label: 'D-pad Left', index: 14, stick: 'left', side: 'left', watching: 'rewind', menus: 'left' },
      { label: 'D-pad Right', index: 15, stick: 'left', side: 'right', watching: 'forward', menus: 'right' },
      { label: 'RS Up', stick: 'right', side: 'up', everywhere: 'volumeUp' },
      { label: 'RS Down', stick: 'right', side: 'down', everywhere: 'volumeDown' },
    ];
  }
  // The button for an action's id or a { always: label } key; '' when only the keyboard has it.
  function cableGamepadLabel(key) {
    const FIXED_KEYS = { Esc: 'Escape', Enter: 'Enter' };
    const button = cableGamepadButtons().find(({ watching, menus, everywhere, fixedKey }) =>
      (key.always ? !!fixedKey && fixedKey === FIXED_KEYS[key.always] : [watching, menus, everywhere].includes(key)));
    return button ? button.label : '';
  }
  // A key line hint's buttons, the D-pad's kept short.
  function cableGamepadHintLabels(keys) {
    const DIRECTIONS = ['up', 'down', 'left', 'right'];
    if (DIRECTIONS.every(direction => keys.includes(direction))) return ['D-pad'];
    return keys.map(key => cableGamepadLabel(key).replace('D-pad ', ''));
  }
  // The side a stick is pushed to, or ''. A pushed stick lets go nearer the middle, so it can't flicker.
  function cableStickSide(x, y, isPushed) {
    const PUSHED = 0.6, LET_GO = 0.4;
    if (Math.max(Math.abs(x), Math.abs(y)) < (isPushed ? LET_GO : PUSHED)) return '';
    if (Math.abs(x) > Math.abs(y)) return x < 0 ? 'left' : 'right';
    return y < 0 ? 'up' : 'down';
  }
  // press gets each press as 140 uses it, and again while the button is held; wakes is true when a press only woke the screen.
  function startCableGamepad({ keptKey, keepSetting, wakes, press, release, inUseChanged }) {
    const HOLD_DELAY_MS = 450, REPEAT_MS = 100;
    const TRIGGER_PRESSED = 0.5;
    const TRIGGERS = [6, 7];
    const STICK_AXES = { left: [0, 1], right: [2, 3] };
    const buttons = cableGamepadButtons();
    const actions = cableKeyActions();
    let isOn = keptKey('cableBoxGamepad', [{ key: false }, { key: true }]);

    let isInUse = false;
    function setInUse(inUse) {
      if (inUse === isInUse) return;
      isInUse = inUse;
      inUseChanged();
    }
    ['keydown', 'pointerdown'].forEach(type => window.addEventListener(type, event => { if (event.isTrusted) setInUse(false); }, true));

    let warnedLayout = false;
    function connectedPads() {
      const pads = navigator.getGamepads ? [...navigator.getGamepads()].filter(pad => pad && pad.connected) : [];
      const standard = pads.filter(pad => pad.mapping === 'standard');
      if (standard.length < pads.length && !warnedLayout) {
        warnedLayout = true;
        console.warn('[delve] a gamepad without the standard button layout; Gamepad Input unavailable for it');
      }
      return standard;
    }

    let held = [], repeating = null;   // { button, at }
    function isPressed(button, pad) {
      const own = pad.buttons[button.index];
      if (own && (TRIGGERS.includes(button.index) ? own.value > TRIGGER_PRESSED : own.pressed)) return true;
      if (!button.stick) return false;
      const [x, y] = STICK_AXES[button.stick].map(axis => pad.axes[axis] || 0);
      return cableStickSide(x, y, held.some(({ stick }) => stick === button.stick)) === button.side;
    }
    function use(button, once) {
      const menuAction = actions.find(({ id }) => id === button.menus);
      const name = menuAction ? menuAction.as : button.fixedKey || '';
      setInUse(true);
      if (wakes(once)) {
        repeating = null;
        return;
      }
      press({ name, key: name, once, watchingAction: button.watching || '', everywhereAction: button.everywhere || '' });
    }
    function letGo() {
      if (held.length) release();
      held = [];
      repeating = null;
    }
    function readButtons(pads) {
      const isInFront = document.hasFocus(), now = performance.now();
      const pressed = buttons.filter(button => pads.some(pad => isPressed(button, pad)));
      const added = pressed.filter(button => !held.includes(button));
      if (held.some(button => !pressed.includes(button))) release();
      held = pressed;
      if (repeating && (!isInFront || !pressed.includes(repeating.button))) repeating = null;
      if (!isInFront) return;
      for (const button of added) {
        repeating = { button, at: now + HOLD_DELAY_MS };
        use(button, true);
      }
      if (repeating && now >= repeating.at) {
        repeating.at = now + REPEAT_MS;
        use(repeating.button, false);
      }
    }

    let isReading = false;
    function read() {
      const pads = isOn ? connectedPads() : [];
      isReading = pads.length > 0;
      if (!isReading) {
        letGo();
        setInUse(false);
        return;
      }
      requestAnimationFrame(read);   // first, so an error in a press doesn't end the reading
      readButtons(pads);
    }
    function start() {
      if (!isOn || isReading) return;
      isReading = true;
      requestAnimationFrame(read);
    }
    window.addEventListener('gamepadconnected', start);
    start();

    return {
      isInUse: () => isInUse,
      setting: {
        name: 'Gamepad Input', about: 'Control your cable box with a gamepad.', choices: ['Off', 'On'],
        get chosen() { return isOn ? 1 : 0; },
        change: index => { isOn = index === 1; keepSetting('cableBoxGamepad', isOn); start(); },
      },
    };
  }
