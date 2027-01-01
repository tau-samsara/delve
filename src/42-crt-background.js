  // ---------------------------------------------------------------------------
  // Tube background drawing: the size-bound layers that are slow to draw (the dust, the smudges' sheen, the glare and the reflection's
  // warp map) are drawn in Web Workers, one per layer, so a size change (theater, fullscreen) does not stall the video. Until a layer's
  // new drawing comes back, its old one stretches to the new size. Without workers (the page's security policy) they are drawn on the page.
  // ---------------------------------------------------------------------------
  const crtBackground = { workers: {}, sourceUrl: '', broken: false, busy: {}, waiting: {}, memory: {} };

  // A canvas on the page, or an offscreen one in a worker.
  function crtNewCanvas(width, height) {
    if (typeof document === 'undefined') return new OffscreenCanvas(width, height);
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    return canvas;
  }

  // Runs on the page or in a worker. memory keeps what a later job of the same kind can reuse.
  function crtBackgroundJob(kind, args, memory) {
    if (kind === 'dust') return crtDustImage(...args);
    if (kind === 'smudges') return crtSmudgePixels(...args, memory);
    if (kind === 'glare') return crtGlarePixels(...args, memory);
    return crtWarpMap(...args);
  }

  // Asks for a layer's drawing; done(result) runs with it when it is ready. One job per kind is in flight at a time;
  // while it runs, only the latest request waits. done checks that the drawing is still the one wanted.
  function crtDrawInBackground(kind, args, done) {
    const worker = crtBackgroundWorker(kind);
    if (!worker) { done(crtBackgroundJob(kind, args, crtBackground.memory)); return; }
    const request = { args, done };
    if (crtBackground.busy[kind]) crtBackground.waiting[kind] = request;
    else crtBackgroundSend(kind, request);
  }
  function crtBackgroundSend(kind, request) {
    crtBackground.busy[kind] = request;
    try { crtBackground.workers[kind].postMessage({ kind, args: request.args }); } catch (error) { crtBackgroundFailed(); }
  }
  function crtBackgroundMessage(event) {
    const { kind, result } = event.data, finished = crtBackground.busy[kind], next = crtBackground.waiting[kind];
    crtBackground.busy[kind] = crtBackground.waiting[kind] = null;
    if (next) crtBackgroundSend(kind, next);
    if (finished && crt) finished.done(result);
  }

  // The worker's source is made from this script's own functions, so it cannot drift from the page's drawing.
  function crtBackgroundSource() {
    const constants = { CRT_VIEW_DISTANCE, CRT_DUST_FILM, CRT_DUST_PALE, CRT_SMUDGE_FULL, CRT_SMUDGE_HAZES, CRT_SMUDGE_MASK, CRT_SMUDGE_SHEEN, CRT_GLARE_PEAK, CRT_GLARE_EDGE, CRT_GLARE_HAZE };
    const arrows = { crtClamp, crtSeededRandom, crtBell, crtCurve, crtSmudgeHash, crtSmudgeBlotch };
    return [
      ...Object.entries(constants).map(([name, value]) => 'const ' + name + ' = ' + JSON.stringify(value)),
      ...Object.entries(arrows).map(([name, arrow]) => 'const ' + name + ' = ' + arrow),
      crtNewCanvas, crtBackgroundJob, crtSphereWarp, crtDisplacementMap, crtWarpMap,
      crtDustNoise, crtDustGrain, crtCakeDustAtEdges, crtDrawDust, crtDustImage,
      crtSmudgeNoise, crtSmudgeHaze, crtSmudgeFilm, crtSmudgeSheen, crtSmudgePixels, crtGlarePixels,
      crtBackgroundWorkerMain, 'crtBackgroundWorkerMain()',
    ].join(';\n');
  }
  function crtBackgroundWorkerMain() {
    const memory = {};
    self.onmessage = event => {
      const { kind, args } = event.data, transfer = [];
      let result = crtBackgroundJob(kind, args, memory);
      if (typeof OffscreenCanvas !== 'undefined' && result instanceof OffscreenCanvas) result = result.transferToImageBitmap();
      if (typeof ImageBitmap !== 'undefined' && result instanceof ImageBitmap) transfer.push(result);
      if (result instanceof Uint8ClampedArray) transfer.push(result.buffer);
      self.postMessage({ kind, result }, transfer);
    };
  }

  // The dust is drawn with canvas paths, so its worker needs an offscreen 2D canvas.
  function crtBackgroundWorker(kind) {
    if (crtBackground.broken || typeof Worker === 'undefined') return null;
    if (kind === 'dust' && !crtBackground.offscreen) {
      try { crtBackground.offscreen = typeof OffscreenCanvas !== 'undefined' && !!new OffscreenCanvas(1, 1).getContext('2d') ? 'yes' : 'no'; } catch (error) { crtBackground.offscreen = 'no'; }
    }
    if (kind === 'dust' && crtBackground.offscreen !== 'yes') return null;
    if (!crtBackground.workers[kind]) {
      try {
        crtBackground.sourceUrl = crtBackground.sourceUrl || URL.createObjectURL(new Blob([crtBackgroundSource()], { type: 'text/javascript' }));
        const worker = new Worker(crtBackground.sourceUrl);
        worker.onmessage = crtBackgroundMessage;
        worker.onerror = event => { event.preventDefault(); crtBackgroundFailed(); };
        crtBackground.workers[kind] = worker;
      } catch (error) { crtBackground.broken = true; return null; }
    }
    return crtBackground.workers[kind];
  }
  // A worker that cannot start or fails: what it had is drawn on the page instead, and so is everything after.
  function crtBackgroundFailed() {
    if (crtBackground.broken) return;
    const lost = Object.keys(crtBackground.busy).map(kind => [kind, crtBackground.waiting[kind] || crtBackground.busy[kind]]).filter(([, request]) => request);
    crtBackgroundStop();
    crtBackground.broken = true;
    if (crt) lost.forEach(([kind, { args, done }]) => done(crtBackgroundJob(kind, args, crtBackground.memory)));
  }
  // Tube turned off: the workers and what they were doing are dropped.
  function crtBackgroundStop() {
    Object.values(crtBackground.workers).forEach(worker => worker.terminate());
    if (crtBackground.sourceUrl) URL.revokeObjectURL(crtBackground.sourceUrl);
    Object.assign(crtBackground, { workers: {}, sourceUrl: '', busy: {}, waiting: {}, memory: {} });
  }
