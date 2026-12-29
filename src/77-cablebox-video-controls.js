  // ---------------------------------------------------------------------------
  // Cable box video controls while watching: pause, skip 15 seconds back or forward (and keep skipping while the key is
  // held), go to the program's start, go to live. A scrub bar shows the program, what has aired (green), what is
  // loaded (lighter) and the play head, with a tab centered under it. It presses the site's own (hidden) controls.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableVideoControls({ hideBanner, isBlocked }) {
    const SHOW_MS = 3000, REFRESH_MS = 250, ICON_MS = 1000;
    const HOLD_DELAY_MS = 500, HOLD_SKIP_MS = 250;
    const EDGE_SECONDS = 1;       // this close to the start counts as there
    const TEXT_LAG_MS = 2000;     // the site's own times trail a skip by about a second
    const SCRUB_CSS = `
.delve-cablebox-scrub {
  --u: var(--cb-u); --row: calc(var(--u) * 6.1); --round: calc(var(--u) * 0.8); --cell: color-mix(in srgb, var(--cb-bar), #000 25%);
  position: fixed; left: calc(var(--cb-left) + var(--cb-text-left)); right: calc(var(--cb-right) + var(--cb-text-left)); bottom: calc(var(--cb-bottom) + var(--u) * 13.7);
  z-index: 2147483646; visibility: visible !important; pointer-events: none;
  color: var(--cb-info-text); font: var(--cb-weight) var(--cb-size-text) / 1 var(--cb-font); white-space: nowrap;
}
/* Any other Cable box screen covers it. */
.delve-cablebox-scrub[hidden], body:has(> [class^="delve-cablebox-"]:not(.delve-cablebox-volume, .delve-cablebox-status, .delve-cablebox-scrub, .delve-cablebox-touch-bar, [hidden])) > .delve-cablebox-scrub { display: none; }
.delve-cablebox-scrub-top { display: flex; align-items: center; justify-content: space-between; gap: calc(var(--u) * 3); height: var(--row); padding: 0 calc(var(--u) * 1.4) 0 calc(var(--u) * 1); background: var(--cell); border-radius: var(--round) var(--round) 0 0; }
.delve-cablebox-scrub-title { min-width: 0; line-height: 1.3; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-scrub-live { flex: none; display: flex; align-items: center; gap: 0.45em; }
.delve-cablebox-scrub-live[hidden] { display: none; }
.delve-cablebox-scrub-light { width: 0.32em; height: 0.32em; background: #ff3030; animation: delve-cablebox-blink 1s steps(1) infinite; }
@keyframes delve-cablebox-blink { 50% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .delve-cablebox-scrub-light { animation: none; } }
.delve-cablebox-scrub-line { display: flex; align-items: center; height: var(--row); background: linear-gradient(var(--cb-info-light), var(--cb-bar)); border-radius: 0 0 var(--round) var(--round); }
.delve-cablebox-scrub-line > span { flex: none; min-width: calc(var(--u) * 16); box-sizing: border-box; padding: 0 calc(var(--u) * 1.5); text-align: center; }
.delve-cablebox-scrub-track { position: relative; flex: 1; height: calc(var(--u) * 4.4); background: color-mix(in srgb, var(--cb-bar), #000 50%); }
.delve-cablebox-scrub-aired { position: absolute; inset: 0 auto 0 0; background: #04602f; }
.delve-cablebox-scrub-loaded { position: absolute; inset: 0 auto; background: rgb(255 255 255 / 0.34); }
.delve-cablebox-scrub-head { position: absolute; top: calc((100% - var(--row)) / 2); height: var(--row); width: 0; }
.delve-cablebox-scrub-head::before { content: ''; position: absolute; inset: 0 auto 0 calc(var(--u) * -0.35); width: calc(var(--u) * 0.7); background: #fff; }
.delve-cablebox-scrub-tab {
  position: absolute; top: 100%; left: 0; transform: translateX(-50%); display: flex; align-items: center; box-sizing: border-box;
  min-width: calc(var(--u) * 26); height: calc(var(--u) * 6.5); padding: 0 calc(var(--u) * 0.9) calc(var(--u) * 0.8) 0;
  background: linear-gradient(var(--cb-bar), var(--cb-info-light)); border-radius: 0 0 var(--round) var(--round);
}
.delve-cablebox-scrub-time { flex: 1; padding: 0 calc(var(--u) * 1.5); text-align: center; }
.delve-cablebox-scrub-state { display: grid; place-items: center; flex: none; width: calc(var(--u) * 10); height: 100%; background: var(--cell); border-radius: 0 0 var(--round) var(--round); }
.delve-cablebox-scrub-state svg { height: calc(var(--u) * 3); fill: #fff; }
`;
    const ICONS = {
      play: 'M6 0l8 5-8 5z', pause: 'M5 0h3.5v10H5zM11.5 0H15v10h-3.5z',
      rewind: 'M10 0v10L2 5zM18 0v10l-8-5z', replay: 'M10.3 1.3A4.3 4.3 0 1 1 6 5.6H7.4A2.9 2.9 0 1 0 10.3 2.7zM10.5 0v4L6.8 2z', forward: 'M2 0l8 5-8 5zM10 0l8 5-8 5z',
    };
    const controlButton = className => document.querySelector('.stage-dvr-bar .' + className);
    const siteVideo = () => document.querySelector('.stage-video');
    const siteStatus = name => !!document.querySelector('.stage-player-header .player-live--' + name);
    const siteText = selector => {
      const element = document.querySelector('.stage-player-info ' + selector);
      return element ? element.textContent.trim() : '';
    };
    const isPlayingProgram = () => {
      const info = document.querySelector('.stage-player-info'), video = siteVideo();
      return !!info && !info.classList.contains('stage-player-info--break') && !!video && video.duration > 0;
    };
    const warned = new Set();
    function warnMissing(selector) {
      if (!warned.has(selector)) console.warn('[delve] ' + selector + ' not found; Cable box video controls unavailable');
      warned.add(selector);
    }

    // What the bar shows. A program can start and end partway through its tape, so its place comes from the site's times.
    let program = null;   // { key, start, length }: seconds in the tape
    let live = null;      // { seconds, at }: where live was in the program, and when
    let lastPress = 0;
    const position = () => Math.max(0, Math.min(program.length, siteVideo().currentTime - program.start));
    const livePosition = () => Math.max(position(), Math.min(program.length, live ? live.seconds + (Date.now() - live.at) / 1000 : 0));
    // The loaded stretches of the program, in its own seconds.
    function loadedStretches() {
      const { buffered } = siteVideo(), stretches = [];
      const inProgram = seconds => Math.max(0, Math.min(program.length, seconds - program.start));
      for (let i = 0; i < buffered.length; i++) {
        const from = inProgram(buffered.start(i)), to = inProgram(buffered.end(i));
        if (to > from) stretches.push({ from, to });
      }
      return stretches;
    }
    // False when the site isn't playing a program.
    function readProgram() {
      if (!isPlayingProgram()) return false;
      const video = siteVideo(), key = location.pathname + '|' + video.getAttribute('src') + '|' + siteText('.player-info-title');
      const isNew = !program || program.key !== key;
      const siteTimesSettled = Date.now() - lastPress > TEXT_LAG_MS;
      const elapsed = cableClockSeconds(siteText('.vcr-elapsed')), remaining = cableClockSeconds(siteText('.vcr-remaining'));
      const known = elapsed !== null && remaining !== null;   // the site shows none while paused at the start
      if (isNew || (siteTimesSettled && known)) {
        const start = known ? video.currentTime - elapsed : 0;
        const measured = { key, start: start > 3 ? start : 0, length: known ? elapsed + remaining : video.duration };
        const isSame = !isNew && Math.abs(measured.start - program.start) < 3 && Math.abs(measured.length - program.length) < 3;
        if (!isSame) program = measured;   // the site's whole seconds would make it jitter
      }
      if (isNew) live = null;
      const behind = document.querySelector('.stage-player-header .player-live--behind');
      if (siteStatus('live')) live = { seconds: position(), at: Date.now() };
      else if (behind && siteTimesSettled) {
        const behindSeconds = cableClockSeconds((behind.textContent.match(/\d+(:\d+)+/) || [''])[0]);
        if (behindSeconds !== null) live = { seconds: position() + behindSeconds, at: Date.now() };
      }
      return true;
    }

    let bar = null, parts, hideTimer = 0, refreshTimer = 0, shownPath = '';
    let skipIcon = '', skipIconTimer = 0;
    function ensureBar() {
      if (bar) return;
      const style = document.createElement('style');
      style.textContent = SCRUB_CSS;
      root.appendChild(style);
      const node = (tag, name, ...children) => {
        const element = document.createElement(tag);
        if (name) element.className = 'delve-cablebox-scrub-' + name;
        element.append(...children);
        return element;
      };
      const SVG = 'http://www.w3.org/2000/svg';
      const icon = document.createElementNS(SVG, 'svg');
      icon.setAttribute('viewBox', '0 0 20 10');
      const shape = icon.appendChild(document.createElementNS(SVG, 'path'));
      parts = { title: node('span', 'title'), live: node('span', 'live', node('span', 'light'), 'Live'), length: node('span'), aired: node('div', 'aired'), loaded: node('div'), time: node('span', 'time'), shape };
      parts.head = node('div', 'head', node('div', 'tab', parts.time, node('span', 'state', icon)));
      bar = node('div', '', node('div', 'top', parts.title, parts.live),
        node('div', 'line', node('span', '', '0:00'), node('div', 'track', parts.aired, parts.loaded, parts.head), parts.length));
      bar.className = 'delve-cablebox-scrub';
      bar.hidden = true;
      document.body.appendChild(bar);
    }
    function render() {
      if (location.pathname !== shownPath || !readProgram()) { hide(); return; }
      const percent = seconds => (program.length ? seconds / program.length * 100 : 0) + '%';
      parts.title.textContent = cableProgramTitle(siteText('.player-info-title'));
      parts.live.hidden = !siteStatus('live');
      parts.length.textContent = cableDuration(program.length);
      parts.aired.style.width = percent(livePosition());
      parts.loaded.replaceChildren(...loadedStretches().map(({ from, to }) => {
        const band = document.createElement('div');
        band.className = 'delve-cablebox-scrub-loaded';
        band.style.left = percent(from);
        band.style.width = percent(to - from);
        return band;
      }));
      parts.head.style.left = percent(position());
      parts.time.textContent = cableDuration(position());
      parts.shape.setAttribute('d', ICONS[skipIcon || (siteVideo().paused ? 'pause' : 'play')]);
    }
    function hide() {
      release();
      clearTimeout(hideTimer);
      clearInterval(refreshTimer);
      if (bar) bar.hidden = true;
    }
    function hideUnlessPaused() {
      if (siteVideo() && siteVideo().paused) hideTimer = setTimeout(hideUnlessPaused, SHOW_MS);
      else hide();
    }
    function show() {
      ensureBar();
      hideBanner();
      shownPath = location.pathname;
      bar.hidden = false;
      clearTimeout(hideTimer);
      clearInterval(refreshTimer);
      hideTimer = setTimeout(hideUnlessPaused, SHOW_MS);
      refreshTimer = setInterval(render, REFRESH_MS);
      render();
    }
    function showSkipIcon(name) {
      skipIcon = name;
      clearTimeout(skipIconTimer);
      skipIconTimer = setTimeout(() => { skipIcon = ''; if (!bar.hidden) render(); }, ICON_MS);
    }

    function press(className) {
      const button = controlButton(className);
      if (!button) return warnMissing('.' + className);
      lastPress = Date.now();
      button.click();
    }
    const canSkip = { rewind: () => position() > EDGE_SECONDS, forward: () => !siteStatus('live') };
    // False once there is nowhere further to go.
    function skip(direction, { isHeld = false } = {}) {
      const possible = canSkip[direction]();
      if (possible) {
        press(direction === 'rewind' ? 'dvr-rw-btn' : 'dvr-ff-btn');
        showSkipIcon(direction === 'rewind' && !isHeld ? 'replay' : direction);
      }
      show();
      return possible;
    }
    // The site has no button for the start; its scrub bar goes where it is pressed.
    function goToStart() {
      const siteBar = document.querySelector('.stage-player-info .vcr-bar--scrubable');
      if (!siteBar) return warnMissing('.vcr-bar--scrubable');
      const { left, top, height } = siteBar.getBoundingClientRect();
      lastPress = Date.now();
      ['mousedown', 'mouseup'].forEach(type => siteBar.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: left, clientY: top + height / 2 })));
      showSkipIcon('rewind');
    }
    function goLive() {
      if (siteStatus('live')) return;
      press('dvr-return-live');
      showSkipIcon('forward');
    }

    let held = null;   // { key, timer, programKey }
    function release() {
      if (held) clearTimeout(held.timer);
      held = null;
    }
    function hold(key, direction) {
      const programKey = program.key;
      const skipAgain = () => {
        if (!readProgram() || program.key !== programKey || !skip(direction, { isHeld: true })) release();
        else if (held) held.timer = setTimeout(skipAgain, HOLD_SKIP_MS);
      };
      held = { key, timer: setTimeout(skipAgain, HOLD_DELAY_MS) };
    }
    // Letting go, any other key, or leaving the window ends the skipping.
    function watchHeldKey(event) {
      if (held && (event.type === 'keyup' || event.key.toLowerCase() !== held.key)) release();
    }
    window.addEventListener('blur', release);
    document.addEventListener('visibilitychange', release);

    const SKIPS = ['rewind', 'forward'];
    const OTHER_ACTIONS = { pause: () => press('dvr-pause-btn'), start: goToStart, live: goLive };
    // True when the action is one of these.
    function key(action, pressedKey, once) {
      if (!SKIPS.includes(action) && !OTHER_ACTIONS[action]) return false;
      if (!once || isBlocked(action) || !readProgram()) return true;
      if (SKIPS.includes(action)) {
        if (skip(action)) hold(pressedKey.toLowerCase(), action);
      } else {
        OTHER_ACTIONS[action]();
        show();
      }
      return true;
    }
    return { key, watchHeldKey };
  }
