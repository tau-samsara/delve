  // ---------------------------------------------------------------------------
  // Tube cabinet (from v3's Cabinet page): the sloped plastic bezel around the picture, and the frame glow, the picture's light
  // spilling onto it. It is drawn in a layer beside the tube, and the tube shrinks to leave room for the bezel. The flat face
  // of the bezel is drawn under the tube, and the player is masked to the monitor's outline. The slope is lit from the Lighting
  // group's light direction; the bezel's shadow on the picture is in 39-crt-lighting.js.
  // ---------------------------------------------------------------------------
  const CRT_RAMP_POINTS = 480, CRT_FAN_STEPS = 8, CRT_SLOPE_LIT = 0.08, CRT_SLOPE_DARK = 0.5, CRT_RAMP_SHADE = 0.6, CRT_RAMP_SHADE_BLUR = 0.3;
  const CRT_GLOW_RES = 96, CRT_GLOW_MIRROR_RES = 192, CRT_GLOW_REACH = 0.8, CRT_GLOW_GROW = 1, CRT_GLOW_BAND = 0.55, CRT_GLOW_FADE = 0.18;
  const CRT_SVG = 'http://www.w3.org/2000/svg';

  // Where a point of the flat picture lands on the curved screen: the warp run backwards.
  function crtInvertWarp(warp, targetX, targetY) {
    let x = targetX, y = targetY;
    for (let step = 0; step < 14; step++) {
      const at = warp(x, y), errorX = at[0] - targetX, errorY = at[1] - targetY;
      if (Math.abs(errorX) + Math.abs(errorY) < 1e-8) break;
      const h = 1e-4, atX = warp(x + h, y), atY = warp(x, y + h);
      const a = (atX[0] - at[0]) / h, b = (atY[0] - at[0]) / h, c = (atX[1] - at[1]) / h, d = (atY[1] - at[1]) / h;
      const det = a * d - b * c;
      if (Math.abs(det) < 1e-9) break;
      x -= (d * errorX - b * errorY) / det;
      y -= (-c * errorX + a * errorY) / det;
    }
    return [x, y];
  }

  // The outline of the picture's edge (a rectangle with rounded corners, corner in picture heights; inset moves it in, negative out) as seen on the curved screen.
  // The last few are kept: most settings of the cabinet and the glass leave some of them as they were.
  const CRT_OUTLINES_KEPT = 8;
  const crtOutlines = new Map();
  function crtGlassOutline(warp, aspect, corner, count, inset = 0) {
    const key = [warp.gl && warp.gl.R, warp.gl && warp.gl.L, warp.gl && warp.gl.w, aspect, corner, count, inset].join();
    if (!crtOutlines.has(key)) {
      crtOutlines.set(key, crtTraceOutline(warp, aspect, corner, count, inset));
      if (crtOutlines.size > CRT_OUTLINES_KEPT) crtOutlines.delete(crtOutlines.keys().next().value);
    }
    return crtOutlines.get(key);
  }
  function crtTraceOutline(warp, aspect, corner, count, inset) {
    const halfWidth = 0.5 * aspect - inset, halfHeight = 0.5 - inset, radius = Math.min(corner, halfHeight, halfWidth);
    const density = count / (4 * (halfWidth - radius) + 4 * (halfHeight - radius) + 2 * Math.PI * radius);
    const parts = [];
    const line = (x0, y0, x1, y1) => parts.push({ steps: Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * density)), at: t => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t] });
    const arc = (centerX, centerY, start) => {
      if (radius < 1e-6) return;
      parts.push({ arc: true, steps: Math.max(24, Math.ceil(radius * Math.PI / 2 * density)), at: t => [centerX + radius * Math.cos(start + t * Math.PI / 2), centerY + radius * Math.sin(start + t * Math.PI / 2)] });
    };
    line(halfWidth, 0, halfWidth, halfHeight - radius);
    arc(halfWidth - radius, halfHeight - radius, 0);
    line(halfWidth - radius, halfHeight, -(halfWidth - radius), halfHeight);
    arc(-(halfWidth - radius), halfHeight - radius, Math.PI / 2);
    line(-halfWidth, halfHeight - radius, -halfWidth, -(halfHeight - radius));
    arc(-(halfWidth - radius), -(halfHeight - radius), Math.PI);
    line(-(halfWidth - radius), -halfHeight, halfWidth - radius, -halfHeight);
    arc(halfWidth - radius, -(halfHeight - radius), Math.PI * 1.5);
    line(halfWidth, -(halfHeight - radius), halfWidth, 0);
    const points = [];
    points.arcs = [];
    for (const part of parts) {
      if (part.arc) points.arcs.push([points.length, part.steps]);
      for (let step = 0; step < part.steps; step++) {
        const [x, y] = part.at(step / part.steps);
        points.push(crtInvertWarp(warp, x / aspect, y));
      }
    }
    return points;
  }

  // A smooth closed path through the points (Catmull-Rom as Beziers), moved by the offset.
  function crtClosedPath(points, offsetX, offsetY) {
    const count = points.length;
    const X = point => offsetX + point[0], Y = point => offsetY + point[1];
    const fixed = number => number.toFixed(2);
    let path = 'M' + fixed(X(points[0])) + ',' + fixed(Y(points[0]));
    for (let index = 0; index < count; index++) {
      const p0 = points[(index + count - 1) % count], p1 = points[index], p2 = points[(index + 1) % count], p3 = points[(index + 2) % count];
      path += 'C' + fixed(X(p1) + (X(p2) - X(p0)) / 6) + ',' + fixed(Y(p1) + (Y(p2) - Y(p0)) / 6) + ' ' + fixed(X(p2) - (X(p3) - X(p1)) / 6) + ',' + fixed(Y(p2) - (Y(p3) - Y(p1)) / 6) + ' ' + fixed(X(p2)) + ',' + fixed(Y(p2));
    }
    return path + 'Z';
  }

  // A rectangle with round corners as a path.
  function crtRoundedRectangle(x0, y0, x1, y1, corner) {
    if (!(corner >= 0.5)) return 'M' + x0 + ',' + y0 + 'H' + x1 + 'V' + y1 + 'H' + x0 + 'Z';
    const arc = (x, y) => 'A' + corner + ',' + corner + ' 0 0 1 ' + x + ',' + y;
    return 'M' + (x0 + corner) + ',' + y0 + 'H' + (x1 - corner) + arc(x1, y0 + corner) + 'V' + (y1 - corner) + arc(x1 - corner, y1) + 'H' + (x0 + corner) + arc(x0, y1 - corner) + 'V' + (y0 + corner) + arc(x0 + corner, y0) + 'Z';
  }

  // The cabinet layer: the slope drawn as an SVG, and above it the frame glow (a small canvas of the picture, blurred, added to the slope).
  function crtMakeCabinet() {
    const element = document.createElement('div');
    element.className = 'delve-crt-cabinet';
    element.hidden = true;
    // Black under the tube, the shape of the slope's opening, so no gap shows between the glass ring and the slope at the corners.
    const backing = document.createElement('div');
    backing.hidden = true;
    Object.assign(backing.style, { position: 'absolute', pointerEvents: 'none', background: '#000' });
    // The bezel's flat face: the whole monitor in the slope's dark plastic, under the tube and the backing.
    const face = document.createElement('div');
    face.hidden = true;
    Object.assign(face.style, { position: 'absolute', pointerEvents: 'none', background: '#060607' });
    const slope = document.createElementNS(CRT_SVG, 'svg');
    slope.innerHTML = '<defs><clipPath id="delve-crt-slope" clipPathUnits="userSpaceOnUse"><path clip-rule="evenodd"/></clipPath><filter id="delve-crt-slope-blur" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1"/></filter></defs>'
      + '<path data-part="fill" fill-rule="evenodd" fill="#060607"/>'
      + '<g clip-path="url(#delve-crt-slope)"><path data-part="top"/><path data-part="left"/><path data-part="right"/><path data-part="bottom"/><path data-part="seam" fill="none" stroke="#000" stroke-opacity="0.9" stroke-width="1"/><path data-part="glint" fill="none" stroke="#fff" stroke-opacity="0.09" stroke-width="1"/></g>'
      + '<g clip-path="url(#delve-crt-slope)"><path data-part="shade" fill="none" stroke="#000" stroke-opacity="0.85" filter="url(#delve-crt-slope-blur)"/></g>'
      + '<path data-part="edge" fill="none" stroke="#000" stroke-width="1.5"/>';
    const part = name => slope.querySelector('[data-part="' + name + '"]');
    const fans = [];
    for (let index = 0; index < 4 * CRT_FAN_STEPS; index++) {
      const fan = document.createElementNS(CRT_SVG, 'path');
      part('seam').before(fan);
      fans.push(fan);
    }
    const glow = document.createElement('div');
    glow.className = 'delve-crt-glow';
    glow.style.mixBlendMode = CRT_ADD_BLEND;
    glow.style.overflow = 'hidden';
    const [glowCanvas, mirror, source] = [1, 2, 3].map(() => document.createElement('canvas'));
    [glowCanvas, mirror].forEach(layer => { layer.style.position = 'absolute'; layer.style.left = layer.style.top = '0'; });
    glow.append(glowCanvas, mirror);
    element.append(slope, glow);
    return {
      element, backing, face, slope, glow, glowCanvas, mirror, source, fans, key: '', holePath: '', outerPath: '', depth: 0, totalWidth: 0, totalHeight: 0, glowOn: false, glowAt: 0, glowRect: [0, 0, 1, 1], mirrorRect: [0, 0, 1, 1], pictureWidth: 1, pictureHeight: 1,
      glowCtx: glowCanvas.getContext('2d'), mirrorCtx: mirror.getContext('2d'), sourceCtx: source.getContext('2d'),
      parts: { clip: slope.querySelector('clipPath path'), blur: slope.querySelector('filter feGaussianBlur'), fill: part('fill'), top: part('top'), left: part('left'), right: part('right'), bottom: part('bottom'), seam: part('seam'), glint: part('glint'), shade: part('shade'), edge: part('edge') },
    };
  }

  // Run with each layout. Shows or hides the cabinet and, when its shape changed, redraws the slope; returns nothing.
  function crtApplyCabinet(cssW, cssH, left, top, monitorWidth, fitSpace, heightBound, curvature, warp, wrapX, wrapY) {
    const { cabinet, box, canvas } = crt;
    const half = settings.crtBezel / 200 * monitorWidth;
    if (settings.crtCabinet !== 'on' || !(half >= 1)) {
      cabinet.element.hidden = cabinet.backing.hidden = cabinet.face.hidden = true; cabinet.glowOn = false; cabinet.key = ''; box.style.clipPath = crt.glass.clip;
      crt.wrap.style.removeProperty('clip-path');
      crt.progress.style.left = crt.progress.style.top = '';
      return;
    }
    cabinet.element.hidden = cabinet.backing.hidden = cabinet.face.hidden = false;
    const key = [cssW, cssH, left, top, half, settings.crtFace, settings.crtSlopeThickness, settings.crtSlopeRadius, settings.crtGlassThickness, settings.crtLightAngle, curvature, fitSpace, heightBound, warp && warp.gl.L, wrapX, wrapY].join();
    if (key !== cabinet.key) { cabinet.key = key; crtDrawCabinet(cssW, cssH, left, top, half, fitSpace, heightBound, warp, wrapX, wrapY); }
    box.style.clipPath = crt.glass.clip || cabinet.edgeClip;
    const glowAmount = settings.crtFrameGlow / 100, specular = settings.crtGlowSpecular / 100;
    const picture = canvas.style.filter ? canvas.style.filter + ' ' : '';
    cabinet.glowCanvas.style.filter = picture + 'blur(' + (CRT_GLOW_REACH * half).toFixed(1) + 'px) brightness(1.8)';
    cabinet.glowCanvas.style.opacity = (glowAmount * (1 - 0.6 * specular)).toFixed(3);
    cabinet.mirror.style.display = specular > 0 ? '' : 'none';
    cabinet.mirror.style.filter = picture + 'blur(' + ((0.35 - 0.3 * specular) * half).toFixed(1) + 'px) brightness(1.2)';
    cabinet.mirror.style.opacity = (glowAmount * specular * 0.9).toFixed(3);
    cabinet.glowOn = glowAmount > 0;
    cabinet.glow.hidden = !cabinet.glowOn;
    cabinet.glowAt = 0;
  }

  function crtDrawCabinet(cssW, cssH, left, top, half, fitSpace, heightBound, warp, wrapX, wrapY) {
    const { cabinet, box } = crt;
    const { parts, slope, glow, glowCanvas, mirror, source, fans } = cabinet;
    const face = settings.crtFace / 100, thickness = settings.crtSlopeThickness / 100, radius = settings.crtSlopeRadius / 100;
    // The glass's ring is half under the slope: the slope's inner edge sits half a ring out from the picture.
    const ring = settings.crtGlassThickness / 200 * cssW;
    const margin = Math.ceil(half + ring) + 3, offset = half + margin + ring, totalW = cssW + 2 * offset, totalH = cssH + 2 * offset;
    const frame = { left: left - offset + 'px', top: top - offset + 'px', width: totalW + 'px', height: totalH + 'px' };
    Object.assign(cabinet.element.style, frame);
    Object.assign(cabinet.backing.style, frame);
    Object.assign(cabinet.face.style, frame);
    slope.setAttribute('viewBox', '0 0 ' + totalW + ' ' + totalH);
    slope.setAttribute('width', totalW); slope.setAttribute('height', totalH);
    const aspect = cssW / cssH, identity = (x, y) => [x, y], toPixels = ([x, y]) => [(x + 0.5) * cssW, (y + 0.5) * cssH];
    const edgePoints = crtGlassOutline(warp || identity, aspect, 0, CRT_RAMP_POINTS).map(toPixels);
    const holePoints = ring > 0 ? crtGlassOutline(warp || identity, aspect, 0, CRT_RAMP_POINTS, -ring / cssH).map(toPixels) : edgePoints;
    // The slope's depth beside the picture, and above and below it.
    const depth = (1 - face) * 2 * half, depthVertical = depth * thickness;
    const corner = Math.min(radius * depth, (cssW + 2 * depth) / 2, (cssH + 2 * depthVertical) / 2);
    const round = corner >= 0.5;
    let slopePoints = holePoints;
    if (round) {
      const raw = crtGlassOutline(warp || identity, aspect, corner / cssH, CRT_RAMP_POINTS, -ring / cssH);
      slopePoints = raw.map(toPixels);
      slopePoints.arcs = raw.arcs;
    }
    const x0 = offset - depth - ring, y0 = offset - depthVertical - ring, x1 = offset + cssW + depth + ring, y1 = offset + cssH + depthVertical + ring;
    const outer = crtRoundedRectangle(x0, y0, x1, y1, round ? corner : 0);
    // The monitor's whole outline: the slope and the flat face beyond it. The face is drawn under the tube, and the player is cut to it.
    // The face is as wide on every side; the picture is rounded up to whole pixels and lines, so its width is what is left of the space the monitor fits (the video's height or width).
    const nominalFace = 2 * ring + 2 * half - ring - depth;
    const fitFace = heightBound ? (fitSpace - cssH) / 2 - ring - depthVertical : (fitSpace - cssW) / 2 - ring - depth;
    const flatFace = crtClamp(fitFace, 0, 2 * nominalFace + 4);
    const faceInsetX = ring + depth + flatFace, faceInsetY = ring + depthVertical + flatFace;
    const faceX0 = offset - faceInsetX, faceY0 = offset - faceInsetY, faceX1 = offset + cssW + faceInsetX, faceY1 = offset + cssH + faceInsetY;
    // A pixel larger than the cut, so the smoothed edge of the cut never shows what is behind the face.
    cabinet.face.style.clipPath = "path('" + crtRoundedRectangle(faceX0 - 1, faceY0 - 1, faceX1 + 1, faceY1 + 1, 0) + "')";
    const shiftX = left - offset + wrapX, shiftY = top - offset + wrapY;
    // The progress readout sits at the monitor's top left.
    crt.progress.style.left = faceX0 + shiftX + 8 + 'px'; crt.progress.style.top = faceY0 + shiftY + 8 + 'px';
    crt.wrap.style.clipPath = "path('" + crtRoundedRectangle(faceX0 + shiftX, faceY0 + shiftY, faceX1 + shiftX, faceY1 + shiftY, 0) + "')";
    const inner = crtClosedPath(slopePoints, offset, offset);
    cabinet.edgeClip = "path('" + crtClosedPath(edgePoints, 0, 0) + "')";
    cabinet.holePath = crtClosedPath(holePoints, 0, 0);
    Object.assign(cabinet, { depth, outerPath: outer, totalWidth: totalW, totalHeight: totalH });
    parts.blur.setAttribute('stdDeviation', (CRT_RAMP_SHADE_BLUR * half).toFixed(2));
    cabinet.backing.style.clipPath = "path('" + inner + "')";
    parts.shade.setAttribute('stroke-width', (CRT_RAMP_SHADE * half).toFixed(2));
    parts.shade.setAttribute('d', inner);
    parts.clip.setAttribute('d', outer + inner);
    parts.fill.setAttribute('d', outer + inner);
    parts.edge.setAttribute('d', inner);

    // The slope as lit and shadowed facets: four sides, and a fan of small facets round each rounded corner.
    const centerX = cssW / 2, centerY = cssH / 2;
    const apex = (signX, signY) => {
      let best = slopePoints[0], bestValue = -Infinity;
      for (const point of slopePoints) {
        const value = signX * (point[0] - centerX) / centerX + signY * (point[1] - centerY) / centerY;
        if (value > bestValue) { bestValue = value; best = point; }
      }
      return [offset + best[0], offset + best[1]];
    };
    const quad = (...points) => 'M' + points.map(point => point[0].toFixed(2) + ',' + point[1].toFixed(2)).join('L') + 'Z';
    const lightAngle = settings.crtLightAngle * Math.PI / 180, lightX = -Math.cos(lightAngle), lightY = -Math.sin(lightAngle);   // toward the light
    const shade = (element, facing) => {
      element.setAttribute('fill', facing > 0 ? '#fff' : '#000');
      element.setAttribute('fill-opacity', (facing > 0 ? facing * CRT_SLOPE_LIT : -facing * CRT_SLOPE_DARK).toFixed(3));
    };
    [['top', -lightY], ['left', -lightX], ['right', lightX], ['bottom', lightY]].forEach(([side, facing]) => shade(parts[side], facing));
    let seam = '';
    if (!round) {
      const innerTopLeft = apex(-1, -1), innerTopRight = apex(1, -1), innerBottomRight = apex(1, 1), innerBottomLeft = apex(-1, 1);
      const outerTopLeft = [x0, y0], outerTopRight = [x1, y0], outerBottomRight = [x1, y1], outerBottomLeft = [x0, y1];
      parts.top.setAttribute('d', quad(outerTopLeft, outerTopRight, innerTopRight, innerTopLeft));
      parts.left.setAttribute('d', quad(outerBottomLeft, outerTopLeft, innerTopLeft, innerBottomLeft));
      parts.right.setAttribute('d', quad(outerTopRight, outerBottomRight, innerBottomRight, innerTopRight));
      parts.bottom.setAttribute('d', quad(outerBottomRight, outerBottomLeft, innerBottomLeft, innerBottomRight));
      seam = [[outerTopLeft, innerTopLeft], [outerTopRight, innerTopRight], [outerBottomRight, innerBottomRight], [outerBottomLeft, innerBottomLeft]].map(([from, to]) => 'M' + from[0].toFixed(2) + ',' + from[1].toFixed(2) + 'L' + to[0].toFixed(2) + ',' + to[1].toFixed(2)).join('');
      fans.forEach(fan => fan.setAttribute('d', ''));
    } else {
      const corners = [[x0 + corner, y0 + corner, Math.PI], [x1 - corner, y0 + corner, 1.5 * Math.PI], [x1 - corner, y1 - corner, 0], [x0 + corner, y1 - corner, 0.5 * Math.PI]];
      const arcOf = [2, 3, 0, 1];
      const inside = corners.map((_, index) => {
        const [start, count] = slopePoints.arcs[arcOf[index]];
        return Array.from({ length: CRT_FAN_STEPS + 1 }, (__, step) => {
          const point = slopePoints[(start + Math.round(step / CRT_FAN_STEPS * count)) % slopePoints.length];
          return [offset + point[0], offset + point[1]];
        });
      });
      parts.top.setAttribute('d', quad([x0 + corner, y0], [x1 - corner, y0], inside[1][0], inside[0][CRT_FAN_STEPS]));
      parts.right.setAttribute('d', quad([x1, y0 + corner], [x1, y1 - corner], inside[2][0], inside[1][CRT_FAN_STEPS]));
      parts.bottom.setAttribute('d', quad([x1 - corner, y1], [x0 + corner, y1], inside[3][0], inside[2][CRT_FAN_STEPS]));
      parts.left.setAttribute('d', quad([x0, y1 - corner], [x0, y0 + corner], inside[0][0], inside[3][CRT_FAN_STEPS]));
      for (let index = 0; index < 4; index++) {
        const [arcX, arcY, startAngle] = corners[index];
        for (let step = 0; step < CRT_FAN_STEPS; step++) {
          const fan = fans[index * CRT_FAN_STEPS + step];
          const a0 = startAngle + step / CRT_FAN_STEPS * 0.5 * Math.PI, a1 = startAngle + (step + 1) / CRT_FAN_STEPS * 0.5 * Math.PI, middle = (a0 + a1) / 2;
          fan.setAttribute('d', quad([arcX + corner * Math.cos(a0), arcY + corner * Math.sin(a0)], [arcX + corner * Math.cos(a1), arcY + corner * Math.sin(a1)], inside[index][step + 1], inside[index][step]));
          shade(fan, Math.cos(middle) * lightX + Math.sin(middle) * lightY);
        }
      }
    }
    parts.seam.setAttribute('d', seam);
    parts.glint.setAttribute('d', seam);
    parts.glint.setAttribute('transform', 'translate(1,0)');

    // The glow: kept to the slope, to the middle of each side, and drawn from small canvases.
    Object.assign(glow.style, { width: totalW + 'px', height: totalH + 'px', clipPath: "path(evenodd, '" + outer + inner + "')" });
    const low = (1 - CRT_GLOW_BAND) / 2 * 100, high = 100 - low, fade = CRT_GLOW_FADE * 100;
    const band = direction => 'linear-gradient(' + direction + ', transparent ' + (low - fade).toFixed(1) + '%, #000 ' + (low + fade).toFixed(1) + '%, #000 ' + (high - fade).toFixed(1) + '%, transparent ' + (high + fade).toFixed(1) + '%)';
    glow.style.maskImage = glow.style.webkitMaskImage = band('to right') + ', ' + band('to bottom');
    const glowWidth = CRT_GLOW_RES, glowHeight = Math.max(8, Math.round(CRT_GLOW_RES * totalH / totalW));
    glowCanvas.width = glowWidth; glowCanvas.height = glowHeight;
    Object.assign(glowCanvas.style, { width: totalW + 'px', height: totalH + 'px' });
    const grow = CRT_GLOW_GROW * half;
    cabinet.glowRect = [(offset - grow) / totalW * glowWidth, (offset - grow) / totalH * glowHeight, (cssW + 2 * grow) / totalW * glowWidth, (cssH + 2 * grow) / totalH * glowHeight];
    const mirrorWidth = CRT_GLOW_MIRROR_RES, mirrorHeight = Math.max(8, Math.round(CRT_GLOW_MIRROR_RES * totalH / totalW));
    mirror.width = mirrorWidth; mirror.height = mirrorHeight;
    Object.assign(mirror.style, { width: totalW + 'px', height: totalH + 'px' });
    cabinet.mirrorRect = [offset / totalW * mirrorWidth, offset / totalH * mirrorHeight, cssW / totalW * mirrorWidth, cssH / totalH * mirrorHeight];
    // The picture is mirrored in the glass's outer edge, so each copy lies a ring's width (twice, both sides of the edge) farther out.
    cabinet.mirrorGap = [2 * ring / totalW * mirrorWidth, 2 * ring / totalH * mirrorHeight];
    source.width = CRT_GLOW_RES; source.height = Math.max(8, Math.round(CRT_GLOW_RES * cssH / cssW));
    cabinet.pictureWidth = cssW; cabinet.pictureHeight = cssH;
  }

  // Run with each picture, at the glow update rate: the picture as it is zoomed and shifted, shrunk; the glow and the mirrored copies are made from it.
  function crtRenderGlow(now) {
    const { cabinet, canvas, zoom } = crt;
    if (!cabinet.glowOn || now - cabinet.glowAt < 1000 / settings.crtGlowRate - 4) return;
    cabinet.glowAt = now;
    const { source, sourceCtx, glowCtx, glowCanvas, mirrorCtx, mirror } = cabinet;
    sourceCtx.globalCompositeOperation = 'source-over';
    sourceCtx.clearRect(0, 0, source.width, source.height);
    sourceCtx.imageSmoothingEnabled = true;
    const width = source.width * zoom.scaleX, height = source.height * zoom.scaleY;
    sourceCtx.drawImage(canvas, source.width / 2 + zoom.shiftX / cabinet.pictureWidth * source.width - width / 2, source.height / 2 + zoom.shiftY / cabinet.pictureHeight * source.height - height / 2, width, height);
    glowCtx.clearRect(0, 0, glowCanvas.width, glowCanvas.height);
    glowCtx.imageSmoothingEnabled = true;
    glowCtx.drawImage(source, ...cabinet.glowRect);
    if (mirror.style.display === 'none') return;
    const [mirrorX, mirrorY, mirrorW, mirrorH] = cabinet.mirrorRect, [gapX, gapY] = cabinet.mirrorGap;
    mirrorCtx.clearRect(0, 0, mirror.width, mirror.height);
    mirrorCtx.imageSmoothingEnabled = true;
    for (const stepX of [-1, 0, 1]) {
      for (const stepY of [-1, 0, 1]) {
        if (!stepX && !stepY) continue;
        mirrorCtx.save();
        mirrorCtx.translate(mirrorX + stepX * (mirrorW + gapX) + (stepX ? mirrorW : 0), mirrorY + stepY * (mirrorH + gapY) + (stepY ? mirrorH : 0));
        mirrorCtx.scale(stepX ? -1 : 1, stepY ? -1 : 1);
        mirrorCtx.drawImage(source, 0, 0, mirrorW, mirrorH);
        mirrorCtx.restore();
      }
    }
  }
