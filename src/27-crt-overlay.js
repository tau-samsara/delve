  // The WebGL pass: scanline light, mask and curved frame as images at screen resolution. Drawn once per change, not per frame.
  const CRT_VERTEX = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }';
  const CRT_FRAGMENT = `
precision highp float;
uniform vec2 uRes;
uniform float uEy, uPhase, uAmt, uSN, uMode, uMaskMode, uMaskOn, uLineBend;
uniform int uWarp;
uniform float uR, uD, uL, uRW, uRH, uSX0, uSY0, uCorner, uRAsp;
uniform sampler2D uMask;
uniform vec2 uMaskSize;
float gauss(float d, float s) { return exp(-(d * d) / (2.0 * s * s)); }
float profile(float f, float s, float win) {
  float sum = 0.0;
  for (int k = 0; k < 4; k++) {
    float d = f + ((float(k) + 0.5) / 4.0 - 0.5) * win - 0.5;
    sum += gauss(d, s) + gauss(d - 1.0, s) + gauss(d + 1.0, s);
  }
  return min(1.0, sum / 4.0);
}
vec3 maskAt(vec2 p) { return texture2D(uMask, (mod(p, uMaskSize) + 0.5) / uMaskSize).rgb; }
vec3 smoothAt(vec2 mp) {
  vec2 m0 = floor(mp), fr = mp - m0;
  vec3 top = mix(maskAt(m0), maskAt(m0 + vec2(1.0, 0.0)), fr.x);
  vec3 bot = mix(maskAt(m0 + vec2(0.0, 1.0)), maskAt(m0 + vec2(1.0, 1.0)), fr.x);
  return mix(top, bot, fr.y);
}
vec2 warp(vec2 c) {
  if (uWarp != 2) return c;
  float dx = 2.0 * c.x * uSX0, dy = 2.0 * c.y * uSY0;
  float a = dx * dx + dy * dy + uD * uD, b = uD * (uD + uR), cc = uD * uD + 2.0 * uD * uR;
  float disc = b * b - a * cc;
  if (disc < 0.0) return c * 4.0;
  float t = cc / (b + sqrt(disc));
  float k = uL - uD * (t - 1.0);
  if (k <= 1e-6) return c * 4.0;
  return vec2(dx * t * uL / k / uRW, dy * t * uL / k / uRH);
}
void main() {
  vec2 pix = vec2(gl_FragCoord.x - 0.5, uRes.y - gl_FragCoord.y - 0.5);
  vec2 c = (pix + 0.5) / uRes - 0.5;
  vec2 s = warp(c);
  float cov;
  if (uCorner > 0.0) {
    vec2 q = vec2(abs(s.x) * uRAsp - (0.5 * uRAsp - uCorner), abs(s.y) - (0.5 - uCorner));
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uCorner;
    cov = clamp(0.5 - d * uRes.y, 0.0, 1.0);
  } else {
    cov = clamp((0.5 - abs(s.x)) * uRes.x + 0.5, 0.0, 1.0) * clamp((0.5 - abs(s.y)) * uRes.y + 0.5, 0.0, 1.0);
  }
  float f = fract(((uLineBend > 0.5 ? s.y : c.y) + 0.5) * uEy + uPhase);
  float v = 1.0 - uAmt * (1.0 - profile(f, uSN, uEy / uRes.y));
  if (uMode > 2.5) v = 1.0;
  if (uMode > 3.5) cov = 1.0;
  vec3 col = vec3(v * cov);
  if (uMaskOn > 0.5) {
    if (uWarp == 2 && uMaskMode > 0.5) {
      vec2 bend = vec2(s.x - warp(vec2(c.x, 0.0)).x, s.y - warp(vec2(0.0, c.y)).y) * uRes;
      col *= smoothAt(pix + bend);
    } else col *= maskAt(pix);
  }
  gl_FragColor = vec4(col, 1.0);
}`;
  const CRT_UNIFORMS = ['uRes', 'uEy', 'uPhase', 'uAmt', 'uSN', 'uMode', 'uMask', 'uMaskSize', 'uMaskOn', 'uWarp', 'uMaskMode', 'uLineBend', 'uR', 'uD', 'uL', 'uRW', 'uRH', 'uSX0', 'uSY0', 'uCorner', 'uRAsp'];
  const crtGl = { canvas: null, gl: null, uniforms: null, maskTexture: null, maskTile: null, broken: false };

  function crtGlInit() {
    if (crtGl.gl) return true;
    if (crtGl.broken) return false;
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true });
      if (!gl) throw new Error('no WebGL');
      const precision = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
      if (!precision || precision.precision < 16) throw new Error('no highp float in fragment shaders');
      const compile = (type, source) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
        return shader;
      };
      const program = gl.createProgram();
      gl.attachShader(program, compile(gl.VERTEX_SHADER, CRT_VERTEX));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, CRT_FRAGMENT));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      const uniforms = {};
      CRT_UNIFORMS.forEach(name => { uniforms[name] = gl.getUniformLocation(program, name); });
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]
        .forEach(([name, value]) => gl.texParameteri(gl.TEXTURE_2D, name, value));
      gl.uniform1i(uniforms.uMask, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const position = gl.getAttribLocation(program, 'p');
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
      canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); crtGlFail('context lost'); });
      Object.assign(crtGl, { canvas, gl, uniforms, maskTexture: texture });
      return true;
    } catch (error) { crtGlFail(error.message || error); return false; }
  }
  function crtGlFail(reason) {
    if (!crtGl.broken) console.warn('[delve] WebGL unavailable (' + reason + '); drawing the CRT scanlines, mask and frame on a 2D canvas instead, which is slower when settings change');
    crtGl.broken = true;
    crtGl.gl = null;
    if (crt) { crt.mapsKey = ''; crt.frameKey = ''; crt.layerKeys = {}; }   // drawn again by the 2D fallback
    requestCrtLayout();
  }
  // A layer's canvas is sized (which clears it) before WebGL draws it; the fallback leaves the old layer (and its size) until the new one is ready.
  function crtSizeLayer(element, width, height) {
    if (crtGl.broken) return;
    element.width = width; element.height = height;
  }
  // targets: [context, mode] pairs; each is drawn by the shader and copied into the 2D context.
  function crtGlRender(p, targets) {
    if (!crtGlInit()) return crtSoftRender(p, targets);
    const { canvas, gl, uniforms } = crtGl;
    try {
      if (canvas.width !== p.W || canvas.height !== p.H) { canvas.width = p.W; canvas.height = p.H; }
      gl.viewport(0, 0, p.W, p.H);
      gl.uniform2f(uniforms.uRes, p.W, p.H);
      gl.uniform1f(uniforms.uEy, p.ey);
      gl.uniform1f(uniforms.uPhase, p.phase);
      gl.uniform1f(uniforms.uAmt, p.amt);
      gl.uniform1f(uniforms.uSN, p.sN);
      gl.uniform1i(uniforms.uWarp, p.warp ? 2 : 0);
      gl.uniform1f(uniforms.uMaskMode, p.warp && p.maskBend ? 1 : 0);
      gl.uniform1f(uniforms.uLineBend, p.lineBend ? 1 : 0);
      if (p.warp) {
        const w = p.warp;
        gl.uniform1f(uniforms.uR, w.R); gl.uniform1f(uniforms.uD, w.D); gl.uniform1f(uniforms.uL, w.L);
        gl.uniform1f(uniforms.uRW, w.w); gl.uniform1f(uniforms.uRH, w.h); gl.uniform1f(uniforms.uSX0, w.sx0); gl.uniform1f(uniforms.uSY0, w.sy0);
      }
      gl.uniform1f(uniforms.uCorner, p.corner);
      gl.uniform1f(uniforms.uRAsp, p.W / p.H);
      if (p.maskTile) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, crtGl.maskTexture);
        if (crtGl.maskTile !== p.maskTile) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, p.maskTile); crtGl.maskTile = p.maskTile; }
        gl.uniform2f(uniforms.uMaskSize, p.maskTile.width, p.maskTile.height);
      }
      for (const [ctx, mode] of targets) {
        gl.uniform1f(uniforms.uMode, mode);
        gl.uniform1f(uniforms.uMaskOn, p.maskTile && mode === CRT_MODE_MASK ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        ctx.globalCompositeOperation = 'copy';
        ctx.drawImage(canvas, 0, 0);
      }
      return !gl.isContextLost();
    } catch (error) { crtGlFail(error.message || error); return false; }
  }

  // The same layers without WebGL (a browser with it off): the shader's maths run for each pixel on the CPU. The work is done in
  // a Web Worker (one per layer) so the page keeps its frame rate, and a small "Drawing 42%" readout beside the TUBE button
  // shows how far it is. Where a worker cannot be made (the page's security policy), the same work is done on the page a few
  // rows between animation frames. A layer is swapped in whole when done; a newer request replaces a draw that is less than
  // half done and otherwise waits for it. The curve is worked out on a coarse grid of points and interpolated between them.
  const CRT_SOFT_TABLE = 1024, CRT_SOFT_GRID = 8, CRT_SOFT_ROWS = 8, CRT_SOFT_BUDGET_MS = 6;
  const crtSoft = { workers: {}, urls: [], broken: false, flights: new Map(), nextId: 1, jobs: new Map(), queued: new Map(), handle: 0, grid: { key: '', x: null, y: null }, batch: { total: 0, done: 0 }, showTimer: 0, hideTimer: 0 };

  function crtSoftRender(p, targets) {
    for (const [ctx, mode] of targets) {
      crtSoft.batch.total++;
      const worker = crtSoftWorker(mode);
      if (worker) {
        const id = crtSoft.nextId++;
        crtSoft.flights.set(id, { ctx, p, mode, progress: 0 });
        const { maskInfo } = p;
        try {
          worker.postMessage({ id, mode, p: { W: p.W, H: p.H, ey: p.ey, phase: p.phase, amt: p.amt, sN: p.sN, corner: p.corner, curvature: p.curvature, aspect: p.aspect, lineBend: p.lineBend, maskBend: p.maskBend, maskInfo: maskInfo && { data: maskInfo.data, width: maskInfo.width, height: maskInfo.height } } });
        } catch (error) { crtSoft.flights.delete(id); crtSoftLocal(p, ctx, mode); }
      } else crtSoftLocal(p, ctx, mode);
    }
    crtSoftReport();
    return true;
  }

  // The worker's source is made from this script's own functions, so it cannot drift from the page's maths.
  function crtSoftWorkerSource() {
    return [
      'const CRT_VIEW_DISTANCE = ' + CRT_VIEW_DISTANCE, 'const CRT_DEFLECTION_DEGREES = ' + CRT_DEFLECTION_DEGREES, 'const CRT_MODE_FRAME = ' + CRT_MODE_FRAME, 'const CRT_MODE_MASK = ' + CRT_MODE_MASK,
      'const CRT_SOFT_TABLE = ' + CRT_SOFT_TABLE, 'const CRT_SOFT_GRID = ' + CRT_SOFT_GRID,
      'const crtClamp = ' + crtClamp.toString(), crtSphereWarp.toString(), crtSoftJob.toString(), crtSoftWorkerMain.toString(), 'crtSoftWorkerMain();',
    ].join(';\n');
  }
  function crtSoftWorker(mode) {
    if (crtSoft.broken || typeof Worker === 'undefined') return null;
    if (!crtSoft.workers[mode]) {
      try {
        const url = URL.createObjectURL(new Blob([crtSoftWorkerSource()], { type: 'text/javascript' }));
        const worker = new Worker(url);
        worker.onmessage = crtSoftMessage;
        worker.onerror = event => { event.preventDefault(); crtSoftWorkerFailed(); };
        crtSoft.workers[mode] = worker;
        crtSoft.urls.push(url);
      } catch (error) { crtSoft.broken = true; return null; }
    }
    return crtSoft.workers[mode];
  }
  // A worker that cannot start (blocked by the page's policy) or fails: everything it had goes to the page instead.
  function crtSoftWorkerFailed() {
    if (crtSoft.broken) return;
    crtSoft.broken = true;
    const lost = [...crtSoft.flights.values()];
    crtSoftStop();
    crtSoft.broken = true;
    lost.forEach(({ p, ctx, mode }) => crtSoftLocal(p, ctx, mode));
  }
  function crtSoftMessage(event) {
    const message = event.data, flight = crtSoft.flights.get(message.id);
    if (!flight) return;
    if (message.done) {
      const { ctx, p } = flight, { canvas } = ctx;
      if (canvas.width !== p.W || canvas.height !== p.H) { canvas.width = p.W; canvas.height = p.H; }
      ctx.putImageData(new ImageData(new Uint8ClampedArray(message.buffer), p.W, p.H), 0, 0);
    }
    if (message.done || message.dropped) { crtSoft.flights.delete(message.id); crtSoft.batch.done++; } else flight.progress = message.progress;
    crtSoftReport();
  }
  // Tube turned off: the workers and what they were doing are dropped.
  function crtSoftStop() {
    Object.values(crtSoft.workers).forEach(worker => worker.terminate());
    crtSoft.urls.forEach(url => URL.revokeObjectURL(url));
    Object.assign(crtSoft, { workers: {}, urls: [] });
    crtSoft.flights.clear(); crtSoft.jobs.clear(); crtSoft.queued.clear();
    crtSoft.batch = { total: 0, done: 0 };
    crtSoftReport();
  }

  // The readout beside the TUBE button: appears after 0.3 s of drawing, leaves half a second after it ends.
  function crtSoftReport() {
    const chip = document.querySelector('.delve-crt-progress');
    if (!chip) return;
    const active = [...crtSoft.flights.values()].map(flight => flight.progress).concat([...crtSoft.jobs.values()].map(job => job.row / job.p.H));
    if (!active.length) {
      clearTimeout(crtSoft.showTimer); crtSoft.showTimer = 0;
      crtSoft.batch = { total: 0, done: 0 };
      if (!chip.hidden && !crtSoft.hideTimer) crtSoft.hideTimer = setTimeout(() => { chip.hidden = true; crtSoft.hideTimer = 0; }, 500);
      return;
    }
    clearTimeout(crtSoft.hideTimer); crtSoft.hideTimer = 0;
    const percent = Math.min(99, Math.round(100 * (crtSoft.batch.done + active.reduce((sum, value) => sum + value, 0)) / crtSoft.batch.total));
    chip.textContent = 'Drawing ' + percent + '%';
    if (chip.hidden && !crtSoft.showTimer) crtSoft.showTimer = setTimeout(() => { crtSoft.showTimer = 0; chip.hidden = false; }, 300);
  }

  // The same work on the page, a few rows between animation frames.
  function crtSoftLocal(p, ctx, mode) {
    const running = crtSoft.jobs.get(ctx);
    if (running && running.row >= running.p.H / 2) {
      if (crtSoft.queued.has(ctx)) crtSoft.batch.done++;
      crtSoft.queued.set(ctx, { p, mode });
    } else {
      if (running) crtSoft.batch.done++;
      crtSoft.queued.delete(ctx);
      crtSoft.jobs.set(ctx, crtSoftLocalJob(p, ctx, mode));
    }
    if (!crtSoft.handle) crtSoft.handle = requestAnimationFrame(crtSoftTick);
  }
  function crtSoftLocalJob(p, ctx, mode) {
    const image = ctx.createImageData(p.W, p.H);
    const job = crtSoftJob(p, mode, image.data, crtSoft.grid);
    return Object.assign(job, { p, image });
  }
  function crtSoftTick() {
    crtSoft.handle = 0;
    const end = performance.now() + CRT_SOFT_BUDGET_MS;
    for (const [ctx, job] of crtSoft.jobs) {
      while (job.row < job.p.H && performance.now() < end) job.draw(job.row + CRT_SOFT_ROWS);
      if (job.row >= job.p.H) {
        const { canvas } = ctx;
        if (canvas.width !== job.p.W || canvas.height !== job.p.H) { canvas.width = job.p.W; canvas.height = job.p.H; }
        ctx.putImageData(job.image, 0, 0);
        crtSoft.jobs.delete(ctx);
        crtSoft.batch.done++;
        const next = crtSoft.queued.get(ctx);
        if (next) { crtSoft.queued.delete(ctx); crtSoft.jobs.set(ctx, crtSoftLocalJob(next.p, ctx, next.mode)); }
      }
      if (performance.now() >= end) break;
    }
    crtSoftReport();
    if (crtSoft.jobs.size) crtSoft.handle = requestAnimationFrame(crtSoftTick);
  }

  // The worker's side: one layer at a time, in slices of about 20 ms between which new requests are heard. Runs inside the worker
  // (this function's source is what the worker is made from), so it may only use what crtSoftWorkerSource gives it.
  function crtSoftWorkerMain() {
    const grid = { key: '', x: null, y: null };
    let current = null, queued = null, running = false;
    const begin = message => {
      const out = new Uint8ClampedArray(message.p.W * message.p.H * 4);
      return { id: message.id, p: message.p, out, job: crtSoftJob(message.p, message.mode, out, grid) };
    };
    self.onmessage = event => {
      const message = event.data;
      if (current && current.job.row >= current.p.H / 2) {
        if (queued) postMessage({ id: queued.id, dropped: true });
        queued = message;
      } else {
        if (current) postMessage({ id: current.id, dropped: true });
        if (queued) { postMessage({ id: queued.id, dropped: true }); queued = null; }
        current = begin(message);
      }
      if (!running) run();
    };
    async function run() {
      running = true;
      while (current) {
        const active = current, end = Date.now() + 20;
        while (current === active && active.job.row < active.p.H && Date.now() < end) active.job.draw(active.job.row + 8);
        if (current === active) {
          if (active.job.row >= active.p.H) {
            postMessage({ id: active.id, done: true, buffer: active.out.buffer }, [active.out.buffer]);
            current = queued ? begin(queued) : null;
            queued = null;
          } else postMessage({ id: active.id, progress: active.job.row / active.p.H });
        }
        await new Promise(resolve => setTimeout(resolve, 0));
      }
      running = false;
    }
  }

  // One layer: draw(rowEnd) fills the pixels into out up to that row. Self-contained: it also runs in the worker.
  function crtSoftJob(p, mode, out, grid) {
    const { W, H, corner } = p;
    const warp = p.curvature > 0 ? crtSphereWarp(p.curvature, p.aspect, CRT_DEFLECTION_DEGREES) : null;
    const lineSpan = p.ey / H, sharp = 2 * p.sN * p.sN, aspect = W / H;
    const profile = new Float32Array(CRT_SOFT_TABLE + 1);
    for (let index = 0; index <= CRT_SOFT_TABLE; index++) {
      const f = index / CRT_SOFT_TABLE;
      let sum = 0;
      for (let tap = 0; tap < 4; tap++) {
        const d = f + ((tap + 0.5) / 4 - 0.5) * lineSpan - 0.5;
        sum += Math.exp(-d * d / sharp) + Math.exp(-(d - 1) * (d - 1) / sharp) + Math.exp(-(d + 1) * (d + 1) / sharp);
      }
      profile[index] = Math.min(1, sum / 4);
    }
    // The curve at the grid's points, kept between layers (it only changes with the size and the curvature).
    const columns = Math.ceil(W / CRT_SOFT_GRID) + 2;
    let columnAt, columnFraction, acrossX, acrossY;
    if (warp) {
      const key = [W, H, p.curvature].join();
      if (key !== grid.key) {
        grid.key = key;
        const rows = Math.ceil(H / CRT_SOFT_GRID) + 2;
        grid.x = new Float32Array(columns * rows); grid.y = new Float32Array(columns * rows);
        for (let row = 0; row < rows; row++) {
          for (let column = 0; column < columns; column++) {
            const at = warp(column * CRT_SOFT_GRID / W - 0.5, row * CRT_SOFT_GRID / H - 0.5);
            grid.x[row * columns + column] = at[0]; grid.y[row * columns + column] = at[1];
          }
        }
      }
      columnAt = new Int32Array(W); columnFraction = new Float32Array(W);
      for (let x = 0; x < W; x++) { const at = (x + 0.5) / CRT_SOFT_GRID; columnAt[x] = Math.floor(at); columnFraction[x] = at - columnAt[x]; }
      // The mask follows the bend of the lines it is on: the curve along the middle row and column.
      acrossX = new Float32Array(W); acrossY = new Float32Array(H);
      for (let x = 0; x < W; x++) acrossX[x] = warp((x + 0.5) / W - 0.5, 0)[0];
      for (let y = 0; y < H; y++) acrossY[y] = warp(0, (y + 0.5) / H - 0.5)[1];
    }
    const mask = mode === CRT_MODE_MASK ? p.maskInfo : null;
    const job = { row: 0 };
    job.draw = rowEnd => {
      const end = Math.min(rowEnd, H);
      for (let y = job.row; y < end; y++) {
        let rowAt = 0, rowFraction = 0;
        if (warp) { const at = (y + 0.5) / CRT_SOFT_GRID; rowAt = Math.floor(at); rowFraction = at - rowAt; }
        for (let x = 0; x < W; x++) {
          const at = (y * W + x) * 4;
          out[at + 3] = 255;
          let sx, sy;
          if (warp) {
            const a = rowAt * columns + columnAt[x], fx = columnFraction[x];
            sx = (grid.x[a] * (1 - fx) + grid.x[a + 1] * fx) * (1 - rowFraction) + (grid.x[a + columns] * (1 - fx) + grid.x[a + columns + 1] * fx) * rowFraction;
            sy = (grid.y[a] * (1 - fx) + grid.y[a + 1] * fx) * (1 - rowFraction) + (grid.y[a + columns] * (1 - fx) + grid.y[a + columns + 1] * fx) * rowFraction;
          } else { sx = (x + 0.5) / W - 0.5; sy = (y + 0.5) / H - 0.5; }
          if (mask) {
            const { data, width, height } = mask;
            if (!warp || !p.maskBend) {
              const cell = ((y % height) * width + (x % width)) * 4;
              out[at] = data[cell]; out[at + 1] = data[cell + 1]; out[at + 2] = data[cell + 2];
              continue;
            }
            const maskX = x + (sx - acrossX[x]) * W, maskY = y + (sy - acrossY[y]) * H;
            const column = Math.floor(maskX), row = Math.floor(maskY), fx = maskX - column, fy = maskY - row;
            const left = (((column % width) + width) % width), right = (left + 1) % width, top = (((row % height) + height) % height) * width, bottom = ((top / width + 1) % height) * width;
            const topLeft = (top + left) * 4, topRight = (top + right) * 4, bottomLeft = (bottom + left) * 4, bottomRight = (bottom + right) * 4;
            for (let channel = 0; channel < 3; channel++) {
              out[at + channel] = (data[topLeft + channel] * (1 - fx) + data[topRight + channel] * fx) * (1 - fy) + (data[bottomLeft + channel] * (1 - fx) + data[bottomRight + channel] * fx) * fy;
            }
            continue;
          }
          let coverage;
          if (corner > 0) {
            const qx = Math.abs(sx) * aspect - (0.5 * aspect - corner), qy = Math.abs(sy) - (0.5 - corner);
            const distance = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - corner;
            coverage = crtClamp(0.5 - distance * H, 0, 1);
          } else coverage = crtClamp((0.5 - Math.abs(sx)) * W + 0.5, 0, 1) * crtClamp((0.5 - Math.abs(sy)) * H + 0.5, 0, 1);
          let level = coverage;
          if (mode < CRT_MODE_FRAME) {
            const f = ((p.lineBend ? sy : (y + 0.5) / H - 0.5) + 0.5) * p.ey + p.phase;
            level *= 1 - p.amt * (1 - profile[Math.round((f - Math.floor(f)) * CRT_SOFT_TABLE)]);
          }
          out[at] = out[at + 1] = out[at + 2] = level * 255;
        }
      }
      job.row = end;
    };
    return job;
  }
