  // ---------------------------------------------------------------------------
  // Tube smudges: an oily film on the glass (a faint uneven haze) kept as a height map.
  // The film is invisible in a dark room; the room's light makes it shine, most under the directional glare, and its thicker
  // patches catch the light on the side facing the Light direction. The map is drawn once for a size at full Smudges, and relit when the light turns;
  // the Smudges amount only scales it, through the canvas opacity.
  // ---------------------------------------------------------------------------
  const CRT_SMUDGE_SHEEN = [232, 236, 242];   // a cool pale grey: oil gives back the room's light, not its own colour

  // A screen-blended canvas over the glass, above the dust.
  function crtMakeSmudges(tube, before) {
    const canvas = document.createElement('canvas');
    canvas.className = 'delve-crt-glass';
    canvas.style.display = 'none';
    canvas.style.mixBlendMode = 'screen';
    tube.insertBefore(canvas, before);
    return { canvas, width: 0, height: 0, inset: 0, drawKey: '', lightKey: '' };
  }

  // Seeded lattice noise: a value from 0 to 1 at each whole point, smoothed between them.
  const crtSmudgeHash = (x, y, seed) => {
    let hash = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041) | 0;
    hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
    return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
  };
  function crtSmudgeNoise(x, y, seed) {
    const left = Math.floor(x), top = Math.floor(y), fx = x - left, fy = y - top;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const upper = crtSmudgeHash(left, top, seed) + (crtSmudgeHash(left + 1, top, seed) - crtSmudgeHash(left, top, seed)) * sx;
    const lower = crtSmudgeHash(left, top + 1, seed) + (crtSmudgeHash(left + 1, top + 1, seed) - crtSmudgeHash(left, top + 1, seed)) * sx;
    return upper + (lower - upper) * sy;
  }

  // Run with each layout, after the dust, with the same sizes. Notes the film's size; crtLightSmudges has it drawn and lit.
  function crtApplySmudges(width, height, cssW, settling) {
    const { glass } = crt, smudges = glass.smudges, amount = settings.crtSmudges / 100;
    smudges.canvas.style.display = amount > 0 ? '' : 'none';
    if (!(amount > 0)) { smudges.drawKey = ''; crtBackground.memory.smudgeFilm = null; return; }
    const margin = glass.ring ? Math.round(glass.ring.margin * width / cssW) : 0;
    const drawKey = [width, height, margin].join();
    if (smudges.drawKey === drawKey || (settling && smudges.drawKey)) return;
    smudges.drawKey = drawKey;
    smudges.lightKey = '';
    smudges.width = width + 2 * margin; smudges.height = height + 2 * margin; smudges.inset = margin;
  }

  // The film's thickness at each pixel at full Smudges, about 0 to 1.
  function crtSmudgeFilm(width, height, inset) {
    const film = new Float32Array(width * height), unit = (height - 2 * inset) / 720;
    crtSmudgeHaze(film, width, height, unit);
    return film;
  }

  // Two hazes, the second with its own pattern and smaller blotches, blended by a mask of broad patches.
  const CRT_SMUDGE_FULL = 0.12, crtSmudgeThickness = amount => 0.04 + 0.08 * amount;   // haze strength at full Smudges, and at an amount
  const CRT_SMUDGE_HAZES = [{ seed: 11, size: 1 }, { seed: 21, size: 0.55 }], CRT_SMUDGE_MASK = { seed: 31, size: 2.5 };
  const crtSmudgeBlotch = (x, y, scale, { seed, size }) => {
    const at = scale / size, blotch = crtSmudgeNoise(x * at, y * at, seed) * 0.7 + crtSmudgeNoise(x * at * 3.1, y * at * 3.1, seed + 1) * 0.3;
    return blotch * blotch;
  };
  // A faint uneven haze, thicker toward the edges and the bottom. It is soft, so it is worked out every few pixels and smoothed between.
  function crtSmudgeHaze(film, width, height, unit) {
    const scale = 1 / (110 * unit), strength = CRT_SMUDGE_FULL, step = 4;
    const columns = Math.ceil(width / step) + 1, rows = Math.ceil(height / step) + 1, coarse = new Float32Array(columns * rows);
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const x = column * step, y = row * step, across = Math.abs(x / width - 0.5) * 2, down = y / height;
        const [first, second] = CRT_SMUDGE_HAZES.map(haze => crtSmudgeBlotch(x, y, scale, haze));
        const share = crtClamp((crtSmudgeNoise(x * scale / CRT_SMUDGE_MASK.size, y * scale / CRT_SMUDGE_MASK.size, CRT_SMUDGE_MASK.seed) - 0.35) / 0.3, 0, 1);
        const blotch = first + (second - first) * share * share * (3 - 2 * share);
        coarse[row * columns + column] = strength * blotch * (0.5 + 0.5 * across * across + 0.6 * down * down);
      }
    }
    for (let y = 0; y < height; y++) {
      const row = Math.floor(y / step), fy = y / step - row, upper = row * columns, lower = upper + columns;
      for (let x = 0; x < width; x++) {
        const column = Math.floor(x / step), fx = x / step - column;
        const top = coarse[upper + column] + (coarse[upper + column + 1] - coarse[upper + column]) * fx;
        const bottom = coarse[lower + column] + (coarse[lower + column + 1] - coarse[lower + column]) * fx;
        film[y * width + x] += top + (bottom - top) * fy;
      }
    }
  }

  // Run from the lighting with each layout: the film's own sheen plus the slopes that face the light, as bright as the room is lit.
  // lit and glareMask are the dust's (crtApplyLighting).
  function crtLightSmudges(angle, lit, glareMask) {
    const smudges = crt.glass.smudges, { canvas, width, height, inset } = smudges;
    if (!smudges.drawKey) return;
    const lightKey = smudges.drawKey + ',' + settings.crtLightAngle;
    if (lightKey !== smudges.lightKey) {
      smudges.lightKey = lightKey;
      crtDrawInBackground('smudges', [width, height, inset, angle], pixels => {
        if (crt.glass.smudges !== smudges || smudges.lightKey !== lightKey) return;
        canvas.width = width; canvas.height = height;
        canvas.getContext('2d').putImageData(new ImageData(pixels, width, height), 0, 0);
        canvas.style.filter = 'blur(0.35px)';
      });
    }
    // Oil does not glow: almost nothing shows in a dark room.
    const amount = settings.crtSmudges / 100, strength = (0.5 + 0.5 * amount) * crtSmudgeThickness(amount) / CRT_SMUDGE_FULL;
    canvas.style.opacity = (strength * (0.06 + 0.94 * lit)).toFixed(3);
    canvas.style.maskImage = canvas.style.webkitMaskImage = glareMask;
  }

  // The film (kept in memory for its size) lit from angle: its own sheen plus the slopes that face the light. Runs in a worker where it can.
  function crtSmudgePixels(width, height, inset, angle, memory) {
    const filmKey = [width, height, inset].join();
    if (memory.smudgeKey !== filmKey || !memory.smudgeFilm) { memory.smudgeKey = filmKey; memory.smudgeFilm = crtSmudgeFilm(width, height, inset); }
    return crtSmudgeSheen(memory.smudgeFilm, width, height, angle);
  }
  function crtSmudgeSheen(film, width, height, angle) {
    const pixels = new Uint8ClampedArray(width * height * 4);
    // Light travels along (towardX, towardY): a slope rising that way faces the light.
    const towardX = Math.cos(angle), towardY = Math.sin(angle);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const at = y * width + x, thickness = film[at];
        if (thickness < 0.004) continue;
        const facing = (film[at + 1] - film[at - 1]) * towardX + (film[at + width] - film[at - width]) * towardY;
        const shine = crtClamp(thickness * 0.9 + Math.max(0, facing) * 1.6, 0, 1);
        const pixel = at * 4;
        [pixels[pixel], pixels[pixel + 1], pixels[pixel + 2]] = CRT_SMUDGE_SHEEN;
        pixels[pixel + 3] = 255 * shine;
      }
    }
    return pixels;
  }
