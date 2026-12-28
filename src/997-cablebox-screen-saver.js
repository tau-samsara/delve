  // ---------------------------------------------------------------------------
  // Cable box screen saver (Screen Saver Setup): the logo and the time on black, moving about, over a guide or menu screen left
  // alone for the Activation Time. Any key or mouse movement wakes it and does nothing else.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function cableScreenSaverTimes() {
    return Array.from({ length: 15 }, (_, index) => ({ key: index + 1, name: index ? index + 1 + ' Minutes' : '1 Minute' }));
  }
  function startCableScreenSaver({ keptKey, keepSetting, canCover }) {
    const CHECK_MS = 1000, MOVE_MS = 5000, AFTER_WAKING_MS = 500, DEFAULT_MINUTES = 3;
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const SAVER_CSS = `
.delve-cablebox-saver { position: fixed; inset: 0; z-index: 2147483647; visibility: visible !important; background: #000; }
.delve-cablebox-saver[hidden] { display: none; }
.delve-cablebox-saver-logo {
  position: absolute; display: grid; justify-items: center; gap: calc(var(--cb-u) * 1);
  color: #e6e6e6; font: var(--cb-weight) var(--cb-size-hint) / 1.2 var(--cb-font);
}
.delve-cablebox-saver-logo > img { height: calc(var(--cb-u) * 8); image-rendering: pixelated; }
`;
    const offOrOn = [{ key: false, name: 'Off' }, { key: true, name: 'On' }], times = cableScreenSaverTimes();
    let isOn = keptKey('cableBoxScreenSaver', offOrOn, true), minutes = keptKey('cableBoxScreenSaverTime', times, DEFAULT_MINUTES);

    let saver = null, logo = null, time = null, movedAt = 0;
    const isShowing = () => !!saver && !saver.hidden;
    function ensureSaver() {
      if (saver) return;
      const style = document.createElement('style');
      style.textContent = SAVER_CSS;
      root.appendChild(style);
      const picture = document.createElement('img');
      picture.src = LOGO_URL;
      picture.alt = '';
      time = document.createElement('div');
      logo = document.createElement('div');
      logo.className = 'delve-cablebox-saver-logo';
      logo.append(picture, time);
      saver = document.createElement('div');
      saver.className = 'delve-cablebox-saver';
      saver.append(logo);
    }
    // Anywhere the whole logo fits.
    function moveLogo() {
      const across = Math.random() * 100, down = Math.random() * 100;
      logo.style.left = across + '%';
      logo.style.top = down + '%';
      logo.style.transform = 'translate(-' + across + '%, -' + down + '%)';
      movedAt = Date.now();
    }
    function show() {
      ensureSaver();
      moveLogo();
      saver.hidden = false;
      document.body.appendChild(saver);   // over every screen
    }

    let aloneSince = Date.now(), wokeAt = 0, wakingKeyIsDown = false;
    function wake() {
      aloneSince = Date.now();
      if (isShowing()) saver.hidden = true;
    }
    function check() {
      if (!isOn || !canCover()) wake();
      else if (!isShowing() && Date.now() - aloneSince >= minutes * 60000) show();
      if (!isShowing()) return;
      if (Date.now() - movedAt >= MOVE_MS) moveLogo();
      time.textContent = cableTimeNow();
    }
    setInterval(check, CHECK_MS);

    // Browsers also send mousemove when the page changes under a still mouse.
    let mouseX = null, mouseY = null;
    function isStill({ type, clientX, clientY }) {
      if (type !== 'mousemove') return false;
      const hasMoved = mouseX !== null && (clientX !== mouseX || clientY !== mouseY);
      mouseX = clientX;
      mouseY = clientY;
      return !hasMoved;
    }
    // True when the event woke the screen, or belongs to the key press or wheel turn that did.
    function takesInput(event) {
      if (isStill(event)) return false;
      const wakes = isShowing() && event.type !== 'keyup';
      wake();
      if (wakes) {
        wokeAt = Date.now();
        wakingKeyIsDown = event.type === 'keydown';
        return true;
      }
      if (event.type === 'keydown' && !event.repeat) wakingKeyIsDown = false;
      return (event.type === 'keydown' && wakingKeyIsDown) || (event.type === 'wheel' && Date.now() - wokeAt < AFTER_WAKING_MS);
    }

    return {
      takesInput, wake,
      settings: [{
        name: 'Screen Saver', about: 'Turn the screen saver on or off.', choices: offOrOn.map(({ name }) => name),
        get chosen() { return isOn ? 1 : 0; },
        change: index => { isOn = offOrOn[index].key; keepSetting('cableBoxScreenSaver', isOn); },
      }, {
        name: 'Activation Time', about: 'Choose how long a screen stays up before the screen saver starts.', choices: times.map(({ name }) => name),
        get chosen() { return times.findIndex(({ key }) => key === minutes); },
        change: index => { minutes = times[index].key; keepSetting('cableBoxScreenSaverTime', minutes); },
      }],
    };
  }
