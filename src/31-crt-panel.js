  function applyCrt() {
    syncCrtPanel();
    ensureCrt();
    if (crt) layoutCrt();
  }

  function setCrtTab(tab) {
    crtTab = tab;
    syncCrtPanel();
    keepPanelInWindow(crtPanel);
  }

  function syncCrtPanel() {
    if (!crtPanel) return;
    crtPanel.querySelectorAll('[data-crt-tab]').forEach(button => {
      const on = button.dataset.crtTab === crtTab;
      button.setAttribute('aria-pressed', String(on));
      button.classList.toggle('popup-toggle-btn--on', on);
    });
    crtPanel.querySelectorAll('[data-crt-section]').forEach(section => { section.hidden = section.dataset.crtSection !== crtTab; });
    CRT_PANEL_SLIDERS.forEach(([key, , range]) => {
      const slider = crtPanel.querySelector('input[data-crt="' + key + '"]');
      slider.value = settings[key];
      slider.style.setProperty('--volume-pct', (settings[key] - range.min) / (range.max - range.min) * 100 + '%');
      const sign = range.min < 0 && settings[key] > 0 ? '+' : '';
      crtPanel.querySelector('[data-crt-value="' + key + '"]').textContent = sign + settings[key] + (range.unit || '%');
    });
    crtPanel.querySelectorAll('[data-crt-choice]').forEach(button => {
      const on = settings[button.dataset.crtChoice] === button.dataset.crtKey;
      button.setAttribute('aria-pressed', String(on));
      button.classList.toggle('popup-toggle-btn--on', on);
    });
    syncCrtPresets();
    crtPanel.querySelectorAll('.delve-group-head').forEach(heading => {
      const open = !settings.crtClosed.includes(heading.dataset.group);
      heading.setAttribute('aria-expanded', String(open));
      crtPanel.querySelector('.delve-group-body[data-group="' + heading.dataset.group + '"]').hidden = !open;
    });
  }
  function syncCrtPresets() {
    const list = crtPanel.querySelector('[data-crt-preset-list]');
    if (!list) return;
    list.replaceChildren();
    if (!settings.crtPresets.length) {
      const empty = document.createElement('p');
      empty.className = 'delve-crt-empty'; empty.textContent = 'No presets yet. Set the look on Advanced, then name and save it here.';
      list.append(empty);
      return;
    }
    settings.crtPresets.forEach(preset => {
      const row = document.createElement('div');
      row.className = 'delve-crt-preset';
      const apply = document.createElement('button');
      apply.type = 'button'; apply.className = 'popup-toggle-btn'; apply.textContent = preset.name; apply.title = 'Apply ' + preset.name;
      const matches = CRT_LOOK_KEYS.every(key => settings[key] === preset.values[key]);
      apply.setAttribute('aria-pressed', String(matches));
      apply.classList.toggle('popup-toggle-btn--on', matches);
      apply.addEventListener('click', () => setSettings(preset.values));
      const remove = document.createElement('button');
      remove.type = 'button'; remove.className = 'popup-toggle-btn'; remove.textContent = '×';
      remove.setAttribute('aria-label', 'Delete ' + preset.name); remove.title = 'Delete ' + preset.name;
      remove.addEventListener('click', () => setSettings({ crtPresets: settings.crtPresets.filter(saved => saved !== preset) }));
      row.append(apply, remove);
      list.append(row);
    });
  }
  // What each group holds, in order: a slider's saved name, or [saved name, label, choices] for a row of choices.
  function crtGroupRows(group) {
    const pictureSliders = CRT_PICTURE_SLIDERS.map(([key]) => key);
    return {
      scanlines: ['crtScan', 'crtBeam', 'crtBloom', 'crtFringe', ['crtLineBend', 'Follow curve', CRT_BEND_CHOICES]],
      phosphor: [['crtPhosphor', 'Phosphor', CRT_PHOSPHORS], 'crtAfterglow', 'crtBurnIn'],
      mask: ['crtMask',['crtMaskType', 'Type', CRT_MASK_TYPES], ['crtMaskBend', 'Follow curve', CRT_BEND_CHOICES]],
      screen: ['crtCurve', ['crtDeflection', 'Deflection angle', CRT_DEFLECTIONS], 'crtCorner', 'crtVignette'],
      signal: [['crtSignal', 'Type', CRT_SIGNALS], 'crtGhost', 'crtGhostOffset'],
      tuner: [['crtTuner', 'Type', CRT_TUNERS]],
      glass: ['crtDiffusion', 'crtHalation', 'crtGlassThickness', 'crtTint', ['crtTintColor', 'Tint color', CRT_TINTS], 'crtScratches', 'crtScratchCount'],
      cabinet: [['crtCabinet', 'Cabinet', CRT_CABINET_CHOICES]].concat(CRT_CABINET_SLIDERS.map(([key]) => key)),
      picture: pictureSliders.concat([['crtAspect', 'Aspect ratio', CRT_ASPECTS], ['crtFit', 'Picture fit', PICTURE_CROP_FITS]]),
    }[group];
  }
  function buildCrtPanel() {
    crtPanel = document.createElement('div');
    crtPanel.className = 'cc-panel delve-crt-panel';
    crtPanel.hidden = true;
    const addSlider = (body, key) => {
      const [, name, range] = CRT_PANEL_SLIDERS.find(([sliderKey]) => sliderKey === key);
      const row = document.createElement('label');
      row.className = 'delve-crt-slider';
      const label = document.createElement('span');
      label.textContent = name;
      const value = document.createElement('span');
      value.dataset.crtValue = key;
      const slider = document.createElement('input');
      slider.type = 'range'; slider.className = 'player-volume-slider delve-slider'; slider.dataset.crt = key;
      slider.min = range.min; slider.max = range.max; slider.step = range.step;
      slider.addEventListener('input', () => setSettings({ [key]: Number(slider.value) }));
      row.append(label, slider, value);
      body.append(row);
    };
    const addChoice = (body, setting, name, choices) => {
      const row = document.createElement('div');
      row.className = 'delve-row' + (choices.length > 3 ? ' delve-crt-stack' : '');
      const label = document.createElement('span');
      label.className = 'delve-label'; label.textContent = name;
      const seg = document.createElement('div');
      seg.className = 'delve-seg';
      choices.forEach(([key, text]) => {
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'popup-toggle-btn'; button.textContent = text;
        button.dataset.crtChoice = setting; button.dataset.crtKey = key;
        button.addEventListener('click', () => setSettings({ [setting]: key }));
        seg.append(button);
      });
      row.append(label, seg);
      body.append(row);
    };
    const tabs = document.createElement('div');
    tabs.className = 'delve-seg delve-crt-tabs';
    CRT_TABS.forEach(([tab, text]) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'popup-toggle-btn'; button.textContent = text; button.dataset.crtTab = tab;
      button.addEventListener('click', () => setCrtTab(tab));
      tabs.append(button);
    });
    const presets = document.createElement('div');
    presets.dataset.crtSection = 'presets';
    const saveRow = document.createElement('div');
    saveRow.className = 'delve-crt-save';
    const nameInput = document.createElement('input');
    nameInput.type = 'text'; nameInput.maxLength = CRT_PRESET_NAME_MAX; nameInput.placeholder = 'Preset name'; nameInput.setAttribute('aria-label', 'Preset name');
    const saveButton = document.createElement('button');
    saveButton.type = 'button'; saveButton.className = 'popup-toggle-btn'; saveButton.textContent = 'Save';
    const savePreset = () => {
      const name = nameInput.value.trim();
      if (!name) return;
      const values = {};
      CRT_LOOK_KEYS.forEach(key => { values[key] = settings[key]; });
      setSettings({ crtPresets: settings.crtPresets.filter(preset => preset.name !== name).concat({ name, values }) });
      nameInput.value = '';
    };
    saveButton.addEventListener('click', savePreset);
    ['keydown', 'keyup', 'keypress'].forEach(type => nameInput.addEventListener(type, event => event.stopPropagation()));   // typing must not trigger the site's keys
    const presetList = document.createElement('div');
    presetList.dataset.crtPresetList = '';
    saveRow.append(nameInput, saveButton);
    presets.append(saveRow, presetList);
    const advanced = document.createElement('div');
    advanced.dataset.crtSection = 'advanced';
    crtPanel.append(tabs, presets, advanced);
    CRT_GROUPS.forEach(([group, name]) => {
      const heading = document.createElement('button');
      heading.type = 'button';
      heading.className = 'delve-group-head';
      heading.dataset.group = group;
      heading.textContent = name;
      heading.insertAdjacentHTML('beforeend', GROUP_ARROW);
      heading.addEventListener('click', () => {
        const closed = settings.crtClosed.includes(group);
        setSettings({ crtClosed: closed ? settings.crtClosed.filter(key => key !== group) : settings.crtClosed.concat(group) });
        if (!crtPanel.hidden) keepPanelInWindow(crtPanel);
      });
      const body = document.createElement('div');
      body.className = 'delve-group-body';
      body.dataset.group = group;
      crtGroupRows(group).forEach(row => { if (typeof row === 'string') addSlider(body, row); else addChoice(body, ...row); });
      advanced.append(heading, body);
    });
    syncCrtPanel();
  }
  function setCrtPanelOpen(open) {
    if (!crtPanel) return;
    crtPanel.hidden = !open;
    if (open) keepPanelInWindow(crtPanel);
    crtPanel.parentElement.classList.toggle('subtitle-ctl--open', open);
    crtPanel.parentElement.querySelector('#delve-crt').setAttribute('aria-expanded', open);
  }
  document.addEventListener('mousedown', event => {
    if (crtPanel && !crtPanel.hidden && !event.target.closest('.delve-crt-ctl')) setCrtPanelOpen(false);
  }, true);

  function ensureCrt() {
    const stage = document.querySelector('.app--watch .stage--watch');
    const wrap = stage && stage.querySelector('.stage-video-wrap');
    const video = wrap && wrap.querySelector('video');
    const bar = stage && stage.querySelector('.stage-volume-bar');
    if (!settings.crtOn || !video || !bar) {
      if (settings.crtOn && stage) warnMissing(video ? '.stage-volume-bar' : '.stage-video-wrap video', 'Tube');
      setCrtPanelOpen(false);
      document.querySelector('.delve-crt-ctl')?.remove();
      unmountCrt();
      return;
    }
    let ctl = document.querySelector('.delve-crt-ctl');
    if (!ctl) {
      ctl = document.createElement('span');
      ctl.className = 'subtitle-ctl keys-more-item delve-crt-ctl';
      const button = document.createElement('button');
      button.id = 'delve-crt'; button.type = 'button'; button.className = 'popup-toggle-btn';;
      setKeyIcon(button, 'tube', 'Tube', 'Tube: CRT look, with scanlines, mask, curvature, corners, vignette, the tuner, the glass, the cabinet, and the picture settings');
      button.setAttribute('aria-expanded', 'false');
      if (!crtPanel) buildCrtPanel();
      button.addEventListener('click', () => setCrtPanelOpen(crtPanel.hidden));
      ctl.append(button, crtPanel);
    }
    placePictureKey(bar, ctl);
    mountCrt(wrap, video);
  }

