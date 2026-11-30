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
      crtPanel.querySelector('[data-crt-value="' + key + '"]').textContent = sign + settings[key] + '%';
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
      crtPanel.append(label, slider);
    });
    [['crtAspect', 'Aspect ratio', PICTURE_CROPS], ['crtFit', 'Picture fit', PICTURE_CROP_FITS]].forEach(([setting, name, choices]) => {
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
      crtPanel.append(head, row);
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
      ctl.className = 'subtitle-ctl delve-crt-ctl';
      const button = document.createElement('button');
      button.id = 'delve-crt'; button.type = 'button'; button.className = 'popup-toggle-btn'; button.textContent = 'TUBE';
      button.title = 'CRT look: scanlines, mask, curvature, corners, vignette, and the picture settings';
      button.setAttribute('aria-expanded', 'false');
      if (!crtPanel) buildCrtPanel();
      button.addEventListener('click', () => setCrtPanelOpen(crtPanel.hidden));
      ctl.append(button, crtPanel);
    }
    if (ctl.parentElement !== bar) bar.append(ctl);
    mountCrt(wrap, video);
  }

