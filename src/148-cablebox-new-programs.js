  // ---------------------------------------------------------------------------
  // Cable box new programs: what each channel's line-up has that its previous version did not. The list is saved by channel and
  // version, so a previous line-up is read once. The NEW icon (75) and the What's New? page (149) use it.
  // 14-cablebox.js returns before this file runs; its schedule calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  // The items whose title and video are both missing from the other line-up.
  function cableItemsNotIn(items, otherItems) {
    const videoOf = item => item.id + '/' + (item.file || item.mp4 || '');
    const titles = new Set(otherItems.map(item => item.title)), videos = new Set(otherItems.map(videoOf));
    return items.filter(item => !titles.has(item.title) && !(item.id && videos.has(videoOf(item))));
  }
  // The path of the same file in the version before.
  function cablePreviousPath(path, version) {
    const previousPath = path.replace(/v\d+\.json$/, 'v' + (version.v - 1) + '.json');
    if (previousPath === path) throw new Error('no path');
    return previousPath;
  }
  function createCableNewPrograms({ readLineup, readPreviousLineup, unavailable = 'Cable box NEW icons and What\'s New? incomplete' }) {
    const SAVED_AS = 'cableBoxNewPrograms';   // { channel id: { version number: [{ title, tape, mature }] } }
    const asking = new Map();
    let warned = false;

    const isObject = value => !!value && typeof value === 'object' && !Array.isArray(value);
    const isProgram = program => isObject(program) && typeof program.title === 'string' && typeof program.tape === 'string';
    const validVersions = versions => Object.fromEntries(Object.entries(versions).filter(([number, programs]) => /^\d+$/.test(number) && Array.isArray(programs) && programs.every(isProgram)));
    function savedLists() {
      try {
        const saved = GM_getValue(SAVED_AS, null);
        if (!isObject(saved)) return {};
        return Object.fromEntries(Object.entries(saved).filter(([, versions]) => isObject(versions)).map(([id, versions]) => [id, validVersions(versions)]));
      } catch (e) { return {}; }
    }
    let lists = savedLists();
    const unsaved = new Map();   // channel id -> { number, programs }
    const saveSoon = cableSaveSoon(() => {
      const saved = savedLists(), known = lists;   // another tab may have saved some meanwhile
      lists = { ...known, ...saved };
      unsaved.forEach(({ number, programs }, channelId) => {
        const versions = Object.entries({ ...known[channelId], ...saved[channelId] }).filter(([each]) => Number(each) >= number - 1);
        lists[channelId] = { ...Object.fromEntries(versions), [number]: programs };
      });
      unsaved.clear();
      try { GM_setValue(SAVED_AS, lists); }
      catch (e) { console.warn('[delve] could not save new programs', e); }
    });
    function keep(channelId, number, programs) {
      lists = { ...lists, [channelId]: { ...lists[channelId], [number]: programs } };
      unsaved.set(channelId, { number, programs });
      saveSoon();
    }

    async function compare(version, lineup) {
      const previous = await readPreviousLineup(cablePreviousPath(version.manifest, version));
      return cableItemsNotIn(lineup.items, previous.items)
        .map(item => ({ title: item.title, tape: cableProgramTape(item), mature: item.mature === true }));
    }
    async function ask(channelId, version) {
      const lineup = await readLineup(version).catch(() => null);   // the schedule warns about this one
      try {
        if (!lineup) return null;
        const programs = await compare(version, lineup);
        keep(channelId, version.v, programs);
        return programs;
      } catch (e) {
        if (!warned) console.warn('[delve] data.spelunkr.tv previous line-up not loaded; ' + unavailable);
        warned = true;
        return null;
      } finally { asking.delete(channelId + '/' + version.v); }
    }
    // The version's new programs, or null while unknown. A first version has none.
    function known(channelId, version) {
      if (version.v <= 1) return [];
      return (lists[channelId] && lists[channelId][version.v]) || null;
    }
    // As known(), once read; null when the line-ups could not be read.
    async function read(channelId, version) {
      const programs = known(channelId, version), key = channelId + '/' + version.v;
      if (programs) return programs;
      if (!asking.has(key)) asking.set(key, ask(channelId, version));
      return asking.get(key);
    }
    return { known, read };
  }
