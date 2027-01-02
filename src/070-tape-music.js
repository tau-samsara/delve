  // ---------------------------------------------------------------------------
  // Audio: Music overlay. On its silent film channels the site plays music over the tapes and mutes the tape, or plays it
  // faintly. With Music overlay off, the music is silent and the tape has its own sound, at the viewer's volume.
  // Bumps and ads have their own sound and are left alone; an Up Next card keeps the music, which is its sound.
  // ---------------------------------------------------------------------------
  let tapeMusic = null;   // the page's <audio> that plays the music
  let warnedTapeMusic = false;
  let tapeWithSound = null;   // { video, siteSound, ours }: the video given its own sound

  // The line that names the music; the site shows it only while a tape plays with music.
  const tapeMusicLine = () => document.querySelector('.audio-overlay-now-playing');

  // Known by the track the line links to. Found as it loads, before Audio tweaks replaces its address by a copy's.
  function findTapeMusic() {
    if (tapeMusic && tapeMusic.isConnected) return tapeMusic;
    tapeMusic = null;
    const line = tapeMusicLine();
    if (!line) return null;
    const link = line.querySelector('.audio-overlay-np-link');
    if (!link) {
      if (!warnedTapeMusic) console.warn('[delve] .audio-overlay-np-link not found; Music overlay unavailable');
      warnedTapeMusic = true;
      return null;
    }
    const track = link.pathname.split('/').pop();
    tapeMusic = [...document.querySelectorAll('audio')].find(element => element.src.includes('/download/' + track + '/')) || null;
    return tapeMusic;
  }

  const soundOf = ({ muted, volume }) => ({ muted, volume });
  const isSameSound = (a, b) => a.muted === b.muted && Math.abs(a.volume - b.volume) < 0.001;

  // The music's volume is 0 while the site is muted or the browser blocks the sound. It also fades, so the slider has the volume.
  // Muted, the slider shows 0, which the video must not take: unmuted it would be saved as the viewer's volume.
  function viewerSound(music, video) {
    const slider = document.querySelector('.player-volume-slider:not(.delve-slider)');
    const volume = slider ? Number(slider.value) : music.volume;
    return music.volume === 0 || volume === 0 ? { muted: true, volume: video.volume } : { muted: false, volume };
  }
  function giveTapeItsSound(music) {
    const video = playingVideo();
    if (!video) return;
    if (!tapeWithSound || tapeWithSound.video !== video) tapeWithSound = { video, siteSound: soundOf(video), ours: null };
    const { ours } = tapeWithSound;
    if (!ours || !isSameSound(video, ours)) tapeWithSound.siteSound = soundOf(video);   // the site set it since
    tapeWithSound.ours = viewerSound(music, video);
    if (!isSameSound(video, tapeWithSound.ours)) Object.assign(video, tapeWithSound.ours);
  }
  function giveMusicBack(music) {
    music.muted = false;
    if (!tapeWithSound) return;
    const { video, siteSound } = tapeWithSound;
    tapeWithSound = null;
    if (tapeMusicLine()) Object.assign(video, siteSound);
  }

  function applyMusicOverlay() {
    const music = findTapeMusic();
    if (!music) return;
    if (!settings.audioOn || settings.musicOverlay) { giveMusicBack(music); return; }
    music.muted = !document.querySelector('.stage .up-next-card');
    if (tapeMusicLine()) giveTapeItsSound(music);
  }
  // Each change between tape, bump, card and ad starts or stops one of them, or changes its volume.
  ['loadstart', 'play', 'volumechange'].forEach(type => document.addEventListener(type, applyMusicOverlay, true));

  // The AUDIO popup's Music overlay toggle.
  function buildMusicOverlayControl() {
    const head = el('div', 'cc-panel-head', 'Music overlay');
    head.title = 'The music the site plays over silent films; Off plays the tape\'s own sound. Bumps and ads don\'t change';
    const toggle = el('button', 'popup-toggle-btn');
    toggle.type = 'button'; toggle.dataset.musicOverlay = '';
    toggle.addEventListener('click', () => setSettings({ musicOverlay: !settings.musicOverlay }));
    head.append(toggle);
    return head;
  }
  function syncMusicOverlayControl(panel) {
    const toggle = panel.querySelector('[data-music-overlay]');
    toggle.textContent = settings.musicOverlay ? 'On' : 'Off';
    toggle.setAttribute('aria-pressed', String(settings.musicOverlay));
    toggle.classList.toggle('popup-toggle-btn--on', settings.musicOverlay);
  }
