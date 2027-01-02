  // ---------------------------------------------------------------------------
  // Audio: hum filter. Narrow notches on the mains frequency (50 or 60 Hz) and its overtones, switched in between the volume
  // boost and the equalizer. Auto averages a fine spectrum of each new tape for a few seconds and compares the peaks at 50 Hz
  // and its overtones with those at 60 Hz, each against the level just around it; it picks the stronger if it stands out, else no filter.
  // ---------------------------------------------------------------------------
  const HUM_HARMONICS = 5, HUM_NOTCH_Q = 25;
  const HUM_METER_FFT = 32768;   // about 1.5 Hz per bin at 48 kHz
  const HUM_LISTEN_TICKS = 60;   // ticks of playing video averaged before deciding
  const HUM_SCORED_OVERTONES = 4, HUM_NEIGHBOR_HZ = 12, HUM_PEAK_HALF_WIDTH_HZ = 3;
  const HUM_MIN_PROMINENCE_DB = 8;   // average peak height above its surroundings that counts as hum
  const HUM_CHOICES = [['off', 'Off'], ['auto', 'Auto'], ...HUM_FREQUENCIES.map(hz => [String(hz), hz + ' Hz'])];
  let humDetection = { spectrumSum: null, ticks: 0 };   // while listening, null once decided
  let autoHumHz = 0;   // 0: none found, or still listening
  let humTestedUrl = '';

  const humHz = () => (settings.hum === 'auto' ? autoHumHz : settings.hum);

  function createHumFilter(context, next) {
    const notches = Array.from({ length: HUM_HARMONICS }, () => {
      const notch = context.createBiquadFilter();
      notch.type = 'notch'; notch.Q.value = HUM_NOTCH_Q;
      return notch;
    });
    for (let i = 1; i < notches.length; i++) notches[i - 1].connect(notches[i]);
    notches[notches.length - 1].connect(next);
    return notches;
  }

  function createHumMeter(context) {
    const meter = context.createAnalyser();
    meter.fftSize = HUM_METER_FFT; meter.smoothingTimeConstant = 0;
    return meter;
  }

  function applyHumFilter() {
    const graph = audioGraph;
    const hz = settings.audioOn ? humHz() : 0;
    if (hz) graph.humFilter.forEach((notch, i) => { notch.frequency.value = hz * (i + 1); });
    if (!!hz === graph.humOn) return;
    graph.humOn = !!hz;
    graph.gain.disconnect(hz ? graph.equalizer[0] : graph.humFilter[0]);
    graph.gain.connect(hz ? graph.humFilter[0] : graph.equalizer[0]);
  }

  function setAutoHum(hz) {
    autoHumHz = hz;
    if (audioGraph) applyHumFilter();
  }

  function startHumDetection() {
    humDetection = { spectrumSum: null, ticks: 0 };
    setAutoHum(0);
  }

  // A tape that is only reloaded (same stream) keeps its result.
  function detectHumOnNewTape(url) {
    if (url === humTestedUrl) return;
    humTestedUrl = url;
    startHumDetection();
  }

  // How far, on average, the peaks at the base frequency's first overtones rise above the median level around them (dB).
  function humProminence(spectrum, binHz, baseHz) {
    let total = 0;
    for (let overtone = 1; overtone <= HUM_SCORED_OVERTONES; overtone++) {
      const hz = baseHz * overtone, center = Math.round(hz / binHz);
      const peak = Math.max(spectrum[center - 1], spectrum[center], spectrum[center + 1]);
      const around = [];
      for (let bin = Math.round((hz - HUM_NEIGHBOR_HZ) / binHz); bin <= Math.round((hz + HUM_NEIGHBOR_HZ) / binHz); bin++) {
        if (Math.abs(bin * binHz - hz) >= HUM_PEAK_HALF_WIDTH_HZ) around.push(spectrum[bin]);
      }
      around.sort((a, b) => a - b);
      total += peak - around[Math.floor(around.length / 2)];
    }
    return total / HUM_SCORED_OVERTONES;
  }

  function humTick(bump) {
    if (!humDetection || settings.hum !== 'auto' || !audioGraph || !settings.audioOn || bump) return;
    const { video, context, humMeter } = audioGraph;
    if (context.state !== 'running' || video.paused || video.muted || video.ended) return;
    audioGraph.humReadings ||= { samples: new Float32Array(humMeter.fftSize), spectrum: new Float32Array(humMeter.frequencyBinCount) };
    const { samples, spectrum } = audioGraph.humReadings;
    humMeter.getFloatTimeDomainData(samples);
    const heardVolume = video.volume * settings.boost / 100;
    if (!(meanSquare(samples) >= lufsToPower(LEVEL_GATE_LUFS) * heardVolume * heardVolume)) return;   // near silence says nothing about hum
    humMeter.getFloatFrequencyData(spectrum);
    if (!Number.isFinite(spectrum[10])) return;   // silence reads as -Infinity
    addHumSpectrum(spectrum, context.sampleRate / humMeter.fftSize);
  }

  function addHumSpectrum(spectrum, binHz) {
    if (!humDetection.spectrumSum) humDetection.spectrumSum = new Float32Array(spectrum.length);
    for (let i = 0; i < spectrum.length; i++) humDetection.spectrumSum[i] += spectrum[i];
    if (++humDetection.ticks < HUM_LISTEN_TICKS) return;
    const average = humDetection.spectrumSum.map(sum => sum / humDetection.ticks);
    const scores = HUM_FREQUENCIES.map(hz => [hz, humProminence(average, binHz, hz)]);
    const [bestHz, bestScore] = scores.reduce((best, score) => (score[1] > best[1] ? score : best));
    humDetection = null;
    setAutoHum(bestScore >= HUM_MIN_PROMINENCE_DB ? bestHz : 0);
  }

  const savedHum = choice => (choice === 'off' ? 0 : choice === 'auto' ? 'auto' : Number(choice));

  function chooseHum(key) {
    if (key === 'auto') startHumDetection();
    setSettings({ hum: savedHum(key) });
  }

  // The popup's Hum filter row: Off, Auto and one button per mains frequency.
  function buildHumControls() {
    const head = document.createElement('div');
    head.className = 'cc-panel-head';
    head.append('Hum filter');
    head.title = 'Cuts mains hum (a low, steady buzz) and its overtones';
    const choices = document.createElement('div');
    choices.className = 'delve-seg';
    HUM_CHOICES.forEach(([key, name]) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'popup-toggle-btn'; button.dataset.humChoice = key; button.textContent = name;
      button.title = key === 'off' ? 'No hum filter' : key === 'auto' ? 'Listens to each new tape for mains hum, then cuts it at 50 or 60 Hz; off until it knows' : 'Cuts hum at ' + name + ' and its overtones';
      button.addEventListener('click', () => chooseHum(key));
      choices.append(button);
    });
    return [head, choices];
  }

  function syncHumControls(panel) {
    panel.querySelectorAll('[data-hum-choice]').forEach(button => {
      const choice = button.dataset.humChoice;
      const on = choice === (settings.hum ? String(settings.hum) : 'off');
      button.setAttribute('aria-pressed', String(on));
      button.classList.toggle('popup-toggle-btn--on', on);
    });
  }
