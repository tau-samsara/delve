  // ---------------------------------------------------------------------------
  // Audio: Digital compression. Drops detail from the sound as a low-quality MP3 does, in an AudioWorklet that plays about 43 ms late.
  // Between stereo width and the sound effect; on Off the sound passes unchanged.
  // ---------------------------------------------------------------------------
  const DIGITAL_COMPRESSION_TIPS = {
    off: 'Plays the tape as it is',
    mp3: 'Like a bad MP3: slightly watery, without the highs',
    web: 'Like early web video: mono, swirly and dull',
    dialup: 'Like a dial-up stream: mono, garbled and narrow',
  };
  // detailDb: how far below the loud sounds detail is still kept. level brings the result back to the tape's loudness.
  const DIGITAL_QUALITIES = {
    mp3: { highestHz: 11000, detailDb: 7, isMono: false, level: 1.05 },
    web: { highestHz: 5500, detailDb: 4, isMono: true, level: 0.9 },
    dialup: { highestHz: 3400, detailDb: 1.5, isMono: true, level: 0.85 },
  };

  function createDigitalCompression(context) {
    const input = context.createGain(), output = context.createGain();
    input.connect(output);
    return { context, input, output, choice: 'off', squeezer: null, squeezerModule: null };
  }

  const chosenDigitalCompression = () => (settings.audioOn ? settings.digitalCompression : 'off');
  const applyDigitalCompression = () => useDigitalCompression(audioGraph.digitalCompression, chosenDigitalCompression());
  function useDigitalCompression(compression, choice) {
    if (choice === compression.choice) return;
    compression.choice = choice;
    if (choice === 'off') {
      compression.input.disconnect();
      compression.input.connect(compression.output);
      if (compression.squeezer) {
        compression.squeezer.port.postMessage({ stop: true });
        compression.squeezer.disconnect();
        compression.squeezer = null;
      }
      return;
    }
    if (compression.squeezer) compression.squeezer.port.postMessage({ quality: DIGITAL_QUALITIES[choice] });
    else connectSqueezer(compression);
  }

  // Until the worklet has loaded, the sound passes unchanged.
  async function connectSqueezer(compression) {
    const { context, input, output } = compression;
    try {
      compression.squeezerModule ||= addWorklet(context, squeezerWorklet);
      await compression.squeezerModule;
      if (compression.choice === 'off' || compression.squeezer) return;
      compression.squeezer = new AudioWorkletNode(context, 'delve-squeezer', {
        channelCount: 2, channelCountMode: 'explicit', outputChannelCount: [2], processorOptions: DIGITAL_QUALITIES[compression.choice],
      });
    } catch (error) {
      compression.squeezerModule = null;
      console.warn('[delve] AudioWorklet could not start (' + error.message + '); Digital compression unavailable');
      return;
    }
    input.disconnect();
    input.connect(compression.squeezer);
    compression.squeezer.connect(output);
  }

  // Runs inside the AudioWorklet, from its source text: it can't use anything defined outside it.
  // Each frame is turned into tones (an MDCT, as in MP3), and every band of tones is rounded as coarsely as the louder bands near it hide.
  function squeezerWorklet() {
    const FRAME = 2048, TONES = FRAME / 2;
    const NARROWEST_BAND = 4, BAND_GROWTH = 0.16;
    const HIDDEN_ABOVE_DB = 9, HIDDEN_BELOW_DB = 3.5;   // per band away from the loud one
    const ROUND_UP_FROM = 0.58, SMALLEST_POWER = 1e-8;
    const PHASE = 0.5 + TONES / 2;

    const table = (length, value) => Float64Array.from({ length }, (_, index) => value(index));
    const window = table(FRAME, i => Math.sin(Math.PI * (i + 0.5) / FRAME));
    const cosines = table(FRAME / 2, i => Math.cos(2 * Math.PI * i / FRAME)), sines = table(FRAME / 2, i => -Math.sin(2 * Math.PI * i / FRAME));
    const turn = (length, angle) => [table(length, i => Math.cos(angle(i))), table(length, i => Math.sin(angle(i)))];
    const TIME_TURN = turn(FRAME, n => -Math.PI * n / FRAME), TONE_TURN = turn(FRAME, k => -Math.PI * PHASE * (k + 0.5) / TONES);
    const TONE_TURN_BACK = turn(FRAME, k => -Math.PI * PHASE * k / TONES), TIME_TURN_BACK = turn(FRAME, n => -Math.PI * (n + PHASE) / FRAME);

    const bandStarts = [0];
    while (bandStarts[bandStarts.length - 1] < TONES) {
      const start = bandStarts[bandStarts.length - 1];
      bandStarts.push(Math.min(TONES, start + Math.max(NARROWEST_BAND, Math.round(start * BAND_GROWTH))));
    }
    const BANDS = bandStarts.length - 1;
    const hiding = Array.from({ length: BANDS }, (_, band) => table(BANDS, loud =>
      Math.pow(10, -(loud > band ? HIDDEN_ABOVE_DB * (loud - band) : HIDDEN_BELOW_DB * (band - loud)) / 10)));

    function transform(real, imaginary) {
      for (let i = 1, j = 0; i < FRAME; i++) {
        let bit = FRAME >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) {
          const swapReal = real[i], swapImaginary = imaginary[i];
          real[i] = real[j]; imaginary[i] = imaginary[j];
          real[j] = swapReal; imaginary[j] = swapImaginary;
        }
      }
      for (let size = 2; size <= FRAME; size *= 2) {
        const half = size / 2, step = FRAME / size;
        for (let start = 0; start < FRAME; start += size) {
          for (let k = 0; k < half; k++) {
            const cosine = cosines[k * step], sine = sines[k * step], low = start + k, high = low + half;
            const oddReal = real[high] * cosine - imaginary[high] * sine, oddImaginary = real[high] * sine + imaginary[high] * cosine;
            real[high] = real[low] - oddReal; imaginary[high] = imaginary[low] - oddImaginary;
            real[low] += oddReal; imaginary[low] += oddImaginary;
          }
        }
      }
    }
    function turnAll(real, imaginary, [cosine, sine]) {
      for (let i = 0; i < FRAME; i++) {
        const turned = real[i] * cosine[i] - imaginary[i] * sine[i];
        imaginary[i] = real[i] * sine[i] + imaginary[i] * cosine[i];
        real[i] = turned;
      }
    }

    registerProcessor('delve-squeezer', class extends AudioWorkletProcessor {
      constructor({ processorOptions }) {
        super();
        this.recent = [new Float64Array(FRAME), new Float64Array(FRAME)];   // rings: the last FRAME samples in, left and right
        this.pending = [new Float64Array(FRAME), new Float64Array(FRAME)];  // rings: overlapping output still being added up
        this.position = 0;
        this.real = new Float64Array(FRAME); this.imaginary = new Float64Array(FRAME);
        this.power = new Float64Array(BANDS);
        this.quality = processorOptions; this.stopped = false;
        this.port.onmessage = ({ data }) => {
          if (data.stop) this.stopped = true;
          if (data.quality) this.quality = data.quality;
        };
      }

      dropDetail(tones) {
        const { power } = this, { highestHz, detailDb } = this.quality;
        tones.fill(0, Math.min(TONES, Math.round(highestHz / (sampleRate / 2) * TONES)), TONES);
        for (let band = 0; band < BANDS; band++) {
          let sum = 0;
          for (let k = bandStarts[band]; k < bandStarts[band + 1]; k++) sum += tones[k] * tones[k];
          power[band] = sum / (bandStarts[band + 1] - bandStarts[band]);
        }
        const kept = Math.pow(10, -detailDb / 10);
        for (let band = 0; band < BANDS; band++) {
          let hidden = SMALLEST_POWER;
          for (let loud = 0; loud < BANDS; loud++) hidden = Math.max(hidden, power[loud] * hiding[band][loud] * kept);
          const step = Math.sqrt(12 * hidden);
          for (let k = bandStarts[band]; k < bandStarts[band + 1]; k++) tones[k] = Math.sign(tones[k]) * Math.floor(Math.abs(tones[k]) / step + 1 - ROUND_UP_FROM) * step;
        }
      }

      // Left and right travel as the real and imaginary halves of one transform.
      processFrame() {
        const { real, imaginary, recent, pending, position } = this, { isMono, level } = this.quality;
        let isSilent = true;
        for (let i = 0; i < FRAME; i++) {
          const at = (position + i) % FRAME;
          let left = recent[0][at], right = recent[1][at];
          if (left || right) isSilent = false;
          if (isMono) left = right = (left + right) / 2;
          real[i] = left * window[i]; imaginary[i] = right * window[i];
        }
        if (isSilent) return;
        turnAll(real, imaginary, TIME_TURN); transform(real, imaginary); turnAll(real, imaginary, TONE_TURN);
        for (let k = 0; k < TONES; k++) {
          real[k] = (real[k] - real[FRAME - 1 - k]) / 2;
          imaginary[k] = (imaginary[k] - imaginary[FRAME - 1 - k]) / 2;
        }
        this.dropDetail(real); this.dropDetail(imaginary);
        for (let k = 0; k < TONES; k++) { real[FRAME - 1 - k] = -real[k]; imaginary[FRAME - 1 - k] = -imaginary[k]; }
        turnAll(real, imaginary, TONE_TURN_BACK); transform(real, imaginary); turnAll(real, imaginary, TIME_TURN_BACK);
        for (let i = 0; i < FRAME; i++) {
          const at = (position + i) % FRAME, share = window[i] * level / TONES;
          pending[0][at] += real[i] * share;
          pending[1][at] += imaginary[i] * share;
        }
      }

      process([input], [output]) {
        const length = output[0].length;
        for (let i = 0; i < length; i++) {
          for (let channel = 0; channel < 2; channel++) {
            output[channel][i] = this.pending[channel][this.position];
            this.pending[channel][this.position] = 0;
            this.recent[channel][this.position] = input[channel] ? input[channel][i] : 0;
          }
          this.position = (this.position + 1) % FRAME;
          if (this.position % TONES === 0) this.processFrame();
        }
        return !this.stopped;
      }
    });
  }

  // The popup's Digital compression choices.
  function buildDigitalCompressionControls() {
    const head = el('div', 'cc-panel-head', 'Digital compression');
    head.title = 'Makes the tape sound like a low-quality download; the sound plays about 0.04 seconds late';
    const choices = el('div', 'delve-seg');
    DIGITAL_COMPRESSIONS.forEach(([key, name]) => {
      const button = el('button', 'popup-toggle-btn', name);
      button.type = 'button'; button.dataset.digitalCompression = key; button.title = DIGITAL_COMPRESSION_TIPS[key];
      button.addEventListener('click', () => setSettings({ digitalCompression: key }));
      choices.append(button);
    });
    return [head, choices];
  }
  function syncDigitalCompressionControls(panel) {
    panel.querySelectorAll('[data-digital-compression]').forEach(button => {
      const isChosen = button.dataset.digitalCompression === settings.digitalCompression;
      button.setAttribute('aria-pressed', String(isChosen));
      button.classList.toggle('popup-toggle-btn--on', isChosen);
    });
  }
