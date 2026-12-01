  // ---------------------------------------------------------------------------
  // Tube reflections (from v3's Lighting page): a pale reflection of a room object in the glass, drawn as a small SVG scene (a window, a lamp,
  // ceiling lights, ...), flipped to the side the light comes from, tilted for foreshortening and blurred by the edge sharpness. Choosing a
  // shape also sets its size and place. The layer follows the screen's curvature through the picture's own warp, as an SVG displacement map,
  // and the dust on the glass (35-crt-glass.js) hides it. The layer lies over the glass's ring too: the scene keeps its place on the picture and the warp goes on past its edge.
  // v3's eleven holiday scenes are not ported.
  // ---------------------------------------------------------------------------
  const CRT_REFLECTION_ID = 'delve-crt-reflection-';
  // Each shape's size and place, as saved (percent): [width, height, foreshortening X, foreshortening Y, horizontal, vertical, sharpness].
  const CRT_REFLECTION_PRESETS = Object.fromEntries([
    ['window', 40, 60, 80, 0, -66, 1, 60], ['lamp', 60, 70, 0, 0, -70, 14, 50], ['ceiling', 155, 120, 0, 0, -34, 0, 65], ['bar', 80, 80, 30, 0, -30, 8, 50],
    ['hotel', 90, 80, 20, 0, -20, 10, 80], ['bigwindow', 46, 75, 80, 0, -45, 1, 60], ['twowindows', 40, 70, 80, 0, -46, 1, 60], ['sunbeams', 65, 75, 40, 0, -50, 5, 40],
    ['fireplace', 90, 90, 20, 0, -30, 10, 60],
  ].map(([shape, width, height, foreshortenX, foreshortenY, x, y, sharp]) => [shape, {
    crtReflectionWidth: width, crtReflectionHeight: height, crtReflectionForeshortenX: foreshortenX, crtReflectionForeshortenY: foreshortenY, crtReflectionX: x, crtReflectionY: y, crtReflectionSharp: sharp,
  }]));
  // Where the scene turns, as a share of its box.
  const CRT_REFLECTION_ORIGIN = { window: '77% 38%', lamp: '79% 33%', ceiling: '66% 20%', bar: '55% 28%', hotel: '60% 34%', bigwindow: '62% 40%', twowindows: '60% 40%', sunbeams: '60% 45%', fireplace: '58% 65%' };
  const CRT_REFLECTION_FLIPS = { ur: [1, 1], ul: [-1, 1], lr: [1, -1], ll: [-1, -1] };

  // Rows of window panes with trees beyond them; the id keeps the two gradients apart from other scenes.
  function crtWindowPanes(id, groups) {
    const panes = [], trees = [];
    for (const { x, cols } of groups) {
      const width = cols === 3 ? 34 : 27;
      for (let column = 0; column < cols; column++) {
        for (const y of [2, 39]) panes.push('<rect x="' + (x + column * (width + 3)) + '" y="' + y + '" width="' + width + '" height="' + (y === 2 ? 34 : 37) + '" fill="url(#' + id + (y === 2 ? 'w' : 'v') + ')"/>');
      }
      const span = cols * width + (cols - 1) * 3;
      trees.push('<ellipse cx="' + (x + span * 0.2) + '" cy="68" rx="' + span * 0.17 + '" ry="9" fill="#1d321d" opacity="0.6"/><ellipse cx="' + (x + span * 0.55) + '" cy="66" rx="' + span * 0.2 + '" ry="11" fill="#1d321d" opacity="0.65"/><ellipse cx="' + (x + span * 0.85) + '" cy="70" rx="' + span * 0.14 + '" ry="7" fill="#16281a" opacity="0.6"/>');
    }
    return crtWindowDefs(id) + '<g transform="translate(6 0) skewX(-5)">' + panes.join('') + trees.join('') + '</g>';
  }
  function crtWindowDefs(id) {
    return `<defs><linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfdff" stop-opacity="0.98"/><stop offset="1" stop-color="#d6e6fb" stop-opacity="0.85"/></linearGradient><linearGradient id="${id}v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e4eefc" stop-opacity="0.8"/><stop offset="1" stop-color="#9fb89a" stop-opacity="0.45"/></linearGradient></defs>`;
  }

  // The scenes, drawn in a 160 x 90 box; each takes an id for its gradients.
  const CRT_REFLECTION_SCENES = {
    window: id => {
      const panes = [];
      for (const x of [92, 124]) for (const y of [2, 33]) panes.push(`<rect x="${x}" y="${y}" width="29" height="${y === 2 ? 28 : 31}" fill="url(#${id}${y === 2 ? 'w' : 'v'})"/>`);
      return crtWindowDefs(id) + `<g transform="translate(6 0) skewX(-5)">${panes.join('')}<ellipse cx="108" cy="62" rx="14" ry="9" fill="#1d321d" opacity="0.6"/><ellipse cx="140" cy="60" rx="12" ry="11" fill="#1d321d" opacity="0.65"/><ellipse cx="126" cy="64" rx="9" ry="6" fill="#16281a" opacity="0.6"/></g>`;
    },
    lamp: id => `<defs><radialGradient id="${id}h"><stop offset="0" stop-color="#ffecbe" stop-opacity="0.9"/><stop offset="0.35" stop-color="#ffd08a" stop-opacity="0.3"/><stop offset="1" stop-color="#ffb860" stop-opacity="0"/></radialGradient><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe0a8" stop-opacity="0.35"/><stop offset="1" stop-color="#ffd08a" stop-opacity="0.7"/></linearGradient></defs><circle cx="126" cy="30" r="30" fill="url(#${id}h)"/><polygon points="116,14 136,14 143,34 109,34" fill="url(#${id}s)"/><circle cx="126" cy="30" r="5.5" fill="#fff8e2"/>`,
    ceiling: () => {
      const rows = [];
      [[6, 4.4, 19], [15, 3.6, 17], [23, 3, 15]].forEach(([y, height, width], row) => {
        for (let light = 0; light < 4; light++) rows.push(`<rect x="${58 + light * (width + 4) + row * 2}" y="${y}" width="${width}" height="${height}" fill="#eaf2ff" opacity="${(0.79 - row * 0.12).toFixed(2)}"/>`);
      });
      return `<g transform="skewX(-12) translate(18 0)">${rows.join('')}</g>`;
    },
    bar: id => {
      const pendant = (x, y, radius) => `<line x1="${x}" y1="-4" x2="${x}" y2="${y - radius - 4}" stroke="#2a2118" stroke-width="0.8"/><rect x="${x - 2.2}" y="${y - radius - 4}" width="4.4" height="3" fill="#3a2e22"/><circle cx="${x}" cy="${y}" r="${radius * 3.2}" fill="url(#${id}p)"/><circle cx="${x}" cy="${y}" r="${radius}" fill="#fff4d6"/>`;
      return `<defs><radialGradient id="${id}p"><stop offset="0" stop-color="#ffe2a8" stop-opacity="0.75"/><stop offset="0.4" stop-color="#ffb860" stop-opacity="0.25"/><stop offset="1" stop-color="#ff9a40" stop-opacity="0"/></radialGradient></defs>${pendant(70, 24, 4.2)}${pendant(104, 18, 3.4)}${pendant(138, 26, 4.6)}`;
    },
    hotel: id => {
      const lamp = cx => `<circle cx="${cx}" cy="30" r="26" fill="url(#${id}h)"/><rect x="${cx - 1.6}" y="38" width="3.2" height="14" fill="#2b2118" opacity="0.7"/><ellipse cx="${cx}" cy="53" rx="7" ry="2" fill="#2b2118" opacity="0.7"/><polygon points="${cx - 8},16 ${cx + 8},16 ${cx + 12},38 ${cx - 12},38" fill="url(#${id}s)"/><ellipse cx="${cx}" cy="38" rx="12" ry="2.2" fill="#fff0cc" opacity="0.8"/><circle cx="${cx}" cy="30" r="4" fill="#fff8e2"/>`;
      return `<defs><radialGradient id="${id}h"><stop offset="0" stop-color="#ffe8b8" stop-opacity="0.85"/><stop offset="0.4" stop-color="#ffd08a" stop-opacity="0.28"/><stop offset="1" stop-color="#ffb860" stop-opacity="0"/></radialGradient><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe6b8" stop-opacity="0.4"/><stop offset="1" stop-color="#ffd08a" stop-opacity="0.8"/></linearGradient></defs>${lamp(46)}${lamp(128)}`;
    },
    bigwindow: id => crtWindowPanes(id, [{ x: 34, cols: 3 }]),
    twowindows: id => crtWindowPanes(id, [{ x: 8, cols: 2 }, { x: 80, cols: 2 }]),
    sunbeams: id => {
      const patches = [];
      for (const x of [34, 74]) for (const y of [6, 46]) patches.push(`<rect x="${x}" y="${y}" width="36" height="36" fill="url(#${id}b)"/>`);
      return `<defs><radialGradient id="${id}w" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffe7b0" stop-opacity="0.32"/><stop offset="1" stop-color="#ffd890" stop-opacity="0"/></radialGradient><linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3d2" stop-opacity="0.95"/><stop offset="1" stop-color="#ffd58a" stop-opacity="0.5"/></linearGradient></defs><ellipse cx="86" cy="44" rx="78" ry="48" fill="url(#${id}w)"/><g transform="translate(14 0) skewX(-26)">${patches.join('')}</g>`;
    },
    fireplace: id => {
      let seed = 127;
      const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
      const tongue = 'M0,0 C-5,-3 -4,-11 0,-19 C4,-11 5,-3 0,0 Z';
      const flames = [[82, 0.8], [93, 1], [104, 1.1], [115, 0.9], [124, 0.7]].map(([x, size]) => {
        const duration = 0.5 + random() * 0.5;
        const begin = '-' + (random() * duration).toFixed(2) + 's';
        const layer = (scale, fill, opacity) => `<g transform="scale(${scale})"><path d="${tongue}" fill="${fill}" opacity="${opacity}"/></g>`;
        return `<g transform="translate(${x} 70) scale(${size})"><g>${layer(1.1, '#ff4a1a', 0.5)}${layer(0.78, '#ff9a2a', 0.65)}${layer(0.45, '#ffe070', 0.8)}<animateTransform attributeName="transform" type="scale" values="1 1;0.88 1.2;1.1 0.85;0.95 1.12;1 1" dur="${duration.toFixed(2)}s" begin="${begin}" repeatCount="indefinite"/></g></g>`;
      }).join('');
      const embers = Array.from({ length: 8 }, () => {
        const x = 80 + random() * 40;
        const duration = 2.5 + random() * 2.5;
        const begin = '-' + (random() * duration).toFixed(1) + 's';
        return `<circle cx="${x.toFixed(1)}" cy="62" r="${(0.5 + random() * 0.5).toFixed(2)}" fill="#ffb040" opacity="0"><animateTransform attributeName="transform" type="translate" values="0 0;${((random() - 0.5) * 8).toFixed(1)} -${(14 + random() * 8).toFixed(1)}" dur="${duration.toFixed(1)}s" begin="${begin}" repeatCount="indefinite"/><animate attributeName="opacity" values="0;0.9;0.5;0" keyTimes="0;0.1;0.6;1" dur="${duration.toFixed(1)}s" begin="${begin}" repeatCount="indefinite"/></circle>`;
      }).join('');
      const logs = '<rect x="76" y="70" width="48" height="3.4" rx="1.7" fill="#ff7a2a" opacity="0.65"/><rect x="82" y="66.5" width="36" height="3" rx="1.5" fill="#ff9a3a" opacity="0.55"/>';
      return `<defs><clipPath id="${id}c"><rect x="70" y="38" width="60" height="38"/></clipPath><radialGradient id="${id}h"><stop offset="0" stop-color="#ff7a2a" stop-opacity="0.6"/><stop offset="0.5" stop-color="#ff4a1a" stop-opacity="0.22"/><stop offset="1" stop-color="#e03010" stop-opacity="0"/></radialGradient><filter id="${id}f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1"/></filter></defs><ellipse cx="100" cy="60" rx="54" ry="36" fill="url(#${id}h)" opacity="0.4"><animate attributeName="opacity" values="0.34;0.46;0.3;0.42;0.36;0.46;0.34" dur="1.1s" repeatCount="indefinite"/></ellipse><ellipse cx="100" cy="82" rx="56" ry="7" fill="url(#${id}h)" opacity="0.55"><animate attributeName="opacity" values="0.5;0.62;0.46;0.58;0.5" dur="0.9s" repeatCount="indefinite"/></ellipse><g clip-path="url(#${id}c)"><ellipse cx="100" cy="68" rx="34" ry="24" fill="url(#${id}h)"/><g filter="url(#${id}f)">${logs}${flames}</g>${embers}</g><rect x="64" y="34" width="72" height="1.2" fill="#ffb060" opacity="0.16"/>`;
    },
  };

  // The warp map for a curvature, shape and deflection; runs in a worker where it can (42-crt-background.js).
  function crtWarpMap(curvature, aspect, deflection, cssW, cssH, margin) {
    return crtDisplacementMap(crtSphereWarp(curvature, aspect, deflection), cssW, cssH, margin);
  }
  // For each point of the screen, how far the flat picture point shown there lies from it, as a small 24-bit BMP (red: sideways, green: down; 128 is
  // no shift) that the displacement filter reads. Built by hand: reading a canvas back is blocked by some browsers. scale is the shift the full range stands for.
  // The map covers the picture and margin more on every side (the glass's ring), where the warp goes on past the picture's edge.
  function crtDisplacementMap(warp, cssW, cssH, margin) {
    const mapW = cssW + 2 * margin, mapH = cssH + 2 * margin;
    const columns = Math.max(2, Math.ceil(mapW / 4)), rows = Math.max(2, Math.ceil(mapH / 4));
    const shifts = new Float32Array(columns * rows * 2);
    let largest = 1;
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const x = ((column + 0.5) / columns - 0.5) * mapW / cssW, y = ((row + 0.5) / rows - 0.5) * mapH / cssH;
        const [flatX, flatY] = warp(x, y);
        const at = (row * columns + column) * 2;
        shifts[at] = crtClamp((flatX - x) * cssW, -0.35 * cssW, 0.35 * cssW);
        shifts[at + 1] = crtClamp((flatY - y) * cssH, -0.35 * cssH, 0.35 * cssH);
        largest = Math.max(largest, Math.abs(shifts[at]), Math.abs(shifts[at + 1]));
      }
    }
    const scale = 2 * largest;
    const stride = (columns * 3 + 3) & ~3, size = 54 + stride * rows;
    const bytes = new Uint8Array(size), view = new DataView(bytes.buffer);
    bytes[0] = 0x42; bytes[1] = 0x4d;
    view.setUint32(2, size, true); view.setUint32(10, 54, true); view.setUint32(14, 40, true);
    view.setInt32(18, columns, true); view.setInt32(22, rows, true); view.setUint16(26, 1, true); view.setUint16(28, 24, true);
    const level = shift => Math.round(crtClamp(255 * (shift / scale + 0.5), 0, 255));
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const at = 54 + (rows - 1 - row) * stride + column * 3, shift = (row * columns + column) * 2;
        bytes[at] = 128; bytes[at + 1] = level(shifts[shift + 1]); bytes[at + 2] = level(shifts[shift]);
      }
    }
    let binary = '';
    for (let from = 0; from < size; from += 8192) binary += String.fromCharCode.apply(null, bytes.subarray(from, from + 8192));
    return { url: 'data:image/bmp;base64,' + btoa(binary), scale };
  }

  // The reflection's layer: the scene turns in its box (object), and the box slides and flips (patch). The warp and blur are on the content;
  // the mask over it is a black copy of the dust, which is not warped or blurred, so the reflection is cut out wherever there is dust.
  function crtMakeReflection(element) {
    const box = () => {
      const part = document.createElement('div');
      Object.assign(part.style, { position: 'absolute', left: '0', top: '0', width: '100%', height: '100%', background: 'transparent' });
      return part;
    };
    const content = box(), patch = box(), object = box();
    patch.append(object);
    content.append(patch);
    const mask = document.createElement('canvas');
    mask.style.filter = 'brightness(0)';
    element.append(content, mask);
    const svg = document.createElementNS(CRT_SVG, 'svg');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.style.position = 'absolute';
    const filter = document.createElementNS(CRT_SVG, 'filter');
    filter.id = CRT_REFLECTION_ID + 'warp';
    ['x', 'y'].forEach(name => filter.setAttribute(name, '0'));
    ['width', 'height'].forEach(name => filter.setAttribute(name, '1'));
    filter.setAttribute('color-interpolation-filters', 'sRGB');
    const map = document.createElementNS(CRT_SVG, 'feImage');
    map.setAttribute('preserveAspectRatio', 'none'); map.setAttribute('result', 'map');
    const displace = document.createElementNS(CRT_SVG, 'feDisplacementMap');
    displace.setAttribute('in', 'SourceGraphic'); displace.setAttribute('in2', 'map'); displace.setAttribute('xChannelSelector', 'R'); displace.setAttribute('yChannelSelector', 'G');
    filter.append(map, displace);
    svg.append(filter);
    element.append(svg);
    return { element, content, mask, patch, object, map, displace, filter, shape: '', warpKey: '' };
  }

  // Run with each layout.
  function crtApplyReflection(cssW, cssH, settling) {
    const reflection = crt.lighting.reflection;
    const { element, content, mask, patch, object } = reflection;
    const amount = key => settings[key] / 100;
    const strength = amount('crtReflection');
    // Hidden while a size slider is dragged (settling): the warped, blurred layer is slow to repaint each time its box changes.
    element.style.display = strength > 0 && !settling ? '' : 'none';
    if (!(strength > 0) || settling) return;
    element.style.opacity = (strength * 0.6).toFixed(3);
    const shape = settings.crtReflectionShape;
    if (shape !== reflection.shape) {
      reflection.shape = shape;
      object.innerHTML = '<svg viewBox="0 0 160 90" preserveAspectRatio="xMaxYMin meet" width="100%" height="100%" style="position:absolute;left:0;top:0;overflow:visible">' + CRT_REFLECTION_SCENES[shape](CRT_REFLECTION_ID + shape) + '</svg>';
    }
    let [flipX, flipY] = CRT_REFLECTION_FLIPS[settings.crtReflectionFrom] || [1, 1];
    if (settings.crtReflectionFrom === 'light') {
      const angle = settings.crtLightAngle * Math.PI / 180;
      flipX = -Math.cos(angle) >= 0 ? 1 : -1;
      flipY = -Math.sin(angle) > 0 ? -1 : 1;
    }
    object.style.transformOrigin = CRT_REFLECTION_ORIGIN[shape];
    object.style.transform = 'perspective(700px) rotateY(' + (amount('crtReflectionForeshortenX') * 60).toFixed(1) + 'deg) rotateX(' + (amount('crtReflectionForeshortenY') * 60).toFixed(1)
      + 'deg) scale(' + amount('crtReflectionWidth').toFixed(3) + ', ' + amount('crtReflectionHeight').toFixed(3) + ')';
    patch.style.transform = 'translate(' + (flipX * settings.crtReflectionX).toFixed(1) + '%, ' + (flipY * settings.crtReflectionY).toFixed(1) + '%) scale(' + flipX + ', ' + flipY + ')';
    const warp = crt.warp;
    // The layer is the picture plus the ring's margin; the scene's boxes and the filter's area are the picture's, widened by the margin.
    const ring = crt.glass.ring, margin = ring ? ring.margin : 0;
    Object.assign(content.style, ring ? { left: margin + 'px', top: margin + 'px', width: cssW + 'px', height: cssH + 'px' } : { left: '0px', top: '0px', width: '100%', height: '100%' });
    const warpKey = warp ? [cssW, cssH, margin, warp.gl.R, warp.gl.L].join() : '';
    if (warp && warpKey !== reflection.warpKey) {
      crtDrawInBackground('warp', [crtLook().curvature, cssW / cssH, Number(settings.crtDeflection), cssW, cssH, margin], ({ url, scale }) => {
        if (crt.lighting.reflection !== reflection || reflection.warpKey !== warpKey) return;
        const { map, displace, filter } = reflection;
        map.setAttribute('href', url);
        [['x', -margin], ['y', -margin], ['width', cssW + 2 * margin], ['height', cssH + 2 * margin]].forEach(([name, value]) => map.setAttribute(name, value));
        [['x', -margin / cssW], ['y', -margin / cssH], ['width', 1 + 2 * margin / cssW], ['height', 1 + 2 * margin / cssH]].forEach(([name, value]) => filter.setAttribute(name, value));
        displace.setAttribute('scale', scale.toFixed(2));
      });
    }
    reflection.warpKey = warpKey;
    mask.style.opacity = (0.4 + 0.6 * amount('crtDust')).toFixed(3);
    content.style.filter = (warp ? 'url(#' + CRT_REFLECTION_ID + 'warp) ' : '') + 'blur(' + (cssW * 0.024 * (1 - amount('crtReflectionSharp'))).toFixed(1) + 'px)';
  }
