  // ---------------------------------------------------------------------------
  // Cable box saved settings: reading and saving one setting among Delve's, which the normal site shares,
  // and the hidden channels and volume kept there.
  // 14-cablebox.js returns before this file runs, so it holds hoisted functions only.
  // ---------------------------------------------------------------------------
  function createCableSavedSettings() {
    function hiddenChannelIds() {
      try {
        const raw = GM_getValue('settings', null);
        const saved = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (!saved || saved.hideChannelsOn !== true || !Array.isArray(saved.hiddenChannels)) return [];
        return saved.hiddenChannels.filter(id => typeof id === 'string');
      } catch (e) { return []; }
    }
    function keptKey(name, choices, defaultKey = choices[0].key) {
      try {
        const raw = GM_getValue('settings', null);
        const saved = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (saved && choices.some(choice => choice.key === saved[name])) return saved[name];
      } catch (e) { /* unreadable settings: the default */ }
      return defaultKey;
    }
    function savedSetting(name) {
      try {
        const raw = GM_getValue('settings', null);
        const saved = typeof raw === 'string' ? JSON.parse(raw) : raw;
        return saved && saved[name];
      } catch (e) { return null; }   // unreadable settings: the defaults
    }
    function keepSetting(name, value) {
      try {
        const raw = GM_getValue('settings', null);
        const saved = typeof raw === 'string' ? JSON.parse(raw) : raw;
        GM_setValue('settings', Object.assign(saved && typeof saved === 'object' ? saved : {}, { [name]: value }));
      } catch (e) { console.warn('[delve] could not save the Cable box setting ' + name, e); }
    }
    // The volume Delve remembers for the normal site.
    function keptVolume() {
      try {
        const raw = GM_getValue('settings', null);
        const saved = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (saved && typeof saved.volume === 'number' && saved.volume >= 0 && saved.volume <= 1) return saved.volume;
      } catch (e) { /* unreadable settings: the default */ }
      return 0.5;
    }
    return { hiddenChannelIds, keptKey, savedSetting, keepSetting, keptVolume };
  }
