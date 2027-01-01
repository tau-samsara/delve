  // ---------------------------------------------------------------------------
  // Update check. About once an hour (shared across tabs) the published version number is read from GitHub. A newer one makes
  // the DELVE button glow and the Delve menu's Update button gold; Update opens the script URL, which Tampermonkey installs,
  // and the page reloads when the viewer comes back to it.
  // The Cable box shows it in its quick menu. 14-cablebox.js returns before this file runs there, so what the Cable box
  // uses stays inside the hoisted function.
  // ---------------------------------------------------------------------------
  function createUpdateCheck(changed) {
    const PUBLISHED_URL = 'https://raw.githubusercontent.com/tau-samsara/delve/main/';
    const SCRIPT_URL = PUBLISHED_URL + 'delve.user.js', VERSION_URL = PUBLISHED_URL + 'version.txt';
    const UPDATE_KEY = 'updateCheck';
    const UPDATE_EVERY_MS = 60 * 60 * 1000;
    const VERSION_RE = /^\d+(\.\d+){0,2}$/;
    const installedVersion = (typeof GM_info === 'object' && GM_info.script && GM_info.script.version) || '';

    function loadUpdateState() {
      const out = { checkedAt: 0, latest: '' };
      try {
        const raw = GM_getValue(UPDATE_KEY, null);
        if (raw && typeof raw === 'object') {
          if (Number.isFinite(raw.checkedAt)) out.checkedAt = raw.checkedAt;
          if (typeof raw.latest === 'string' && VERSION_RE.test(raw.latest)) out.latest = raw.latest;
        }
      } catch (e) { /* none yet */ }
      return out;
    }

    let updateState = loadUpdateState();

    function saveUpdateState() {
      try { GM_setValue(UPDATE_KEY, updateState); }
      catch (e) { console.warn('[delve] could not save update check', e); }
    }

    function isNewerVersion(a, b) {
      const x = a.split('.').map(Number), y = b.split('.').map(Number);
      for (let i = 0; i < 3; i++) {
        const d = (x[i] || 0) - (y[i] || 0);
        if (d) return d > 0;
      }
      return false;
    }

    function isAvailable() {
      return !!updateState.latest && VERSION_RE.test(installedVersion) && isNewerVersion(updateState.latest, installedVersion);
    }

    function fetchPublishedVersion() {
      return new Promise((resolve, reject) => GM_xmlhttpRequest({
        method: 'GET', url: VERSION_URL,
        onload: r => {
          const version = r.status < 300 ? r.responseText.trim() : '';
          if (VERSION_RE.test(version)) resolve(version); else reject(new Error('no version number in response (HTTP ' + r.status + ')'));
        },
        onerror: reject,
      }));
    }

    function check(force) {
      updateState = loadUpdateState();   // another tab may have checked already
      if (force !== true && Date.now() - updateState.checkedAt < UPDATE_EVERY_MS - 60 * 1000) { changed(); return; }
      updateState.checkedAt = Date.now();   // a failed check also waits an hour
      saveUpdateState();
      fetchPublishedVersion()
        .then(v => { updateState.latest = v; saveUpdateState(); })
        .catch(e => console.warn('[delve] could not read the published version; update check unavailable', e))
        .then(changed);
    }

    function start() {
      if (typeof GM_xmlhttpRequest === 'function' && VERSION_RE.test(installedVersion)) {
        check();
        setInterval(check, UPDATE_EVERY_MS);
      } else console.warn('[delve] GM_xmlhttpRequest or script version not available; update check unavailable');
    }

    let isReloadPlanned = false;
    function reloadOnReturn() {
      if (isReloadPlanned) return;
      isReloadPlanned = true;
      let hasLeft = false;
      const leave = () => { hasLeft = true; };
      const comeBack = () => { if (hasLeft) location.reload(); };
      window.addEventListener('blur', leave);
      window.addEventListener('focus', comeBack);
      document.addEventListener('visibilitychange', () => (document.hidden ? leave() : comeBack()));
    }
    return { reloadOnReturn, scriptUrl: SCRIPT_URL, installedVersion, latestVersion: () => updateState.latest, isAvailable, check, start };
  }

  const updateCheck = createUpdateCheck(syncUpdate);

  function syncUpdate() {
    if (updateCheck.isAvailable()) root.setAttribute('data-delve-update', '');
    else root.removeAttribute('data-delve-update');
    syncMenu();
  }

