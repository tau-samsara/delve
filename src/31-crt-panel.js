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
    CRT_COMBOS.forEach(([key]) => {
      const slider = crtPanel.querySelector('input[data-crt-combo="' + key + '"]');
      slider.value = settings[key];
      slider.style.setProperty('--volume-pct', settings[key] + '%');
    });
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
    crtPanel.querySelectorAll('[data-crt-decouple]').forEach(button => {
      const on = button.dataset.crtDecouple.split(' ').every(bendKey => settings[bendKey] === 'off');
      button.setAttribute('aria-pressed', String(on));
      button.classList.toggle('popup-toggle-btn--on', on);
    });
    crtPanel.querySelectorAll('[data-crt-toggle]').forEach(button => {
      const on = CRT_TOGGLES[button.dataset.crtToggle][2].some(([key, off]) => settings[key] > off);
      button.setAttribute('aria-pressed', String(on));
      button.classList.toggle('popup-toggle-btn--on', on);
    });
    syncCrtPresets();
    syncCrtGroups();
  }
  // In a closed panel no group says it is expanded: the site keeps its mini-picture away while anything on the player does.
  function syncCrtGroups() {
    crtPanel.querySelectorAll('.delve-group-head').forEach(heading => {
      const open = !settings.crtClosed.includes(heading.dataset.group);
      heading.setAttribute('aria-expanded', String(open && !crtPanel.hidden));
      crtPanel.querySelector('.delve-group-body[data-group="' + heading.dataset.group + '"]').hidden = !open;
    });
  }
  // Built-in screen looks from v3, in Tube's units. Each is CRT_BUILTIN_BASE plus its own changes; missing effects (overscan, reflections, wear) are left out, and none sets the lighting. They leave the cabinet alone unless marked 'both'.
  const CRT_BUILTIN_BASE = {
    crtScan: 80, crtBeam: 46, crtBloom: 50, crtFringe: 17, crtAfterglow: 10, crtBurnIn: 0, crtMask: 50, crtMaskType: 'grille', crtCurve: 12, crtCorner: 33, crtVignette: 25,
    crtDiffusion: 0, crtHalation: 20, crtGlassThickness: 1.4, crtTint: 0, crtTintColor: 'grey', crtScratches: 0, 
    crtSaturation: 100, crtGamma: 0, crtContrast: 100, crtWhitePoint: 6500, crtPhosphor: 'color', crtSignal: 'rgb', crtGhost: 0, crtGhostOffset: 6, crtTuner: 'tv', crtAspect: '4:3',
  };
  const CRT_BUILTINS = [
    ['Consumer TV', { crtHalation: 25, crtCorner: 40, crtVignette: 35, crtSaturation: 110, crtWhitePoint: 9300, crtSignal: 'composite', crtMaskType: 'shadow', crtMask: 45, crtScan: 70, crtBeam: 57, crtBloom: 65, crtCurve: 19, crtFringe: 33, crtAfterglow: 15, crtGhost: 5, crtTint: 12 }],
    ['Trinitron', { crtCorner: 27, crtSaturation: 105, crtWhitePoint: 9300, crtSignal: 'svideo', crtBeam: 49, crtCurve: 10, crtFringe: 20, crtTint: 10 }],
    ['Arcade cabinet', { crtHalation: 30, crtVignette: 30, crtSaturation: 115, crtGamma: 10, crtMaskType: 'slot', crtMask: 55, crtScan: 90, crtBeam: 40, crtBloom: 45, crtCurve: 18, crtFringe: 20, crtContrast: 110, crtTint: 25, crtTintColor: 'bronze', crtBurnIn: 25 }],
    ['Green terminal', { crtHalation: 35, crtCorner: 40, crtVignette: 30, crtSignal: 'composite', crtScan: 90, crtBloom: 45, crtCurve: 13, crtFringe: 0, crtContrast: 110, crtPhosphor: 'green', crtAfterglow: 150, crtTint: 20, crtTintColor: 'green', crtBurnIn: 40 }],
    ['Clean CRT', { crtCurve: 8, crtScan: 60, crtBeam: 57, crtBloom: 30, crtMask: 30, crtHalation: 10, crtFringe: 7, crtVignette: 15, crtTint: 5 }],
    ['Subtle scanlines', { crtCurve: 0, crtCorner: 0, crtMask: 0, crtScan: 50, crtBeam: 57, crtBloom: 20, crtHalation: 0, crtVignette: 0, crtFringe: 0 }],
    ["Tau's Tube", { crtScan: 46, crtBeam: 0, crtBloom: 0, crtFringe: 0, crtAfterglow: 0, crtMask: 54, crtCurve: 33, crtDeflection: '110', crtCorner: 21, crtVignette: 30, crtLineBend: 'off', crtMaskBend: 'off',
      crtDiffusion: 44, crtHalation: 12, crtGlassThickness: 2.8, crtTintColor: 'blue', crtScratchCount: 15,
      crtCabinet: 'on', crtBezel: 3, crtFace: 10, crtSlopeRadius: 45, crtSlopeThickness: 50, crtFrameGlow: 30, crtGlowSpecular: 65, crtGlowRate: 30,
      crtAmbient: 7, crtLightAngle: 55, crtGlare: 20, crtGlareSize: 50, crtGlareHaze: 25, crtShadowSharp: 35, crtShadowLength: 220, crtZoom: 107, crtAlignX: -1, crtFit: 'fit' }, 'both'],
  ].map(([name, changes, part = 'screen']) => ({ name, part, values: cleanCrtLook(Object.assign({}, CRT_BUILTIN_BASE, changes)) }));
  // Built-in cabinets: v3's presets differ only in bezel width, so these take their names from the sets that used them.
  const CRT_BUILTIN_CABINETS = [['No cabinet', { crtCabinet: 'off' }], ['Pro monitor', { crtCabinet: 'on', crtBezel: 4 }], ['Trinitron', { crtCabinet: 'on', crtBezel: 6 }], ['Terminal', { crtCabinet: 'on', crtBezel: 8 }], ['Consumer TV', { crtCabinet: 'on', crtBezel: 9 }], ['Arcade cabinet', { crtCabinet: 'on', crtBezel: 10 }]]
    .map(([name, changes]) => ({ name, values: cleanCrtLook(changes) }));
  const CRT_CABINET_KEYS = ['crtCabinet'].concat(CRT_CABINET_SLIDERS.map(([key]) => key));
  const CRT_PART_KEYS = { both: CRT_LOOK_KEYS, cabinet: CRT_CABINET_KEYS, screen: CRT_LOOK_KEYS.filter(key => !CRT_CABINET_KEYS.includes(key)) };
  const crtPresetsInUse = new WeakMap();   // a preset's button -> whether the look is that preset's now
  let crtOwnPresets = {};   // what the list of the viewer's own presets was made from
  function addPresetRow(list, preset, part, onDelete) {
    const row = document.createElement('div');
    row.className = 'delve-crt-preset';
    const apply = document.createElement('button');
    apply.type = 'button'; apply.className = 'popup-toggle-btn'; apply.textContent = preset.name; apply.title = 'Apply ' + preset.name;
    const keys = CRT_PART_KEYS[part];
    crtPresetsInUse.set(apply, () => keys.every(key => settings[key] === preset.values[key]));
    apply.addEventListener('click', () => setSettings(Object.fromEntries(keys.map(key => [key, preset.values[key]]))));
    row.append(apply);
    if (onDelete) {
      const remove = document.createElement('button');
      remove.type = 'button'; remove.className = 'popup-toggle-btn'; remove.textContent = '×';
      remove.setAttribute('aria-label', 'Delete ' + preset.name); remove.title = 'Delete ' + preset.name;
      remove.addEventListener('click', onDelete);
      row.append(remove);
    }
    list.append(row);
  }
  function syncCrtPresets() {
    const builtIn = crtPanel.querySelector('[data-crt-builtin-list]');
    const cabinets = crtPanel.querySelector('[data-crt-cabinet-list]');
    const mine = crtPanel.querySelector('[data-crt-preset-list]');
    if (!mine) return;
    if (!builtIn.firstChild) {
      CRT_BUILTINS.forEach(preset => addPresetRow(builtIn, preset, preset.part));
      CRT_BUILTIN_CABINETS.forEach(preset => addPresetRow(cabinets, preset, 'cabinet'));
    }
    syncCrtOwnPresets(mine);
    crtPanel.querySelectorAll('.delve-crt-preset > button:first-child').forEach(button => {
      const on = crtPresetsInUse.get(button)();
      button.setAttribute('aria-pressed', String(on));
      button.classList.toggle('popup-toggle-btn--on', on);
    });
  }
  function syncCrtOwnPresets(mine) {
    const { crtPresets: presets, crtPresetApply: part } = settings;
    if (crtOwnPresets.list === mine && crtOwnPresets.presets === presets && crtOwnPresets.part === part) return;
    crtOwnPresets = { list: mine, presets, part };
    mine.replaceChildren();
    if (!settings.crtPresets.length) {
      const empty = document.createElement('p');
      empty.className = 'delve-crt-empty'; empty.textContent = 'None yet. Set the look on Advanced, then name and save it here.';
      mine.append(empty);
      return;
    }
    settings.crtPresets.forEach(preset => addPresetRow(mine, preset, settings.crtPresetApply, () => setSettings({ crtPresets: settings.crtPresets.filter(saved => saved !== preset) })));
  }
  // What each group holds, in order: a slider's saved name, or [saved name, label, choices] for a row of choices.
  function crtGroupRows(group) {
    const pictureSliders = CRT_PICTURE_SLIDERS.map(([key]) => key);
    const lightingKeys = CRT_LIGHTING_SLIDERS.map(([key]) => key);   // the first seven are the room's light, the rest the reflection's
    return {
      scanlines: ['crtScan', 'crtBeam', 'crtBloom', 'crtFringe', ['crtLineBend', 'Follow curve', CRT_BEND_CHOICES]],
      phosphor: [['crtPhosphor', 'Phosphor', CRT_PHOSPHORS], 'crtAfterglow', 'crtBurnIn'],
      mask: ['crtMask',['crtMaskType', 'Type', CRT_MASK_TYPES], ['crtMaskBend', 'Follow curve', CRT_BEND_CHOICES]],
      screen: ['crtCurve', ['crtDeflection', 'Deflection angle', CRT_DEFLECTIONS], 'crtCorner', 'crtVignette'],
      signal: [['crtSignal', 'Type', CRT_SIGNALS], 'crtGhost', 'crtGhostOffset'],
      tuner: [['crtTuner', 'Type', CRT_TUNERS]],
      glass: ['crtDiffusion', 'crtHalation', 'crtGlassThickness', 'crtTint', ['crtTintColor', 'Tint color', CRT_TINTS], 'crtScratches', 'crtScratchCount', 'crtDust', 'crtSmudges'],
      cabinet: [['crtCabinet', 'Cabinet', CRT_CABINET_CHOICES]].concat(CRT_CABINET_SLIDERS.map(([key]) => key)),
      lighting: lightingKeys.slice(0, 7),
      reflection: lightingKeys.slice(7, 8).concat([['crtReflectionShape', 'Shape', CRT_REFLECTION_SHAPES], ['crtReflectionFrom', 'From', CRT_REFLECTION_FROMS]], lightingKeys.slice(8)),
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
      row.className = 'cc-panel-head delve-crt-slider';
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
      row.className = 'delve-row';
      const label = document.createElement('span');
      label.className = 'cc-panel-head'; label.textContent = name;
      const seg = document.createElement('div');
      seg.className = 'delve-seg'; seg.dataset.crtChoices = setting;
      choices.forEach(([key, text]) => {
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'popup-toggle-btn'; button.textContent = text;
        button.dataset.crtChoice = setting; button.dataset.crtKey = key;
        button.addEventListener('click', () => setSettings(setting === 'crtReflectionShape' ? { [setting]: key, ...CRT_REFLECTION_PRESETS[key] } : { [setting]: key }));   // a shape brings its own size and place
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
    const basic = document.createElement('div');
    basic.dataset.crtSection = 'basic';
    CRT_COMBOS.forEach(([key, name, lowLabel, highLabel, atLow, atHigh, shifts, decouple]) => {
      const heading = document.createElement('p');
      heading.className = 'cc-panel-head delve-crt-subhead'; heading.textContent = name;
      const row = document.createElement('label');
      row.className = 'cc-panel-head delve-crt-slider';
      const low = document.createElement('span');
      low.textContent = lowLabel;
      const high = document.createElement('span');
      high.textContent = highLabel;
      const slider = document.createElement('input');
      slider.type = 'range'; slider.className = 'player-volume-slider delve-slider'; slider.dataset.crtCombo = key;
      slider.min = 0; slider.max = 100; slider.step = 1;
      slider.addEventListener('input', () => {
        const along = Number(slider.value) / 100;
        const before = settings[key];
        const changes = { [key]: Number(slider.value) };
        atLow.forEach(([target, from], index) => {
          const step = CRT_PANEL_SLIDERS.find(([sliderKey]) => sliderKey === target)[2].step;
          changes[target] = Math.round((from + (atHigh[index][1] - from) * along) / step) * step;
        });
        shifts.forEach(([target, travel]) => {
          const [, , range] = CRT_PANEL_SLIDERS.find(([sliderKey]) => sliderKey === target);
          const shifted = settings[target] + Math.round(travel * along) - Math.round(travel * before / 100);   // rounded at both ends so small moves add up
          changes[target] = crtClamp(shifted, range.min, range.max);
        });
        setSettings(changes);
      });
      row.append(low, slider, high);
      basic.append(heading, row);
      if (!decouple) return;
      const [decoupleLabel, bendKeys] = decouple;
      const toggleRow = document.createElement('div');
      toggleRow.className = 'delve-row';
      const toggleLabel = document.createElement('span');
      toggleLabel.className = 'cc-panel-head'; toggleLabel.textContent = decoupleLabel;
      const toggle = document.createElement('button');
      toggle.type = 'button'; toggle.className = 'popup-toggle-btn'; toggle.textContent = 'On'; toggle.dataset.crtDecouple = bendKeys.join(' ');
      toggle.addEventListener('click', () => {
        const decoupled = bendKeys.every(bendKey => settings[bendKey] === 'off');
        setSettings(Object.fromEntries(bendKeys.map(bendKey => [bendKey, decoupled ? 'on' : 'off'])));
      });
      toggleRow.append(toggleLabel, toggle);
      basic.append(toggleRow);
    });
    CRT_TOGGLES.forEach(([label, atOn, atOff], index) => {
      const toggleRow = document.createElement('div');
      toggleRow.className = 'delve-row';
      const toggleLabel = document.createElement('span');
      toggleLabel.className = 'cc-panel-head'; toggleLabel.textContent = label;
      const toggle = document.createElement('button');
      toggle.type = 'button'; toggle.className = 'popup-toggle-btn'; toggle.textContent = 'On'; toggle.dataset.crtToggle = index;
      toggle.addEventListener('click', () => {
        const on = atOff.some(([key, off]) => settings[key] > off);
        setSettings(Object.fromEntries((on ? atOff : atOn).map(([key, value]) => [key, value])));
      });
      toggleRow.append(toggleLabel, toggle);
      basic.append(toggleRow);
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
    const subhead = text => { const heading = document.createElement('p'); heading.className = 'cc-panel-head delve-crt-subhead'; heading.textContent = text; return heading; };
    const builtInList = document.createElement('div');
    builtInList.dataset.crtBuiltinList = '';
    const cabinetList = document.createElement('div');
    cabinetList.dataset.crtCabinetList = '';
    presets.append(subhead('Built-in screens'), builtInList, subhead('Built-in cabinets'), cabinetList, subhead('My presets'));
    addChoice(presets, 'crtPresetApply', 'Overwrite', CRT_PRESET_PARTS);
    presets.append(saveRow, presetList);
    const advanced = document.createElement('div');
    advanced.dataset.crtSection = 'advanced';
    crtPanel.append(tabs, basic, presets, advanced);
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
    syncCrtGroups();
    if (open) keepPanelInWindow(crtPanel);
    crtPanel.parentElement.classList.toggle('subtitle-ctl--open', open);
    crtPanel.parentElement.querySelector('#delve-crt').setAttribute('aria-expanded', open);
  }
  document.addEventListener('mousedown', event => {
    if (crtPanel && !crtPanel.hidden && !event.target.closest('.delve-crt-ctl')) setCrtPanelOpen(false);
  }, true);

  function ensureCrt() {
    const stage = document.querySelector('.app--watch .stage--watch');
    const wrap = stage && (stage.querySelector('.stage-pic') || stage.querySelector('.stage-video-wrap'));
    const video = wrap && playingVideo(wrap);
    const bar = stage && stage.querySelector('.stage-volume-bar');
    if (!settings.crtOn || !video || !bar) {
      if (settings.crtOn && stage) warnMissing(video ? '.stage-volume-bar' : '.stage-video-wrap video', 'Tube');
      setCrtPanelOpen(false);
      document.querySelector('.delve-crt-ctl')?.remove();
      if (settings.crtOn) unmountCrt(); else destroyCrt();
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

