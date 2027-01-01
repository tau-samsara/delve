
  // A redraw that is not a new video frame (a layout, the static, the text) waits until a video frame's time has passed since
  // the last draw, so the tube never redraws faster than the video.
  function scheduleCrtRender() {
    if (!crt || crt.renderTimer) return;
    const wait = crt.lastRenderAt + crt.frameMs - performance.now();
    if (wait <= 4) { renderCrt(); return; }
    crt.renderTimer = setTimeout(() => { if (!crt) return; crt.renderTimer = 0; scheduleCrtRender(); }, wait);
  }

  // Per video frame: video into a picture-sized canvas, the scan lines on it, the mesh warp onto the visible canvas.
  function renderCrt() {
    if (!crt || !crt.ready || (crt.video.readyState < 2 && !crt.snow && !crt.text && !crt.cover)) return;
    crt.lastRenderAt = performance.now();
    if (!crt.video.seeking) crt.position = crt.video.currentTime;
    const { video, small, smallCtx, canvas, ctx, pic, picCtx, mesh, ey, phase, lineLocked } = crt;
    smallCtx.globalCompositeOperation = 'source-over';
    smallCtx.fillStyle = '#000';
    smallCtx.fillRect(0, 0, small.width, small.height);
    smallCtx.imageSmoothingEnabled = true;
    smallCtx.imageSmoothingQuality = small.height < video.videoHeight || small.width < video.videoWidth ? 'high' : 'low';
    const { source, target } = crt, videoWidth = video.videoWidth, videoHeight = video.videoHeight;
    if (crt.snow && crtVcr()) { smallCtx.fillStyle = CRT_VCR_BLUE; smallCtx.fillRect(0, 0, small.width, small.height); }
    else if (crt.snow) crtDrawSnow(smallCtx, small, crt.lastRenderAt);
    else if (crt.cover) crtDrawBump(smallCtx, small);
    else smallCtx.drawImage(video, source.x * videoWidth, source.y * videoHeight, source.w * videoWidth, source.h * videoHeight, target.x * small.width, target.y * small.height, target.w * small.width, target.h * small.height);
    if (!crt.snow) crtApplySignal();
    const W = canvas.width, H = canvas.height;
    const flat = mesh ? picCtx : ctx;
    flat.globalCompositeOperation = 'source-over';
    flat.fillStyle = '#000';
    flat.fillRect(0, 0, W, H);
    flat.imageSmoothingEnabled = true;
    flat.imageSmoothingQuality = 'low';
    const lineHeight = H / ey;
    const offset = lineLocked ? -phase * lineHeight : 0, drawnHeight = lineLocked ? H + lineHeight : H;
    let line = small;
    if (small.width < W && crt.wider.width === W) {
      const { wideCtx, widerCtx, wide, wider } = crt;
      wideCtx.globalCompositeOperation = 'copy';
      wideCtx.imageSmoothingEnabled = false;
      wideCtx.drawImage(small, 0, 0, wide.width, wide.height);
      widerCtx.globalCompositeOperation = 'copy';
      widerCtx.imageSmoothingEnabled = true;
      widerCtx.imageSmoothingQuality = 'low';
      widerCtx.drawImage(wide, 0, 0, wider.width, wider.height);
      line = wider;
    }
    const lockProgress = (crt.lastRenderAt - crt.lockStart) / crtLockMs();
    if (crt.locking && crtVcr()) crtDrawTracking(flat, line, W, offset, drawnHeight, lockProgress, crt.lastRenderAt);
    else if (crt.locking) crtDrawRoll(flat, line, W, offset, drawnHeight, lockProgress);
    else flat.drawImage(line, 0, offset, W, drawnHeight);
    if (crt.textImage) flat.drawImage(crt.textImage, 0, offset, W, drawnHeight);
    if (crt.captionImage) flat.drawImage(crt.captionImage, 0, offset, W, drawnHeight);
    crtDrawWatermark(flat, W, H);
    if (mesh) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, H);
      crtDrawMesh(ctx, pic, mesh);
    }
    crtRenderFringe();
    crtRenderAfterglow(crt.lastRenderAt);
    crtRenderBurnIn(crt.lastRenderAt);
    crtRenderBloom();
    crtRenderGlass();
    crtRenderGlow(crt.lastRenderAt);
  }

  // Color fringing: the red picture is drawn a little smaller and the blue a little larger than the green, so they drift apart toward the edges.
  function crtRenderFringe() {
    if (!(crt.fringe > 0)) return;
    const { ctx, canvas, fringe } = crt, W = canvas.width, H = canvas.height;
    for (const [layerCtx, scale, color] of [[crt.fringeRedCtx, 1 / (1 + fringe), '#f00'], [crt.fringeBlueCtx, 1 / (1 - fringe), '#00f']]) {
      const width = W * scale, height = H * scale;
      layerCtx.globalCompositeOperation = 'copy';
      layerCtx.fillStyle = '#000';
      layerCtx.fillRect(0, 0, W, H);
      layerCtx.globalCompositeOperation = 'source-over';
      layerCtx.imageSmoothingEnabled = true;
      layerCtx.imageSmoothingQuality = 'low';
      layerCtx.drawImage(canvas, (W - width) / 2, (H - height) / 2, width, height);
      layerCtx.globalCompositeOperation = 'multiply';
      layerCtx.fillStyle = color;
      layerCtx.fillRect(0, 0, W, H);
    }
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = '#0f0';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(crt.fringeRed, 0, 0);
    ctx.drawImage(crt.fringeBlue, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
  }

  // Afterglow: the picture is kept in a second canvas that fades toward black over the set time; the brighter of the two is shown.
  function crtRenderAfterglow(now) {
    const fade = settings.crtAfterglow;
    if (!(fade > 0)) { crt.trailAt = 0; return; }
    const { ctx, canvas, trail, trailCtx } = crt;
    const kept = crt.trailAt ? Math.min(1, Math.exp(-(now - crt.trailAt) / fade)) : 0;
    trailCtx.globalCompositeOperation = 'source-over';
    trailCtx.fillStyle = 'rgba(0,0,0,' + (1 - kept).toFixed(4) + ')';
    trailCtx.fillRect(0, 0, trail.width, trail.height);
    trailCtx.globalCompositeOperation = 'lighten';
    trailCtx.drawImage(canvas, 0, 0);
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(trail, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    crt.trailAt = now;
    // A paused picture keeps redrawing until the trail has faded; only a new frame extends that.
    if (crt.video.currentTime !== crt.trailTime) { crt.trailTime = crt.video.currentTime; crt.trailUntil = now + 6 * fade; }
    startCrtOverlayLoop();
  }

  // Burn-in: a small canvas slowly averages the picture (a sample every 250 ms, each worth 0.4%); its inverse is multiplied over the picture,
  // so areas that were lit for long come out darker. Only a new frame adds to it, and a channel's static does not.
  const CRT_BURN_WIDTH = 160, CRT_BURN_HEIGHT = 120, CRT_BURN_SAMPLE_MS = 250, CRT_BURN_WEIGHT = 0.004;
  function crtRenderBurnIn(now) {
    const amount = settings.crtBurnIn / 100;
    if (!(amount > 0)) return;
    const { ctx, canvas, burn, burnCtx, burnInverse, burnInverseCtx, video } = crt, W = canvas.width, H = canvas.height;
    if (!crt.snow && now - crt.burnAt >= CRT_BURN_SAMPLE_MS && video.currentTime !== crt.burnTime) {
      crt.burnAt = now;
      crt.burnTime = video.currentTime;
      burnCtx.globalCompositeOperation = 'source-over';
      burnCtx.globalAlpha = CRT_BURN_WEIGHT;
      burnCtx.imageSmoothingEnabled = true;
      burnCtx.drawImage(canvas, 0, 0, CRT_BURN_WIDTH, CRT_BURN_HEIGHT);
      burnCtx.globalAlpha = 1;
      burnInverseCtx.globalCompositeOperation = 'copy';
      burnInverseCtx.fillStyle = '#fff';
      burnInverseCtx.fillRect(0, 0, CRT_BURN_WIDTH, CRT_BURN_HEIGHT);
      burnInverseCtx.globalCompositeOperation = 'difference';
      burnInverseCtx.drawImage(burn, 0, 0);
    }
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = amount;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(burnInverse, 0, 0, W, H);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  // Bloom: the picture times itself (bright areas count for more), added back through the wider beam's lines.
  function crtRenderBloom() {
    if (!crt.bloomOn) return;
    const { bloomPictureCtx, canvas } = crt;
    bloomPictureCtx.globalCompositeOperation = 'copy';
    bloomPictureCtx.drawImage(canvas, 0, 0);
    bloomPictureCtx.globalCompositeOperation = 'multiply';
    bloomPictureCtx.drawImage(canvas, 0, 0);
    bloomPictureCtx.globalCompositeOperation = 'source-over';
  }

  // Static between channels: while the site shows its tuning static, Tube draws snow as the picture, so the scanlines, mask
  // and curve apply to it, and the site's own static (a GIF background) is hidden.
  const CRT_SNOW_GRAINS = 240, CRT_SNOW_ROWS = 512, CRT_SNOW_TILES = 6;
  let crtSnowTiles = null;
  function crtBuildSnow() {
    const tiles = [];
    for (let tile = 0; tile < CRT_SNOW_TILES; tile++) {
      const canvas = document.createElement('canvas');
      canvas.width = CRT_SNOW_GRAINS; canvas.height = CRT_SNOW_ROWS;
      const context = canvas.getContext('2d');
      const image = context.createImageData(CRT_SNOW_GRAINS, CRT_SNOW_ROWS);
      for (let y = 0; y < CRT_SNOW_ROWS; y++) {
        const gain = 0.8 + Math.random() * 0.35;
        const streak = Math.random() < 0.04;
        const streakStart = Math.random() * CRT_SNOW_GRAINS, streakEnd = streakStart + 20 + Math.random() * 90;
        for (let x = 0; x < CRT_SNOW_GRAINS; x++) {
          let level = (Math.random() + Math.random() + Math.random()) / 3;
          level = Math.max(0, (level - 0.25) * 1.6) * gain;
          if (streak && x > streakStart && x < streakEnd) level = level * 0.5 + 0.45;
          const offset = (y * CRT_SNOW_GRAINS + x) * 4;
          image.data[offset] = image.data[offset + 1] = image.data[offset + 2] = level * 200;
          image.data[offset + 3] = 255;
        }
      }
      context.putImageData(image, 0, 0);
      tiles.push(canvas);
    }
    return tiles;
  }
  // A dark sync band drifts down through the snow (fast while the site's own channel change rolls).
  const CRT_SYNC_BAND_SPEED = 0.12, CRT_SYNC_BAND_ROLL_SPEED = 2.5, CRT_SYNC_BAND_HEIGHT = 0.14;
  function crtDrawSyncBand(context, target, now) {
    const seconds = Math.min(100, Math.max(0, now - (crt.syncAt || now))) / 1000;
    crt.syncAt = now;
    crt.syncPhase = (crt.syncPhase + (crt.snowRolling ? CRT_SYNC_BAND_ROLL_SPEED : CRT_SYNC_BAND_SPEED) * seconds) % 1;
    const height = target.height, bandHeight = height * CRT_SYNC_BAND_HEIGHT, center = crt.syncPhase * height;
    for (const shift of [-height, 0, height]) {
      const top = center + shift - bandHeight / 2;
      if (top > height || top + bandHeight < 0) continue;
      const gradient = context.createLinearGradient(0, top, 0, top + bandHeight);
      gradient.addColorStop(0, 'rgba(0,0,0,0)');
      gradient.addColorStop(0.25, 'rgba(0,0,0,0.2)');
      gradient.addColorStop(0.5, 'rgba(0,0,0,0.4)');
      gradient.addColorStop(0.75, 'rgba(0,0,0,0.2)');
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      context.fillStyle = gradient;
      context.fillRect(0, top, target.width, bandHeight);
    }
  }
  function crtDrawSnow(context, target, now) {
    const tile = crtSnowTiles[Math.floor(Math.random() * CRT_SNOW_TILES)];
    const offset = Math.floor(Math.random() * CRT_SNOW_ROWS);
    const rowHeight = target.height / CRT_SNOW_ROWS;
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'low';
    context.globalCompositeOperation = 'copy';
    context.drawImage(tile, 0, offset, CRT_SNOW_GRAINS, CRT_SNOW_ROWS - offset, 0, 0, target.width, (CRT_SNOW_ROWS - offset) * rowHeight);
    context.globalCompositeOperation = 'source-over';
    if (offset > 0) context.drawImage(tile, 0, 0, CRT_SNOW_GRAINS, offset, 0, (CRT_SNOW_ROWS - offset) * rowHeight, target.width, offset * rowHeight);
    crtDrawSyncBand(context, target, now);
  }
  // Bumps (and the ad hold, which uses the same element) and the up-next card are page elements over the video. While one shows
  // (and the tuning static is not up) the tube draws it as its picture (crtDrawBump) and the page's copy is made transparent.
  const CRT_COVER_ELEMENTS = ':scope > .bump-renderer, :scope > .up-next-card';
  // The bump or card is sized to the tube's shape, so the selected aspect ratio applies to it too.
  const crtClearCover = elements => elements.forEach(element => ['inset', 'left', 'top', 'width', 'height'].forEach(property => element.style.removeProperty(property)));
  function crtFitCover() {
    const { box, wrap } = crt;
    const sized = [...wrap.querySelectorAll(CRT_COVER_ELEMENTS)];
    crtClearCover((crt.sizedCover || []).filter(element => !sized.includes(element)));
    crt.sizedCover = sized;
    if (!crt.cover || box.hidden) return;
    sized.forEach(element => Object.assign(element.style, { inset: 'auto', left: box.style.left, top: box.style.top, width: box.style.width, height: box.style.height }));
  }
  // The site's first change in a frame is taken at once, so its copy never shows; the rest of the frame's changes together.
  function noticeCrtPageChange(changes) {
    const tube = crt;
    if (!tube || changes.every(({ target }) => tube.box.contains(target))) return;
    if (tube.overlaysQueued) { tube.overlaysChanged = true; return; }
    tube.overlaysQueued = true;
    requestAnimationFrame(() => {
      tube.overlaysQueued = false;
      if (crt === tube && tube.overlaysChanged) updateCrtOverlays();
    });
    updateCrtOverlays();
  }
  function updateCrtOverlays() {
    if (!crt) return;
    crt.overlaysChanged = false;
    crt.bump = null;
    const overlays = crtReadOverlays(crt.wrap);
    const cover = !!crt.wrap.querySelector(CRT_COVER_ELEMENTS) && !overlays.snow;   // the tuning static is drawn by the tube, over the bump
    const before = crtOverlayState();
    crt.cover = cover;
    crtFitCover();
    crt.wrap.toggleAttribute('data-delve-tube-bump', cover);
    const changed = refreshCrtText(performance.now(), overlays);
    startCrtOverlayLoop();
    if (crtOverlayState() !== before) requestCrtLayout();
    else if (changed) scheduleCrtRender();
  }
  const crtOverlayState = () => [crt.snow, crt.cover, crt.text].join();
  // While the site's text or static is up the tube redraws on its own clock: the static at the video's frame rate, the text at most every 100 ms.
  function startCrtOverlayLoop() {
    if (crt.looping || !(crt.snow || crt.cover || crt.text || crt.lingering || crt.locking || crt.trailUntil > performance.now())) return;
    if (crt.snow) crtSnowTiles = crtSnowTiles || crtBuildSnow();
    crt.looping = true;
    crt.loopHandle = requestAnimationFrame(tickCrtOverlays);
  }
  function tickCrtOverlays(now) {
    if (!crt) return;
    if (now >= crt.tickDue) {
      const trailing = crt.trailUntil > now;
      const interval = crt.snow || crt.cover || crt.locking || trailing ? crt.frameMs : Math.max(CRT_TEXT_TICK_MS, crt.frameMs);
      crt.tickDue = now - crt.tickDue > interval ? now + interval : crt.tickDue + interval;
      const before = crtOverlayState();
      const changed = refreshCrtText(now);
      if (crtOverlayState() !== before) requestCrtLayout();
      else if (changed || crt.locking || crt.cover || (crt.snow && !crtVcr()) || (trailing && crt.video.paused)) scheduleCrtRender();
    }
    if (crt.snow || crt.cover || crt.text || crt.lingering || crt.locking || crt.trailUntil > now) crt.loopHandle = requestAnimationFrame(tickCrtOverlays);
    else crt.looping = false;
  }
