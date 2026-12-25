  // ---------------------------------------------------------------------------
  // Cable box Last Channel: a key that goes back to the channel on before this one; pressed again, it returns.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function createCableLastChannel({ visibleChannels, currentChannelId }) {
    const LAST_CHANNEL_KEY = 'delve-cablebox-last-channel';   // sessionStorage: kept through a reload, for this tab only
    let lastId = '';
    try { lastId = sessionStorage.getItem(LAST_CHANNEL_KEY) || ''; } catch (e) { /* storage blocked: known until a reload */ }

    // Called just before a channel change.
    function remember() {
      lastId = currentChannelId();
      try { sessionStorage.setItem(LAST_CHANNEL_KEY, lastId); } catch (e) { /* storage blocked */ }
    }
    const channel = () => visibleChannels().find(({ id }) => id === lastId && id !== currentChannelId()) || null;
    return { remember, channel };
  }
