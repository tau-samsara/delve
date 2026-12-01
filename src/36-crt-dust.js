  // ---------------------------------------------------------------------------
  // Tube dust: a grey-brown film over the glass and over the black ring Glass thickness makes, drawn once for a size and an amount. Its
  // brightness, dimming and shadows follow the lighting (39-crt-lighting.js); the glass layers it sits in are made in 35-crt-glass.js.
  // ---------------------------------------------------------------------------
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
  // then a few specks and fibers. Its brightness follows the lighting (39-crt-lighting.js).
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
