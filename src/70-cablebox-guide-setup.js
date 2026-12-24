  // ---------------------------------------------------------------------------
  // Cable box Guide Setup (a page of the Setup menu): cell height, grouped marathons and breaks, for the guide and mini-guide.
  // 03-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function cableCellHeights() {
    return [{ key: 'double', name: 'Double' }, { key: 'single', name: 'Single' }];
  }
  function createCableGuideSetup({ keptKey, keepSetting }) {
    const heights = cableCellHeights();
    const offOrOn = [{ key: false, name: 'Off' }, { key: true, name: 'On' }];
    const kept = {
      cableBoxCellHeight: keptKey('cableBoxCellHeight', heights),
      cableBoxGroupMarathons: keptKey('cableBoxGroupMarathons', offOrOn, true),
      cableBoxShowBreaks: keptKey('cableBoxShowBreaks', offOrOn),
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
      isSingleHeight: () => kept.cableBoxCellHeight === 'single',
      groupsMarathons: () => kept.cableBoxGroupMarathons,
      showsBreaks: () => kept.cableBoxShowBreaks,
      settings: [
        setting('Cell Height', 'Single height shows twice as many channels.', 'cableBoxCellHeight', heights),
        setting('Group Marathons', 'Show a marathon as one listing instead of its programs.', 'cableBoxGroupMarathons', offOrOn),
        setting('Show Breaks', 'Show the breaks between programs as gaps.', 'cableBoxShowBreaks', offOrOn),
      ],
    };
  }
