  // ---------------------------------------------------------------------------
  // Audio: Reverb. Adds the echo of a room, a theater or a hall, made from fading noise that differs in each ear.
  // Between the sound effect and Night mode; on Off the sound passes unchanged.
  // ---------------------------------------------------------------------------
  const REVERB_TIPS = {
    off: 'Plays the tape without an echo',
    room: 'A short echo, like a living room',
    theater: 'A medium echo, like a cinema',
    hall: 'A long, wide echo',
  };
  const REVERB_SPACES = {
    room: { seconds: 0.4, delaySeconds: 0.004, brightHz: 5000 },
    theater: { seconds: 1, delaySeconds: 0.018, brightHz: 4000 },
    hall: { seconds: 2.4, delaySeconds: 0.03, brightHz: 3200 },
  };

  // What a clap sounds like in the space: noise that fades out and loses its highs, without lows that would boom.
  function createEcho(context, { seconds, delaySeconds, brightHz }) {
    const DULL_HZ = 600, RUMBLE_HZ = 180, FADE_IN_SECONDS = 0.002;
    const rate = context.sampleRate, start = Math.round(delaySeconds * rate), length = start + Math.ceil(seconds * rate);
    const echo = context.createBuffer(2, length, rate);
    const smoothing = hz => 1 - Math.exp(-2 * Math.PI * hz / rate);
    for (let channel = 0; channel < 2; channel++) {
      const samples = echo.getChannelData(channel);
      let noise = 0, rumble = 0, energy = 0;
      for (let index = start; index < length; index++) {
        const time = (index - start) / rate;
        const highestHz = DULL_HZ + (brightHz - DULL_HZ) * Math.exp(-2.5 * time / seconds);
        noise += smoothing(highestHz) * (Math.random() * 2 - 1 - noise);
        rumble += smoothing(RUMBLE_HZ) * (noise - rumble);
        const fadeTo60DbDown = Math.exp(-6.91 * time / seconds);
        samples[index] = (noise - rumble) * fadeTo60DbDown * Math.min(1, time / FADE_IN_SECONDS);
        energy += samples[index] * samples[index];
      }
      for (let index = start; index < length; index++) samples[index] /= Math.sqrt(energy);
    }
    return echo;
  }

  function createReverb(context) {
    const input = context.createGain(), output = context.createGain(), echoGain = context.createGain();
    const convolver = context.createConvolver();
    convolver.normalize = false;
    input.connect(output);
    convolver.connect(echoGain); echoGain.connect(output);
    return { context, input, output, convolver, echoGain, space: 'off', echoes: {} };
  }

  const chosenReverb = () => (settings.audioOn && settings.reverbAmount ? settings.reverb : 'off');
  const applyReverb = () => useReverb(audioGraph.reverb, chosenReverb(), settings.reverbAmount / 100);
  function useReverb(reverb, space, amount) {
    const { context, input, output, convolver, echoGain, echoes } = reverb;
    const echoLevel = space === 'off' ? 0 : 1.2 * amount * amount + 0.3 * amount;
    echoGain.gain.setTargetAtTime(echoLevel, context.currentTime, 0.02);
    output.gain.setTargetAtTime(1 / Math.sqrt(1 + 2.6 * echoLevel * echoLevel), context.currentTime, 0.02);   // keeps the loudness about even
    if (space === reverb.space) return;
    reverb.space = space;
    input.disconnect();
    input.connect(output);
    if (space === 'off') return;
    echoes[space] = echoes[space] || createEcho(context, REVERB_SPACES[space]);
    convolver.buffer = echoes[space];
    input.connect(convolver);
  }

  // The popup's Reverb choices and amount.
  function buildReverbControls() {
    const head = el('div', 'cc-panel-head', 'Reverb');
    head.title = 'Adds the echo of a room';
    const choices = el('div', 'delve-seg');
    REVERB_CHOICES.forEach(([key, name]) => {
      const button = el('button', 'popup-toggle-btn', name);
      button.type = 'button'; button.dataset.reverb = key; button.title = REVERB_TIPS[key];
      button.addEventListener('click', () => setSettings({ reverb: key }));
      choices.append(button);
    });
    const label = el('label', 'cc-panel-head', 'Reverb amount'), value = el('span');
    label.title = 'How loud the echo is; at the top it is louder than the tape';
    value.dataset.reverbAmountValue = '';
    label.append(value);
    const slider = el('input', 'player-volume-slider delve-slider');
    slider.type = 'range'; slider.dataset.reverbAmount = ''; slider.title = label.title; slider.setAttribute('aria-label', 'Reverb amount');
    slider.min = REVERB_AMOUNT_RANGE.min; slider.max = REVERB_AMOUNT_RANGE.max; slider.step = REVERB_AMOUNT_RANGE.step;
    slider.addEventListener('input', () => setSettings({ reverbAmount: Number(slider.value) }));
    return [head, choices, label, slider];
  }
  function syncReverbControls(panel) {
    panel.querySelectorAll('[data-reverb]').forEach(button => {
      const isChosen = button.dataset.reverb === settings.reverb;
      button.setAttribute('aria-pressed', String(isChosen));
      button.classList.toggle('popup-toggle-btn--on', isChosen);
    });
    const slider = panel.querySelector('input[data-reverb-amount]');
    slider.value = settings.reverbAmount;
    slider.style.setProperty('--volume-pct', settings.reverbAmount + '%');
    panel.querySelector('[data-reverb-amount-value]').textContent = settings.reverbAmount + '%';
  }
