  // ---------------------------------------------------------------------------
  // Cable box Audio Setup (a page of the Setup menu): the Audio tweaks switch and its basic settings, shared with the normal site's
  // AUDIO panel. The Hold Level key (H) also shows its status at the top left, like the volume. The sound itself is the work of the audio files, 04 to 13.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableAudioSetup({ keepSetting, onChange, openAdvanced }) {
    const SHOW_MS = 3000;
    const STATUS_CSS = `
.delve-cablebox-status {
  --u: var(--cb-u);
  position: fixed; left: calc(var(--cb-left) + var(--u) * 3); top: calc(var(--cb-top) + var(--u) * 3); z-index: 2147483647;
  visibility: visible !important; pointer-events: none; color: #2f3; font: var(--cb-weight) calc(var(--u) * 5) / 1.2 var(--cb-font); text-align: left;
}
.delve-cablebox-status[hidden] { display: none; }
.delve-cablebox-status-detail { font-size: var(--cb-size-text); }
`;
    const BOOSTS = Array.from({ length: 15 }, (_, step) => 50 + step * 25);   // percent
    cableAudioChanged = onChange;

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
    // On is left out while it can't be used, so the arrows step from Auto to Off.
    const holdChoices = () => HOLD_LEVEL_CHOICES.filter(([key]) => key !== 'on' || levelHold || canHold());
    const holdLevel = {
      name: 'Hold Level',
      get choices() { return holdChoices().map(([, name]) => name); },
      get about() {
        if (levelHold) return 'Held at ' + formatGainDb(levelers.tape.gainDb) + ' until the next program.';
        return 'Auto holds still during quiet scenes; On keeps this program at its level.' + (canHold() ? '' : ' Needs Volume Leveling running.');
      },
      get chosen() { return holdChoices().findIndex(([key]) => key === chosenHoldLevel()); },
      change: index => {
        const choice = holdChoices()[index][0];
        if (choice === 'on') { toggleLevelHold(); return; }
        releaseLevelHold();
        change({ levelAutoHold: choice === 'auto' });
      },
    };

    let statusDisplay = null, statusTitle, statusDetail, hideTimer = 0;
    function ensureStatus() {
      if (statusDisplay) return;
      const style = document.createElement('style');
      style.textContent = STATUS_CSS;
      root.appendChild(style);
      const part = className => { const element = document.createElement('div'); element.className = className; return element; };
      statusDisplay = part('delve-cablebox-status');
      statusTitle = part('delve-cablebox-status-title');
      statusDetail = part('delve-cablebox-status-detail');
      statusDisplay.append(statusTitle, statusDetail);
      document.body.appendChild(statusDisplay);
    }
    function pressHoldKey() {
      const possible = !!levelHold || canHold();
      toggleLevelHold();
      showStatus(possible ? 'LEVEL HOLD ' + chosenHoldLevel().toUpperCase() : 'LEVEL HOLD',
        !possible ? 'NEEDS VOLUME LEVELING RUNNING' : levelHold ? formatGainDb(levelers.tape.gainDb) : '');
    }
    // Also used by the subtitles.
    function showStatus(title, detail = '') {
      ensureStatus();
      statusTitle.textContent = title;
      statusDetail.textContent = detail;
      statusDisplay.hidden = false;
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => { statusDisplay.hidden = true; }, SHOW_MS);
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
      showStatus,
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
