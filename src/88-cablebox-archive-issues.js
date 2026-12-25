  // ---------------------------------------------------------------------------
  // Cable box archive issues: which tapes' Internet Archive servers are offline, from the site's own list in live.json.
  // It names a tape by the first 8 letters of the SHA-256 of its key.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function createCableArchiveIssues(getJSON, dataBase, changed) {
    const REFRESH_MS = 5 * 60 * 1000;
    const CODE_BYTES = 4;
    let offlineCodes = new Set(), askedAt = 0, warned = false;
    const codeByKey = new Map();   // null while it is worked out

    function warnOnce(reason) {
      if (!warned) console.warn('[delve] ' + reason + '; Cable box archive issues unavailable');
      warned = true;
    }
    function refresh() {
      if (askedAt && Date.now() - askedAt < REFRESH_MS) return;
      askedAt = Date.now();
      getJSON(dataBase + 'live.json').then(live => {
        if (!live || !Array.isArray(live.troubled)) throw new Error('no list');
        offlineCodes = new Set(live.troubled);
        changed();
      }).catch(() => warnOnce('data.spelunkr.tv live.json list of offline tapes not loaded'));
    }
    async function findCode(key) {
      codeByKey.set(key, null);
      try {
        const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)));
        codeByKey.set(key, [...hash.slice(0, CODE_BYTES)].map(byte => byte.toString(16).padStart(2, '0')).join(''));
        if (offlineCodes.has(codeByKey.get(key))) changed();
      } catch (e) { warnOnce('SHA-256 not available'); }
    }

    // item is a line-up's program: { id, file }.
    return function isOffline(item) {
      refresh();
      if (!item.id || !offlineCodes.size) return false;
      const key = cableTapeKey(item);
      if (!codeByKey.has(key)) findCode(key);
      return offlineCodes.has(codeByKey.get(key));
    };
  }
