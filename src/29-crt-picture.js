  // Settings in v3's own units: beam 0-1, beam width 0.1-0.45, bloom 0-1 (swells the beam towards 0.4), mask 0-1, curvature 0-1, corners 0-0.15, vignette 0-1.
  function crtLook() {
    const percent = key => settings[key] / 100;
    const sN = 0.1 + percent('crtBeam') * 0.35;
    return { amt: percent('crtScan'), sN, sW: sN + percent('crtBloom') * Math.max(0, 0.4 - sN), maskStrength: settings.crtPhosphor === 'color' ? percent('crtMask') : 0, curvature: percent('crtCurve'), corner: percent('crtCorner') * 0.15, vignette: percent('crtVignette') };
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
    if (crt && crt.box.isConnected) {
      if (crt.video === video) return;
      if (crt.wrap === wrap && crt.video.isConnected) { switchCrtVideo(video); return; }
    }
    unmountCrt();
    const box = document.createElement('div');
    box.className = 'delve-crt';
    const tube = makeCrtLayer(box, 'div');
    const group = makeCrtLayer(tube, 'div');
    group.style.overflow = 'hidden';   // a zoomed picture stays off the glass's ring
    const canvas = makeCrtLayer(group, 'canvas');
    const lines = makeCrtLayer(group, 'canvas', true);
    const bloom = makeCrtLayer(tube, 'div');
    bloom.className = 'delve-crt-glass';
    bloom.style.cssText = 'display:none;overflow:hidden;mix-blend-mode:' + CRT_ADD_BLEND;
    const bloomPicture = makeCrtLayer(bloom, 'canvas');
    const bloomLines = makeCrtLayer(bloom, 'canvas', true);
    const maskMap = makeCrtLayer(tube, 'canvas', true);
    const vignette = makeCrtLayer(tube, 'div', true);
    const frame = makeCrtLayer(tube, 'canvas', true);
    const context = element => element.getContext('2d');
    const [small, pic, wide, wider, fringeRed, fringeBlue, trail, burn, burnInverse] = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(() => document.createElement('canvas'));
    const glass = crtMakeGlass(tube, vignette, frame), cabinet = crtMakeCabinet();
    crt = {
      glass, cabinet, lighting: crtMakeLighting(tube, glass, cabinet, frame), zoom: { scaleX: 1, scaleY: 1, shiftX: 0, shiftY: 0 },
      video, wrap, box, tube, group, canvas, lines, bloom, bloomPicture, bloomLines, bloomOn: false, maskMap, vignette, frame, small, pic,
      ctx: context(canvas), linesCtx: context(lines), bloomPictureCtx: context(bloomPicture), bloomLinesCtx: context(bloomLines), maskCtx: context(maskMap), frameCtx: context(frame), smallCtx: context(small), picCtx: context(pic), wideCtx: context(wide), widerCtx: context(wider), wide, wider, fringeRed, fringeBlue, fringeRedCtx: context(fringeRed), fringeBlueCtx: context(fringeBlue), fringe: 0, burn, burnCtx: context(burn), burnInverse, burnInverseCtx: context(burnInverse), burnAt: 0, burnTime: -1, trail, trailCtx: context(trail), trailAt: 0, trailTime: -1, trailUntil: 0,
      mesh: null, meshKey: '', mapsKey: '', redrawWantedAt: -1e9, layoutAt: -1e9, redrawForced: false, changeGap: 0, settleTimer: 0, layerKeys: {}, frameKey: '', vignetteKey: '', gain: 1, ey: 1, phase: 0, lineLocked: false, sharpened: false, newFrame: true, frameHandle: 0, ready: false,
      boxWidth: 1, boxHeight: 1, bump: null, bumpObserver: null, overlaysQueued: false, overlaysChanged: false,
      snow: false, cover: false, text: false, looping: false, loopHandle: 0, renderTimer: 0, lastRenderAt: 0, tickDue: 0, frameMs: CRT_DEFAULT_FRAME_MS, lastFrameAt: 0, lastWidth: 0, lastHeight: 0, pixelRatio: 0,
      wasSnowing: false, snowRolling: false, syncPhase: 0, syncAt: 0, lockStart: 0, locking: false, transport: null, sourceAt: 0, playAt: 0, position: 0,
      textKey: '', textImage: null, captionKey: '', captionImage: null, memo: null, lingering: false, hadPicture: false, pictureAt: 0, deviceWidth: 0, deviceHeight: 0, pageScale: 1,
    };
    vignette.after(frame);   // the frame blacks out the picture's corners only; the glass and light layers lie over them
    frame.after(glass.diffusionHolder, glass.haloHolder, glass.halo2Holder);   // the glow spreads out from the picture's outline, so the frame does not cut it
    [burn, burnInverse].forEach(layer => { layer.width = CRT_BURN_WIDTH; layer.height = CRT_BURN_HEIGHT; });
    crt.burnCtx.fillStyle = '#000';
    crt.burnCtx.fillRect(0, 0, CRT_BURN_WIDTH, CRT_BURN_HEIGHT);
    video.after(box);
    box.before(crt.cabinet.face, crt.cabinet.backing);
    crt.progress = document.createElement('span');
    crt.progress.className = 'delve-crt-progress';
    crt.progress.hidden = true;
    wrap.append(crt.progress);
    box.after(crt.cabinet.element);
    crt.unwatchPixelRatio = crtWatchPixelRatio();
    root.setAttribute('data-delve-tube', '');
    crt.staticObserver = new MutationObserver(noticeCrtPageChange);
    crt.staticObserver.observe(wrap, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] });
    watchCrtVideo();
    requestCrtLayout();
    updateCrtOverlays();
  }
  const CRT_LAYOUT_EVENTS = ['loadedmetadata', 'loadeddata', 'resize', 'emptied'];
  function watchCrtVideo() {
    crt.unbindTransport = crtBindTransport();
    crt.observer = new ResizeObserver(requestCrtLayout);
    crt.observer.observe(crt.video);
    CRT_LAYOUT_EVENTS.forEach(type => crt.video.addEventListener(type, requestCrtLayout));
    scheduleCrtFrame();
  }
  function unwatchCrtVideo() {
    const { video, frameHandle } = crt;
    crt.unbindTransport();
    crt.observer.disconnect();
    CRT_LAYOUT_EVENTS.forEach(type => video.removeEventListener(type, requestCrtLayout));
    if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(frameHandle); else cancelAnimationFrame(frameHandle);
  }
  // The same tube on the site's other video: the glass, burn-in and trails stay.
  function switchCrtVideo(video) {
    unwatchCrtVideo();
    crt.video = video;
    crt.position = video.currentTime;
    crt.transport = null;
    watchCrtVideo();
    requestCrtLayout();
    updateCrtOverlays();
  }
  function unmountCrt() {
    if (!crt) return;
    const { wrap, box, cabinet, glass, loopHandle, renderTimer, settleTimer, staticObserver } = crt;
    unwatchCrtVideo();
    crtSoftStop();
    crtBackgroundStop();
    crt.progress.remove();
    if (crt.unwatchPixelRatio) crt.unwatchPixelRatio();
    crtClearCover(crt.sizedCover || []);
    const watermark = box.querySelector('.delve-wm-picture');
    if (watermark) wrap.append(watermark);
    if (crt.bumpObserver) crt.bumpObserver.disconnect();
    crt = null;
    staticObserver.disconnect();
    cancelAnimationFrame(loopHandle);
    clearTimeout(renderTimer);
    clearTimeout(settleTimer);
    ['snow', 'text', 'subs', 'bump'].forEach(name => wrap.removeAttribute('data-delve-tube-' + name));
    wrap.style.removeProperty('--delve-tube-gain');
    ['left', 'top', 'width', 'height'].forEach(name => wrap.style.removeProperty('--delve-tube-' + name));
    box.remove();
    cabinet.element.remove();
    cabinet.backing.remove();
    cabinet.face.remove();
    wrap.style.removeProperty('clip-path');
    root.removeAttribute('data-delve-tube');
    document.getElementById('delve-crt-levels')?.remove();
  }
  // Tube turned off: also drops what is kept while only the screen or the video changes.
  function destroyCrt() {
    unmountCrt();
    crtGlStop();
    crtPanel = crtSnowTiles = crtCrawlPattern = null;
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
  // Red, green and blue gains that move white from 6500 K to the chosen temperature (v3's black-body fit), the largest gain 1.
  function crtWhitePointGains(kelvin) {
    const blackBody = k => {
      const t = k / 100;
      const red = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592);
      const green = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492);
      const blue = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
      return [red, green, blue].map(value => crtClamp(value, 0, 255));
    };
    const reference = blackBody(6500);
    const gains = blackBody(kelvin).map((value, index) => value / reference[index]);
    const largest = Math.max(...gains);
    return gains.map(value => value / largest);
  }

  // CSS has no gamma or white point filter functions, so they are one SVG filter the picture's filter chain points at
  // (v3's: per-channel gains for the white point, then a curve with exponent 2^(2 x gamma)).
  function crtFilterSvg() {
    let svg = document.getElementById('delve-crt-levels');
    if (!svg) {
      const holder = document.createElement('div');
      holder.innerHTML = '<svg id="delve-crt-levels" width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="delve-crt-filter" color-interpolation-filters="sRGB">'
        + '<feComponentTransfer id="delve-crt-white"><feFuncR type="linear"/><feFuncG type="linear"/><feFuncB type="linear"/></feComponentTransfer>'
        + '<feComponentTransfer id="delve-crt-curve"><feFuncR type="gamma"/><feFuncG type="gamma"/><feFuncB type="gamma"/></feComponentTransfer></filter>'
        + '<filter id="delve-crt-phosphor-filter" color-interpolation-filters="sRGB"><feComponentTransfer id="delve-crt-phosphor"><feFuncR type="linear"/><feFuncG type="linear"/><feFuncB type="linear"/></feComponentTransfer></filter></svg>';
      svg = holder.firstChild;
      document.body.append(svg);
    }
    return svg;
  }

  // Red, green and blue gains of a single-color tube's phosphor (v3's).
  const CRT_PHOSPHOR_GAINS = { green: [0.25, 1, 0.35], amber: [1, 0.68, 0.1], white: [0.92, 0.96, 1] };
  function crtPhosphorFilterRef(phosphor) {
    crtFilterSvg().querySelectorAll('#delve-crt-phosphor > *').forEach((gain, index) => gain.setAttribute('slope', CRT_PHOSPHOR_GAINS[phosphor][index]));
    return 'url(#delve-crt-phosphor-filter)';
  }

  function crtLevelsFilterRef(gamma, kelvin) {
    const svg = crtFilterSvg();
    const gains = crtWhitePointGains(kelvin);
    svg.querySelectorAll('#delve-crt-white > *').forEach((gain, index) => gain.setAttribute('slope', gains[index].toFixed(4)));
    const exponent = Math.pow(2, 2 * gamma / 100).toFixed(4);
    svg.querySelectorAll('#delve-crt-curve > *').forEach(curve => curve.setAttribute('exponent', exponent));
    return 'url(#delve-crt-filter)';
  }

  function applyCrtPicture() {
    const { video, canvas } = crt;
    const keys = CRT_PICTURE_KEYS, style = canvas.style;
    const [brightness, contrast, saturation, dim, gamma, whitePoint, hue] = [settings[keys.brightness], settings[keys.contrast], settings[keys.saturation], settings[keys.dim], settings[keys.gamma], settings[keys.whitePoint], settings[keys.hue]];
    const levelsRef = gamma === 0 && whitePoint === CRT_NEUTRAL_WHITE_POINT ? '' : ' ' + crtLevelsFilterRef(gamma, whitePoint);
    const mono = settings.crtPhosphor !== 'color';
    const coloring = mono ? `saturate(0) ${crtPhosphorFilterRef(settings.crtPhosphor)}` : `saturate(${saturation}%) hue-rotate(${hue}deg)`;
    style.filter = !mono && brightness === 100 && contrast === 100 && saturation === 100 && dim === 0 && hue === 0 && !levelsRef ? '' : `brightness(${brightness}%) contrast(${contrast}%)${levelsRef} ${coloring} brightness(${100 - dim}%)`;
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

  // The site shrinks its docked mini-picture with a CSS scale, which measured rectangles include and Tube's sizes must not.
  function crtMeasurePageScale() {
    const { transform } = getComputedStyle(crt.wrap);
    crt.pageScale = transform && transform !== 'none' ? new DOMMatrix(transform).a || 1 : 1;
  }
  function crtUnscaledRect({ left, top, width, height }) {
    const scale = crt.pageScale;
    return { left: left / scale, top: top / scale, width: width / scale, height: height / scale };
  }

  // Sizes the box over the video's picture, the canvases and the overlay images.
  function layoutCrt() {
    if (!crt) return;
    const { video, box } = crt;
    crtMeasurePageScale();
    const videoRect = crtUnscaledRect(video.getBoundingClientRect());
    const ew = videoRect.width, eh = videoRect.height;
    if (video.videoWidth) { crt.lastWidth = video.videoWidth; crt.lastHeight = video.videoHeight; }
    // While the picture is unknown (a channel change), the static is drawn at the last picture's size.
    const standIn = crt.snow || crt.cover || crt.text;
    const videoWidth = video.videoWidth || (standIn ? crt.lastWidth || 640 : 0), videoHeight = video.videoHeight || (standIn ? crt.lastHeight || 480 : 0);
    if (!ew || !eh || !videoWidth || !videoHeight) { box.hidden = true; crt.cabinet.element.hidden = crt.cabinet.backing.hidden = crt.cabinet.face.hidden = true; crt.wrap.style.removeProperty('clip-path'); crt.ready = false; return; }
    box.hidden = false;
    const dpr = crt.pixelRatio || window.devicePixelRatio || 1;
    const videoAspect = videoWidth / videoHeight;
    const aspect = CRT_ASPECTS.find(([key]) => key === settings.crtAspect)[2] || videoAspect;   // the tube's shape
    // With the cabinet on, the picture and its bezel (a share of the monitor's width on each side) fit the video together.
    const bezelShare = settings.crtCabinet === 'on' ? settings.crtBezel / 100 : 0;
    // The glass's ring (a share of the picture's width on each side) has to fit inside the bezel too.
    const glassShare = settings.crtGlassThickness / 100;
    const ringedShape = (1 / aspect + 2 * glassShare) / (1 + 2 * glassShare);
    // The bezel is as deep at the top and bottom as the slope's thickness makes it, so the monitor is taller or shorter than the picture alone makes it by that.
    const bezelDepthShare = bezelShare === 0 ? 0 : 2 * bezelShare * (1 - (1 - settings.crtSlopeThickness / 100) * (1 - settings.crtFace / 100));
    const monitorShape = (1 - 2 * bezelShare) * ringedShape + bezelDepthShare;
    const heightBound = eh / monitorShape < ew;
    const monitorWidth = heightBound ? eh / monitorShape : ew;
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
    const parent = box.offsetParent || document.body, parentRect = crtUnscaledRect(parent.getBoundingClientRect());
    const wrapRect = parent === crt.wrap ? parentRect : crtUnscaledRect(crt.wrap.getBoundingClientRect());
    const boxLeft = leftDevice / dpr - parentRect.left - parent.clientLeft, boxTop = topDevice / dpr - parentRect.top - parent.clientTop;
    Object.assign(box.style, { left: boxLeft + 'px', top: boxTop + 'px', width: cssW + 'px', height: cssH + 'px' });
    if (parent === crt.wrap) ['left', 'top', 'width', 'height'].forEach((name, index) => crt.wrap.style.setProperty('--delve-tube-' + name, [boxLeft, boxTop, cssW, cssH][index] + 'px'));

    crtFitCover();
    [crt.boxWidth, crt.boxHeight] = [Math.round(cssW), Math.round(cssH)];
    applyCrtPicture();
    const look = crtLook();
    const deflection = Number(settings.crtDeflection);
    const warp = crtSphereWarp(look.curvature, cssW / cssH, deflection);
    crt.warp = warp;
    const picRows = ey;
    const PH = crtClamp(Math.round(picRows * CRT_PICTURE_SCALE), 1, H), PW = Math.max(1, Math.round(PH * W / H));
    const { canvas, pic, small } = crt;
    if (canvas.width !== PW || canvas.height !== PH) { canvas.width = PW; canvas.height = PH; }
    if (pic.width !== PW || pic.height !== PH) { pic.width = PW; pic.height = PH; }
    // Pixels per line: the picture is drawn this wide, widened by a whole factor (sharpness) without smoothing, then scaled to the canvas.
    const lineWidth = crtClamp(CRT_PIXELS_PER_LINE, 8, PW);
    if (small.width !== lineWidth || small.height !== picRows) { small.width = lineWidth; small.height = picRows; }
    const factor = Math.max(1, Math.round(1 + (Math.floor(PW / lineWidth) - 1) * CRT_SHARPNESS));
    crt.sharpened = factor > 1;   // at a factor of 1 the picture is scaled to the canvas in one step
    if (crt.sharpened) {
      if (crt.wide.width !== lineWidth * factor || crt.wide.height !== picRows) { crt.wide.width = lineWidth * factor; crt.wide.height = picRows; }
      if (crt.wider.width !== PW || crt.wider.height !== picRows) { crt.wider.width = PW; crt.wider.height = picRows; }
    }
    const meshKey = [PW, PH, look.curvature, deflection, cssW, cssH].join();
    if (meshKey !== crt.meshKey) { crt.meshKey = meshKey; crt.mesh = warp ? crtBuildMesh(PW, PH, warp) : null; }
    const phase = pitch % 2 === 0 ? 0.5 / pitch : 0;
    Object.assign(crt, { ey, phase, lineLocked: picRows === ey });

    const maskOn = look.maskStrength > 0;
    const maskTileKey = maskOn ? settings.crtMaskType + look.maskStrength : '';
    if (maskTileKey !== crt.maskTileKey) Object.assign(crt, { maskTileKey, mask: maskOn ? crtMaskTile(settings.crtMaskType, look.maskStrength) : null });
    const { mask } = crt;
    const wantLines = look.amt > 0 || !!warp;
    crt.fringe = 2 * settings.crtFringe / 100 * CRT_FRINGE_MAX_PX / ey;
    if (crt.fringe > 0) [crt.fringeRed, crt.fringeBlue].forEach(layer => { if (layer.width !== PW || layer.height !== PH) { layer.width = PW; layer.height = PH; } });
    if (settings.crtAfterglow > 0 && (crt.trail.width !== PW || crt.trail.height !== PH)) { crt.trail.width = PW; crt.trail.height = PH; crt.trailAt = 0; }
    const wantBloom = look.amt > 0 && look.sW > look.sN;
    const mapsKey = [W, H, ey, phase, look.amt, look.sN, look.sW, look.maskStrength, settings.crtMaskType, look.curvature, deflection, settings.crtLineBend, settings.crtMaskBend].join();
    const frameOn = !!warp || look.corner > 0;
    const frameKey = [W, H, look.curvature, deflection, look.corner].join();
    // The shader layers are drawn again only once the size has stopped changing (a slider drag); until then the old ones stretch to the new size.
    const redraw = mapsKey !== crt.mapsKey || (frameOn && frameKey !== crt.frameKey);
    // How long to wait is twice the time between changes, so a slow browser, whose layouts come further apart, still waits.
    const now = performance.now(), sinceWanted = now - crt.redrawWantedAt, sinceLayout = now - crt.layoutAt, forced = crt.redrawForced;
    crt.redrawForced = false;
    crt.layoutAt = now;
    if (redraw && !forced) crt.changeGap = sinceLayout < 1000 ? sinceLayout : 0;
    const settleMs = Math.max(CRT_REDRAW_SETTLE_MS, 2 * crt.changeGap);
    const settling = redraw && !forced && sinceWanted < settleMs;
    if (redraw) crt.redrawWantedAt = now;
    if (settling) {
      clearTimeout(crt.settleTimer);
      crt.settleTimer = setTimeout(() => { crt.redrawForced = true; requestCrtLayout(); }, settleMs + 20);
    }
    if (mapsKey !== crt.mapsKey && !settling) {
      crt.mapsKey = mapsKey;
      const targets = [];
      // Each layer is drawn again only when what it is made from changed.
      const want = (on, element, ctx, mode, key) => { if (!on || crt.layerKeys[mode] === key) return; crt.layerKeys[mode] = key; crtSizeLayer(element, W, H); targets.push([ctx, mode]); };
      want(wantLines, crt.lines, crt.linesCtx, CRT_MODE_LINES, [W, H, ey, phase, look.amt, look.sN, look.curvature, deflection, settings.crtLineBend].join());
      want(wantBloom, crt.bloomLines, crt.bloomLinesCtx, CRT_MODE_BLOOM, [W, H, ey, phase, look.amt, look.sW, look.curvature, deflection, settings.crtLineBend].join());
      want(maskOn, crt.maskMap, crt.maskCtx, CRT_MODE_MASK, [W, H, settings.crtMaskType, look.maskStrength, look.curvature, deflection, settings.crtMaskBend].join());
      const params = { W, H, ey, phase, amt: look.amt, sN: look.sN, sW: look.sW, maskTile: mask && mask.tile, maskInfo: mask, warp: warp && warp.gl, curvature: look.curvature, deflection, aspect: cssW / cssH, lineBend: settings.crtLineBend === 'on', maskBend: settings.crtMaskBend === 'on', corner: 0 };
      crt.mapsOk = targets.length ? crtGlRender(params, targets) : true;
      crt.gain = (wantLines || maskOn) && crt.mapsOk ? 1 / (mask ? mask.average : 1) / Math.sqrt(crtBeamResponse(params) || 1) : 1;
    }
    crt.lines.style.display = wantLines && crt.mapsOk ? '' : 'none';
    crt.maskMap.style.display = maskOn && crt.mapsOk ? '' : 'none';
    crt.bloomOn = wantBloom && crt.mapsOk;
    crt.bloom.style.display = crt.bloomOn ? '' : 'none';
    if (crt.bloomOn) {
      const { bloomPicture, canvas: picture } = crt;
      if (bloomPicture.width !== PW || bloomPicture.height !== PH) { bloomPicture.width = PW; bloomPicture.height = PH; }
      Object.assign(bloomPicture.style, { filter: picture.style.filter, scale: picture.style.scale, translate: picture.style.translate });
    }
    const filter = crt.gain === 1 ? '' : 'brightness(' + crt.gain.toFixed(3) + ')';
    if (crt.tube.style.filter !== filter) crt.tube.style.filter = filter;

    if (frameOn && frameKey !== crt.frameKey && !settling) {
      crt.frameKey = frameKey;
      crtSizeLayer(crt.frame, W, H);
      crt.frameOk = crtGlRender({ W, H, ey: 1, phase: 0, amt: 0, sN: 0.1, maskTile: null, warp: warp && warp.gl, curvature: look.curvature, deflection, aspect: cssW / cssH, corner: look.corner }, [[crt.frameCtx, CRT_MODE_FRAME]]);
    }
    crt.frame.style.display = frameOn && crt.frameOk ? '' : 'none';

    const vignetteKey = [look.vignette.toFixed(3), settings.crtGlassThickness, cssW].join();
    if (vignetteKey !== crt.vignetteKey) {
      crt.vignetteKey = vignetteKey;
      const grey = amount => { const level = Math.round(255 * (1 - Math.min(amount, 1))); return 'rgb(' + level + ',' + level + ',' + level + ')'; };
      crt.vignette.style.display = look.vignette > 0 ? '' : 'none';
      crt.vignette.style.boxShadow = crtVignetteEdgeShadow(cssW, look.vignette);
      crt.vignette.style.background = 'radial-gradient(ellipse farthest-corner at 50% 50%, #fff 0%, #fff 30%, ' + grey(look.vignette * 0.18) + ' 55%, ' + grey(look.vignette * 0.5) + ' 80%, ' + grey(look.vignette * 0.8) + ' 100%)';
    }
    crtApplyGlass(PW, PH);
    crtApplyGlassBorder(cssW, cssH, look.corner, look.curvature, warp);
    crtApplyDust(W, H, cssW, settling);
    crtApplySmudges(W, H, cssW, settling);
    crtApplyCabinet(cssW, cssH, boxLeft, boxTop, monitorWidth, heightBound ? eh : ew, heightBound, look.curvature, warp, parentRect.left + parent.clientLeft - wrapRect.left, parentRect.top + parent.clientTop - wrapRect.top);
    crtApplyLighting(cssW, cssH, W / cssW, mask ? mask.average : 1, settling);
    if (redraw && !settling) crt.redrawWantedAt = performance.now();   // after the slow draws, so the next layout counts as part of the same change
    crt.ready = true;
    crt.wrap.style.setProperty('--delve-tube-gain', crt.gain);
    [crt.deviceWidth, crt.deviceHeight] = [W, H];
    refreshCrtText(performance.now());
    startCrtOverlayLoop();
    scheduleCrtRender();
  }
