  // Where the first box of this type ends in the data; 0 when there is none, or a box of a type in `stopAt` comes first.
  function endOfBox(data, wantedType, stopAt = []) {
    const view = new DataView(data);
    let position = 0;
    while (position + 16 <= data.byteLength) {
      const type = String.fromCharCode(...new Uint8Array(data, position + 4, 4));
      const size = view.getUint32(position) === 1 ? Number(view.getBigUint64(position + 8)) : view.getUint32(position);
      if (stopAt.includes(type) || !size) return 0;
      position += size;
      if (type === wantedType) return position;
    }
    return 0;
  }
  // Where the file continues after a media-data box (mdat) that comes before the index (moov); 0 when the index is first.
  const offsetAfterLeadingMdat = data => endOfBox(data, 'mdat', ['moov']);
  const endOfIndex = data => endOfBox(data, 'moov', ['mdat']);

  // Archive.org serves one file from several addresses; this is its id and file name.
  function archiveFileKey(url) {
    const path = /\/(?:download|items)\/(.+)$/.exec(url);
    try { return path ? decodeURIComponent(path[1]) : url; } catch (e) { return url; }
  }
  // The pieces of the file read so far to get its index, and where to read on. `end` is 0 until a piece says how long the index is.
  function newTapeIndex() { return { fileSize: 0, pieces: [], nextOffset: 0, end: 0, isComplete: false }; }
  function nextIndexRange(index, pieceBytes) {
    const start = index.nextOffset, isRest = index.end > start;
    const end = isRest ? index.end : start + pieceBytes;
    return { start, end: (index.fileSize ? Math.min(end, index.fileSize) : end) - 1, isRest };
  }
  function addIndexPiece(index, data, fileSize) {
    const start = data.fileStart, dataEnd = start + data.byteLength;
    const indexLength = index.end > start ? 0 : endOfIndex(data);
    if (indexLength) index.end = start + indexLength;
    index.fileSize = fileSize;
    index.pieces.push(data);
    index.nextOffset = (start === 0 && offsetAfterLeadingMdat(data)) || dataEnd;
    index.isComplete = index.end > 0 && dataEnd >= index.end;
  }
  // The whole file's size from the answer to a range request; 0 when the answer is not a byte range.
  function sizeOfRangedFile(response) {
    const total = /content-range:\s*bytes\s+\d+-\d+\/(\d+)/i.exec(response.responseHeaders);
    return response.status === 206 && total ? parseInt(total[1], 10) : 0;
  }

  // The browser ignores edit lists. A track whose list starts with an empty edit begins late (its audio would run early
  // against the video), so the edit list is removed and the delay applied as a timestamp offset. Returns the delay in seconds.
  function takeStartDelaySec(mp4, track) {
    const trak = mp4.getTrackById(track.id);
    const edits = trak && trak.edts && trak.edts.elst ? trak.edts.elst.entries : null;
    if (!edits || edits.length < 2) return 0;
    const movieTimescale = (mp4.moov && mp4.moov.mvhd && mp4.moov.mvhd.timescale) || 1000;
    let emptySec = 0;
    for (const edit of edits) {
      if (edit.media_time === -1) { emptySec += edit.segment_duration / movieTimescale; continue; }
      const delaySec = emptySec - edit.media_time / track.timescale;
      if (!(delaySec > 0.001)) return 0;
      trak.boxes = trak.boxes.filter(box => box.type !== 'edts');
      return delaySec;
    }
    return 0;
  }

  // MP4Box writes a corrupt init segment when a video entry holds a uuid box, so those boxes are dropped first.
  function dropUuidBoxes(mp4, track) {
    const trak = mp4.getTrackById(track.id);
    const stsd = trak && trak.mdia && trak.mdia.minf && trak.mdia.minf.stbl && trak.mdia.minf.stbl.stsd;
    if (stsd && stsd.entries) stsd.entries.forEach(entry => { if (entry.boxes) entry.boxes = entry.boxes.filter(box => box.type !== 'uuid'); });
  }

  // Audio sync applies only with Audio tweaks on; switching them refetches the running stream at the new offset.
  const appliedSyncMs = () => (settings.audioOn ? settings.syncMs : 0);
  let syncAudioOn = null;
  function resyncOnAudioSwitch() {
    if (syncAudioOn !== null && syncAudioOn !== settings.audioOn && settings.syncMs) resyncAudioStream(0);
    syncAudioOn = settings.audioOn;
  }

  function startAudioStream(video, url) {
    stopAudioStream();
    stopIndexPreload();
    resetLeveler(url);
    forgetLearnedHiss();
    if (monoDetection) monoDetection.sounds = [];
    if (humDetection) humDetection = { spectrumSum: null, ticks: 0 };
    const mediaSource = new MediaSource();
    const objectUrl = URL.createObjectURL(mediaSource);
    const mp4 = MP4Box.createFile();
    const sourceBuffers = {}, queues = {}, trackStartDelaySec = {}, audioTrackIds = [];
    const trackIds = [], trackById = {}, cursor = {}, fedUntilSec = {};   // per track: MP4Box track, next sample to fetch, seconds fetched up to
    const index = tapeIndexes.get(archiveFileKey(url)) || newTapeIndex();
    tapeIndexes.set(archiveFileKey(url), index);
    let fileSize = index.fileSize, flushing = false, syncTimer = 0, ready = false, started = false, stopped = false, request = null, requestId = 0, finishTimer = 0, failedRequests = 0;

    const stop = () => {
      stopped = true;
      requestId++;
      if (request && request.abort) request.abort();
      request = null;
      clearInterval(bufferTimer); clearInterval(finishTimer); clearTimeout(syncTimer);
      video.removeEventListener('seeking', onSeeking);
      video.removeEventListener('loadedmetadata', onMetadata);
      video.removeEventListener('loadeddata', onLoaded);
      video.removeEventListener('error', onVideoError);
      URL.revokeObjectURL(objectUrl);
      audioStreamUrl = '';
      stopAudioStream = () => {}; resyncAudioStream = () => {}; isAudioStreamBusy = () => true;
      syncAudioPanel();   // Hold level is only available with a stream
    };
    const fail = (reason, networkFailure) => {
      if (stopped) return;
      stop();
      if (!networkFailure) tapeIndexes.delete(archiveFileKey(url));
      console.warn('[delve] ' + reason + '; Audio tweaks unavailable for this stream');
      playWithoutSwap(video, url);
    };
    stopAudioStream = stop;
    audioStreamUrl = url;
    syncAudioPanel();

    const appendNext = id => {
      const buffer = sourceBuffers[id], queue = queues[id];
      if (stopped || !buffer || buffer.updating || !queue.length) return;
      try { buffer.appendBuffer(queue[0]); queue.shift(); } catch (e) {
        if (mediaSource.readyState === 'closed') stop();   // the site replaced the source
        else if (e.name === 'QuotaExceededError') setTimeout(() => appendNext(id), STREAM_FULL_RETRY_MS);   // this track is full (its data runs far ahead of the other track's); playing frees room
        else fail('stream append failed (' + e.name + ')');
      }
    };

    const bufferedAheadSec = () => {
      for (let i = 0; i < video.buffered.length; i++) {
        if (video.currentTime >= video.buffered.start(i) && video.currentTime <= video.buffered.end(i)) return video.buffered.end(i) - video.currentTime;
      }
      return 0;
    };

    const finishWhenAppended = () => {
      if (mediaSource.readyState !== 'open' || finishTimer) return;
      finishTimer = setInterval(() => {
        const busy = Object.values(sourceBuffers).some(b => b.updating) || Object.values(queues).some(q => q.length);
        if (busy) return;
        clearInterval(finishTimer);
        if (mediaSource.readyState === 'open') mediaSource.endOfStream();
      }, 100);
    };

    // Chrome pauses a video whose stream fails, and the site would take that for the viewer's pause and not start it again.
    const hidePauseUntilReload = () => {
      const hidePause = event => event.stopImmediatePropagation();
      video.addEventListener('pause', hidePause, true);
      video.addEventListener('emptied', () => video.removeEventListener('pause', hidePause, true), { once: true });
    };
    // Ends the stream with a network error, which the site answers as it does for its own stream: it tries again, changes servers or shows PROGRAM UNAVAILABLE.
    const failLikeSiteStream = reason => {
      stop();
      console.warn('[delve] ' + reason + '; reported to the site as a stream error');
      hidePauseUntilReload();
      mediaSource.endOfStream('network');
    };
    // The Cable box hides the site's message and RETUNE button, so there Delve goes on trying unless the file is missing.
    const shouldTellSite = isFileMissing => {
      const hasPlayedOut = video.readyState < HTMLMediaElement.HAVE_FUTURE_DATA;
      const canEndStream = mediaSource.readyState === 'open' && !Object.values(sourceBuffers).some(buffer => buffer.updating);
      return hasPlayedOut && canEndStream && (isFileMissing || !root.classList.contains('delve-cablebox'));
    };
    const retryChunk = (reason, isFileMissing = false) => {
      index.end = 0;   // the rest of the index is then read in pieces
      failedRequests++;
      const quickRetriesUsed = failedRequests > STREAM_RETRIES;
      if (quickRetriesUsed && !isVideoHooked(video)) { fail(reason, true); return; }   // later the site's own stream would be silent
      if (quickRetriesUsed && shouldTellSite(isFileMissing)) { failLikeSiteStream(reason); return; }
      if (failedRequests === STREAM_RETRIES + 1) console.warn('[delve] ' + reason + '; still trying');
      const timer = setTimeout(() => { request = null; fetchNextChunk(); }, quickRetriesUsed ? STREAM_SLOW_RETRY_DELAY_MS : STREAM_RETRY_DELAY_MS);
      request = { abort: () => clearTimeout(timer) };   // holds off new requests while waiting
    };

    // Given up after 20 s, or with `mayTakeLong` after 20 s without any new data.
    const requestRange = (start, end, onData, mayTakeLong = false) => {
      const id = ++requestId;
      let stallTimer = 0;
      const giveUpWhenStalled = () => {
        clearTimeout(stallTimer);
        if (!mayTakeLong || id !== requestId) return;
        stallTimer = setTimeout(() => {
          if (id !== requestId) return;
          requestId++;
          request.abort();
          request = null;
          retryChunk('stream request timed out');
        }, STREAM_TIMEOUT_MS);
      };
      request = GM_xmlhttpRequest({
        method: 'GET', url, headers: { Range: 'bytes=' + start + '-' + end }, responseType: 'arraybuffer', timeout: mayTakeLong ? 0 : STREAM_TIMEOUT_MS,
        onprogress: giveUpWhenStalled,
        onload: response => {
          clearTimeout(stallTimer);
          if (id !== requestId) return;
          request = null;
          const total = sizeOfRangedFile(response);
          if (!total) { retryChunk('stream request returned HTTP ' + response.status + ' instead of a byte range', [403, 404].includes(response.status)); return; }
          fileSize = total;
          const data = response.response;
          if (!data || !data.byteLength) { retryChunk('stream returned no data'); return; }
          failedRequests = 0;
          data.fileStart = start;
          onData(data);
        },
        onerror: () => { if (id !== requestId) return; request = null; retryChunk('stream request failed'); },
        ontimeout: () => { if (id !== requestId) return; request = null; retryChunk('stream request timed out'); },
      });
      giveUpWhenStalled();
    };

    // Until MP4Box has the index, read the file from the front (or past a leading mdat box to an index at the end).
    // The first piece of the index says how long it is, and the rest is requested at once.
    const fetchIndexChunk = () => {
      if (fileSize && index.nextOffset >= fileSize) { fail('stream index not found'); return; }
      const { start, end, isRest } = nextIndexRange(index, STREAM_CHUNK_BYTES);
      requestRange(start, end, data => {
        addIndexPiece(index, data, fileSize);
        mp4.appendBuffer(data);
        index.isComplete = ready;
        if (!ready) fetchNextChunk(); else setTimeout(fetchIfNeeded, 100);
      }, isRest);
    };
    // The index may have been read ahead, whole or in part.
    const startReading = () => {
      index.pieces.forEach(piece => mp4.appendBuffer(piece));
      if (!ready) fetchNextChunk();
    };

    // MP4Box keeps every chunk it is given (bytes of the other track or skipped by a seek are never "used"), so memory
    // would grow with playing time and seeks. Chunks that end before every track's next unread sample are not needed.
    const dropConsumedChunks = () => {
      const chunks = mp4.stream && mp4.stream.buffers;
      if (!Array.isArray(chunks)) return;
      const unreadFrom = Math.min(...trackIds.map(id => { const sample = trackById[id].samples[trackById[id].nextSample]; return sample ? sample.offset : Infinity; }));
      for (let i = chunks.length - 1; i >= 0; i--) if (chunks[i].fileStart + chunks[i].byteLength <= unreadFrom) chunks.splice(i, 1);
    };

    // After that, each track is fetched from its own position: some files store the audio and video far apart.
    const hasSamplesLeft = id => cursor[id] < trackById[id].samples.length;
    const openTrackIds = () => trackIds.filter(id => hasSamplesLeft(id) && fedUntilSec[id] < video.currentTime + STREAM_BUFFER_AHEAD_SEC);
    const nextOffsetOf = id => trackById[id].samples[cursor[id]].offset;
    // Tracks stored close together share a request, which starts at the earliest byte either still needs.
    const trackToFetch = open => {
      const behind = open.reduce((a, b) => fedUntilSec[a] <= fedUntilSec[b] ? a : b);
      const earliest = trackIds.filter(hasSamplesLeft).reduce((a, b) => nextOffsetOf(a) <= nextOffsetOf(b) ? a : b);
      return nextOffsetOf(behind) - nextOffsetOf(earliest) < STREAM_CHUNK_BYTES ? earliest : behind;
    };
    const fetchTrackChunk = () => {
      const open = openTrackIds();
      if (!open.length) { if (!trackIds.some(hasSamplesLeft)) finishWhenAppended(); return; }
      const id = trackToFetch(open);
      const sample = trackById[id].samples[cursor[id]];
      const start = sample.offset, end = Math.min(fileSize - 1, Math.max(start + STREAM_CHUNK_BYTES, start + sample.size) - 1);
      requestRange(start, end, data => {
        mp4.appendBuffer(data);
        dropConsumedChunks();
        const before = cursor[id];
        trackIds.forEach(trackId => {
          const samples = trackById[trackId].samples;
          while (hasSamplesLeft(trackId) && samples[cursor[trackId]].offset >= start && samples[cursor[trackId]].offset + samples[cursor[trackId]].size <= end + 1) cursor[trackId]++;
          if (trackId === id && cursor[id] === before) cursor[id]++;   // never ask for the same bytes twice
          const last = samples[cursor[trackId] - 1];
          if (last) fedUntilSec[trackId] = Math.max(fedUntilSec[trackId], last.cts / last.timescale + trackOffsetSec(trackId));
        });
        setTimeout(fetchIfNeeded, 100);
      });
    };

    // Start each track's fetching at the sample for the playing position (after a seek, a sync change or the index).
    let fedFromSec = 0;
    const restartAtPlayhead = () => {
      fedFromSec = video.currentTime;
      mp4.seek(Math.max(0, video.currentTime - seekLeadSec()), true);
      trackIds.forEach(id => { cursor[id] = trackById[id].nextSample; fedUntilSec[id] = video.currentTime; });
    };

    const fetchNextChunk = () => {
      if (request || stopped) return;
      if (ready) fetchTrackChunk(); else fetchIndexChunk();
    };
    const fetchFromPlayhead = () => {
      restartAtPlayhead();
      if (!started) { started = true; mp4.start(); }
      fetchNextChunk();
    };
    const fetchIfNeeded = () => { if (started && !flushing && openTrackIds().length) fetchNextChunk(); };
    const bufferTimer = setInterval(fetchIfNeeded, 500);
    isAudioStreamBusy = () => !started || !!request || openTrackIds().length > 0;

    // Where each track sits on the timeline: its own start delay, plus the sync setting for audio.
    const trackOffsetSec = id => (trackStartDelaySec[id] || 0) + (audioTrackIds.includes(id) ? appliedSyncMs() / 1000 : 0);
    const seekLeadSec = () => Math.max(0, ...trackIds.map(trackOffsetSec));

    // A seek just past the buffered end, into data already fetched, needs no restart. A restart keeps the queued
    // segments: MP4Box doesn't make them again after mp4.seek, so dropping them leaves a hole in the video.
    const onTheWay = () => {
      const t = video.currentTime, fedTo = Math.min(...trackIds.map(id => (hasSamplesLeft(id) ? fedUntilSec[id] : Infinity)));
      return t >= fedFromSec && t < fedTo - 0.5;
    };
    const onSeeking = () => {
      if (!ready || flushing || (started && (bufferedAheadSec() > 1 || onTheWay()))) return;
      requestId++;
      if (request && request.abort) request.abort();
      request = null;
      fetchFromPlayhead();
    };
    video.addEventListener('seeking', onSeeking);
    // The site jumps to the live position on loadedmetadata, and onSeeking starts the fetching there. Without a jump it starts here.
    const onMetadata = () => setTimeout(() => { if (ready && !started && !stopped && !flushing && !video.seeking) fetchFromPlayhead(); }, 0);
    video.addEventListener('loadedmetadata', onMetadata);
    const onLoaded = () => ensureAudioGraph(video);   // graph not before: a swapped video that can't play must still fall back to the site's stream
    const onVideoError = () => fail('browser could not play the stream (' + (video.error && video.error.message) + ')');
    video.addEventListener('loadeddata', onLoaded, { once: true });
    video.addEventListener('error', onVideoError);

    mp4.onError = () => fail('stream is not a readable MP4');
    mp4.onSegment = (id, user, buffer, sampleNumber) => {
      queues[id].push(buffer);
      appendNext(id);
      mp4.releaseUsedSamples(id, sampleNumber);
    };
    mp4.onReady = info => {
      const tracks = info.tracks.filter(track => track.type === 'video' || track.type === 'audio');
      const mimeOf = track => (track.type === 'video' ? 'video/mp4' : 'audio/mp4') + '; codecs="' + track.codec + '"';
      const unsupported = tracks.find(track => !MediaSource.isTypeSupported(mimeOf(track)));
      if (unsupported) { fail('stream codec ' + unsupported.codec + ' is not supported'); return; }
      ready = true;
      mediaSource.duration = info.duration / info.timescale;
      tracks.forEach(track => {
        const buffer = mediaSource.addSourceBuffer(mimeOf(track));
        sourceBuffers[track.id] = buffer;
        queues[track.id] = [];
        buffer.addEventListener('updateend', () => appendNext(track.id));
        trackStartDelaySec[track.id] = takeStartDelaySec(mp4, track);
        if (track.type === 'audio') audioTrackIds.push(track.id);
        if (trackOffsetSec(track.id)) buffer.timestampOffset = trackOffsetSec(track.id);
        dropUuidBoxes(mp4, track);
        mp4.setSegmentOptions(track.id, buffer, { nbSamples: 60 });
      });
      mp4.initializeSegmentation().forEach(segment => { queues[segment.id].push(segment.buffer); appendNext(segment.id); });
      tracks.forEach(track => { trackIds.push(track.id); trackById[track.id] = mp4.getTrackById(track.id); });
    };

    // Moving the audio needs everything buffered to be dropped and fetched again from the playing position.
    const clearBuffer = buffer => new Promise(resolve => {
      const clear = () => { buffer.addEventListener('updateend', resolve, { once: true }); try { buffer.remove(0, Infinity); } catch (e) { resolve(); } };
      if (buffer.updating) buffer.addEventListener('updateend', clear, { once: true }); else clear();
    });
    const refetchWithNewSync = async () => {
      flushing = true;
      requestId++;
      if (request && request.abort) request.abort();
      request = null;
      Object.keys(queues).forEach(id => { queues[id] = []; });
      await Promise.all(Object.values(sourceBuffers).map(clearBuffer));
      if (stopped) return;
      audioTrackIds.forEach(id => { sourceBuffers[id].timestampOffset = trackOffsetSec(id); });
      flushing = false;
      fetchFromPlayhead();
    };
    resyncAudioStream = delayMs => {
      clearTimeout(syncTimer);
      if (ready) syncTimer = setTimeout(refetchWithNewSync, delayMs);
    };

    mediaSource.addEventListener('sourceopen', startReading, { once: true });
    video.src = objectUrl;
    startIndexPreload();
  }

  function swapStreamIfNeeded(video) {
    const url = video.src;
    if (!url) { stopAudioStream(); return; }
    if (url.startsWith('blob:')) return;
    if (url === audioSkippedUrl) { if (isVideoHooked(video)) playWithoutSwap(video, url); return; }
    if (!settings.audioOn && !isVideoHooked(video)) return;
    startAudioStream(video, url);
  }

  function restoreSiteStream(video) {
    if (!audioStreamUrl || isVideoHooked(video)) return;
    const url = audioStreamUrl;
    stopAudioStream();
    stopIndexPreload();
    audioSkippedUrl = url;
    video.src = url;
  }

