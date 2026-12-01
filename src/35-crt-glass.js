  // ---------------------------------------------------------------------------
  // Tube glass (from v3's Glass page): thickness, tint, scratches, diffusion and halation, and Tube's own dust. Tint and scratches are layers made once;
  // diffusion and halation are blurred copies of the picture, redrawn with each picture. Curvature, corners and vignette are
  // in the Look tab. Glass thickness is the black ring round the picture; the scratches' shadows are in 38-crt-lighting.js.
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

  // The glass layers inside the tube: the picture copies sit under the vignette, the tint and scratches over it and under the frame.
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
    const glass = {
      diffusion: layer('canvas', '', vignette), halo: layer('canvas', CRT_ADD_BLEND, vignette), halo2: layer('canvas', CRT_ADD_BLEND, vignette),
      tint: layer('div', 'multiply', frame), scratches: layer('div', 'multiply', frame), border: crtMakeBorder(), clip: '',
      dust: layer('canvas', '', frame), blemishKeys: {}, ring: null, ringKey: '',
      // The same dust over the black ring the glass's thickness makes, beside the tube like the ring itself.
      ringDust: Object.assign(document.createElement('canvas'), { className: 'delve-crt-glass' }),
      quarter: copy(), fortyEighth: copy(), scratchKey: -1, diffusionOn: false, halationOn: false,
    };
    ['diffusion', 'halo', 'halo2', 'quarter', 'fortyEighth'].forEach(name => { glass[name + 'Ctx'] = glass[name].getContext('2d'); });
    // Dust also dims the picture and casts a shadow on it, as copies of its canvas under the pale layer (see crtApplyBlemishes).
    ['dust'].forEach(name => {
      glass[name + 'Dark'] = layer('canvas', 'multiply', glass[name]);
      glass[name + 'Shadow'] = layer('canvas', 'color-burn', glass[name]);
      glass[name + 'Cast'] = layer('canvas', 'color-burn', glass[name]);
    });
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
    glass.diffusion.style.display = glass.diffusionOn ? '' : 'none';
    glass.halo.style.display = glass.halo2.style.display = glass.halationOn ? '' : 'none';
    if (copiesOn) {
      fit(glass.quarter, 4); fit(glass.diffusion, 16);
      // The copies are not darkened by the scanlines and mask, so the tube's brightness gain is taken off them.
      const filter = [canvas.style.filter, crt.gain === 1 ? '' : 'brightness(' + (1 / crt.gain).toFixed(3) + ')'].filter(Boolean).join(' ');
      // Each copy is tiny, so it is blurred by about the size of one of its pixels to hide the blocks when it is stretched.
      [glass.diffusion, glass.halo, glass.halo2].forEach(element => {
        const blur = 'blur(' + (crt.box.clientWidth / element.width * 0.7).toFixed(1) + 'px)';
        element.style.filter = filter ? filter + ' ' + blur : blur;
        element.style.scale = canvas.style.scale; element.style.translate = canvas.style.translate;
      });
      glass.diffusion.style.opacity = (diffusion * 0.5).toFixed(3);
      if (glass.halationOn) {
        fit(glass.fortyEighth, 48); fit(glass.halo, 16); fit(glass.halo2, 48);
        glass.halo.style.opacity = (halation * 0.2).toFixed(3);
        glass.halo2.style.opacity = (halation * 0.3).toFixed(3);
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

  // The glass's thickness: a black ring round the picture, in a layer beside the tube (the tube shrinks to leave room, see layoutCrt).
  function crtMakeBorder() {
    const border = document.createElementNS(CRT_SVG, 'svg');
    border.style.position = 'absolute';
    border.style.pointerEvents = 'none';
    border.style.display = 'none';
    border.innerHTML = '<path fill="#000" fill-rule="evenodd"/>';
    return border;
  }
  function crtApplyGlassBorder(cssW, cssH, left, top, corner, curvature, warp) {
    const { border } = crt.glass;
    const thickness = settings.crtGlassThickness / 100;
    border.style.display = thickness > 0 ? '' : 'none';
    if (!(thickness > 0)) { crt.glass.clip = ''; border.dataset.key = ''; crt.glass.ring = null; return; }
    const key = [thickness, cssW, cssH, curvature, warp && warp.gl.L, corner, left, top].join();
    if (key === border.dataset.key) return;
    border.dataset.key = key;
    const margin = Math.ceil(thickness * cssW) + 3, totalW = cssW + 2 * margin, totalH = cssH + 2 * margin;
    const grow = thickness * cssW / cssH, overlap = 1.5 / cssH;
    const identity = warp || ((x, y) => [x, y]), toPixels = ([x, y]) => [(x + 0.5) * cssW, (y + 0.5) * cssH];
    const outerPoints = crtGlassOutline(identity, cssW / cssH, corner + grow, CRT_RAMP_POINTS, -grow).map(toPixels);
    const outer = crtClosedPath(outerPoints, margin, margin);
    // Without the cabinet the tube is cut to the ring's outer edge, so its square corners do not show past the ring.
    crt.glass.clip = "path('" + crtClosedPath(outerPoints, 0, 0) + "')";
    const inner = crtClosedPath(crtGlassOutline(identity, cssW / cssH, Math.max(0, corner - overlap), CRT_RAMP_POINTS, overlap).map(toPixels), margin, margin);
    Object.assign(border.style, { left: left - margin + 'px', top: top - margin + 'px', width: totalW + 'px', height: totalH + 'px' });
    border.setAttribute('viewBox', '0 0 ' + totalW + ' ' + totalH);
    border.firstElementChild.setAttribute('d', outer + inner);
    crt.glass.ring = { margin, totalW, totalH, left: left - margin, top: top - margin, path: outer + inner, key };
  }
  // Dust on the ring: drawn like the picture's for the ring's whole box, then cut to the ring. scale is device pixels per css pixel.
  function crtApplyRingDust(scale) {
    const { glass } = crt, { ring, ringDust } = glass, amount = settings.crtDust / 100;
    ringDust.style.display = ring && amount > 0 ? '' : 'none';
    if (!ring || !(amount > 0)) { glass.ringKey = ''; return; }
    const key = [ring.key, scale, amount].join();
    if (key === glass.ringKey) return;
    glass.ringKey = key;
    ringDust.width = Math.round(ring.totalW * scale); ringDust.height = Math.round(ring.totalH * scale);
    crtDrawDust(ringDust.getContext('2d'), ringDust.width, ringDust.height, amount, crtSeededRandom(7919));
    Object.assign(ringDust.style, { position: 'absolute', pointerEvents: 'none', left: ring.left + 'px', top: ring.top + 'px', width: ring.totalW + 'px', height: ring.totalH + 'px', clipPath: "path(evenodd, '" + ring.path + "')" });
  }

  // Blemishes on the glass: pale marks, as dust and grease catch the light. Each is a canvas drawn once for a size and an amount (the same marks each time).
  const crtSeededRandom = seed => { let state = seed >>> 0; return () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; }; };
  const crtBell = random => (random() + random() + random() - 1.5) / 1.5;   // -1 to 1, mostly near 0
  const CRT_BLEMISHES = [['dust', 'crtDust', crtDrawDust, 'blur(0.4px)']];

  // Run with each layout, with the tube's size in device pixels.
  function crtApplyBlemishes(width, height) {
    const { glass } = crt;
    CRT_BLEMISHES.forEach(([name, key, draw, filter], index) => {
      const element = glass[name], amount = settings[key] / 100;
      element.style.display = amount > 0 ? '' : 'none';
      const copies = glass[name + 'Dark'] ? [glass[name + 'Dark'], glass[name + 'Shadow'], glass[name + 'Cast']] : [];
      copies.forEach(copy => { copy.style.display = element.style.display; });
      if (!(amount > 0)) { glass.blemishKeys[name] = ''; return; }
      const drawKey = [width, height, amount].join();
      if (glass.blemishKeys[name] === drawKey) return;
      glass.blemishKeys[name] = drawKey;
      element.width = width; element.height = height;
      draw(element.getContext('2d'), width, height, amount, crtSeededRandom(7919 * (index + 1)));
      element.style.filter = filter;
      if (!copies.length) element.style.opacity = (0.4 + 0.6 * amount).toFixed(2);
      // Drawn over itself so the thin film still dims and casts a shadow you can see.
      copies.forEach((copy, index) => { copy.width = width; copy.height = height; for (let pass = 0; pass < 2 + index; pass++) copy.getContext('2d').drawImage(element, 0, 0); });
    });
  }
  const crtWhite = alpha => 'rgba(255,255,255,' + alpha.toFixed(3) + ')';
  const crtCurve = (context, x, y, angle, length, bend) => {
    const cos = Math.cos(angle), sin = Math.sin(angle);
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(x + cos * length / 2 - sin * bend, y + sin * length / 2 + cos * bend, x + cos * length, y + sin * length);
    context.stroke();
  };
  // Dust is grey-brown: the film's colour, and a paler one for the specks, fibers and ridges.
  const CRT_DUST_FILM = '172,156,136', CRT_DUST_PALE = '206,190,166';
  // The cloth never reaches the rim, so dust cakes there: a thick band that thins inward in lumps, heaviest in the corners, with a hard line of it against the frame.
  function crtCakeDustAtEdges(context, width, height, amount, random) {
    const unit = height / 720, reach = (55 + 45 * amount) * unit, strength = 0.55 + 0.45 * amount;
    const edges = [[0, 0, 1, 0], [width, 0, -1, 0], [0, 0, 0, 1], [0, height, 0, -1]];
    edges.forEach(([x, y, inX, inY]) => {
      const band = context.createLinearGradient(x, y, x + inX * reach, y + inY * reach);
      band.addColorStop(0, 'rgba(' + CRT_DUST_FILM + ',' + (0.55 * strength).toFixed(3) + ')');
      band.addColorStop(0.3, 'rgba(' + CRT_DUST_FILM + ',' + (0.25 * strength).toFixed(3) + ')');
      band.addColorStop(1, 'rgba(' + CRT_DUST_FILM + ',0)');
      context.fillStyle = band;
      context.fillRect(inX ? Math.min(x, x + inX * reach) : 0, inY ? Math.min(y, y + inY * reach) : 0, inX ? reach : width, inY ? reach : height);
    });
    // Lumps and crumbs: most sit against the edge, a few reach well in, and the corners collect extra.
    const lump = (x, y, radius, alpha) => {
      context.fillStyle = 'rgba(' + (random() < 0.3 ? CRT_DUST_PALE : CRT_DUST_FILM) + ',' + alpha.toFixed(3) + ')';
      context.beginPath();
      context.arc(x, y, radius, 0, 7);
      context.fill();
    };
    for (let at = 0, count = Math.round(1.6 * (width + height) * strength); at < count; at++) {
      const along = random(), depth = reach * 1.5 * random() * random() * random(), radius = (1 + random() * random() * 8) * unit, alpha = 0.12 + random() * 0.3 * strength;
      const side = Math.floor(random() * 4);
      if (side === 0) lump(depth, along * height, radius, alpha);
      else if (side === 1) lump(width - depth, along * height, radius, alpha);
      else if (side === 2) lump(along * width, depth, radius, alpha);
      else lump(along * width, height - depth, radius, alpha);
    }
    [[0, 0], [width, 0], [0, height], [width, height]].forEach(([cornerX, cornerY]) => {
      for (let at = 0; at < 260 * strength; at++) {
        const angle = random() * 2 * Math.PI, distance = reach * 1.8 * random() * random();
        lump(cornerX + Math.abs(Math.cos(angle)) * distance * (cornerX ? -1 : 1), cornerY + Math.abs(Math.sin(angle)) * distance * (cornerY ? -1 : 1), (1 + random() * 6) * unit, 0.15 + random() * 0.3);
      }
    });
    context.lineWidth = 3 * unit;
    context.strokeStyle = 'rgba(' + CRT_DUST_PALE + ',' + (0.3 * strength).toFixed(3) + ')';
    context.strokeRect(1.5 * unit, 1.5 * unit, width - 3 * unit, height - 3 * unit);
  }
  // Dust, as a film over the whole glass: fine grain and soft mottling, cut through by broad cloth wipes (arcs of bundled strokes with fine streaks),
  // then a few specks and fibers. Its brightness follows the lighting (38-crt-lighting.js).
  function crtDrawDust(context, width, height, amount, random) {
    const unit = height / 720;
    const grain = document.createElement('canvas');
    grain.width = Math.ceil(width / 2); grain.height = Math.ceil(height / 2);
    const grainContext = grain.getContext('2d'), image = grainContext.createImageData(grain.width, grain.height);
    for (let at = 0; at < image.data.length; at += 4) {
      [image.data[at], image.data[at + 1], image.data[at + 2]] = CRT_DUST_FILM.split(',');
      image.data[at + 3] = 255 * (0.12 + 0.35 * random() * random());
    }
    grainContext.putImageData(image, 0, 0);
    context.fillStyle = 'rgba(' + CRT_DUST_FILM + ',0.14)';
    context.fillRect(0, 0, width, height);
    context.imageSmoothingEnabled = true;
    context.drawImage(grain, 0, 0, width, height);
    for (let blot = 0; blot < 140; blot++) {
      const x = random() * width, y = random() * height, radius = (25 + random() * 70) * unit;
      const soft = context.createRadialGradient(x, y, 0, x, y, radius);
      soft.addColorStop(0, 'rgba(' + CRT_DUST_FILM + ',' + (0.04 + random() * 0.08).toFixed(3) + ')');
      soft.addColorStop(1, 'rgba(' + CRT_DUST_FILM + ',0)');
      context.fillStyle = soft;
      context.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
    }
    // Someone has wiped most of the film away: each wipe is a bundle of wide arcs about one centre, with fine streaks along it. Most run across the screen, one or two up and down.
    // The cloth pushes film into a ridge at the edge of each bundle, and the corners stay dusty.
    context.globalCompositeOperation = 'destination-out';
    context.lineCap = 'round';
    const ridges = [];
    const acrossWipes = 6 + Math.round(random() * 2);
    for (let wipe = 0, wipes = acrossWipes + 1 + Math.round(random()); wipe < wipes; wipe++) {
      const across = wipe < acrossWipes, radius = (1.5 + random() * 3) * height;
      const theta = (across ? (random() < 0.5 ? -1 : 1) * Math.PI / 2 : random() < 0.5 ? 0 : Math.PI) + (random() - 0.5) * 0.3, sweep = (across ? width : height) * (0.7 + random() * 0.3) / radius;
      const aimX = width * (0.5 + crtBell(random) * (across ? 0.2 : 0.4)), aimY = height * (0.5 + crtBell(random) * (across ? 0.4 : 0.15));
      const centerX = aimX - Math.cos(theta) * radius, centerY = aimY - Math.sin(theta) * radius;
      let offset = 0;
      for (let band = 0, bands = 4 + Math.round(random() * 3); band < bands; band++) {
        const brush = (50 + random() * 110) * unit, reach = sweep * (0.7 + random() * 0.3);
        // Three passes, narrower each time, soften the edges.
        [1, 0.75, 0.5].forEach(share => {
          context.lineWidth = brush * share;
          context.strokeStyle = 'rgba(0,0,0,' + (0.07 + random() * 0.1).toFixed(2) + ')';
          context.beginPath();
          context.arc(centerX, centerY, radius + offset, theta - reach / 2, theta + reach / 2);
          context.stroke();
        });
        offset += brush * 0.6;
      }
      for (let streak = 0; streak < 70; streak++) {
        context.lineWidth = (0.5 + random() * 0.7) * unit;
        context.strokeStyle = 'rgba(0,0,0,' + (0.3 + random() * 0.5).toFixed(2) + ')';
        const start = theta - sweep / 2 + random() * sweep * 0.2;
        context.beginPath();
        context.arc(centerX, centerY, radius + random() * offset, start, start + sweep * (0.5 + random() * 0.5));
        context.stroke();
      }
      ridges.push([centerX, centerY, radius + offset, theta - sweep / 2, theta + sweep / 2]);
    }
    context.globalCompositeOperation = 'source-over';
    ridges.forEach(([centerX, centerY, radius, start, end]) => {
      context.lineWidth = 2.5 * unit;
      context.strokeStyle = 'rgba(' + CRT_DUST_PALE + ',' + (0.1 + random() * 0.08).toFixed(3) + ')';
      context.beginPath();
      context.arc(centerX, centerY, radius, start, end);
      context.stroke();
    });
    crtCakeDustAtEdges(context, width, height, amount, random);
    for (let speck = 0, count = Math.round(amount * width * height / 12000); speck < count; speck++) {
      context.fillStyle = 'rgba(' + CRT_DUST_PALE + ',' + (0.2 + random() * 0.55).toFixed(2) + ')';
      context.beginPath();
      context.arc(random() * width, random() * height, (0.3 + random() * random() * random() * 3.5) * unit, 0, 7);
      context.fill();
    }
    context.lineCap = 'round';
    for (let fiber = 0, count = Math.round(amount * 20); fiber < count; fiber++) {
      context.lineWidth = (0.5 + random() * 0.4) * unit;
      context.strokeStyle = 'rgba(' + CRT_DUST_PALE + ',' + (0.25 + random() * 0.35).toFixed(2) + ')';
      const length = (8 + random() * 32) * unit;
      crtCurve(context, random() * width, random() * height, random() * Math.PI, length, (random() - 0.5) * length * 0.9);
    }
    // Even at its dirtiest the middle of the screen stays almost clear.
    context.save();
    context.translate(width / 2, height / 2);
    context.scale(width / height, 1);
    const clear = context.createRadialGradient(0, 0, 0, 0, 0, height * 0.5);
    clear.addColorStop(0, 'rgba(0,0,0,0.97)');
    clear.addColorStop(0.45, 'rgba(0,0,0,0.9)');
    clear.addColorStop(1, 'rgba(0,0,0,0)');
    context.globalCompositeOperation = 'destination-out';
    context.fillStyle = clear;
    context.fillRect(-height, -height, 2 * height, 2 * height);
    context.restore();
  }
