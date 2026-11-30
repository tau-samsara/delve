  // Sphere seen from a distance: maps a point of the screen (-0.5..0.5 each way) to the point of the flat picture shown there.
  function crtSphereWarp(curvature, aspect, angle) {
    if (!(curvature > 0)) return null;
    const R = 1 / curvature, D = CRT_VIEW_DISTANCE, L = 0.5 / Math.tan(angle * Math.PI / 360);
    const diagonal = Math.hypot(aspect, 1), w = aspect / diagonal, h = 1 / diagonal;
    const forward = (u, v) => {
      const a = u * u + v * v + L * L, b = (R - L) * L, c = L * L - 2 * R * L;
      const t = (-b + Math.sqrt(b * b - a * c)) / a;
      const k = D / (D - L * (t - 1));
      return [u * t * k, v * t * k];
    };
    const sx0 = forward(w / 2, 0)[0], sy0 = forward(0, h / 2)[1];
    const warp = (cx, cy) => {
      const dx = 2 * cx * sx0, dy = 2 * cy * sy0;
      const a = dx * dx + dy * dy + D * D, b = D * (D + R), c = D * D + 2 * D * R;
      const disc = b * b - a * c;
      if (disc < 0) return [cx * 4, cy * 4];
      const t = c / (b + Math.sqrt(disc));
      const k = L - D * (t - 1);
      if (k <= 1e-6) return [cx * 4, cy * 4];
      return [dx * t * L / k / w, dy * t * L / k / h];
    };
    warp.gl = { R, D, L, w, h, sx0, sy0 };
    return warp;
  }

  // The picture cut into tiles, each drawn with the affine transform that best matches the warp there.
  function crtBuildMesh(width, height, warp) {
    const curvature = 1 / warp.gl.R;
    const cell = crtClamp(96 * Math.sqrt(0.6 / (2.2 * curvature)), Math.sqrt(width * height / 1200), 96);
    const nx = Math.max(2, Math.ceil(width / cell)), ny = Math.max(2, Math.ceil(height / cell));
    const stride = nx + 1;
    const nodeX = new Float32Array(stride * (ny + 1)), nodeY = new Float32Array(stride * (ny + 1));
    for (let j = 0; j <= ny; j++) {
      for (let i = 0; i <= nx; i++) {
        const [sx, sy] = warp(i / nx - 0.5, j / ny - 0.5);
        nodeX[j * stride + i] = (sx + 0.5) * width;
        nodeY[j * stride + i] = (sy + 0.5) * height;
      }
    }
    const tiles = [];
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const p00 = j * stride + i, p10 = p00 + 1, p01 = p00 + stride, p11 = p01 + 1;
        const sxs = [nodeX[p00], nodeX[p10], nodeX[p01], nodeX[p11]], sys = [nodeY[p00], nodeY[p10], nodeY[p01], nodeY[p11]];
        const sx0 = Math.max(0, Math.min(...sxs) - 1), sx1 = Math.min(width, Math.max(...sxs) + 1);
        const sy0 = Math.max(0, Math.min(...sys) - 1), sy1 = Math.min(height, Math.max(...sys) + 1);
        if (sx1 - sx0 < 0.5 || sy1 - sy0 < 0.5) continue;
        const ux = (nodeX[p10] - nodeX[p00] + nodeX[p11] - nodeX[p01]) / 2, uy = (nodeY[p10] - nodeY[p00] + nodeY[p11] - nodeY[p01]) / 2;
        const vx = (nodeX[p01] - nodeX[p00] + nodeX[p11] - nodeX[p10]) / 2, vy = (nodeY[p01] - nodeY[p00] + nodeY[p11] - nodeY[p10]) / 2;
        const centerX = (sxs[0] + sxs[1] + sxs[2] + sxs[3]) / 4, centerY = (sys[0] + sys[1] + sys[2] + sys[3]) / 4;
        const det = ux * vy - vx * uy;
        if (Math.abs(det) < 1e-9) continue;
        const tileW = width / nx, tileH = height / ny, destX = (i + 0.5) * tileW, destY = (j + 0.5) * tileH;
        const a = tileW * vy / det, c = -tileW * vx / det, b = -tileH * uy / det, d = tileH * ux / det;
        tiles.push([a, b, c, d, destX - (a * centerX + c * centerY), destY - (b * centerX + d * centerY), sx0, sy0, sx1 - sx0, sy1 - sy0]);
      }
    }
    return tiles;
  }
  function crtDrawMesh(ctx, source, tiles) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'low';
    for (const t of tiles) {
      ctx.setTransform(t[0], t[1], t[2], t[3], t[4], t[5]);
      ctx.drawImage(source, t[6], t[7], t[8], t[9], t[6], t[7], t[8], t[9]);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  // The mask patterns from v3: which colour lights each cell of the tile (-1 is a dark slot). The other colours are 1 - strength.
  const CRT_MASK_CELLS = {
    grille: { w: 3, h: 1, channel: x => x },
    shadow: { w: 6, h: 2, channel: (x, y) => Math.floor(((x + y * 3) % 6) / 2) },
    slot: { w: 6, h: 4, channel: (x, y) => (x < 3 ? y === 3 : y === 1) ? -1 : x % 3 },
  };
  // average is the mean light that gets through; data is the tile's pixels (read back from the canvas they would be blocked by some browsers' fingerprinting protection).
  function crtMaskTile(type, strength) {
    const cells = CRT_MASK_CELLS[type];
    const canvas = document.createElement('canvas');
    canvas.width = cells.w; canvas.height = cells.h;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(cells.w, cells.h);
    const dark = Math.round((1 - strength) * 255);
    let sum = 0;
    for (let y = 0; y < cells.h; y++) {
      for (let x = 0; x < cells.w; x++) {
        const lit = cells.channel(x, y), at = (y * cells.w + x) * 4;
        for (let channel = 0; channel < 3; channel++) { image.data[at + channel] = channel === lit ? 255 : dark; sum += image.data[at + channel]; }
        image.data[at + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    return { tile: canvas, average: sum / (cells.w * cells.h * 3 * 255), data: image.data, width: cells.w, height: cells.h };
  }

  // Mean brightness the scanlines leave, so the picture can be lifted back (the gain).
  function crtBeamResponse({ H, ey, phase, amt, sN }) {
    const span = ey / H;
    const gauss = (d, s) => Math.exp(-(d * d) / (2 * s * s));
    const profile = f => {
      let sum = 0;
      for (let tap = 0; tap < 4; tap++) {
        const d = f + ((tap + 0.5) / 4 - 0.5) * span - 0.5;
        sum += gauss(d, sN) + gauss(d - 1, sN) + gauss(d + 1, sN);
      }
      return Math.min(1, sum / 4);
    };
    let total = 0;
    for (let y = 0; y < H; y++) {
      const t = (y + 0.5) / H * ey + phase;
      total += 1 - amt * (1 - profile(t - Math.floor(t)));
    }
    return total / H;
  }

