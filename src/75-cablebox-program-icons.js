  // ---------------------------------------------------------------------------
  // Cable box program icons: NEW (not in the channel's previous line-up), CC (the site has subtitles), the picture's definition,
  // a tape (recorded off real TV, the site's REWIND), TV-MA, then a heart (favorite channel), a bell (reminder) and a lock (Parental Control).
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
      { name: '8K', fromLines: 4320, width: 402 }, { name: 'UHD', fromLines: 2160, width: 551 },
      { name: 'QHD', fromLines: 1440, width: 551 }, { name: 'FHD', fromLines: 1080, width: 551 },
      { name: 'HD', fromLines: 720, width: 402 }, { name: 'ED', fromLines: 480, width: 402 },
      { name: 'SD', fromLines: 360, width: 402 }, { name: 'LD', fromLines: 0, width: 402 },
    ];
  }

  // A box with bowed sides, like a picture tube.
  function cableScreenPath(width) {
    const right = width - 8, bow = width / 2;
    return `M34 12Q${bow} 0 ${width - 34} 12Q${right - 5} 14 ${right} 40Q${width + 4} 138.5 ${right} 237Q${right - 5} 263 ${width - 34} 265Q${bow} 277 34 265Q13 263 8 237Q-4 138.5 8 40Q13 14 34 12z`;
  }
  // Letters in a box like the TV-MA badge's, in a screen, or on their own.
  function cableBadge(text, { width, fontSize, boxed = false, onScreen = false }) {
    const SVG = 'http://www.w3.org/2000/svg';
    const shape = (tag, attributes) => {
      const element = document.createElementNS(SVG, tag);
      for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
      return element;
    };
    const svg = shape('svg', { class: 'delve-cablebox-badge', viewBox: '0 0 ' + width + ' 277', role: 'img', 'aria-label': text });
    const margin = onScreen ? 52 : boxed ? 29 : 0;
    const letters = shape('text', {
      x: margin, y: 138.5 + fontSize * 0.36, textLength: width - margin * 2, lengthAdjust: 'spacingAndGlyphs',
      'font-family': 'Helvetica, Arial, sans-serif', 'font-weight': 'bold', 'font-size': fontSize, fill: margin ? '#0b0d14' : 'currentColor',
    });
    letters.textContent = text;
    if (margin) letters.style.textShadow = 'none';   // dark letters
    if (boxed) svg.append(shape('rect', { width, height: 277, rx: 48, fill: 'currentColor' }));
    if (onScreen) svg.append(shape('path', { d: cableScreenPath(width), fill: 'currentColor' }));
    svg.append(letters);
    return svg;
  }

  // The site's own tape, from its REWIND tag.
  function cableTapeIcon() {
    const SVG = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(SVG, 'svg');
    for (const [name, value] of Object.entries({ class: 'delve-cablebox-badge', viewBox: '1 3 22 18', role: 'img', 'aria-label': 'Recorded off TV' })) svg.setAttribute(name, value);
    const shape = document.createElementNS(SVG, 'path');
    shape.setAttribute('d', 'M1 3v18h22V3zm17 4H6L4.5 5h15zm-8 6.5a2.5 2.5 0 1 1-5 0a2.5 2.5 0 0 1 5 0m9 0a2.5 2.5 0 1 1-5 0a2.5 2.5 0 0 1 5 0');
    shape.setAttribute('fill', 'currentColor');
    svg.append(shape);
    return svg;
  }

  // A program's icons in one box; show() takes schedule.programDetails()'s answer, or null, and { isFavorite, hasReminder }.
  function createCableProgramIcons(className) {
    const element = document.createElement('span');
    element.className = 'delve-cablebox-icons ' + className;
    element.hidden = true;
    const isNew = cableBadge('NEW', { width: 454, fontSize: 208 }), subtitled = cableBadge('CC', { width: 348, fontSize: 268, boxed: true });
    const definitions = cableDefinitions().map(({ name, width }) => ({ name, icon: cableBadge(name, { width, fontSize: 172, onScreen: true }) }));
    const offTv = cableTapeIcon(), mature = cableMatureIcon();
    const heart = cableHeartMark('delve-cablebox-badge'), bell = cableBellMark('delve-cablebox-badge'), lock = cableLockIcon('delve-cablebox-badge');
    element.append(isNew, subtitled, ...definitions.map(({ icon }) => icon), offTv, mature, heart, bell, lock);
    function show(details, { isFavorite = false, hasReminder = false } = {}) {
      const shown = details || {};
      isNew.toggleAttribute('hidden', !shown.isNew);   // an svg has no .hidden property
      subtitled.toggleAttribute('hidden', !shown.subtitled);
      definitions.forEach(({ name, icon }) => icon.toggleAttribute('hidden', shown.definition !== name));
      offTv.toggleAttribute('hidden', !shown.offTv);
      mature.toggleAttribute('hidden', !shown.mature);
      heart.toggleAttribute('hidden', !isFavorite);
      bell.toggleAttribute('hidden', !hasReminder);
      lock.toggleAttribute('hidden', !shown.locked);
      element.hidden = [...element.children].every(icon => icon.hasAttribute('hidden'));
    }
    show(null);
    return { element, show };
  }
