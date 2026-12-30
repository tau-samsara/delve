  // ---------------------------------------------------------------------------
  // The Skin, Palette and Mode chosen in the Delve menu, in the site's TV mode (?tv). The site sizes TV mode in --u (1/540 of
  // the window's height), so Minimalist's pixel sizes are set again here in --u. Classic keeps the site's sizes. 034-tv-mode.js calls this and returns before this file runs: hoisted functions only.
  // ---------------------------------------------------------------------------
  function startTvModeSkin() {
    const minimal = settings.skin === 'minimal';
    const style = document.createElement('style');
    const looks = Object.values(PALETTE_LOOKS[settings.palette]).filter(look => look !== 'site');
    style.textContent = looks.map(buildPaletteCss).join('\n') + (minimal ? MINIMAL_CSS + tvModeSkinCss() : tvModeClassicCss());
    root.appendChild(style);

    // The site's CRT TV setting is a 640x480 screen for real CRTs, with its own type; it keeps the site's look.
    function showLook() {
      if (root.classList.contains('crt')) {
        root.removeAttribute('data-delve-skin');
        root.removeAttribute('data-delve-palette');
      } else {
        applySkin();
        applyPalette();
      }
    }
    showLook();
    new MutationObserver(showLook).observe(root, { attributes: true, attributeFilter: ['class'] });
    if (darkScheme) darkScheme.addEventListener('change', showLook);
  }

  // Text the site writes in white, for the light palettes.
  function tvModeClassicCss() {
    return `
@C .grid-row.active .grid-program.current .grid-program-title,
@C :is(.tv-key-help, .tuning-slate-wait-note, .tuning-slate-bar-words, .rewind-tag, .tv-menu-desc, .tv-menu-next-item, .still-watching-text, .sign-off-text, .channel-overlay-title, .dvr-return-live, .menu-key) { color: var(--text); }
/* White over the picture, so it keeps the shadow the light palettes drop. */
@C :is(.channel-switch-num, .dial-display-num) { text-shadow: 3px 3px 0 #000, -1.5px -1.5px 0 #000, 0 -1.5px 0 #000, 1.5px -1.5px 0 #000, 1.5px 0 0 #000, 1.5px 1.5px 0 #000, 0 1.5px 0 #000, -1.5px 1.5px 0 #000, -1.5px 0 0 #000; }
`.replaceAll('@C', 'html.theme-8s.tv[data-delve-palette][data-delve-palette] body');
  }

  function tvModeSkinCss() {
    return `
@M {
  --8s-text-s: calc(var(--u) * 12.5); --8s-small-s: calc(var(--u) * 11); --8s-title-s: calc(var(--u) * 17); --8s-big-s: calc(var(--u) * 21); --8s-label-s: calc(var(--u) * 11);
  --8s-nav-s: calc(var(--u) * 12); --8s-num-s: calc(var(--u) * 13); --8s-rownum-s: calc(var(--u) * 17); --8s-name-s: calc(var(--u) * 17);
}
/* Guide: the site's TV sizes, with every channel, time and program a cell. */
@M .stage--guide .stage-video-col { padding: 0; }
@M .stage { gap: calc(var(--u) * 8); padding-top: calc(var(--u) * 8); }
@M .stage.stage--watch { gap: 0; padding: 0; }
@M .stage--guide .stage-info-col { border: 0; }
@M .stage--guide .guide-info-channel-name { font-size: var(--8s-name-s); }
@M .stage--guide .guide-info-now-title { font-size: var(--8s-big-s); line-height: var(--8s-big-lh); }
@M .stage--guide .guide-info-now-desc { font-size: var(--8s-text-s); line-height: var(--8s-text-lh); }
@M .stage--guide :is(.guide-info-year-badge, .guide-info-channel-num, .player-viewers, .player-viewers *, .player-live) { font-size: var(--8s-text-s); }
@M .vcr-progress .vcr-bar { height: calc(var(--u) * 6); }
@M .tv-grid { margin: calc(var(--u) * 16) var(--tv-x) var(--tv-y); }
@M .tv-grid :is(.grid-row, .grid-programs, .grid-time-header) { background: var(--bg-deep); border-color: transparent; box-shadow: none; }
@M .tv-grid .grid-row, @M .tv-grid .grid-time-header { grid-template-columns: calc(var(--u) * 180) 1fr; border: 0; }
@M .tv-grid :is(.grid-channel-info, .grid-time-label-cell, .grid-time-axis, .grid-program) { border: calc(var(--u) * .5) solid transparent !important; background: var(--skin-panel) padding-box; box-shadow: none; }
@M .tv-grid .grid-time-header, @M .tv-grid .grid-time-header > *, @M .tv-grid .grid-axis-track { height: calc(var(--u) * 24); }
@M .tv-grid .grid-time-label-cell { padding: 0 calc(var(--u) * 8); box-sizing: border-box; }
@M .tv-grid :is(.grid-time-channel-label, .grid-time-label) { color: var(--skin-text); font-size: var(--8s-nav-s); font-weight: 600 !important; }
@M .tv-grid .grid-channel-info { gap: calc(var(--u) * 6); padding: 0 calc(var(--u) * 6); }
@M .tv-grid .grid-channel-num { min-width: calc(var(--u) * 26); font-size: var(--8s-rownum-s); line-height: calc(var(--u) * 20); }
@M .tv-grid .grid-channel-logomark { width: calc(var(--u) * 24); height: calc(var(--u) * 24); }
@M .tv-grid :is(.grid-channel-name, .grid-channel-name-text) { height: calc(var(--u) * 16); font-size: calc(var(--u) * 12.5); line-height: calc(var(--u) * 16); }
@M .tv-grid .grid-channel-name .grid-channel-name-text { display: block; width: auto; overflow: hidden; }   /* cut with an ellipsis: the site allows no panning here */
@M .tv-grid :is(.grid-channel-tags, .grid-channel-tags *, .grid-time-viewers, .grid-time-viewers *) { color: var(--text-mid); font-size: calc(var(--u) * 10); line-height: calc(var(--u) * 13); }
@M .tv-grid .grid-program { top: 0; bottom: 0; height: auto; display: flex; flex-direction: column; justify-content: center; padding: 0 calc(var(--u) * 6); }
@M .tv-grid .grid-program.current { background: var(--skin-tint) padding-box !important; }
@M .tv-grid .grid-program .grid-program-title { color: var(--text-mid); font-size: calc(var(--u) * 12.5); line-height: calc(var(--u) * 16); font-weight: 500 !important; }
@M .tv-grid .grid-row .grid-program.current .grid-program-title { color: var(--8s-yellow); font-weight: 600 !important; }
@M .tv-grid :is(.grid-program-duration, .grid-program-duration *, .grid-program-year) { color: var(--text-mid); font-family: var(--8s-text-f); font-size: calc(var(--u) * 10); line-height: calc(var(--u) * 13); letter-spacing: 0; }
@M .tv-grid .grid-program-duration { margin: 0; padding: 0; }
/* The chosen row: its channel is filled with the accent color. */
@M .tv-grid .grid-row:is(.highlighted, .active) { outline: none; }
@M .tv-grid .grid-row:is(.highlighted, .active) .grid-channel-info { background: var(--8s-yellow); }
@M .tv-grid .grid-row:is(.highlighted, .active) .grid-channel-info :is(.grid-channel-num, .grid-channel-name, .grid-channel-name-text, .grid-channel-tags, .grid-channel-tags *) { color: var(--bg-deep); }
/* Watch: the bar over the video, its buttons and MENU. */
@M .stage--watch .stage-video-col::before { background: color-mix(in srgb, var(--skin-panel) 95%, transparent); box-shadow: none; }
@M .stage--watch .stage-player-info { padding: 0; }
@M .stage--watch .player-info-title { font-size: calc(var(--u) * 17); }
@M .stage--watch :is(.player-viewers, .player-viewers *, .player-channel-num) { font-size: var(--8s-text-s); }
@M .stage--watch .vcr-bar { height: auto; background: var(--skin-track); }
@M .stage--watch .cc-panel.cc-panel { padding: calc(var(--u) * 8); }
@M .stage--watch .cc-panel :is(.popup-toggle-btn, .bbtn), @M .stage--watch .stage-dvr-bar .bbtn { font-size: var(--8s-nav-s); }
@M .stage--watch .cc-panel .cc-panel-head { font-size: var(--8s-nav-s); }
@M .stage--watch .vcr-bar .reaction-heat { height: calc(var(--u) * 3); margin: 0 0 calc(var(--u) * 2); }
@M .stage--watch .stage-dvr-bar > * { padding-left: 0; padding-right: 0; }
@M .stage--watch .stage-dvr-bar > .bbtn { padding: 0 calc(var(--u) * 10); }
@M [data-remote-ring]:is(:focus, :focus-visible) { outline: calc(var(--u) * 2) solid var(--skin-text); outline-offset: calc(var(--u) * 2); }
@M .stage--watch :is(.tv-menu-desc, .tv-menu-next-item) { color: var(--skin-text); }
@M :is(.leave-card, .still-watching-card, .sign-off-card) { background: var(--skin-panel); }
/* Text the site writes in white, or straight over the picture. */
@M :is(.tv-key-help, .tuning-slate-wait-note) { color: var(--skin-text); }
@M .channel-switch-num { margin: 0; padding: calc(var(--u) * 4) calc(var(--u) * 8); background: var(--skin-panel); font-weight: 600 !important; }
`.replaceAll('@M', 'html.theme-8s.tv[data-delve-skin="minimal"][data-delve-skin]');
  }

