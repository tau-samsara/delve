  // ---------------------------------------------------------------------------
  // Cable box (?cablebox): the site's video fills the window and Page Up / Page Down change the channel. Every other key
  // and every click does nothing. Nothing else of Delve runs here.
  // ---------------------------------------------------------------------------
  function startCableBox() {
    const LINEUP_URL = 'https://data.spelunkr.tv/lineup.json';
    const SITE_LAST_CHANNEL_KEY = 'spelunkr-last-channel';
    const SITE_DIAL_DIGITS = 3;   // the site tunes at once when this many digits are typed
    const CURSOR_IDLE_MS = 3000;
    const SCHEDULE_DELAY_MS = 5000;   // the guide's listings load once the channel has had time to start
    const CABLE_BOX_CSS = `
html.delve-cablebox, html.delve-cablebox body { background: #000 !important; overflow: hidden !important; }
/* The look of the banner, guide and popup, sampled from an Xfinity guide; --cb-u is 1% of the height, less when narrower than 4:3. */
html.delve-cablebox {
  --cb-u: min(1vh, 0.75vw);
  --cb-font: Helvetica, Arial, sans-serif; --cb-weight: bold;
  --cb-text: #c8e3ea; --cb-shadow: #000;
  --cb-bar: #13334b; --cb-divider: #03060c; --cb-info-dark: #0b1418; --cb-info-light: #2e6288;
  --cb-program: #033e6e; --cb-channel: #6aaad9; --cb-channel-text: #040e28; --cb-channel-edge: #aad0de;
  --cb-line: #7fb0c4; --cb-highlight: #e1eaa6; --cb-highlight-text: #060801;
  --cb-hints-top: #1a5279; --cb-hints-bottom: #122030;
  --cb-size-name: calc(var(--cb-u) * 8); --cb-size-large: calc(var(--cb-u) * 3.8);
  --cb-size-body: calc(var(--cb-u) * 3.4); --cb-size-hint: calc(var(--cb-u) * 2.8);
  --cb-divider-width: calc(var(--cb-u) * 0.7); --cb-line-width: calc(var(--cb-u) * 0.35);
  --cb-edge-width: calc(var(--cb-u) * 0.55); --cb-tick-width: calc(var(--cb-u) * 0.4);
}
html.delve-cablebox body { visibility: hidden !important; }
html.delve-cablebox .stage-video-wrap {
  visibility: visible !important; position: fixed !important; inset: 0 !important; z-index: 2147483646 !important;
  width: 100vw !important; height: 100vh !important; max-width: none !important; max-height: none !important;
  margin: 0 !important; padding: 0 !important; border: 0 !important; border-radius: 0 !important;
  box-shadow: none !important; transform: none !important; aspect-ratio: auto !important; background: #000 !important;
}
html.delve-cablebox .stage-video-wrap > * { visibility: hidden !important; }
html.delve-cablebox .stage-video-wrap > :is(.stage-video, .bump-renderer, .up-next-card, .stage-sound-prompt) { visibility: visible !important; }
html.delve-cablebox .stage-video-wrap > .stage-video {
  position: absolute !important; inset: 0 !important; width: 100% !important; height: 100% !important;
  object-fit: contain !important; background: #000 !important;
}
html.delve-cablebox .stage-video-wrap.switching > .stage-video { visibility: hidden !important; }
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

    // Start on the site's Watch screen for its last channel; replacing the address adds no history entry, so Back leaves.
    let siteLastChannel = null;
    try { siteLastChannel = localStorage.getItem(SITE_LAST_CHANNEL_KEY); } catch (e) { /* storage blocked */ }
    if (!currentChannelId() && siteLastChannel) {
      history.replaceState(history.state, '', '/' + encodeURIComponent(siteLastChannel) + location.search + location.hash);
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
    const schedule = startCableSchedule(getJSON);
    const banner = startCableBanner(schedule);
    let dialOrder = null;   // [{ id, dial, name, versions, description, color, logomark }] in dial order
    const visibleChannels = () => (dialOrder ? dialOrder.filter(channel => hiddenChannelIds().indexOf(channel.id) === -1) : []);
    const guide = startCableGuide({
      schedule, visibleChannels, currentChannelId, watch: watchChannel,
      showInfo: (channel, program) => programView.open(channel, program),
    });
    const mainMenu = startCableMainMenu();
    const quickMenu = startCableQuickMenu({ openMainMenu: () => mainMenu.open(), openGuide: () => guide.open() });
    const programView = startCableProgramView({ schedule, watch: channel => { guide.close(); watchChannel(channel); } });
    getJSON(LINEUP_URL)
      .then(lineup => {
        dialOrder = lineup.channels
          .filter(channel => channel && typeof channel.id === 'string' && Number.isInteger(channel.dial) && !channel.comingSoon)
          .sort((a, b) => a.dial - b.dial)
          .map(channel => ({
            id: channel.id, dial: channel.dial, name: typeof channel.name === 'string' ? channel.name : '',
            versions: Array.isArray(channel.versions) ? channel.versions : [],
            description: typeof channel.description === 'string' ? channel.description : '',
            color: typeof channel.color === 'string' ? channel.color : '', logomark: channel.logomark || null,
          }));
        setTimeout(() => schedule.load(), SCHEDULE_DELAY_MS);
        if (!dialOrder.length) throw new Error('no channels');
        if (!currentChannelId()) {
          const first = dialOrder.find(channel => hiddenChannelIds().indexOf(channel.id) === -1);
          if (first) location.replace('/' + encodeURIComponent(first.id) + location.search + location.hash);
          return;
        }
        guardHiddenChannel();
        const current = dialOrder.find(channel => channel.id === currentChannelId());
        if (current && hiddenChannelIds().indexOf(current.id) === -1) banner.show(current);
      })
      .catch(() => console.warn('[delve] data.spelunkr.tv lineup.json not loaded; Cable box channel keys unavailable'));

    // The site's own direct dial: typed digits tune that channel.
    function tune(dial) {
      for (const key of String(dial).padStart(SITE_DIAL_DIGITS, '0')) {
        document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      }
    }
    function nextVisibleChannel(direction) {
      if (!dialOrder) return null;
      const hidden = hiddenChannelIds();
      const count = dialOrder.length;
      let index = dialOrder.findIndex(channel => channel.id === currentChannelId());
      if (index === -1) index = direction > 0 ? -1 : 0;
      for (let step = 1; step <= count; step++) {
        const channel = dialOrder[((index + direction * step) % count + count) % count];
        if (hidden.indexOf(channel.id) === -1) return channel;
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
    function watchChannel(channel) {
      if (channel.id !== currentChannelId()) tune(channel.dial);
      banner.show(channel, channel.id !== currentChannelId());
    }

    function showInfo() {
      const current = dialOrder && dialOrder.find(channel => channel.id === currentChannelId());
      if (!current || hiddenChannelIds().indexOf(current.id) !== -1) return;
      turnSoundOn();
      banner.info(current);
    }

    // A hidden channel never plays: it moves on to the next visible one, or stays black when every channel is hidden.
    let watchedVideo = null, movedOffChannel = '';
    function guardHiddenChannel() {
      const video = document.querySelector('.stage-video');
      if (video && video !== watchedVideo) {
        watchedVideo = video;
        new MutationObserver(guardHiddenChannel).observe(video, { attributes: true, attributeFilter: ['src'] });
      }
      const channel = currentChannelId();
      if (hiddenChannelIds().indexOf(channel) === -1) return;
      if (video && video.getAttribute('src')) { video.pause(); video.removeAttribute('src'); video.load(); }
      if (!dialOrder || movedOffChannel === channel) return;
      movedOffChannel = channel;
      changeChannel(1);
    }
    new MutationObserver(() => {
      if (document.querySelector('.stage-video') !== watchedVideo) guardHiddenChannel();
    }).observe(root, { childList: true, subtree: true });

    // The site shows TAP FOR SOUND when the browser blocks sound; the first click or channel key presses it.
    function turnSoundOn() {
      const prompt = document.querySelector('.stage-sound-prompt');
      if (prompt) prompt.click();
    }

    // Capture on window runs before any of the site's listeners; the site sees only the digits Delve types.
    const BROWSER_NAVIGATION_KEYS = ['BrowserBack', 'BrowserForward'];
    function blockKey(event) {
      if (!event.isTrusted) return;
      event.stopImmediatePropagation();
      const browserShortcut = event.ctrlKey || event.altKey || event.metaKey || /^F\d+$/.test(event.key)
        || BROWSER_NAVIGATION_KEYS.indexOf(event.key) !== -1;
      if (browserShortcut) return;
      event.preventDefault();
      if (event.type !== 'keydown') return;
      const once = !event.repeat;
      if (quickMenu.isOpen()) {
        if (once) quickMenu.key(event.key);
        return;
      }
      if (mainMenu.isOpen()) {
        if (once) mainMenu.key(event.key);
        return;
      }
      if (programView.isOpen()) {
        if (once) programView.key(event.key);
        return;
      }
      if (guide.isOpen()) {
        if (once || event.key.startsWith('Arrow') || event.key.startsWith('Page')) guide.key(event.key);
        return;
      }
      if (event.key === 'Tab') {
        if (once) { turnSoundOn(); banner.hide(); quickMenu.open(); }
        return;
      }
      if (event.key === 'g' || event.key === 'G') {
        if (once) { turnSoundOn(); banner.hide(); guide.open(); }
        return;
      }
      if (event.key === 'i' || event.key === 'I') {
        if (!event.repeat) showInfo();
        return;
      }
      if (event.key !== 'PageUp' && event.key !== 'PageDown') return;
      turnSoundOn();
      changeChannel(event.key === 'PageUp' ? 1 : -1);
    }
    ['keydown', 'keypress', 'keyup'].forEach(type => window.addEventListener(type, blockKey, true));

    function blockPointer(event) {
      if (!event.isTrusted) return;
      event.stopImmediatePropagation();
      if (event.type === 'click') turnSoundOn();
    }
    ['click', 'dblclick', 'auxclick', 'contextmenu', 'mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart', 'touchend', 'wheel']
      .forEach(type => window.addEventListener(type, blockPointer, true));

    let cursorTimer = 0;
    function showCursor() {
      root.classList.remove('delve-cablebox-idle');
      clearTimeout(cursorTimer);
      cursorTimer = setTimeout(() => root.classList.add('delve-cablebox-idle'), CURSOR_IDLE_MS);
    }
    window.addEventListener('mousemove', showCursor, true);
    showCursor();
  }
  // The Cable box guide reads /schedule in an unseen frame; Delve stays out of it.
  if (window !== window.top && /[?&]delve-schedule(&|$)/.test(location.search)) return;
  if (/[?&]cablebox(=|&|$)/.test(location.search)) {
    startCableBox();
    return;
  }

