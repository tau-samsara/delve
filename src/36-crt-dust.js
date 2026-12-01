  // ---------------------------------------------------------------------------
  // Tube dust: a grey-brown film over the glass and over the black ring Glass thickness makes, drawn once for a size and an amount. Its
  // brightness, dimming and shadows follow the lighting (39-crt-lighting.js); the glass layers it sits in are made in 35-crt-glass.js.
  // ---------------------------------------------------------------------------
  // The pattern is drawn once for the whole glass, the picture and the ring round it, so the ring's dust carries on from the picture's.
  // Seeded, so the same marks come each time.
  const crtSeededRandom = seed => { let state = seed >>> 0; return () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; }; };
  const crtBell = random => (random() + random() + random() - 1.5) / 1.5;   // -1 to 1, mostly near 0

  // Run with each layout, after the ring is placed, with the tube's size in device pixels and in css pixels. The old dust stretches while the size is still changing (settling) and until the new one is drawn.
  function crtApplyDust(width, height, cssW, settling) {
    const { glass } = crt, { dust, ring } = glass, amount = settings.crtDust / 100;
    const copies = [glass.dustDark, glass.dustShadow, glass.dustCast, crt.lighting.reflection.mask];
    dust.style.display = amount > 0 ? '' : 'none';
    copies.forEach(copy => { copy.style.display = dust.style.display; });
    if (!(amount > 0)) { glass.dustKey = ''; return; }
    const margin = ring ? Math.round(ring.margin * width / cssW) : 0;
    const drawKey = [width, height, margin, amount].join();
    if (glass.dustKey === drawKey || (settling && glass.dustKey)) return;
    glass.dustKey = drawKey;
    crtDrawInBackground('dust', [width + 2 * margin, height + 2 * margin, amount, margin], image => {
      if (crt.glass !== glass || glass.dustKey !== drawKey) return;
      dust.width = image.width; dust.height = image.height;
      dust.getContext('2d').drawImage(image, 0, 0);
      if (image.close) image.close();
      dust.style.filter = 'blur(0.4px)';
      // Drawn over itself so the thin film still dims and casts a shadow you can see.
      copies.forEach((copy, index) => { copy.width = dust.width; copy.height = dust.height; for (let pass = 0; pass < 2 + index; pass++) copy.getContext('2d').drawImage(dust, 0, 0); });
    });
  }
  // The whole dust film, seeded so the same marks come each time. Runs in a worker where it can (42-crt-background.js).
  function crtDustImage(width, height, amount, inset) {
    const canvas = crtNewCanvas(width, height);
    crtDrawDust(canvas.getContext('2d'), width, height, amount, crtSeededRandom(7919), inset);
    return canvas;
  }
  const crtCurve = (context, x, y, angle, length, bend) => {
    const cos = Math.cos(angle), sin = Math.sin(angle);
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(x + cos * length / 2 - sin * bend, y + sin * length / 2 + cos * bend, x + cos * length, y + sin * length);
    context.stroke();
  };
  // Dust is grey-brown: the film's colour, and a paler one for the specks, fibers and ridges.
  const CRT_DUST_FILM = '172,156,136', CRT_DUST_PALE = '206,190,166';
  // Soft blotchy noise: a few random cells stretched smooth over the canvas, alpha 0 to 1.
  function crtDustNoise(width, height, cellsAcross, cellsDown, random) {
    const cells = crtNewCanvas(cellsAcross, cellsDown);
    const cellContext = cells.getContext('2d'), image = cellContext.createImageData(cellsAcross, cellsDown);
    for (let at = 0; at < image.data.length; at += 4) image.data[at + 3] = 255 * random();
    cellContext.putImageData(image, 0, 0);
    const noise = crtNewCanvas(width, height);
    const noiseContext = noise.getContext('2d');
    noiseContext.imageSmoothingEnabled = true;
    noiseContext.imageSmoothingQuality = 'high';
    noiseContext.drawImage(cells, 0, 0, width, height);
    return noise;
  }
  // A grain of dust: a small lumpy polygon, not a disc.
  function crtDustGrain(context, x, y, radius, random) {
    const corners = 5 + Math.floor(random() * 3), turn = random() * 2 * Math.PI;
    context.beginPath();
    for (let corner = 0; corner < corners; corner++) {
      const angle = turn + corner / corners * 2 * Math.PI, reach = radius * (0.55 + random() * 0.6);
      context[corner ? 'lineTo' : 'moveTo'](x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
    }
    context.fill();
  }
  // The cloth never reaches the rim, so dust cakes there (inset is the ring's width, which the band reaches across): a narrow uneven band
  // with a hard line against the frame, thinning inward in drifts of crumbs, a little heavier along the bottom and in the corners.
  function crtCakeDustAtEdges(context, width, height, amount, random, inset) {
    const unit = height / 720, reach = (18 + 22 * amount) * unit + inset, strength = 0.55 + 0.45 * amount;
    const caked = crtNewCanvas(width, height);
    const cake = caked.getContext('2d');
    const edges = [[0, 0, 1, 0, 1], [width, 0, -1, 0, 1], [0, 0, 0, 1, 0.8], [0, height, 0, -1, 1.3]];
    edges.forEach(([x, y, inX, inY, weight]) => {
      const depth = reach * weight, band = cake.createLinearGradient(x, y, x + inX * depth, y + inY * depth);
      band.addColorStop(0, 'rgba(' + CRT_DUST_FILM + ',' + (0.6 * strength).toFixed(3) + ')');
      band.addColorStop(0.15, 'rgba(' + CRT_DUST_FILM + ',' + (0.3 * strength).toFixed(3) + ')');
      band.addColorStop(0.5, 'rgba(' + CRT_DUST_FILM + ',' + (0.08 * strength).toFixed(3) + ')');
      band.addColorStop(1, 'rgba(' + CRT_DUST_FILM + ',0)');
      cake.fillStyle = band;
      cake.fillRect(inX ? Math.min(x, x + inX * depth) : 0, inY ? Math.min(y, y + inY * depth) : 0, inX ? depth : width, inY ? depth : height);
    });
    // Drifts: clusters of crumbs along the edges, packed tight at the rim and scattering inward.
    const crumb = (x, y) => {
      cake.fillStyle = 'rgba(' + (random() < 0.5 ? CRT_DUST_PALE : CRT_DUST_FILM) + ',' + (0.25 + random() * 0.5 * strength).toFixed(3) + ')';
      crtDustGrain(cake, x, y, (0.4 + random() * random() * 2.2) * unit, random);
    };
    for (let drift = 0, drifts = Math.round((width + height) / (40 * unit) * strength); drift < drifts; drift++) {
      const side = Math.floor(random() * 4), along = random(), spread = (10 + random() * 50) * unit;
      for (let at = 0, crumbs = 20 + random() * 60 * strength; at < crumbs; at++) {
        const shift = along + crtBell(random) * spread / (side < 2 ? height : width), depth = reach * edges[side][4] * random() * random() * random() * 1.4;
        if (side === 0) crumb(depth, shift * height);
        else if (side === 1) crumb(width - depth, shift * height);
        else if (side === 2) crumb(shift * width, depth);
        else crumb(shift * width, height - depth);
      }
    }
    [[0, 0], [width, 0], [0, height], [width, height]].forEach(([cornerX, cornerY]) => {
      for (let at = 0; at < 160 * strength; at++) {
        const angle = random() * Math.PI / 2, distance = reach * 1.6 * random() * random();
        crumb(cornerX + Math.cos(angle) * distance * (cornerX ? -1 : 1), cornerY + Math.sin(angle) * distance * (cornerY ? -1 : 1));
      }
    });
    cake.lineWidth = 1.5 * unit;
    cake.strokeStyle = 'rgba(' + CRT_DUST_PALE + ',' + (0.35 * strength).toFixed(3) + ')';
    cake.strokeRect(unit, unit, width - 2 * unit, height - 2 * unit);
    // Uneven along its length: thick in places, almost gone in others.
    cake.globalCompositeOperation = 'destination-in';
    cake.drawImage(crtDustNoise(width, height, 18, 10, () => 0.25 + 0.75 * random()), 0, 0);
    context.drawImage(caked, 0, 0);
  }
  // Dust, as a film over the whole glass: fine grain and soft mottling, cut through by broad cloth wipes (arcs of bundled strokes with fine streaks),
  // then a few specks and fibers. Its brightness follows the lighting (39-crt-lighting.js).
  function crtDrawDust(context, width, height, amount, random, inset) {
    const unit = height / 720;
    const grain = crtNewCanvas(Math.ceil(width / 2), Math.ceil(height / 2));
    const grainContext = grain.getContext('2d'), image = grainContext.createImageData(grain.width, grain.height);
    for (let at = 0; at < image.data.length; at += 4) {
      [image.data[at], image.data[at + 1], image.data[at + 2]] = CRT_DUST_FILM.split(',');
      image.data[at + 3] = 255 * (0.12 + 0.35 * random() * random());
    }
    grainContext.putImageData(image, 0, 0);
    // A thin even film, mottled thicker and thinner, with the grain on top.
    const mottle = crtDustNoise(width, height, 24, 14, random), film = crtNewCanvas(width, height);
    const filmContext = film.getContext('2d');
    filmContext.fillStyle = 'rgba(' + CRT_DUST_FILM + ',0.22)';
    filmContext.fillRect(0, 0, width, height);
    filmContext.globalCompositeOperation = 'destination-in';
    filmContext.drawImage(mottle, 0, 0);
    context.fillStyle = 'rgba(' + CRT_DUST_FILM + ',0.05)';
    context.fillRect(0, 0, width, height);
    context.drawImage(film, 0, 0);
    context.globalAlpha = 0.5;
    context.imageSmoothingEnabled = true;
    context.drawImage(grain, 0, 0, width, height);
    context.globalAlpha = 1;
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
    crtCakeDustAtEdges(context, width, height, amount, random, inset);
    // Specks: mostly single fine grains, a few larger crumbs.
    for (let speck = 0, count = Math.round(amount * width * height / 1500); speck < count; speck++) {
      context.fillStyle = 'rgba(' + CRT_DUST_PALE + ',' + (0.3 + random() * 0.5).toFixed(2) + ')';
      crtDustGrain(context, random() * width, random() * height, Math.max(0.7, (0.35 + Math.pow(random(), 4) * 2.4) * unit), random);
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
