  // A hooked video plays through the audio graph for good, and is silent with the site's own stream.
  const isVideoHooked = video => !!audioGraph && audioGraph.video === video;

  // The site made a new video element, so the graph takes its sound from that one.
  function hookNewVideo(video) {
    audioGraph.source.disconnect();
    audioGraph.video = video;
    audioGraph.source = audioGraph.context.createMediaElementSource(video);
    connectAudioSource(audioGraph.source, audioGraph.route);
    video.addEventListener('play', audioGraph.resume);
  }

  function ensureAudioGraph(video) {
    if (isVideoHooked(video)) return;
    if (audioGraph) { hookNewVideo(video); return; }
    const context = new AudioContext();
    const gain = context.createGain();
    const monoBus = context.createGain();   // one channel in, played in both ears
    monoBus.channelCount = 1; monoBus.channelCountMode = 'explicit';
    monoBus.connect(gain);
    // Leveling: the boost's output goes through levelGain, a limiter and a fade-in; a loudness meter listens to the source.
    const levelGain = context.createGain(), fade = context.createGain();
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -2; limiter.knee.value = 0; limiter.ratio.value = 20; limiter.attack.value = 0.003; limiter.release.value = 0.12;
    levelGain.connect(limiter); limiter.connect(fade); fade.connect(context.destination);
    // Night mode: a compressor that pulls loud sounds down (the browser adds its own makeup gain).
    const nightCompressor = context.createDynamicsCompressor();
    nightCompressor.threshold.value = -30; nightCompressor.knee.value = 20; nightCompressor.ratio.value = 6;
    nightCompressor.attack.value = 0.01; nightCompressor.release.value = 0.25;
    const hiss = createHissStage(context);
    const equalizer = createEqualizer(context);
    const bassBoost = createBassBoost(context);
    gain.connect(equalizer[0]); equalizer[equalizer.length - 1].connect(bassBoost.input); bassBoost.output.connect(hiss.input);
    const stereo = createStereoStage(context);
    const digitalCompression = createDigitalCompression(context), soundEffects = createSoundEffects(context), reverb = createReverb(context);
    hiss.output.connect(stereo.input); stereo.output.connect(digitalCompression.input);
    digitalCompression.output.connect(soundEffects.input); soundEffects.output.connect(reverb.input); reverb.output.connect(context.destination);
    const humFilter = createHumFilter(context, equalizer[0]);   // switched in between the boost and the equalizer
    const humMeter = createHumMeter(context);
    gain.connect(humMeter);
    const weightHighpass = context.createBiquadFilter(), weightShelf = context.createBiquadFilter();   // K-weighting for LUFS
    weightHighpass.type = 'highpass'; weightHighpass.frequency.value = 38.13; weightHighpass.Q.value = -6;
    weightShelf.type = 'highshelf'; weightShelf.frequency.value = 1681.97; weightShelf.gain.value = 4;
    const meterSplitter = context.createChannelSplitter(2), meterLeft = context.createAnalyser(), meterRight = context.createAnalyser();
    [meterLeft, meterRight].forEach(meter => { meter.fftSize = 4096; meter.smoothingTimeConstant = 0; });
    weightHighpass.connect(weightShelf); weightShelf.connect(meterSplitter);
    meterSplitter.connect(meterLeft, 0); meterSplitter.connect(meterRight, 1);
    const resume = () => { if (context.state === 'suspended') context.resume(); };
    ['pointerdown', 'keydown'].forEach(type => document.addEventListener(type, resume, true));
    video.addEventListener('play', resume);
    audioGraph = {
      context, video, resume, gain, humFilter, humMeter, humOn: false, equalizer, bassBoost, hiss, stereo, digitalCompression, soundEffects, reverb, monoBus, levelGain, fade, nightCompressor, weightHighpass, meterLeft, meterRight,
      meterBufferLeft: new Float32Array(4096), meterBufferRight: new Float32Array(4096),
      source: context.createMediaElementSource(video), splitter: context.createChannelSplitter(2), route: '', leveling: false, night: false,
    };
    applyAudio();
    routeBumpAudioElements();
  }

  // The video's source and the routed bump sources all feed the same chain.
  function connectAudioSource(source, route) {
    const graph = audioGraph;
    source.connect(graph.weightHighpass);
    if (route === 'stereo') source.connect(graph.gain);
    else if (route === 'mix') source.connect(graph.monoBus);
    else source.connect(graph.splitter);
  }

  function routeAudio() {
    const graph = audioGraph;
    const route = settings.audioOn && settings.mono ? monoRoute() : 'stereo';
    if (route === graph.route) return;
    graph.route = route;
    graph.splitter.disconnect();
    [graph.source, ...routedBumps.values()].forEach(source => { source.disconnect(); connectAudioSource(source, route); });
    if (route === 'left' || route === 'right') graph.splitter.connect(graph.monoBus, route === 'left' ? 0 : 1);
  }

  // Boost gain -> hum notches (if on) -> equalizer -> bass boost (if on) -> hiss reduction -> stereo width -> digital compression (if on) -> sound effect (if on) -> reverb (if on) -> night compressor (if on) -> leveling (if on) -> output.
  function routeOutput() {
    const graph = audioGraph;
    applyHiss();
    applyHumFilter();
    applyEqualizer();
    applyBassBoost();
    applyStereo();
    applyDigitalCompression();
    applySoundEffect();
    applyReverb();
    const leveling = settings.audioOn && settings.level, night = settings.audioOn && settings.night;
    if (leveling === graph.leveling && night === graph.night) return;
    const levelingChanged = leveling !== graph.leveling;
    graph.leveling = leveling; graph.night = night;
    graph.reverb.output.disconnect(); graph.nightCompressor.disconnect();
    const next = leveling ? graph.levelGain : graph.context.destination;
    if (night) { graph.reverb.output.connect(graph.nightCompressor); graph.nightCompressor.connect(next); }
    else graph.reverb.output.connect(next);
    if (levelingChanged) resetLeveler();
  }

  // The listening behind leveling, mono, hum and hiss, only while Audio tweaks is on.
  let audioTimer = 0;
  function runAudioTimer() {
    if (settings.audioOn === !!audioTimer) return;
    clearInterval(audioTimer);
    audioTimer = settings.audioOn ? setInterval(audioTick, LEVEL_TICK_MS) : 0;
  }
  function audioTick() {
    const bump = playingBumpAudio();
    forgetMeters();
    levelTick(bump);
    detectTick();
    humTick(bump);
    hissTick(bump);
  }

  function applyAudio() {
    syncAudioPanel();
    resyncOnAudioSwitch();
    applyMusicOverlay();
    applyProjectorHum();
    if (!audioGraph) return;
    runAudioTimer();
    const factor = settings.audioOn ? settings.boost / 100 : 1;
    audioGraph.gain.gain.setTargetAtTime(factor, audioGraph.context.currentTime, 0.01);
    routeAudio();
    routeOutput();
  }

