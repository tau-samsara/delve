  // ---------------------------------------------------------------------------
  // Cable box look: the CSS every screen shares (sizes, colors, shadows, where the picture is), the aspect ratios
  // and the guide color palettes.
  // 14-cablebox.js returns before this file runs, so it holds hoisted functions only.
  // ---------------------------------------------------------------------------
  function cableBoxCss() {
    return `
html.delve-cablebox, html.delve-cablebox body { background: #000 !important; overflow: hidden !important; }
/* The look of every Cable box screen; the palette colors here are Topaz Blue's, and the kept palette replaces them.
   The Cable box screen is --cb-width by --cb-height, centered in the room there is (the window, less the touch bar on a phone, 98): all of it, or the chosen aspect ratio.
   --cb-u is 1% of its height, less when narrower than 4:3. */
html.delve-cablebox {
  --cb-window-height: 100vh; --cb-room-width: 100vw; --cb-room-height: var(--cb-window-height);
  --cb-width: var(--cb-room-width); --cb-height: var(--cb-room-height);
  --cb-left: calc((var(--cb-room-width) - var(--cb-width)) / 2); --cb-top: calc((var(--cb-room-height) - var(--cb-height)) / 2);
  --cb-right: calc(100vw - var(--cb-left) - var(--cb-width)); --cb-bottom: calc(var(--cb-window-height) - var(--cb-top) - var(--cb-height));
  --cb-center-x: calc(var(--cb-room-width) / 2); --cb-center-y: calc(var(--cb-room-height) / 2);
  --cb-u: min(var(--cb-height) / 100, var(--cb-width) * 0.0075);
  --cb-font: Verdana, Geneva, sans-serif; --cb-weight: normal;
  --cb-text: #cfe9f6;
  --cb-bar: #094071; --cb-divider: #03060c; --cb-info-dark: #16272f; --cb-info-light: #376594; --cb-info-text: #e6e8ea;
  --cb-program: #033e6e; --cb-movie: #3a2050; --cb-marathon: #17503a; --cb-mature: #5a1f2b; --cb-offline: #3d444c; --cb-offline-text: #aebac2; --cb-button: #385c95; --cb-channel: #89aad1; --cb-channel-text: #040e28;
  --cb-channel-edge: color-mix(in srgb, var(--cb-channel), #fff 80%);
  --cb-text-shadow: calc(var(--cb-u) * 0.25) calc(var(--cb-u) * 0.25) 0 #000;   /* light text, arrows and the key line */
  --cb-large-shadow: calc(var(--cb-u) * 0.4) calc(var(--cb-u) * 0.4) 0 #000;   /* light icons, large text and square buttons */
  --cb-icon-shadow: var(--cb-large-shadow);
  --cb-line: #89aad1; --cb-reaction: #67a7f3; --cb-highlight: #f5f6b6; --cb-highlight-text: #060801;
  --cb-hints-top: #396192; --cb-hints-bottom: #203649;
  --cb-size-name: calc(var(--cb-u) * 8); --cb-size-text: calc(var(--cb-u) * 3.8);
  --cb-size-hint: calc(var(--cb-u) * 2.8);
  --cb-divider-width: calc(var(--cb-u) * 0.7); --cb-line-width: calc(var(--cb-u) * 0.35);
  --cb-header-height: 43.4%; --cb-header-rows: 44.7% 1fr; --cb-picture-width: calc(var(--cb-width) * 0.398); --cb-actions-height: 22.4%;
  --cb-text-left: calc(var(--cb-width) * 0.06); --cb-text-right: calc(var(--cb-picture-width) + var(--cb-u));   /* clear of the picture */
  --cb-bar-padding: 0 var(--cb-text-right) calc(var(--cb-u) * 2) var(--cb-text-left); --cb-bar-gap: calc(var(--cb-u) * 1.2);
  --cb-info-padding: calc(var(--cb-u) * 0.4) var(--cb-text-right) 0 var(--cb-text-left); --cb-info-gap: 0 calc(var(--cb-u) * 2); --cb-info-line-height: 1.2;
  --cb-heading-icon-size: 1.2em; --cb-heading-icon-gap: 0.3em; --cb-cell-indent: calc(var(--cb-u) * 0.5);
  --cb-list-icon-size: 1.3em; --cb-list-icon-gap: calc(var(--cb-u) * 3.4); --cb-list-indent: calc(var(--cb-u) * 1.9);
  --cb-edge-width: calc(var(--cb-u) * 0.55); --cb-tick-width: calc(var(--cb-u) * 0.5);
}
html.delve-cablebox.delve-cablebox-aspect { --cb-width: min(var(--cb-room-width), var(--cb-room-height) * var(--cb-aspect)); --cb-height: min(var(--cb-room-height), var(--cb-room-width) / var(--cb-aspect)); }
html.delve-cablebox body { visibility: hidden !important; }
html.delve-cablebox body > [class^="delve-cablebox-"] { text-shadow: var(--cb-text-shadow); }   /* not the one the site's theme puts on body */
html.delve-cablebox body > :is(.delve-cablebox-volume, .delve-cablebox-status) { text-shadow: none; }
html.delve-cablebox body > [class^="delve-cablebox-"] svg { filter: drop-shadow(var(--cb-icon-shadow)); text-shadow: none; }   /* letters in an icon get only the icon's shadow */
:is(.delve-cablebox-key-line, .delve-cablebox-mouse-icon, .delve-cablebox-more-icon, .delve-cablebox-main-more-arrow, .delve-cablebox-guide-arrow, .delve-cablebox-guide-earlier, .delve-cablebox-list-arrow, .delve-cablebox-favorites-arrow, .delve-cablebox-search-key, .delve-cablebox-name-key) { --cb-icon-shadow: var(--cb-text-shadow); }
/* Not on dark or dimmed icons, the television's own display, the channels' icons or the site's reactions. */
:is([class*="--on"]:not(.delve-cablebox-search-key--on, .delve-cablebox-name-key--on), .delve-cablebox-keyword-button--off, .delve-cablebox-guide-channel, .delve-cablebox-volume, [class$="-channel-icon"], .delve-cablebox-guide-about-icon, .delve-cablebox-favorites-icon) { --cb-icon-shadow: 0 0 0 transparent; }
.delve-cablebox-icons { display: inline-flex; align-items: center; gap: 0.2em; }
.delve-cablebox-badge { flex: none; height: 1.12em; }
:is(.delve-cablebox-icons, .delve-cablebox-badge)[hidden] { display: none; }
.delve-cablebox-more-icon { width: calc(var(--cb-u) * 3.6); height: calc(var(--cb-u) * 3.6); }
/* The name sits a little above the clock's line. */
:is(.delve-cablebox-guide-name, .delve-cablebox-main-name, .delve-cablebox-program-name, .delve-cablebox-list-name, .delve-cablebox-favorites-name, .delve-cablebox-keybindings-name, .delve-cablebox-search-name, .delve-cablebox-lists-site) {
  position: relative; top: calc(var(--cb-u) * -1.3); text-shadow: var(--cb-large-shadow);
}
html.delve-cablebox .stage-video-wrap {
  visibility: visible !important; position: fixed !important; inset: var(--cb-top) var(--cb-right) var(--cb-bottom) var(--cb-left) !important; z-index: 2147483646 !important;
  width: var(--cb-width) !important; height: var(--cb-height) !important; min-height: 0 !important; max-width: none !important; max-height: none !important;
  margin: 0 !important; padding: 0 !important; border: 0 !important; border-radius: 0 !important;
  box-shadow: none !important; transform: none !important; aspect-ratio: auto !important; background: #000 !important;
}
/* The picture in the header the guide, menus and program screens share. */
html.delve-cablebox:is(.delve-cablebox-guide-open, .delve-cablebox-main-open, .delve-cablebox-program-open, .delve-cablebox-airtimes-open, .delve-cablebox-list-open) .stage-video-wrap {
  left: calc(var(--cb-left) + var(--cb-width) - var(--cb-picture-width)) !important; top: var(--cb-top) !important; right: auto !important; bottom: auto !important;
  width: var(--cb-picture-width) !important; height: calc(var(--cb-height) * 0.434) !important; box-sizing: border-box !important;
}
html.delve-cablebox :is(.stage-video-wrap, .stage-pic) > * { visibility: hidden !important; }
html.delve-cablebox :is(.stage-video-wrap, .stage-pic) > :is(.stage-video, .bump-renderer, .up-next-card) { visibility: visible !important; }
html.delve-cablebox :is(.stage-video-wrap, .stage-pic) > .stage-video-second:not(.stage-video-second--on) { visibility: hidden !important; }   /* the site's idle player for paired commercials */
html.delve-cablebox :is(.stage-video-wrap, .stage-pic) > .stage-video {
  position: absolute !important; inset: 0 !important; width: 100% !important; height: 100% !important;
  object-fit: contain !important; background: #000 !important;
}
html.delve-cablebox .stage-video-wrap.switching .stage-video { visibility: hidden !important; }
html.delve-cablebox, html.delve-cablebox * { cursor: default !important; }
html.delve-cablebox { -webkit-user-select: none; user-select: none; }
html.delve-cablebox:not(.delve-cablebox-idle) a[href] { cursor: pointer !important; }
html.delve-cablebox.delve-cablebox-idle, html.delve-cablebox.delve-cablebox-idle * { cursor: none !important; }
`;
  }
  // Cable Box Setup's aspect ratios; the first is the default and fills the window.
  function cableBoxAspects() {
    return [{ key: 'auto', name: 'Auto', ratio: null }, { key: '16:9', name: '16:9', ratio: 16 / 9 }, { key: '4:3', name: '4:3', ratio: 4 / 3 }];
  }
  // The guide color palettes: 13 sampled from an Explorer guide's Guide Colors Setup, then Delve's own; the first is the default.
  // Each sets the theme's palette colors; the guide's channel cells and grid lines take the menu's button border.
  // Program cells keep one blue in every palette.
  function cableBoxPalettes() {
    return [   // key (saved), name, top bar, panel top, panel bottom, button fill, button border, bottom strip top and bottom, text, floating reactions (the button border unless given)
      ['topaz-blue', 'Topaz Blue', '#094071', '#16272f', '#376594', '#385c95', '#89aad1', '#396192', '#203649', '#cfe9f6', '#67a7f3'],
      ['navy-blue', 'Navy Blue', '#202741', '#0c0f1c', '#272c59', '#333659', '#a1a6bb', '#2a2f53', '#151a2e', '#e0e2f0', '#8a98d2'],
      ['big-sky-blue', 'Big Sky Blue', '#205f82', '#051d26', '#195676', '#326a8c', '#7aa7bc', '#1a5677', '#0e2f3d', '#cbe9f3', '#56b4e1'],
      ['peacock-blue', 'Peacock Blue', '#074151', '#17272f', '#40688e', '#345d81', '#87abc0', '#3d6a8b', '#1e3b4a', '#cee8ed', '#66b4e1'],
      ['pewter', 'Pewter', '#202741', '#0d1017', '#1e2137', '#3a3a4e', '#9ba0b4', '#1d2137', '#0e151c', '#dfe2ed', '#8392cc'],
      ['black-onyx', 'Black Onyx', '#4c5149', '#171c16', '#464b45', '#2e3032', '#a2a7a1', '#454a44', '#282823', '#e6e6e2', '#9fab9c'],
      ['eggplant', 'Eggplant', '#2f2b42', '#050c0f', '#17152e', '#3d394d', '#a7a3b5', '#19152a', '#0d0f15', '#e5e2ec', '#9b8eca'],
      ['purple-royale', 'Purple Royale', '#3b2251', '#161420', '#473257', '#53396a', '#ad9ec1', '#483059', '#261d33', '#e9ddf1', '#a985da'],
      ['burgundy', 'Burgundy', '#4a2131', '#140f10', '#482638', '#583340', '#b49ba7', '#492736', '#26161c', '#eedbe5', '#cc83a6'],
      ['mountain-silver', 'Mountain Silver', '#294853', '#141d1b', '#385862', '#435d6b', '#93a8b0', '#3b5662', '#202f35', '#d6e7ec', '#79b4ca'],
      ['arctic-silver', 'Arctic Silver', '#495d98', '#202b2f', '#5a70a7', '#54638d', '#8c9dc2', '#5c70a5', '#343e50', '#d7e4f6', '#6d91e1'],
      ['evergreen', 'Evergreen', '#0a514a', '#041d15', '#064b40', '#08584f', '#83b8b4', '#064a40', '#072a22', '#c8eae6', '#62d9d0'],
      ['sage', 'Sage', '#416030', '#151f0f', '#375626', '#546e3c', '#93ab85', '#3a5627', '#1e2e13', '#e2ebd1', '#8bc967'],
      ['copper', 'Copper', '#5a341f', '#1c120c', '#7a4b2e', '#7d4d30', '#c9a288', '#744729', '#33200f', '#f5e3d4'],
      ['cherry-red', 'Cherry Red', '#661c22', '#1d0b0c', '#842b31', '#8a3036', '#cf9a9a', '#7c282e', '#360f12', '#f7dedd'],
      ['harvest-gold', 'Harvest Gold', '#57471a', '#1a160a', '#746026', '#766127', '#c8b782', '#6e5a22', '#2f270f', '#f4ecce'],
      ['dusty-rose', 'Dusty Rose', '#6b3550', '#1d1017', '#874868', '#8a4b6b', '#d0a4ba', '#7f4361', '#381b2a', '#f7dfeb'],
      ['hot-pink', 'Hot Pink', '#a80f63', '#2b0419', '#b81a70', '#c2207a', '#ff9ccf', '#b81a70', '#4d0a2e', '#ffe6f3'],
      ['tangerine', 'Tangerine', '#9c3f06', '#2a1002', '#a8470a', '#b3500f', '#ffb57a', '#a8470a', '#471c03', '#fff0e2'],
      ['slime-green', 'Slime Green', '#2c6a0c', '#0c1f04', '#317210', '#3a7d14', '#a6e86a', '#317210', '#143305', '#efffdc'],
      ['electric-violet', 'Electric Violet', '#4d1fa8', '#12052e', '#5c2cc0', '#6636cc', '#bfa3ff', '#5c2cc0', '#220d50', '#efe6ff'],
    ].map(([key, name, bar, panelTop, panelBottom, button, border, stripTop, stripBottom, text, reaction = border]) => ({ key, name, colors: {
      bar, 'info-dark': panelTop, 'info-light': panelBottom, button, channel: border,
      line: border, 'hints-top': stripTop, 'hints-bottom': stripBottom, text, reaction,
    } }));
  }
