  // ---------------------------------------------------------------------------
  // Cable box volume: + and - change it in 20 steps, M mutes. Shown over everything on every Cable box screen, like an old
  // television set: green text and bars at the bottom center, and a speaker with an X at the top right while muted
  // or while the browser blocks the sound, then with a message beside it.
  // It moves the site's own (hidden) volume slider; keys come from 140-cablebox-key-presses.js.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableVolume({ keptVolume, keepVolume, keptMuted, keepMuted, turnSoundOn }) {
    const STEPS = 20;
    const SHOW_MS = 3000;
    const VOLUME_CSS = `
.delve-cablebox-volume {
  --u: var(--cb-u);
  position: fixed; left: var(--cb-center-x); transform: translateX(-50%); bottom: calc(var(--cb-bottom) + var(--u) * 10); z-index: 2147483647;
  visibility: visible !important; pointer-events: none; color: #2f3; font: var(--cb-weight) calc(var(--u) * 5) / 1.2 var(--cb-font); text-align: center;
}
.delve-cablebox-volume--muted { inset: calc(var(--cb-top) + var(--u) * 3) calc(var(--cb-left) + var(--u) * 3) auto auto; transform: none; display: flex; align-items: center; gap: calc(var(--u) * 2); }
.delve-cablebox-volume[hidden] { display: none; }
.delve-cablebox-mute-icon { display: none; width: calc(var(--u) * 11.4); height: calc(var(--u) * 9.2); }
.delve-cablebox-volume--muted .delve-cablebox-mute-icon { display: block; }
.delve-cablebox-volume--muted > :is(.delve-cablebox-volume-title, .delve-cablebox-volume-line) { display: none; }
.delve-cablebox-sound-message { display: none; font-size: var(--cb-size-text); }
.delve-cablebox-volume--blocked .delve-cablebox-sound-message { display: block; }
.delve-cablebox-volume-line { display: flex; align-items: center; gap: calc(var(--u) * 1.2); }
.delve-cablebox-volume-bar { width: calc(var(--u) * 1.4); height: calc(var(--u) * 0.7); background: currentColor; }
.delve-cablebox-volume-bar--on { height: calc(var(--u) * 5); }
.delve-cablebox-volume-number { padding-left: calc(var(--u) * 1.2); }
`;
    function muteIcon() {
      const SVG = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(SVG, 'svg');
      svg.setAttribute('class', 'delve-cablebox-mute-icon');
      svg.setAttribute('viewBox', '4 7 42 34');
      const draw = (path, attributes) => {
        const shape = document.createElementNS(SVG, 'path');
        shape.setAttribute('d', path);
        Object.keys(attributes).forEach(name => shape.setAttribute(name, attributes[name]));
        svg.appendChild(shape);
      };
      draw('M4 17h9l12-10v34L13 31H4z', { fill: 'currentColor' });
      draw('M31 17l13 14M44 17L31 31', { stroke: 'currentColor', 'stroke-width': 4 });
      return svg;
    }
    const siteSlider = () => document.querySelector('.player-volume-slider');

    let level = Math.round(keptVolume() * STEPS), muted = keptMuted;
    let staysMuted = keptMuted;   // until a volume or mute key, whatever the site does as it starts
    let volumeShowing = false;
    let display = null, line, number, hideTimer = 0, warned = false;
    function ensureDisplay() {
      if (display) return;
      const style = document.createElement('style');
      style.textContent = VOLUME_CSS;
      root.appendChild(style);
      const node = (tag, className) => {
        const element = document.createElement(tag);
        element.className = className;
        return element;
      };
      const title = node('div', 'delve-cablebox-volume-title');
      title.textContent = 'VOLUME';
      line = node('div', 'delve-cablebox-volume-line');
      number = node('span', 'delve-cablebox-volume-number');
      line.append(...Array.from({ length: STEPS }, () => node('span', 'delve-cablebox-volume-bar')), number);
      display = node('div', 'delve-cablebox-volume');
      const message = node('div', 'delve-cablebox-sound-message');
      message.textContent = cableUsedByFinger().matches ? 'TAP FOR SOUND' : 'PRESS ANY KEY FOR SOUND';
      display.append(title, line, message, muteIcon());
      document.body.appendChild(display);
    }
    const soundBlocked = () => !!document.querySelector('.stage-sound-prompt');
    const waitsForSound = () => soundBlocked() && !muted;
    // The volume for a few seconds; the mute icon until the sound is on.
    function refresh() {
      if (!document.body) return;
      const silent = muted || soundBlocked();
      if (!volumeShowing && !silent) {
        if (display) display.hidden = true;
        return;
      }
      ensureDisplay();
      display.classList.toggle('delve-cablebox-volume--muted', !volumeShowing);
      display.classList.toggle('delve-cablebox-volume--blocked', !volumeShowing && waitsForSound());
      display.hidden = false;
    }
    function show() {
      ensureDisplay();
      clearTimeout(hideTimer);
      volumeShowing = !muted;
      number.textContent = level;
      line.querySelectorAll('.delve-cablebox-volume-bar').forEach((bar, index) => bar.classList.toggle('delve-cablebox-volume-bar--on', index < level));
      refresh();
      if (volumeShowing) hideTimer = setTimeout(() => { volumeShowing = false; refresh(); }, SHOW_MS);
    }

    // Moving the site's slider also unmutes.
    function setVolume(volume) {
      const slider = siteSlider(), video = document.querySelector('.stage-video');
      if (video) video.volume = volume;
      if (!slider) {
        if (!warned) console.warn('[delve] .player-volume-slider not found; Cable box volume may not last past this program');
        warned = true;
        if (video) video.muted = volume === 0;
        return;
      }
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(slider, String(volume));
      slider.dispatchEvent(new Event('input', { bubbles: true }));
    }
    function changeMuted(isMuted) {
      staysMuted = false;
      if (muted === isMuted) return;
      muted = isMuted;
      keepMuted(isMuted);
    }
    function change(step) {
      changeMuted(false);
      turnSoundOn();
      level = Math.max(0, Math.min(STEPS, level + step));
      setVolume(level / STEPS);
      if (level) keepVolume(level / STEPS);   // the normal site keeps no silent volume either
      show();
    }
    function toggleMute() {
      const wasBlocked = soundBlocked();
      changeMuted(!muted && !wasBlocked);
      if (wasBlocked) turnSoundOn();
      if (muted) setMuted(true);
      else setVolume(level / STEPS);
      show();
    }

    // The kept volume applies once the video has sound: unmuting it sooner makes the browser pause it.
    let applied = false;
    function videoChanged(event) {
      const video = event.target;
      if (!video.matches || !video.matches('.stage-video') || video.muted) return;
      if (staysMuted) { setMuted(true); return; }
      if (!applied && siteSlider()) {
        applied = true;
        setVolume(keptVolume());
      }
      if (muted) {   // the site turned the sound back on
        changeMuted(false);
        refresh();
      }
    }
    ['playing', 'volumechange'].forEach(type => document.addEventListener(type, videoChanged, true));

    // True when the action was one of these.
    function key(action, once) {
      if (action === 'volumeUp') change(1);
      else if (action === 'volumeDown') change(-1);
      else if (action === 'mute') { if (once) toggleMute(); }
      else return false;
      return true;
    }
    refresh();
    return { key, refresh, waitsForSound, isMuted: () => muted };
  }

