  // ---------------------------------------------------------------------------
  // Skins: the drawer's Skin drop-down sets data-delve-skin on the page root. Minimalist keeps every element of the site's
  // default look (theme-8s) and restyles it: a plain sans-serif at lighter weight, flat fills, one hairline frame instead of
  // the stepped rings, no text shadows, and the guide's channel logos hidden. It takes its colors from the Color palette.
  // The site draws with font, ring and gradient variables, so most of it is a variable block; it must come after the
  // palettes' CSS (same weight, later wins), because they set some of the same variables and gradients.
  // ---------------------------------------------------------------------------
  const MINIMAL_SANS = '"Segoe UI", "Helvetica Neue", Helvetica, Arial, system-ui, sans-serif';
  const FLAT = color => `linear-gradient(${color}, ${color})`;
  const MINIMAL_CSS = `
@S {
  --8s-big-f: ${MINIMAL_SANS}; --8s-label-f: ${MINIMAL_SANS}; --8s-name-f: ${MINIMAL_SANS}; --8s-nav-f: ${MINIMAL_SANS}; --8s-num-f: ${MINIMAL_SANS};
  --8s-small-f: ${MINIMAL_SANS}; --8s-text-f: ${MINIMAL_SANS}; --8s-title-f: ${MINIMAL_SANS}; --font-mono: ${MINIMAL_SANS}; --font-sans: ${MINIMAL_SANS};
  --8s-text-s: 13px; --8s-name-s: 13px; --8s-title-s: 16px; --8s-big-s: 18px; --8s-nav-s: 13px; --8s-small-s: 10.5px; --8s-label-s: 10px; --8s-num-s: 17px; --8s-rownum-s: 17px;
  --8s-nav-tt: none; --8s-nav-ls: 0; --8s-big-ls: 0; --8s-num-ls: 0; --8s-rownum-ls: 0; --8s-small-ls: 0; --8s-text-ls: 0; --8s-title-ls: 0; --8s-label-ls: .08em;
  --8s-ring: inset 0 0 0 1px var(--border-color); --8s-ring-hero: inset 0 0 0 1px var(--border-color); --8s-ring-thin: inset 0 0 0 1px var(--border-color);
  --8s-ring-out: 0 0 0 1px var(--border-color); --8s-ring-thin-out: 0 0 0 1px var(--border-color); --8s-ring-btn: inset 0 0 0 1px var(--border-color);
  --8s-blue-btn: ${FLAT('var(--bg-panel)')}; --8s-orange-btn: ${FLAT('var(--bg-panel)')}; --8s-orange: ${FLAT('var(--bg-panel)')}; --8s-fill: ${FLAT('var(--8s-yellow)')};
  --8s-dusk: ${FLAT('var(--bg-deep)')}; --8s-sunset: ${FLAT('var(--bg-deep)')}; --8s-rows: ${FLAT('var(--bg-deep)')};
  --8s-ws-l: none; --8s-ws-m: none; --8s-ws-s: none;
}
@S * { text-shadow: none !important; font-weight: 400 !important; }
@S .prevue-header-logo { font-weight: 600 !important; }
/* Every control the site marks with a 2px colored top line gets a 1px frame in the accent color instead. */
@S .bbtn-gold,
@S .bbtn-gold:hover,
@S .view-switch .view-switch-key--on.bbtn,
@S .header-nav-item.active,
@S .header-nav-item.active:hover,
@S .skin-switch-opt--on,
@S .dvr-pause-btn.bbtn,
@S .tuning-slate-retune,
@S .comment-input-submit,
@S .hp-tunein-btn.bbtn,
@S .hp-ad-btn.bbtn,
@S .page-menu--open .page-menu-key.header-nav-item,
@S .page-menu-item.page-menu-item--here,
@S .cast-remote-ch--on,
@S .react-toggle--open,
@S .keys-more-btn--open,
@S .stage-sound-prompt,
@S .about-page .header-nav-item.header-nav-schedule { background: var(--bg-panel); box-shadow: inset 0 0 0 1px var(--8s-yellow) !important; }
@S .view-switch .view-switch-key--on.bbtn, @S .view-switch .view-switch-key--on.bbtn:hover { color: var(--8s-yellow); }   /* the site's dark text expects its gold fill */
@S .popup-toggle-btn:not(.popup-toggle-btn--on), @S .stage-volume-bar--social-hidden .comment-btn, @S .stage-volume-bar--social-hidden .react-toggle, @S .stage-volume-bar--social-hidden .reaction-btn-inline { background: var(--bg-panel); box-shadow: inset 0 0 0 1px var(--border-color); }
@S .grid-channel-logomark { display: none !important; }   /* !important: the site sets display inline */
@S *, @S *::before, @S *::after { border-width: 1px !important; }
/* Cards touch: no gaps, and neighbours overlap by one pixel so two hairlines read as one. Side and top edges line up: the
   guide draws its frame 1px outside its box, so its margins are 1px wider than the stage's padding. */
@S .stage { gap: 0; }
@S .stage-video-col { padding: 0; }
@S .stage--guide .stage-info-col { margin-left: -1px; }
@S .app--channel .stage-video-col { margin-right: -1px; }
@S .app--watch:not(.app--channel) .stage--watch .stage-video-col { flex-basis: 100%; }   /* the site's ring-width basis (1372px) leaves the video narrower than the guide */
@S .tv-grid { margin: 0 calc(var(--8s-gutter) + 1px) 1px; }
/* Wide and Split keep an 8px margin to the window edge (9px for the guide, 1px for its frame) and no gap between cards. */
@W .app--guide, @W .app--watch:not(.app--channel) { gap: 0; }
@W .app--guide .stage--guide { margin: 8px 8px 0; }
@W .app--watch:not(.app--channel) .stage--watch { margin: 8px 8px 0; height: calc(var(--delve-h) - 56px); }
@W .stage--guide .stage-video-col, @W .app--watch:not(.app--channel) .stage--watch .stage-video-col { padding: 0; }
@W .app--guide .tv-grid, @W .app--watch:not(.app--channel) .tv-grid { margin: 0 9px 1px; }
@media (max-width: 768px) {   /* the site's single column: cards stack, so they overlap vertically */
  @S .stage--guide .stage-info-col { margin: -1px 0 0; }
  @S .app--channel .stage-video-col { margin-right: 0; }
  @S .app--channel .cv-panel { margin: -1px 0 0; }
}
@R .stage--guide .stage-info-col { margin: 0 -1px 0 0; }   /* the row is reversed: the overlap is on the side toward the video */
@SP .app--guide, @SP .app--watch:not(.app--channel) { gap: 0; }
@SP .app--guide .stage--guide { gap: 0; margin: 8px 0 8px 8px; }
@SP .stage--guide .stage-video-col, @SP .app--watch:not(.app--channel) .stage--watch .stage-video-col { padding: 0; }
@SP .app--guide .stage--guide .stage-info-col { margin: -1px 0 0; }
@SP .app--guide > .tv-grid, @SP .app--watch:not(.app--channel) > .tv-grid { margin: 9px 9px 9px 0; }
@SP .app--watch:not(.app--channel) > .screen-row { padding: 8px 0 8px 8px; }
@SPR .app--guide .stage--guide { margin: 8px 8px 8px 0; }
@SPR .app--guide > .tv-grid, @SPR .app--watch:not(.app--channel) > .tv-grid { margin: 9px 0 9px 9px; }
@SPR .app--watch:not(.app--channel) > .screen-row { padding: 8px 8px 8px 0; }
`.replaceAll('@R', 'html.theme-8s[data-delve-skin="minimal"][data-delve-side="right"]:not([data-delve-layout="split"])')
  .replaceAll('@SPR', 'html.theme-8s[data-delve-skin="minimal"][data-delve-layout="split"][data-delve-side="right"]')
  .replaceAll('@SP', 'html.theme-8s[data-delve-skin="minimal"][data-delve-layout="split"]')
  .replaceAll('@W', 'html.theme-8s[data-delve-skin="minimal"][data-delve-layout="wide"]')
  .replaceAll('@S', 'html.theme-8s[data-delve-skin="minimal"]');

  let skinWas = 'classic';
  function applySkin() {
    if (settings.skin === 'classic') root.removeAttribute('data-delve-skin');
    else root.setAttribute('data-delve-skin', settings.skin);
    if (settings.skin !== skinWas) wide.sig = '';   // the extended guide measures its text and copies colors when built: rebuild it
    skinWas = settings.skin;
  }

