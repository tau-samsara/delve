
  // Tube's signal type (from v3): the picture as it reaches the set. S-Video and Composite smear the color sideways (less
  // detail in the color than in the brightness) and delay it; Composite also shows dot crawl, the shimmer where color and
  // brightness are not fully separated. Drawn on the small canvas (one pixel per dot along each line) before the scanlines.
  // luma and chroma are how many pixels across each is kept (luma 0: untouched); delay is in chroma pixels; crawl is the strength;
  // noise is how strongly faint snow (the same grain as the static between channels) is laid over the picture, RF only.
  const CRT_SIGNAL_TYPES = {
    svideo: { luma: 0, chroma: 160, delay: 0, crawl: 0 },
    composite: { luma: 370, chroma: 140, delay: 1.5, crawl: 0.45 },
    rf: { luma: 280, chroma: 110, delay: 2, crawl: 0.55, noise: 0.09 },
  };
  const CRT_SUBCARRIER = 190, CRT_CRAWL_PERIOD = 10;
  let crtCrawlPattern = null;
  // A two-line tile of hues; each line is half a period behind the one above, which is what makes the crawl.
  function crtBuildCrawlTile() {
    const tile = document.createElement('canvas');
    tile.width = CRT_CRAWL_PERIOD; tile.height = 2;
    const context = tile.getContext('2d');
    for (let y = 0; y < 2; y++) {
      for (let x = 0; x < CRT_CRAWL_PERIOD; x++) {
        context.fillStyle = 'hsl(' + Math.round(((x / CRT_CRAWL_PERIOD + y / 2) % 1) * 360) + ', 100%, 50%)';
        context.fillRect(x, y, 1, 1);
      }
    }
    return tile;
  }
  function crtSignalCanvases() {
    if (!crt.signal) {
      const make = () => { const canvas = document.createElement('canvas'); return { canvas, context: canvas.getContext('2d') }; };
      crt.signal = { luma: make(), chroma: make(), edges: make(), inverse: make(), echo: make(), crawlPhase: 0 };
    }
    return crt.signal;
  }
  // Ghosting: a faint copy of the picture a few pixels to the right, as from a reflected signal.
  function crtDrawGhost() {
    const { small, smallCtx } = crt, signal = crtSignalCanvases(), echo = signal.echo;
    if (echo.canvas.width !== small.width || echo.canvas.height !== small.height) { echo.canvas.width = small.width; echo.canvas.height = small.height; }
    echo.context.globalCompositeOperation = 'copy';
    echo.context.drawImage(small, 0, 0);
    smallCtx.globalCompositeOperation = 'source-over';
    smallCtx.globalAlpha = settings.crtGhost / 100;
    smallCtx.drawImage(echo.canvas, settings.crtGhostOffset, 0);
    smallCtx.globalAlpha = 1;
  }
  function crtApplySignal() {
    if (settings.crtGhost > 0) crtDrawGhost();
    const signal = CRT_SIGNAL_TYPES[settings.crtSignal];
    if (!signal) return;
    const { small, smallCtx } = crt, width = small.width, height = small.height;
    const { luma, chroma, edges, inverse } = crtSignalCanvases();
    const crawl = signal.crawl > 0;
    if (crawl) {
      // The edges: where the picture changes color from one dot to the next, as the color carrier would pick them up.
      const edgeWidth = Math.min(width, CRT_SUBCARRIER * 4);
      for (const layer of [edges, inverse]) {
        if (layer.canvas.width !== edgeWidth || layer.canvas.height !== height) { layer.canvas.width = edgeWidth; layer.canvas.height = height; }
      }
      const edge = edges.context, flipped = inverse.context;
      edge.globalCompositeOperation = 'copy';
      edge.imageSmoothingEnabled = true;
      edge.imageSmoothingQuality = 'low';
      edge.drawImage(small, 0, 0, edgeWidth, height);
      edge.globalCompositeOperation = 'difference';
      edge.drawImage(small, 2, 0, edgeWidth, height);
      edge.globalCompositeOperation = 'saturation';
      edge.fillStyle = '#808080';
      edge.fillRect(0, 0, edgeWidth, height);
      flipped.globalCompositeOperation = 'copy';
      flipped.drawImage(edges.canvas, 0, 0);
      flipped.globalCompositeOperation = 'difference';
      flipped.fillStyle = '#fff';
      flipped.fillRect(0, 0, edgeWidth, height);
      edge.globalCompositeOperation = 'multiply';
      crtCrawlPattern = crtCrawlPattern || edge.createPattern(crtBuildCrawlTile(), 'repeat');
      crt.signal.crawlPhase = (crt.signal.crawlPhase + 1) % 2;
      edge.translate(crt.signal.crawlPhase * CRT_CRAWL_PERIOD / 2, 0);
      edge.fillStyle = crtCrawlPattern;
      edge.fillRect(-CRT_CRAWL_PERIOD, 0, edgeWidth + CRT_CRAWL_PERIOD, height);
      edge.setTransform(1, 0, 0, 1, 0, 0);
    }
    // Each part kept at its own width: the picture shrunk across, then drawn back out wider.
    const shrink = (pixels, layer) => {
      const shrunk = Math.max(1, Math.min(width, Math.round(pixels)));
      if (layer.canvas.width !== shrunk || layer.canvas.height !== height) { layer.canvas.width = shrunk; layer.canvas.height = height; }
      layer.context.globalCompositeOperation = 'copy';
      layer.context.imageSmoothingEnabled = true;
      layer.context.imageSmoothingQuality = 'high';
      layer.context.drawImage(small, 0, 0, shrunk, height);
    };
    const lumaPixels = signal.luma && signal.luma < width ? signal.luma : 0;
    shrink(lumaPixels || width, luma);
    shrink(signal.chroma, chroma);
    const shift = signal.delay ? (signal.delay / (lumaPixels || signal.chroma)) * width : 0;
    smallCtx.globalCompositeOperation = 'copy';
    smallCtx.imageSmoothingEnabled = true;
    smallCtx.imageSmoothingQuality = 'low';
    smallCtx.drawImage(chroma.canvas, shift, 0, width, height);
    if (shift > 0) {
      smallCtx.globalCompositeOperation = 'destination-over';
      smallCtx.drawImage(chroma.canvas, 0, 0, width, height);
    }
    smallCtx.globalCompositeOperation = 'luminosity';
    smallCtx.drawImage(luma.canvas, 0, 0, width, height);
    if (crawl) {
      smallCtx.globalAlpha = signal.crawl;
      smallCtx.globalCompositeOperation = 'multiply';
      smallCtx.drawImage(inverse.canvas, 0, 0, width, height);
      smallCtx.globalCompositeOperation = 'lighter';
      smallCtx.drawImage(edges.canvas, 0, 0, width, height);
      smallCtx.globalAlpha = 1;
    }
    smallCtx.globalCompositeOperation = 'source-over';
    if (signal.noise) crtDrawSignalNoise(signal.noise);
  }
  // A random piece of a snow tile, wrapped round its edges, over the picture's area only.
  function crtDrawSignalNoise(strength) {
    crtSnowTiles = crtSnowTiles || crtBuildSnow();
    const { small, smallCtx, target } = crt;
    const tile = crtSnowTiles[Math.floor(Math.random() * CRT_SNOW_TILES)];
    const startX = Math.floor(Math.random() * CRT_SNOW_GRAINS), startY = Math.floor(Math.random() * CRT_SNOW_ROWS);
    const left = target.x * small.width, top = target.y * small.height, width = target.w * small.width, height = target.h * small.height;
    smallCtx.globalAlpha = strength;
    for (const [sourceX, sourceWidth, offsetX] of [[startX, CRT_SNOW_GRAINS - startX, 0], [0, startX, CRT_SNOW_GRAINS - startX]]) {
      for (const [sourceY, sourceHeight, offsetY] of [[startY, CRT_SNOW_ROWS - startY, 0], [0, startY, CRT_SNOW_ROWS - startY]]) {
        if (sourceWidth > 0 && sourceHeight > 0) smallCtx.drawImage(tile, sourceX, sourceY, sourceWidth, sourceHeight, left + offsetX / CRT_SNOW_GRAINS * width, top + offsetY / CRT_SNOW_ROWS * height, sourceWidth / CRT_SNOW_GRAINS * width, sourceHeight / CRT_SNOW_ROWS * height);
      }
    }
    smallCtx.globalAlpha = 1;
  }
