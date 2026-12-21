  // ---------------------------------------------------------------------------
  // Audio: stereo width and pseudo-stereo, between the hiss shelf and night mode. The sound is split into mid (L+R)/2 and
  // side (L-R)/2; side is scaled by the width, then L = mid + side and R = mid - side. Pseudo-stereo adds a delayed,
  // band-limited copy of mid to side, so it lands in one speaker and is taken from the other: a mono tape spreads across
  // both, and the two still add up to the original when played in mono.
  // ---------------------------------------------------------------------------
  const PSEUDO_STEREO_AMOUNT = 0.45, PSEUDO_STEREO_DELAY_SEC = 0.013, PSEUDO_STEREO_LOW_HZ = 250, PSEUDO_STEREO_HIGH_HZ = 5000;
  const PSEUDO_STEREO_MIN_WIDTH = 0.5;   // pseudo-stereo keeps some spread even with the width turned down

  function createStereoStage(context) {
    const input = context.createGain();
    input.channelCount = 2; input.channelCountMode = 'explicit'; input.channelInterpretation = 'speakers';   // mono arrives as L = R
    const splitter = context.createChannelSplitter(2);
    const mid = context.createGain(), side = context.createGain(), rightInverted = context.createGain();
    mid.gain.value = 0.5; side.gain.value = 0.5; rightInverted.gain.value = -1;
    input.connect(splitter);
    splitter.connect(mid, 0); splitter.connect(mid, 1);
    splitter.connect(side, 0); splitter.connect(rightInverted, 1); rightInverted.connect(side);
    const width = context.createGain(), sideSum = context.createGain(), sideInverted = context.createGain();
    sideInverted.gain.value = -1;
    side.connect(width); width.connect(sideSum);
    const pseudoHighpass = context.createBiquadFilter(), pseudoLowpass = context.createBiquadFilter();
    pseudoHighpass.type = 'highpass'; pseudoHighpass.frequency.value = PSEUDO_STEREO_LOW_HZ;
    pseudoLowpass.type = 'lowpass'; pseudoLowpass.frequency.value = PSEUDO_STEREO_HIGH_HZ;
    const pseudoDelay = context.createDelay(0.1), pseudo = context.createGain();
    pseudoDelay.delayTime.value = PSEUDO_STEREO_DELAY_SEC; pseudo.gain.value = 0;
    mid.connect(pseudoHighpass); pseudoHighpass.connect(pseudoLowpass); pseudoLowpass.connect(pseudoDelay); pseudoDelay.connect(pseudo); pseudo.connect(sideSum);
    sideSum.connect(sideInverted);
    const merger = context.createChannelMerger(2), output = context.createGain();
    mid.connect(merger, 0, 0); sideSum.connect(merger, 0, 0);
    mid.connect(merger, 0, 1); sideInverted.connect(merger, 0, 1);
    merger.connect(output);
    return { input, output, width, pseudo };
  }

  function applyStereo() {
    const { context, stereo } = audioGraph;
    const width = settings.audioOn ? settings.stereoWidth / 100 : 1;
    const pseudo = settings.audioOn && settings.pseudoStereo ? PSEUDO_STEREO_AMOUNT * Math.max(width, PSEUDO_STEREO_MIN_WIDTH) : 0;
    stereo.width.gain.setTargetAtTime(width, context.currentTime, 0.02);
    stereo.pseudo.gain.setTargetAtTime(pseudo, context.currentTime, 0.02);
  }

  // The popup's Stereo width slider and Pseudo-stereo toggle.
  function buildStereoControls() {
    const widthLabel = document.createElement('label');
    widthLabel.className = 'cc-panel-head';
    const widthValue = document.createElement('span');
    widthValue.dataset.stereoWidthValue = '';
    widthLabel.append('Stereo width', widthValue);
    widthLabel.title = 'How far the sound spreads between the speakers: 0% is mono, 100% as recorded';
    const widthSlider = document.createElement('input');
    widthSlider.type = 'range'; widthSlider.className = 'player-volume-slider delve-slider'; widthSlider.dataset.stereoWidth = ''; widthSlider.title = widthLabel.title;
    widthSlider.min = STEREO_WIDTH_RANGE.min; widthSlider.max = STEREO_WIDTH_RANGE.max; widthSlider.step = STEREO_WIDTH_RANGE.step;
    widthSlider.addEventListener('input', () => setSettings({ stereoWidth: Number(widthSlider.value) }));
    const pseudoHead = document.createElement('div');
    pseudoHead.className = 'cc-panel-head';
    const pseudoToggle = document.createElement('button');
    pseudoToggle.type = 'button'; pseudoToggle.className = 'popup-toggle-btn'; pseudoToggle.dataset.pseudoStereo = '';
    pseudoToggle.addEventListener('click', () => setSettings({ pseudoStereo: !settings.pseudoStereo }));
    pseudoHead.append('Pseudo-stereo', pseudoToggle);
    pseudoHead.title = 'Spreads a mono tape across both speakers; it still sounds the same in mono';
    return [widthLabel, widthSlider, pseudoHead];
  }

  function syncStereoControls(panel) {
    const slider = panel.querySelector('input[data-stereo-width]');
    slider.value = settings.stereoWidth;
    slider.style.setProperty('--volume-pct', (settings.stereoWidth - STEREO_WIDTH_RANGE.min) / (STEREO_WIDTH_RANGE.max - STEREO_WIDTH_RANGE.min) * 100 + '%');
    panel.querySelector('[data-stereo-width-value]').textContent = settings.stereoWidth + '%';
    const toggle = panel.querySelector('[data-pseudo-stereo]');
    toggle.textContent = settings.pseudoStereo ? 'On' : 'Off';
    toggle.setAttribute('aria-pressed', String(settings.pseudoStereo));
    toggle.classList.toggle('popup-toggle-btn--on', settings.pseudoStereo);
  }
