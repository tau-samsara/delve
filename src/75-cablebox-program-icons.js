  // ---------------------------------------------------------------------------
  // Cable box program icons: NEW (not in the channel's previous line-up), CC (the site has subtitles), the picture's definition,
  // a tape (recorded off real TV, the site's REWIND) and TV-MA.
  // 14-cablebox.js returns before this file runs; its screens call these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function createCableProgramMarks(getJSON, dataBase, subtitlesPath) {
    const files = new Map(), warned = new Set();
    // The file, or null with one warning.
    function optionalFile(path, name, icon) {
      if (!files.has(path)) {
        files.set(path, (path ? getJSON(dataBase + path) : Promise.reject(new Error('no path'))).catch(() => {
          files.delete(path);
          if (!warned.has(icon)) console.warn('[delve] data.spelunkr.tv ' + name + ' not loaded; Cable box ' + icon + ' icon unavailable');
          warned.add(icon);
          return null;
        }));
      }
      return files.get(path);
    }

    const videoOf = item => item.id + '/' + (item.file || item.mp4 || '');
    async function newTest(version) {
      if (version.v <= 1) return () => false;
      const path = version.manifest.replace(/v\d+\.json$/, 'v' + (version.v - 1) + '.json');
      const previous = await optionalFile(path === version.manifest ? '' : path, 'previous line-up', 'NEW');
      if (!previous || !Array.isArray(previous.items)) return () => false;
      const titles = new Set(previous.items.map(item => item.title)), videos = new Set(previous.items.map(videoOf));
      return item => !titles.has(item.title) && !(item.id && videos.has(videoOf(item)));
    }

    async function subtitlesTest() {
      const list = await optionalFile(subtitlesPath(), 'subtitle list', 'CC');
      const videos = (list && list.tapes) || {};
      return item => !!item.id && Object.hasOwn(videos, cableTapeKey(item));
    }

    // For one line-up version: item -> { isNew, subtitled }.
    return async version => {
      const [isNew, isSubtitled] = await Promise.all([newTest(version), subtitlesTest()]);
      return item => ({ isNew: isNew(item), subtitled: isSubtitled(item) });
    };
  }

  // The site's own key for a video, in its subtitle list and its list of offline tapes.
  function cableTapeKey({ id, file }) {
    const dashed = name => name.replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    if (!file) return id;
    const longest = Math.max(1, Math.min(120, 199 - id.length));
    const whole = dashed(file), name = file.includes('/') ? dashed(file.slice(file.lastIndexOf('/') + 1)) : '';
    if (!name || whole.length <= longest || whole.lastIndexOf(name) < longest) return id + '/' + whole.slice(0, longest);
    const folder = whole.slice(0, Math.max(0, longest - name.length - 1)).replace(/-+$/, '');
    return id + '/' + (folder ? folder + '-' + name : name).slice(0, longest);
  }

  // By the video's lines, highest first; width is the icon's.
  function cableDefinitions() {
    return [
      { name: '8K', fromLines: 4320, width: 380 }, { name: 'UHD', fromLines: 2160, width: 620 },
      { name: 'QHD', fromLines: 1440, width: 640 }, { name: 'FHD', fromLines: 1080, width: 600 },
      { name: 'HD', fromLines: 720, width: 432 }, { name: 'ED', fromLines: 480, width: 400 },
      { name: 'SD', fromLines: 360, width: 400 }, { name: 'LD', fromLines: 0, width: 380 },
    ];
  }

  // Letters in a box like the TV-MA badge's, or on their own.
  function cableBadge(text, { width, fontSize, boxed = false }) {
    const SVG = 'http://www.w3.org/2000/svg';
    const shape = (tag, attributes) => {
      const element = document.createElementNS(SVG, tag);
      for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
      return element;
    };
    const svg = shape('svg', { class: 'delve-cablebox-badge', viewBox: '0 0 ' + width + ' 277', role: 'img', 'aria-label': text });
    const letters = shape('text', {
      x: boxed ? 29 : 0, y: 138.5 + fontSize * 0.36, textLength: boxed ? width - 58 : width, lengthAdjust: 'spacingAndGlyphs',
      'font-family': 'Helvetica, Arial, sans-serif', 'font-weight': 'bold', 'font-size': fontSize, fill: boxed ? '#0b0d14' : 'currentColor',
    });
    letters.textContent = text;
    if (boxed) svg.append(shape('rect', { width, height: 277, rx: 48, fill: 'currentColor' }));
    svg.append(letters);
    return svg;
  }

  // A cassette: a shell with two reels.
  function cableTapeIcon() {
    const SVG = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(SVG, 'svg');
    for (const [name, value] of Object.entries({ class: 'delve-cablebox-badge', viewBox: '0 0 22 18', role: 'img', 'aria-label': 'Recorded off TV' })) svg.setAttribute(name, value);
    const shape = document.createElementNS(SVG, 'path');
    shape.setAttribute('d', 'M1.5 0h19A1.5 1.5 0 0 1 22 1.5v15a1.5 1.5 0 0 1-1.5 1.5h-19A1.5 1.5 0 0 1 0 16.5v-15A1.5 1.5 0 0 1 1.5 0z'
      + 'M3.5 7.5a3 3 0 1 0 6 0a3 3 0 1 0-6 0zM12.5 7.5a3 3 0 1 0 6 0a3 3 0 1 0-6 0zM6 13.5h10l1.2 2.5H4.8z');
    shape.setAttribute('fill', 'currentColor');
    shape.setAttribute('fill-rule', 'evenodd');
    svg.append(shape);
    return svg;
  }

  // A program's icons in one box; show() takes schedule.programDetails()'s answer, or null.
  function createCableProgramIcons(className) {
    const element = document.createElement('span');
    element.className = 'delve-cablebox-icons ' + className;
    element.hidden = true;
    const isNew = cableBadge('NEW', { width: 454, fontSize: 208 }), subtitled = cableBadge('CC', { width: 348, fontSize: 268, boxed: true });
    const definitions = cableDefinitions().map(({ name, width }) => ({ name, icon: cableBadge(name, { width, fontSize: 254 }) }));
    const offTv = cableTapeIcon(), mature = cableMatureIcon();
    element.append(isNew, subtitled, ...definitions.map(({ icon }) => icon), offTv, mature);
    function show(details) {
      const shown = details || {};
      isNew.toggleAttribute('hidden', !shown.isNew);   // an svg has no .hidden property
      subtitled.toggleAttribute('hidden', !shown.subtitled);
      definitions.forEach(({ name, icon }) => icon.toggleAttribute('hidden', shown.definition !== name));
      offTv.toggleAttribute('hidden', !shown.offTv);
      mature.toggleAttribute('hidden', !shown.mature);
      element.hidden = !(shown.isNew || shown.subtitled || shown.definition || shown.offTv || shown.mature);
    }
    show(null);
    return { element, show };
  }
