  // ---------------------------------------------------------------------------
  // Cable box Comments and Reactions (a page of the Setup menu): the site's own comment pop-ups, drawn as Cable box panels, and its
  // floating reactions in the palette's reaction color, over the full picture. They sit above the banner, mini-guide, scrub bar, quick menu or Send Reactions box; comments stack, newest at the bottom. Neither shows while no program is playing (1490).
  // Turning one on also shows it on the site, if it was hidden there.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableCommentsAndReactions({ keptKey, keepSetting }) {
    const REFRESH_MS = 250;
    const HIDDEN_PARTS_KEY = 'spelunkr-hide-parts', POPUPS_KEY = 'spelunkr-popup-comments';   // the site's
    const PARTS_CSS = `
html.delve-cablebox-comments:not(.delve-cablebox-no-program, .delve-cablebox-guide-open, .delve-cablebox-main-open, .delve-cablebox-program-open, .delve-cablebox-airtimes-open, .delve-cablebox-list-open) :is(.stage-video-wrap, .stage-pic) > .popup-comments,
html.delve-cablebox-reactions:not(.delve-cablebox-no-program, .delve-cablebox-guide-open, .delve-cablebox-main-open, .delve-cablebox-program-open, .delve-cablebox-airtimes-open, .delve-cablebox-list-open) :is(.stage-video-wrap, .stage-pic) > .reaction-animator {
  visibility: visible !important;
}
html.delve-cablebox .reaction-animator { bottom: var(--cb-bars-height, 0px); }
html.delve-cablebox .reaction-floater { color: var(--cb-reaction); filter: none; }
html.delve-cablebox .reaction-floater svg { overflow: visible; }
html.delve-cablebox .reaction-floater path { stroke: #000; stroke-width: 3px; stroke-linejoin: round; paint-order: stroke; vector-effect: non-scaling-stroke; }   /* the icons' drawing scales differ */
html.delve-cablebox .popup-comments {
  --u: var(--cb-u);
  display: flex; flex-direction: column; justify-content: flex-end; gap: calc(var(--u) * 1.5);
  box-sizing: border-box; padding: 0 var(--cb-text-left) calc(var(--cb-bars-height, 0px) + var(--u) * 5);
}
html.delve-cablebox .popup-bubble {
  position: static; flex-shrink: 0; box-sizing: border-box; max-width: 42.5%; padding: calc(var(--u) * 1.2) calc(var(--u) * 2.2) calc(var(--u) * 1.4);
  background: linear-gradient(var(--cb-info-light), var(--cb-info-dark)); border: calc(var(--u) * 0.5) solid var(--cb-line); border-radius: 0; box-shadow: none;
  text-align: left; text-shadow: var(--cb-text-shadow); animation: none;
}
html.delve-cablebox .popup-bubble--left { align-self: flex-start; }
html.delve-cablebox .popup-bubble--right { align-self: flex-end; }
html.delve-cablebox .popup-bubble-header { margin: 0; }
html.delve-cablebox :is(.popup-bubble-blip, .popup-bubble-time, .popup-bubble-foot) { display: none; }
html.delve-cablebox :is(.popup-bubble-user, .popup-bubble-text) { color: var(--cb-info-text); font: var(--cb-weight) var(--cb-size-text) / 1.25 var(--cb-font); letter-spacing: normal; }
html.delve-cablebox .popup-bubble-user { color: var(--cb-highlight); }
`;
    const style = document.createElement('style');
    style.textContent = PARTS_CSS;
    root.appendChild(style);

    // The site keeps "comments", "reactions", both or "none", and "off" in the second key when both are hidden.
    function hiddenOnSite() {
      try {
        if (localStorage.getItem(POPUPS_KEY) === 'off') return ['reactions', 'comments'];
        return (localStorage.getItem(HIDDEN_PARTS_KEY) || '').split(',').filter(part => part === 'reactions' || part === 'comments');
      } catch (e) { return []; }
    }
    // The site reads its choice once, when it starts.
    function showFromSiteStart(part) {
      const hidden = hiddenOnSite();
      if (!hidden.includes(part)) return;
      localStorage.setItem(HIDDEN_PARTS_KEY, hidden.filter(other => other !== part).join(',') || 'none');
      localStorage.setItem(POPUPS_KEY, 'on');
    }
    // While it runs: Settings, then the COMMENTS or REACTIONS tick.
    async function pressSiteTick(part) {
      const settingsButton = document.querySelector('#stage-key-cog');
      if (settingsButton && !document.querySelector('#stage-key-cog-panel')) settingsButton.click();
      const tick = settingsButton && await cableElementAppears('#stage-hide-' + part);
      if (tick && tick.getAttribute('aria-checked') === 'false') tick.click();
      if (document.querySelector('#stage-key-cog-panel')) settingsButton.click();
      if (tick) return;
      console.warn('[delve] #stage-hide-' + part + ' not found; Cable box ' + part + ' show after a reload');
      showFromSiteStart(part);
    }
    let lastPress = Promise.resolve();   // one at a time: they share the site's panel

    function liftAboveBars() {
      const wrap = document.querySelector('.popup-comments, .reaction-animator') && document.querySelector('.stage-video-wrap');
      if (!wrap) return;
      root.style.setProperty('--cb-bars-height', cableCoveredHeight(wrap, '.delve-cablebox-banner, .delve-cablebox-mini, .delve-cablebox-scrub, .delve-cablebox-quick, .delve-cablebox-react') + 'px');
    }

    const offOrOn = [{ key: false }, { key: true }];
    const isOn = { comments: keptKey('cableBoxComments', offOrOn), reactions: keptKey('cableBoxReactions', offOrOn) };
    let liftTimer = 0;
    function apply() {
      for (const part in isOn) root.classList.toggle('delve-cablebox-' + part, isOn[part]);
      clearInterval(liftTimer);
      if (isOn.comments || isOn.reactions) liftTimer = setInterval(liftAboveBars, REFRESH_MS);
    }
    apply();
    for (const part in isOn) if (isOn[part]) showFromSiteStart(part);

    const setting = (name, about, part, savedAs) => ({
      name, about, choices: ['Off', 'On'],
      get chosen() { return isOn[part] ? 1 : 0; },
      change: index => {
        isOn[part] = index === 1;
        keepSetting(savedAs, isOn[part]);
        apply();
        if (isOn[part] && hiddenOnSite().includes(part)) lastPress = lastPress.then(() => pressSiteTick(part));
      },
    });
    return {
      settings: [
        setting('Comments', 'Show viewers\' comments over the picture.', 'comments', 'cableBoxComments'),
        setting('Reactions', 'Show viewers\' reactions over the picture.', 'reactions', 'cableBoxReactions'),
      ],
    };
  }
  // The height of whichever of these covers the bottom of the picture.
  function cableCoveredHeight(wrap, bars) {
    const pictureBottom = wrap.getBoundingClientRect().bottom;
    const isAtTop = bar => bar.matches('html.delve-cablebox-top-banner .delve-cablebox-banner');
    const heights = [...document.querySelectorAll('body > :is(' + bars + ')')].filter(bar => !isAtTop(bar))
      .map(bar => bar.getBoundingClientRect()).filter(box => box.height > 0).map(box => pictureBottom - box.top);
    return Math.max(0, ...heights);
  }
