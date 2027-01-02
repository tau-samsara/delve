  // ---------------------------------------------------------------------------
  // Guide mute button, volume memory and the volume slider popup. (The Now line and playhead went with the Extended guide.)
  // ---------------------------------------------------------------------------
  // Mute button in the guide. The site draws its mute button in the guide controls only after audio is unlocked by a click; on
  // a fresh load the browser mutes the video and there is no button. Add one in the same place, with the same look and icon.
  // Its click sets the video's muted flag itself (the browser only allows unmuting from a click), then clicks the site's
  // hidden button if the site's muted state no longer matches. Hidden by CSS (and removed) whenever the site's own button is there.
  const MUTE_SVG = d => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="16" height="16" aria-hidden="true">' + d + '</svg>';
  const MUTE_ICON_ON = MUTE_SVG('<path d="M13.5 4.06c0-1.336-1.616-2.005-2.56-1.06l-4.5 4.5H4.508c-1.141 0-2.318.664-2.66 1.905A9.76 9.76 0 0 0 1.5 12c0 .898.121 1.768.35 2.595.341 1.24 1.518 1.905 2.659 1.905h1.93l4.5 4.5c.945.945 2.561.276 2.561-1.06V4.06ZM17.78 9.22a.75.75 0 1 0-1.06 1.06L18.44 12l-1.72 1.72a.75.75 0 1 0 1.06 1.06l1.72-1.72 1.72 1.72a.75.75 0 1 0 1.06-1.06L20.56 12l1.72-1.72a.75.75 0 1 0-1.06-1.06l-1.72 1.72-1.72-1.72Z"></path>');   // the site's own "muted" speaker
  const MUTE_ICON_OFF = MUTE_SVG('<path d="M13.5 4.06c0-1.336-1.616-2.005-2.56-1.06l-4.5 4.5H4.508c-1.141 0-2.318.664-2.66 1.905A9.76 9.76 0 0 0 1.5 12c0 .898.121 1.768.35 2.595.341 1.24 1.518 1.905 2.659 1.905h1.93l4.5 4.5c.945.945 2.561.276 2.561-1.06V4.06ZM18.584 5.106a.75.75 0 0 1 1.06 0c3.808 3.807 3.808 9.98 0 13.788a.75.75 0 0 1-1.06-1.06 8.25 8.25 0 0 0 0-11.668.75.75 0 0 1 0-1.06Z"></path><path d="M15.932 7.757a.75.75 0 0 1 1.061 0 6 6 0 0 1 0 8.486.75.75 0 0 1-1.06-1.061 4.5 4.5 0 0 0 0-6.364.75.75 0 0 1 0-1.06Z"></path>');   // the site's own "sound on" speaker
  // Until Watch or Channel has been opened once, the site mutes the guide's video again at every volume, mute or program change.
  let guideSoundWanted = false;
  const bumpShows = () => !!document.querySelector('.stage .bump-renderer, .stage .up-next-card');   // the video under it stays muted
  function holdsGuideSound() {
    const siteMuteButton = document.querySelector('.stage-volume-bar .player-mute-btn');
    return guideSoundWanted && !!document.getElementById('delve-mute') && !!siteMuteButton && !/^Unmute/.test(siteMuteButton.title);
  }
  function keepGuideSound(video) {
    if (video.muted && video.volume && holdsGuideSound() && !bumpShows()) video.muted = false;   // the site sets volume 0 on its music channels
  }
  function setNormalSiteMuted(toMuted) {
    guideSoundWanted = !toMuted;
    setMuted(toMuted);
    const video = playingVideo();
    if (video && bumpShows()) video.muted = true;
  }
  // The Cable box calls this too, where this file's own variables are never set.
  function setMuted(toMuted) {
    const v = playingVideo(), s = document.querySelector('.stage-volume-bar .player-mute-btn');
    if (!v) { if (s) s.click(); return; }
    v.muted = toMuted;
    if (!toMuted) {   // the video starts at full volume and the site's slider only applies after a mute toggle: apply it now
      const sl = document.querySelector('.player-volume-slider'), want = sl ? parseFloat(sl.value) : NaN;
      if (want >= 0 && want <= 1 && v.volume !== want) v.volume = want;
    }
    if (s) setTimeout(() => { if (/^Unmute/.test(s.title) !== toMuted) s.click(); }, 0);
  }
  // By what the button shows: the site unmutes the video itself on the page's first click, before the button gets it.
  function muteClick(event) {
    const toMuted = event.currentTarget.dataset.state === 'on';
    setNormalSiteMuted(toMuted);
    if (settings.muted !== toMuted) { settings.muted = toMuted; save(settings); }
  }
  // Volume memory. The site keeps no volume between loads. Delve saves the volume when it changes while unmuted, and applies
  // it to the site's slider once per page load.
  let volRestored = false;
  function restoreVolume() {
    if (volRestored) return;
    const sl = document.querySelector('.player-volume-slider:not(.delve-slider)');
    if (!sl) return;
    volRestored = true;
    if (parseFloat(sl.value) === settings.volume) return;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(sl, String(settings.volume));
    sl.dispatchEvent(new Event('input', { bubbles: true }));
  }
  // From the site's slider: on silent film channels the video plays at a fraction of it. Muted, the slider shows 0.
  function saveViewerVolume(video) {
    const slider = document.querySelector('.player-volume-slider:not(.delve-slider)');
    const volume = Math.round((slider ? Number(slider.value) : video.volume) * 100) / 100;
    const sliderShowsMute = volume === 0 && video.volume > 0;
    if (sliderShowsMute || volume === settings.volume) return;
    settings.volume = volume;
    saveSoon();
  }
  // Mute memory: saved when you change it (a click or key just before), not on page load (the browser starts the video muted).
  // If you left it unmuted, the first click or key unmutes it (the browser requires a gesture), unless that click is on a mute
  // button or the key is M.
  let lastGesture = 0, autoUnmuteDone = false;
  const gesture = () => { lastGesture = Date.now(); };
  document.addEventListener('pointerdown', gesture, true);
  document.addEventListener('keydown', gesture, true);
  document.addEventListener('volumechange', e => {
    const v = e.target;
    if (!volRestored || !v || v.tagName !== 'VIDEO') return;
    if (!v.muted) saveViewerVolume(v);
    const muted = v.muted && !holdsGuideSound();
    if (Date.now() - lastGesture < 1500 && muted !== settings.muted) { settings.muted = muted; save(settings); }
  }, true);
  function autoUnmute(e) {
    if (autoUnmuteDone) return;
    const v = playingVideo();
    if (!v || !volRestored) return;
    autoUnmuteDone = true;
    if (settings.muted !== false) return;
    if (e.type === 'keydown' ? (e.key === 'm' || e.key === 'M') : (e.target && e.target.closest && e.target.closest('.player-mute-btn, .guide-ctrl-mute, #delve-mute'))) return;
    setNormalSiteMuted(false);
  }
  document.addEventListener('click', autoUnmute, true);
  document.addEventListener('keydown', autoUnmute, true);
  function ensureMute() {
    restoreVolume();
    const all = document.querySelectorAll('#delve-mute');
    for (let i = 1; i < all.length; i++) all[i].remove();
    let mine = all[0];
    const ctl = document.querySelector('.app--guide .stage-guide-controls');
    const src = document.querySelector('.stage-volume-bar .player-mute-btn');
    if (!ctl || !src || document.querySelector('.guide-ctrl-mute')) { if (mine) mine.remove(); return; }
    if (!mine) {
      mine = document.createElement('button');
      mine.id = 'delve-mute'; mine.type = 'button'; mine.className = 'guide-ctrl-btn';
      mine.addEventListener('click', muteClick);
    }
    if (mine.parentElement !== ctl) ctl.append(mine);
    const v = playingVideo();
    if (v) keepGuideSound(v);
    const muted = v ? v.muted && !(bumpShows() && holdsGuideSound()) : /^Unmute/.test(src.title);   // the video's real state (on a fresh load the site says "unmuted" while the browser keeps the video muted)
    const title = muted ? 'Unmute (M)' : 'Mute (M)', icon = muted ? MUTE_ICON_ON : MUTE_ICON_OFF;
    if (mine.title !== title) mine.title = title;
    if (mine.dataset.state !== (muted ? 'muted' : 'on')) { mine.dataset.state = muted ? 'muted' : 'on'; mine.innerHTML = icon; }
  }
  document.addEventListener('volumechange', () => { if (document.getElementById('delve-mute')) ensureMute(); }, true);   // media events do not bubble: capture

  // Volume slider in the guide: the site's slider is clipped away in the compact player, so hovering a mute button shows one.
  const MUTE_BUTTON_SELECTOR = '#delve-mute, .guide-ctrl-mute';
  const VOLUME_POPUP_CSS = `
:root #delve-volume-popup { position: fixed; z-index: 1000; bottom: auto; transform: none; width: 180px; box-sizing: border-box; }
:root #delve-volume-popup[hidden] { display: none; }
#delve-volume-popup .cc-panel-head { display: flex; justify-content: space-between; text-align: left; }
:root #delve-volume-popup .delve-slider.player-volume-slider { display: block; flex: none; width: 100%; max-width: none; margin: 0 0 4px; box-sizing: border-box; }
`;
  let volumePopup = null, volumePopupSlider = null, volumePopupValue = null, volumePopupHideTimer = 0;
  function showVolumeInPopup(volume) {
    volumePopupSlider.value = volume;
    volumePopupSlider.style.setProperty('--volume-pct', volume * 100 + '%');
    volumePopupValue.textContent = Math.round(volume * 100) + '%';
  }
  function setVolumeFromPopup() {
    const video = playingVideo(), siteSlider = document.querySelector('.player-volume-slider:not(.delve-slider)');
    const volume = Number(volumePopupSlider.value);
    showVolumeInPopup(volume);
    if (video) video.volume = volume;
    if (!siteSlider) return;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(siteSlider, String(volume));
    siteSlider.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function showVolumePopup(button) {
    const video = playingVideo();
    if (!video) return;
    clearTimeout(volumePopupHideTimer);
    if (!volumePopup) {
      volumePopup = document.createElement('div');
      volumePopup.id = 'delve-volume-popup'; volumePopup.className = 'cc-panel'; volumePopup.hidden = true;
      volumePopupSlider = document.createElement('input');
      volumePopupSlider.type = 'range'; volumePopupSlider.className = 'player-volume-slider delve-slider';
      volumePopupSlider.min = 0; volumePopupSlider.max = 1; volumePopupSlider.step = 0.01;
      volumePopupSlider.addEventListener('input', setVolumeFromPopup);
      volumePopupValue = document.createElement('span');
      const head = document.createElement('label');
      head.className = 'cc-panel-head';
      head.append('Volume', volumePopupValue);
      volumePopup.append(head, volumePopupSlider);
      document.body.append(volumePopup);
    }
    showVolumeInPopup(video.volume);
    volumePopup.hidden = false;
    const buttonBox = button.getBoundingClientRect(), popupBox = volumePopup.getBoundingClientRect();
    const left = Math.min(Math.max(4, buttonBox.left + buttonBox.width / 2 - popupBox.width / 2), innerWidth - popupBox.width - 4);
    const above = buttonBox.top - popupBox.height - 2;
    volumePopup.style.left = left + 'px';
    volumePopup.style.top = (above >= 4 ? above : buttonBox.bottom + 2) + 'px';
  }
  document.addEventListener('mouseover', e => {
    if (!volumePopup && !settings.volumePopup) return;
    const over = e.target.closest ? e.target : e.target.parentElement;
    const button = over && over.closest(MUTE_BUTTON_SELECTOR);
    if (button && settings.volumePopup) { showVolumePopup(button); return; }
    if (!volumePopup || volumePopup.hidden) return;
    const isOverPopup = over && over.closest('#delve-volume-popup');
    if (isOverPopup) clearTimeout(volumePopupHideTimer);
    if (isOverPopup || e.buttons) return;
    clearTimeout(volumePopupHideTimer);
    volumePopupHideTimer = setTimeout(() => { volumePopup.hidden = true; }, 250);
  });

