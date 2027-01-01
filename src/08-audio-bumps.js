  // ---------------------------------------------------------------------------
  // Audio tweaks on the page's <audio> elements: bumps and up-next stings (at your volume x 0.3), and channel sound such as
  // music and the projector hum. With Audio tweaks on, they feed the same Web Audio graph as the video, so every AUDIO
  // setting reaches them. Only bumps count for leveling; the other elements are routed but not measured.
  // The files come from another host (audio.spelunkr.tv), and Web Audio plays silence from cross-origin audio unless it was
  // loaded with CORS. So each element is reloaded once with crossOrigin set, and routed when its metadata is in; if that load
  // fails, the flag is dropped and the bump plays as the site made it.
  // An element's source can't be undone: once routed, a bump stays in the graph until reload (it passes unchanged with
  // Audio tweaks off). Elements the page already routed (iOS) can't be routed twice and are left alone.
  // Music from archive.org (channel overlay music, some bump tracks) refuses CORS, and the page treats the failed load as a
  // bad track. So it is fetched whole through GM_xmlhttpRequest instead and swapped in as a same-origin blob: URL, keeping
  // its position; until the copy is in, it plays as the site made it (silent if the element is already routed).
  // ---------------------------------------------------------------------------
  const BUMP_AUDIO_PATH = '/bumps/';
  const BUMP_VOLUME_FACTOR = 0.3;
  const routedBumps = new Map();   // <audio> on the page -> its MediaElementSource
  const bumpSources = new WeakMap();   // the same for every one ever routed, in case the page puts it back
  const bumpCorsRefused = new WeakSet();
  let warnedBumpMixer = false;

  const isBumpAudio = element => element instanceof HTMLAudioElement && !!element.src
    && new URL(element.src, location.href).pathname.includes(BUMP_AUDIO_PATH);
  const isPageAudio = element => element instanceof HTMLAudioElement && !!element.src;
  const isSameOriginAudio = element => new URL(element.src, location.href).origin === location.origin;
  const isArchiveAudio = element => /(^|\.)archive\.org$/.test(new URL(element.src, location.href).hostname);
  const ARCHIVE_AUDIO_CACHE_SIZE = 4;
  const ARCHIVE_AUDIO_REVOKE_DELAY_MS = 60000;   // an evicted copy may still be playing
  const archiveAudioCopies = new Map();   // archive.org URL -> Promise of a blob: URL

  function fetchArchiveAudio(url) {
    if (!archiveAudioCopies.has(url)) {
      archiveAudioCopies.set(url, new Promise((resolve, reject) => GM_xmlhttpRequest({
        method: 'GET', url, responseType: 'arraybuffer',
        onload: response => (response.status >= 200 && response.status < 300 && response.response
          ? resolve(URL.createObjectURL(new Blob([response.response]))) : reject(new Error('HTTP ' + response.status))),
        onerror: () => reject(new Error('request failed')),
      })));
      if (archiveAudioCopies.size > ARCHIVE_AUDIO_CACHE_SIZE) {
        const [oldestUrl, oldestCopy] = archiveAudioCopies.entries().next().value;
        archiveAudioCopies.delete(oldestUrl);
        oldestCopy.then(copy => setTimeout(() => URL.revokeObjectURL(copy), ARCHIVE_AUDIO_REVOKE_DELAY_MS), () => {});
      }
    }
    return archiveAudioCopies.get(url);
  }

  function swapArchiveAudio(element) {
    const url = element.src;
    fetchArchiveAudio(url).then(copy => {
      if (element.src === url) reloadBumpAudio(element, () => { element.src = copy; });
    }, error => {
      archiveAudioCopies.delete(url);
      console.warn('[delve] archive.org music could not be fetched (' + error.message + '); Audio tweaks unavailable for it');
    });
  }

  // A new load starts from zero and paused, so the start position and play are put back.
  function reloadBumpAudio(element, change) {
    const startAt = element.currentTime, wasPlaying = !element.paused;
    change();
    element.load();
    element.currentTime = startAt;
    if (wasPlaying) element.play().catch(() => {});
  }

  function requestBumpCors(element) {
    if (!(settings.audioOn || audioGraph) || !isPageAudio(element) || element.dataset.level === 'mixer') return;
    if (isArchiveAudio(element)) { swapArchiveAudio(element); return; }
    if (isSameOriginAudio(element) || element.crossOrigin === 'anonymous' || bumpCorsRefused.has(element)) return;
    reloadBumpAudio(element, () => { element.crossOrigin = 'anonymous'; });
  }

  function dropBumpCors(element) {
    if (!isPageAudio(element) || element.crossOrigin !== 'anonymous' || bumpSources.has(element) || isSameOriginAudio(element)) return;
    bumpCorsRefused.add(element);
    reloadBumpAudio(element, () => element.removeAttribute('crossorigin'));
  }

  function forgetRemovedBumps() {
    for (const element of routedBumps.keys()) if (!element.isConnected && element.paused) routedBumps.delete(element);
  }

  function routeBumpAudio(element) {
    if (!audioGraph || routedBumps.has(element) || !isPageAudio(element) || element.readyState < 1) return;
    if (element.dataset.level === 'mixer') {
      if (!warnedBumpMixer) console.warn('[delve] bump audio already routed by the page; Audio tweaks on bumps unavailable');
      warnedBumpMixer = true;
      return;
    }
    if (!isSameOriginAudio(element) && element.crossOrigin !== 'anonymous') return;
    forgetRemovedBumps();
    const known = bumpSources.get(element), source = known || audioGraph.context.createMediaElementSource(element);
    if (known) known.disconnect();   // its route may be an old one
    bumpSources.set(element, source);
    routedBumps.set(element, source);
    connectAudioSource(source, audioGraph.route);
    if (audioGraph.context.state === 'suspended') audioGraph.context.resume();
  }

  function routeBumpAudioElements() {
    document.querySelectorAll('audio').forEach(routeBumpAudio);
  }

  function playingBumpAudio() {
    for (const element of routedBumps.keys()) if (isBumpAudio(element) && !element.paused && !element.ended && !element.muted) return element;
    return null;
  }

  document.addEventListener('loadstart', event => requestBumpCors(event.target), true);
  document.addEventListener('error', event => dropBumpCors(event.target), true);
  ['loadedmetadata', 'play'].forEach(type => document.addEventListener(type, event => routeBumpAudio(event.target), true));
