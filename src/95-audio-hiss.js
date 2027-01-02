  // ---------------------------------------------------------------------------
  // Audio: hiss reduction, between the equalizer and the stereo stage. Light turns the highs down, Strong cuts them off, and
  // Removed learns the steady noise under the sound and subtracts it, in an AudioWorklet that plays about 43 ms late.
  // 14-cablebox.js returns before this file runs, so nothing here may sit outside a function.
  // ---------------------------------------------------------------------------
  function createHissStage(context) {
    const input = context.createBiquadFilter(), output = context.createGain();
    input.type = 'highshelf'; input.frequency.value = HISS_SHELF_HZ;   // 0 dB (transparent) unless Light is on
    const steepCut = HISS_CUTOFF_Q_DB.map(q => {
      const lowpass = context.createBiquadFilter();
      lowpass.type = 'lowpass'; lowpass.frequency.value = HISS_CUTOFF_HZ; lowpass.Q.value = q;
      return lowpass;
    });
    for (let i = 1; i < steepCut.length; i++) steepCut[i - 1].connect(steepCut[i]);
    steepCut[steepCut.length - 1].connect(output);
    input.connect(output);
    return { input, output, steepCut, remover: null, removerModule: null, removerLevel: 0, choice: 'off' };
  }

  function applyHiss() {
    const { context, hiss } = audioGraph;
    const choice = settings.audioOn ? settings.hiss : 'off';
    if (choice === hiss.choice) return;
    hiss.choice = choice;
    hiss.input.gain.setTargetAtTime(choice === 'light' ? HISS_CUT_DB : 0, context.currentTime, 0.01);
    hiss.input.disconnect();
    if (hiss.remover) {
      hiss.remover.port.postMessage({ stop: true });
      hiss.remover.disconnect();
      hiss.remover = null;
    }
    hiss.input.connect(choice === 'strong' ? hiss.steepCut[0] : hiss.output);
    if (choice === 'removed') connectHissRemover();
  }

  // Until the worklet has loaded, the sound passes unchanged.
  async function connectHissRemover() {
    const { context, hiss } = audioGraph;
    try {
      hiss.removerModule ||= addWorklet(context, hissRemoverWorklet);
      await hiss.removerModule;
      if (hiss.choice !== 'removed' || hiss.remover) return;
      hiss.remover = new AudioWorkletNode(context, 'delve-hiss-remover', { channelCount: 2, channelCountMode: 'explicit', outputChannelCount: [2] });
    } catch (error) {
      hiss.removerModule = null;
      console.warn('[delve] AudioWorklet could not start (' + error.message + '); Hiss reduction: Removed unavailable');
      return;
    }
    hiss.removerLevel = 0;
    hissTick();
    hiss.input.disconnect();
    hiss.input.connect(hiss.remover);
    hiss.remover.connect(hiss.output);
  }

  async function addWorklet(context, worklet) {
    const url = URL.createObjectURL(new Blob(['(' + worklet + ')()'], { type: 'text/javascript' }));
    try { await context.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
  }

  // The noise rises and falls with the player's volume and the boost, so the remover is told both. Bumps teach it nothing.
  function hissTick(bump = playingBumpAudio()) {
    const remover = audioGraph && audioGraph.hiss.remover;
    if (!remover) return;
    const level = bump ? 0 : audioGraph.video.volume * settings.boost / 100;
    if (level === audioGraph.hiss.removerLevel) return;
    audioGraph.hiss.removerLevel = level;
    remover.port.postMessage({ level });
  }

  function forgetLearnedHiss() {
    if (audioGraph && audioGraph.hiss.remover) audioGraph.hiss.remover.port.postMessage({ forget: true });
  }

  // Runs inside the AudioWorklet, from its source text: it can't use anything defined outside it.
  function hissRemoverWorklet() {
    const FFT_SIZE = 2048, HOP = 512, BINS = FFT_SIZE / 2 + 1;
    const POWER_SMOOTHING = 0.9;
    const HOPS_PER_SECOND = sampleRate / HOP;
    const LEARN_HOPS = Math.round(1.5 * HOPS_PER_SECOND);        // heard before anything is subtracted
    const BLOCK_HOPS = Math.round(1.25 * HOPS_PER_SECOND), BLOCKS = 8;   // the noise is each bin's quietest moment in the last 10 s
    const SETTLE_HOPS = Math.round(0.25 * HOPS_PER_SECOND);      // not learning just after a volume change or silence
    const OVERSUBTRACTION = 2.5, LOWEST_GAIN = 0.06;
    const SILENCE_POWER = 1e-9;                                  // mean square below this is no signal, not a quiet tape

    const window = Float64Array.from({ length: FFT_SIZE }, (_, i) => Math.sin(Math.PI * i / FFT_SIZE));   // squared, four overlaps add up to 2
    const cosines = Float64Array.from({ length: FFT_SIZE / 2 }, (_, i) => Math.cos(2 * Math.PI * i / FFT_SIZE));
    const sines = Float64Array.from({ length: FFT_SIZE / 2 }, (_, i) => Math.sin(2 * Math.PI * i / FFT_SIZE));

    function transform(real, imaginary) {
      for (let i = 1, j = 0; i < FFT_SIZE; i++) {
        let bit = FFT_SIZE >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) {
          const swapReal = real[i], swapImaginary = imaginary[i];
          real[i] = real[j]; imaginary[i] = imaginary[j];
          real[j] = swapReal; imaginary[j] = swapImaginary;
        }
      }
      for (let size = 2; size <= FFT_SIZE; size *= 2) {
        const half = size / 2, step = FFT_SIZE / size;
        for (let start = 0; start < FFT_SIZE; start += size) {
          for (let k = 0; k < half; k++) {
            const cosine = cosines[k * step], sine = sines[k * step], low = start + k, high = low + half;
            const oddReal = real[high] * cosine + imaginary[high] * sine, oddImaginary = imaginary[high] * cosine - real[high] * sine;
            real[high] = real[low] - oddReal; imaginary[high] = imaginary[low] - oddImaginary;
            real[low] += oddReal; imaginary[low] += oddImaginary;
          }
        }
      }
    }

    registerProcessor('delve-hiss-remover', class extends AudioWorkletProcessor {
      constructor() {
        super();
        this.recent = [new Float64Array(FFT_SIZE), new Float64Array(FFT_SIZE)];   // rings: the last FFT_SIZE samples in, left and right
        this.pending = [new Float64Array(FFT_SIZE), new Float64Array(FFT_SIZE)];  // rings: overlapping output still being added up
        this.position = 0;
        this.real = new Float64Array(FFT_SIZE); this.imaginary = new Float64Array(FFT_SIZE);
        this.gains = new Float64Array(BINS).fill(1); this.wantedGains = new Float64Array(BINS); this.power = new Float64Array(BINS);
        this.level = 0; this.settling = 0; this.stopped = false;
        this.forget();
        this.port.onmessage = ({ data }) => {
          if (data.stop) this.stopped = true;
          if (data.forget) this.forget();
          if ('level' in data) this.changeLevel(data.level);
        };
      }

      forget() {
        this.smoothed = new Float64Array(BINS);
        this.noise = new Float64Array(BINS);
        this.blocks = [new Float64Array(BINS).fill(Infinity)];
        this.quietestBefore = new Float64Array(BINS).fill(Infinity);   // over every block but the last
        this.learnedHops = 0; this.hopsInBlock = 0; this.smoothedHops = 0;
      }

      changeLevel(level) {
        if (level) this.level = level;
        this.learning = level > 0;
        this.settling = SETTLE_HOPS;
        this.smoothedHops = 0;
        this.blocks[this.blocks.length - 1].fill(Infinity);   // may hold sound from before the message came
      }

      learn(meanSquare) {
        if (!this.learning || meanSquare < SILENCE_POWER * this.level * this.level) { this.smoothedHops = 0; return; }
        if (this.settling > 0) { this.settling--; return; }
        const { smoothed, power, blocks, quietestBefore } = this, block = blocks[blocks.length - 1], scale = 1 / (this.level * this.level);
        const kept = this.smoothedHops ? POWER_SMOOTHING : 0;
        for (let k = 0; k < BINS; k++) smoothed[k] = kept * smoothed[k] + (1 - kept) * power[k] * scale;
        if (++this.smoothedHops < SETTLE_HOPS) return;   // the average is still rough
        this.learnedHops++;
        for (let k = 0; k < BINS; k++) if (smoothed[k] < block[k]) block[k] = smoothed[k];
        if (this.learnedHops >= LEARN_HOPS) {
          for (let k = 0; k < BINS; k++) {
            const quietest = Math.min(quietestBefore[k], block[k]);
            if (quietest < Infinity) this.noise[k] = quietest;
          }
        }
        if (++this.hopsInBlock < BLOCK_HOPS) return;
        this.hopsInBlock = 0;
        blocks.push(blocks.length < BLOCKS ? new Float64Array(BINS).fill(Infinity) : blocks.shift().fill(Infinity));
        for (let k = 0; k < BINS; k++) {
          quietestBefore[k] = Infinity;
          for (let i = 0; i < blocks.length - 1; i++) if (blocks[i][k] < quietestBefore[k]) quietestBefore[k] = blocks[i][k];
        }
      }

      // Left and right travel as the real and imaginary halves of one transform, and share one gain per bin.
      processFrame() {
        const { real, imaginary, recent, pending, position, power, gains, wantedGains, noise } = this;
        let sum = 0;
        for (let i = 0; i < FFT_SIZE; i++) {
          const at = (position + i) % FFT_SIZE, left = recent[0][at], right = recent[1][at];
          sum += left * left + right * right;
          real[i] = left * window[i]; imaginary[i] = right * window[i];
        }
        const isSilent = sum === 0;   // nothing in, so nothing out; only the gains move on
        if (isSilent) power.fill(0);
        else transform(real, imaginary);
        for (let k = 0; k < BINS && !isSilent; k++) {
          const mirror = (FFT_SIZE - k) % FFT_SIZE;
          power[k] = (real[k] ** 2 + imaginary[k] ** 2 + real[mirror] ** 2 + imaginary[mirror] ** 2) / 2;
        }
        this.learn(sum / FFT_SIZE);
        const noiseScale = OVERSUBTRACTION * this.level * this.level;
        for (let k = 0; k < BINS; k++) wantedGains[k] = Math.max(LOWEST_GAIN, Math.sqrt(Math.max(0, 1 - noiseScale * noise[k] / (power[k] + 1e-20))));
        for (let k = 0; k < BINS; k++) {
          const wanted = (wantedGains[Math.max(0, k - 1)] + wantedGains[k] + wantedGains[Math.min(BINS - 1, k + 1)]) / 3;
          gains[k] += (wanted - gains[k]) * (wanted > gains[k] ? 0.6 : 0.2);   // open fast, close slowly
          real[k] *= gains[k]; imaginary[k] *= -gains[k];   // conjugated, so the same transform goes back to sound
          if (k > 0 && k < BINS - 1) { real[FFT_SIZE - k] *= gains[k]; imaginary[FFT_SIZE - k] *= -gains[k]; }
        }
        if (isSilent) return;
        transform(real, imaginary);
        for (let i = 0; i < FFT_SIZE; i++) {
          const at = (position + i) % FFT_SIZE, share = window[i] / (2 * FFT_SIZE);
          pending[0][at] += real[i] * share;
          pending[1][at] -= imaginary[i] * share;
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
          this.position = (this.position + 1) % FFT_SIZE;
          if (this.position % HOP === 0) this.processFrame();
        }
        return !this.stopped;
      }
    });
  }
