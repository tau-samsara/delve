  // ---------------------------------------------------------------------------
  // Audio: Projector hum. The site plays a faint projector sound on its silent film channels; off mutes it.
  // ---------------------------------------------------------------------------
  let warnedProjectorHum = false;
  function applyProjectorHum() {
    const isSilenced = settings.audioOn && !settings.projectorHum;
    const hum = document.querySelector('audio[src*="/audio/ambient/projector-hum"]');
    if (hum) { hum.muted = isSilenced; return; }
    if (!isSilenced || warnedProjectorHum || !tapeMusicLine()) return;
    console.warn('[delve] projector-hum audio not found; Projector hum unavailable');
    warnedProjectorHum = true;
  }
  ['loadstart', 'play'].forEach(type => document.addEventListener(type, applyProjectorHum, true));

  // The AUDIO popup's Projector hum toggle.
  function buildProjectorHumControl() {
    const head = el('div', 'cc-panel-head', 'Projector hum');
    head.title = 'The faint projector sound the site adds on its silent film channels';
    const toggle = el('button', 'popup-toggle-btn');
    toggle.type = 'button'; toggle.dataset.projectorHum = '';
    toggle.addEventListener('click', () => setSettings({ projectorHum: !settings.projectorHum }));
    head.append(toggle);
    return head;
  }
  function syncProjectorHumControl(panel) {
    const toggle = panel.querySelector('[data-projector-hum]');
    toggle.textContent = settings.projectorHum ? 'On' : 'Off';
    toggle.setAttribute('aria-pressed', String(settings.projectorHum));
    toggle.classList.toggle('popup-toggle-btn--on', settings.projectorHum);
  }
