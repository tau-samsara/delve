  // ---------------------------------------------------------------------------
  // Cable box Banner Time and Mini-Guide Time (Cable Box Setup): how long the channel banner and the mini-guide stay up.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function cableScreenTimes(secondsChoices) {
    return [...secondsChoices.map(seconds => ({ key: seconds, name: seconds + ' Seconds' })), { key: 'untilClosed', name: 'Until Closed' }];
  }
  function cableBannerTimes() { return cableScreenTimes([3, 5, 10, 15]); }
  function cableDefaultBannerTime() { return 5; }
  function cableMiniGuideTimes() { return cableScreenTimes([5, 10, 15, 30]); }
  function cableDefaultMiniGuideTime() { return 10; }

  function createCableScreenTimes({ keptKey, keepSetting }) {
    const bannerTimes = cableBannerTimes(), miniGuideTimes = cableMiniGuideTimes();
    let bannerTime = keptKey('cableBoxBannerTime', bannerTimes, cableDefaultBannerTime());
    let miniGuideTime = keptKey('cableBoxMiniGuideTime', miniGuideTimes, cableDefaultMiniGuideTime());
    const inMs = time => (time === 'untilClosed' ? Infinity : time * 1000);
    return {
      bannerMs: () => inMs(bannerTime),
      miniGuideMs: () => inMs(miniGuideTime),
      settings: [
        { name: 'Banner Time', about: 'Choose how long the channel banner stays up.', choices: bannerTimes.map(time => time.name),
          get chosen() { return bannerTimes.findIndex(time => time.key === bannerTime); },
          change: index => { bannerTime = bannerTimes[index].key; keepSetting('cableBoxBannerTime', bannerTime); } },
        { name: 'Mini-Guide Time', about: 'Choose how long the mini-guide stays open.', choices: miniGuideTimes.map(time => time.name),
          get chosen() { return miniGuideTimes.findIndex(time => time.key === miniGuideTime); },
          change: index => { miniGuideTime = miniGuideTimes[index].key; keepSetting('cableBoxMiniGuideTime', miniGuideTime); } },
      ],
    };
  }
