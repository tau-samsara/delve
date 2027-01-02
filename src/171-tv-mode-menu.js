  // ---------------------------------------------------------------------------
  // The DELVE row in the MENU of the site's TV mode (?tv), and the pages it opens: Picture, Audio and Watermark (those that are
  // on), Playback Controls (1493) and Show Mouse (150). Made for a remote: up and down pick a row, left and right change it.
  // Hoisted functions only: 14-cablebox.js returns before this file runs; started by 62-start.js.
  // ---------------------------------------------------------------------------
  function tvModeMenuCss() {
    return `
.tv-menu-panel[data-delve-covered] { display: none !important; }
@P { width: max-content; }
@P .cc-panel-keys { max-height: calc(var(--u) * 400); margin: calc(var(--u) * -6); padding: calc(var(--u) * 6); overflow-y: auto; scrollbar-width: none; }
html.theme-8s.tv.crt .stage--watch .menu-ctl .delve-tv-menu .cc-panel-keys { max-height: 324px; margin-top: 0; }
@P :is(.delve-tv-less, .delve-tv-more) { padding: 0 calc(var(--u) * 5); }
@P .delve-tv-more { margin-right: calc(var(--u) * -5); }
`.replaceAll('@P', 'html.theme-8s.tv .stage--watch .menu-ctl .delve-tv-menu');
  }

  // Each page's rows, read anew when it opens. A row has a name and, unless it opens a page, its value; step(-1 or 1) changes it.
  function tvModePages(mouse) {
    const percent = value => value + '%';
    const signed = unit => value => (value > 0 ? '+' : '') + value + unit;
    const opens = (name, page) => ({ name, page });
    const toggle = (name, isOn, flip) => ({ name, isOn, value: () => (isOn() ? 'On' : 'Off'), step: flip });
    const switchOf = (name, key) => toggle(name, () => settings[key], () => setSettings({ [key]: !settings[key] }));
    const slider = (name, key, { min, max, step }, label = percent, changed = () => {}) => ({
      name, isSlider: true, value: () => label(settings[key]),
      step: direction => {
        setSettings({ [key]: Math.min(max, Math.max(min, settings[key] + direction * step)) });
        changed();
      },
    });
    const choice = (name, readChoices, chosen, choose) => ({
      name, isChoice: true,
      value: () => (readChoices().find(([key]) => key === chosen()) || ['', 'Custom'])[1],
      step: direction => {
        const keys = readChoices().map(([key]) => key), now = keys.indexOf(chosen());
        choose(keys[now < 0 ? 0 : (now + direction + keys.length) % keys.length]);
      },
    });
    const choiceOf = (name, key, choices) => choice(name, () => choices, () => settings[key], chosen => setSettings({ [key]: chosen }));

    return {
      delve: { name: 'Delve', rows: () => [
        ...(settings.pictureOn ? [opens('Picture', 'picture')] : []),
        ...(settings.audioOn ? [opens('Audio', 'audio')] : []),
        ...(settings.watermarkOn ? [opens('Watermark', 'watermark')] : []),
        toggle('Playback controls', () => !settings.playbackLocked, () => setSettings({ playbackLocked: !settings.playbackLocked })),
        toggle('Show mouse', mouse.isOn, mouse.toggle),
      ] },
      picture: { name: 'Picture', parent: 'delve', rows: () => [
        ...PICTURE_SLIDERS.map(([key, name, range]) => slider(name, key, range, range.min < 0 ? signed('%') : percent)),
        choiceOf('Crop', 'pictureCrop', PICTURE_CROPS),
        choiceOf('Crop fit', 'pictureCropFit', PICTURE_CROP_FITS),
      ] },
      watermark: { name: 'Watermark', parent: 'delve', rows: () => [
        switchOf('Watermark', 'watermarkShow'),
        ...WATERMARK_SLIDERS.map(([key, name, range]) => slider(name, key, range)),
        choiceOf('Corner', 'watermarkCorner', WATERMARK_CORNERS.map(([key, , name]) => [key, name])),
        choiceOf('Logo', 'watermarkLogo', WATERMARK_LOGOS),
      ] },
      audio: { name: 'Audio', parent: 'delve', rows: () => AUDIO_TABS.map(([tab, name]) => opens(name, tab)) },
      volume: { name: 'Volume', parent: 'audio', rows: () => [
        slider('Volume boost', 'boost', BOOST_RANGE),
        switchOf('Leveling', 'level'),
        choice('Hold level', () => HOLD_LEVEL_CHOICES.filter(([key]) => key !== 'on' || canHoldLevel()), chosenHoldLevel, chooseHoldLevel),
        slider('Target loudness', 'levelTarget', LEVEL_RANGE, value => value + ' LUFS'),
        switchOf('Bumps match tape', 'bumpMatch'),
        switchOf('Night mode', 'night'),
      ] },
      sound: { name: 'Sound', parent: 'audio', rows: () => [
        choiceOf('Hiss reduction', 'hiss', HISS_CHOICES),
        choice('Hum filter', () => HUM_CHOICES, () => (settings.hum ? String(settings.hum) : 'off'), chooseHum),
        choice('Equalizer', () => EQ_PRESETS.map(([name]) => [name, name]), activePresetName,
          name => setSettings(presetValues(EQ_PRESETS.find(([preset]) => preset === name)[1]))),
        ...EQ_BANDS.map(([key, name]) => slider(name, key, EQ_RANGE, decibelLabel)),
        choice('Mono', () => [['off', 'Off'], ...MONO_SOURCES], () => (settings.mono ? settings.monoSource : 'off'), chooseMono),
        slider('Audio sync', 'syncMs', SYNC_RANGE, signed(' ms'), () => resyncAudioStream(SYNC_IDLE_MS)),
      ] },
      effects: { name: 'Effects', parent: 'audio', rows: () => [
        choiceOf('Sound effect', 'soundEffect', SOUND_EFFECTS),
        choiceOf('Digital compression', 'digitalCompression', DIGITAL_COMPRESSIONS),
        choiceOf('Reverb', 'reverb', REVERB_CHOICES),
        slider('Reverb amount', 'reverbAmount', REVERB_AMOUNT_RANGE),
        slider('Bass boost', 'bassBoost', BASS_BOOST_RANGE, bassBoostLabel),
        slider('Stereo width', 'stereoWidth', STEREO_WIDTH_RANGE),
        switchOf('Pseudo-stereo', 'pseudoStereo'),
        switchOf('Music overlay', 'musicOverlay'),
        switchOf('Projector hum', 'projectorHum'),
      ] },
    };
  }

  function startTvModeMenu(mouse) {
    const BACK_KEY_CODES = [461, 10009];   // LG and Samsung remotes, as in the site's script
    const KEYS = {
      ArrowUp: 'up', Up: 'up', ArrowDown: 'down', Down: 'down', ArrowLeft: 'left', Left: 'left', ArrowRight: 'right', Right: 'right',
      Escape: 'back', Esc: 'back', GoBack: 'back', BrowserBack: 'back',
    };
    const PAGES = tvModePages(mouse);
    let shown = null;   // the open page: { id, panel, rows: [{ row, button }] }

    // The site's own ring, which shows where a remote is.
    const hasRing = () => !!document.activeElement && document.activeElement.hasAttribute('data-remote-ring');
    function focusButton(button, withRing) {
      if (withRing && !button.hasAttribute('data-remote-ring')) {
        button.setAttribute('data-remote-ring', '');
        button.addEventListener('blur', () => button.removeAttribute('data-remote-ring'), { once: true });
      }
      button.focus();
    }

    function createButton(name, press) {
      const button = menuButton('popup-toggle-btn cc-panel-key tv-menu-row', '', press);
      button.append(el('span', '', name.toUpperCase()));
      button.addEventListener('mousedown', event => event.preventDefault());   // as the site's rows do: a click moves no focus
      return button;
    }
    function createRow(row) {
      const button = createButton(row.name, event => {
        if (row.page) openPage(row.page);
        else if (event.target.closest('.delve-tv-less')) change(row, -1);
        else if (!row.isSlider || event.target.closest('.delve-tv-more')) change(row, 1);
      });
      const value = el('span', 'tv-menu-val');
      if (row.page) value.textContent = '›';
      else if (row.isSlider || row.isChoice) value.append(el('span', 'delve-tv-less', '‹'), el('span', 'delve-tv-value'), el('span', 'delve-tv-more', '›'));
      else value.classList.add('delve-tv-value');
      button.append(value);
      return { row, button };
    }
    function showValues() {
      shown.rows.forEach(({ row, button }) => {
        if (row.page) return;
        const value = button.querySelector('.delve-tv-value'), text = row.value().toUpperCase();
        if (value.textContent !== text) value.textContent = text;
        if (!row.isOn) return;
        button.classList.toggle('popup-toggle-btn--on', row.isOn());
        button.setAttribute('aria-pressed', String(row.isOn()));
      });
    }
    function change(row, direction) {
      row.step(direction);
      showValues();
    }

    const sitePanel = () => document.querySelector('.menu-ctl .tv-menu-panel:not(.delve-tv-menu)');
    // The new page gets the focus before the old one goes: the site closes its menu when the focus leaves it.
    function openPage(id, chosenPage) {
      const { name, rows } = PAGES[id], before = shown, withRing = hasRing();
      const panel = el('span', 'cc-panel tv-menu-panel delve-tv-menu'), head = el('span', 'cc-panel-head', name.toUpperCase()), keys = el('span', 'cc-panel-keys');
      panel.setAttribute('role', 'group');
      panel.setAttribute('aria-label', name);
      head.setAttribute('aria-hidden', 'true');
      shown = { id, panel, rows: rows().map(createRow) };
      const back = createButton('Back', goBack);
      back.classList.add('tv-menu-back');
      keys.append(...shown.rows.map(({ button }) => button), back);
      panel.append(head, keys);
      showValues();
      sitePanel().after(panel);
      const chosen = shown.rows.find(({ row }) => row.page && row.page === chosenPage) || shown.rows[0];
      focusButton(chosen.button, withRing);
      sitePanel().setAttribute('data-delve-covered', '');
      if (before) before.panel.remove();
    }
    function goBack() {
      const { id, panel } = shown, { parent } = PAGES[id];
      if (parent) { openPage(parent, id); return; }
      const withRing = hasRing();
      sitePanel().removeAttribute('data-delve-covered');
      focusButton(sitePanel().querySelector('.delve-tv-row'), withRing);
      panel.remove();
      shown = null;
    }

    function moveFocus(direction) {
      const buttons = [...shown.panel.querySelectorAll('button')], now = buttons.indexOf(document.activeElement);
      const next = now < 0 ? buttons[0] : buttons[now + direction];
      if (next) focusButton(next, true);
    }
    // Ahead of the site, whose back key would close the whole menu, and of the playback lock, which blocks left and right.
    window.addEventListener('keydown', event => {
      if (!shown || !shown.panel.isConnected || isOpen() || event.ctrlKey || event.altKey || event.metaKey) return;
      const key = BACK_KEY_CODES.includes(event.keyCode) ? 'back' : KEYS[event.key];
      if (!key) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (key === 'back') goBack();
      else if (key === 'up' || key === 'down') moveFocus(key === 'up' ? -1 : 1);
      else {
        const chosen = shown.rows.find(({ button }) => button === document.activeElement);
        if (chosen && chosen.row.step && (chosen.row.isSlider || !event.repeat)) change(chosen.row, key === 'left' ? -1 : 1);
      }
    }, true);

    const style = document.createElement('style');
    style.textContent = tvModeMenuCss();
    root.appendChild(style);

    function ensure() {
      const panel = sitePanel();
      if (shown && (!panel || !panel.hasAttribute('data-delve-covered') || !shown.panel.isConnected)) {   // the site closed or redrew its menu
        shown.panel.remove();
        if (panel) panel.removeAttribute('data-delve-covered');
        shown = null;
      }
      if (shown) { showValues(); return; }
      if (!document.querySelector('.menu-key[aria-expanded="true"]') || (panel && panel.dataset.page !== 'rows')) return;   // closed, or one of the menu's inner pages
      const rows = panel && panel.querySelector(':scope > .cc-panel-keys');
      if (!rows) { warnMissing('.tv-menu-panel rows', 'The DELVE row in TV mode'); return; }
      if (rows.querySelector('.delve-tv-row')) return;
      const button = createButton('Delve', () => openPage('delve'));
      button.classList.add('delve-tv-row');
      button.append(el('span', 'tv-menu-val', '›'));
      rows.append(button);
    }
    return { ensure };
  }
