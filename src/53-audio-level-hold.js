  // ---------------------------------------------------------------------------
  // Audio: Hold level. Freezes Leveling's gain for the show playing now, until the stream changes or Leveling goes off.
  // Bumps keep leveling. Not saved: a reload releases it.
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
