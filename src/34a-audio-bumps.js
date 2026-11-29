  // ---------------------------------------------------------------------------
  // Audio tweaks on bumps. The page plays bumps and up-next stings in hidden <audio> elements, at your volume x 0.3.
  // With Audio tweaks on, those elements feed the same Web Audio graph as the video, so every AUDIO setting reaches them.
  // The files come from another host (audio.spelunkr.tv), and Web Audio plays silence from cross-origin audio unless it was
  // loaded with CORS. So each element is reloaded once with crossOrigin set, and routed when its metadata is in; if that load
  // fails, the flag is dropped and the bump plays as the site made it.
  // An element's source can't be undone: once routed, a bump stays in the graph until reload (it passes unchanged with
  // Audio tweaks off). Elements the page already routed (iOS) can't be routed twice and are left alone.
  // ---------------------------------------------------------------------------
  const BUMP_AUDIO_PATH = '/bumps/';
  const BUMP_VOLUME_FACTOR = 0.3;
  const routedBumps = new Map();   // <audio> -> its MediaElementSource
  const bumpCorsRefused = new WeakSet();
  let warnedBumpMixer = false;

  const isBumpAudio = element => element instanceof HTMLAudioElement && !!element.src
    && new URL(element.src, location.href).pathname.includes(BUMP_AUDIO_PATH);
  const isSameOriginAudio = element => new URL(element.src, location.href).origin === location.origin;

  // A new load starts from zero and paused, so the start position and play are put back.
  function reloadBumpAudio(element, change) {
    const startAt = element.currentTime, wasPlaying = !element.paused;
    change();
    element.load();
    element.currentTime = startAt;
    if (wasPlaying) element.play().catch(() => {});
  }

  function requestBumpCors(element) {
    if (!(settings.audioOn || audioGraph) || !isBumpAudio(element) || element.dataset.level === 'mixer') return;
    if (isSameOriginAudio(element) || element.crossOrigin === 'anonymous' || bumpCorsRefused.has(element)) return;
    reloadBumpAudio(element, () => { element.crossOrigin = 'anonymous'; });
  }

  function dropBumpCors(element) {
    if (!isBumpAudio(element) || element.crossOrigin !== 'anonymous' || routedBumps.has(element) || isSameOriginAudio(element)) return;
    bumpCorsRefused.add(element);
    reloadBumpAudio(element, () => element.removeAttribute('crossorigin'));
  }

  function routeBumpAudio(element) {
    if (!audioGraph || routedBumps.has(element) || !isBumpAudio(element) || element.readyState < 1) return;
    if (element.dataset.level === 'mixer') {
      if (!warnedBumpMixer) console.warn('[delve] bump audio already routed by the page; Audio tweaks on bumps unavailable');
      warnedBumpMixer = true;
      return;
    }
    if (!isSameOriginAudio(element) && element.crossOrigin !== 'anonymous') return;
    const source = audioGraph.context.createMediaElementSource(element);
    routedBumps.set(element, source);
    connectAudioSource(source, audioGraph.route);
    if (audioGraph.context.state === 'suspended') audioGraph.context.resume();
  }

  function routeBumpAudioElements() {
    document.querySelectorAll('audio').forEach(routeBumpAudio);
  }

  function playingBumpAudio() {
    for (const element of routedBumps.keys()) if (!element.paused && !element.ended && !element.muted) return element;
    return null;
  }

  document.addEventListener('loadstart', event => requestBumpCors(event.target), true);
  document.addEventListener('error', event => dropBumpCors(event.target), true);
  ['loadedmetadata', 'play'].forEach(type => document.addEventListener(type, event => routeBumpAudio(event.target), true));
