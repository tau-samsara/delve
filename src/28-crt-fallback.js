  // The same layers without WebGL (a browser with it off): the shader's maths run for each pixel on the CPU. The work is done in
  // a Web Worker (one per layer) so the page keeps its frame rate, and a small "Drawing 42%" readout beside the TUBE button
  // shows how far it is. Where a worker cannot be made (the page's security policy), the same work is done on the page a few
  // rows between animation frames. A layer is swapped in whole when done; a newer request replaces a draw that is less than
  // half done and otherwise waits for it. The curve is worked out on a coarse grid of points and interpolated between them.
  const CRT_SOFT_TABLE = 1024, CRT_SOFT_GRID = 8, CRT_SOFT_ROWS = 8, CRT_SOFT_BUDGET_MS = 6;
  const crtSoft = { workers: {}, sourceUrl: '', broken: false, flights: new Map(), nextId: 1, jobs: new Map(), queued: new Map(), handle: 0, grid: { key: '', x: null, y: null }, batch: { total: 0, done: 0 }, showTimer: 0, hideTimer: 0 };

  function crtSoftRender(p, targets) {
    for (const [ctx, mode] of targets) {
      crtSoft.batch.total++;
      const worker = crtSoftWorker(mode);
      if (worker) {
        const id = crtSoft.nextId++;
        crtSoft.flights.set(id, { ctx, p, mode, progress: 0 });
        const { maskInfo } = p;
        try {
          worker.postMessage({ id, mode, p: { W: p.W, H: p.H, ey: p.ey, phase: p.phase, amt: p.amt, sN: p.sN, sW: p.sW, corner: p.corner, curvature: p.curvature, deflection: p.deflection, aspect: p.aspect, lineBend: p.lineBend, maskBend: p.maskBend, maskInfo: maskInfo && { data: maskInfo.data, width: maskInfo.width, height: maskInfo.height } } });
        } catch (error) { crtSoft.flights.delete(id); crtSoftLocal(p, ctx, mode); }
      } else crtSoftLocal(p, ctx, mode);
    }
    crtSoftReport();
    return true;
  }

  // The worker's source is made from this script's own functions, so it cannot drift from the page's maths.
  function crtSoftWorkerSource() {
    return [
      'const CRT_VIEW_DISTANCE = ' + CRT_VIEW_DISTANCE, 'const CRT_MODE_BLOOM = ' + CRT_MODE_BLOOM, 'const CRT_MODE_FRAME = ' + CRT_MODE_FRAME, 'const CRT_MODE_MASK = ' + CRT_MODE_MASK,
      'const CRT_SOFT_TABLE = ' + CRT_SOFT_TABLE, 'const CRT_SOFT_GRID = ' + CRT_SOFT_GRID,
      'const crtClamp = ' + crtClamp.toString(), crtSphereWarp.toString(), crtSoftJob.toString(), crtSoftWorkerMain.toString(), 'crtSoftWorkerMain();',
    ].join(';\n');
  }
  function crtSoftWorker(mode) {
    if (crtSoft.broken || typeof Worker === 'undefined') return null;
    if (!crtSoft.workers[mode]) {
      try {
        crtSoft.sourceUrl = crtSoft.sourceUrl || URL.createObjectURL(new Blob([crtSoftWorkerSource()], { type: 'text/javascript' }));
        const worker = new Worker(crtSoft.sourceUrl);
        worker.onmessage = crtSoftMessage;
        worker.onerror = event => { event.preventDefault(); crtSoftWorkerFailed(); };
        crtSoft.workers[mode] = worker;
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
    if (crtSoft.sourceUrl) URL.revokeObjectURL(crtSoft.sourceUrl);
    Object.assign(crtSoft, { workers: {}, sourceUrl: '' });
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
    const warp = p.curvature > 0 ? crtSphereWarp(p.curvature, p.aspect, p.deflection) : null;
    const lineSpan = p.ey / H, sharp = 2 * (mode === CRT_MODE_BLOOM ? p.sW : p.sN) ** 2, aspect = W / H;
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
    // The curve at the grid's points, kept between layers (it only changes with the size, the curvature and the deflection angle).
    const columns = Math.ceil(W / CRT_SOFT_GRID) + 2;
    let columnAt, columnFraction, acrossX, acrossY;
    if (warp) {
      const key = [W, H, p.curvature, p.aspect, p.deflection].join();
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
