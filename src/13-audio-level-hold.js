  // ---------------------------------------------------------------------------
  // Audio: Hold level. Freezes Leveling's gain for the show playing now, until the stream changes or Leveling goes off.
  // Bumps keep leveling. Not saved: a reload releases it. Auto, below, is saved (levelAutoHold).
  // ---------------------------------------------------------------------------
  let levelHold = null;   // { url } of the stream it was set on, otherwise null

  const levelHoldKeeps = nextStreamUrl => !!levelHold && !!audioGraph && audioGraph.leveling && levelHold.url === nextStreamUrl;
  const formatGainDb = db => (db > 0 ? '+' : '') + db.toFixed(1) + ' dB';

  function releaseLevelHold() {
    if (!levelHold) return;
    levelHold = null;
    syncAudioPanel();
  }

  function toggleLevelHold() {
    if (levelHold) { releaseLevelHold(); return; }
    if (!audioGraph || !audioGraph.leveling || !audioStreamUrl) return;
    levelHold = { url: audioStreamUrl };
    syncAudioPanel();
  }

  // The popup's Hold level choices, under Leveling. On is the hold above, and when it ends the saved Auto or Off is back.
  const HOLD_LEVEL_CHOICES = [
    ['auto', 'Auto', 'Holds still while a scene is much quieter than the rest of the tape, so it is not turned up'],
    ['on', 'On', 'Keeps the show at the level it has now, until the next show (bumps still level)'],
    ['off', 'Off', 'Leveling follows the show all the time'],
  ];
  const chosenHoldLevel = () => (levelHold ? 'on' : settings.levelAutoHold ? 'auto' : 'off');
  const canHoldLevel = () => !!(levelHold || (audioGraph && audioGraph.leveling && audioStreamUrl));
  function chooseHoldLevel(choice) {
    if (choice === chosenHoldLevel()) return;
    if (choice === 'on') { toggleLevelHold(); return; }
    releaseLevelHold();
    setSettings({ levelAutoHold: choice === 'auto' });
  }

  function buildLevelHoldControls() {
    const head = el('div', 'cc-panel-head'), label = el('span');
    label.dataset.levelHoldLabel = '';
    head.append(label);
    head.title = 'Keeps Leveling from changing the show\'s level';
    const choices = el('div', 'delve-seg');
    HOLD_LEVEL_CHOICES.forEach(([key, name, tip]) => {
      const button = el('button', 'popup-toggle-btn', name);
      button.type = 'button'; button.dataset.holdLevel = key; button.title = tip;
      button.addEventListener('click', () => chooseHoldLevel(key));
      choices.append(button);
    });
    return [head, choices];
  }

  function syncLevelHoldControls(panel) {
    panel.querySelector('[data-level-hold-label]').textContent = levelHold ? 'Hold level · ' + formatGainDb(levelers.tape.gainDb) : 'Hold level';
    panel.querySelectorAll('[data-hold-level]').forEach(button => {
      const isChosen = button.dataset.holdLevel === chosenHoldLevel();
      button.setAttribute('aria-pressed', String(isChosen));
      button.classList.toggle('popup-toggle-btn--on', isChosen);
    });
    panel.querySelector('[data-hold-level="on"]').disabled = !canHoldLevel();
  }

  // Auto: Leveling keeps the show's gain while the sound is well below the tape's usual loudness, so quiet scenes stay
  // quiet. Usual is an average over the last minutes, so a tape that turns quiet for good is leveled again.
  const AUTO_HOLD_BELOW_DB = 10, AUTO_HOLD_MEMORY_SEC = 300;

  function forgetUsualLoudness(leveler) {
    leveler.usualPower = 0; leveler.heardSec = 0;
  }

  function autoHoldKeeps(leveler, power, seconds) {
    if (power >= lufsToPower(LEVEL_GATE_LUFS)) {
      leveler.heardSec = Math.min(leveler.heardSec + seconds, AUTO_HOLD_MEMORY_SEC);
      leveler.usualPower += (power - leveler.usualPower) * seconds / leveler.heardSec;
    }
    const powerNow = mean(leveler.powers.slice(-LEVEL_MOMENTARY_TICKS));
    return settings.levelAutoHold && powerNow < leveler.usualPower * Math.pow(10, -AUTO_HOLD_BELOW_DB / 10);
  }
