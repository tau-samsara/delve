  // ---------------------------------------------------------------------------
  // Audio: volume boost. The streams come from archive.org without CORS headers, so Web Audio would play silence from them.
  // With the feature on, each stream is fetched through GM_xmlhttpRequest, cut into fragments by MP4Box and fed to the
  // video through MediaSource (a blob: source Web Audio may read). A video's Web Audio source can't be undone, so once the
  // first stream has been swapped every later one is too, until the page reloads.
  // ---------------------------------------------------------------------------
  const AUDIO_CSS = `
.delve-audio-panel[hidden] { display: none; }
.delve-audio-ctl .delve-audio-panel { width: 300px; max-width: calc(100vw - 40px); left: 0; right: auto; transform: none; }
@media (max-width: 480px) { :root .delve-audio-ctl .delve-audio-panel { position: fixed; z-index: 1000; left: 50% !important; right: auto; top: 50%; bottom: auto; transform: translate(-50%, -50%) !important; max-height: calc(100vh - 40px); overflow-y: auto; } }
.delve-audio-panel .delve-seg { gap: 4px; }
:root .delve-audio-panel .delve-seg button { padding-left: 2px; padding-right: 2px; letter-spacing: 0; font-size: 16px; }
:root .delve-audio-panel .delve-seg :is([data-sound-effect], [data-digital-compression], [data-reverb]) { flex: 1 1 auto; white-space: nowrap; }
.delve-audio-panel .cc-panel-head { display: flex; justify-content: space-between; text-align: left; }
:root .delve-audio-panel .delve-slider.player-volume-slider { display: block; flex: none; width: 100%; max-width: none; margin: 6px 0 0; box-sizing: border-box; }
.delve-audio-panel [data-audio-section] > .cc-panel-head:not(:first-child) { margin-top: 12px; }
.delve-audio-panel .delve-eq-bands { display: flex; justify-content: space-between; gap: 4px; margin-top: 10px; }
.delve-audio-panel .delve-eq-band { display: flex; flex: 1; flex-direction: column; align-items: center; gap: 6px; }
.delve-audio-panel .delve-eq-track { position: relative; width: 24px; height: 120px; }
:root .delve-audio-panel .delve-eq-track .delve-slider.player-volume-slider { position: absolute; left: 50%; top: 50%; width: 120px; margin: 0; transform: translate(-50%, -50%) rotate(-90deg); }
.delve-audio-panel .delve-eq-name { text-align: center; line-height: 1.2; white-space: nowrap; }
.delve-audio-panel .delve-eq-name small { display: block; font-size: 9px; opacity: .7; }
.delve-audio-panel .cc-panel-head + .delve-seg { margin-top: 4px; }
.delve-audio-panel .delve-audio-tabs { margin: 0 0 8px; }
.delve-audio-panel .delve-audio-tabs button { flex: 1; }
.delve-audio-panel .popup-toggle-btn:disabled { opacity: .5; cursor: default; }
.delve-audio-panel .delve-group-head { margin: 12px 0 6px; font-size: 12px; }
.delve-audio-panel .delve-eq-preset-name { margin-left: auto; padding-right: 6px; color: var(--text, #fff); letter-spacing: 0; text-transform: none; }
`;
  const STREAM_CHUNK_BYTES = 2 * 1024 * 1024;
  const STREAM_BUFFER_AHEAD_SEC = 60;
  const STREAM_RETRIES = 2;            // quick retries of a failed request, then slow ones (or the site's own stream, while the video is not hooked)
  const STREAM_RETRY_DELAY_MS = 800, STREAM_SLOW_RETRY_DELAY_MS = 3000;
  const STREAM_TIMEOUT_MS = 20000;
  const STREAM_FULL_RETRY_MS = 1000;   // wait before appending again to a full buffer
  let audioGraph = null;          // { context, gain }
  let audioStreamUrl = '';        // the archive.org URL being fed through MediaSource, '' when none
  let audioSkippedUrl = '';       // a stream that failed to swap; the site's own playback is restored for it
  let videoRebuild = 'idle';      // 'running' while the site makes a new video element, 'unavailable' once it kept the old one
  let stopAudioStream = () => {};
  let resyncAudioStream = () => {};   // re-applies the audio sync setting to the running stream
  let isAudioStreamBusy = () => true;   // false once enough of the running stream is loaded ahead
  const tapeIndexes = new Map();   // archiveFileKey() -> what has been read of its index, see newTapeIndex(): the running tape's and those read ahead
  const indexPreload = { timer: 0, request: null, urls: [], askedFor: '', askAgainAt: 0, failedAt: new Map(), warned: false };
  const audioWatchedVideos = new WeakSet();
  let cableAudioChanged = () => {};   // the Cable box's Audio Setup page, in place of the AUDIO panel

  const HISS_SHELF_HZ = 6000, HISS_CUT_DB = -6;   // Light
  const HISS_CUTOFF_HZ = 4800, HISS_CUTOFF_Q_DB = [-5.85, -4.42, -0.91, 8.17];   // Strong: four filters making one steep (48 dB per octave) cut

