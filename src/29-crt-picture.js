  // Settings in v3's own units: beam 0-1, beam width 0.1-0.45, mask 0-1, curvature 0-1, corners 0-0.15, vignette 0-1.
  function crtLook() {
    const percent = key => settings[key] / 100;
    return { amt: percent('crtScan'), sN: 0.1 + percent('crtBeam') * 0.35, maskStrength: percent('crtMask'), curvature: percent('crtCurve'), corner: percent('crtCorner') * 0.15, vignette: percent('crtVignette') };
  }

  function makeCrtLayer(parent, tag, multiply) {
    const element = document.createElement(tag);
    if (multiply) element.className = 'delve-crt-multiply';
    parent.append(element);
    return element;
  }
  // The real number of device pixels per CSS pixel, measured on a probe element. A browser that resists fingerprinting
  // reports a devicePixelRatio of 2 whatever the screen, and the layers would be drawn at twice the real pixel size.
  // Returns the function that stops watching, or null where the measurement is not supported (devicePixelRatio is used then).
  function crtWatchPixelRatio() {
    if (typeof ResizeObserver === 'undefined') return null;
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;left:0;top:0;width:1000px;height:1px;visibility:hidden;pointer-events:none';
    document.body.append(probe);
    const observer = new ResizeObserver(entries => {
      const entry = entries[entries.length - 1];
      const device = entry.devicePixelContentBoxSize && entry.devicePixelContentBoxSize[0], css = entry.contentBoxSize && entry.contentBoxSize[0];
      if (!crt || !device || !css || !css.inlineSize) return;
      const ratio = device.inlineSize / css.inlineSize;
      const used = crt.pixelRatio || window.devicePixelRatio || 1;
      crt.pixelRatio = ratio;
      if (Math.abs(ratio - used) > 0.002) requestCrtLayout();
    });
    try { observer.observe(probe, { box: ['device-pixel-content-box'] }); } catch (error) { observer.disconnect(); probe.remove(); return null; }
    return () => { observer.disconnect(); probe.remove(); };
  }
  function mountCrt(wrap, video) {
    if (crt && crt.video === video && crt.box.isConnected) return;
    unmountCrt();
    const box = document.createElement('div');
    box.className = 'delve-crt';
    const tube = makeCrtLayer(box, 'div');
    const group = makeCrtLayer(tube, 'div');
    const canvas = makeCrtLayer(group, 'canvas');
    const lines = makeCrtLayer(group, 'canvas', true);
    const maskMap = makeCrtLayer(tube, 'canvas', true);
    const vignette = makeCrtLayer(tube, 'div', true);
    const frame = makeCrtLayer(tube, 'canvas', true);
    const context = element => element.getContext('2d');
    const [small, pic, wide, wider] = [1, 2, 3, 4].map(() => document.createElement('canvas'));
    crt = {
      glass: crtMakeGlass(tube, vignette, frame), cabinet: crtMakeCabinet(), zoom: { scaleX: 1, scaleY: 1, shiftX: 0, shiftY: 0 },
      video, wrap, box, tube, group, canvas, lines, maskMap, vignette, frame, small, pic,
      ctx: context(canvas), linesCtx: context(lines), maskCtx: context(maskMap), frameCtx: context(frame), smallCtx: context(small), picCtx: context(pic), wideCtx: context(wide), widerCtx: context(wider), wide, wider,
      mesh: null, meshKey: '', mapsKey: '', layerKeys: {}, frameKey: '', vignetteKey: '', gain: 1, ey: 1, phase: 0, lineLocked: false, newFrame: true, frameHandle: 0, ready: false,
      snow: false, cover: false, text: false, looping: false, loopHandle: 0, renderTimer: 0, lastRenderAt: 0, tickDue: 0, frameMs: CRT_DEFAULT_FRAME_MS, lastFrameAt: 0, lastWidth: 0, lastHeight: 0, pixelRatio: 0,
      wasSnowing: false, lockStart: 0, locking: false, transport: null, sourceAt: 0, playAt: 0, position: 0,
      textKey: '', textImage: null, captionKey: '', captionImage: null, memo: null, lingering: false, hadPicture: false, pictureAt: 0, deviceWidth: 0, deviceHeight: 0,
    };
    video.after(box);
    box.before(crt.cabinet.face, crt.cabinet.backing);
    crt.progress = document.createElement('span');
    crt.progress.className = 'delve-crt-progress';
    crt.progress.hidden = true;
    wrap.append(crt.progress);
    box.after(crt.glass.border, crt.cabinet.element);
    crt.unbindTransport = crtBindTransport();
    crt.unwatchPixelRatio = crtWatchPixelRatio();
    root.setAttribute('data-delve-tube', '');
    crt.observer = new ResizeObserver(requestCrtLayout);
    crt.observer.observe(video);
    crt.events = ['loadedmetadata', 'loadeddata', 'resize', 'emptied'];
    crt.events.forEach(type => video.addEventListener(type, requestCrtLayout));
    crt.staticObserver = new MutationObserver(updateCrtOverlays);
    crt.staticObserver.observe(wrap, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] });
    scheduleCrtFrame();
    requestCrtLayout();
    updateCrtOverlays();
  }
  function unmountCrt() {
    if (!crt) return;
    const { video, wrap, box, cabinet, glass, observer, events, frameHandle, loopHandle, renderTimer, staticObserver } = crt;
    crt.unbindTransport();
    crtSoftStop();
    crt.progress.remove();
    if (crt.unwatchPixelRatio) crt.unwatchPixelRatio();
    crtClearCover(crt.sizedCover || []);
    const watermark = box.querySelector('.delve-wm-picture');
    if (watermark) wrap.append(watermark);
    crt = null;
    observer.disconnect();
    staticObserver.disconnect();
    cancelAnimationFrame(loopHandle);
    clearTimeout(renderTimer);
    ['snow', 'text', 'subs', 'bump'].forEach(name => wrap.removeAttribute('data-delve-tube-' + name));
    wrap.style.removeProperty('--delve-tube-gain');
    events.forEach(type => video.removeEventListener(type, requestCrtLayout));
    if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(frameHandle); else cancelAnimationFrame(frameHandle);
    box.remove();
    cabinet.element.remove();
    cabinet.backing.remove();
    cabinet.face.remove();
    wrap.style.removeProperty('clip-path');
    glass.border.remove();
    root.removeAttribute('data-delve-tube');
  }
  function requestCrtLayout() {
    if (crtLayoutQueued) return;
    crtLayoutQueued = true;
    requestAnimationFrame(() => { crtLayoutQueued = false; layoutCrt(); });
  }
  function scheduleCrtFrame() {
    const { video } = crt;
    const onFrame = (now = performance.now()) => { if (!crt || crt.video !== video) return; noteCrtFrame(now); renderCrt(); scheduleCrtFrame(); };
    if (video.requestVideoFrameCallback) { crt.frameHandle = video.requestVideoFrameCallback(onFrame); return; }
    let lastTime = -1;
    const poll = () => { if (!crt || crt.video !== video) return; if (video.currentTime !== lastTime) { lastTime = video.currentTime; onFrame(); } else crt.frameHandle = requestAnimationFrame(poll); };
    crt.frameHandle = requestAnimationFrame(poll);
  }

  // The video's frame interval, smoothed: the tube's own clocks (static, text) never tick faster than this.
  function noteCrtFrame(now) {
    const interval = now - crt.lastFrameAt;
    crt.lastFrameAt = now;
    if (interval > 8 && interval < 250) crt.frameMs = crt.frameMs * 0.9 + interval * 0.1;
  }

  // Tube's picture settings, put on the picture canvas the way Picture puts its own on the video (same math).
  // The overlay layers (scanlines, mask, vignette, frame) stay where they are; only the picture moves under them.
  function applyCrtPicture() {
    const { video, canvas } = crt;
    const keys = CRT_PICTURE_KEYS, style = canvas.style;
    const [brightness, contrast, saturation, dim] = [settings[keys.brightness], settings[keys.contrast], settings[keys.saturation], settings[keys.dim]];
    style.filter = brightness === 100 && contrast === 100 && saturation === 100 && dim === 0 ? '' : `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) brightness(${100 - dim}%)`;
    const scaleX = settings[keys.zoom] * settings[keys.width] / 10000;
    const scaleY = settings[keys.zoom] * settings[keys.height] / 10000;
    style.scale = scaleX === 1 && scaleY === 1 ? '' : scaleX + ' ' + scaleY;
    const [shiftX, shiftY] = [settings[keys.alignX] / 100 * video.clientWidth, settings[keys.alignY] / 100 * video.clientHeight];
    style.translate = shiftX === 0 && shiftY === 0 ? '' : shiftX + 'px ' + shiftY + 'px';
    crt.zoom = { scaleX, scaleY, shiftX, shiftY };
    placeWatermark();
  }

  // The part of the video element showing the picture, for the Watermark: the picture as Tube shapes it, kept inside the tube.
  function crtVisiblePicture() {
    const { video, box, target } = crt;
    const keys = CRT_PICTURE_KEYS;
    const boxWidth = box.offsetWidth, boxHeight = box.offsetHeight;
    const width = boxWidth * target.w * settings[keys.zoom] * settings[keys.width] / 10000;
    const height = boxHeight * target.h * settings[keys.zoom] * settings[keys.height] / 10000;
    const centerX = box.offsetLeft - video.offsetLeft + boxWidth / 2 + settings[keys.alignX] / 100 * video.clientWidth;
    const centerY = box.offsetTop - video.offsetTop + boxHeight / 2 + settings[keys.alignY] / 100 * video.clientHeight;
    const tubeLeft = box.offsetLeft - video.offsetLeft, tubeTop = box.offsetTop - video.offsetTop;
    return {
      left: Math.max(centerX - width / 2, tubeLeft), right: Math.min(centerX + width / 2, tubeLeft + boxWidth),
      top: Math.max(centerY - height / 2, tubeTop), bottom: Math.min(centerY + height / 2, tubeTop + boxHeight),
    };
  }

  // Sizes the box over the video's picture, the canvases and the overlay images.
  function layoutCrt() {
    if (!crt) return;
    const { video, box } = crt;
    const videoRect = video.getBoundingClientRect();
    const ew = videoRect.width, eh = videoRect.height;
    if (video.videoWidth) { crt.lastWidth = video.videoWidth; crt.lastHeight = video.videoHeight; }
    // While the picture is unknown (a channel change), the static is drawn at the last picture's size.
    const standIn = crt.snow || crt.cover || crt.text;
    const videoWidth = video.videoWidth || (standIn ? crt.lastWidth || 640 : 0), videoHeight = video.videoHeight || (standIn ? crt.lastHeight || 480 : 0);
    if (!ew || !eh || !videoWidth || !videoHeight) { box.hidden = true; crt.cabinet.element.hidden = crt.cabinet.backing.hidden = crt.cabinet.face.hidden = true; crt.wrap.style.removeProperty('clip-path'); crt.glass.border.style.display = 'none'; crt.ready = false; return; }
    box.hidden = false;
    const dpr = crt.pixelRatio || window.devicePixelRatio || 1;
    const videoAspect = videoWidth / videoHeight;
    const aspect = CRT_ASPECTS.find(([key]) => key === settings.crtAspect)[2] || videoAspect;   // the tube's shape
    // With the cabinet on, the picture and its bezel (a share of the monitor's width on each side) fit the video together.
    const bezelShare = settings.crtCabinet === 'on' ? settings.crtBezel / 100 : 0;
    // The glass's ring (a share of the picture's width on each side) has to fit inside the bezel too.
    const glassShare = settings.crtGlassThickness / 100;
    const ringedShape = (1 / aspect + 2 * glassShare) / (1 + 2 * glassShare);
    const monitorWidth = Math.min(ew, eh / ((1 - 2 * bezelShare) * ringedShape + 2 * bezelShare));
    const w = monitorWidth * (1 - 2 * bezelShare) / (1 + 2 * glassShare), h = w / aspect;
    // The box covers the picture's rectangle on the device pixel grid, rounded outward, so no edge of the picture is left bare.
    const pictureLeft = videoRect.left + (ew - w) / 2, pictureTop = videoRect.top + (eh - h) / 2;
    const leftDevice = Math.floor(pictureLeft * dpr + 0.01), topDevice = Math.floor(pictureTop * dpr + 0.01);
    const W = Math.max(1, Math.ceil((pictureLeft + w) * dpr - 0.01) - leftDevice);
    let H = Math.max(1, Math.ceil((pictureTop + h) * dpr - 0.01) - topDevice);
    let ey = CRT_LINES;
    const pitch = Math.max(2, Math.round(H / ey));
    ey = Math.max(CRT_MIN_LINES, Math.ceil(H / pitch));
    H = ey * pitch;
    const cssW = W / dpr, cssH = H / dpr;
    // Where the video goes in the tube: filled (the video's overflow is cut) or fitted (bars). Fractions of the video and of the canvas.
    const wide = videoAspect > cssW / cssH;
    const ratio = wide ? cssW / cssH / videoAspect : videoAspect / (cssW / cssH);   // narrower side over wider side, below 1 unless equal
    const fill = settings.crtFit === 'fill';
    crt.source = fill ? { x: wide ? (1 - ratio) / 2 : 0, y: wide ? 0 : (1 - ratio) / 2, w: wide ? ratio : 1, h: wide ? 1 : ratio } : { x: 0, y: 0, w: 1, h: 1 };
    crt.target = fill ? { x: 0, y: 0, w: 1, h: 1 } : { x: wide ? 0 : (1 - ratio) / 2, y: wide ? (1 - ratio) / 2 : 0, w: wide ? 1 : ratio, h: wide ? ratio : 1 };
    const parent = box.offsetParent || document.body, parentRect = parent.getBoundingClientRect();
    const boxLeft = leftDevice / dpr - parentRect.left - parent.clientLeft, boxTop = topDevice / dpr - parentRect.top - parent.clientTop;
    Object.assign(box.style, { left: boxLeft + 'px', top: boxTop + 'px', width: cssW + 'px', height: cssH + 'px' });

    crtFitCover();
    applyCrtPicture();
    const look = crtLook();
    const warp = crtSphereWarp(look.curvature, cssW / cssH, CRT_DEFLECTION_DEGREES);
    const picRows = ey;
    const PH = crtClamp(Math.round(picRows * CRT_PICTURE_SCALE), 1, H), PW = Math.max(1, Math.round(PH * W / H));
    const { canvas, pic, small } = crt;
    if (canvas.width !== PW || canvas.height !== PH) { canvas.width = PW; canvas.height = PH; }
    if (pic.width !== PW || pic.height !== PH) { pic.width = PW; pic.height = PH; }
    // Pixels per line: the picture is drawn this wide, widened by a whole factor (sharpness) without smoothing, then scaled to the canvas.
    const lineWidth = crtClamp(CRT_PIXELS_PER_LINE, 8, PW);
    if (small.width !== lineWidth || small.height !== picRows) { small.width = lineWidth; small.height = picRows; }
    if (lineWidth < PW) {
      const factor = Math.max(1, Math.round(1 + (Math.floor(PW / lineWidth) - 1) * CRT_SHARPNESS));
      if (crt.wide.width !== lineWidth * factor || crt.wide.height !== picRows) { crt.wide.width = lineWidth * factor; crt.wide.height = picRows; }
      if (crt.wider.width !== PW || crt.wider.height !== picRows) { crt.wider.width = PW; crt.wider.height = picRows; }
    }
    const meshKey = [PW, PH, look.curvature, cssW, cssH].join();
    if (meshKey !== crt.meshKey) { crt.meshKey = meshKey; crt.mesh = warp ? crtBuildMesh(PW, PH, warp) : null; }
    const phase = pitch % 2 === 0 ? 0.5 / pitch : 0;
    Object.assign(crt, { ey, phase, lineLocked: picRows === ey });

    const maskOn = look.maskStrength > 0;
    const mask = maskOn ? crtMaskTile(settings.crtMaskType, look.maskStrength) : null;
    const wantLines = look.amt > 0 || !!warp;
    const mapsKey = [W, H, ey, phase, look.amt, look.sN, look.maskStrength, settings.crtMaskType, look.curvature, settings.crtLineBend, settings.crtMaskBend].join();
    if (mapsKey !== crt.mapsKey) {
      crt.mapsKey = mapsKey;
      const targets = [];
      // Each layer is drawn again only when what it is made from changed.
      const want = (on, element, ctx, mode, key) => { if (!on || crt.layerKeys[mode] === key) return; crt.layerKeys[mode] = key; crtSizeLayer(element, W, H); targets.push([ctx, mode]); };
      want(wantLines, crt.lines, crt.linesCtx, CRT_MODE_LINES, [W, H, ey, phase, look.amt, look.sN, look.curvature, settings.crtLineBend].join());
      want(maskOn, crt.maskMap, crt.maskCtx, CRT_MODE_MASK, [W, H, settings.crtMaskType, look.maskStrength, look.curvature, settings.crtMaskBend].join());
      const params = { W, H, ey, phase, amt: look.amt, sN: look.sN, maskTile: mask && mask.tile, maskInfo: mask, warp: warp && warp.gl, curvature: look.curvature, aspect: cssW / cssH, lineBend: settings.crtLineBend === 'on', maskBend: settings.crtMaskBend === 'on', corner: 0 };
      crt.mapsOk = targets.length ? crtGlRender(params, targets) : true;
      crt.gain = (wantLines || maskOn) && crt.mapsOk ? 1 / (mask ? mask.average : 1) / Math.sqrt(crtBeamResponse(params) || 1) : 1;
    }
    crt.lines.style.display = wantLines && crt.mapsOk ? '' : 'none';
    crt.maskMap.style.display = maskOn && crt.mapsOk ? '' : 'none';
    const filter = crt.gain === 1 ? '' : 'brightness(' + crt.gain.toFixed(3) + ')';
    if (crt.tube.style.filter !== filter) crt.tube.style.filter = filter;

    const frameOn = !!warp || look.corner > 0;
    const frameKey = [W, H, look.curvature, look.corner].join();
    if (frameOn && frameKey !== crt.frameKey) {
      crt.frameKey = frameKey;
      crtSizeLayer(crt.frame, W, H);
      crt.frameOk = crtGlRender({ W, H, ey: 1, phase: 0, amt: 0, sN: 0.1, maskTile: null, warp: warp && warp.gl, curvature: look.curvature, aspect: cssW / cssH, corner: look.corner }, [[crt.frameCtx, CRT_MODE_FRAME]]);
    }
    crt.frame.style.display = frameOn && crt.frameOk ? '' : 'none';

    const vignetteKey = look.vignette.toFixed(3);
    if (vignetteKey !== crt.vignetteKey) {
      crt.vignetteKey = vignetteKey;
      const grey = amount => { const level = Math.round(255 * (1 - Math.min(amount, 1))); return 'rgb(' + level + ',' + level + ',' + level + ')'; };
      crt.vignette.style.display = look.vignette > 0 ? '' : 'none';
      crt.vignette.style.background = 'radial-gradient(ellipse farthest-corner at 50% 50%, #fff 0%, #fff 30%, ' + grey(look.vignette * 0.18) + ' 55%, ' + grey(look.vignette * 0.5) + ' 80%, ' + grey(look.vignette * 0.8) + ' 100%)';
    }
    crtApplyGlass(PW, PH);
    crtApplyGlassBorder(cssW, cssH, boxLeft, boxTop, look.corner, look.curvature, warp);
    const wrapRect = crt.wrap.getBoundingClientRect();
    crtApplyCabinet(cssW, cssH, boxLeft, boxTop, monitorWidth, look.curvature, warp, parentRect.left + parent.clientLeft - wrapRect.left, parentRect.top + parent.clientTop - wrapRect.top);
    crt.ready = true;
    crt.wrap.style.setProperty('--delve-tube-gain', crt.gain);
    [crt.deviceWidth, crt.deviceHeight] = [W, H];
    refreshCrtText(performance.now());
    startCrtOverlayLoop();
    scheduleCrtRender();
  }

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
    if (!crt || !crt.ready || crt.cover || (crt.video.readyState < 2 && !crt.snow && !crt.text)) return;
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
    else if (crt.snow) crtDrawSnow(smallCtx, small);
    else smallCtx.drawImage(video, source.x * videoWidth, source.y * videoHeight, source.w * videoWidth, source.h * videoHeight, target.x * small.width, target.y * small.height, target.w * small.width, target.h * small.height);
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
    if (crt.locking) crtDrawTracking(flat, line, W, offset, drawnHeight, (crt.lastRenderAt - crt.lockStart) / CRT_VCR_LOCK_MS, crt.lastRenderAt);
    else flat.drawImage(line, 0, offset, W, drawnHeight);
    if (crt.textImage) flat.drawImage(crt.textImage, 0, offset, W, drawnHeight);
    if (crt.captionImage) flat.drawImage(crt.captionImage, 0, offset, W, drawnHeight);
    if (mesh) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, H);
      crtDrawMesh(ctx, pic, mesh);
    }
    crtRenderGlass();
    crtRenderGlow(crt.lastRenderAt);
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
  function crtDrawSnow(context, target) {
    const tile = crtSnowTiles[Math.floor(Math.random() * CRT_SNOW_TILES)];
    const offset = Math.floor(Math.random() * CRT_SNOW_ROWS);
    const rowHeight = target.height / CRT_SNOW_ROWS;
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'low';
    context.globalCompositeOperation = 'copy';
    context.drawImage(tile, 0, offset, CRT_SNOW_GRAINS, CRT_SNOW_ROWS - offset, 0, 0, target.width, (CRT_SNOW_ROWS - offset) * rowHeight);
    context.globalCompositeOperation = 'source-over';
    if (offset > 0) context.drawImage(tile, 0, 0, CRT_SNOW_GRAINS, offset, 0, (CRT_SNOW_ROWS - offset) * rowHeight, target.width, offset * rowHeight);
  }
  // Bumps (and the ad hold, which uses the same element) and the up-next card are page elements over the video, so they cannot be
  // drawn into the tube. While one shows, the tube covers the whole player: the picture is hidden and the scanlines, mask,
  // vignette and frame are multiplied over the element itself (see the CSS), which is lifted by the brightness gain.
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
  function updateCrtOverlays() {
    if (!crt) return;
    const cover = !!crt.wrap.querySelector(CRT_COVER_ELEMENTS);
    const before = crtOverlayState();
    crt.cover = cover;
    crtFitCover();
    crt.wrap.toggleAttribute('data-delve-tube-bump', cover);
    const changed = refreshCrtText(performance.now());
    startCrtOverlayLoop();
    if (crtOverlayState() !== before) requestCrtLayout();
    else if (changed) scheduleCrtRender();
  }
  const crtOverlayState = () => [crt.snow, crt.cover, crt.text].join();
  // While the site's text or static is up the tube redraws on its own clock: the static at the video's frame rate, the text at most every 100 ms.
  function startCrtOverlayLoop() {
    if (crt.looping || !(crt.snow || crt.text || crt.lingering || crt.locking)) return;
    if (crt.snow) crtSnowTiles = crtSnowTiles || crtBuildSnow();
    crt.looping = true;
    crt.loopHandle = requestAnimationFrame(tickCrtOverlays);
  }
  function tickCrtOverlays(now) {
    if (!crt) return;
    if (now >= crt.tickDue) {
      const interval = crt.snow || crt.locking ? crt.frameMs : Math.max(CRT_TEXT_TICK_MS, crt.frameMs);
      crt.tickDue = now - crt.tickDue > interval ? now + interval : crt.tickDue + interval;
      const before = crtOverlayState();
      const changed = refreshCrtText(now);
      if (crtOverlayState() !== before) requestCrtLayout();
      else if (changed || crt.locking || (crt.snow && !crtVcr())) scheduleCrtRender();
    }
    if (crt.snow || crt.text || crt.lingering || crt.locking) crt.loopHandle = requestAnimationFrame(tickCrtOverlays);
    else crt.looping = false;
  }
