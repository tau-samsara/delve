  // ---------------------------------------------------------------------------
  // Tube glass (from v3's Glass page): thickness, tint, scratches, diffusion and halation, and Tube's own dust. Tint and scratches are layers made once;
  // diffusion and halation are blurred copies of the picture, redrawn with each picture. Curvature, corners and vignette are
  // in the Look tab. Glass thickness is the black ring round the picture, under the other layers; the scratches' shadows are in 39-crt-lighting.js.
  // ---------------------------------------------------------------------------
  const CRT_ADD_BLEND = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('mix-blend-mode', 'plus-lighter') ? 'plus-lighter' : 'screen';

  // Fine hairlines, the same each time for one count, mostly running one way. Drawn dark: v3 also has a light copy, left out.
  function crtScratchPaths(count) {
    let seed = 12345;
    const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const lines = Math.round(10 + count * 70);
    let paths = '';
    for (let line = 0; line < lines; line++) {
      const centreX = random() * 100, centreY = random() * 100;
      const length = random() < 0.18 ? 25 + random() * 45 : 3 + random() * 14;
      const angle = (random() < 0.6 ? 25 + (random() - 0.5) * 50 : random() * 180) * Math.PI / 180;
      const dx = Math.cos(angle) * length / 2, dy = Math.sin(angle) * length / 2;
      const bend = (random() - 0.5) * length * 0.25;
      const opacity = (0.15 + random() * 0.45).toFixed(2);
      paths += '<path d="M' + (centreX - dx).toFixed(2) + ' ' + (centreY - dy).toFixed(2) + 'Q' + (centreX - dy * bend / length * 2).toFixed(2) + ' ' + (centreY + dx * bend / length * 2).toFixed(2) + ' ' + (centreX + dx).toFixed(2) + ' ' + (centreY + dy).toFixed(2) + '" stroke-opacity="' + opacity + '"/>';
    }
    return paths;
  }

  // The glass layers inside the tube: the picture copies sit under the vignette, the tint and scratches over it, and the frame (the picture's rounded corners) is moved under them.
  function crtMakeGlass(tube, vignette, frame) {
    const layer = (tag, blend, before) => {
      const element = document.createElement(tag);
      element.className = 'delve-crt-glass';
      element.style.display = 'none';
      if (tag === 'div') element.style.background = 'transparent';
      if (blend) element.style.mixBlendMode = blend;
      tube.insertBefore(element, before);
      return element;
    };
    const copy = () => document.createElement('canvas');
    // A blurred copy of the picture sits in a holder that cuts it to the picture before the holder's blur spreads it, so a zoomed picture's cropped part does not light the ring.
    const glow = blend => {
      const holder = layer('div', blend, vignette), canvas = document.createElement('canvas');
      holder.style.overflow = 'hidden';
      canvas.className = 'delve-crt-glass';
      holder.append(canvas);
      return { holder, canvas };
    };
    const [diffusion, halo, halo2] = [glow(''), glow(CRT_ADD_BLEND), glow(CRT_ADD_BLEND)];
    const glass = {
      diffusion: diffusion.canvas, halo: halo.canvas, halo2: halo2.canvas, diffusionHolder: diffusion.holder, haloHolder: halo.holder, halo2Holder: halo2.holder,
      tint: layer('div', 'multiply', frame), scratches: layer('div', 'multiply', frame), border: crtMakeBorder(), clip: '',
      dust: layer('canvas', '', frame), dustKey: '', ring: null,
      quarter: copy(), fortyEighth: copy(), scratchKey: -1, diffusionOn: false, halationOn: false,
    };
    tube.prepend(glass.border);
    ['diffusion', 'halo', 'halo2', 'quarter', 'fortyEighth'].forEach(name => { glass[name + 'Ctx'] = glass[name].getContext('2d'); });
    // Dust also dims the picture and casts a shadow on it, as copies of its canvas under the pale layer (see crtApplyBlemishes).
    ['dust'].forEach(name => {
      glass[name + 'Dark'] = layer('canvas', 'multiply', glass[name]);
      glass[name + 'Shadow'] = layer('canvas', 'color-burn', glass[name]);
      glass[name + 'Cast'] = layer('canvas', 'color-burn', glass[name]);
    });
    glass.smudges = crtMakeSmudges(tube, frame);
    return glass;
  }

  // Run with each layout: which layers show, their strength, and the sizes of the copies.
  function crtApplyGlass(width, height) {
    const { glass, canvas } = crt;
    const amount = key => settings[key] / 100;
    const diffusion = amount('crtDiffusion'), halation = amount('crtHalation'), tint = amount('crtTint'), scratches = amount('crtScratches');
    glass.diffusionOn = diffusion > 0;
    glass.halationOn = halation > 0;
    const fit = (element, divisor) => {
      const copyWidth = Math.max(1, Math.round(width / divisor)), copyHeight = Math.max(1, Math.round(height / divisor));
      if (element.width !== copyWidth || element.height !== copyHeight) { element.width = copyWidth; element.height = copyHeight; }
    };
    const copiesOn = glass.diffusionOn || glass.halationOn;
    glass.diffusionHolder.style.display = glass.diffusionOn ? '' : 'none';
    glass.haloHolder.style.display = glass.halo2Holder.style.display = glass.halationOn ? '' : 'none';
    if (copiesOn) {
      fit(glass.quarter, 4); fit(glass.diffusion, 16);
      // The copies are not darkened by the scanlines and mask, so the tube's brightness gain is taken off them.
      const filter = [canvas.style.filter, crt.gain === 1 ? '' : 'brightness(' + (1 / crt.gain).toFixed(3) + ')'].filter(Boolean).join(' ');
      // Each copy is tiny, so it is blurred by about the size of one of its pixels to hide the blocks when it is stretched.
      [[glass.diffusionHolder, glass.diffusion], [glass.haloHolder, glass.halo], [glass.halo2Holder, glass.halo2]].forEach(([holder, element]) => {
        const blur = 'blur(' + (crt.box.clientWidth / element.width * 0.7).toFixed(1) + 'px)';
        holder.style.filter = filter ? filter + ' ' + blur : blur;
        element.style.scale = canvas.style.scale; element.style.translate = canvas.style.translate;
      });
      glass.diffusionHolder.style.opacity = (diffusion * 0.5).toFixed(3);
      if (glass.halationOn) {
        fit(glass.fortyEighth, 48); fit(glass.halo, 16); fit(glass.halo2, 48);
        glass.haloHolder.style.opacity = (halation * 0.2).toFixed(3);
        glass.halo2Holder.style.opacity = (halation * 0.3).toFixed(3);
      }
    }
    glass.tint.style.display = tint > 0 ? '' : 'none';
    if (tint > 0) {
      glass.tint.style.background = CRT_TINTS.find(([key]) => key === settings.crtTintColor)[2];
      glass.tint.style.opacity = tint.toFixed(3);
    }
    glass.scratches.style.display = scratches > 0 ? '' : 'none';
    if (scratches > 0) {
      const count = amount('crtScratchCount');
      if (count !== glass.scratchKey) {
        glass.scratchKey = count;
        glass.scratches.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%" style="position:absolute;left:0;top:0" fill="none" stroke="#9a9a9a" stroke-width="0.5" stroke-linecap="round">' + crtScratchPaths(count).replace(/<path /g, '<path vector-effect="non-scaling-stroke" ') + '</svg>';
      }
      glass.scratches.style.opacity = (scratches * 0.28).toFixed(3);
    }
  }

  // Run with each picture: the picture shrunk in steps, the small copies are the blur; halation squares them to favour the bright parts.
  function crtRenderGlass() {
    const { glass, canvas } = crt;
    if (!glass.diffusionOn && !glass.halationOn) return;
    const step = (context, target, source) => {
      context.globalCompositeOperation = 'copy';
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'low';
      context.drawImage(source, 0, 0, target.width, target.height);
    };
    step(glass.quarterCtx, glass.quarter, canvas);
    step(glass.diffusionCtx, glass.diffusion, glass.quarter);
    if (!glass.halationOn) return;
    step(glass.fortyEighthCtx, glass.fortyEighth, glass.diffusion);
    [[glass.haloCtx, glass.halo, glass.diffusion], [glass.halo2Ctx, glass.halo2, glass.fortyEighth]].forEach(([context, target, source]) => {
      step(context, target, source);
      context.globalCompositeOperation = 'multiply';
      context.drawImage(source, 0, 0, target.width, target.height);
      context.globalCompositeOperation = 'source-over';
    });
  }

  // The glass's thickness: a black ring round the picture, the tube's lowest layer. The tube is cut to the ring's outer edge, and the glass and
  // lighting layers (see crtPlaceGlassLayers) reach over the ring too, so the light that falls on the picture falls on it.
  function crtMakeBorder() {
    const border = document.createElementNS(CRT_SVG, 'svg');
    border.style.position = 'absolute';
    border.style.pointerEvents = 'none';
    border.style.display = 'none';
    border.innerHTML = '<path fill="#000" fill-rule="evenodd"/>';
    return border;
  }
  function crtApplyGlassBorder(cssW, cssH, corner, curvature, warp) {
    const { glass, box } = crt, { border } = glass;
    const thickness = settings.crtGlassThickness / 100;
    border.style.display = thickness > 0 ? '' : 'none';
    if (!(thickness > 0)) {
      glass.clip = ''; border.dataset.key = ''; glass.ring = null;
      box.style.overflow = box.style.overflowClipMargin = '';
      crtPlaceGlassLayers();
      return;
    }
    const key = [thickness, cssW, cssH, curvature, warp && warp.gl.L, corner].join();
    if (key !== border.dataset.key) {
      border.dataset.key = key;
      const margin = Math.ceil(thickness * cssW) + 3, totalW = cssW + 2 * margin, totalH = cssH + 2 * margin;
      const grow = thickness * cssW / cssH, overlap = 1.5 / cssH;
      const identity = warp || ((x, y) => [x, y]), toPixels = ([x, y]) => [(x + 0.5) * cssW, (y + 0.5) * cssH];
      const outerPoints = crtGlassOutline(identity, cssW / cssH, corner + grow, CRT_RAMP_POINTS, -grow).map(toPixels);
      const outer = crtClosedPath(outerPoints, margin, margin);
      const inner = crtClosedPath(crtGlassOutline(identity, cssW / cssH, Math.max(0, corner - overlap), CRT_RAMP_POINTS, overlap).map(toPixels), margin, margin);
      // Without the cabinet the tube is cut to the ring's outer edge, so its square corners do not show past the ring.
      glass.clip = "path('" + crtClosedPath(outerPoints, 0, 0) + "')";
      Object.assign(border.style, { left: -margin + 'px', top: -margin + 'px', width: totalW + 'px', height: totalH + 'px' });
      border.setAttribute('viewBox', '0 0 ' + totalW + ' ' + totalH);
      border.firstElementChild.setAttribute('d', outer + inner);
      glass.ring = { margin, totalW, totalH, path: outer + inner, key };
    }
    box.style.overflow = 'clip';
    box.style.overflowClipMargin = glass.ring.margin + 'px';
    crtPlaceGlassLayers();
  }

  // The layers over the picture that also lie over the ring: the glass's tint, scratches and dust, and the room's light and shadows.
  // Each is the picture's size plus the ring's margin on every side, so its own coordinates start at -margin.
  function crtPlaceGlassLayers() {
    const { glass, lighting } = crt, { ring } = glass;
    const place = ring ? { left: -ring.margin + 'px', top: -ring.margin + 'px', width: ring.totalW + 'px', height: ring.totalH + 'px' } : { left: '0px', top: '0px', width: '100%', height: '100%' };
    [glass.tint, glass.scratches, glass.dust, glass.dustDark, glass.dustShadow, glass.dustCast, glass.smudges.canvas, lighting.ambient, lighting.glare, lighting.reflection.element, lighting.scratchShadow, lighting.scratchCast, lighting.shadow]
      .forEach(layer => Object.assign(layer.style, place));
  }

  // With Glass thickness the glass shades the picture's edge: a soft dark shadow whose reach follows the ring's width, scaled by the Vignette.
  function crtVignetteEdgeShadow(cssW, vignette) {
    const thickness = settings.crtGlassThickness / 100;
    if (!(thickness > 0) || !(vignette > 0)) return '';
    const ring = thickness * cssW, strength = Math.min(1, vignette * 2) * Math.min(1, thickness / 0.03);
    return 'inset 0 0 ' + (ring * 5).toFixed(1) + 'px ' + (ring * 1.5).toFixed(1) + 'px rgba(0,0,0,' + (strength * 0.95).toFixed(2) + ')';
  }
