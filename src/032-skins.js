  // ---------------------------------------------------------------------------
  // Skins: the Delve menu's Skin choice sets data-delve-skin on the page root. Minimalist keeps every element of the site's
  // default look (theme-8s) and restyles it for reading: a plain sans-serif, larger text, flat panels with gaps between them
  // and no frames. It takes its colors from the Palette. The accent color as a fill means "main or selected", the tint "on now"
  // or a plain button.
  // The site draws with font, ring and gradient variables, so much of it is a variable block; it must come after the
  // palettes' CSS (same weight, later wins), because they set some of the same variables and gradients.
  // ---------------------------------------------------------------------------
  const MINIMAL_SANS = '"Segoe UI", "Helvetica Neue", Helvetica, Arial, system-ui, sans-serif';
  const FLAT = color => `linear-gradient(${color}, ${color})`;
  const MINIMAL_BUTTONS = `:is(.bbtn, .header-nav-item, .guide-ctrl-btn, .player-ch-btn, .player-mute-btn, .player-fullscreen-btn, .comment-btn, .popup-toggle-btn, .react-toggle,
  .keys-more-btn, .stage-visit-channel-btn, .reaction-btn-inline, .cog-key, .grid-later-key, .gs-guide-key, .page-menu-item, .cc-panel-key, .report-menu-row, .desc-toggle-arrow)`;
  const MINIMAL_MAIN_BUTTONS = `:is(.bbtn-gold, .view-switch-key--on, .sched-key--lit, .dvr-pause-btn, .player-spelunk-btn, .popup-toggle-btn--on, .react-toggle--open, .keys-more-btn--open, .header-nav-item.active,
  .page-menu--open > .page-menu-key, .page-menu-item--here, .skin-switch-opt--on, .tuning-slate-retune, .scard-remind--on, .comment-input-submit, .hp-tunein-btn, .hp-ad-btn, .cast-remote-ch--on, .stage-sound-prompt, .cv-watch)`;
  const MINIMAL_CSS = `
@S {
  --8s-big-f: ${MINIMAL_SANS}; --8s-label-f: ${MINIMAL_SANS}; --8s-name-f: ${MINIMAL_SANS}; --8s-nav-f: ${MINIMAL_SANS}; --8s-num-f: ${MINIMAL_SANS};
  --8s-small-f: ${MINIMAL_SANS}; --8s-text-f: ${MINIMAL_SANS}; --8s-title-f: ${MINIMAL_SANS}; --font-mono: ${MINIMAL_SANS}; --font-sans: ${MINIMAL_SANS};
  --8s-text-s: 13px; --8s-name-s: 13px; --8s-title-s: 16px; --8s-big-s: 18px; --8s-nav-s: 13px; --8s-small-s: 12px; --8s-label-s: 11px; --8s-num-s: 16px; --8s-rownum-s: 16px;
  --8s-nav-tt: none; --8s-nav-ls: 0; --8s-big-ls: 0; --8s-num-ls: 0; --8s-rownum-ls: 0; --8s-small-ls: 0; --8s-text-ls: 0; --8s-title-ls: 0; --8s-label-ls: 0;
  --skin-panel: color-mix(in srgb, var(--bg-panel) 82%, var(--border-color)); --skin-tint: color-mix(in srgb, var(--bg-panel) 45%, var(--border-color));
  --skin-line: color-mix(in srgb, var(--border-color) 70%, var(--bg-panel)); --skin-track: color-mix(in srgb, var(--text-dim) 45%, var(--skin-panel)); --skin-text: var(--8s-soft);
  --8s-ring: inset 0 0 0 1px var(--skin-line); --8s-ring-hero: var(--8s-ring); --8s-ring-thin: var(--8s-ring); --8s-ring-btn: none;
  --8s-ring-out: 0 0 0 1px var(--skin-line); --8s-ring-thin-out: 0 0 0 1px var(--skin-line);
  --8s-box: var(--skin-panel); --8s-head: var(--skin-panel);
  --8s-blue-btn: ${FLAT('var(--skin-tint)')}; --8s-orange-btn: ${FLAT('var(--8s-yellow)')}; --8s-orange: ${FLAT('var(--skin-panel)')}; --8s-fill: ${FLAT('var(--8s-yellow)')};
  --8s-dusk: ${FLAT('var(--bg-deep)')}; --8s-sunset: ${FLAT('var(--bg-deep)')}; --8s-rows: ${FLAT('var(--bg-deep)')};
  --8s-ws-l: none; --8s-ws-m: none; --8s-ws-s: none;
}
@S:is([data-delve-palette$="light"], [data-delve-palette="coastal"]) { --skin-panel: var(--bg-panel); --skin-tint: color-mix(in srgb, var(--bg-panel) 50%, var(--border-color)); }
@S:is([data-delve-palette="teal"], [data-delve-palette="coastal-dark"]) { --skin-tint: color-mix(in srgb, var(--bg-panel) 65%, var(--border-color)); }   /* their borders are too bright behind the accent color */
@S * { text-shadow: none !important; font-weight: 400 !important; }
@S *, @S *::before, @S *::after { border-width: 1px !important; }
@S *:not(.player-live-dot) { border-radius: 0; }

/* Buttons: tinted, or the accent color for the main or selected one. */
@M ${MINIMAL_BUTTONS} { background: var(--skin-tint); color: var(--skin-text); border-color: transparent; background-clip: border-box; box-shadow: none; font-weight: 600 !important; }
@M ${MINIMAL_BUTTONS}:hover { background: color-mix(in srgb, var(--skin-tint) 88%, var(--skin-text)); color: var(--skin-text); }
@M ${MINIMAL_MAIN_BUTTONS}${MINIMAL_MAIN_BUTTONS} { background: var(--8s-yellow); color: var(--bg-deep); border-color: transparent; box-shadow: none; font-weight: 600 !important; }
@M ${MINIMAL_MAIN_BUTTONS}${MINIMAL_MAIN_BUTTONS} .key-word { color: inherit; }
@M ${MINIMAL_MAIN_BUTTONS}${MINIMAL_MAIN_BUTTONS}:hover { background: color-mix(in srgb, var(--8s-yellow) 88%, var(--skin-text)); color: var(--bg-deep); }
@M ${MINIMAL_BUTTONS} * { font-weight: inherit !important; }
@M ${MINIMAL_BUTTONS} svg { filter: none; }
@M ${MINIMAL_BUTTONS}:disabled { opacity: .55; }
@media (prefers-reduced-motion: reduce) { @M[data-delve-update] [data-delve-btn] { box-shadow: 0 0 8px 2px var(--8s-yellow); } }   /* the update glow, without its pulse */

/* Top and bottom bars. */
@M .prevue-header-bar, @M .statusbar { background: var(--skin-panel); border: 0; }
@M .prevue-header-bar { box-shadow: inset 0 -1px var(--skin-line); }
@M .statusbar { box-shadow: inset 0 1px var(--skin-line); }
@M .prevue-header-bar .delve-watcher-total { color: var(--skin-text); }
@M .prevue-header-bar::before, @M .prevue-header-bar::after { display: none; }
@M .prevue-header-bar :is(.prevue-header-logo, .prevue-header-logo *) { color: var(--8s-yellow); font-weight: 600 !important; }

/* Guide: channels, times and programs are cells; their clear 1px borders make the 2px gaps between them. */
@M .tv-grid { margin: 15px var(--8s-gutter) 12px calc(var(--8s-gutter) - 1px); background: var(--bg-deep); box-shadow: none; }
@M .tv-grid.tv-grid--tiles :is(.grid-row, .grid-programs, .grid-time-header) { background: var(--bg-deep); border-color: transparent; box-shadow: none; }
@M .tv-grid.tv-grid--tiles :is(.grid-channel-info, .grid-time-label-cell, .grid-time-axis, .grid-program) { border: 1px solid transparent; background: var(--skin-panel) padding-box; box-shadow: none; }
@M .tv-grid.tv-grid--tiles .grid-row { border-bottom: 0; }
@M .tv-grid.tv-grid--tiles .grid-program { top: 0; bottom: 0; }
@media (min-width: 769px) { @M .tv-grid.tv-grid--tiles .grid-row { height: 71px; min-height: 71px; } }   /* two title lines and the details; on phones they fit the site's 54px */
@M .tv-grid :is(.delve-bar, .delve-modebar) { padding-left: 1px; padding-right: 1px; }   /* in line with the cells */
@M .tv-grid :is(.delve-bar, .delve-modebar, .guide-card .scard-acts) { --8s-text-s: 13px; --8s-text-lh: 24px; --8s-text-ls: 0; }   /* button text, which the site's Big guide setting doubles */
@M .tv-grid .delve-tapes-view { --8s-text-s: 13px; --8s-text-lh: 24px; --8s-text-ls: 0; --8s-label-s: 12px; --8s-label-lh: 16px; --8s-label-ls: 0; }   /* the same for the tape rows and their years */
@M .tv-grid.tv-grid--tiles .grid-time-header, @M .tv-grid .grid-time-header > *, @M .tv-grid .grid-axis-track { height: 32px; box-sizing: border-box; }
@M .tv-grid .grid-time-label-cell { align-items: center; padding: 0 12px 0 3px; }
@M .tv-grid .grid-later-keys { align-items: center; gap: 2px; height: 24px; }
@M .tv-grid .grid-later-key { height: 24px; margin: 0; }
@M .tv-grid .grid-axis-tick { top: -1px; height: 32px; margin-left: -2px; padding-left: 10px; transform: none; box-shadow: inset 2px 0 var(--bg-deep); color: var(--skin-text); font-size: 13px; line-height: 32px; font-weight: 600 !important; }
@M .tv-grid.tv-grid--tiles .grid-time-axis { border-right: 0; }
@M .tv-grid .grid-axis-tick:first-child { box-shadow: none; }
@M .tv-grid .grid-axis-tick::before, @M .tv-grid .grid-axis-tick::after { display: none; }
@M .tv-grid.tv-grid--tiles .grid-channel-info { align-items: center; }
@M .tv-grid.tv-grid--tiles .grid-row:hover .grid-channel-info { background: color-mix(in srgb, var(--skin-panel), var(--skin-tint)) padding-box; box-shadow: none; }
@M .tv-grid .grid-channel-num { position: static; align-self: center; height: auto; padding: 0; color: var(--8s-yellow); font-size: 16px; line-height: 20px; font-weight: 600 !important; }
@M .tv-grid .grid-channel-name-wrap { justify-content: center; gap: 0; }
@M .tv-grid :is(.grid-channel-name, .grid-channel-name-text) { height: 17px; color: var(--8s-yellow); font-size: 13px; line-height: 17px; }
@M .tv-grid .grid-channel-name-text { font-weight: 600 !important; }
@M .tv-grid :is(.grid-channel-tags, .grid-channel-tags *, .grid-time-viewers) { color: var(--text-mid); font-size: 12px; line-height: 16px; }
@media (min-width: 769px) {
  @M .tv-grid.tv-grid--tiles .grid-channel-info { gap: 8px; padding: 0 4px; }
  @M .tv-grid .grid-channel-num { font-size: 22px; line-height: 28px; }
  @M .tv-grid .grid-channel-logomark { width: 44px; height: 44px; }
  @M .tv-grid .grid-channel-name-wrap { flex: 1 1 0; container-type: inline-size; }
  @M .tv-grid :is(.grid-channel-name, .grid-channel-name-text) { height: 22px; font-size: 17px; display: block; overflow: hidden; line-height: 22px; white-space: nowrap; text-overflow: ellipsis; }
}
@media (min-width: 1101px) {   /* a wider channel column than the site's 300px, for names that can be read from a distance */
  @M .tv-grid.tv-grid--tiles :is(.grid-row, .grid-time-header) { grid-template-columns: 360px 1fr; }
  @M .tv-grid .grid-channel-num { font-size: 26px; line-height: 32px; }
  @M .tv-grid .grid-channel-logomark { width: 52px; height: 52px; }
  @M .tv-grid :is(.grid-channel-name, .grid-channel-name-text) { height: 26px; font-size: 20px; line-height: 26px; }
}
@media (min-width: 769px) and (prefers-reduced-motion: no-preference) {   /* a name longer than its line pans to its end and back; one that fits moves 0px */
  @M .tv-grid .grid-channel-name .grid-channel-name-text { display: inline-block; width: max-content; overflow: visible; animation: delve-name-pan 8s ease-in-out infinite; }
}
@keyframes delve-name-pan { 0%, 20% { transform: none; } 50%, 70% { transform: translateX(min(0px, 100cqi - 100%)); } 100% { transform: none; } }
@M .tv-grid.tv-grid--tiles .grid-program { display: flex; flex-direction: column; justify-content: center; padding: 0 9px; }
@M .tv-grid.tv-grid--tiles .grid-program .grid-program-cut { display: none; }   /* the arrow on programs that started earlier */
@M .tv-grid.tv-grid--tiles .grid-program.current { background: var(--skin-tint) padding-box !important; }   /* !important: the palettes' marathon rule has it */
@M .tv-grid.tv-grid--tiles .grid-row .grid-program:not(.current):hover { background: color-mix(in srgb, var(--skin-panel), var(--skin-tint)) padding-box; }
@M .tv-grid.tv-grid--tiles .grid-program .grid-program-title { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; color: var(--text-mid); font-size: 13px; line-height: 17px; white-space: normal; text-overflow: ellipsis; font-weight: 500 !important; }
@media (min-width: 1101px) { @M .tv-grid.tv-grid--tiles .grid-program .grid-program-title { font-size: 18px; line-height: 24px; } }   /* two lines and the details fill the 71px row */
@M .tv-grid .grid-row .grid-program.current .grid-program-title, @M .tv-grid.tv-grid--tiles .grid-row .grid-program.current .grid-program-title { color: var(--8s-yellow); font-weight: 600 !important; }
@M .tv-grid.tv-grid--tiles :is(.grid-program-duration, .grid-program-duration *) { color: var(--text-mid); font-size: 12px; line-height: 16px; }

/* The program card a program opens in the guide, sized like the guide's titles. */
@media (min-width: 1101px) {
  @M .tv-grid .guide-card .scard-title { font-size: 22px; line-height: 28px; font-weight: 600 !important; }
  @M .tv-grid .guide-card :is(.scard-desc, .scard-shows, .scard-shows *, .scard-notice p) { font-size: 16px; line-height: 23px; }
  @M .tv-grid .guide-card :is(.scard-meta, .scard-meta span, .scard-more, .scard-soon, .scard-aired, .delve-card-links, .delve-card-links a) { font-size: 14px; line-height: 20px; }
  @M .tv-grid .guide-card .scard-meta .scard-num { height: 26px; font-size: 16px; }
  @M .tv-grid .guide-card .scard-acts .scard-soon { font-size: 18px; line-height: 22px; white-space: nowrap; }   /* as tall as the Tune in button it replaces */
}

/* Guide view: the video with its strip, and the info panel. */
@M .stage { gap: 16px; }
@M:not([data-delve-layout]) .stage { padding-top: 16px; }
@M .stage :is(.stage-video-col, .stage-info-col, .stage-player-header) { border: 0; background: var(--skin-panel); box-shadow: none; }
@M .stage .stage-video-col { padding: 0; }
@M .stage--guide .stage-info-col { margin: 0; }
@M .stage--guide .stage-guide-controls { background: var(--skin-panel); }
@M .stage-guide-controls .guide-ctrl-ch { color: var(--skin-text); font-size: 16px; }
@M .stage-guide-controls :is(.guide-ctrl-ch, .guide-ctrl-ch *) { font-weight: 600 !important; }
@M .stage-guide-controls .guide-ctrl-url { color: var(--text-mid); font-size: 12px; }
@M .stage--guide .guide-actions { background: var(--skin-panel); box-shadow: none; }
@M .stage--guide .guide-actions::before, @M .stage--guide .guide-actions::after { display: none; }
@M .stage--guide :is(.guide-info-channel-name, .guide-info-now-label, .guide-info-upcoming-label, .guide-info-upcoming-time) { color: var(--8s-yellow); font-weight: 600 !important; }
@M .stage--guide .guide-info-now-title { color: var(--skin-text); font-size: 20px; line-height: 26px; font-weight: 600 !important; }
@M .stage--guide .guide-info-description { color: var(--text-mid); font-size: 13px; line-height: 20px; }
@M .stage--guide .guide-info-now-desc { color: var(--text-mid); font-size: 13px; }
@M .stage--guide :is(.guide-info-year-badge, .guide-info-channel-num, .guide-info-rewind-badge, .player-viewers, .player-viewers *) { color: var(--text-mid); font-size: 12px; }
@M .stage--guide .guide-info-upcoming-title { font-weight: 500 !important; }

/* Watch view. */
@M .stage.stage--watch { gap: 0; }
@M .app--watch:not(.app--channel) .stage--watch .stage-video-col { flex-basis: 100%; }   /* the site's ring-width basis (1372px) leaves the video narrower than the guide */
@M .stage--watch :is(.stage-keys > *, .stage-visit-channel) { padding-left: 12px; padding-right: 12px; }
@M .stage--watch .stage-player-info { padding-left: 18px; padding-right: 18px; border-top-color: var(--skin-line); }
@M .stage--watch .player-channel-num { color: var(--skin-text); font-size: 16px; font-weight: 600 !important; }
@M .stage--watch :is(.player-channel-name, .player-upcoming-label, .player-upcoming-time) { color: var(--8s-yellow); font-weight: 600 !important; }
@M .stage--watch :is(.player-now-playing, .player-info-desc) { color: var(--text-mid); }
@M .stage--watch :is(.player-viewers, .player-viewers *, .player-rewind-badge, .ia-source-tag, .film-credits, .report-key) { color: var(--text-mid); font-size: 12px; }
@M .stage--watch .player-info-title { color: var(--skin-text); font-size: 20px; font-weight: 600 !important; }
@M .stage--watch .player-upcoming-title { color: var(--skin-text); font-weight: 500 !important; }
@M .stage--watch .player-info-title-row > .donate-link { border: 0; background: none; box-shadow: none; color: var(--8s-yellow); font-weight: 600 !important; }

/* Progress bar, sliders, comment markers and the reactions strip. */
@M .vcr-progress .vcr-bar { height: 8px; min-height: 0; border: 0; background: var(--skin-track); box-shadow: none; }
@M .vcr-progress .vcr-bar-fill { top: 0; height: 100%; background: var(--8s-yellow); }
@M .vcr-progress .vcr-bar-thumb { background: var(--skin-text); box-shadow: none; }
@M .player-volume-slider { height: 8px; border: 0; background: linear-gradient(to right, var(--8s-yellow) var(--volume-pct, 50%), var(--skin-track) var(--volume-pct, 50%)); box-shadow: none; }
@M .stage--watch .vcr-progress { padding-top: 32px; }
@M .comment-marker-tick { width: 3px; height: 12px; background: var(--skin-text); box-shadow: none; }
@M .comment-marker-sc--future .comment-marker-tick { background: var(--text-dim); opacity: .55; }
@M .comment-marker-sc:not(.comment-marker-sc--future):is(:hover, .comment-marker-sc--active) .comment-marker-tick { background: var(--8s-yellow); }
@M .comment-marker-count { top: -17px; min-width: 16px; height: 16px; background: var(--skin-text); color: var(--bg-deep); font-size: 11px; line-height: 16px; font-weight: 600 !important; }
@M .vcr-bar .comment-seek-tick { width: 2px; background: var(--skin-panel); opacity: 1; }
@M .vcr-bar .reaction-heat { height: 4px; margin-top: 3px; border: 0; background: color-mix(in srgb, var(--skin-track) 55%, var(--skin-panel)); }

/* Profile page: a row lies on the page background, so its plain buttons stand out. */
@M body .profile-row { background: var(--bg-deep); }
/* Channel view: the panel's cards and schedule rows lie on the page background. */
@M:not([data-delve-layout]) .app--channel .screen-row--channel { padding-top: 16px; }
@M:not([data-delve-layout]) .app--channel .stage--watch { padding-top: 0; }
@M .cv-panel { --cv-gap: 16px; }
@M .cv-panel .cv-box { padding: 0; border: 0; background: none; box-shadow: none; }
@M .cv-panel .cv-hero { padding: 12px; border: 0; background: var(--skin-panel); box-shadow: none; }
@M .cv-panel .cv-title { color: var(--8s-yellow); font-weight: 600 !important; }
@M .cv-panel :is(.cv-tags, .cv-tags *, .gs-meta, .gs-meta *) { color: var(--text-mid); font-size: 12px; }
@M .cv-panel .cv-desc { color: var(--text-mid); font-size: 13px; line-height: 20px; }
@M .cv-panel :is(.gs, .gs-heading, .gs-day, .gs-rows, .gs-cell) { border: 0; background: none; box-shadow: none; }
@M .cv-panel :is(.gs-heading, .gs-day) { padding-left: 0; color: var(--8s-yellow); font-weight: 600 !important; }
@M .cv-panel .gs-row { margin-bottom: 2px; border: 0; outline: 0; background: var(--skin-panel); }
@M .cv-panel .gs-row--now { background: var(--skin-tint); }
@M .cv-panel .gs-row--now::before, @M .cv-panel .gs-row--now::after { display: none; }
@M .cv-panel .gs-cell { padding-right: 12px; }
@M .cv-panel .gs-time { color: var(--8s-yellow); font-weight: 600 !important; }
@M .cv-panel .gs-title { color: var(--skin-text); font-weight: 500 !important; }
@M .cv-panel .gs-row--now .gs-title { color: var(--8s-yellow); font-weight: 600 !important; }
@M .cv-panel .gs-progress { height: 6px; border: 0; background: var(--skin-track); box-shadow: none; }
@M .cv-panel .gs-progress-fill { height: 100%; background: var(--8s-yellow); }
@M .cv-panel .gs-guide-key { margin-left: 0; }

/* The player's popups: Audio, Picture and the site's own. */
@M .page-menu .page-menu-list { border-color: transparent; background: var(--skin-panel); box-shadow: 0 0 0 1px var(--skin-line), 0 8px 24px rgb(0 0 0 / .4); }
@M .reaction-bar-inline { background: var(--skin-panel); box-shadow: 0 0 0 1px var(--skin-line), 0 8px 24px rgb(0 0 0 / .4); }
@M .cog-tick .cog-tick-box { background: var(--bg-deep); }
/* The site's small player, docked at the top while the guide is scrolled. */
@M .watch-dock :is(.wd-info, .wd-live, .wd-title, .wd-elapsed, .wd-left, .wd-next span) { color: var(--skin-text); }
@M .watch-dock .wd-ch b { color: var(--text-mid); }
@M .watch-dock :is(.wd-name, .wd-next strong, .wd-next time) { color: var(--8s-yellow); }
@M .watch-dock :is(.wd-name, .wd-title, .wd-next strong, .wd-next time) { font-weight: 600 !important; }
@M .watch-dock .wd-bar i { border: 0; background: var(--skin-track); box-shadow: none; }
@M .watch-dock .wd-bar u { background: var(--8s-yellow); box-shadow: none; }

@M .cc-panel.cc-panel { padding: 12px; background: var(--skin-panel); box-shadow: 0 0 0 1px var(--skin-line), 0 8px 24px rgb(0 0 0 / .4); }
@M .cc-panel :is(.popup-toggle-btn, .bbtn) { font-size: 13px; }
@M .cc-panel .cc-panel-head { align-items: center; color: var(--skin-text); font-size: 13px; font-weight: 500 !important; }
@M .cc-panel .cc-panel-head .popup-toggle-btn { min-width: 44px; min-height: 28px; height: 28px; }
@M .cc-panel .delve-group-head { font-size: 13px; font-weight: 600 !important; }

/* Delve's windows. */
@M :is(.delve-menu, .delve-programs) { --menu-panel: var(--skin-panel); --menu-deep: var(--bg-deep); --menu-line: var(--skin-line); padding: 0; background: var(--bg-deep); box-shadow: 0 0 0 1px var(--skin-line), 0 16px 48px rgb(0 0 0 / .45); }
@M :is(.delve-menu, .delve-programs) .delve-head { padding: 10px 16px; background: var(--skin-panel); }
@M :is(.delve-menu, .delve-programs) .delve-title { color: var(--8s-yellow); font-size: 20px; font-weight: 600 !important; }
@M .delve-menu .delve-head { box-shadow: inset 0 -1px var(--skin-line); }
@M .delve-menu .delve-menu-nav { padding: 12px 8px; background: var(--skin-panel); }
@M .delve-menu .delve-menu-nav > * { font-size: 15px; font-weight: 500 !important; }
@M .delve-menu .delve-news-side { background: var(--skin-panel); }
@M .delve-menu :is(.delve-menu-section h3, .delve-news-changes h4) { color: var(--8s-yellow); font-size: 13px; letter-spacing: 0; font-weight: 600 !important; }
@M .delve-menu .delve-news-changes h3 { font-size: 20px; font-weight: 600 !important; }
@M .delve-menu .delve-news-text { font-size: 15px; }
@M .delve-menu .delve-menu-note { font-size: 13px; line-height: 18px; }
@M .delve-menu .delve-seg button { font-size: 15px; }
@M .delve-menu :is(.delve-menu-feature, .delve-menu-card) { background: var(--skin-panel); box-shadow: none; }
@M .delve-menu .delve-menu-feature-name { color: var(--skin-text); font-size: 15px; font-weight: 600 !important; }
@M .delve-menu .delve-menu-switch { background: var(--skin-track); box-shadow: none; }
@M .delve-menu .delve-menu-switch::before { background: var(--skin-panel); }
@M .delve-menu [aria-pressed="true"] > .delve-menu-switch { background: var(--8s-yellow); }
@M .delve-menu :is(.delve-menu-nav > [aria-selected="true"], .delve-menu-card[aria-pressed="true"]) { background: var(--8s-yellow); color: var(--bg-deep); box-shadow: none; font-weight: 600 !important; }
@M .delve-menu .delve-menu-nav > [aria-selected="true"] * { color: inherit; font-weight: inherit !important; }
@M .delve-menu .delve-menu-card[aria-pressed="true"] .delve-menu-swatch { box-shadow: 0 0 0 2px var(--bg-deep); }   /* the highlight color would vanish into the card */
@M .delve-menu .delve-menu-card[aria-pressed="true"] .delve-menu-plan i { background: color-mix(in srgb, var(--bg-deep) 45%, var(--8s-yellow)); }
@M .delve-menu .delve-menu-card[aria-pressed="true"] .delve-menu-plan i:first-child { background: var(--bg-deep); }

@M .delve-programs .delve-programs-channel { color: var(--8s-yellow); font-size: 20px; font-weight: 600 !important; }
@M .delve-programs .delve-programs-bar { padding: 4px 16px 12px; background: var(--skin-panel); border-color: var(--skin-line); color: var(--skin-text); font-size: 15px; }
@M .delve-programs .delve-programs-count { font-weight: 600 !important; }
@M .delve-programs .delve-programs-version { color: var(--text-mid); font-size: 13px; }
@M .delve-programs .delve-programs-panels { gap: 16px; padding: 16px; }
@M .delve-programs .delve-programs-body { padding: 0; background: none; }
@M .delve-programs .delve-programs-info { background: var(--skin-panel); }
@M .delve-programs .delve-program { margin-bottom: 2px; background: var(--skin-panel); box-shadow: none; }
@M .delve-programs .delve-program-row { color: var(--skin-text); font-size: 15px; font-weight: 500 !important; }
@M .delve-programs .delve-program-row > :first-child { font-weight: inherit !important; }
@M .delve-programs .delve-program-meta { color: var(--text-mid); font-size: 13px; }
@M .delve-programs .delve-program-row--selected { background: var(--8s-yellow); box-shadow: none; }
@M .delve-programs .delve-program-row--selected, @M .delve-programs .delve-program-row--selected .delve-program-meta { color: var(--bg-deep); }
@M .delve-programs .delve-program-row--selected .delve-program-new { background: var(--bg-deep); color: var(--8s-yellow); }
@M .delve-programs .delve-program-details { font-size: 15px; }
@M .delve-programs .delve-program-heading { color: var(--skin-text); font-size: 20px; font-weight: 600 !important; }

@media (min-width: 769px) {
  @M .stage--guide .stage-guide-controls { box-sizing: border-box; height: 40px; max-height: 40px; padding: 5px 6px; }
}
@media (max-width: 768px) {   /* the site's single column: panels run edge to edge */
  @M .stage { gap: 0; }
  @M:not([data-delve-layout]) .stage { padding-top: 0; }
  @M .stage--guide .stage-info-col { box-shadow: inset 0 1px var(--skin-line); }
  @M .tv-grid { margin: 7px 0 0; }
  @M .tv-grid.tv-grid--tiles .grid-program { padding: 0 6px; }
  @M .tv-grid.tv-grid--tiles .grid-program .grid-program-title { font-size: 12px; line-height: 15px; }
  @M .tv-grid .grid-channel-num { font-size: 14px; line-height: 16px; }
  @M .tv-grid :is(.grid-channel-name, .grid-channel-name-text) { height: auto; font-size: 12px; line-height: 14px; }
  @M .tv-grid :is(.grid-channel-tags, .grid-channel-tags *) { font-size: 10px; line-height: 12px; }
  @M .tv-grid .grid-time-viewers { font-size: 10px; }
  @M .stage--watch .keys-more-btn { padding: 0 2px; font-size: 12px; }
  @M .stage--watch .player-upcoming-item { border-left: 0; }
  @M .app--channel .cv-panel { margin: 8px 0 0; }
  @M .cv-panel :is(.gs-heading, .gs-day) { padding-left: 12px; }
  @M .cv-panel .gs-time { padding-left: 12px; }
  @M:not([data-delve-layout]) .app--channel .screen-row--channel { padding-top: 0; }
  @M .delve-menu .delve-menu-nav { padding: 6px; }
}

/* Wide and Split: 8px between the parts and to the window edge (7px where the guide's cells have a clear border). */
@W .app--guide, @W .app--watch:not(.app--channel) { gap: 0; }
@W .app--guide .stage--guide { gap: 8px; margin: 8px 8px 0; }
@W .app--watch:not(.app--channel) .stage--watch { margin: 8px 8px 0; height: calc(var(--delve-h) - 56px); }
@W .app--guide .tv-grid, @W .app--watch:not(.app--channel) .tv-grid { margin: 7px 8px 0 7px; }
@SP .app--guide, @SP .app--watch:not(.app--channel) { gap: 0; }
@SP .app--guide .stage--guide { gap: 8px; margin: 8px 0 8px 8px; }
@SP .app--guide > .tv-grid, @SP .app--watch:not(.app--channel) > .tv-grid { margin: 7px 8px 7px 7px; }
@SP .app--watch:not(.app--channel) > .screen-row { padding: 8px 0 8px 8px; }
@SPR .app--guide .stage--guide { margin: 8px 8px 8px 0; }
@SPR .app--watch:not(.app--channel) > .screen-row { padding: 8px 8px 8px 0; }
@W .cv-panel, @SP .cv-panel { --cv-gap: 8px; }
`.replaceAll('@SPR', '@M[data-delve-layout="split"][data-delve-side="right"]')
  .replaceAll('@SP', '@M[data-delve-layout="split"]')
  .replaceAll('@W', '@M[data-delve-layout="wide"]')
  .replaceAll('@M', '@S[data-delve-skin]')   // one attribute more, to outrank the site's and the palettes' own rules
  .replaceAll('@S', 'html.theme-8s[data-delve-skin="minimal"]');

  function applySkin() {
    if (settings.skin === 'classic' || keepsSiteLook()) root.removeAttribute('data-delve-skin');
    else root.setAttribute('data-delve-skin', settings.skin);
  }

