  // ---------------------------------------------------------------------------
  // Audio: equalizer. Five filters between the volume boost and hiss reduction; a band at 0 dB passes the sound unchanged,
  // as do all bands with Audio tweaks off. Bands and saved values are in EQ_BANDS (settings).
  // ---------------------------------------------------------------------------
  const EQ_PEAKING_Q = 0.9;   // about an octave and a half wide
  const EQ_PRESETS = [   // name, dB for each of EQ_BANDS in order, tooltip
    ['Flat', [0, 0, 0, 0, 0], 'All bands at 0 dB: the sound as recorded'],
    ['Voice', [-4, -2, 1, 5, 1], 'Clearer speech, less rumble'],
    ['Warm', [4, 2, 0, -1, -3], 'Fuller lows, softer highs'],
    ['Bright', [-1, -1, 0, 2, 5], 'Crisper highs'],
    ['Bass', [6, 2, 0, 0, 0], 'More low end'],
  ];
  const EQ_BAND_TIPS = { eqBass: 'Deep low end', eqLow: 'Body and warmth', eqMid: 'The middle of most sounds', eqVoice: 'Speech clarity', eqTreble: 'Brightness and detail' };

  const presetValues = values => Object.fromEntries(EQ_BANDS.map(([key], i) => [key, values[i]]));
  const activePresetName = () => (EQ_PRESETS.find(([, values]) => EQ_BANDS.every(([key], i) => settings[key] === values[i])) || [''])[0];
  const bandFrequencyLabel = hz => (hz >= 1000 ? hz / 1000 + ' kHz' : hz + ' Hz');
  const decibelLabel = db => (db > 0 ? '+' : '') + db + ' dB';

  function createEqualizer(context) {
    const filters = EQ_BANDS.map(([, , hz, type]) => {
      const filter = context.createBiquadFilter();
      filter.type = type; filter.frequency.value = hz;
      if (type === 'peaking') filter.Q.value = EQ_PEAKING_Q;
      return filter;
    });
    for (let i = 1; i < filters.length; i++) filters[i - 1].connect(filters[i]);
    return filters;
  }

  function applyEqualizer() {
    const { context, equalizer } = audioGraph;
    EQ_BANDS.forEach(([key], i) => equalizer[i].gain.setTargetAtTime(settings.audioOn ? settings[key] : 0, context.currentTime, 0.02));
  }

  // The popup's Equalizer part: a heading that folds it (closed on each page load), then presets and one slider per band.
  let equalizerOpen = false;
  function buildEqualizerControls() {
    const heading = document.createElement('button');
    heading.type = 'button'; heading.className = 'delve-group-head'; heading.dataset.eqHead = '';
    heading.title = 'Shapes the tone band by band; click to show or hide';
    const presetName = document.createElement('span');
    presetName.className = 'delve-eq-preset-name';
    heading.append('Equalizer', presetName);
    heading.insertAdjacentHTML('beforeend', GROUP_ARROW);
    heading.addEventListener('click', () => {
      equalizerOpen = !equalizerOpen;
      syncAudioPanel();
      keepPanelInWindow(audioPanel);
    });
    const body = document.createElement('div');
    body.className = 'delve-group-body'; body.dataset.eqBody = '';
    const presets = document.createElement('div');
    presets.className = 'delve-seg';
    EQ_PRESETS.forEach(([name, values, tip]) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'popup-toggle-btn'; button.dataset.eqPreset = name; button.textContent = name; button.title = tip;
      button.addEventListener('click', () => setSettings(presetValues(values)));
      presets.append(button);
    });
    body.append(presets);
    // Vertical sliders: the site's horizontal slider turned a quarter, so its fill and thumb follow every palette and skin.
    const bands = document.createElement('div');
    bands.className = 'delve-eq-bands';
    EQ_BANDS.forEach(([key, label, hz]) => {
      const band = document.createElement('label');
      band.className = 'delve-eq-band'; band.title = EQ_BAND_TIPS[key];
      const value = document.createElement('span');
      value.dataset.eqValue = key;
      const track = document.createElement('span');
      track.className = 'delve-eq-track';
      const slider = document.createElement('input');
      slider.type = 'range'; slider.className = 'player-volume-slider delve-slider'; slider.dataset.eqBand = key;
      slider.min = EQ_RANGE.min; slider.max = EQ_RANGE.max; slider.step = EQ_RANGE.step;
      slider.addEventListener('input', () => setSettings({ [key]: Number(slider.value) }));
      track.append(slider);
      const name = document.createElement('span');
      name.className = 'delve-eq-name';
      const frequency = document.createElement('small');
      frequency.textContent = bandFrequencyLabel(hz);
      name.append(label, frequency);
      band.append(value, track, name);
      bands.append(band);
    });
    body.append(bands);
    return [heading, body];
  }

  function syncEqualizerControls(panel) {
    const preset = activePresetName();
    panel.querySelector('[data-eq-head]').setAttribute('aria-expanded', String(equalizerOpen && !panel.hidden));   // a closed panel must not say so, see syncCrtGroups()
    panel.querySelector('[data-eq-body]').hidden = !equalizerOpen;
    panel.querySelector('.delve-eq-preset-name').textContent = preset || 'Custom';
    panel.querySelectorAll('[data-eq-preset]').forEach(button => {
      const on = button.dataset.eqPreset === preset;
      button.setAttribute('aria-pressed', String(on));
      button.classList.toggle('popup-toggle-btn--on', on);
    });
    EQ_BANDS.forEach(([key]) => {
      const slider = panel.querySelector(`input[data-eq-band="${key}"]`);
      slider.value = settings[key];
      slider.style.setProperty('--volume-pct', (settings[key] - EQ_RANGE.min) / (EQ_RANGE.max - EQ_RANGE.min) * 100 + '%');
      panel.querySelector(`[data-eq-value="${key}"]`).textContent = decibelLabel(settings[key]);
    });
  }
