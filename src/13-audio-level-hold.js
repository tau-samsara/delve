  // ---------------------------------------------------------------------------
  // Audio: Hold level. Freezes Leveling's gain for the show playing now, until the stream changes or Leveling goes off.
  // Bumps keep leveling. Not saved: a reload releases it. Auto-hold, below, is a saved setting of its own.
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

  // The popup's Hold level row, under Leveling. Its label shows the held gain.
  function buildLevelHoldControls() {
    const head = document.createElement('div');
    head.className = 'cc-panel-head';
    const label = document.createElement('span');
    label.dataset.levelHoldLabel = '';
    const toggle = document.createElement('button');
    toggle.type = 'button'; toggle.className = 'popup-toggle-btn'; toggle.dataset.levelHold = '';
    toggle.addEventListener('click', toggleLevelHold);
    head.append(label, toggle);
    head.title = 'Keeps the show at the level it has now, until the next show (bumps still level)';
    return [head];
  }

  function syncLevelHoldControls(panel) {
    const held = !!levelHold;
    panel.querySelector('[data-level-hold-label]').textContent = held ? 'Hold level · ' + formatGainDb(levelers.tape.gainDb) : 'Hold level';
    const toggle = panel.querySelector('[data-level-hold]');
    toggle.textContent = held ? 'On' : 'Off';
    toggle.disabled = !held && !(audioGraph && audioGraph.leveling && audioStreamUrl);
    toggle.setAttribute('aria-pressed', String(held));
    toggle.classList.toggle('popup-toggle-btn--on', held);
  }

  // Auto-hold: Leveling keeps the show's gain while the sound is well below the tape's usual loudness, so quiet scenes stay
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

  function buildAutoHoldControl() {
    const head = document.createElement('div');
    head.className = 'cc-panel-head';
    const toggle = document.createElement('button');
    toggle.type = 'button'; toggle.className = 'popup-toggle-btn'; toggle.dataset.levelAutoHold = '';
    toggle.addEventListener('click', () => setSettings({ levelAutoHold: !settings.levelAutoHold }));
    head.append('Auto-hold', toggle);
    head.title = 'Leveling holds still while a scene is much quieter than the rest of the tape, so it is not turned up';
    return head;
  }

  function syncAutoHoldControl(panel) {
    const toggle = panel.querySelector('[data-level-auto-hold]');
    toggle.textContent = settings.levelAutoHold ? 'On' : 'Off';
    toggle.setAttribute('aria-pressed', String(settings.levelAutoHold));
    toggle.classList.toggle('popup-toggle-btn--on', settings.levelAutoHold);
  }
