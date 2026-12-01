  // ---------------------------------------------------------------------------
  // Mode: Auto, Light or Dark. Each palette lists the looks it has per mode in PALETTE_LOOKS (a look is a key of
  // PALETTE_CONFIGS, or 'site' for the site's own colors). A palette without the wanted mode keeps its other look, so
  // adding a variant is one entry here plus its config in 40a.
  // ---------------------------------------------------------------------------
  const PALETTE_LOOKS = {
    site: { dark: 'site' },
    teal: { dark: 'teal', light: 'teal-light' },
    pink: { dark: 'pink', light: 'pink-light' },
    dark: { dark: 'dark', light: 'dark-light' },
    coastal: { dark: 'coastal-dark', light: 'coastal' },
    'stormy-morning': { dark: 'stormy-morning', light: 'stormy-morning-light' },
    matinee: { dark: 'matinee', light: 'matinee-light' },
    lichen: { dark: 'lichen', light: 'lichen-light' },
    driftwood: { dark: 'driftwood', light: 'driftwood-light' },
  };
  const darkScheme = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  const systemMode = () => (darkScheme && !darkScheme.matches ? 'light' : 'dark');   // no preference known: the site's own look is dark

  // The look to show for a palette and mode.
  function paletteLook(palette, mode) {
    const looks = PALETTE_LOOKS[palette] || {};
    const wanted = mode === 'auto' ? systemMode() : mode;
    return looks[wanted] || looks[wanted === 'dark' ? 'light' : 'dark'] || palette;
  }

  if (darkScheme) darkScheme.addEventListener('change', () => { if (settings.mode === 'auto') applyPalette(); });
