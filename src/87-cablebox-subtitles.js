  // ---------------------------------------------------------------------------
  // Cable box subtitles: the site's own, drawn like closed captions (white typewriter text on black) over the full picture,
  // above the banner, mini-guide, scrub bar or volume. The Subtitles key (C) and Cable Box Setup turn them on and off.
  // On or off and the size are the site's own settings.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableSubtitles({ showStatus }) {
    const REFRESH_MS = 250;
    const ON_KEY = 'spelunkr-subtitles', SIZE_KEY = 'spelunkr-caption-size';   // the site's
    const SITE_BUTTON = '#stage-key-cc', SITE_PANEL = '#stage-key-cc-panel';
    const SIZES = [['s', 'Small'], ['m', 'Medium'], ['l', 'Large'], ['xl', 'Extra Large']];
    const SUBTITLES_CSS = `
html.delve-cablebox-subtitles:not(.delve-cablebox-guide-open, .delve-cablebox-main-open, .delve-cablebox-program-open, .delve-cablebox-airtimes-open, .delve-cablebox-list-open) :is(.stage-video-wrap, .stage-pic) > .subtitles {
  visibility: visible !important;
}
html.delve-cablebox :is(.stage-video-wrap, .stage-pic) > .subtitles { left: 6%; right: 6%; bottom: calc(var(--cb-subtitles-lift, 0px) + var(--cb-u) * 6) !important; }
html.delve-cablebox :is(.stage-video-wrap, .stage-pic) > .subtitles > .subtitle-line {
  display: inline; padding: 0.08em 0.5em; background: #000; text-shadow: none;
  font: bold calc(var(--cb-u) * var(--cb-subtitles-size)) / 1.3 "Courier New", Courier, monospace !important; letter-spacing: normal;
}
html.delve-cablebox-subtitles .stage-video-wrap[data-subtitles] .popup-bubble { bottom: calc(var(--cb-bars-height, 0px) + var(--cb-u) * 26) !important; }   /* clear of the subtitles */
html[data-delve-subtitles="s"] { --cb-subtitles-size: 3.6; }
html[data-delve-subtitles="m"] { --cb-subtitles-size: 4.6; }
html[data-delve-subtitles="l"] { --cb-subtitles-size: 5.8; }
html[data-delve-subtitles="xl"] { --cb-subtitles-size: 7.2; }
`;
    const style = document.createElement('style');
    style.textContent = SUBTITLES_CSS;
    root.appendChild(style);

    function siteSetting(name) {
      try { return localStorage.getItem(name); } catch (e) { return null; }
    }
    function keepOnSite(name, value) {
      try { localStorage.setItem(name, value); } catch (e) { /* storage blocked: until the reload */ }
    }
    let isOn = siteSetting(ON_KEY) !== 'off';
    let size = SIZES.some(([key]) => key === siteSetting(SIZE_KEY)) ? siteSetting(SIZE_KEY) : 'm';

    // The site reads its setting once, when it starts. If that was off, its CC button, there only for a subtitled program, has to be pressed.
    let offOnSite = !isOn, isPressing = false;
    async function pressSiteButton() {
      const button = document.querySelector(SITE_BUTTON);
      if (!button) return;
      isPressing = true;
      if (!document.querySelector(SITE_PANEL)) button.click();
      const sizeButton = await cableElementAppears(SITE_PANEL + ' [data-size="' + size + '"]');
      if (sizeButton) sizeButton.click();
      else console.warn('[delve] ' + SITE_PANEL + ' not found; Cable box subtitles show after a reload');
      if (document.querySelector(SITE_PANEL)) button.click();
      offOnSite = false;
      isPressing = false;
      if (!isOn) keepOnSite(ON_KEY, 'off');   // turned off meanwhile
    }
    function refresh() {
      if (isOn && offOnSite && !isPressing) pressSiteButton();
    }

    function liftAboveBars() {
      const wrap = document.querySelector('.stage-video-wrap');
      if (wrap && wrap.querySelector('.subtitles')) root.style.setProperty('--cb-subtitles-lift',
        cableCoveredHeight(wrap, '.delve-cablebox-banner, .delve-cablebox-mini, .delve-cablebox-scrub, .delve-cablebox-volume:not(.delve-cablebox-volume--muted)') + 'px');
    }
    let liftTimer = 0;
    function apply() {
      root.classList.toggle('delve-cablebox-subtitles', isOn);
      root.dataset.delveSubtitles = size;
      clearInterval(liftTimer);
      if (isOn) liftTimer = setInterval(liftAboveBars, REFRESH_MS);
      refresh();
    }
    apply();

    function turn(on) {
      isOn = on;
      keepOnSite(ON_KEY, isOn ? 'on' : 'off');
      apply();
    }
    return {
      refresh,
      pressKey: () => {
        turn(!isOn);
        showStatus(isOn ? 'CC ON' : 'CC OFF');
      },
      settings: [{
        name: 'Subtitles', about: 'Show subtitles for programs that have them, and choose their size.',
        choices: ['Off', ...SIZES.map(([, name]) => name)],
        get chosen() { return isOn ? SIZES.findIndex(([key]) => key === size) + 1 : 0; },
        change: index => {
          if (index > 0) {
            size = SIZES[index - 1][0];
            keepOnSite(SIZE_KEY, size);
          }
          turn(index > 0);
        },
      }],
    };
  }
