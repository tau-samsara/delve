  // ---------------------------------------------------------------------------
  // Audio: Bass boost. A compressed copy of the lows is added to the sound, so quiet bass is lifted most and loud bass little.
  // Between the equalizer and hiss reduction; at 0% the sound passes unchanged.
  // ---------------------------------------------------------------------------
  const BASS_BOOST_LOW_HZ = 30, BASS_BOOST_HIGH_HZ = 120;
  const BASS_BOOST_FULL_LIFT = 0.64;   // the copy's gain at 100%: about +10 dB for quiet bass, +4 dB for loud
  const BASS_COPY_DELAY_SECONDS = 0.0065;   // the compressor and filters make the copy this late; in step, the two don't cancel out

  function createBassBoost(context) {
    const input = context.createGain(), output = context.createGain(), lift = context.createGain();
    const delayedSound = context.createDelay(0.1);
    delayedSound.delayTime.value = BASS_COPY_DELAY_SECONDS;
    const highpass = context.createBiquadFilter(), lowpass = context.createBiquadFilter();
    highpass.type = 'highpass'; highpass.frequency.value = BASS_BOOST_LOW_HZ; highpass.Q.value = -3;
    lowpass.type = 'lowpass'; lowpass.frequency.value = BASS_BOOST_HIGH_HZ; lowpass.Q.value = -3;
    const compressor = context.createDynamicsCompressor();
    compressor.threshold.value = -30; compressor.knee.value = 10; compressor.ratio.value = 4;
    compressor.attack.value = 0.01; compressor.release.value = 0.2;
    lift.gain.value = 0;
    input.connect(output);
    delayedSound.connect(output);
    highpass.connect(lowpass); lowpass.connect(compressor); compressor.connect(lift); lift.connect(output);
    return { context, input, output, delayedSound, highpass, lift, on: false };
  }

  const bassBoostStrength = () => (settings.audioOn ? settings.bassBoost / 100 : 0);
  const applyBassBoost = () => useBassBoost(audioGraph.bassBoost, bassBoostStrength());
  function useBassBoost(bassBoost, strength) {
    bassBoost.lift.gain.setTargetAtTime(strength * BASS_BOOST_FULL_LIFT, bassBoost.context.currentTime, 0.02);
    const isOn = strength > 0;
    if (isOn === bassBoost.on) return;
    bassBoost.on = isOn;
    bassBoost.input.disconnect();
    (isOn ? [bassBoost.delayedSound, bassBoost.highpass] : [bassBoost.output]).forEach(next => bassBoost.input.connect(next));
  }

  const bassBoostLabel = percent => (percent ? percent + '%' : 'Off');

  // The popup's Bass boost slider.
  function buildBassBoostControls() {
    const label = el('label', 'cc-panel-head', 'Bass boost');
    label.title = 'Lifts quiet bass most and loud bass little, so weak lows get fuller without booming';
    const value = el('span');
    value.dataset.bassBoostValue = '';
    label.append(value);
    const slider = el('input', 'player-volume-slider delve-slider');
    slider.type = 'range'; slider.dataset.bassBoost = ''; slider.title = label.title; slider.setAttribute('aria-label', 'Bass boost');
    slider.min = BASS_BOOST_RANGE.min; slider.max = BASS_BOOST_RANGE.max; slider.step = BASS_BOOST_RANGE.step;
    slider.addEventListener('input', () => setSettings({ bassBoost: Number(slider.value) }));
    return [label, slider];
  }
  function syncBassBoostControls(panel) {
    const slider = panel.querySelector('input[data-bass-boost]');
    slider.value = settings.bassBoost;
    slider.style.setProperty('--volume-pct', settings.bassBoost + '%');
    panel.querySelector('[data-bass-boost-value]').textContent = bassBoostLabel(settings.bassBoost);
  }
