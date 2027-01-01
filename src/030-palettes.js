  // ---------------------------------------------------------------------------
  // Color palettes: Teal, Pink, Dark and Coastal recolor the site's default look (theme-8s). The Delve menu's Palette choice
  // sets data-delve-palette on the page root and every palette rule needs it. Each palette's rules are built when the
  // script loads from PALETTE_TEMPLATE (031) by shifting the site's blues and purples (and, for Pink and Dark, its orange
  // and red) to the palette's hue; `exact` fixes a source color to a chosen result.
  // ---------------------------------------------------------------------------
  const TEAL_RING = ['#1F8F88', '#1C8780', '#1A7E78', '#187670', '#166D68', '#146560', '#125C58', '#0E4A46'];
  const insetRing = (colors, step) => colors.map((color, i) => `inset 0 0 0 ${(i + 1) * step}px ${color}`).join(', ');
  const outerRing = colors => colors.slice().reverse().map((color, i) => `0 0 0 ${i + 1}px ${color}`).join(', ');
  // A light palette's frame: 8 steps from a dark outer edge to the panel's own color, so the frame fades into the panel.
  const fadeToPanel = (edge, panel) => Array.from({ length: 8 }, (_, step) => '#' + [1, 3, 5].map(at => {
    const from = parseInt(edge.slice(at, at + 2), 16), to = parseInt(panel.slice(at, at + 2), 16);
    return Math.round(from + ((to - from) * step) / 7).toString(16).padStart(2, '0');
  }).join(''));
  // Teal's variables are chosen by hand; the other palettes take theirs from the template.
  const TEAL_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #021614; --bg-base: #04201F; --bg-deep: #04201F; --8s-strip: #04201F; --8s-head: #062826; --8s-line: #021210;
  --8s-box: #0B3533; --bg-panel: #0B3533; --border-color: #1F8F88; --border-bold: #1F8F88;
  --8s-blue-1: #8FD8D2; --8s-blue-2: #4FB3AB; --text-dim: #8FC9C4; --text-mid: #C6ECE8; --8s-soft: #E2F7F5; --gold-bg: rgba(79, 179, 171, .16);
  --8s-yellow: #FFB347; --gold: #FFB347; --8s-fill: linear-gradient(180deg, #FFB347, #D98E22);
  --8s-dusk: linear-gradient(180deg, #04201F 0%, #06302E 46%, #0A3F3B 100%);
  --8s-sunset: linear-gradient(180deg, #04201F 0%, #06302E 50%, #0B4A44 100%);
  --8s-rows: repeating-linear-gradient(0deg, #021614 0, #0A3A37 136px, #0A3A37 202px, #021614 338px);
  --8s-blue-btn: linear-gradient(180deg, #0F5A54 0%, #0D524D 60%, #0B4A44 100%);
  --8s-orange: linear-gradient(180deg, #0F5A54 0%, #0D524D 50%, #0B4A44 100%);
  --8s-orange-btn: linear-gradient(180deg, #0F5A54 0%, #0D524D 45%, #0B4A44 100%);
  --8s-ring-btn: inset 0 0 0 1px #7FB5B0, inset 0 0 0 2px #141414;
  --8s-ring: ${insetRing(TEAL_RING, 1)};
  --8s-ring-hero: ${insetRing(TEAL_RING, 2)};
  --8s-ring-out: ${outerRing(TEAL_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 4, 6].map(i => TEAL_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 4, 6].map(i => TEAL_RING[i]))};
}
html.theme-8s@P .sgrid-cell--now { background: rgba(31, 143, 136, .22); }
`;
  // Coastal is light: text the site fixes to white needs the dark text color (body raises the specificity above the site's rules).
  const COASTAL_RULES = `
html.theme-8s@P, html.theme-8s@P body, html.theme-8s@P .about-copy { color: var(--text); }
html.theme-8s@P body :is(.app-box-title, .bbtn-outline, .header-nav-item, .header-signin, .header-user, .prevue-header-clock, .player-channel-num, .view-switch-key, .dvr-rw-btn, .dvr-ff-btn, .vcr-elapsed, .player-upcoming-title, .guide-ctrl-ch, .guide-ctrl-ch-word, .player-live, .player-viewers-num, .guide-info-now-title, .guide-info-upcoming-title, .guide-channel-btn, .grid-program-title, .grid-program.current .grid-program-title, .key-word, .player-spelunk-btn, .guide-watch-btn, .sb-left, .sb-right, .sched-dial-name, .sched-key, .sched-key--lit, .sched-pick-select, .sched-name, .sched-box-title, .sched-box-tag, .ssearch-ttl, .directory-card-desc, .directory-card-now-title, .bbtn-gold) { color: var(--text); }
html.theme-8s@P body .grid-row.highlighted .grid-channel-info :is(.grid-channel-num, .grid-channel-name-text, .grid-channel-viewers) { color: var(--text); }
html.theme-8s@P .tv-grid--tiles.tv-grid--tiles .grid-row:is(.active, .highlighted) .grid-program-title { color: var(--text); }
html.theme-8s@P :is(.bbtn-outline, .bbtn-gold) { color: var(--text); }
html.theme-8s@P .popup-toggle-btn--on { color: var(--text); background: var(--8s-orange-btn); }
html.theme-8s@P .popup-toggle-btn:not(.popup-toggle-btn--on) { color: var(--text-mid); }
html.theme-8s@P body .tvma-tag { color: var(--red); }
html.theme-8s@P body :is(.sgrid-name:not(.sgrid-name--head), .sgrid-cell:not(.sgrid-cell--now) .sgrid-cell-t, .scard, .scard-ch, .scard:not(.scard--now) .scard-title, .audio-overlay-now-playing) { color: var(--text); }
html.theme-8s@P body .sgrid-cell--now .sgrid-cell-t { color: color-mix(in srgb, var(--8s-yellow) 60%, var(--text)); }
html.theme-8s@P body :is(.ssearch mark, .sched-part th, .sgrid-nowflag, .sgrid-later, .scard-chip) { color: var(--8s-box); }
html.theme-8s@P body .wd-info { text-shadow: none; }
html.theme-8s@P body :is(.bump-renderer, .up-next-card) { box-shadow: var(--8s-ring); }
`;
  const DARK_GOLD = [217, 154, 43], DARK_GOLD_DEEP = [176, 122, 24];
  const STORMY_MORNING_RING = ['#345779', '#315171', '#2E4C68', '#2B4660', '#274058', '#243A4F', '#213447', '#1D2E3F'];
  // Stormy Morning (dark), generated from hue 210 and accent hue 38.
  const STORMY_MORNING_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #070A0E; --bg-base: #0C131A; --bg-deep: #0C131A; --8s-strip: #0C131A; --8s-head: #0F171F; --8s-line: #040609; --8s-box: #18232D;
  --bg-panel: #18232D; --border-color: #345779; --border-bold: #345779; --8s-blue-1: #94B8DB; --8s-blue-2: #5485B6; --text-dim: #9FB8D1;
  --text-mid: #C9DCED; --8s-soft: #E2EDF8; --cyan: #A0C8EE; --cyan-bg: rgba(160, 200, 238, .1); --green: #A0C8EE; --8s-accent: #A0C8EE;
  --8s-yellow: #FABA4C; --gold: #FABA4C; --8s-dusk: linear-gradient(180deg, #0C131A 0%, #111A22 46%, #15202B 100%);
  --8s-sunset: linear-gradient(180deg, #0C131A 0%, #111A22 50%, #172430 100%);
  --8s-rows: repeating-linear-gradient(0deg, #070A0E 0, #121C26 136px, #121C26 202px, #070A0E 338px);
  --8s-blue-btn: linear-gradient(180deg, #253E56 0%, #1C2E40 60%, #121F2B 100%);
  --8s-orange: linear-gradient(180deg, #345779 0%, #2B4660 50%, #1D2E3F 100%);
  --8s-orange-btn: linear-gradient(180deg, #253E56 0%, #1C2E40 45%, #121F2B 100%); --8s-ring-btn: inset 0 0 0 1px #8FA6BC, inset 0 0 0 2px #141414;
  --gold-bg: rgba(84, 133, 182, .16); --8s-fill: linear-gradient(180deg, #FABA4C, #EDA01C);
  --8s-ring: ${insetRing(STORMY_MORNING_RING, 1)};
  --8s-ring-hero: ${insetRing(STORMY_MORNING_RING, 2)};
  --8s-ring-out: ${outerRing(STORMY_MORNING_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 4, 6].map(i => STORMY_MORNING_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 4, 6].map(i => STORMY_MORNING_RING[i]))};
}
`;
  const STORMY_MORNING_LIGHT_RING = fadeToPanel('#51718F', '#F0F4F7');
  // Stormy Morning (light), generated from hue 210 and accent hue 38.
  const STORMY_MORNING_LIGHT_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #C3D1DF; --bg-base: #DEE6ED; --bg-deep: #DEE6ED; --8s-strip: #C4CCD4; --8s-head: #C4CCD4; --8s-line: #B9C2CB; --8s-box: #F0F4F7;
  --bg-panel: #F0F4F7; --border-color: #8EA9C2; --border-bold: #8EA9C2; --text: #1E2C38; --8s-blue-1: #2E4D6B; --8s-blue-2: #476785;
  --text-dim: #496179; --text-mid: #2C3F52; --8s-soft: #1E2C38; --cyan: #264D73; --cyan-bg: rgba(38, 77, 115, .12); --green: #264D73; --red: #B12525;
  --8s-accent: #264D73; --8s-yellow: #6C4709; --gold: #6C4709; --8s-dusk: linear-gradient(180deg, #DEE6ED 0%, #E8EDF3 46%, #DCE0E5 100%);
  --8s-sunset: linear-gradient(180deg, #DEE6ED 0%, #E4EBF1 50%, #E7E2DA 100%);
  --8s-rows: repeating-linear-gradient(0deg, #D1DBE6 0, #E8EDF3 136px, #E8EDF3 202px, #D1DBE6 338px);
  --8s-blue-btn: linear-gradient(180deg, #E8EDF3 0%, #D4DEE8 60%, #BDCCDB 100%); --8s-ring-btn: inset 0 0 0 1px #F0F4F7, inset 0 0 0 2px #476785;
  --8s-ws-l: none; --8s-ws-m: none; --8s-ws-s: none; --8s-orange: linear-gradient(180deg, #FAB742 0%, #F4A825 50%, #DE9312 100%);
  --8s-orange-btn: linear-gradient(180deg, #FAB742 0%, #F4A825 45%, #DE9312 100%); --gold-bg: rgba(244, 166, 37, .14);
  --8s-fill: linear-gradient(180deg, #F4A625, #DE9212);
  --8s-ring: ${insetRing(STORMY_MORNING_LIGHT_RING, 1)};
  --8s-ring-hero: ${insetRing(STORMY_MORNING_LIGHT_RING, 2)};
  --8s-ring-out: ${outerRing(STORMY_MORNING_LIGHT_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 5, 7].map(i => STORMY_MORNING_LIGHT_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 5, 7].map(i => STORMY_MORNING_LIGHT_RING[i]))};
}
`;
  const STORMY_MORNING_LIGHT_RULES = `
html.theme-8s@P :is(body, .delve-menu, .delve-changelog-scrim) :is(.hp-stat-label, .hp-tunein-hint, .hp-pitch-line, .hp-directory-link, .hp-about-link, .hp-ad-btn, .grid-channel-rewind, .cv-desc, .keys-more-btn, .gs-title, .gs-guide-key, .tuning-slate-sub, .tuning-dots, .tuning-slate-notice, .prevue-header-logo, .onboarding-body, .onboarding-items li, .comment-popover-text, .popup-bubble-text, .comment-marker-preview) { color: var(--text); }
html.theme-8s@P :is(.delve-menu, .delve-changelog-scrim) :is(.bbtn-outline, .bbtn-gold, .guide-info-now-title) { color: var(--text); }
html.theme-8s@P body .about-copy :is(i, strong, b) { color: var(--text); }
html.theme-8s@P body .sched-steps li b { color: var(--bg-panel); }
html.theme-8s@P .delve-select option, html.theme-8s@P .delve-group-head .desc-toggle-arrow { color: var(--text); }
html.theme-8s@P .reaction-floater { color: #FAB742; }
html.theme-8s@P .reaction-btn-inline { color: #FAB742; }
html.theme-8s@P .reaction-btn-inline svg { filter: drop-shadow(1px 0 0 var(--text)) drop-shadow(-1px 0 0 var(--text)) drop-shadow(0 1px 0 var(--text)) drop-shadow(0 -1px 0 var(--text)); }
`;
  const TEAL_LIGHT_RING = fadeToPanel('#518F8A', '#ECFBFA');
  // Teal (light), generated from hue 175 and accent hue 35.
  const TEAL_LIGHT_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #B4EFEA; --bg-base: #D5F6F3; --bg-deep: #D5F6F3; --8s-strip: #BCDCDA; --8s-head: #BCDCDA; --8s-line: #AED5D2; --8s-box: #ECFBFA;
  --bg-panel: #ECFBFA; --border-color: #8EC2BE; --border-bold: #8EC2BE; --text: #1A302E; --8s-blue-1: #265955; --8s-blue-2: #478580;
  --text-dim: #3F6965; --text-mid: #305A56; --8s-soft: #1E3836; --cyan: #1D5551; --cyan-bg: rgba(29, 85, 81, .12); --green: #1D5551; --red: #B12525;
  --8s-accent: #1D5551; --8s-yellow: #784C0A; --gold: #784C0A; --8s-dusk: linear-gradient(180deg, #D5F6F3 0%, #E2F9F7 46%, #D7EAE9 100%);
  --8s-sunset: linear-gradient(180deg, #D5F6F3 0%, #DDF8F6 50%, #EEE3D3 100%);
  --8s-rows: repeating-linear-gradient(0deg, #C4F2EE 0, #E2F9F7 136px, #E2F9F7 202px, #C4F2EE 338px);
  --8s-blue-btn: linear-gradient(180deg, #E8F3F2 0%, #D4E8E6 60%, #BDDBD9 100%); --8s-ring-btn: inset 0 0 0 1px #ECFBFA, inset 0 0 0 2px #478580;
  --8s-ws-l: none; --8s-ws-m: none; --8s-ws-s: none; --8s-orange: linear-gradient(180deg, #FAAE42 0%, #F49E25 50%, #DE8A12 100%);
  --8s-orange-btn: linear-gradient(180deg, #FAAE42 0%, #F49E25 45%, #DE8A12 100%); --gold-bg: rgba(244, 161, 37, .14);
  --8s-fill: linear-gradient(180deg, #F4A125, #DE8C12);
  --8s-ring: ${insetRing(TEAL_LIGHT_RING, 1)};
  --8s-ring-hero: ${insetRing(TEAL_LIGHT_RING, 2)};
  --8s-ring-out: ${outerRing(TEAL_LIGHT_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 5, 7].map(i => TEAL_LIGHT_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 5, 7].map(i => TEAL_LIGHT_RING[i]))};
}
`;
  const TEAL_LIGHT_RULES = `
html.theme-8s@P :is(body, .delve-menu, .delve-changelog-scrim) :is(.hp-stat-label, .hp-tunein-hint, .hp-pitch-line, .hp-directory-link, .hp-about-link, .hp-ad-btn, .grid-channel-rewind, .cv-desc, .keys-more-btn, .gs-title, .gs-guide-key, .tuning-slate-sub, .tuning-dots, .tuning-slate-notice, .prevue-header-logo, .onboarding-body, .onboarding-items li, .comment-popover-text, .popup-bubble-text, .comment-marker-preview) { color: var(--text); }
html.theme-8s@P :is(.delve-menu, .delve-changelog-scrim) :is(.bbtn-outline, .bbtn-gold, .guide-info-now-title) { color: var(--text); }
html.theme-8s@P body .about-copy :is(i, strong, b) { color: var(--text); }
html.theme-8s@P body .sched-steps li b { color: var(--bg-panel); }
html.theme-8s@P .delve-select option, html.theme-8s@P .delve-group-head .desc-toggle-arrow { color: var(--text); }
html.theme-8s@P .reaction-floater { color: #FAAE42; }
html.theme-8s@P .reaction-btn-inline { color: #FAAE42; }
html.theme-8s@P .reaction-btn-inline svg { filter: drop-shadow(1px 0 0 var(--text)) drop-shadow(-1px 0 0 var(--text)) drop-shadow(0 1px 0 var(--text)) drop-shadow(0 -1px 0 var(--text)); }
`;
  // Pink's plain buttons, dark enough for white text; its other colors come from the template.
  const PINK_VARIABLES = `
html.theme-8s@P { --8s-blue-btn: linear-gradient(180deg, #E00272 0%, #CC0268 60%, #B00259 100%); }
`;
  const PINK_LIGHT_RING = fadeToPanel('#CD1478', '#FFA1D4');
  // Pink (light), generated from hue 328 and accent hue 269.
  const PINK_LIGHT_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #FF5CB4; --bg-base: #FF85C7; --bg-deep: #FF85C7; --8s-strip: #D47DAC; --8s-head: #D47DAC; --8s-line: #E0A3C4; --8s-box: #FFA1D4;
  --bg-panel: #FFA1D4; --border-color: #F65AAF; --border-bold: #F65AAF; --text: #27161F; --8s-blue-1: #2F1423; --8s-blue-2: #854768;
  --text-dim: #4D2E3F; --text-mid: #341C29; --8s-soft: #381E2C; --cyan: #4B1A34; --cyan-bg: rgba(75, 26, 52, .12); --green: #4B1A34; --red: #9B2121;
  --8s-accent: #4B1A34; --8s-yellow: #39096C; --gold: #39096C; --8s-dusk: linear-gradient(180deg, #FF85C7 0%, #FF94CE 46%, #DE9CBF 100%);
  --8s-sunset: linear-gradient(180deg, #FF85C7 0%, #FF8FCB 50%, #BB8EEB 100%);
  --8s-rows: repeating-linear-gradient(0deg, #FF70BD 0, #FF94CE 136px, #FF94CE 202px, #FF70BD 338px);
  --8s-blue-btn: linear-gradient(180deg, #FF94CE 0%, #FF75C0 60%, #FF52AF 100%); --8s-ring-btn: inset 0 0 0 1px #FFA1D4, inset 0 0 0 2px #854768;
  --8s-ws-l: none; --8s-ws-m: none; --8s-ws-s: none; --8s-orange: linear-gradient(180deg, #D2AAFD 0%, #BF8BF9 50%, #AA68F3 100%);
  --8s-orange-btn: linear-gradient(180deg, #D2AAFD 0%, #BF8BF9 45%, #AA68F3 100%); --gold-bg: rgba(137, 37, 244, .14);
  --8s-fill: linear-gradient(180deg, #8925F4, #7512DE);
  --8s-ring: ${insetRing(PINK_LIGHT_RING, 1)};
  --8s-ring-hero: ${insetRing(PINK_LIGHT_RING, 2)};
  --8s-ring-out: ${outerRing(PINK_LIGHT_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 5, 7].map(i => PINK_LIGHT_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 5, 7].map(i => PINK_LIGHT_RING[i]))};
}
`;
  const PINK_LIGHT_RULES = `
html.theme-8s@P :is(body, .delve-menu, .delve-changelog-scrim) :is(.hp-stat-label, .hp-tunein-hint, .hp-pitch-line, .hp-directory-link, .hp-about-link, .hp-ad-btn, .grid-channel-rewind, .cv-desc, .keys-more-btn, .gs-title, .gs-guide-key, .tuning-slate-sub, .tuning-dots, .tuning-slate-notice, .prevue-header-logo, .onboarding-body, .onboarding-items li, .comment-popover-text, .popup-bubble-text, .comment-marker-preview, .player-last-btn) { color: var(--text); }
html.theme-8s@P :is(.delve-menu, .delve-changelog-scrim) :is(.bbtn-outline, .bbtn-gold, .guide-info-now-title) { color: var(--text); }
html.theme-8s@P body .about-copy :is(i, strong, b) { color: var(--text); }
html.theme-8s@P body .sched-steps li b { color: var(--bg-panel); }
html.theme-8s@P body .grid-row.active .grid-program.current .grid-program-title { color: var(--text); }
html.theme-8s@P .delve-select option, html.theme-8s@P .delve-group-head .desc-toggle-arrow { color: var(--text); }
html.theme-8s@P .reaction-floater { color: #9A42FA; }
html.theme-8s@P .reaction-btn-inline { color: #9A42FA; }
html.theme-8s@P .reaction-btn-inline svg { filter: drop-shadow(1px 0 0 var(--text)) drop-shadow(-1px 0 0 var(--text)) drop-shadow(0 1px 0 var(--text)) drop-shadow(0 -1px 0 var(--text)); }
`;
  const COASTAL_LIGHT_RING = fadeToPanel('#4F6479', '#FFF6D6');
  // Coastal (light): cream #FFEEB3 surfaces, mint #B4D7CD headers, steel #8EA8C3 frames and orange #F47321 accents; text and highlight darkened to pass contrast.
  const COASTAL_LIGHT_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #F2DE94; --bg-base: #FFEEB3; --bg-deep: #FFEEB3; --8s-strip: #B4D7CD; --8s-head: #B4D7CD; --8s-line: #C9B873;
  --8s-box: #FFF6D6; --bg-panel: #FFF6D6; --border-color: #8EA8C3; --border-bold: #8EA8C3;
  --text: #1F2A36; --8s-blue-1: #2F4F70; --8s-blue-2: #5B7391; --text-dim: #44566B; --text-mid: #34445A; --8s-soft: #1F2A36; --gold-bg: rgba(244, 115, 33, .14);
  --cyan: #164A3D; --cyan-bg: rgba(22, 74, 61, .12); --green: #164A3D; --red: #B12525; --8s-accent: #164A3D;
  --8s-yellow: #8F3208; --gold: #8F3208; --8s-fill: linear-gradient(180deg, #F47321, #D95F12);
  --8s-dusk: linear-gradient(180deg, #FFEEB3 0%, #FFF3CC 46%, #DCE9E3 100%);
  --8s-sunset: linear-gradient(180deg, #FFEEB3 0%, #FFF0BD 50%, #FBD7B0 100%);
  --8s-rows: repeating-linear-gradient(0deg, #F5E3A0 0, #FFF3CC 136px, #FFF3CC 202px, #F5E3A0 338px);
  --8s-blue-btn: linear-gradient(180deg, #DCE6F0 0%, #C7D5E3 60%, #B9CADB 100%);
  --8s-orange: linear-gradient(180deg, #FF9A52 0%, #F47321 50%, #EA6A1A 100%);
  --8s-orange-btn: linear-gradient(180deg, #FF9A52 0%, #F47321 45%, #EA6A1A 100%);
  --8s-ring-btn: inset 0 0 0 1px #FFF6D6, inset 0 0 0 2px #44566B;
  --8s-ws-l: none; --8s-ws-m: none; --8s-ws-s: none;
  --8s-ring: ${insetRing(COASTAL_LIGHT_RING, 1)};
  --8s-ring-hero: ${insetRing(COASTAL_LIGHT_RING, 2)};
  --8s-ring-out: ${outerRing(COASTAL_LIGHT_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 5, 7].map(i => COASTAL_LIGHT_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 5, 7].map(i => COASTAL_LIGHT_RING[i]))};
}
`;
  const COASTAL_LIGHT_RULES = `
html.theme-8s@P :is(body, .delve-menu, .delve-changelog-scrim) :is(.hp-stat-label, .hp-tunein-hint, .hp-pitch-line, .hp-directory-link, .hp-about-link, .hp-ad-btn, .grid-channel-rewind, .cv-desc, .keys-more-btn, .gs-title, .gs-guide-key, .tuning-slate-sub, .tuning-dots, .tuning-slate-notice, .prevue-header-logo, .onboarding-body, .onboarding-items li, .comment-popover-text, .popup-bubble-text, .comment-marker-preview, .player-last-btn) { color: var(--text); }
html.theme-8s@P :is(.delve-menu, .delve-changelog-scrim) :is(.bbtn-outline, .bbtn-gold, .guide-info-now-title) { color: var(--text); }
html.theme-8s@P body .about-copy :is(i, strong, b) { color: var(--text); }
html.theme-8s@P body .sched-steps li b { color: var(--bg-panel); }
html.theme-8s@P body .grid-row.active .grid-program.current .grid-program-title { color: var(--text); }
html.theme-8s@P .delve-select option, html.theme-8s@P .delve-group-head .desc-toggle-arrow { color: var(--text); }
html.theme-8s@P .reaction-floater { color: #FF9A52; }
html.theme-8s@P .reaction-btn-inline { color: #FF9A52; }
html.theme-8s@P .reaction-btn-inline svg { filter: drop-shadow(1px 0 0 var(--text)) drop-shadow(-1px 0 0 var(--text)) drop-shadow(0 1px 0 var(--text)) drop-shadow(0 -1px 0 var(--text)); }
`;
  const COASTAL_DARK_RING = ['#2B6583', '#295E79', '#265770', '#245067', '#214A5E', '#1E4355', '#1B3C4C', '#193543'];
  // Coastal (dark), generated from hue 200 and accent hue 23.
  const COASTAL_DARK_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #050C0F; --bg-base: #09161D; --bg-deep: #09161D; --8s-strip: #09161D; --8s-head: #0B1B23; --8s-line: #03070A; --8s-box: #142731;
  --bg-panel: #142731; --border-color: #2B6583; --border-bold: #2B6583; --8s-blue-1: #94C3DB; --8s-blue-2: #5495B6; --text-dim: #9FC0D1;
  --text-mid: #C9E1ED; --8s-soft: #E2F1F8; --cyan: #A0D4EE; --cyan-bg: rgba(160, 212, 238, .1); --green: #A0D4EE; --8s-accent: #A0D4EE;
  --8s-yellow: #FF8A3D; --gold: #FF8A3D; --8s-dusk: linear-gradient(180deg, #09161D 0%, #0D1E26 46%, #102530 100%);
  --8s-sunset: linear-gradient(180deg, #09161D 0%, #0D1E26 50%, #122A36 100%);
  --8s-rows: repeating-linear-gradient(0deg, #050C0F 0, #0E212A 136px, #0E212A 202px, #050C0F 338px);
  --8s-blue-btn: linear-gradient(180deg, #183A4A 0%, #14303E 60%, #0D212B 100%);
  --8s-orange: linear-gradient(180deg, #183A4A 0%, #14303E 50%, #0D212B 100%);
  --8s-orange-btn: linear-gradient(180deg, #183A4A 0%, #14303E 45%, #0D212B 100%); --8s-ring-btn: inset 0 0 0 1px #8FADBC, inset 0 0 0 2px #141414;
  --gold-bg: rgba(244, 115, 33, .18); --8s-fill: linear-gradient(180deg, #FF9A52, #F47321);
  --8s-ring: ${insetRing(COASTAL_DARK_RING, 1)};
  --8s-ring-hero: ${insetRing(COASTAL_DARK_RING, 2)};
  --8s-ring-out: ${outerRing(COASTAL_DARK_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 4, 6].map(i => COASTAL_DARK_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 4, 6].map(i => COASTAL_DARK_RING[i]))};
}
`;
  const DARK_LIGHT_RING = fadeToPanel('#8F7A51', '#F7F5F0');
  // Dark (light), generated from hue 40 and accent hue 38.
  const DARK_LIGHT_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #DFD6C3; --bg-base: #EDE8DE; --bg-deep: #EDE8DE; --8s-strip: #D4CFC4; --8s-head: #D4CFC4; --8s-line: #CBC5B9; --8s-box: #F7F5F0;
  --bg-panel: #F7F5F0; --border-color: #C2B18E; --border-bold: #C2B18E; --text: #38301E; --8s-blue-1: #62502A; --8s-blue-2: #857047;
  --text-dim: #716244; --text-mid: #5A4C30; --8s-soft: #38301E; --cyan: #5F4B20; --cyan-bg: rgba(95, 75, 32, .12); --green: #5F4B20; --red: #B12525;
  --8s-accent: #5F4B20; --8s-yellow: #6C4809; --gold: #6C4809; --8s-dusk: linear-gradient(180deg, #EDE8DE 0%, #F3EFE8 46%, #E5E2DC 100%);
  --8s-sunset: linear-gradient(180deg, #EDE8DE 0%, #F1EDE4 50%, #E7E2DA 100%);
  --8s-rows: repeating-linear-gradient(0deg, #E6DFD1 0, #F3EFE8 136px, #F3EFE8 202px, #E6DFD1 338px);
  --8s-blue-btn: linear-gradient(180deg, #F3EFE8 0%, #E8E1D4 60%, #DBD1BD 100%); --8s-ring-btn: inset 0 0 0 1px #F7F5F0, inset 0 0 0 2px #857047;
  --8s-ws-l: none; --8s-ws-m: none; --8s-ws-s: none; --8s-orange: linear-gradient(180deg, #FAB742 0%, #F4A925 50%, #DE9412 100%);
  --8s-orange-btn: linear-gradient(180deg, #FAB742 0%, #F4A925 45%, #DE9412 100%); --gold-bg: rgba(244, 168, 37, .14);
  --8s-fill: linear-gradient(180deg, #F4A825, #DE9412);
  --8s-ring: ${insetRing(DARK_LIGHT_RING, 1)};
  --8s-ring-hero: ${insetRing(DARK_LIGHT_RING, 2)};
  --8s-ring-out: ${outerRing(DARK_LIGHT_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 5, 7].map(i => DARK_LIGHT_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 5, 7].map(i => DARK_LIGHT_RING[i]))};
}
`;
  const DARK_LIGHT_RULES = `
html.theme-8s@P :is(body, .delve-menu, .delve-changelog-scrim) :is(.hp-stat-label, .hp-tunein-hint, .hp-pitch-line, .hp-directory-link, .hp-about-link, .hp-ad-btn, .grid-channel-rewind, .cv-desc, .keys-more-btn, .gs-title, .gs-guide-key, .tuning-slate-sub, .tuning-dots, .tuning-slate-notice, .prevue-header-logo, .onboarding-body, .onboarding-items li, .comment-popover-text, .popup-bubble-text, .comment-marker-preview, .player-last-btn) { color: var(--text); }
html.theme-8s@P :is(.delve-menu, .delve-changelog-scrim) :is(.bbtn-outline, .bbtn-gold, .guide-info-now-title) { color: var(--text); }
html.theme-8s@P body .about-copy :is(i, strong, b) { color: var(--text); }
html.theme-8s@P body .sched-steps li b { color: var(--bg-panel); }
html.theme-8s@P body .grid-row.active .grid-program.current .grid-program-title { color: var(--text); }
html.theme-8s@P .delve-select option, html.theme-8s@P .delve-group-head .desc-toggle-arrow { color: var(--text); }
html.theme-8s@P .reaction-floater { color: #FAB742; }
html.theme-8s@P .reaction-btn-inline { color: #FAB742; }
html.theme-8s@P .reaction-btn-inline svg { filter: drop-shadow(1px 0 0 var(--text)) drop-shadow(-1px 0 0 var(--text)) drop-shadow(0 1px 0 var(--text)) drop-shadow(0 -1px 0 var(--text)); }
`;
  const MATINEE_RING = ['#85293B', '#7B2637', '#722433', '#692230', '#601F2C', '#561D28', '#4D1A24', '#441820'];
  // Matinee (dark), generated from hue 348 and accent hue 40.
  const MATINEE_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #100507; --bg-base: #1D090D; --bg-deep: #1D090D; --8s-strip: #1D090D; --8s-head: #230B10; --8s-line: #0A0304; --8s-box: #321319;
  --bg-panel: #321319; --border-color: #85293B; --border-bold: #85293B; --8s-blue-1: #DB94A2; --8s-blue-2: #B65467; --text-dim: #D19FA8;
  --text-mid: #EDC9D0; --8s-soft: #F8E2E7; --cyan: #EEA0AF; --cyan-bg: rgba(238, 160, 175, .1); --green: #EEA0AF; --8s-accent: #EEA0AF;
  --8s-yellow: #FAC04C; --gold: #FAC04C; --8s-dusk: linear-gradient(180deg, #1D090D 0%, #270C11 46%, #310F16 100%);
  --8s-sunset: linear-gradient(180deg, #1D090D 0%, #270C11 50%, #371118 100%);
  --8s-rows: repeating-linear-gradient(0deg, #100507 0, #2B0D13 136px, #2B0D13 202px, #100507 338px);
  --8s-blue-btn: linear-gradient(180deg, #5E1D29 0%, #46151F 60%, #2F0E15 100%);
  --8s-orange: linear-gradient(180deg, #85293B 0%, #692230 50%, #441820 100%);
  --8s-orange-btn: linear-gradient(180deg, #5E1D29 0%, #46151F 45%, #2F0E15 100%); --8s-ring-btn: inset 0 0 0 1px #BC8F98, inset 0 0 0 2px #141414;
  --gold-bg: rgba(182, 84, 103, .16); --8s-fill: linear-gradient(180deg, #FAC04C, #EDA71C);
  --8s-ring: ${insetRing(MATINEE_RING, 1)};
  --8s-ring-hero: ${insetRing(MATINEE_RING, 2)};
  --8s-ring-out: ${outerRing(MATINEE_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 4, 6].map(i => MATINEE_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 4, 6].map(i => MATINEE_RING[i]))};
}
`;
  const MATINEE_LIGHT_RING = fadeToPanel('#8F515D', '#FAEDF0');
  // Matinee (light), generated from hue 348 and accent hue 40.
  const MATINEE_LIGHT_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #EAB9C2; --bg-base: #F3D8DD; --bg-deep: #F3D8DD; --8s-strip: #DABEC4; --8s-head: #DABEC4; --8s-line: #D2B2B8; --8s-box: #FAEDF0;
  --bg-panel: #FAEDF0; --border-color: #C28E98; --border-bold: #C28E98; --text: #381E23; --8s-blue-1: #6B2E3A; --8s-blue-2: #854753;
  --text-dim: #794952; --text-mid: #522C33; --8s-soft: #381E23; --cyan: #732635; --cyan-bg: rgba(115, 38, 53, .12); --green: #732635; --red: #B12525;
  --8s-accent: #732635; --8s-yellow: #604408; --gold: #604408; --8s-dusk: linear-gradient(180deg, #F3D8DD 0%, #F7E4E7 46%, #E9D8DB 100%);
  --8s-sunset: linear-gradient(180deg, #F3D8DD 0%, #F5E0E4 50%, #ECE4D5 100%);
  --8s-rows: repeating-linear-gradient(0deg, #EEC8D0 0, #F7E4E7 136px, #F7E4E7 202px, #EEC8D0 338px);
  --8s-blue-btn: linear-gradient(180deg, #F3E8EA 0%, #E8D4D8 60%, #DBBDC3 100%); --8s-ring-btn: inset 0 0 0 1px #FAEDF0, inset 0 0 0 2px #854753;
  --8s-ws-l: none; --8s-ws-m: none; --8s-ws-s: none; --8s-orange: linear-gradient(180deg, #FABD42 0%, #F4AF25 50%, #DE9A12 100%);
  --8s-orange-btn: linear-gradient(180deg, #FABD42 0%, #F4AF25 45%, #DE9A12 100%); --gold-bg: rgba(244, 178, 37, .14);
  --8s-fill: linear-gradient(180deg, #F4B225, #DE9D12);
  --8s-ring: ${insetRing(MATINEE_LIGHT_RING, 1)};
  --8s-ring-hero: ${insetRing(MATINEE_LIGHT_RING, 2)};
  --8s-ring-out: ${outerRing(MATINEE_LIGHT_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 5, 7].map(i => MATINEE_LIGHT_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 5, 7].map(i => MATINEE_LIGHT_RING[i]))};
}
`;
  const MATINEE_LIGHT_RULES = `
html.theme-8s@P :is(body, .delve-menu, .delve-changelog-scrim) :is(.hp-stat-label, .hp-tunein-hint, .hp-pitch-line, .hp-directory-link, .hp-about-link, .hp-ad-btn, .grid-channel-rewind, .cv-desc, .keys-more-btn, .gs-title, .gs-guide-key, .tuning-slate-sub, .tuning-dots, .tuning-slate-notice, .prevue-header-logo, .onboarding-body, .onboarding-items li, .comment-popover-text, .popup-bubble-text, .comment-marker-preview, .player-last-btn) { color: var(--text); }
html.theme-8s@P :is(.delve-menu, .delve-changelog-scrim) :is(.bbtn-outline, .bbtn-gold, .guide-info-now-title) { color: var(--text); }
html.theme-8s@P body .about-copy :is(i, strong, b) { color: var(--text); }
html.theme-8s@P body .sched-steps li b { color: var(--bg-panel); }
html.theme-8s@P body .grid-row.active .grid-program.current .grid-program-title { color: var(--text); }
html.theme-8s@P .delve-select option, html.theme-8s@P .delve-group-head .desc-toggle-arrow { color: var(--text); }
html.theme-8s@P .reaction-floater { color: #FABD42; }
html.theme-8s@P .reaction-btn-inline { color: #FABD42; }
html.theme-8s@P .reaction-btn-inline svg { filter: drop-shadow(1px 0 0 var(--text)) drop-shadow(-1px 0 0 var(--text)) drop-shadow(0 1px 0 var(--text)) drop-shadow(0 -1px 0 var(--text)); }
`;
  const LICHEN_RING = ['#347948', '#317143', '#2E683E', '#2B603A', '#275835', '#244F30', '#21472B', '#1D3F27'];
  // Lichen (dark), generated from hue 137 and accent hue 39.
  const LICHEN_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #070E09; --bg-base: #0C1A10; --bg-deep: #0C1A10; --8s-strip: #0C1A10; --8s-head: #0F1F14; --8s-line: #040905; --8s-box: #182D1E;
  --bg-panel: #182D1E; --border-color: #347948; --border-bold: #347948; --8s-blue-1: #94DBA8; --8s-blue-2: #54B670; --text-dim: #9FD1AD;
  --text-mid: #C9EDD4; --8s-soft: #E2F8E9; --cyan: #A0EEB6; --cyan-bg: rgba(160, 238, 182, .1); --green: #A0EEB6; --8s-accent: #A0EEB6;
  --8s-yellow: #FCE5B8; --gold: #FCE5B8; --8s-dusk: linear-gradient(180deg, #0C1A10 0%, #112216 46%, #152B1B 100%);
  --8s-sunset: linear-gradient(180deg, #0C1A10 0%, #112216 50%, #17301E 100%);
  --8s-rows: repeating-linear-gradient(0deg, #070E09 0, #122618 136px, #122618 202px, #070E09 338px);
  --8s-blue-btn: linear-gradient(180deg, #255633 0%, #1C4026 60%, #122B19 100%);
  --8s-orange: linear-gradient(180deg, #347948 0%, #2B603A 50%, #1D3F27 100%);
  --8s-orange-btn: linear-gradient(180deg, #255633 0%, #1C4026 45%, #122B19 100%); --8s-ring-btn: inset 0 0 0 1px #8FBC9C, inset 0 0 0 2px #141414;
  --gold-bg: rgba(84, 182, 112, .16); --8s-fill: linear-gradient(180deg, #FCE5B8, #F3CD83);
  --8s-ring: ${insetRing(LICHEN_RING, 1)};
  --8s-ring-hero: ${insetRing(LICHEN_RING, 2)};
  --8s-ring-out: ${outerRing(LICHEN_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 4, 6].map(i => LICHEN_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 4, 6].map(i => LICHEN_RING[i]))};
}
`;
  const LICHEN_LIGHT_RING = fadeToPanel('#518F63', '#F0F7F2');
  // Lichen (light), generated from hue 137 and accent hue 39.
  const LICHEN_LIGHT_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #C3DFCB; --bg-base: #DEEDE2; --bg-deep: #DEEDE2; --8s-strip: #C4D4C9; --8s-head: #C4D4C9; --8s-line: #B9CBBE; --8s-box: #F0F7F2;
  --bg-panel: #F0F7F2; --border-color: #8EC29D; --border-bold: #8EC29D; --text: #1E3826; --8s-blue-1: #265935; --8s-blue-2: #478559;
  --text-dim: #3F694B; --text-mid: #305A3C; --8s-soft: #1E3826; --cyan: #1D552D; --cyan-bg: rgba(29, 85, 45, .12); --green: #1D552D; --red: #B12525;
  --8s-accent: #1D552D; --8s-yellow: #6C4A09; --gold: #6C4A09; --8s-dusk: linear-gradient(180deg, #DEEDE2 0%, #E8F3EB 46%, #DCE5DE 100%);
  --8s-sunset: linear-gradient(180deg, #DEEDE2 0%, #E4F1E8 50%, #E7E2DA 100%);
  --8s-rows: repeating-linear-gradient(0deg, #D1E6D7 0, #E8F3EB 136px, #E8F3EB 202px, #D1E6D7 338px);
  --8s-blue-btn: linear-gradient(180deg, #E8F3EB 0%, #D4E8DA 60%, #BDDBC5 100%); --8s-ring-btn: inset 0 0 0 1px #F0F7F2, inset 0 0 0 2px #478559;
  --8s-ws-l: none; --8s-ws-m: none; --8s-ws-s: none; --8s-orange: linear-gradient(180deg, #FABA42 0%, #F4AC25 50%, #DE9712 100%);
  --8s-orange-btn: linear-gradient(180deg, #FABA42 0%, #F4AC25 45%, #DE9712 100%); --gold-bg: rgba(244, 173, 37, .14);
  --8s-fill: linear-gradient(180deg, #F4AD25, #DE9812);
  --8s-ring: ${insetRing(LICHEN_LIGHT_RING, 1)};
  --8s-ring-hero: ${insetRing(LICHEN_LIGHT_RING, 2)};
  --8s-ring-out: ${outerRing(LICHEN_LIGHT_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 5, 7].map(i => LICHEN_LIGHT_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 5, 7].map(i => LICHEN_LIGHT_RING[i]))};
}
`;
  const LICHEN_LIGHT_RULES = `
html.theme-8s@P :is(body, .delve-menu, .delve-changelog-scrim) :is(.hp-stat-label, .hp-tunein-hint, .hp-pitch-line, .hp-directory-link, .hp-about-link, .hp-ad-btn, .grid-channel-rewind, .cv-desc, .keys-more-btn, .gs-title, .gs-guide-key, .tuning-slate-sub, .tuning-dots, .tuning-slate-notice, .prevue-header-logo, .onboarding-body, .onboarding-items li, .comment-popover-text, .popup-bubble-text, .comment-marker-preview, .player-last-btn) { color: var(--text); }
html.theme-8s@P :is(.delve-menu, .delve-changelog-scrim) :is(.bbtn-outline, .bbtn-gold, .guide-info-now-title) { color: var(--text); }
html.theme-8s@P body .about-copy :is(i, strong, b) { color: var(--text); }
html.theme-8s@P body .sched-steps li b { color: var(--bg-panel); }
html.theme-8s@P body .grid-row.active .grid-program.current .grid-program-title { color: var(--text); }
html.theme-8s@P .delve-select option, html.theme-8s@P .delve-group-head .desc-toggle-arrow { color: var(--text); }
html.theme-8s@P .reaction-floater { color: #FABA42; }
html.theme-8s@P .reaction-btn-inline { color: #FABA42; }
html.theme-8s@P .reaction-btn-inline svg { filter: drop-shadow(1px 0 0 var(--text)) drop-shadow(-1px 0 0 var(--text)) drop-shadow(0 1px 0 var(--text)) drop-shadow(0 -1px 0 var(--text)); }
`;
  const DRIFTWOOD_RING = ['#795434', '#714E31', '#68492E', '#60432B', '#583D27', '#4F3824', '#473221', '#3F2C1D'];
  // Driftwood (dark), generated from hue 28 and accent hue 200.
  const DRIFTWOOD_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #0E0A07; --bg-base: #1A130C; --bg-deep: #1A130C; --8s-strip: #1A130C; --8s-head: #1F160F; --8s-line: #090604; --8s-box: #2D2218;
  --bg-panel: #2D2218; --border-color: #795434; --border-bold: #795434; --8s-blue-1: #DBB594; --8s-blue-2: #B68154; --text-dim: #D1B69F;
  --text-mid: #EDDAC9; --8s-soft: #F8ECE2; --cyan: #EEC4A0; --cyan-bg: rgba(238, 196, 160, .1); --green: #EEC4A0; --8s-accent: #EEC4A0;
  --8s-yellow: #94D8FB; --gold: #94D8FB; --8s-dusk: linear-gradient(180deg, #1A130C 0%, #221911 46%, #2B1F15 100%);
  --8s-sunset: linear-gradient(180deg, #1A130C 0%, #221911 50%, #302317 100%);
  --8s-rows: repeating-linear-gradient(0deg, #0E0A07 0, #261B12 136px, #261B12 202px, #0E0A07 338px);
  --8s-blue-btn: linear-gradient(180deg, #563B25 0%, #402C1C 60%, #2B1E12 100%);
  --8s-orange: linear-gradient(180deg, #795434 0%, #60432B 50%, #3F2C1D 100%);
  --8s-orange-btn: linear-gradient(180deg, #563B25 0%, #402C1C 45%, #2B1E12 100%); --8s-ring-btn: inset 0 0 0 1px #BCA48F, inset 0 0 0 2px #141414;
  --gold-bg: rgba(182, 129, 84, .16); --8s-fill: linear-gradient(180deg, #94D8FB, #61C0F1);
  --8s-ring: ${insetRing(DRIFTWOOD_RING, 1)};
  --8s-ring-hero: ${insetRing(DRIFTWOOD_RING, 2)};
  --8s-ring-out: ${outerRing(DRIFTWOOD_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 4, 6].map(i => DRIFTWOOD_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 4, 6].map(i => DRIFTWOOD_RING[i]))};
}
`;
  const DRIFTWOOD_LIGHT_RING = fadeToPanel('#8F6E51', '#F7F3F0');
  // Driftwood (light), generated from hue 28 and accent hue 200.
  const DRIFTWOOD_LIGHT_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #DFD0C3; --bg-base: #EDE5DE; --bg-deep: #EDE5DE; --8s-strip: #D4CBC4; --8s-head: #D4CBC4; --8s-line: #CBC1B9; --8s-box: #F7F3F0;
  --bg-panel: #F7F3F0; --border-color: #C2A68E; --border-bold: #C2A68E; --text: #281E16; --8s-blue-1: #6B4A2E; --8s-blue-2: #856347;
  --text-dim: #715944; --text-mid: #523D2C; --8s-soft: #382A1E; --cyan: #694323; --cyan-bg: rgba(105, 67, 35, .12); --green: #694323; --red: #B12525;
  --8s-accent: #694323; --8s-yellow: #0A5478; --gold: #0A5478; --8s-dusk: linear-gradient(180deg, #EDE5DE 0%, #F3EDE8 46%, #E5E0DC 100%);
  --8s-sunset: linear-gradient(180deg, #EDE5DE 0%, #F1EAE4 50%, #DAE3E7 100%);
  --8s-rows: repeating-linear-gradient(0deg, #E6DAD1 0, #F3EDE8 136px, #F3EDE8 202px, #E6DAD1 338px);
  --8s-blue-btn: linear-gradient(180deg, #F3EDE8 0%, #E8DDD4 60%, #DBCBBD 100%); --8s-ring-btn: inset 0 0 0 1px #F7F3F0, inset 0 0 0 2px #856347;
  --8s-ws-l: none; --8s-ws-m: none; --8s-ws-s: none; --8s-orange: linear-gradient(180deg, #42BDFA 0%, #25AFF4 50%, #129ADE 100%);
  --8s-orange-btn: linear-gradient(180deg, #42BDFA 0%, #25AFF4 45%, #129ADE 100%); --gold-bg: rgba(37, 176, 244, .14);
  --8s-fill: linear-gradient(180deg, #25B0F4, #129BDE);
  --8s-ring: ${insetRing(DRIFTWOOD_LIGHT_RING, 1)};
  --8s-ring-hero: ${insetRing(DRIFTWOOD_LIGHT_RING, 2)};
  --8s-ring-out: ${outerRing(DRIFTWOOD_LIGHT_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 5, 7].map(i => DRIFTWOOD_LIGHT_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 5, 7].map(i => DRIFTWOOD_LIGHT_RING[i]))};
}
`;
  const DRIFTWOOD_LIGHT_RULES = `
html.theme-8s@P :is(body, .delve-menu, .delve-changelog-scrim) :is(.hp-stat-label, .hp-tunein-hint, .hp-pitch-line, .hp-directory-link, .hp-about-link, .hp-ad-btn, .grid-channel-rewind, .cv-desc, .keys-more-btn, .gs-title, .gs-guide-key, .tuning-slate-sub, .tuning-dots, .tuning-slate-notice, .prevue-header-logo, .onboarding-body, .onboarding-items li, .comment-popover-text, .popup-bubble-text, .comment-marker-preview, .player-last-btn) { color: var(--text); }
html.theme-8s@P :is(.delve-menu, .delve-changelog-scrim) :is(.bbtn-outline, .bbtn-gold, .guide-info-now-title) { color: var(--text); }
html.theme-8s@P body .about-copy :is(i, strong, b) { color: var(--text); }
html.theme-8s@P body .sched-steps li b { color: var(--bg-panel); }
html.theme-8s@P body .grid-row.active .grid-program.current .grid-program-title { color: var(--text); }
html.theme-8s@P .delve-select option, html.theme-8s@P .delve-group-head .desc-toggle-arrow { color: var(--text); }
html.theme-8s@P .reaction-floater { color: #42BDFA; }
html.theme-8s@P .reaction-btn-inline { color: #42BDFA; }
html.theme-8s@P .reaction-btn-inline svg { filter: drop-shadow(1px 0 0 var(--text)) drop-shadow(-1px 0 0 var(--text)) drop-shadow(0 1px 0 var(--text)) drop-shadow(0 -1px 0 var(--text)); }
`;
  const PALETTE_CONFIGS = {
    teal: {
      hue: 175, satScale: 1, satMin: 0.45, lightScale: 1, purpleTo: 300, warm: false,
      exact: {
        '38,82,178': [31, 143, 136], '38,76,167': [28, 135, 128], '37,70,155': [26, 126, 120], '37,64,143': [24, 118, 112],
        '36,58,131': [22, 109, 104], '36,52,120': [20, 101, 96], '35,48,110': [18, 92, 88], '35,44,100': [14, 74, 70],
        '226,133,58': [95, 208, 200], '128,128,255': [79, 179, 171], '255,255,0': [255, 179, 71], '217,180,0': [217, 142, 34], '90,80,112': [26, 76, 72],
      },
      variables: TEAL_VARIABLES, paper: '#F0F7F7', paperText: '#0B2E2C', photoFilter: 'hue-rotate(-35deg)',
    },
    pink: {
      hue: 328, satScale: 1, satMin: 0.9, lightScale: 1.15, keepLight: true, purpleTo: 340, warm: true, exact: {},
      variables: PINK_VARIABLES, paper: '#FBF0F6', paperText: '#2A0F1C', photoFilter: 'hue-rotate(110deg)',
    },
    dark: {
      hue: 220, satScale: 0.1, satMin: 0.02, lightScale: 0.85, purpleTo: 340, warm: true,
      exact: {   // the yellow and gold become one muted gold; the site's reds (live dot, TV-MA tag) stay red
        '255,255,0': DARK_GOLD, '255,230,0': DARK_GOLD, '232,184,58': DARK_GOLD, '212,168,67': DARK_GOLD, '217,180,0': DARK_GOLD_DEEP, '201,148,24': DARK_GOLD_DEEP,
        '255,48,48': [255, 48, 48], '255,40,80': [255, 40, 80], '255,140,140': [255, 140, 140],
      },
      variables: '', paper: '#EEEEEF', paperText: '#1E1F21', photoFilter: 'grayscale(1)',
    },
    'stormy-morning': {
      hue: 210, satScale: 1, satMin: 0.45, lightScale: 1, purpleTo: 300, warm: false,
      exact: {
        '226,133,58': [92, 154, 214], '128,128,255': [84, 133, 182], '38,82,178': [52, 87, 121], '38,76,167': [49, 81, 113],
        '37,70,155': [46, 76, 104], '37,64,143': [43, 70, 96], '36,58,131': [39, 64, 88], '36,52,120': [36, 58, 79],
        '35,48,110': [33, 52, 71], '35,44,100': [29, 46, 63], '255,255,0': [250, 186, 76], '217,180,0': [248, 163, 16],
        '26,16,64': [10, 26, 41], '42,32,64': [18, 36, 54], '58,48,80': [31, 51, 71], '90,80,112': [43, 67, 90],
      },
      variables: STORMY_MORNING_VARIABLES, paper: '#F2F5F8', paperText: '#0A1A29', photoFilter: 'hue-rotate(0deg)',
    },
    'stormy-morning-light': {
      hue: 210, satScale: 0.5, satMin: 0.25, lightScale: 1, invertLightness: true, purpleTo: 300, warm: false,
      exact: {
        '226,133,58': [244, 168, 37], '128,128,255': [142, 169, 194], '38,82,178': [142, 169, 194], '38,76,167': [132, 161, 188],
        '37,70,155': [122, 153, 182], '37,64,143': [112, 145, 176], '36,58,131': [102, 137, 170], '36,52,120': [92, 129, 164],
        '35,48,110': [87, 121, 154], '35,44,100': [81, 113, 143], '255,255,0': [108, 71, 9], '217,180,0': [94, 62, 8],
        '26,16,64': [30, 44, 56], '42,32,64': [30, 44, 56], '58,48,80': [30, 44, 56], '90,80,112': [30, 44, 56],
      },
      variables: STORMY_MORNING_LIGHT_VARIABLES + COASTAL_RULES + STORMY_MORNING_LIGHT_RULES, paper: '#EFF5FA', paperText: '#1E2C38', photoFilter: 'none',
    },
    'teal-light': {
      hue: 175, satScale: 0.5, satMin: 0.25, lightScale: 1, invertLightness: true, purpleTo: 300, warm: false,
      exact: {
        '226,133,58': [244, 158, 37], '128,128,255': [142, 194, 190], '38,82,178': [142, 194, 190], '38,76,167': [132, 188, 184],
        '37,70,155': [122, 182, 177], '37,64,143': [112, 176, 171], '36,58,131': [102, 170, 165], '36,52,120': [92, 164, 158],
        '35,48,110': [87, 154, 148], '35,44,100': [81, 143, 138], '255,255,0': [120, 76, 10], '217,180,0': [94, 60, 8],
        '26,16,64': [26, 48, 46], '42,32,64': [26, 48, 46], '58,48,80': [26, 48, 46], '90,80,112': [26, 48, 46],
      },
      variables: TEAL_LIGHT_VARIABLES + COASTAL_RULES + TEAL_LIGHT_RULES, paper: '#EFFAF9', paperText: '#1A302E', photoFilter: 'none',
    },
    'pink-light': {
      hue: 328, satScale: 0.5, satMin: 0.25, lightScale: 1, invertLightness: true, purpleTo: 300, warm: false,
      exact: {
        '226,133,58': [136, 37, 244], '128,128,255': [246, 90, 175], '38,82,178': [246, 90, 175], '38,76,167': [245, 76, 167],
        '37,70,155': [243, 62, 160], '37,64,143': [240, 48, 152], '36,58,131': [238, 34, 144], '36,52,120': [235, 21, 137],
        '35,48,110': [221, 20, 128], '35,44,100': [205, 20, 120], '255,255,0': [57, 9, 108], '217,180,0': [50, 8, 94],
        '26,16,64': [39, 22, 31], '42,32,64': [39, 22, 31], '58,48,80': [39, 22, 31], '90,80,112': [39, 22, 31],
      },
      variables: PINK_LIGHT_VARIABLES + COASTAL_RULES + PINK_LIGHT_RULES, paper: '#FAEFF5', paperText: '#27161F', photoFilter: 'none',
    },
    'coastal': {
      hue: 47, satScale: 0.5, satMin: 0.25, lightScale: 1, invertLightness: true, purpleTo: 300, warm: false,
      exact: {
        '226,133,58': [244, 115, 33], '128,128,255': [142, 168, 195], '38,82,178': [142, 168, 195], '38,76,167': [134, 159, 187],
        '37,70,155': [126, 151, 178], '37,64,143': [118, 142, 169], '36,58,131': [110, 134, 160], '36,52,120': [102, 125, 151],
        '35,48,110': [94, 116, 142], '35,44,100': [79, 100, 121], '255,255,0': [143, 50, 8], '217,180,0': [112, 38, 6],
        '26,16,64': [31, 42, 54], '42,32,64': [31, 42, 54], '58,48,80': [31, 42, 54], '90,80,112': [31, 42, 54],
      },
      variables: COASTAL_LIGHT_VARIABLES + COASTAL_RULES + COASTAL_LIGHT_RULES, paper: '#FFF8E1', paperText: '#1F2A36', photoFilter: 'none',
    },
    'coastal-dark': {
      hue: 200, satScale: 1, satMin: 0.45, lightScale: 1, purpleTo: 300, warm: false,
      exact: {
        '226,133,58': [176, 70, 14], '128,128,255': [84, 149, 182], '38,82,178': [43, 101, 131], '38,76,167': [41, 94, 121],
        '37,70,155': [38, 87, 112], '37,64,143': [36, 80, 103], '36,58,131': [33, 74, 94], '36,52,120': [30, 67, 85],
        '35,48,110': [27, 60, 76], '35,44,100': [25, 53, 67], '255,255,0': [255, 138, 61], '217,180,0': [244, 115, 33],
        '26,16,64': [10, 31, 41], '42,32,64': [18, 42, 54], '58,48,80': [31, 58, 71], '90,80,112': [43, 74, 90],
      },
      variables: COASTAL_DARK_VARIABLES, paper: '#F2F6F8', paperText: '#0A1F29', photoFilter: 'hue-rotate(-10deg)',
    },
    'dark-light': {
      hue: 40, satScale: 0.5, satMin: 0.25, lightScale: 1, invertLightness: true, purpleTo: 300, warm: false,
      exact: {
        '226,133,58': [244, 169, 37], '128,128,255': [194, 177, 142], '38,82,178': [194, 177, 142], '38,76,167': [188, 170, 132],
        '37,70,155': [182, 162, 122], '37,64,143': [176, 155, 112], '36,58,131': [170, 148, 102], '36,52,120': [164, 140, 92],
        '35,48,110': [154, 131, 87], '35,44,100': [143, 122, 81], '255,255,0': [108, 72, 9], '217,180,0': [94, 63, 8],
        '26,16,64': [56, 48, 30], '42,32,64': [56, 48, 30], '58,48,80': [56, 48, 30], '90,80,112': [56, 48, 30],
      },
      variables: DARK_LIGHT_VARIABLES + COASTAL_RULES + DARK_LIGHT_RULES, paper: '#FAF7EF', paperText: '#38301E', photoFilter: 'none',
    },
    'matinee': {
      hue: 348, satScale: 1, satMin: 0.45, lightScale: 1, purpleTo: 300, warm: false,
      exact: {
        '226,133,58': [214, 92, 116], '128,128,255': [182, 84, 103], '38,82,178': [133, 41, 59], '38,76,167': [123, 38, 55],
        '37,70,155': [114, 36, 51], '37,64,143': [105, 34, 48], '36,58,131': [96, 31, 44], '36,52,120': [86, 29, 40],
        '35,48,110': [77, 26, 36], '35,44,100': [68, 24, 32], '255,255,0': [250, 192, 76], '217,180,0': [248, 171, 16],
        '26,16,64': [41, 10, 16], '42,32,64': [54, 18, 25], '58,48,80': [71, 31, 39], '90,80,112': [90, 43, 52],
      },
      variables: MATINEE_VARIABLES, paper: '#F8F2F3', paperText: '#290A10', photoFilter: 'hue-rotate(138deg)',
    },
    'matinee-light': {
      hue: 348, satScale: 0.5, satMin: 0.25, lightScale: 1, invertLightness: true, purpleTo: 300, warm: false,
      exact: {
        '226,133,58': [244, 175, 37], '128,128,255': [194, 142, 152], '38,82,178': [194, 142, 152], '38,76,167': [188, 132, 143],
        '37,70,155': [182, 122, 134], '37,64,143': [176, 112, 125], '36,58,131': [170, 102, 116], '36,52,120': [164, 92, 107],
        '35,48,110': [154, 87, 100], '35,44,100': [143, 81, 93], '255,255,0': [96, 68, 8], '217,180,0': [94, 67, 8],
        '26,16,64': [56, 30, 35], '42,32,64': [56, 30, 35], '58,48,80': [56, 30, 35], '90,80,112': [56, 30, 35],
      },
      variables: MATINEE_LIGHT_VARIABLES + COASTAL_RULES + MATINEE_LIGHT_RULES, paper: '#FAEFF1', paperText: '#381E23', photoFilter: 'none',
    },
    'lichen': {
      hue: 137, satScale: 1, satMin: 0.45, lightScale: 1, purpleTo: 300, warm: false,
      exact: {
        '226,133,58': [92, 214, 127], '128,128,255': [84, 182, 112], '38,82,178': [52, 121, 72], '38,76,167': [49, 113, 67],
        '37,70,155': [46, 104, 62], '37,64,143': [43, 96, 58], '36,58,131': [39, 88, 53], '36,52,120': [36, 79, 48],
        '35,48,110': [33, 71, 43], '35,44,100': [29, 63, 39], '255,255,0': [252, 229, 184], '217,180,0': [250, 207, 125],
        '26,16,64': [10, 41, 19], '42,32,64': [18, 54, 28], '58,48,80': [31, 71, 42], '90,80,112': [43, 90, 56],
      },
      variables: LICHEN_VARIABLES, paper: '#F2F8F3', paperText: '#0A2913', photoFilter: 'hue-rotate(-73deg)',
    },
    'lichen-light': {
      hue: 137, satScale: 0.5, satMin: 0.25, lightScale: 1, invertLightness: true, purpleTo: 300, warm: false,
      exact: {
        '226,133,58': [244, 172, 37], '128,128,255': [142, 194, 157], '38,82,178': [142, 194, 157], '38,76,167': [132, 188, 148],
        '37,70,155': [122, 182, 139], '37,64,143': [112, 176, 131], '36,58,131': [102, 170, 122], '36,52,120': [92, 164, 113],
        '35,48,110': [87, 154, 106], '35,44,100': [81, 143, 99], '255,255,0': [108, 74, 9], '217,180,0': [94, 65, 8],
        '26,16,64': [30, 56, 38], '42,32,64': [30, 56, 38], '58,48,80': [30, 56, 38], '90,80,112': [30, 56, 38],
      },
      variables: LICHEN_LIGHT_VARIABLES + COASTAL_RULES + LICHEN_LIGHT_RULES, paper: '#EFFAF2', paperText: '#1E3826', photoFilter: 'none',
    },
    'driftwood': {
      hue: 28, satScale: 1, satMin: 0.45, lightScale: 1, purpleTo: 300, warm: false,
      exact: {
        '226,133,58': [214, 148, 92], '128,128,255': [182, 129, 84], '38,82,178': [121, 84, 52], '38,76,167': [113, 78, 49],
        '37,70,155': [104, 73, 46], '37,64,143': [96, 67, 43], '36,58,131': [88, 61, 39], '36,52,120': [79, 56, 36],
        '35,48,110': [71, 50, 33], '35,44,100': [63, 44, 29], '255,255,0': [148, 216, 251], '217,180,0': [89, 194, 249],
        '26,16,64': [41, 24, 10], '42,32,64': [54, 34, 18], '58,48,80': [71, 49, 31], '90,80,112': [90, 64, 43],
      },
      variables: DRIFTWOOD_VARIABLES, paper: '#F8F5F2', paperText: '#29180A', photoFilter: 'hue-rotate(-182deg)',
    },
    'driftwood-light': {
      hue: 28, satScale: 0.5, satMin: 0.25, lightScale: 1, invertLightness: true, purpleTo: 300, warm: false,
      exact: {
        '226,133,58': [37, 175, 244], '128,128,255': [194, 166, 142], '38,82,178': [194, 166, 142], '38,76,167': [188, 158, 132],
        '37,70,155': [182, 150, 122], '37,64,143': [176, 142, 112], '36,58,131': [170, 133, 102], '36,52,120': [164, 125, 92],
        '35,48,110': [154, 117, 87], '35,44,100': [143, 110, 81], '255,255,0': [10, 84, 120], '217,180,0': [8, 66, 94],
        '26,16,64': [40, 30, 22], '42,32,64': [40, 30, 22], '58,48,80': [40, 30, 22], '90,80,112': [40, 30, 22],
      },
      variables: DRIFTWOOD_LIGHT_VARIABLES + COASTAL_RULES + DRIFTWOOD_LIGHT_RULES, paper: '#FAF4EF', paperText: '#281E16', photoFilter: 'none',
    },
  };
  const PALETTE_NAMES = ['teal', 'pink', 'dark', 'stormy-morning', 'stormy-morning-light', 'teal-light', 'pink-light', 'coastal', 'coastal-dark', 'dark-light', 'matinee', 'matinee-light', 'lichen', 'lichen-light', 'driftwood', 'driftwood-light'];

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min, lightness = (max + min) / 2;
    if (delta === 0) return [0, 0, lightness];
    const saturation = delta / (1 - Math.abs(2 * lightness - 1));
    const hue = (max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4) * 60;
    return [hue < 0 ? hue + 360 : hue, saturation, lightness];
  }
  function hslToRgb(hue, saturation, lightness) {
    const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation, x = chroma * (1 - Math.abs(((hue / 60) % 2) - 1)), m = lightness - chroma / 2;
    const [r, g, b] = hue < 60 ? [chroma, x, 0] : hue < 120 ? [x, chroma, 0] : hue < 180 ? [0, chroma, x] : hue < 240 ? [0, x, chroma] : hue < 300 ? [x, 0, chroma] : [chroma, 0, x];
    return [r, g, b].map(v => Math.round((v + m) * 255));
  }
  const paletteLightness = l => (l < 0.3 ? 0.55 : l < 0.5 ? 0.8 : l < 0.7 ? 0.8 + ((l - 0.5) / 0.2) * 0.2 : 1);
  // The palette's color for a source color, or null when the palette leaves it alone.
  function recolorSource([r, g, b], config) {
    const exact = config.exact[r + ',' + g + ',' + b];
    if (exact) return exact;
    const [hue, saturation, lightness] = rgbToHsl(r, g, b);
    if (saturation * (1 - Math.abs(2 * lightness - 1)) < 0.08) return null;
    let newHue;
    if (hue >= 205 && hue < config.purpleTo) newHue = config.hue + Math.max(-25, Math.min(70, hue - 230)) * 0.15;
    else if (config.warm && (hue >= 340 || hue <= 45)) newHue = config.hue + ((hue >= 340 ? hue - 360 : hue) - 20) * 0.15;
    else return null;
    const newLightness = config.invertLightness ? 1.02 - lightness * 0.85 : lightness * (config.keepLight ? 1 : paletteLightness(lightness)) * config.lightScale;
    return hslToRgb(newHue, Math.min(1, Math.max(saturation * config.satScale, config.satMin)), Math.min(1, Math.max(0, newLightness)));
  }

  const PALETTE_TOKEN = /@(\d+)(?:\/([\d.]+%?))?/g;
  const paletteHex = rgb => '#' + rgb.map(v => v.toString(16).padStart(2, '0')).join('');
  function buildPaletteCss(name) {
    const config = PALETTE_CONFIGS[name];
    const mapped = PALETTE_SOURCE_COLORS.map(source => recolorSource(source, config));
    const gate = `[data-delve-palette="${name}"]`;
    const mappedColor = key => mapped[PALETTE_SOURCE_COLORS.findIndex(source => source.join(',') === key)];
    const lines = PALETTE_TEMPLATE.trim().split('\n').filter(line => !line.includes('@P') || Array.from(line.matchAll(/@(\d+)/g)).some(match => mapped[match[1]]));
    const rules = lines.join('\n').replace(PALETTE_TOKEN, (_, index, alpha) => {
      const rgb = mapped[index] || PALETTE_SOURCE_COLORS[index];
      return alpha === undefined ? paletteHex(rgb) : `rgba(${rgb.join(',')},${alpha})`;
    });
    // Hand rules: the offer panel's paper, text and photo, the small player docked over a scrolled guide, the music strip, the profile page, the marathon cell, and Delve's own yellow touches.
    const current = mappedColor('128,128,255'), accent = mappedColor('255,255,0');
    let extra = `
html.theme-8s@P .hp-newspaper-ad::before { background: ${config.paper} !important; }
html.theme-8s@P .hp-ad-header, html.theme-8s@P .hp-ad-nb, html.theme-8s@P .hp-ad-line { color: ${config.paperText} !important; }
html.theme-8s@P .hp-ad-image { filter: ${config.photoFilter}; }
html.theme-8s@P body .wd-info { color: var(--text); }
html.theme-8s@P body .wd-ch b { color: var(--text-mid); }
html.theme-8s@P body :is(.wd-name, .wd-title, .wd-next strong, .wd-next time) { color: var(--8s-yellow); }
html.theme-8s@P body .wd-next { border-color: var(--border-color); }
html.theme-8s@P body .wd-bar i { background: var(--8s-deep); border-color: var(--border-color); }
html.theme-8s@P body .wd-bar u { background: var(--8s-fill); }
html.theme-8s@P body .audio-overlay-now-playing { box-shadow: inset 0 0 0 1px var(--border-color); }
html.theme-8s@P body .audio-overlay-np-link { border-color: var(--border-color); }
html.theme-8s@P body :is(.profile-box, .profile-row-name, .profile-picker-input) { color: var(--text); }
html.theme-8s@P body .profile-row { background: var(--8s-deep); border-color: var(--border-color); }
html.theme-8s@P body :is(.profile-picker-input, .profile-picker-list) { background: var(--bg-deep); border-color: var(--border-color); }
html.theme-8s@P body .profile-fav { background: var(--bg-deep); }
html.theme-8s@P body :is(.profile-picker-opt--lit, .profile-fav--on) { background: color-mix(in srgb, var(--border-color) 25%, var(--8s-deep)); }
`;
    if (current) extra += `html.theme-8s@P .grid-program.marathon.marathon--block.current { background-color: rgba(${current.join(', ')}, .16) !important; }\n`;
    if (accent) {
      const accentRgb = accent.join(', ');
      extra += `@keyframes delve-update-glow-${name} {
  0%, 100% { box-shadow: 0 0 3px 0 var(--gold), 0 0 6px 1px rgba(${accentRgb}, .35); }
  50% { box-shadow: 0 0 8px 2px var(--gold), 0 0 16px 4px rgba(${accentRgb}, .55); }
}
html.theme-8s@P[data-delve-update] [data-delve-btn] { animation-name: delve-update-glow-${name}; }
`;
    }
    return (rules + '\n' + config.variables + extra).replaceAll('@P', gate);
  }
  const PALETTE_STYLE_ID = 'delve-palette-style';   // added by applyStyle; holds the chosen palette only

  function applyPalette() {
    const look = paletteLook(settings.palette, settings.mode);
    const name = look === 'site' || keepsSiteLook() ? '' : look;
    if (name) root.setAttribute('data-delve-palette', name);
    else root.removeAttribute('data-delve-palette');
    const style = document.getElementById(PALETTE_STYLE_ID);
    if (!style || style.dataset.name === name) return;
    style.dataset.name = name;
    style.textContent = name && buildPaletteCss(name);
  }

