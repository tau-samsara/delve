  function applyCrt() {
    syncCrtPanel();
    ensureCrt();
    if (crt) layoutCrt();
  }

  function syncCrtPanel() {
    if (!crtPanel) return;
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
  }
  function buildCrtPanel() {
    crtPanel = document.createElement('div');
    crtPanel.className = 'cc-panel delve-crt-panel';
    crtPanel.hidden = true;
    const tabs = document.createElement('div');
    tabs.className = 'delve-seg';
    const sections = {};
    CRT_TABS.forEach(([tab, text]) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'popup-toggle-btn'; button.textContent = text; button.dataset.crtTab = tab;
      button.addEventListener('click', () => setCrtTab(tab));
      tabs.append(button);
      sections[tab] = document.createElement('div');
      sections[tab].dataset.crtSection = tab;
    });
    crtPanel.append(tabs, sections.look, sections.glass, sections.cabinet, sections.picture);
    const addChoiceRow = (section, setting, name, choices) => {
      const head = document.createElement('div');
      head.className = 'cc-panel-head';
      head.append(name);
      const row = document.createElement('div');
      row.className = 'delve-seg';
      choices.forEach(([key, text]) => {
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'popup-toggle-btn'; button.textContent = text;
        button.dataset.crtChoice = setting; button.dataset.crtKey = key;
        button.addEventListener('click', () => setSettings({ [setting]: key }));
        row.append(button);
      });
      section.append(head, row);
    };
    addChoiceRow(sections.cabinet, 'crtCabinet', 'Cabinet', CRT_CABINET_CHOICES);
    CRT_PANEL_SLIDERS.forEach(([key, name, range]) => {
      const label = document.createElement('label');
      label.className = 'cc-panel-head';
      const value = document.createElement('span');
      value.dataset.crtValue = key;
      const slider = document.createElement('input');
      slider.type = 'range'; slider.className = 'player-volume-slider delve-slider'; slider.dataset.crt = key;
      slider.min = range.min; slider.max = range.max; slider.step = range.step;
      slider.addEventListener('input', () => setSettings({ [key]: Number(slider.value) }));
      label.append(name, value);
      (CRT_SLIDERS.some(([lookKey]) => lookKey === key) ? sections.look : CRT_GLASS_SLIDERS.some(([glassKey]) => glassKey === key) ? sections.glass : CRT_CABINET_SLIDERS.some(([cabinetKey]) => cabinetKey === key) ? sections.cabinet : sections.picture).append(label, slider);
      if (key === 'crtTint') addChoiceRow(sections.glass, 'crtTintColor', 'Tint colour', CRT_TINTS);
      if (key === 'crtBeam') addChoiceRow(sections.look, 'crtLineBend', 'Scanlines follow curve', CRT_BEND_CHOICES);
      if (key === 'crtMask') { addChoiceRow(sections.look, 'crtMaskType', 'Mask type', CRT_MASK_TYPES); addChoiceRow(sections.look, 'crtMaskBend', 'Mask follows curve', CRT_BEND_CHOICES); }
    });
    addChoiceRow(sections.look, 'crtTuner', 'Tuner', CRT_TUNERS);
    [['crtAspect', 'Aspect ratio', CRT_ASPECTS], ['crtFit', 'Picture fit', PICTURE_CROP_FITS]].forEach(([setting, name, choices]) => addChoiceRow(sections.picture, setting, name, choices));
    setCrtTab(crtTab);
    syncCrtPanel();
  }
  function setCrtTab(tab) {
    crtTab = tab;
    if (!crtPanel) return;
    crtPanel.querySelectorAll('[data-crt-tab]').forEach(button => {
      const on = button.dataset.crtTab === tab;
      button.setAttribute('aria-pressed', String(on));
      button.classList.toggle('popup-toggle-btn--on', on);
    });
    crtPanel.querySelectorAll('[data-crt-section]').forEach(section => { section.hidden = section.dataset.crtSection !== tab; });
    if (!crtPanel.hidden) keepPanelInWindow(crtPanel);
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
      ctl.className = 'subtitle-ctl delve-crt-ctl';
      const button = document.createElement('button');
      button.id = 'delve-crt'; button.type = 'button'; button.className = 'popup-toggle-btn'; button.textContent = 'TUBE';
      button.title = 'CRT look: scanlines, mask, curvature, corners, vignette, the tuner, the glass, the cabinet, and the picture settings';
      button.setAttribute('aria-expanded', 'false');
      if (!crtPanel) buildCrtPanel();
      button.addEventListener('click', () => setCrtPanelOpen(crtPanel.hidden));
      ctl.append(button, crtPanel);
    }
    if (ctl.parentElement !== bar) bar.append(ctl);
    mountCrt(wrap, video);
  }

