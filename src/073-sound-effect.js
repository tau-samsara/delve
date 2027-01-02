  // ---------------------------------------------------------------------------
  // Audio: Sound effect. Makes the tape sound like FM, AM or a small speaker, one at a time.
  // Between digital compression and reverb; on Off the sound passes unchanged.
  // ---------------------------------------------------------------------------
  const SOUND_EFFECT_TIPS = {
    off: 'Plays the tape without an effect',
    fm: 'Like FM radio: stereo, without the top highs',
    am: 'Like AM radio: mono and muffled',
    small: 'Like a small speaker: mono, thin and boxy',
  };
  const SOUND_EFFECT_LEVELS = { fm: 1.06, am: 1.2, small: 1.45 };   // brings each effect back to the tape's loudness

  function createSoundEffects(context) {
    const filter = (type, hz, q, gainDb = 0) => {
      const node = context.createBiquadFilter();
      node.type = type; node.frequency.value = hz; node.Q.value = q; node.gain.value = gainDb;
      return node;
    };
    const steepFilter = (type, hz) => [filter(type, hz, -5.33), filter(type, hz, 2.32)];   // together 24 dB per octave
    const mono = () => {
      const node = context.createGain();
      node.channelCount = 1; node.channelCountMode = 'explicit';
      return node;
    };
    const speakerDistortion = () => {
      const node = context.createWaveShaper();
      node.curve = Float32Array.from({ length: 4097 }, (_, index) => Math.tanh(3 * (index / 2048 - 1)) / 3);
      node.oversample = '2x';
      return node;
    };
    const input = context.createGain(), output = context.createGain();
    const chain = (key, nodes) => {
      const level = context.createGain();
      level.gain.value = SOUND_EFFECT_LEVELS[key];
      [...nodes, level, output].reduce((from, to) => { from.connect(to); return to; });
      return nodes[0];
    };
    input.connect(output);
    return {
      input, output, current: 'off',
      starts: {
        off: output,
        fm: chain('fm', [filter('highpass', 50, -3), ...steepFilter('lowpass', 12000)]),
        am: chain('am', [mono(), filter('highpass', 120, -3), ...steepFilter('lowpass', 4500)]),
        small: chain('small', [mono(), ...steepFilter('highpass', 280), filter('peaking', 1100, 1.2, 6), speakerDistortion(), filter('peaking', 2600, 2, 3), ...steepFilter('lowpass', 5500)]),
      },
    };
  }

  const chosenSoundEffect = () => (settings.audioOn ? settings.soundEffect : 'off');
  const applySoundEffect = () => useSoundEffect(audioGraph.soundEffects, chosenSoundEffect());
  function useSoundEffect(soundEffects, effect) {
    if (effect === soundEffects.current) return;
    soundEffects.current = effect;
    soundEffects.input.disconnect();
    soundEffects.input.connect(soundEffects.starts[effect]);
  }

  // The popup's Sound effect choices.
  function buildSoundEffectControls() {
    const head = el('div', 'cc-panel-head', 'Sound effect');
    head.title = 'Makes the tape sound like a radio or a small speaker';
    const choices = el('div', 'delve-seg');
    SOUND_EFFECTS.forEach(([key, name]) => {
      const button = el('button', 'popup-toggle-btn', name);
      button.type = 'button'; button.dataset.soundEffect = key; button.title = SOUND_EFFECT_TIPS[key];
      button.addEventListener('click', () => setSettings({ soundEffect: key }));
      choices.append(button);
    });
    return [head, choices];
  }
  function syncSoundEffectControls(panel) {
    panel.querySelectorAll('[data-sound-effect]').forEach(button => {
      const isChosen = button.dataset.soundEffect === settings.soundEffect;
      button.setAttribute('aria-pressed', String(isChosen));
      button.classList.toggle('popup-toggle-btn--on', isChosen);
    });
  }
