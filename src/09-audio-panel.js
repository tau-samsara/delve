  let audioPanel = null;
  const AUDIO_TABS = [['volume', 'Volume'], ['sound', 'Sound'], ['effects', 'Effects']];
  const MONO_CHOICE_TIPS = {
    off: 'Plays both sides as recorded',
    auto: 'Listens to each new tape for a silent or weak side, then plays Left, Right, Mix or stereo; plays Mix until it knows',
    left: 'Plays the left side in both ears',
    mix: 'Plays both sides mixed together in both ears',
    right: 'Plays the right side in both ears',
  };
  const HISS_CHOICE_TIPS = {
    off: 'Plays the highs as recorded',
    light: 'Turns the highs above 6 kHz down to soften tape hiss',
    strong: 'Cuts everything above 4.8 kHz, for loud hiss or buzz',
    removed: 'Learns the steady noise under the show and takes it out',
  };
  const AUDIO_TAB_TIPS = { volume: 'Boost, leveling and night mode', sound: 'Tape fixes, equalizer, mono and sync', effects: 'Radio, speaker and low-quality sounds, reverb, bass, stereo and silent film sound' };
  let audioTab = 'volume';   // not saved: each page load opens on Volume
  function setAudioTab(tab) {
    audioTab = tab;
    syncAudioPanel();
    keepPanelInWindow(audioPanel);
  }
  function syncAudioPanel() {
    cableAudioChanged();
    if (!audioPanel) return;
    audioPanel.querySelectorAll('[data-audio-tab]').forEach(button => {
      const on = button.dataset.audioTab === audioTab;
      button.setAttribute('aria-pressed', String(on));
      button.classList.toggle('popup-toggle-btn--on', on);
    });
    audioPanel.querySelectorAll('[data-audio-section]').forEach(section => { section.hidden = section.dataset.audioSection !== audioTab; });
    const slider = audioPanel.querySelector('input');
    slider.value = settings.boost;
    slider.style.setProperty('--volume-pct', (settings.boost - BOOST_RANGE.min) / (BOOST_RANGE.max - BOOST_RANGE.min) * 100 + '%');
    audioPanel.querySelector('[data-audio-value]').textContent = settings.boost + '%';
    const nightToggle = audioPanel.querySelector('[data-audio-night]');
    nightToggle.textContent = settings.night ? 'On' : 'Off';
    nightToggle.setAttribute('aria-pressed', String(settings.night));
    nightToggle.classList.toggle('popup-toggle-btn--on', settings.night);
    audioPanel.querySelectorAll('[data-hiss-choice]').forEach(button => {
      const on = button.dataset.hissChoice === settings.hiss;
      button.setAttribute('aria-pressed', String(on));
      button.classList.toggle('popup-toggle-btn--on', on);
    });
    const syncSlider = audioPanel.querySelector('input[data-sync]');
    syncSlider.value = settings.syncMs;
    syncSlider.style.setProperty('--volume-pct', (settings.syncMs - SYNC_RANGE.min) / (SYNC_RANGE.max - SYNC_RANGE.min) * 100 + '%');
    audioPanel.querySelector('[data-sync-value]').textContent = (settings.syncMs > 0 ? '+' : '') + settings.syncMs + ' ms';
    const levelToggle = audioPanel.querySelector('[data-audio-level]');
    levelToggle.textContent = settings.level ? 'On' : 'Off';
    levelToggle.setAttribute('aria-pressed', String(settings.level));
    levelToggle.classList.toggle('popup-toggle-btn--on', settings.level);
    const bumpToggle = audioPanel.querySelector('[data-audio-bump]');
    bumpToggle.textContent = settings.bumpMatch ? 'On' : 'Off';
    bumpToggle.setAttribute('aria-pressed', String(settings.bumpMatch));
    bumpToggle.classList.toggle('popup-toggle-btn--on', settings.bumpMatch);
    const levelSlider = audioPanel.querySelector('input[data-level-target]');
    levelSlider.value = settings.levelTarget;
    levelSlider.style.setProperty('--volume-pct', (settings.levelTarget - LEVEL_RANGE.min) / (LEVEL_RANGE.max - LEVEL_RANGE.min) * 100 + '%');
    audioPanel.querySelector('[data-level-value]').textContent = settings.levelTarget + ' LUFS';
    audioPanel.querySelectorAll('[data-mono-choice]').forEach(button => {
      const choice = button.dataset.monoChoice;
      const on = choice === (settings.mono ? settings.monoSource : 'off');
      button.setAttribute('aria-pressed', String(on));
      button.classList.toggle('popup-toggle-btn--on', on);
    });
    syncLevelHoldControls(audioPanel);
    syncHumControls(audioPanel);
    syncBassBoostControls(audioPanel);
    syncEqualizerControls(audioPanel);
    syncStereoControls(audioPanel);
    syncSoundEffectControls(audioPanel);
    syncDigitalCompressionControls(audioPanel);
    syncReverbControls(audioPanel);
    syncMusicOverlayControl(audioPanel);
    syncProjectorHumControl(audioPanel);
  }
  function chooseMono(key) {
    if (key === 'auto') startMonoDetection();
    setSettings(key === 'off' ? { mono: false } : { mono: true, monoSource: key });
  }
  function buildAudioPanel() {
    audioPanel = document.createElement('div');
    audioPanel.className = 'cc-panel delve-audio-panel';
    audioPanel.hidden = true;
    const label = document.createElement('label');
    label.className = 'cc-panel-head';
    const value = document.createElement('span');
    value.dataset.audioValue = '';
    const slider = document.createElement('input');
    slider.type = 'range'; slider.className = 'player-volume-slider delve-slider';
    slider.min = BOOST_RANGE.min; slider.max = BOOST_RANGE.max; slider.step = BOOST_RANGE.step;
    slider.addEventListener('input', () => setSettings({ boost: Number(slider.value) }));
    label.append('Volume boost', value);
    const monoHead = document.createElement('div');
    monoHead.className = 'cc-panel-head';
    monoHead.append('Mono');
    const monoChoices = document.createElement('div');
    monoChoices.className = 'delve-seg';
    [['off', 'Off'], ...MONO_SOURCES].forEach(([key, name]) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'popup-toggle-btn'; button.dataset.monoChoice = key; button.textContent = name;
      button.title = MONO_CHOICE_TIPS[key];
      button.addEventListener('click', () => chooseMono(key));
      monoChoices.append(button);
    });
    const levelHead = document.createElement('div');
    levelHead.className = 'cc-panel-head';
    const levelToggle = document.createElement('button');
    levelToggle.type = 'button'; levelToggle.className = 'popup-toggle-btn'; levelToggle.dataset.audioLevel = '';
    levelToggle.addEventListener('click', () => setSettings({ level: !settings.level }));
    levelHead.append('Leveling', levelToggle);
    const targetLabel = document.createElement('label');
    targetLabel.className = 'cc-panel-head';
    const targetValue = document.createElement('span');
    targetValue.dataset.levelValue = '';
    const targetSlider = document.createElement('input');
    targetSlider.type = 'range'; targetSlider.className = 'player-volume-slider delve-slider'; targetSlider.dataset.levelTarget = '';
    targetSlider.min = LEVEL_RANGE.min; targetSlider.max = LEVEL_RANGE.max; targetSlider.step = LEVEL_RANGE.step;
    targetSlider.addEventListener('input', () => setSettings({ levelTarget: Number(targetSlider.value) }));
    targetLabel.append('Target loudness', targetValue);
    const bumpHead = document.createElement('div');
    bumpHead.className = 'cc-panel-head';
    const bumpToggle = document.createElement('button');
    bumpToggle.type = 'button'; bumpToggle.className = 'popup-toggle-btn'; bumpToggle.dataset.audioBump = '';
    bumpToggle.addEventListener('click', () => setSettings({ bumpMatch: !settings.bumpMatch }));
    bumpHead.append('Bumps match tape', bumpToggle);
    const syncLabel = document.createElement('label');
    syncLabel.className = 'cc-panel-head';
    const syncValue = document.createElement('span');
    syncValue.dataset.syncValue = '';
    const syncSlider = document.createElement('input');
    syncSlider.type = 'range'; syncSlider.className = 'player-volume-slider delve-slider'; syncSlider.dataset.sync = '';
    syncSlider.min = SYNC_RANGE.min; syncSlider.max = SYNC_RANGE.max; syncSlider.step = SYNC_RANGE.step;
    // Each refetch stalls the picture, so wait for the release (change) or a pause in the dragging.
    syncSlider.addEventListener('input', () => { setSettings({ syncMs: Number(syncSlider.value) }); resyncAudioStream(SYNC_IDLE_MS); });
    syncSlider.addEventListener('change', () => resyncAudioStream(0));
    syncLabel.append('Audio sync', syncValue);
    const nightHead = document.createElement('div');
    nightHead.className = 'cc-panel-head';
    const nightToggle = document.createElement('button');
    nightToggle.type = 'button'; nightToggle.className = 'popup-toggle-btn'; nightToggle.dataset.audioNight = '';
    nightToggle.addEventListener('click', () => setSettings({ night: !settings.night }));
    nightHead.append('Night mode', nightToggle);
    const hissHead = document.createElement('div');
    hissHead.className = 'cc-panel-head';
    hissHead.append('Hiss reduction');
    const hissChoices = document.createElement('div');
    hissChoices.className = 'delve-seg';
    HISS_CHOICES.forEach(([key, name]) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'popup-toggle-btn'; button.dataset.hissChoice = key; button.textContent = name;
      button.title = HISS_CHOICE_TIPS[key];
      button.addEventListener('click', () => setSettings({ hiss: key }));
      hissChoices.append(button);
    });
    const describe = (text, ...elements) => elements.forEach(element => { element.title = text; });
    describe('Louder or quieter than the player\'s own volume allows; 100% leaves it as it is', label, slider);
    describe('Evens out loudness: quiet channels are lifted and loud ones turned down toward the target', levelHead);
    describe('The loudness Leveling aims for; higher is louder', targetLabel, targetSlider);
    describe('Leveling brings bumps to the same loudness as the show, not the site\'s 10.5 dB lower', bumpHead);
    describe('Pulls loud moments down toward quiet ones, for listening at low volume', nightHead);
    describe('Softens or removes steady tape noise', hissHead);
    describe('Plays one side, or both mixed, in both ears, for tapes with sound on one side only', monoHead);
    describe('Moves the sound earlier (-) or later (+) to match the picture', syncLabel, syncSlider);
    const tabs = document.createElement('div');
    tabs.className = 'delve-seg delve-audio-tabs';
    AUDIO_TABS.forEach(([tab, text]) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'popup-toggle-btn'; button.textContent = text; button.dataset.audioTab = tab; button.title = AUDIO_TAB_TIPS[tab];
      button.addEventListener('click', () => setAudioTab(tab));
      tabs.append(button);
    });
    const volumeSection = document.createElement('div');
    volumeSection.dataset.audioSection = 'volume';
    volumeSection.append(label, slider, levelHead, ...buildLevelHoldControls(), targetLabel, targetSlider, bumpHead, nightHead);
    const soundSection = document.createElement('div');
    soundSection.dataset.audioSection = 'sound';
    soundSection.append(hissHead, hissChoices, ...buildHumControls(), ...buildEqualizerControls(), monoHead, monoChoices, syncLabel, syncSlider);
    const effectsSection = document.createElement('div');
    effectsSection.dataset.audioSection = 'effects';
    effectsSection.append(...buildSoundEffectControls(), ...buildDigitalCompressionControls(), ...buildReverbControls(), ...buildBassBoostControls(), ...buildStereoControls(), buildMusicOverlayControl(), buildProjectorHumControl());
    audioPanel.append(tabs, volumeSection, soundSection, effectsSection);
    syncAudioPanel();
  }
  function setAudioPanelOpen(open) {
    if (!audioPanel) return;
    audioPanel.hidden = !open;
    syncEqualizerControls(audioPanel);
    if (open) keepPanelInWindow(audioPanel);
    audioPanel.parentElement.classList.toggle('subtitle-ctl--open', open);
    audioPanel.parentElement.querySelector('#delve-audio').setAttribute('aria-expanded', open);
  }
  document.addEventListener('mousedown', e => {
    if (audioPanel && !audioPanel.hidden && !e.target.closest('.delve-audio-ctl')) setAudioPanelOpen(false);
  }, true);
  function ensureAudioButton() {
    const stage = document.querySelector('.app--watch .stage--watch');
    const bar = stage && stage.querySelector('.stage-volume-bar');
    if (!settings.audioOn || !stage || !bar) {
      if (settings.audioOn && stage) warnMissing('.stage-volume-bar', 'Audio tweaks');
      setAudioPanelOpen(false);
      document.querySelector('.delve-audio-ctl')?.remove();
      return;
    }
    let ctl = document.querySelector('.delve-audio-ctl');
    if (!ctl) {
      ctl = document.createElement('span');
      ctl.className = 'subtitle-ctl keys-more-item delve-audio-ctl';
      const button = document.createElement('button');
      button.id = 'delve-audio'; button.type = 'button'; button.className = 'popup-toggle-btn';;
      setKeyIcon(button, 'audio', 'Audio', 'Audio tweaks');
      button.setAttribute('aria-expanded', 'false');
      if (!audioPanel) buildAudioPanel();
      button.addEventListener('click', () => setAudioPanelOpen(audioPanel.hidden));
      ctl.append(button, audioPanel);
    }
    const muteButton = bar.querySelector(':scope > .player-mute-btn');
    if (ctl.parentElement !== bar || ctl.nextElementSibling !== muteButton) bar.insertBefore(ctl, muteButton);
  }
  function ensureAudio() {
    ensureAudioButton();
    ensureAudioStream();
  }
  function ensureAudioStream() {
    const video = document.querySelector('video');
    if (!video) return;
    if (!settings.audioOn) { restoreSiteStream(video); return; }
    applyMusicOverlay();
    applyProjectorHum();
    if (typeof MP4Box === 'undefined') { warnMissing('MP4Box', 'Audio tweaks'); return; }
    if (!audioWatchedVideos.has(video)) {
      audioWatchedVideos.add(video);
      new MutationObserver(() => { if (settings.audioOn || audioGraph) swapStreamIfNeeded(video); }).observe(video, { attributes: true, attributeFilter: ['src'] });
    }
    swapStreamIfNeeded(video);
  }
