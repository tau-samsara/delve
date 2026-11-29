  // ---------------------------------------------------------------------------
  // Color palettes: Teal, Pink, Dark and Coastal recolor the site's default look (theme-8s). The drawer's Palette drop-down
  // sets data-delve-palette on the page root and every palette rule needs it. Each palette's rules are built when the
  // script loads from PALETTE_TEMPLATE (40b) by shifting the site's blues and purples (and, for Pink and Dark, its orange
  // and red) to the palette's hue; `exact` fixes a source color to a chosen result.
  // ---------------------------------------------------------------------------
  const TEAL_RING = ['#1F8F88', '#1C8780', '#1A7E78', '#187670', '#166D68', '#146560', '#125C58', '#0E4A46'];
  const insetRing = (colors, step) => colors.map((color, i) => `inset 0 0 0 ${(i + 1) * step}px ${color}`).join(', ');
  const outerRing = colors => colors.slice().reverse().map((color, i) => `0 0 0 ${i + 1}px ${color}`).join(', ');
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
  --8s-blue-btn: linear-gradient(180deg, #2FA39B 0%, #17706A 60%, #0B4A44 100%);
  --8s-orange: linear-gradient(180deg, #1F8F88 0%, #187670 50%, #0E4A46 100%);
  --8s-orange-btn: linear-gradient(180deg, #2FA39B 0%, #17706A 45%, #0B4A44 100%);
  --8s-ring-btn: inset 0 0 0 1px #7FB5B0, inset 0 0 0 2px #141414;
  --8s-ring: ${insetRing(TEAL_RING, 1)};
  --8s-ring-hero: ${insetRing(TEAL_RING, 2)};
  --8s-ring-out: ${outerRing(TEAL_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 4, 6].map(i => TEAL_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 4, 6].map(i => TEAL_RING[i]))};
}
`;
  const COASTAL_RING = ['#8EA8C3', '#869FBB', '#7E97B2', '#768EA9', '#6E86A0', '#667D97', '#5E748E', '#4F6479'];
  // Coastal is a light palette, chosen by hand: cream #FFEEB3 primary (surfaces), mint #B4D7CD secondary (headers, panels), steel #8EA8C3 and orange #F47321 accents.
  const COASTAL_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #F2DE94; --bg-base: #FFEEB3; --bg-deep: #FFEEB3; --8s-strip: #B4D7CD; --8s-head: #B4D7CD; --8s-line: #C9B873;
  --8s-box: #FFF6D6; --bg-panel: #FFF6D6; --border-color: #8EA8C3; --border-bold: #8EA8C3;
  --text: #26323F; --8s-blue-1: #3E5F82; --8s-blue-2: #5B7391; --text-dim: #5B7391; --text-mid: #3B4B5C; --8s-soft: #26323F; --gold-bg: rgba(244, 115, 33, .14);
  --cyan: #2F7A68; --cyan-bg: rgba(47, 122, 104, .12); --green: #2F7A68; --red: #C42B2B; --8s-accent: #2F7A68;
  --8s-yellow: #B8420A; --gold: #B8420A; --8s-fill: linear-gradient(180deg, #F47321, #D95F12);
  --8s-dusk: linear-gradient(180deg, #FFEEB3 0%, #FFF3CC 46%, #DCE9E3 100%);
  --8s-sunset: linear-gradient(180deg, #FFEEB3 0%, #FFF0BD 50%, #FBD7B0 100%);
  --8s-rows: repeating-linear-gradient(0deg, #F5E3A0 0, #FFF3CC 136px, #FFF3CC 202px, #F5E3A0 338px);
  --8s-blue-btn: linear-gradient(180deg, #C4D4E3 0%, #8EA8C3 60%, #7690AD 100%);
  --8s-orange: linear-gradient(180deg, #FF8A3D 0%, #F47321 50%, #D95F12 100%);
  --8s-orange-btn: linear-gradient(180deg, #FF8A3D 0%, #F47321 45%, #D95F12 100%);
  --8s-ring-btn: inset 0 0 0 1px #FFF6D6, inset 0 0 0 2px #5B7391;
  --8s-ws-l: none; --8s-ws-m: none; --8s-ws-s: none;
  --8s-ring: ${insetRing(COASTAL_RING, 1)};
  --8s-ring-hero: ${insetRing(COASTAL_RING, 2)};
  --8s-ring-out: ${outerRing(COASTAL_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 4, 6].map(i => COASTAL_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 4, 6].map(i => COASTAL_RING[i]))};
}
`;
  // Coastal is light: text the site fixes to white needs the dark text color (body raises the specificity above the site's rules).
  const COASTAL_RULES = `
html.theme-8s@P, html.theme-8s@P body, html.theme-8s@P .about-copy { color: var(--text); }
html.theme-8s@P body :is(.app-box-title, .bbtn-outline, .header-nav-item, .header-signin, .header-user, .prevue-header-clock, .player-channel-num, .view-switch-key, .dvr-rw-btn, .dvr-ff-btn, .vcr-elapsed, .player-upcoming-title, .guide-ctrl-ch, .guide-ctrl-ch-word, .player-live, .player-viewers-num, .guide-info-now-title, .guide-info-upcoming-title, .guide-channel-btn, .grid-program-title, .grid-program.current .grid-program-title, .key-word, .player-spelunk-btn, .guide-watch-btn, .sb-left, .sb-right, .sched-dial-name, .sched-key, .sched-key--lit, .sched-pick-select, .directory-card-desc, .directory-card-now-title, .bbtn-gold) { color: var(--text); }
html.theme-8s@P body .grid-row.highlighted .grid-channel-info :is(.grid-channel-num, .grid-channel-name-text, .grid-channel-viewers) { color: var(--text); }
html.theme-8s@P :is(.bbtn-outline, .bbtn-gold) { color: var(--text); }
html.theme-8s@P .popup-toggle-btn--on { color: var(--text); background: var(--8s-orange-btn); }
html.theme-8s@P .popup-toggle-btn:not(.popup-toggle-btn--on) { color: var(--text-mid); }
html.theme-8s@P body .tvma-tag { color: var(--red); }
`;
  const DARK_GOLD = [217, 154, 43], DARK_GOLD_DEEP = [176, 122, 24];
  const PALETTE_CONFIGS = {
    teal: {
      hue: 175, satScale: 1, satMin: 0.45, lightScale: 1, purpleTo: 300, warm: false,
      exact: {
        '38,82,178': [31, 143, 136], '38,76,167': [28, 135, 128], '37,70,155': [26, 126, 120], '37,64,143': [24, 118, 112],
        '36,58,131': [22, 109, 104], '36,52,120': [20, 101, 96], '35,48,110': [18, 92, 88], '35,44,100': [14, 74, 70],
        '226,133,58': [95, 208, 200], '128,128,255': [79, 179, 171], '255,255,0': [255, 179, 71], '217,180,0': [217, 142, 34],
      },
      variables: TEAL_VARIABLES, paper: '#F0F7F7', paperText: '#0B2E2C', photoFilter: 'hue-rotate(-35deg)',
    },
    pink: {
      hue: 328, satScale: 1, satMin: 0.9, lightScale: 1.15, keepLight: true, purpleTo: 340, warm: true, exact: {},
      variables: '', paper: '#FBF0F6', paperText: '#2A0F1C', photoFilter: 'hue-rotate(110deg)',
    },
    dark: {
      hue: 220, satScale: 0.1, satMin: 0.02, lightScale: 0.85, purpleTo: 340, warm: true,
      exact: {   // the yellow and gold become one muted gold; the site's reds (live dot, TV-MA tag) stay red
        '255,255,0': DARK_GOLD, '255,230,0': DARK_GOLD, '232,184,58': DARK_GOLD, '212,168,67': DARK_GOLD, '217,180,0': DARK_GOLD_DEEP, '201,148,24': DARK_GOLD_DEEP,
        '255,48,48': [255, 48, 48], '255,40,80': [255, 40, 80], '255,140,140': [255, 140, 140],
      },
      variables: '', paper: '#EEEEEF', paperText: '#1E1F21', photoFilter: 'grayscale(1)',
    },
    coastal: {
      hue: 46, satScale: 0.5, satMin: 0.25, lightScale: 1, invertLightness: true, purpleTo: 300, warm: false,
      exact: {
        '38,82,178': [142, 168, 195], '38,76,167': [134, 159, 187], '37,70,155': [126, 151, 178], '37,64,143': [118, 142, 169],
        '36,58,131': [110, 134, 160], '36,52,120': [102, 125, 151], '35,48,110': [94, 116, 142], '35,44,100': [79, 100, 121],
        '226,133,58': [244, 115, 33], '128,128,255': [142, 168, 195], '255,255,0': [184, 66, 10], '217,180,0': [191, 87, 24],
      },
      variables: COASTAL_VARIABLES + COASTAL_RULES, paper: '#FFF8E1', paperText: '#26323F', photoFilter: 'none',
    },
  };
  const PALETTE_NAMES = ['teal', 'pink', 'dark', 'coastal'];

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
    // Hand rules: the offer panel's paper, text and photo, the marathon cell, and Delve's own yellow touches.
    const current = mappedColor('128,128,255'), accent = mappedColor('255,255,0');
    let extra = `
html.theme-8s@P .hp-newspaper-ad::before { background: ${config.paper} !important; }
html.theme-8s@P .hp-ad-header, html.theme-8s@P .hp-ad-nb, html.theme-8s@P .hp-ad-line { color: ${config.paperText} !important; }
html.theme-8s@P .hp-ad-image { filter: ${config.photoFilter}; }
`;
    if (current) extra += `html.theme-8s@P .grid-program.marathon.marathon--block.current { background-color: rgba(${current.join(', ')}, .16) !important; }\n`;
    if (accent) {
      const accentRgb = accent.join(', ');
      extra += `html.theme-8s@P .delve-wide-row .grid-program.current { background: rgba(${accentRgb}, .16) !important; }
@keyframes delve-now-glow-${name} {
  0%, 100% { box-shadow: 0 0 0 1px rgba(0, 0, 0, .45), 0 0 5px 0 rgba(${accentRgb}, .35); }
  50% { box-shadow: 0 0 0 1px rgba(0, 0, 0, .45), 0 0 9px 1px rgba(${accentRgb}, .6); }
}
html.theme-8s@P .delve-now { animation-name: delve-now-glow-${name}; }
@keyframes delve-update-glow-${name} {
  0%, 100% { box-shadow: 0 0 3px 0 var(--gold), 0 0 6px 1px rgba(${accentRgb}, .35); }
  50% { box-shadow: 0 0 8px 2px var(--gold), 0 0 16px 4px rgba(${accentRgb}, .55); }
}
html.theme-8s@P[data-delve-update] [data-delve-btn] { animation-name: delve-update-glow-${name}; }
`;
    }
    return (rules + '\n' + config.variables + extra).replaceAll('@P', gate);
  }
  const allPaletteCss = () => PALETTE_NAMES.map(buildPaletteCss).join('\n');

  let paletteWas = 'site';
  function applyPalette() {
    const look = paletteLook(settings.palette, settings.mode);
    if (look === 'site') root.removeAttribute('data-delve-palette');
    else root.setAttribute('data-delve-palette', look);
    if (look !== paletteWas) wide.sig = '';   // the extended guide copies the guide's colors when built: rebuild it
    paletteWas = look;
  }

