  // ---------------------------------------------------------------------------
  // Cable box Guide Setup (a page of the Setup menu): cell heights, grouped marathons, breaks, channel order and series titles, for the guide and mini-guide.
  // The page's first settings come from the files of what they change (14-cablebox.js puts them together).
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function cableCellHeights() {
    return [{ key: 'double', name: 'Double' }, { key: 'single', name: 'Single' }];
  }
  function createCableGuideSetup({ keptKey, keepSetting, comparisonBy, messageIndicator }) {
    const heights = cableCellHeights();
    const offOrOn = [{ key: false, name: 'Off' }, { key: true, name: 'On' }];
    const kept = {
      cableBoxGridCellHeight: keptKey('cableBoxGridCellHeight', heights),
      cableBoxMiniGuideCellHeight: keptKey('cableBoxMiniGuideCellHeight', heights),
      cableBoxGroupMarathons: keptKey('cableBoxGroupMarathons', offOrOn, true),
      cableBoxShowBreaks: keptKey('cableBoxShowBreaks', offOrOn),
      cableBoxChannelSort: keptKey('cableBoxChannelSort', cableChannelSorts()),
      cableBoxSeriesTitles: keptKey('cableBoxSeriesTitles', offOrOn),
    };
    const setting = (name, about, savedAs, values) => ({
      name, about, choices: values.map(value => value.name),
      get chosen() { return values.findIndex(value => value.key === kept[savedAs]); },
      change: index => {
        kept[savedAs] = values[index].key;
        keepSetting(savedAs, kept[savedAs]);
      },
    });
    return {
      isGridSingleHeight: () => kept.cableBoxGridCellHeight === 'single',
      isMiniGuideSingleHeight: () => kept.cableBoxMiniGuideCellHeight === 'single',
      groupsMarathons: () => kept.cableBoxGroupMarathons,
      showsBreaks: () => kept.cableBoxShowBreaks,
      usesSeriesTitles: () => kept.cableBoxSeriesTitles,
      channelComparison: () => comparisonBy(kept.cableBoxChannelSort),
      settings: [
        setting('Grid Cell Height', 'Single height shows twice as many channels.', 'cableBoxGridCellHeight', heights),
        setting('Mini-Guide Cell Height', 'Single height shows three channels instead of two.', 'cableBoxMiniGuideCellHeight', heights),
        messageIndicator,
        setting('Group Marathons', 'Show a marathon as one listing instead of its programs.', 'cableBoxGroupMarathons', offOrOn),
        setting('Show Breaks', 'Show the breaks between programs as gaps.', 'cableBoxShowBreaks', offOrOn),
        setting('Sort Channels', 'Choose the order of the channels in the guide.', 'cableBoxChannelSort', cableChannelSorts()),
        setting('Series Titles', 'Show the series as the title and the episode in the description.', 'cableBoxSeriesTitles', offOrOn),
      ],
    };
  }
