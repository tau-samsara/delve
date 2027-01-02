  // ---------------------------------------------------------------------------
  // Cable box schedule: the next 14 days of every channel from the site's scheduling functions (94-cablebox-site-listings.js),
  // or when those can't be used, the next 24 hours read from its /schedule grid in an unseen frame (every program's card is opened: a marathon's
  // card lists its programs). Also program details from data.spelunkr.tv.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function cableListingsAheadMs() { return 14 * 24 * 3600 * 1000; }
  // Tells apart a channel's programs with the same title: one archive item can hold several files, and one file several programs.
  function cableProgramTape({ id, file, mp4, inS }) { return [id, file || mp4, inS || 0].join('\n'); }
  function cableProgramKey({ title, tape = '' }) { return title + '\n' + tape; }
  // One line-up's cableSeriesByTitle().
  function cableLineupSeries(channel, items, details) {
    const MOVIE_MINUTES = 60;
    // A guess for splitting titles only: a long program with a director, outside a series and the film channels.
    function looksLikeMovie(item, detail) {
      if (channel.family === 'film') return false;   // their split titles are hosted shows
      if (item.show || detail.season || detail.episode) return false;
      return !!detail.director && ((item.outS || item.duration) - (item.inS || 0)) / 60 >= MOVIE_MINUTES;
    }
    return cableSeriesByTitle(items, details, {
      channelSeries: cableChannelSeries(channel.id),
      isRewind: item => channel.family === 'rewind' || item.offAir === true,   // what the site labels REWIND
      isMovie: looksLikeMovie,
    });
  }
  function startCableSchedule(getJSON, subtitlesPath) {
    const DATA_BASE = 'https://data.spelunkr.tv/';
    const newPrograms = createCableNewPrograms({ readLineup: version => versionFile(version.manifest), readPreviousLineup: path => getJSON(DATA_BASE + path) });
    const marksFor = createCableProgramMarks(getJSON, DATA_BASE, subtitlesPath, newPrograms);
    const tapeHeight = createCableTapeHeights(getJSON);
    const isOffline = createCableArchiveIssues(getJSON, DATA_BASE, () => listeners.forEach(listener => listener()));
    const OFFLINE_TEXT = 'This tape\'s server at the Internet Archive is currently offline.';   // the site's words
    const definitionOf = height => (height > 0 ? cableDefinitions().find(({ fromLines }) => height >= fromLines).name : '');
    const SCHEDULE_URL = '/schedule?delve-schedule';   // the marker keeps Delve out of the frame
    const HOUR_MS = 3600 * 1000, AHEAD_MS = cableListingsAheadMs(), FRAME_AHEAD_MS = 24 * HOUR_MS;
    const STALE_MS = 30 * 60 * 1000;
    const SITE_BEFORE_MS = 6 * 3600 * 1000, SITE_AFTER_MS = 3 * 3600 * 1000;   // around those days, so marathons on the edges come whole
    const MAX_LATER_PRESSES = 60;
    const WAIT_MS = 20000, POLL_MS = 8;
    const MAX_MISSING_CARDS = 3;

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

    // { item, year, description, director, stars, mature, offTv, isNew, subtitled, definition } from the channel's data.spelunkr.tv details, or null until found.
    // definition is a cableDefinitions() name or '' (unknown), and null while archive.org is asked.
    const detailsByProgram = new Map(), foundByProgram = new Map(), versionFiles = new Map();
    let warnedDetails = false;
    function versionFile(path) {
      if (!versionFiles.has(path)) versionFiles.set(path, getJSON(DATA_BASE + path).catch(err => { versionFiles.delete(path); throw err; }));
      return versionFiles.get(path);
    }
    const versionData = version => Promise.all([versionFile(version.manifest), versionFile(version.details)]);
    // The line-up in effect first, then the newest.
    function versionsToSearch(channel) {
      const now = Date.now();
      const notYetInEffect = version => (version.effectiveAtMs <= now ? 0 : 1);
      return (channel.versions || []).filter(version => version && version.manifest && version.details)
        .sort((a, b) => notYetInEffect(a) - notYetInEffect(b) || b.v - a.v);
    }
    function warnNoDetails() {
      if (!warnedDetails) console.warn('[delve] data.spelunkr.tv program details not loaded; Cable box program descriptions unavailable');
      warnedDetails = true;
    }
    function tellWhenFound(key, onFound) {
      if (onFound) waitingByProgram.set(key, (waitingByProgram.get(key) || new Set()).add(onFound));
    }
    // What `findIn` first gives for the program in the channel's line-ups; without its tape in any of them, for one with its title.
    async function findProgram(channel, program, findIn) {
      for (const wanted of program.tape ? [program, { title: program.title }] : [program]) {
        for (const version of versionsToSearch(channel)) {
          const found = await findIn(version, wanted);
          if (found) return found;
        }
      }
      return null;
    }
    const itemsByProgram = new WeakMap();   // a line-up's manifest -> Map(cableProgramKey(), with and without the tape -> its first item's index)
    function indexOfProgram(manifest, program) {
      if (!itemsByProgram.has(manifest)) {
        const indexes = new Map();
        (manifest.items || []).forEach((item, index) => {
          for (const key of [cableProgramKey({ title: item.title, tape: cableProgramTape(item) }), cableProgramKey({ title: item.title })]) {
            if (!indexes.has(key)) indexes.set(key, index);
          }
        });
        itemsByProgram.set(manifest, indexes);
      }
      return itemsByProgram.get(manifest).get(cableProgramKey(program)) ?? -1;
    }
    function programDetails(channel, program, onFound) {
      if (program.title === cableLockedTitle()) return cableLockedDetails();
      const key = channel.id + '\n' + cableProgramKey(program);
      const known = withOfflineText(detailsByProgram.get(key));
      if (known && known.definition !== null) return known;
      tellWhenFound(key, onFound);
      if (detailsByProgram.has(key)) return known;
      detailsByProgram.set(key, null);
      (async () => {
        const found = await findProgram(channel, program, async (version, wanted) => {
          const [[manifest, details], marksOf] = await Promise.all([versionData(version), marksFor(channel, version)]);
          const index = indexOfProgram(manifest, wanted);
          return index !== -1 && { item: manifest.items[index], detail: (details.items || [])[index] || {}, marksOf };
        });
        if (!found) return;
        const { item, detail, marksOf } = found;
        const year = item.year || detail.year;
        const height = tapeHeight(item);
        const programInfo = {
          item,
          year: year ? String(year) : '',
          description: typeof detail.description === 'string' ? detail.description : '',
          director: typeof detail.director === 'string' ? detail.director : '',
          imdbId: /^tt\d+$/.test(detail.imdbId) ? detail.imdbId : '',
          stars: Array.isArray(detail.stars) ? detail.stars.filter(star => typeof star === 'string') : [],
          mature: item.mature === true, offTv: item.offAir === true, ...marksOf(item), definition: height instanceof Promise ? null : definitionOf(height),
        };
        detailsByProgram.set(key, programInfo);
        tellWaiting(key);
        programInfo.definition = definitionOf(await height);
        tellWaiting(key);
      })().catch(warnNoDetails);
      return null;
    }
    // cableProgramKey() -> { description, names } of these programs of the channel, or null when they could not be read.
    async function programFacts(channel, programs) {
      const byProgram = new Map();   // under its tape, and under the title alone for the first with that title
      try {
        for (const version of versionsToSearch(channel)) {
          const [manifest, details] = await versionData(version);
          (manifest.items || []).forEach((item, index) => {
            const detail = (details.items || [])[index] || {};
            const facts = { description: typeof detail.description === 'string' ? detail.description : '', names: cableCreditedNames(detail) };
            for (const key of [cableProgramKey({ title: item.title, tape: cableProgramTape(item) }), cableProgramKey({ title: item.title })]) {
              if (!byProgram.has(key)) byProgram.set(key, facts);
            }
          });
        }
        return new Map(programs.map(program => [cableProgramKey(program), byProgram.get(cableProgramKey(program)) ?? byProgram.get(cableProgramKey({ title: program.title })) ?? { description: '', names: [] }]));
      } catch (err) {
        warnNoDetails();
        return null;
      }
    }
    function withOfflineText(details) {
      if (!details || !isOffline(details.item)) return details;
      return { ...details, description: [OFFLINE_TEXT, details.description].filter(Boolean).join(' ') };
    }
    // findProgram()'s answer, or null until found.
    function lookUp(kind, channel, program, onFound, findIn) {
      const key = kind + '\n' + channel.id + '\n' + cableProgramKey(program);
      if (foundByProgram.get(key)) return foundByProgram.get(key);
      tellWhenFound(key, onFound);
      if (foundByProgram.has(key)) return null;
      foundByProgram.set(key, null);
      findProgram(channel, program, findIn).then(found => {
        if (!found) return;
        foundByProgram.set(key, found);
        tellWaiting(key);
      }).catch(warnNoDetails);
      return null;
    }
    // 'offline', 'mature' or '': for the guides' colors, without the details' requests to archive.org.
    function programNotice(channel, program, onFound) {
      if (program.title === cableLockedTitle()) return 'mature';
      const item = lookUp('notice', channel, program, onFound, async (version, wanted) => {
        const manifest = await versionFile(version.manifest), index = indexOfProgram(manifest, wanted);
        return index !== -1 && manifest.items[index];
      });
      return !item ? '' : isOffline(item) ? 'offline' : item.mature === true ? 'mature' : '';
    }
    // { series, episode, number, episodes } of a program, or null until found.
    const seriesByVersion = new Map();
    function programSeries(channel, title, onFound) {
      if (title === cableLockedTitle()) return null;
      return lookUp('series', channel, { title }, onFound, async version => (await readSeries(channel, version)).get(title));
    }
    async function readSeries(channel, version) {
      const [manifest, details] = await versionData(version);
      if (!seriesByVersion.has(version.manifest)) {
        seriesByVersion.set(version.manifest, cableLineupSeries(channel, manifest.items || [], details.items || []));
      }
      return seriesByVersion.get(version.manifest);
    }
    // The channel's current line-up as cableSeriesByTitle() gives it, or null until read: one lookup for all its titles.
    const lineupsReadForSeries = new Set();
    function channelSeries(channel, onFound) {
      const [version] = versionsToSearch(channel);
      if (!version) return null;
      if (seriesByVersion.has(version.manifest)) return seriesByVersion.get(version.manifest);
      const key = 'channel series\n' + version.manifest;
      tellWhenFound(key, onFound);
      if (lineupsReadForSeries.has(version.manifest)) return null;
      lineupsReadForSeries.add(version.manifest);
      readSeries(channel, version).then(() => tellWaiting(key)).catch(warnNoDetails);
      return null;
    }
    const MOVIES_ANSWERED = 'movies answered';
    const movieLookup = createCableMovieLookup({ getJSON, answered: () => tellWaiting(MOVIES_ANSWERED) });
    const movieKeysByVersion = new Map();
    let lineupsBeingRead = 0;
    // cableProgramKey(), with and without the tape -> what the program is looked up by. The whole line-up is looked up at once.
    function movieKeysOf(channel, version) {
      if (!movieKeysByVersion.has(version.manifest)) movieKeysByVersion.set(version.manifest, readMovieKeys(channel, version));
      return movieKeysByVersion.get(version.manifest);
    }
    async function readMovieKeys(channel, version) {
      lineupsBeingRead++;
      try {
        const [manifest, details] = await versionData(version);
        const movieKeys = new Map();
        (manifest.items || []).forEach((item, index) => {
          const movieKey = cableMovieKey(channel, item, (details.items || [])[index] || {});
          for (const key of [cableProgramKey({ title: item.title, tape: cableProgramTape(item) }), cableProgramKey({ title: item.title })]) {
            if (!movieKeys.has(key)) movieKeys.set(key, movieKey);
          }
        });
        movieLookup.find([...movieKeys.values()]);
        return movieKeys;
      } finally { lineupsBeingRead--; }
    }
    // A movie's genres (keys of cableMovieGenres()), or null for any other program and until found.
    function movieGenres(channel, program, onFound) {
      if (program.title === cableLockedTitle()) return null;
      const found = lookUp('movie', channel, program, onFound, async (version, wanted) => {
        const movieKeys = await movieKeysOf(channel, version), key = cableProgramKey(wanted);
        return movieKeys.has(key) && { key: movieKeys.get(key) };
      });
      const genres = found && movieLookup.genresOf(found.key);
      if (found && genres === null) tellWhenFound(MOVIES_ANSWERED, onFound);
      return genres || null;
    }
    const isFindingMovies = () => lineupsBeingRead > 0 || movieLookup.isAsking();

    // Minutes after midnight of "4:43 PM", or null.
    function clockMinutes(text) {
      const match = /(\d{1,2}):(\d{2})\s*([AP]M)/i.exec(text || '');
      return match && (Number(match[1]) % 12 + (match[3].toUpperCase() === 'PM' ? 12 : 0)) * 60 + Number(match[2]);
    }
    // The times (ms) a clock reads "4:43 PM" on the days around `near`, nearest first; two on the night the clocks go back.
    function clockTimes(text, near) {
      const minutes = clockMinutes(text);
      if (minutes === null) return [];
      return [-1, 0, 1].flatMap(days => {
        const time = new Date(near);
        time.setDate(time.getDate() + days);
        time.setHours(0, minutes, 0, 0);
        const hourLater = new Date(+time + HOUR_MS);
        return hourLater.getHours() === time.getHours() ? [+time, +hourLater] : [+time];
      }).sort((a, b) => Math.abs(a - near) - Math.abs(b - near));
    }
    const clockNear = (text, near) => clockTimes(text, near)[0] ?? null;
    // Like clockNear, but of an hour that comes twice, the one after `previous`.
    function clockAfter(text, previous) {
      const times = clockTimes(text, previous);
      return times.find(time => minuteOf(time) > minuteOf(previous) && time - times[0] <= HOUR_MS) ?? times[0] ?? null;
    }
    // The grid's scale from its time ticks: { firstTick, msPerPercent }.
    function gridScale(ticks, near) {
      const lefts = ticks.map(tick => parseFloat(tick.style.left)), minutes = ticks.map(tick => clockMinutes(tick.textContent));
      const steps = ticks.slice(1).map((tick, i) => ((minutes[i + 1] - minutes[i] + 1440) % 1440) * 60000 / (lefts[i + 1] - lefts[i]));
      const msPerPercent = steps.sort((a, b) => a - b)[Math.floor(steps.length / 2)];   // one step is off when the clocks change
      const sinceFirst = index => (lefts[index] - lefts[0]) * msPerPercent;
      const comesOnce = index => {
        const [time, other] = clockTimes(ticks[index].textContent, near + sinceFirst(index));
        return Math.abs(time - other) > HOUR_MS;
      };
      const anchor = Math.max(0, ticks.findIndex((tick, index) => comesOnce(index)));
      return { firstTick: clockNear(ticks[anchor].textContent, near + sinceFirst(anchor)) - sinceFirst(anchor), msPerPercent };
    }
    const waitFor = (test, ms = WAIT_MS) => new Promise(resolve => {
      const started = Date.now();
      (function poll() {
        const found = test();
        if (found || Date.now() - started > ms) resolve(found || null);
        else setTimeout(poll, POLL_MS);
      })();
    });

    // channelId -> Map(start minute -> listing: { title, tape, start, end, shows }); shows is a marathon's programs [{ title, tape, start }],
    // empty for a single program and null until its card was opened. Listings read from the grid have no tape.
    let byChannel = new Map(), loadedAt = 0, loading = null, firstReadDone = false;
    const listeners = [];
    const siteListings = createCableSiteListings();
    let warnedSiteListings = false;
    const minuteOf = ms => Math.floor(ms / 60000);
    const sortedByChannel = new Map();   // sortedPrograms()' answers, until a listing changes
    function addListing(channelId, title, start, end) {
      sortedByChannel.clear();
      if (!byChannel.has(channelId)) byChannel.set(channelId, new Map());
      const listings = byChannel.get(channelId), known = listings.get(minuteOf(start));
      if (known && known.title === title) {
        known.end = end;
        return known;
      }
      const listing = { title, start, end, shows: null };
      listings.set(minuteOf(start), listing);
      return listing;
    }

    // Upcoming listings an earlier read found and this one did not, up to the last one it saw on each channel.
    function dropMissing(readListings) {
      sortedByChannel.clear();
      for (const listings of byChannel.values()) {
        const lastRead = Math.max(0, ...[...listings.values()].filter(listing => readListings.has(listing)).map(listing => listing.start));
        for (const [minute, listing] of listings) {
          if (!readListings.has(listing) && listing.start > Date.now() && listing.start <= lastRead) listings.delete(minute);
        }
      }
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
      await waitFor(() => [...doc.querySelectorAll('.sgrid-row[data-channel]')].every(row => row.querySelector('.sgrid-cell')));

      let missingCards = 0;
      async function openCard({ cell, listing }) {
        if (listing.shows || listing.end <= Date.now() || missingCards >= MAX_MISSING_CARDS || !cell.isConnected) return;
        cell.click();
        const card = await waitFor(() => doc.querySelector('.sgrid-card .scard[data-start]'), 2000);
        if (!card) {
          missingCards++;
          if (missingCards === MAX_MISSING_CARDS) console.warn('[delve] spelunkr.tv/schedule program cards not found; Cable box marathon programs unavailable');
          return;
        }
        const exactStart = Number(card.getAttribute('data-start'));
        if (minuteOf(exactStart) === minuteOf(listing.start)) listing.start = exactStart;
        let showStart = exactStart;
        listing.shows = [...card.querySelectorAll('.scard-shows li')].map((show, index) => {
          const at = show.querySelector('.scard-show-at');
          showStart = (index ? clockAfter : clockNear)(at ? at.textContent : '', showStart);
          return { title: show.textContent.slice(at ? at.textContent.length : 0).trim(), start: showStart };
        }).filter(show => show.title && Number.isFinite(show.start));
        const [firstShow] = listing.shows;
        if (firstShow && minuteOf(firstShow.start) === minuteOf(exactStart)) firstShow.start = exactStart;
        sortedByChannel.clear();
        const close = card.querySelector('.scard-close');
        if (close) close.click();
        await waitFor(() => !doc.querySelector('.sgrid-card .scard'), 1000);
      }
      async function openCards(found) {
        for (const each of found) await openCard(each);
      }

      const readListings = new Set();
      // A program on since before the grid's left edge: its start as already read, else the last such time before the edge.
      function cutOffStart(channelId, title, clock, edge) {
        const times = clockTimes(clock, edge), listings = byChannel.get(channelId) || new Map();
        const started = times.filter(time => time < edge + 60000 && Math.abs(time - times[0]) <= HOUR_MS);
        const wasRead = time => {
          const listing = listings.get(minuteOf(time));
          return readListings.has(listing) && listing.title === title;
        };
        return started.find(wasRead) ?? started[0] ?? times[0] ?? null;
      }
      let tickReference = Date.now();
      const until = Date.now() + FRAME_AHEAD_MS;
      for (let presses = 0; presses <= MAX_LATER_PRESSES; presses++) {
        const ticks = [...doc.querySelectorAll('.sgrid-row--head .sgrid-tick')];
        if (ticks.length < 2) throw new Error('no time ticks');
        const { firstTick, msPerPercent } = gridScale(ticks, tickReference);
        tickReference = firstTick;
        const timeAt = percent => firstTick + (percent - parseFloat(ticks[0].style.left)) * msPerPercent;
        let latest = 0;
        const found = [];
        for (const row of doc.querySelectorAll('.sgrid-row[data-channel]')) {
          const channelId = row.getAttribute('data-channel');
          for (const cell of row.querySelectorAll('.sgrid-cell')) {
            const left = parseFloat(cell.style.left), width = parseFloat(String(cell.style.width).replace(/^calc\(/, ''));
            const estimate = timeAt(left), end = Math.round(timeAt(left + width) / 1000) * 1000;   // percentages miss whole seconds slightly
            const clock = (/, (\d{1,2}:\d{2}\s*[AP]M) on [^,]*$/i.exec(cell.getAttribute('aria-label') || '') || [])[1];
            const title = cell.getAttribute('title');
            const start = left > 0 ? clockNear(clock, estimate) : cutOffStart(channelId, title, clock, estimate);
            if (start === null) continue;
            latest = Math.max(latest, start);
            if (!title) continue;
            const listing = addListing(channelId, title, start, end);
            readListings.add(listing);
            found.push({ cell, listing });
          }
        }
        found.sort((a, b) => a.listing.start - b.listing.start);
        if (!firstReadDone) {   // the guide waits only for the cards of the programs on now
          await openCards(found.filter(({ listing }) => listing.start <= Date.now()));
          firstReadDone = true;
          listeners.forEach(listener => listener());
        }
        await openCards(found);
        if (presses === 0) listeners.forEach(listener => listener());
        if (latest >= until) break;
        const later = doc.querySelector('button.sched-key[aria-label="Later"]');
        if (!later || later.disabled) break;
        // The grid takes about a quarter second to move after each press.
        const before = gridPosition(doc);
        later.click();
        await waitFor(() => gridPosition(doc) !== before, 2000);
      }
      dropMissing(readListings);
      loadedAt = Date.now();
      listeners.forEach(listener => listener());
    }

    async function readSiteListings() {
      const now = Date.now();
      const channels = await siteListings.read(now - SITE_BEFORE_MS, now + AHEAD_MS + SITE_AFTER_MS);
      for (const [channelId, listings] of Object.entries(channels)) {
        byChannel.set(channelId, new Map(listings.map(listing => [minuteOf(listing.start), listing])));
      }
      sortedByChannel.clear();
      loadedAt = now;
      firstReadDone = true;
      listeners.forEach(listener => listener());
    }

    function readHiddenFrame() {
      const frame = document.createElement('iframe');
      frame.src = SCHEDULE_URL;
      frame.tabIndex = -1;
      frame.setAttribute('aria-hidden', 'true');
      frame.style.cssText = 'position: fixed; left: -10000px; top: 0; width: 1280px; height: 800px; border: 0; opacity: 0; pointer-events: none;';
      const frameLoads = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
      (document.body || root).appendChild(frame);
      return cableWithinTime(frameLoads, WAIT_MS)
        .then(() => readFrame(frame.contentDocument))
        .catch(() => console.warn('[delve] spelunkr.tv/schedule grid not read; Cable box guide listings unavailable'))
        .finally(() => frame.remove());
    }

    function load() {
      if (loading) return loading;
      if (loadedAt && Date.now() - loadedAt < STALE_MS) return Promise.resolve();
      loading = readSiteListings()
        .catch(err => {
          if (!warnedSiteListings) console.warn('[delve] site schedule functions not usable (' + err.message + '); Cable box guide reads spelunkr.tv/schedule instead');
          warnedSiteListings = true;
          return readHiddenFrame();
        })
        .finally(() => { loading = null; firstReadDone = true; });
      return loading;
    }

    // Reads the listings again now, after any read under way.
    async function reload() {
      await loading;
      loadedAt = 0;
      return load();
    }

    // The channel's programs in time order: { title, tape, start, end, airEnd, shows };
    // shows is a grouped marathon's programs, else null.
    // end is the next one's start; airEnd leaves out the break before it. Inside a marathon the breaks are unknown.
    function sortPrograms(channelId, groupMarathons) {
      const list = [...(byChannel.get(channelId) || new Map()).values()].flatMap(({ title: siteTitle, tape, start, end, shows }) => {
        const title = cableProgramTitle(siteTitle);
        const isMarathon = !!shows && shows.length > 0;
        if (!isMarathon || groupMarathons) return [{ title, tape, start, airEnd: end, shows: isMarathon ? shows.map(show => ({ ...show, title: cableProgramTitle(show.title) })) : null }];
        return shows.map((show, index) => ({ ...show, title: cableProgramTitle(show.title), airEnd: index === shows.length - 1 ? end : NaN, shows: null }));
      }).sort((a, b) => a.start - b.start);
      return list.map((program, index) => {
        const end = index + 1 < list.length ? list[index + 1].start : program.airEnd;
        return { ...program, end, airEnd: program.airEnd < end ? program.airEnd : end };
      });
    }
    function sortedPrograms(channelId, groupMarathons) {
      const key = channelId + (groupMarathons ? '\ngrouped' : '');
      if (!sortedByChannel.has(key)) sortedByChannel.set(key, sortPrograms(channelId, groupMarathons));
      return sortedByChannel.get(key);
    }
    // Those overlapping [from, to). Shared between callers, so not to be changed.
    function programs(channelId, from, to, { groupMarathons = false } = {}) {
      return sortedPrograms(channelId, groupMarathons).filter(program => program.start < to && (program.end > from || Number.isNaN(program.end)));
    }
    const isLockedAt = (channelId, time) => programs(channelId, time, time + 1).some(program => program.title === cableLockedTitle());
    // The upcoming airing of a title nearest to a time: null when there is none, undefined while that can't be told.
    function upcomingAiring(channelId, title, near) {
      const listings = [...(byChannel.get(channelId) || new Map()).values()];
      if (!loadedAt || !listings.length) return undefined;
      const now = Date.now();
      const [nearest] = [false, true].flatMap(groupMarathons => programs(channelId, now, Infinity, { groupMarathons }))
        .filter(program => program.title === title && program.start > now)
        .sort((a, b) => Math.abs(a.start - near) - Math.abs(b.start - near));
      if (nearest) return nearest;
      const isInUnreadListing = listings.some(({ start, end, shows }) => !shows && start <= near && end > near);
      const isAfterListings = listings.every(({ end }) => end <= near);   // the /schedule grid covers fewer days
      return isInUnreadListing || isAfterListings || isLockedAt(channelId, near) ? undefined : null;
    }
    // True once there are listings to show, or the first read failed.
    const isReady = () => firstReadDone;
    return { load, reload, isReady, programs, isLockedAt, upcomingAiring, programDetails, programFacts, programNotice, programSeries, channelSeries, movieGenres, isFindingMovies, newPrograms, onUpdate: listener => listeners.push(listener) };
  }

