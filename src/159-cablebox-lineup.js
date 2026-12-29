  // ---------------------------------------------------------------------------
  // Cable box lineup: the site's channel list, asked for again when it does not load, and the requests and
  // time limit the listings, movies and searches also use.
  // 14-cablebox.js returns before this file runs, so it holds hoisted functions only.
  // ---------------------------------------------------------------------------
  function cableGetJSON(url) {
    return fetch(url)
      .then(response => { if (!response.ok) throw new Error('HTTP ' + response.status); return response.json(); })
      .catch(err => {
        if (typeof GM_xmlhttpRequest !== 'function') throw err;
        return new Promise((resolve, reject) => GM_xmlhttpRequest({
          method: 'GET', url, responseType: 'json',
          onload: r => {
            if (r.status >= 300) return reject(new Error('HTTP ' + r.status));
            try { resolve(typeof r.response === 'string' ? JSON.parse(r.response) : r.response); }
            catch (e) { reject(e); }
          },
          onerror: reject,
        }));
      });
  }
  async function loadCableLineup() {
    const LINEUP_URL = 'https://data.spelunkr.tv/lineup.json';
    const LINEUP_WAIT_MS = 20000;
    const LINEUP_RETRY_DELAYS_MS = [2000, 5000, 15000, 30000, 60000];
    for (let failures = 0; ; failures++) {
      try {
        const lineup = await cableWithinTime(cableGetJSON(LINEUP_URL), LINEUP_WAIT_MS);
        if (!lineup || !Array.isArray(lineup.channels)) throw new Error('no channels');
        return lineup;
      } catch (err) {
        if (failures === LINEUP_RETRY_DELAYS_MS.length) throw err;
        await new Promise(resolve => setTimeout(resolve, LINEUP_RETRY_DELAYS_MS[failures]));
      }
    }
  }
  function cableWithinTime(promise, ms) {
    let timer = 0;
    const timeLimit = new Promise((resolve, reject) => { timer = setTimeout(() => reject(new Error('no answer in time')), ms); });
    return Promise.race([promise, timeLimit]).finally(() => clearTimeout(timer));
  }
