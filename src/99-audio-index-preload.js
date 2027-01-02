  // ---------------------------------------------------------------------------
  // Audio: reading ahead. While a tape plays with enough loaded, the indexes of the tapes on the channels before and after it
  // are read, one at a time, so a change to one of them starts sooner. Preload favorites adds the favorite channels' tapes.
  // 14-cablebox.js returns before this file runs, so nothing here may sit outside a function.
  // ---------------------------------------------------------------------------
  function startIndexPreload() {
    const CHECK_MS = 2000;
    if (!indexPreload.timer) indexPreload.timer = setInterval(preloadNextIndex, CHECK_MS);
  }
  function stopIndexPreload() {
    clearInterval(indexPreload.timer);
    indexPreload.timer = 0;
    const request = indexPreload.request;
    indexPreload.request = null;
    if (request && request.abort) request.abort();
  }

  function preloadNextIndex() {
    const RETRY_MS = 60 * 1000;
    if (!audioStreamUrl) return;
    updateTapesToPreload();
    if (isAudioStreamBusy() || indexPreload.request) return;
    const failedLately = url => Date.now() - (indexPreload.failedAt.get(url) || 0) < RETRY_MS;
    const isRead = url => !!(tapeIndexes.get(archiveFileKey(url)) || {}).isComplete;
    const next = indexPreload.urls.find(url => !isRead(url) && !failedLately(url));
    if (next) preloadIndex(next);
  }

  // Asked again when the channel or the favorites change, and as programs end.
  function updateTapesToPreload() {
    const MIN_WAIT_MS = 60 * 1000;
    let channel = location.pathname.split('/')[1];
    try { channel = channel || localStorage.getItem('spelunkr-last-channel') || ''; } catch (e) { /* storage blocked: favorites only */ }
    const wanted = { channel, favorites: settings.audioOn && settings.preloadFavorites ? siteFavorites() : [], hidden: settings.hideChannelsOn ? settings.hiddenChannels : [] };
    const askedFor = JSON.stringify(wanted), isNew = askedFor !== indexPreload.askedFor;
    if (!isNew && Date.now() < indexPreload.askAgainAt) return;
    Object.assign(indexPreload, { askedFor, askAgainAt: Date.now() + MIN_WAIT_MS }, isNew ? { urls: [] } : {});
    createCableSiteListings().readNearbyTapes(wanted).then(tapes => {
      if (askedFor !== indexPreload.askedFor) return;
      if (tapes.length) indexPreload.askAgainAt = Math.max(indexPreload.askAgainAt, Math.min(...tapes.map(({ end }) => end)));
      indexPreload.urls = tapes.filter(({ id, file }) => id && file).map(({ id, file }) => 'https://archive.org/download/' + id + '/' + encodeURIComponent(file));
    }).catch(err => {
      if (askedFor === indexPreload.askedFor) indexPreload.urls = [];
      if (!indexPreload.warned) console.warn('[delve] site schedule functions not usable (' + err.message + '); Audio tweaks can\'t load nearby and favorite channels ahead');
      indexPreload.warned = true;
    }).finally(dropUnwantedIndexes);
  }
  function dropUnwantedIndexes() {
    const keptKeys = [audioStreamUrl, ...indexPreload.urls].map(archiveFileKey);
    [...tapeIndexes.keys()].filter(key => !keptKeys.includes(key)).forEach(key => tapeIndexes.delete(key));
  }

  function preloadIndex(url) {
    const FIRST_PIECE_BYTES = 64 * 1024, TIMEOUT_MS = 5 * 60 * 1000;
    const key = archiveFileKey(url), index = tapeIndexes.get(key) || newTapeIndex();
    tapeIndexes.set(key, index);
    const { start, end } = nextIndexRange(index, FIRST_PIECE_BYTES);
    const giveUp = () => {
      if (indexPreload.request !== request) return;
      indexPreload.request = null;
      indexPreload.failedAt.set(url, Date.now());
      tapeIndexes.delete(key);
    };
    const request = GM_xmlhttpRequest({
      method: 'GET', url, headers: { Range: 'bytes=' + start + '-' + end }, responseType: 'arraybuffer', timeout: TIMEOUT_MS,
      onload: response => {
        if (indexPreload.request !== request) return;
        const fileSize = sizeOfRangedFile(response), data = response.response;
        if (!fileSize || !data || !data.byteLength) { giveUp(); return; }
        data.fileStart = start;
        addIndexPiece(index, data, fileSize);
        const isLost = !index.end && index.nextOffset === start + data.byteLength;   // the piece doesn't say where the index is
        if (isLost) { giveUp(); return; }
        indexPreload.request = null;
        if (!index.isComplete) preloadIndex(url);
      },
      onerror: giveUp, ontimeout: giveUp,
    });
    indexPreload.request = request;
  }

