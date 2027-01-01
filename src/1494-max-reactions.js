  // ---------------------------------------------------------------------------
  // Max reactions: more than the site's 12 floating reactions at once, on the normal site and in the Cable box. The site's limit is
  // fixed in its code, so with a higher one Delve hides the site's and draws them all, from the site's public files, by its rules and in its look.
  // Hoisted functions only: 14-cablebox.js returns before this file runs. 62-start.js starts it on the normal site.
  // ---------------------------------------------------------------------------
  function maxReactionsChoices() {
    return [{ key: 'normal', name: 'Normal', most: 12 }, { key: 'x2', name: 'x2', most: 24 }, { key: 'x3', name: 'x3', most: 36 }, { key: 'uncapped', name: 'Uncapped', most: Infinity }];
  }
  function maxReactionsCss() {
    return `
html[data-delve-reactions] .reaction-animator:not(.delve-reactions) { display: none !important; }
`;
  }
  // The rows of a tape's reactions file, [id, seconds, emoji], as { id, seconds, emoji }.
  function reactionsInFile(file) {
    if (!file || typeof file.video_id !== 'string' || !Array.isArray(file.reactions)) throw new Error('unexpected reactions file');
    return file.reactions.filter(row => Array.isArray(row) && Number.isFinite(row[1])).map(([id, seconds, emoji]) => ({ id, seconds, emoji }));
  }

  function startMaxReactions(chosenKey) {
    const DATA_URL = 'https://data.spelunkr.tv/', RECENT_URL = DATA_URL + 'recent-reactions.json';
    const TAPE_FILE = /^https:\/\/data\.spelunkr\.tv\/reactions\/[0-9a-f]+\.json\?m=\d+$/;
    const TICK_MS = 250, RECENT_EVERY_MS = 30000;
    const FLOAT_MS = 3200, SPACING_MS = 300;           // the site's
    const LARGEST_STEP = 5, LIVE_WITHIN = 120;         // seconds, the site's
    const NEW_FILE_WAIT_MS = 3000;
    const LINEUP_MS = 10 * 60 * 1000;   // a kept line-up is read again after this long
    const OWN_WITHIN = 3;   // seconds between a sent reaction and its row in the recent ones
    const isOn = () => chosenKey() !== 'normal';
    const most = () => maxReactionsChoices().find(({ key }) => key === chosenKey()).most;

    const warned = new Set();
    function warnOnce(message) {
      if (!warned.has(message)) console.warn('[delve] ' + message + '; the site\'s own reactions show');
      warned.add(message);
    }

    // The site asks for a tape's file when the tape starts, so its last request names the tape that is on.
    let tapeFile = null;   // { url, askedAt }
    let tape = null;       // { url, videoId, reactions, programs } once loaded
    let loadingUrl = '';
    function loadTape() {
      // Asked for under another address, so that Delve's request isn't taken for the site's.
      if (!isOn() || !tapeFile || loadingUrl === tapeFile.url) return;
      const { url } = tapeFile;
      loadingUrl = url;
      tape = null;
      recentIds = null;
      recentAt = 0;
      getJSON(url.replace('?m=', '?minute=')).then(async file => {
        const reactions = reactionsInFile(file), programs = await programsOnTape(file.video_id);
        if (loadingUrl === url) tape = { url, videoId: file.video_id, reactions, programs };
      }).catch(err => {
        if (err.message !== 'HTTP 404') warnOnce('data.spelunkr.tv reactions not loaded');   // 404: a tape without any
      });
    }
    // The channel's programs on the tape, which can start partway through it: [{ title, start }] in seconds.
    let lineup = null, lineupAt = 0;
    let manifests = new Map();   // the channel's line-up versions: path -> the file's promise
    async function programsOnTape(videoId) {
      const isKept = !!lineup && Date.now() - lineupAt < LINEUP_MS;
      const programs = isKept ? await programsInLineup(videoId) : [];
      if (programs.length) return programs;
      lineup = await getJSON(DATA_URL + 'lineup.json');   // also for a tape a newer version brought
      lineupAt = Date.now();
      return programsInLineup(videoId);
    }
    async function programsInLineup(videoId) {
      const channel = lineup.channels.find(({ id }) => id === location.pathname.split('/')[1]);
      const paths = (channel ? channel.versions : []).map(({ manifest }) => manifest);
      manifests = new Map(paths.map(path => [path, manifests.get(path) || getJSON(DATA_URL + path)]));
      const files = await Promise.all(manifests.values()).catch(err => { manifests = new Map(); throw err; });
      return files.flatMap(({ items }) => items).filter(({ id }) => videoId === id || videoId.startsWith(id + '/')).map(({ title, inS }) => ({ title, start: inS || 0 }));
    }
    function noteTapeFile(entries) {
      const request = entries.filter(({ name }) => TAPE_FILE.test(name)).pop();
      if (!request) return;
      tapeFile = { url: request.name, askedAt: request.startTime };
      loadTape();
    }
    if (typeof PerformanceObserver === 'function') {
      new PerformanceObserver(list => noteTapeFile(list.getEntries())).observe({ type: 'resource', buffered: true });
    }

    const icons = new Map();   // emoji -> the site's icon
    function iconOf(emoji) {
      if (!icons.has(emoji)) {
        const icon = [...document.querySelectorAll('.reaction-btn-inline')].find(button => emojiOf(button) === emoji)?.querySelector('svg');
        if (!icon) return null;
        icons.set(emoji, icon.cloneNode(true));
      }
      return icons.get(emoji).cloneNode(true);
    }
    // "React: sad face" is "sad" in the files.
    const emojiOf = button => (button.getAttribute('aria-label') || '').replace('React: ', '').split(' ')[0];

    let layer = null, floating = 0;
    const timers = new Set();
    function later(action, ms) {
      const timer = setTimeout(() => { timers.delete(timer); action(); }, ms);
      timers.add(timer);
    }
    function clearLayer() {
      timers.forEach(clearTimeout);
      timers.clear();
      floating = 0;
      if (layer) layer.remove();
      layer = null;
    }
    function float(emoji) {
      const picture = document.querySelector('.stage-video')?.closest('.stage-pic, .stage-video-wrap');
      const icon = iconOf(emoji);
      if (!picture || !icon || floating >= most()) return;
      if (!layer || layer.parentElement !== picture) {
        if (layer) layer.remove();
        layer = document.createElement('div');
        layer.className = 'reaction-animator delve-reactions';
        layer.setAttribute('aria-hidden', 'true');
        picture.append(layer);
      }
      const floater = document.createElement('div'), sway = document.createElement('span');
      floater.className = 'reaction-floater';
      floater.dataset.emoji = emoji;
      floater.style.left = 70 + Math.random() * 20 + '%';
      sway.className = 'reaction-sway';
      sway.style.animationDelay = -Math.random() * 3.2 + 's';
      sway.append(icon);
      floater.append(sway);
      layer.append(floater);
      floating++;
      later(() => { floating--; floater.remove(); }, FLOAT_MS);
    }

    const programTitle = () => document.querySelector('.stage-player-info .player-info-title')?.textContent || '';
    // Seconds into the tape, as in the files: the site's clock, which the video can be behind, and where on the tape the program starts.
    function secondsNow() {
      const sinceStart = cableClockSeconds((document.querySelector('.stage-player-info .vcr-elapsed')?.textContent || '').trim());
      return sinceStart === null ? null : sinceStart + programStart(sinceStart);
    }
    function programStart(sinceStart) {
      const titled = tape.programs.filter(({ title }) => title === programTitle());
      const starts = (titled.length ? titled : tape.programs).map(({ start }) => start);
      const byVideo = document.querySelector('.stage-video').currentTime - sinceStart;
      return starts.length ? starts.reduce((best, start) => (Math.abs(start - byVideo) < Math.abs(best - byVideo) ? start : best)) : 0;
    }
    const isProgramOn = () => !!document.querySelector('.app--watch .stage--watch') && !document.querySelector('.stage-player-info--break');
    function areReactionsHidden() {
      if (root.classList.contains('delve-cablebox') && !root.classList.contains('delve-cablebox-reactions')) return true;
      try {
        return localStorage.getItem('spelunkr-popup-comments') === 'off' || (localStorage.getItem('spelunkr-hide-parts') || '').split(',').includes('reactions');
      } catch (e) { return false; }
    }

    let shownIds = new Set(), lastSecond = null, programKey = '', programSince = 0;
    // The reactions between the last second and this one, as the site picks them: none after a jump, and again after going back.
    function floatDue() {
      const second = secondsNow(), before = lastSecond;
      if (second === null || second === before) return;
      lastSecond = second;
      if (before === null) return;
      if (second < before - 1) {
        tape.reactions.forEach(({ id, seconds }) => { if (seconds > second) shownIds.delete(id); });
        return;
      }
      if (second <= before || second - before > LARGEST_STEP) return;
      const due = tape.reactions.filter(({ id, seconds }) => seconds > before && seconds <= second && !shownIds.has(id));
      due.forEach(({ id }) => shownIds.add(id));
      due.slice(0, most()).forEach(({ emoji }, index) => later(() => float(emoji), index * SPACING_MS));
    }

    // Reactions sent since the tape's file was made. The first look only adds them; later ones float as they come in.
    let recentIds = null, recentAt = 0, ownSent = [];
    function readRecent() {
      if (Date.now() - recentAt < RECENT_EVERY_MS) return;
      recentAt = Date.now();
      const readFor = tape;
      getJSON(RECENT_URL).then(file => {
        if (tape !== readFor || !file || !Array.isArray(file.rows)) return;
        const rows = file.rows.filter(row => row && row.video_id === tape.videoId && Number.isFinite(row.timestamp_s));
        const isFirstLook = !recentIds;
        if (isFirstLook) recentIds = new Set();
        const known = new Set(tape.reactions.map(({ id }) => id));
        const added = rows.filter(({ id }) => !known.has(id) && !recentIds.has(id));
        added.forEach(({ id, timestamp_s: seconds, emoji }) => { recentIds.add(id); tape.reactions.push({ id, seconds, emoji }); });
        if (isFirstLook) return;
        added.forEach((row, index) => later(() => floatRecent(row), index * RECENT_EVERY_MS / added.length));
      }).catch(() => warnOnce('data.spelunkr.tv recent-reactions.json not loaded'));
    }
    function floatRecent({ id, timestamp_s: seconds, emoji }) {
      if (isPaused() || shownIds.has(id) || Math.abs(seconds - lastSecond) > LIVE_WITHIN) return;
      shownIds.add(id);
      const own = ownSent.findIndex(sent => sent.emoji === emoji && Math.abs(sent.second - seconds) <= OWN_WITHIN);
      if (own !== -1) ownSent.splice(own, 1);   // it floated when it was sent
      else float(emoji);
    }
    const isPaused = () => !!document.querySelector('.stage-video')?.paused;

    // The site shows the viewer's own at once.
    document.addEventListener('click', event => {
      const button = event.target.closest('.reaction-btn-inline');
      if (!button || !root.hasAttribute('data-delve-reactions') || button.getAttribute('aria-disabled') === 'true') return;
      ownSent = [...ownSent.slice(-20), { emoji: emojiOf(button), second: secondsNow() }];
      float(emojiOf(button));
    }, true);

    function noteProgram() {
      const key = location.pathname + '|' + programTitle();
      if (key === programKey) return;
      programSince = programKey ? performance.now() : 0;
      programKey = key;
      shownIds = new Set();
      ownSent = [];
      lastSecond = null;
      clearLayer();
    }
    // A program can change a moment before the site asks for its file.
    const isFileForProgram = () => tapeFile.askedAt > programSince - NEW_FILE_WAIT_MS || performance.now() - programSince > NEW_FILE_WAIT_MS;
    function tick() {
      noteProgram();
      const draws = !!tape && isProgramOn() && isFileForProgram();
      root.toggleAttribute('data-delve-reactions', draws);
      if (!draws) {
        clearLayer();
        return;
      }
      if (areReactionsHidden() || isPaused()) return;
      floatDue();
      readRecent();
    }

    let timer = 0;
    function apply() {
      if (isOn() === !!timer) return;
      clearInterval(timer);
      timer = isOn() ? setInterval(tick, TICK_MS) : 0;
      if (timer) {
        loadTape();
        return;
      }
      root.removeAttribute('data-delve-reactions');
      clearLayer();
      tape = null;
      loadingUrl = '';
    }
    apply();
    return { apply };
  }

  function startCableMaxReactions({ keptKey, keepSetting }) {
    const choices = maxReactionsChoices();
    let chosen = keptKey('maxReactions', choices);
    const style = document.createElement('style');
    style.textContent = maxReactionsCss();
    root.appendChild(style);
    const maxReactions = startMaxReactions(() => chosen);
    return {
      settings: [{
        name: 'Max Reactions', about: 'Choose how many reactions can float at once.', choices: choices.map(({ name }) => name),
        get chosen() { return choices.findIndex(({ key }) => key === chosen); },
        change: index => { chosen = choices[index].key; keepSetting('maxReactions', chosen); maxReactions.apply(); },
      }],
    };
  }
