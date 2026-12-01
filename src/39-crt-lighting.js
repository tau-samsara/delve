  // ---------------------------------------------------------------------------
  // Tube lighting (from v3's Lighting page): the room's light on the screen. Ambient light lifts the blacks; the veiling glare is a
  // pale wash on the glass, strongest toward the light or even all over; the cabinet's bezel casts a shadow on the picture's edge and
  // its flat face one on the slope; the glass scratches cast shadows too. The light direction is the way the light travels (0 degrees
  // right, 90 down), so 45 comes from the top left; it also lights the cabinet's slope. The reflection of a room object is in 40-crt-reflections.js.
  // ---------------------------------------------------------------------------
  const CRT_AMBIENT_SCALE = 0.5, CRT_GLARE_PEAK = 0.5, CRT_GLARE_EDGE = 0.18, CRT_GLARE_HAZE = 0.22, CRT_GLARE_REACH = 0.38;
  // How much each light brings out the dust (at full strength), and how much of it shows in a dark room.
  // How much each light brings out the dust and the abrasions (at full strength).
  const CRT_LIT_AMBIENT = 0.3, CRT_LIT_GLARE = 0.6, CRT_LIT_HAZE = 0.4;
  // A shadow is three blurred copies of an opening's outline: [name, blur, throw (both in slope widths), opacity].
  const CRT_SHADOW_LAYERS = [['a', 0.45, 0.35, 0.75], ['m', 0.15, 0.57, 0.7], ['c', 0.035, 0.17, 0.85]];

  // Three blurred paths in parent, their filters in defs; returns [{ path, filter }] in CRT_SHADOW_LAYERS order.
  function crtAddShadowPaths(parent, defs, prefix, fill) {
    return CRT_SHADOW_LAYERS.map(([name, , , opacity]) => {
      const filter = document.createElementNS(CRT_SVG, 'filter');
      filter.id = prefix + name;
      filter.setAttribute('filterUnits', 'userSpaceOnUse');
      filter.append(document.createElementNS(CRT_SVG, 'feGaussianBlur'));
      defs.append(filter);
      const path = document.createElementNS(CRT_SVG, 'path');
      path.setAttribute('fill', fill);
      path.setAttribute('fill-opacity', opacity);
      path.setAttribute('fill-rule', 'evenodd');
      path.setAttribute('filter', 'url(#' + prefix + name + ')');
      parent.append(path);
      return { path, filter };
    });
  }

  // The lighting layers: ambient under the tint, glare and the scratch shadows under the scratches, and the picture's shadow over the frame.
  function crtMakeLighting(tube, glass, cabinet, frame) {
    const layer = (blend, before) => {
      const element = document.createElement('div');
      element.style.display = 'none';
      element.style.background = 'transparent';
      element.style.mixBlendMode = blend;
      tube.insertBefore(element, before);
      return element;
    };
    const shadow = document.createElementNS(CRT_SVG, 'svg');
    Object.assign(shadow.style, { position: 'absolute', left: '0', top: '0', width: '100%', height: '100%', display: 'none', mixBlendMode: 'color-burn' });
    const shadowDefs = document.createElementNS(CRT_SVG, 'defs');
    shadow.append(shadowDefs);
    const shadowLayers = crtAddShadowPaths(shadow, shadowDefs, 'delve-crt-shadow-', '#999');
    frame.after(shadow);
    // The same shadow over the glass's black ring (and its dust), which lies outside the tube: its box starts at the ring, its coordinates at the tube.
    const ringShadow = document.createElementNS(CRT_SVG, 'svg');
    Object.assign(ringShadow.style, { position: 'absolute', pointerEvents: 'none', display: 'none', mixBlendMode: 'color-burn' });
    const ringDefs = document.createElementNS(CRT_SVG, 'defs');
    ringShadow.append(ringDefs);
    const ringLayers = crtAddShadowPaths(ringShadow, ringDefs, 'delve-crt-ring-shadow-', '#999');
    // The same on the slope, black, under the slope's own shading and kept to the slope.
    const slopeGroup = document.createElementNS(CRT_SVG, 'g');
    slopeGroup.setAttribute('clip-path', 'url(#delve-crt-slope)');
    const slopeLayers = crtAddShadowPaths(slopeGroup, cabinet.slope.querySelector('defs'), 'delve-crt-slope-shadow-', '#000');
    cabinet.parts.shade.parentNode.before(slopeGroup);
    return {
      ambient: layer(CRT_ADD_BLEND, glass.tint), glare: layer('screen', glass.scratches), reflection: crtMakeReflection(layer('screen', glass.scratches)), scratchShadow: layer('color-burn', glass.scratches), scratchCast: layer('color-burn', glass.scratches),
      shadow, shadowLayers, ringShadow, ringLayers, slopeGroup, slopeLayers, shadowKey: '', scratchKey: -1,
    };
  }

  // Run with each layout. averageMask is how much light the mask lets through (1 without a mask), as the brightness gain makes up for it.
  function crtApplyLighting(cssW, cssH, averageMask) {
    const { lighting, cabinet } = crt;
    const amount = key => settings[key] / 100;
    const angle = settings.crtLightAngle * Math.PI / 180;

    const ambient = amount('crtAmbient');
    lighting.ambient.style.display = ambient > 0 ? '' : 'none';
    if (ambient > 0) {
      const level = Math.round(255 * ambient * CRT_AMBIENT_SCALE * averageMask);
      lighting.ambient.style.background = 'rgb(' + level + ',' + level + ',' + level + ')';
    }

    const glare = amount('crtGlare'), haze = amount('crtGlareHaze'), size = amount('crtGlareSize');
    const centerX = (0.5 - Math.cos(angle) * CRT_GLARE_REACH) * cssW, centerY = (0.5 - Math.sin(angle) * CRT_GLARE_REACH) * cssH;
    lighting.glare.style.display = glare > 0 || haze > 0 ? '' : 'none';
    if (glare > 0 || haze > 0) {
      const white = alpha => 'rgba(255,255,255,' + alpha.toFixed(3) + ')';
      const veil = white(haze * CRT_GLARE_HAZE);
      lighting.glare.style.background = 'radial-gradient(ellipse ' + (size * cssW).toFixed(1) + 'px ' + (size * cssH).toFixed(1) + 'px at ' + centerX.toFixed(1) + 'px ' + centerY.toFixed(1) + 'px, '
        + white(glare * CRT_GLARE_PEAK) + ', ' + white(glare * CRT_GLARE_EDGE) + ' 45%, ' + white(0) + ' 100%), linear-gradient(' + veil + ', ' + veil + ')';
    }

    // Dust shows as much as the room is lit and glint most where the glare is.
    const lit = Math.min(1, ambient / 0.3 * CRT_LIT_AMBIENT + glare * CRT_LIT_GLARE + haze * CRT_LIT_HAZE);
    // The ring's dust is offset by the ring's margin, so its mask is too.
    const glareMask = shift => glare > 0 ? 'radial-gradient(ellipse ' + (size * cssW).toFixed(1) + 'px ' + (size * cssH).toFixed(1) + 'px at ' + (centerX + shift).toFixed(1) + 'px ' + (centerY + shift).toFixed(1) + 'px, #000, rgba(0,0,0,' + (1 - 0.6 * glare).toFixed(2) + '))' : '';
    crtLightBlemishes(cssW, angle, lit, glareMask);

    crtApplyScratchShadows(cssW, angle);
    crtApplyReflection(cssW, cssH);

    const length = amount('crtShadowLength');
    const shadowOn = length > 0 && !cabinet.element.hidden && !!cabinet.holePath;
    const ring = crt.glass.ring;
    lighting.ringShadow.style.display = shadowOn && ring && amount('crtDust') > 0 ? '' : 'none';
    lighting.shadow.style.display = shadowOn ? '' : 'none';
    lighting.slopeGroup.style.display = shadowOn ? '' : 'none';
    if (!shadowOn) { lighting.shadowKey = ''; return; }
    const key = [cssW, cssH, cabinet.depth, settings.crtShadowSharp, settings.crtLightAngle, settings.crtShadowLength, cabinet.holePath, cabinet.outerPath, ring && ring.key].join();
    if (key === lighting.shadowKey) return;
    lighting.shadowKey = key;
    const { depth } = cabinet;
    const reach = 4 * 0.9 * depth + 1.8 * depth + 8, blurScale = 2 * (1 - amount('crtShadowSharp'));
    // Each shadow is the area outside an opening, moved by the throw and blurred.
    const place = (layers, width, height, opening) => {
      const outline = 'M' + (-2 * reach) + ',' + (-2 * reach) + 'H' + (width + 2 * reach) + 'V' + (height + 2 * reach) + 'H' + (-2 * reach) + 'Z' + opening;
      layers.forEach(({ path, filter }, index) => {
        const [, blur, thrown] = CRT_SHADOW_LAYERS[index];
        filter.firstElementChild.setAttribute('stdDeviation', Math.max(0.3, blur * depth * blurScale).toFixed(2));
        [['x', -reach], ['y', -reach], ['width', width + 2 * reach], ['height', height + 2 * reach]].forEach(([name, value]) => filter.setAttribute(name, value.toFixed(2)));
        path.setAttribute('transform', 'translate(' + (thrown * depth * length * Math.cos(angle)).toFixed(2) + ',' + (thrown * depth * length * Math.sin(angle)).toFixed(2) + ')');
        path.setAttribute('d', outline);
      });
    };
    lighting.shadow.setAttribute('viewBox', '0 0 ' + cssW + ' ' + cssH);
    place(lighting.shadowLayers, cssW, cssH, cabinet.holePath);
    if (ring) {
      Object.assign(lighting.ringShadow.style, { left: ring.left + 'px', top: ring.top + 'px', width: ring.totalW + 'px', height: ring.totalH + 'px', clipPath: "path(evenodd, '" + ring.path + "')" });
      lighting.ringShadow.setAttribute('viewBox', [-ring.margin, -ring.margin, ring.totalW, ring.totalH].join(' '));
      place(lighting.ringLayers, cssW, cssH, cabinet.holePath);
    }
    place(lighting.slopeLayers, cabinet.totalWidth, cabinet.totalHeight, cabinet.outerPath);
  }

  // The blemishes that follow the light: [layer, saved amount, share showing in a dark room, dimming, scatters light].
  const CRT_LIT_BLEMISHES = [['dust', 'crtDust', 0.35, 0.6, true]];
  function crtLightBlemishes(cssW, angle, lit, glareMask) {
    const { glass } = crt;
    // Like the scratches, the dust casts a close shadow and a soft one thrown by the glass's thickness; with no thickness there is none.
    const thrown = settings.crtGlassThickness / 100 * cssW, near = thrown * 0.2;
    CRT_LIT_BLEMISHES.forEach(([name, key, dark, dim, scatters]) => {
      const strength = 0.4 + 0.6 * settings[key] / 100, pale = glass[name], dimmer = glass[name + 'Dark'];
      pale.style.opacity = (strength * (dark + (1 - dark) * lit)).toFixed(3);
      pale.style.maskImage = pale.style.webkitMaskImage = glareMask(0);
      // Dust also scatters the light: a halo round every mark that grows with the light on it.
      if (scatters) pale.style.filter = 'blur(0.4px) brightness(' + (0.45 + 0.55 * lit).toFixed(2) + ') drop-shadow(0 0 ' + (1 + 3 * lit).toFixed(1) + 'px rgba(' + CRT_DUST_PALE + ',' + (0.25 + 0.6 * lit).toFixed(2) + '))';
      if (name === 'dust') Object.assign(glass.ringDust.style, { opacity: pale.style.opacity, filter: pale.style.filter, maskImage: glareMask(crt.glass.ring ? crt.glass.ring.margin : 0) });
      dimmer.style.filter = 'brightness(0.35)';
      dimmer.style.opacity = (dim * strength).toFixed(3);
      [[glass[name + 'Shadow'], near, 0, 0.8], [glass[name + 'Cast'], thrown, thrown * 0.25, 0.75]].forEach(([caster, distance, blur, opacity]) => {
        caster.style.filter = 'grayscale(1) brightness(0.95)' + (blur ? ' blur(' + blur.toFixed(1) + 'px)' : '');
        caster.style.transform = 'translate(' + (Math.cos(angle) * distance).toFixed(2) + 'px,' + (Math.sin(angle) * distance).toFixed(2) + 'px)';
        if (!(thrown > 0)) caster.style.display = 'none';
        caster.style.opacity = (opacity * strength).toFixed(3);
      });
    });
  }

  // The scratches cast two shadows on the glass's depth: a close one and a soft one thrown by the glass's thickness.
  function crtApplyScratchShadows(cssW, angle) {
    const { lighting, glass } = crt;
    const thickness = settings.crtGlassThickness / 100, scratches = settings.crtScratches / 100;
    const on = scratches > 0 && thickness > 0;
    lighting.scratchShadow.style.display = lighting.scratchCast.style.display = on ? '' : 'none';
    if (!on) return;
    if (lighting.scratchKey !== glass.scratchKey) {
      lighting.scratchKey = glass.scratchKey;
      const grey = glass.scratches.innerHTML.replace('stroke="#9a9a9a"', 'stroke="#999"');
      lighting.scratchShadow.innerHTML = grey;
      lighting.scratchCast.innerHTML = grey.replace('stroke-width="0.5"', 'stroke-width="1.6"');
    }
    const thrown = thickness * cssW, near = thrown * 0.2;
    lighting.scratchShadow.style.transform = 'translate(' + (Math.cos(angle) * near).toFixed(2) + 'px,' + (Math.sin(angle) * near).toFixed(2) + 'px)';
    lighting.scratchShadow.style.opacity = (scratches * 0.8).toFixed(3);
    lighting.scratchCast.style.transform = 'translate(' + (Math.cos(angle) * thrown).toFixed(2) + 'px,' + (Math.sin(angle) * thrown).toFixed(2) + 'px)';
    lighting.scratchCast.style.filter = 'blur(' + (thrown * 0.25).toFixed(1) + 'px)';
    lighting.scratchCast.style.opacity = (scratches * 0.75).toFixed(3);
  }
