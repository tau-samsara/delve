  // ---------------------------------------------------------------------------
  // Cable box volume: + and - change it in 20 steps, M mutes, on every Cable box screen. Shown as green text and bars over
  // the picture, like an old television set. It moves the site's own (hidden) volume slider; keys come from 03-cablebox.js.
  // 03-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableVolume({ keptVolume, keepVolume, turnSoundOn }) {
    const STEPS = 20;
    const SHOW_MS = 3000;
    const VOLUME_CSS = `
.delve-cablebox-volume {
  --u: var(--cb-u);
  position: fixed; left: calc(var(--cb-left) + var(--u) * 6); bottom: calc(var(--cb-top) + var(--u) * 10); z-index: 2147483647;
  visibility: visible !important; pointer-events: none; color: #2f3; font: var(--cb-weight) calc(var(--u) * 5) / 1.2 var(--cb-font); text-align: left;
}
.delve-cablebox-volume[hidden] { display: none; }
body:has(> .delve-cablebox-mini:not([hidden])) .delve-cablebox-volume { bottom: calc(var(--cb-top) + var(--u) * 30); }
body:has(> :is(.delve-cablebox-banner, .delve-cablebox-quick):not([hidden])) .delve-cablebox-volume { bottom: calc(var(--cb-top) + var(--u) * 35); }
/* over the small picture: unreadable on the rows and menus */
html.delve-cablebox:is(.delve-cablebox-guide-open, .delve-cablebox-program-open, .delve-cablebox-airtimes-open, .delve-cablebox-list-open, .delve-cablebox-main-open) .delve-cablebox-volume {
  --u: calc(var(--cb-u) * 0.75);
  left: calc(var(--cb-left) + var(--cb-width) - var(--cb-picture-width) + var(--u) * 3); bottom: calc(var(--cb-top) + var(--cb-height) * 0.566 + var(--u) * 3);
}
/* Title Search has no picture: in its bottom strip */
html.delve-cablebox.delve-cablebox-search-open:not(.delve-cablebox-program-open, .delve-cablebox-airtimes-open) .delve-cablebox-volume {
  --u: calc(var(--cb-u) * 0.6); left: calc(var(--cb-left) + var(--cb-u) * 2.4); bottom: calc(var(--cb-top) + var(--cb-u) * 1.2);
}
.delve-cablebox-volume-line { display: flex; align-items: center; gap: calc(var(--u) * 1.2); }
.delve-cablebox-volume-line[hidden] { display: none; }
.delve-cablebox-volume-bar { width: calc(var(--u) * 1.4); height: calc(var(--u) * 0.7); background: currentColor; }
.delve-cablebox-volume-bar--on { height: calc(var(--u) * 5); }
.delve-cablebox-volume-number { padding-left: calc(var(--u) * 1.2); }
`;
    const siteSlider = () => document.querySelector('.player-volume-slider');

    let level = Math.round(keptVolume() * STEPS), muted = false;
    let display = null, title, line, number, hideTimer = 0, warned = false;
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
      title = node('div', 'delve-cablebox-volume-title');
      line = node('div', 'delve-cablebox-volume-line');
      number = node('span', 'delve-cablebox-volume-number');
      line.append(...Array.from({ length: STEPS }, () => node('span', 'delve-cablebox-volume-bar')), number);
      display = node('div', 'delve-cablebox-volume');
      display.append(title, line);
      document.body.appendChild(display);
    }
    // The volume for a few seconds; MUTE until the sound is back on.
    function show() {
      ensureDisplay();
      clearTimeout(hideTimer);
      title.textContent = muted ? 'MUTE' : 'VOLUME';
      line.hidden = muted;
      number.textContent = level;
      line.querySelectorAll('.delve-cablebox-volume-bar').forEach((bar, index) => bar.classList.toggle('delve-cablebox-volume-bar--on', index < level));
      display.hidden = false;
      if (!muted) hideTimer = setTimeout(() => { display.hidden = true; }, SHOW_MS);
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
    function change(step) {
      turnSoundOn();
      muted = false;
      level = Math.max(0, Math.min(STEPS, level + step));
      setVolume(level / STEPS);
      if (level) keepVolume(level / STEPS);   // the normal site keeps no silent volume either
      show();
    }
    function toggleMute() {
      const soundBlocked = !!document.querySelector('.stage-sound-prompt');
      if (soundBlocked) turnSoundOn();
      muted = !muted && !soundBlocked;
      if (muted) setMuted(true);
      else setVolume(level / STEPS);
      show();
    }

    // The kept volume applies once the video has sound: unmuting it sooner makes the browser pause it.
    let applied = false;
    function videoChanged(event) {
      const video = event.target;
      if (!video.matches || !video.matches('.stage-video') || video.muted) return;
      if (!applied && siteSlider()) {
        applied = true;
        setVolume(keptVolume());
      }
      if (muted) {   // the site turned the sound back on
        muted = false;
        display.hidden = true;
      }
    }
    ['playing', 'volumechange'].forEach(type => document.addEventListener(type, videoChanged, true));

    // True when the key was used. = and _ are + and - with the other Shift.
    function key(name, once) {
      if (name === '+' || name === '=') change(1);
      else if (name === '-' || name === '_') change(-1);
      else if (name === 'm' || name === 'M') { if (once) toggleMute(); }
      else return false;
      return true;
    }
    return { key };
  }

