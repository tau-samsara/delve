  // ---------------------------------------------------------------------------
  // Cable box saved settings: reading and saving one setting among Delve's, which the normal site shares,
  // and the hidden channels and volume kept there.
  // 14-cablebox.js returns before this file runs, so it holds hoisted functions only.
  // ---------------------------------------------------------------------------
  // Calls close together save once, a second after the first or when the page closes.
  function cableSaveSoon(save) {
    const GAP_MS = 1000;
    let timer = 0;
    function saveNow() {
      clearTimeout(timer);
      timer = 0;
      save();
    }
    window.addEventListener('pagehide', () => { if (timer) saveNow(); });
    return () => { timer = timer || setTimeout(saveNow, GAP_MS); };
  }
  function createCableSavedSettings() {
    const hearsChanges = typeof GM_addValueChangeListener === 'function';
    let inMemory = null;   // null: read again
    if (hearsChanges) GM_addValueChangeListener('settings', () => { inMemory = null; });   // also saved by other tabs

    function readSaved() {
      const raw = GM_getValue('settings', null);
      const saved = typeof raw === 'string' ? JSON.parse(raw) : raw;
      return saved && typeof saved === 'object' ? saved : {};
    }
    function savedSettings() {
      if (inMemory && hearsChanges) return inMemory;
      try { inMemory = readSaved(); }
      catch (e) { inMemory = {}; }   // unreadable settings: the defaults
      return inMemory;
    }
    function hiddenChannelIds() {
      const { hideChannelsOn, hiddenChannels } = savedSettings();
      return hideChannelsOn === true && Array.isArray(hiddenChannels) ? hiddenChannels.filter(id => typeof id === 'string') : [];
    }
    function keptKey(name, choices, defaultKey = choices[0].key) {
      const key = savedSettings()[name];
      return choices.some(choice => choice.key === key) ? key : defaultKey;
    }
    // Always read again: callers may change the lists they get.
    function savedSetting(name) {
      try { return readSaved()[name]; }
      catch (e) { return undefined; }   // unreadable settings: the defaults
    }
    function keepSetting(name, value) {
      try {
        GM_setValue('settings', Object.assign(readSaved(), { [name]: value }));   // read again: another tab may have just saved
        inMemory = null;
      } catch (e) { console.warn('[delve] could not save the Cable box setting ' + name, e); }
    }
    // The volume Delve remembers for the normal site.
    function keptVolume() {
      const { volume } = savedSettings();
      return typeof volume === 'number' && volume >= 0 && volume <= 1 ? volume : 0.5;
    }
    return { hiddenChannelIds, keptKey, savedSetting, keepSetting, keptVolume };
  }
