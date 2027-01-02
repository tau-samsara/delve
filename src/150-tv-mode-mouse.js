
  // ---------------------------------------------------------------------------
  // Show Mouse: the site's TV mode (?tv) always hides the mouse pointer. When on, it shows while it moves. Its row is in 171.
  // ---------------------------------------------------------------------------
  function startTvModeMouse() {
    const HIDE_AFTER_MS = 3000;
    const POINTER_SHOWN = 'data-delve-tv-mouse';
    let isOn = settings.tvModeShowMouse, hideTimer = 0;

    function keepChoice() {
      settings = Object.assign({}, settings, { tvModeShowMouse: isOn });
      save(settings);
    }

    function showPointer() {
      clearTimeout(hideTimer);
      root.toggleAttribute(POINTER_SHOWN, isOn);
      if (isOn) hideTimer = setTimeout(() => root.removeAttribute(POINTER_SHOWN), HIDE_AFTER_MS);
    }

    const style = document.createElement('style');
    const shown = `html.theme-8s.tv[${POINTER_SHOWN}]`;   // outranks the site's own !important rule
    style.textContent = `
${shown}, ${shown} *, ${shown} *::before, ${shown} *::after { cursor: default !important; }
${shown} :is(a[href], button, button *) { cursor: pointer !important; }
`;
    root.appendChild(style);
    window.addEventListener('mousemove', showPointer, true);
    return {
      isOn: () => isOn,
      toggle() { isOn = !isOn; keepChoice(); showPointer(); },
    };
  }
