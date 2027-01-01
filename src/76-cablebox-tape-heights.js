  // ---------------------------------------------------------------------------
  // Cable box tape heights: how many lines a program's video file has, from archive.org. Every answer is saved, so a tape is asked about once.
  // 14-cablebox.js returns before this file runs; its schedule calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function createCableTapeHeights(getJSON) {
    const SAVED_AS = 'cableBoxTapeHeights';   // { 'archive id/file name': lines, 0 when archive.org has none }
    const asking = new Map();
    let warned = false;

    function savedHeights() {
      try {
        const saved = GM_getValue(SAVED_AS, null);
        if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {};
        return Object.fromEntries(Object.entries(saved).filter(([, height]) => Number.isInteger(height) && height >= 0));
      } catch (e) { return {}; }
    }
    let heights = savedHeights();
    const saveSoon = cableSaveSoon(() => {
      heights = { ...savedHeights(), ...heights };   // another tab may have saved some meanwhile
      try { GM_setValue(SAVED_AS, heights); }
      catch (e) { console.warn('[delve] could not save tape heights', e); }
    });

    async function ask(id, file, tape) {
      try {
        const path = file.split('/').map(encodeURIComponent).join('/');
        const { result } = await getJSON('https://archive.org/metadata/' + encodeURIComponent(id) + '/files/' + path);
        if (!result || result.name !== file) throw new Error('no such file');
        const height = Number(result.height);
        heights[tape] = Number.isInteger(height) && height > 0 ? height : 0;
        saveSoon();
        return heights[tape];
      } catch (e) {
        if (!warned) console.warn('[delve] archive.org file details not loaded; Cable box picture definition icons unavailable for some programs');
        warned = true;
        return 0;
      }
    }
    // The saved height at once, else a promise of it.
    return item => {
      const file = item.file || item.mp4;
      if (!item.id || !file) return 0;
      const tape = item.id + '/' + file;
      if (Object.hasOwn(heights, tape)) return heights[tape];
      if (!asking.has(tape)) asking.set(tape, ask(item.id, file, tape));
      return asking.get(tape);
    };
  }
