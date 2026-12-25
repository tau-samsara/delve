  // ---------------------------------------------------------------------------
  // Cable box Audio Setup (a page of the Setup menu): the Audio tweaks switch and its basic settings, shared with the normal site's
  // AUDIO panel. The Hold Level key (H) also shows its status at the top left, like the volume. The sound itself is the work of the audio files, 04 to 13.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableAudioSetup({ keepSetting, onChange, openAdvanced }) {
    const SHOW_MS = 3000;
    const HOLD_CSS = `
.delve-cablebox-hold {
  --u: var(--cb-u);
  position: fixed; left: calc(var(--cb-left) + var(--u) * 3); top: calc(var(--cb-top) + var(--u) * 3); z-index: 2147483647;
  visibility: visible !important; pointer-events: none; color: #2f3; font: var(--cb-weight) calc(var(--u) * 5) / 1.2 var(--cb-font); text-align: left;
}
.delve-cablebox-hold[hidden], html:is(.delve-cablebox-guide-open, .delve-cablebox-main-open, .delve-cablebox-program-open) .delve-cablebox-hold { display: none; }
.delve-cablebox-hold-detail { font-size: var(--cb-size-text); }
`;
    const BOOSTS = Array.from({ length: 15 }, (_, step) => 50 + step * 25);   // percent
    cableAudioChanged = onChange;
    changeAudioSettings = change;

    function change(patch) {
      settings = { ...settings, ...patch };
      for (const name in patch) keepSetting(name, patch[name]);
      rememberCustomBands();
      applyAudio();
      refresh();
    }
    const aboutWith = about => about + (settings.audioOn ? '' : ' Needs Audio Tweaks on.');
    const offOrOn = (name, about, savedAs) => ({
      name, choices: ['Off', 'On'],
      get about() { return savedAs === 'audioOn' ? about : aboutWith(about); },
      get chosen() { return settings[savedAs] ? 1 : 0; },
      change: index => change({ [savedAs]: index === 1 }),
    });

    const canHold = () => settings.audioOn && !!audioGraph && audioGraph.leveling && !!audioStreamUrl;
    const holdLevel = {
      name: 'Hold Level', choices: ['Off', 'On'],
      get about() {
        if (levelHold) return 'Held at ' + formatGainDb(levelers.tape.gainDb) + ' until the next program.';
        return 'Keep this program at the level it has now.' + (canHold() ? '' : ' Needs Volume Leveling running.');
      },
      get chosen() { return levelHold ? 1 : 0; },
      change: () => toggleLevelHold(),
    };

    let holdStatus = null, holdTitle, holdDetail, hideTimer = 0;
    function ensureHoldStatus() {
      if (holdStatus) return;
      const style = document.createElement('style');
      style.textContent = HOLD_CSS;
      root.appendChild(style);
      const part = className => { const element = document.createElement('div'); element.className = className; return element; };
      holdStatus = part('delve-cablebox-hold');
      holdTitle = part('delve-cablebox-hold-title');
      holdDetail = part('delve-cablebox-hold-detail');
      holdStatus.append(holdTitle, holdDetail);
      document.body.appendChild(holdStatus);
    }
    function pressHoldKey() {
      const possible = !!levelHold || canHold();
      toggleLevelHold();
      ensureHoldStatus();
      holdTitle.textContent = possible ? 'LEVEL HOLD ' + (levelHold ? 'ON' : 'OFF') : 'LEVEL HOLD';
      holdDetail.textContent = !possible ? 'NEEDS VOLUME LEVELING RUNNING' : levelHold ? formatGainDb(levelers.tape.gainDb) : '';
      holdStatus.hidden = false;
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => { holdStatus.hidden = true; }, SHOW_MS);
    }

    // A boost set in finer steps on the normal site keeps its place in the list.
    const boosts = () => [...new Set([...BOOSTS, settings.boost])].sort((a, b) => a - b);
    const volumeBoost = {
      name: 'Volume Boost',
      get about() { return aboutWith('Make every channel louder or quieter.'); },
      get choices() { return boosts().map(percent => percent + '%'); },
      get chosen() { return boosts().indexOf(settings.boost); },
      change: index => change({ boost: boosts()[index] }),
    };

    // The last bands set by hand stay a choice, Custom, until the page reloads.
    let customBands = null;
    function rememberCustomBands() {
      if (!activePresetName()) customBands = Object.fromEntries(EQ_BANDS.map(([key]) => [key, settings[key]]));
    }
    rememberCustomBands();
    const equalizer = {
      name: 'Equalizer',
      get about() { return aboutWith('Choose the tone of the sound.'); },
      get choices() { return [...EQ_PRESETS.map(([name]) => name), ...(customBands ? ['Custom'] : [])]; },
      get chosen() {
        const preset = EQ_PRESETS.findIndex(([name]) => name === activePresetName());
        return preset === -1 ? EQ_PRESETS.length : preset;
      },
      change: index => change(EQ_PRESETS[index] ? presetValues(EQ_PRESETS[index][1]) : customBands),
    };

    // Swaps the stream once Audio Tweaks is on; called on every change to the page.
    let warned = false;
    function refresh() {
      if (!settings.audioOn || typeof MP4Box !== 'undefined') { ensureAudioStream(); return; }
      if (!warned) console.warn('[delve] MP4Box not found; Cable box Audio Tweaks unavailable');
      warned = true;
    }

    // Browsers hold back sound until a key or click, and the Cable box keeps those from the page.
    function resumeSound() {
      if (audioGraph && audioGraph.context.state === 'suspended') audioGraph.context.resume();
    }
    return {
      refresh,
      resumeSound,
      pressHoldKey,
      advancedSettings: cableAdvancedAudioSettings({ change, aboutWith }),
      settings: [
        offOrOn('Audio Tweaks', 'Turn the audio settings on this page on or off.', 'audioOn'),
        offOrOn('Volume Leveling', 'Bring quiet and loud channels to the same volume.', 'level'),
        holdLevel,
        offOrOn('Night Mode', 'Soften loud moments, so you can keep the volume low.', 'night'),
        volumeBoost,
        equalizer,
        { name: 'Advanced', about: 'Fine-tune the sound: loudness, tone, stereo and sync.', pressLabel: 'Open', press: openAdvanced },
      ],
    };
  }
