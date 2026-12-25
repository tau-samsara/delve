  // ---------------------------------------------------------------------------
  // Cable box Startup Channel (a line in Cable Box Setup): the channel /?cablebox opens on, the site's last one unless chosen.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function createCableStartupChannel({ savedSetting, keepSetting, hiddenChannelIds, visibleChannels }) {
    const LAST_CHANNEL = '';
    const saved = savedSetting('cableBoxStartupChannel');
    let chosenId = typeof saved === 'string' ? saved : LAST_CHANNEL;
    return {
      // '' for the last channel, also when the chosen one is hidden.
      id: () => (hiddenChannelIds().includes(chosenId) ? LAST_CHANNEL : chosenId),
      settings: [{
        name: 'Startup Channel', about: 'Choose the channel your cable box opens on.', repeats: true,
        get choices() { return ['Last Channel', ...visibleChannels().map(channel => cableChannelNumber(channel) + ' ' + channel.name)]; },
        get chosen() { return visibleChannels().findIndex(channel => channel.id === chosenId) + 1; },
        change: index => {
          chosenId = index ? visibleChannels()[index - 1].id : LAST_CHANNEL;
          keepSetting('cableBoxStartupChannel', chosenId);
        },
      }],
    };
  }
