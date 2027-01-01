  // Loudness leveling, from the user's stream-swap script: measures the short-term loudness (LUFS) of the source and moves
  // levelGain toward the target, cutting fast and lifting slowly. Quiet passages hold the gain.
  const LEVEL_TICK_MS = 100, LEVEL_SHORT_TICKS = 30, LEVEL_SHORT_MIN_TICKS = 10, LEVEL_MOMENTARY_TICKS = 4;
  const LEVEL_GATE_LUFS = -70, LEVEL_HOLD_LUFS = -45, LEVEL_BOOST_MAX_DB = 15, LEVEL_CUT_MAX_DB = -12;
  const LEVEL_TAU_CUT = 0.8, LEVEL_TAU_LIFT = 4, LEVEL_TAU_SETTLE = 1, LEVEL_SETTLE_MS = 6000, LEVEL_MIN_VOLUME = 0.02, LEVEL_FADE_SEC = 1;
  const LUFS_OFFSET = -0.43;
  const lufsToPower = lufs => Math.pow(10, (lufs - LUFS_OFFSET) / 10);
  const levelers = { tape: { powers: [], gainDb: 0, settleUntil: 0, lastTickMs: 0, usualPower: 0, heardSec: 0 }, bump: { powers: [], gainDb: 0, settleUntil: 0, lastTickMs: 0, usualPower: 0, heardSec: 0 } };
  let levelFadePending = false;
  const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;
  function meanSquare(samples) {   // a plain loop: runs on 8192 samples every tick
    let sum = 0;
    for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
    return sum / samples.length;
  }
  const clampBetween = (value, low, high) => Math.min(high, Math.max(low, value));

  // New stream or leveling switched on: start from no gain and fade the sound in once it plays.
  // A held show that is only restarted (same stream) keeps its gain.
  function resetLeveler(nextStreamUrl) {
    const keepTape = levelHoldKeeps(nextStreamUrl);
    if (!keepTape) releaseLevelHold();
    Object.values(levelers).forEach(leveler => {
      if (keepTape && leveler === levelers.tape) { leveler.lastTickMs = 0; return; }
      leveler.powers = []; leveler.gainDb = 0; forgetUsualLoudness(leveler); leveler.lastTickMs = 0; leveler.settleUntil = performance.now() + LEVEL_SETTLE_MS;
    });
    syncAudioPanel();
    if (!audioGraph) return;
    const now = audioGraph.context.currentTime;
    audioGraph.levelGain.gain.cancelScheduledValues(now); audioGraph.levelGain.gain.setValueAtTime(keepTape ? Math.pow(10, levelers.tape.gainDb / 20) : 1, now);
    audioGraph.fade.gain.cancelScheduledValues(now); audioGraph.fade.gain.setValueAtTime(audioGraph.leveling ? 0 : 1, now);
    levelFadePending = audioGraph.leveling;
  }

  // The left and right meters' power, read once per tick.
  let meterPowers = null;
  const forgetMeters = () => { meterPowers = null; };
  function readMeters() {
    if (!meterPowers) {
      const { meterLeft, meterRight, meterBufferLeft, meterBufferRight } = audioGraph;
      meterLeft.getFloatTimeDomainData(meterBufferLeft); meterRight.getFloatTimeDomainData(meterBufferRight);
      meterPowers = [meanSquare(meterBufferLeft), meanSquare(meterBufferRight)];
    }
    return meterPowers;
  }

  function fadeInWhenPlaying(bump) {
    const { video, context, fade } = audioGraph;
    const videoReady = !video.paused && !video.seeking && video.readyState >= 3;
    if (!levelFadePending || !(videoReady || bump)) return;
    fade.gain.cancelScheduledValues(context.currentTime);
    fade.gain.setValueAtTime(0, context.currentTime);
    fade.gain.linearRampToValueAtTime(1, context.currentTime + LEVEL_FADE_SEC);
    levelFadePending = false;
  }

  function stepLeveler(leveler, power, seconds, nowMs) {
    leveler.powers.push(power >= lufsToPower(LEVEL_GATE_LUFS) ? power : 0);
    if (leveler.powers.length > LEVEL_SHORT_TICKS) leveler.powers.shift();
    if (leveler === levelers.tape && autoHoldKeeps(leveler, power, seconds)) return;
    const audible = leveler.powers.filter(value => value > 0);
    const recent = leveler.powers.slice(-LEVEL_MOMENTARY_TICKS);
    const shortTerm = audible.length >= LEVEL_SHORT_MIN_TICKS ? mean(audible) : 0;
    const momentary = recent.length === LEVEL_MOMENTARY_TICKS && recent.every(value => value > 0) ? mean(recent) : 0;
    const measured = Math.max(shortTerm, momentary);
    if (measured <= 0) return;
    const loudness = LUFS_OFFSET + 10 * Math.log10(measured);
    if (loudness < LEVEL_HOLD_LUFS) return;
    const wantedDb = clampBetween(settings.levelTarget - loudness, LEVEL_CUT_MAX_DB, LEVEL_BOOST_MAX_DB);
    const tau = wantedDb < leveler.gainDb ? LEVEL_TAU_CUT : nowMs < leveler.settleUntil ? LEVEL_TAU_SETTLE : LEVEL_TAU_LIFT;
    leveler.gainDb += (wantedDb - leveler.gainDb) * (1 - Math.exp(-seconds / tau));
  }

  // Mono's Auto choice. Listens to the left and right meters at the start of each tape and plays Mix until it is confident:
  // then Left (right side dead), Right (left side dead), Mix (sides uneven) or plain stereo (evenly balanced).
  const DETECT_MIN_SOUNDS = 100, DETECT_WINDOW_SOUNDS = 300;   // 10 s of sound before deciding, the last 30 s kept
  const DETECT_MIN_LUFS = -45;   // quieter than this in both channels counts as silence
  const DETECT_DEAD_DB = 30, DETECT_UNEVEN_DB = 1;               // left-right energy difference that counts as dead / uneven
  let monoDetection = { sounds: [] };   // [[left power, right power], ...] while listening, null once decided
  let autoMonoRoute = 'mix';
  let monoTestedUrl = '';

  const isMonoAuto = () => settings.mono && settings.monoSource === 'auto';
  const monoRoute = () => (isMonoAuto() ? autoMonoRoute : settings.monoSource);

  function setAutoMonoRoute(route) {
    autoMonoRoute = route;
    if (audioGraph) routeAudio();
  }

  function startMonoDetection() {
    monoDetection = { sounds: [] };
    setAutoMonoRoute('mix');
  }

  // A tape that is only reloaded (same stream) keeps its result.
  function detectMonoOnNewTape(url) {
    if (url === monoTestedUrl) return;
    monoTestedUrl = url;
    startMonoDetection();
  }

  function classifyChannels(sounds) {
    const left = sounds.reduce((sum, sound) => sum + sound[0], 0), right = sounds.reduce((sum, sound) => sum + sound[1], 0);
    const differenceDb = 10 * Math.log10((left + 1e-20) / (right + 1e-20));
    if (differenceDb >= DETECT_DEAD_DB) return 'left';
    if (differenceDb <= -DETECT_DEAD_DB) return 'right';
    return Math.abs(differenceDb) >= DETECT_UNEVEN_DB ? 'mix' : 'stereo';
  }

  function detectTick() {
    if (!monoDetection || !isMonoAuto() || !audioGraph || !settings.audioOn) return;
    const { video, context } = audioGraph;
    if (context.state !== 'running' || video.paused || video.muted || video.ended || !(video.volume >= LEVEL_MIN_VOLUME)) return;
    const volumePower = video.volume * video.volume, [left, right] = readMeters();
    addMonoSound(left / volumePower, right / volumePower);
  }

  function addMonoSound(left, right) {
    if (Math.max(left, right) < lufsToPower(DETECT_MIN_LUFS)) return;   // silence says nothing about the channels
    const sounds = monoDetection.sounds;
    sounds.push([left, right]);
    if (sounds.length > DETECT_WINDOW_SOUNDS) sounds.shift();
    if (sounds.length < DETECT_MIN_SOUNDS) return;
    const half = Math.floor(sounds.length / 2);
    const verdict = classifyChannels(sounds);
    if (classifyChannels(sounds.slice(0, half)) !== verdict || classifyChannels(sounds.slice(half)) !== verdict) return;   // not steady yet
    monoDetection = null;
    setAutoMonoRoute(verdict);
  }

  // What the meters hear: a playing bump or sting, else the video. A bump's volume is the page's own (your volume x 0.3);
  // with Bumps match tape on, that factor is taken out so the bump is leveled as if it played at your volume.
  function levelSource(bump) {
    if (bump) return { element: bump, leveler: levelers.bump, volume: settings.bumpMatch ? bump.volume / BUMP_VOLUME_FACTOR : bump.volume };
    return { element: audioGraph.video, leveler: levelers.tape, volume: audioGraph.video.volume };
  }

  function levelTick(bump) {
    if (!audioGraph || !audioGraph.leveling) return;
    const { context, levelGain } = audioGraph;
    fadeInWhenPlaying(bump);
    const { element, leveler, volume } = levelSource(bump);
    const nowMs = performance.now();
    const seconds = clampBetween((nowMs - (leveler.lastTickMs || nowMs - LEVEL_TICK_MS)) / 1000, 0.01, 1);
    leveler.lastTickMs = nowMs;
    const held = leveler === levelers.tape && !!levelHold;
    if (!held && context.state === 'running' && !element.paused && !element.muted && !element.ended && volume >= LEVEL_MIN_VOLUME) {
      const [left, right] = readMeters();
      stepLeveler(leveler, (left + right) / (volume * volume), seconds, nowMs);
    }
    levelGain.gain.setTargetAtTime(Math.pow(10, leveler.gainDb / 20), context.currentTime, 0.05);
  }

