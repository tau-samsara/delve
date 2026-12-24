  // ---------------------------------------------------------------------------
  // Cable box schedule: the next 24 hours of every channel, read from the site's own /schedule grid in an unseen frame
  // (block channels' blocks are opened for their programs), plus program details from data.spelunkr.tv.
  // 03-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableSchedule(getJSON) {
    const DATA_BASE = 'https://data.spelunkr.tv/';
    const SCHEDULE_URL = '/schedule?delve-schedule';   // the marker keeps Delve out of the frame
    const AHEAD_MS = 24 * 3600 * 1000;
    const STALE_MS = 30 * 60 * 1000;
    const MAX_LATER_PRESSES = 60;
    const WAIT_MS = 20000;
    const ROWS_WAIT_MS = 5000;

    const MOVIE_CELLS_ON = false;   // off until movies can be told apart more reliably
    // The site has no program types: a movie is a long program outside a series, on a film channel or with a director.
    const FILM_CHANNEL_MOVIE_MINUTES = 40, OTHER_MOVIE_MINUTES = 60;
    function isMovie(channel, item, detail) {
      if (item.show || detail.season || detail.episode) return false;
      const minutes = ((item.outS || item.duration) - (item.inS || 0)) / 60;
      if (channel.family === 'film') return minutes >= FILM_CHANNEL_MOVIE_MINUTES;
      return !!detail.director && minutes >= OTHER_MOVIE_MINUTES;
    }

    // Screens waiting for details; each is told once for all the programs found together.
    const waitingByProgram = new Map(), toTell = new Set();
    function tellWaiting(key) {
      if (!toTell.size) setTimeout(() => {
        const listeners = [...toTell];
        toTell.clear();
        listeners.forEach(listener => listener());
      }, 0);
      (waitingByProgram.get(key) || []).forEach(listener => toTell.add(listener));
      waitingByProgram.delete(key);
    }

    // { year, description, director, stars, mature, movie } from the channel's data.spelunkr.tv details, or null until found.
    const detailsByProgram = new Map(), versionFiles = new Map();
    let warnedDetails = false;
    function versionData(version) {
      if (!versionFiles.has(version.manifest)) {
        versionFiles.set(version.manifest, Promise.all([getJSON(DATA_BASE + version.manifest), getJSON(DATA_BASE + version.details)])
          .catch(err => { versionFiles.delete(version.manifest); throw err; }));
      }
      return versionFiles.get(version.manifest);
    }
    function programDetails(channel, title, onFound) {
      const key = channel.id + '\n' + title;
      if (detailsByProgram.get(key)) return detailsByProgram.get(key);
      if (onFound) waitingByProgram.set(key, (waitingByProgram.get(key) || new Set()).add(onFound));
      if (detailsByProgram.has(key)) return null;
      detailsByProgram.set(key, null);
      const now = Date.now();
      const notYetInEffect = version => (version.effectiveAtMs <= now ? 0 : 1);
      const versions = (channel.versions || []).filter(version => version && version.manifest && version.details)
        .sort((a, b) => notYetInEffect(a) - notYetInEffect(b) || b.v - a.v);
      (async () => {
        for (const version of versions) {
          const [manifest, details] = await versionData(version);
          const index = (manifest.items || []).findIndex(item => item.title === title);
          if (index === -1) continue;
          const item = manifest.items[index], detail = (details.items || [])[index] || {};
          const year = item.year || detail.year;
          detailsByProgram.set(key, {
            year: year ? String(year) : '',
            description: typeof detail.description === 'string' ? detail.description : '',
            director: typeof detail.director === 'string' ? detail.director : '',
            stars: Array.isArray(detail.stars) ? detail.stars.filter(star => typeof star === 'string') : [],
            mature: item.mature === true, movie: isMovie(channel, item, detail),
          });
          tellWaiting(key);
          return;
        }
      })().catch(() => {
        if (warnedDetails) return;
        warnedDetails = true;
        console.warn('[delve] data.spelunkr.tv program details not loaded; Cable box program descriptions unavailable');
      });
      return null;
    }
    const isMovieTitle = (channel, title, onFound) => MOVIE_CELLS_ON && (programDetails(channel, title, onFound) || { movie: false }).movie;

    // "4:43 PM" on the day that puts it nearest `near` (ms).
    function clockNear(text, near) {
      const match = /(\d{1,2}):(\d{2})\s*([AP]M)/i.exec(text || '');
      if (!match) return null;
      const time = new Date(near);
      time.setHours(Number(match[1]) % 12 + (match[3].toUpperCase() === 'PM' ? 12 : 0), Number(match[2]), 0, 0);
      let best = +time;
      for (const days of [-1, 1]) {
        const other = +time + days * 86400000;
        if (Math.abs(other - near) < Math.abs(best - near)) best = other;
      }
      return best;
    }
    const waitFor = (test, ms = WAIT_MS) => new Promise(resolve => {
      const started = Date.now();
      (function poll() {
        const found = test();
        if (found || Date.now() - started > ms) resolve(found || null);
        else setTimeout(poll, 16);
      })();
    });

    // channelId -> Map(start ms -> { title, start, end })
    let byChannel = new Map(), loadedAt = 0, loading = null, firstReadDone = false;
    const listeners = [];
    function addProgram(channelId, title, start, end) {
      if (!title || !Number.isFinite(start)) return;
      if (!byChannel.has(channelId)) byChannel.set(channelId, new Map());
      const programs = byChannel.get(channelId);
      const known = programs.get(start);
      programs.set(start, { title, start, end: Number.isFinite(end) ? end : (known ? known.end : NaN) });
    }

    const gridPosition = doc => {
      const track = doc.querySelector('.sgrid-row--head .sgrid-track'), tick = doc.querySelector('.sgrid-row--head .sgrid-tick');
      return (track ? track.style.left : '') + ' ' + (tick ? tick.textContent : '');
    };

    async function readFrame(doc) {
      const grid = await waitFor(() => [...doc.querySelectorAll('.sgrid-seg button.sched-key')].find(key => key.textContent.trim() === 'Grid'));
      if (!grid) throw new Error('no Grid key');
      grid.click();
      const sixHours = await waitFor(() => doc.querySelector('button.sched-key[aria-label="Show 6 hours"]'), 3000);
      if (sixHours) sixHours.click();
      if (!await waitFor(() => doc.querySelector('.sgrid-row[data-channel] .sgrid-cell'))) throw new Error('no grid cells');
      // The site fills the rows a few at a time.
      await waitFor(() => [...doc.querySelectorAll('.sgrid-row[data-channel]')].every(row => row.querySelector('.sgrid-cell')), ROWS_WAIT_MS);

      let tickReference = Date.now();
      const blockChannels = new Map();   // channelId -> true / false once its first cell was opened
      const opened = new Set();
      const until = Date.now() + AHEAD_MS;
      for (let presses = 0; presses <= MAX_LATER_PRESSES; presses++) {
        const ticks = [...doc.querySelectorAll('.sgrid-row--head .sgrid-tick')];
        if (ticks.length < 2) throw new Error('no time ticks');
        const firstTick = clockNear(ticks[0].textContent, tickReference);
        tickReference = firstTick;
        const msPerPercent = (clockNear(ticks[1].textContent, firstTick) - firstTick) / (parseFloat(ticks[1].style.left) - parseFloat(ticks[0].style.left));
        const timeAt = percent => firstTick + (percent - parseFloat(ticks[0].style.left)) * msPerPercent;
        let latest = 0;
        for (const row of doc.querySelectorAll('.sgrid-row[data-channel]')) {
          const channelId = row.getAttribute('data-channel');
          for (const cell of row.querySelectorAll('.sgrid-cell')) {
            const left = parseFloat(cell.style.left), width = parseFloat(String(cell.style.width).replace(/^calc\(/, ''));
            const estimate = timeAt(left), end = timeAt(left + width);
            const start = clockNear((/, (\d{1,2}:\d{2}\s*[AP]M) on [^,]*$/i.exec(cell.getAttribute('aria-label') || '') || [])[1], estimate);
            if (start === null) continue;
            latest = Math.max(latest, start);
            const cellKey = channelId + ' ' + start;
            if (blockChannels.get(channelId) === false || opened.has(cellKey)) {
              if (blockChannels.get(channelId) === false) addProgram(channelId, cell.getAttribute('title'), start, end);
              continue;
            }
            opened.add(cellKey);
            cell.click();
            const card = await waitFor(() => doc.querySelector('.sgrid-card .scard[data-start]'), 2000);
            const shows = card ? [...card.querySelectorAll('.scard-shows li')] : [];
            if (!blockChannels.has(channelId)) blockChannels.set(channelId, shows.length > 0);
            if (!shows.length) addProgram(channelId, cell.getAttribute('title'), start, end);
            let showStart = card ? Number(card.getAttribute('data-start')) : start;
            shows.forEach((show, index) => {
              const at = show.querySelector('.scard-show-at');
              showStart = clockNear(at ? at.textContent : '', showStart);
              const title = show.textContent.slice(at ? at.textContent.length : 0).trim();
              addProgram(channelId, title, showStart, index === shows.length - 1 ? end : NaN);
            });
            const close = card && card.querySelector('.scard-close');
            if (close) close.click();
            await waitFor(() => !doc.querySelector('.sgrid-card .scard'), 1000);
          }
        }
        if (!firstReadDone) {   // the grid already holds at least the next six hours; later ones follow
          firstReadDone = true;
          listeners.forEach(listener => listener());
        }
        if (latest >= until) break;
        const later = doc.querySelector('button.sched-key[aria-label="Later"]');
        if (!later || later.disabled) break;
        // The grid takes about a quarter second to move after each press.
        const before = gridPosition(doc);
        later.click();
        await waitFor(() => gridPosition(doc) !== before, 2000);
      }
      loadedAt = Date.now();
      listeners.forEach(listener => listener());
    }

    function load() {
      if (loading) return loading;
      if (loadedAt && Date.now() - loadedAt < STALE_MS) return Promise.resolve();
      const frame = document.createElement('iframe');
      frame.src = SCHEDULE_URL;
      frame.tabIndex = -1;
      frame.setAttribute('aria-hidden', 'true');
      frame.style.cssText = 'position: fixed; left: -10000px; top: 0; width: 1280px; height: 800px; border: 0; opacity: 0; pointer-events: none;';
      loading = new Promise((resolve, reject) => {
        frame.addEventListener('load', () => readFrame(frame.contentDocument).then(resolve, reject), { once: true });
        (document.body || root).appendChild(frame);
      })
        .catch(() => console.warn('[delve] spelunkr.tv/schedule grid not read; Cable box guide listings unavailable'))
        .finally(() => { frame.remove(); loading = null; firstReadDone = true; });
      return loading;
    }

    // The channel's programs overlapping [from, to), each { title, start, end }, in time order.
    function programs(channelId, from, to) {
      const list = [...(byChannel.get(channelId) || new Map()).values()].sort((a, b) => a.start - b.start);
      return list.map((program, index) => ({
        title: program.title, start: program.start,
        end: index + 1 < list.length ? list[index + 1].start : program.end,
      })).filter(program => program.start < to && (program.end > from || Number.isNaN(program.end)));
    }
    // True once there are listings to show, or the first read failed.
    const isReady = () => firstReadDone;
    return { load, isReady, programs, programDetails, isMovieTitle, onUpdate: listener => listeners.push(listener) };
  }

