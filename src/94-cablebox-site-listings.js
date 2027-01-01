  // ---------------------------------------------------------------------------
  // Cable box site listings: every channel's programs from the site's own scheduling functions, the ones its /schedule grid
  // is drawn with. A helper in the page's world imports the site's script and answers with JSON; 45-cablebox-schedule.js
  // reads the grid itself when this fails. 99-audio-index-preload.js asks the same helper for the tapes to read ahead.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function createCableSiteListings() {
    const ANSWER_WAIT_MS = 15000;

    function addHelper() {
      const script = document.createElement('script');
      script.textContent = '(' + cableSiteListingsHelper.toString() + ')();';
      (document.head || root).appendChild(script);
      script.remove();
    }

    // channelId -> [{ title, tape, start, end, shows }] of the programs overlapping [from, to); tape is its cableProgramTape(), and shows a
    // marathon's programs [{ title, tape, start, end, year }], empty for a single program. Rejects when the site's functions can't be used.
    // Every channel, or only `onlyChannel`.
    const read = (from, to, onlyChannel) => ask({ from, to, onlyChannel }).then(answer => answer.channels);
    // [{ id, file, end }]: what is on now (or next, during a break) on the channels before and after `channel`, then on the favorites.
    const readNearbyTapes = ({ channel, favorites, hidden }) => ask({ nearChannel: channel, favorites, hidden }).then(answer => answer.tapes);

    function ask(question) {
      return new Promise((resolve, reject) => {
        const id = Math.random();
        const timer = setTimeout(() => finish(() => reject(new Error('no answer'))), ANSWER_WAIT_MS);
        function finish(settle) {
          clearTimeout(timer);
          document.removeEventListener('delve-listings-answer', onAnswer);
          settle();
        }
        function onAnswer(event) {
          const answer = JSON.parse(event.detail);
          if (answer.id !== id) return;
          finish(() => (answer.error ? reject(new Error(answer.error)) : resolve(answer)));
        }
        document.addEventListener('delve-listings-answer', onAnswer);
        const detail = JSON.stringify({ ...question, id, hideTvma: cableLocksMature() });
        const isTaken = () => !document.dispatchEvent(new CustomEvent('delve-listings-request', { cancelable: true, detail }));   // the helper cancels each request it takes
        if (isTaken()) return;
        addHelper();
        if (!isTaken()) finish(() => reject(new Error('page script blocked')));
      });
    }
    return { read, readNearbyTapes };
  }

  // Runs in the page as text, so it may use nothing from outside itself.
  function cableSiteListingsHelper() {
    let partNames = null;   // what the site's script calls each part, found once
    async function findSiteParts() {
      const script = document.querySelector('script[type="module"][src]');
      if (!script) throw new Error('site script not found');
      const site = await import(script.src);
      partNames = partNames || namesOfParts(site);
      return Object.fromEntries(Object.entries(partNames).map(([part, name]) => [part, site[name]]));
    }
    // The site's build shortens the names of its functions, so they are known by what their code says.
    function namesOfParts(site) {
      const nameOf = test => Object.keys(site).find(name => test(site[name]));
      const findFunction = (...marks) => nameOf(value => typeof value === 'function' && !/class:/.test(value) && marks.every(mark => String(value).includes(mark)));
      const names = {
        channels: nameOf(value => Array.isArray(value) && value[0] && typeof value[0] === 'object' && 'id' in value[0] && 'playlist' in value[0]),
        loadChannel: findFunction('.playlist?Promise.resolve('),
        gridCells: findFunction('isPast:', '"marathon"', '.versions'),
        cellTitle: findFunction(' Marathon`', '"tape"'),
      };
      const missing = Object.keys(names).filter(part => !names[part]);
      if (missing.length) throw new Error('site functions not found: ' + missing.join(', '));
      return names;
    }

    async function readChannels({ from, to, onlyChannel, hideTvma }) {
      const { channels, loadChannel, gridCells, cellTitle } = await findSiteParts();
      const onAir = channels.filter(channel => !channel.comingSoon && (!onlyChannel || channel.id === onlyChannel));
      await Promise.allSettled(onAir.map(channel => loadChannel(channel)));
      const tapeOf = ({ id, file, mp4, inS }) => [id, file || mp4, inS || 0].join('\n');   // as cableProgramTape()
      const listings = {};
      for (const channel of onAir) {
        if (!channel.playlist) continue;
        const cells = gridCells(channel.playlist, { startMs: from, endMs: to }, Date.now(), { hideTvma });
        listings[channel.id] = cells.map(cell => ({
          title: cellTitle(cell, channel.name), tape: cell.kind === 'marathon' ? '' : tapeOf(cell.item), start: cell.startMs, end: cell.endMs,
          shows: cell.kind !== 'marathon' ? [] : cell.entries.map(({ item, startTime, endTime }) => ({ title: cellTitle({ kind: 'tape', item }), tape: tapeOf(item), start: startTime.getTime(), end: endTime.getTime(), year: item.year })),
        })).filter(({ title, start, end }) => title && start < end);
      }
      if (!Object.values(listings).some(programs => programs.length)) throw new Error('no programs');
      return listings;
    }

    async function readNearbyTapes({ nearChannel, favorites, hidden, hideTvma }) {
      const { channels, loadChannel, gridCells } = await findSiteParts();
      const HOUR_MS = 3600e3, now = Date.now();
      const onAir = channels.filter(({ id, comingSoon }) => !comingSoon && (id === nearChannel || !hidden.includes(id)));
      const place = onAir.findIndex(channel => channel.id === nearChannel);
      const neighbors = place === -1 ? [] : [onAir[(place + 1) % onAir.length], onAir[(place - 1 + onAir.length) % onAir.length]];
      const wanted = [...new Set([...neighbors, ...onAir.filter(channel => favorites.includes(channel.id))])].filter(channel => channel.id !== nearChannel);
      await Promise.allSettled(wanted.map(channel => loadChannel(channel)));
      return wanted.filter(channel => channel.playlist).map(channel => {
        const cells = gridCells(channel.playlist, { startMs: now, endMs: now + HOUR_MS }, now, { hideTvma });
        const program = cells.flatMap(cell => cell.entries).find(({ endTime }) => endTime.getTime() > now);
        return program && { id: program.item.id, file: program.item.file || program.item.mp4, end: program.endTime.getTime() };
      }).filter(Boolean);
    }

    document.addEventListener('delve-listings-request', async event => {
      event.preventDefault();
      const request = JSON.parse(event.detail);
      const answer = { id: request.id };
      try {
        if ('nearChannel' in request) answer.tapes = await readNearbyTapes(request);
        else answer.channels = await readChannels(request);
      }
      catch (err) { answer.error = String((err && err.message) || err); }
      document.dispatchEvent(new CustomEvent('delve-listings-answer', { detail: JSON.stringify(answer) }));
    });
  }
