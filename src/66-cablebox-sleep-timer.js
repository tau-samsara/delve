  // ---------------------------------------------------------------------------
  // Cable box Sleep Timer (Cable Box Setup): the site's own sleep timer, set by pressing the buttons in its settings panel.
  // When it runs out, the site's fade and GOODNIGHT screen cover the Cable box, and any key or click wakes it.
  // The same goes for the site's STILL WATCHING? screen, which comes up after four hours without a key.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableSleepTimer({ onChange }) {
    const CHOICES = [0, 15, 30, 45, 60];   // the site's minutes; 0 is off
    const RETRY_MS = 1000;
    const TRIES_BEFORE_WARNING = 10;
    const SLEEP_CSS = `
/* the site's fade, drawn last so that it covers every Cable box screen */
html.delve-cablebox.sleep-fading body::after {
  content: ''; position: fixed; inset: 0; z-index: 2147483647; visibility: visible; background: #000; opacity: 0;
  animation: sleep-fade-in 6s linear forwards;
}
html.delve-cablebox :is(.sign-off, .still-watching) { visibility: visible !important; z-index: 2147483647 !important; }
html.delve-cablebox:has(.sign-off, .still-watching) body > [class*="delve-cablebox-"] { display: none !important; }
/* both in the look of the channel number box, with the menus' highlighted button */
html.delve-cablebox :is(.sign-off, .still-watching) { background: #000; }
html.delve-cablebox :is(.sign-off-card, .still-watching-card) {
  --u: var(--cb-u);
  box-sizing: border-box; width: min(calc(var(--u) * 80), 100%); gap: calc(var(--u) * 2); padding: calc(var(--u) * 3);
  background: linear-gradient(var(--cb-info-light), var(--cb-info-dark)) !important; border: calc(var(--u) * 0.5) solid var(--cb-line) !important;
  border-radius: 0 !important; box-shadow: none !important;
}
html.delve-cablebox :is(.sign-off-card, .still-watching-card) > :is(span, button) {
  color: var(--cb-info-text); font: var(--cb-weight) var(--cb-size-text) / 1.25 var(--cb-font); letter-spacing: normal; text-shadow: var(--cb-text-shadow); text-wrap: balance;
}
html.delve-cablebox :is(.sign-off-card, .still-watching-card) > :is(.sign-off-glyph, .sign-off-title, .still-watching-title) { color: var(--cb-highlight); }
html.delve-cablebox .sign-off-glyph { width: calc(var(--u) * 10); height: calc(var(--u) * 7.5); filter: drop-shadow(var(--cb-large-shadow)); }
html.delve-cablebox :is(.sign-off-card, .still-watching-card) > :is(.sign-off-key, .still-watching-key) {
  min-width: 0; min-height: 0; height: auto; font-size: var(--cb-size-text); padding: calc(var(--u) * 0.8) calc(var(--u) * 4);
  background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; border: calc(var(--u) * 0.5) solid var(--cb-line); border-radius: 999px; box-shadow: none; outline: none;
}
`;
    const style = document.createElement('style');
    style.textContent = SLEEP_CSS;
    root.appendChild(style);

    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

    // Settings, then SLEEP, then the minutes, which closes the panel.
    async function pressSiteButtons(minutes) {
      const settingsButton = document.querySelector('#stage-key-cog');
      if (!settingsButton) return false;
      if (!document.querySelector('#stage-key-cog-panel')) settingsButton.click();
      const sleepRow = await cableElementAppears('#stage-key-sleep');
      if (!sleepRow) return false;
      if (!document.querySelector('#stage-key-sleep-panel')) sleepRow.click();
      const choice = await cableElementAppears(`#stage-key-sleep-panel [data-minutes="${minutes}"]`);
      if (!choice) return false;
      choice.click();
      return true;
    }

    let chosen = 0, running = 0, endsAt = 0, pressing = false;
    async function setSiteTimer() {
      if (pressing) return;
      pressing = true;
      for (let tries = 1; running !== chosen; tries++) {
        const minutes = chosen;
        if (await pressSiteButtons(minutes)) {
          running = minutes;
          endsAt = Date.now() + minutes * 60000;
          onChange();
          continue;
        }
        if (tries === TRIES_BEFORE_WARNING) console.warn('[delve] #stage-key-cog sleep buttons not found; Cable box Sleep Timer unavailable');
        await wait(RETRY_MS);   // the site takes its buttons away at times
      }
      pressing = false;
    }

    const isFading = () => root.classList.contains('sleep-fading');
    let wasFading = false;
    new MutationObserver(() => {
      if (wasFading && !isFading()) {   // run out or woken: the site's timer is off
        chosen = running = 0;
        onChange();
      }
      wasFading = isFading();
    }).observe(root, { attributes: true, attributeFilter: ['class'] });

    // The site wakes on the next key or click, so those go to it, along with the release of the waking key.
    let wakingKeyIsDown = false;
    const isAsleep = () => isFading() || !!document.querySelector('.sign-off, .still-watching');
    function takesInput(event) {
      if (isAsleep()) {
        if (event.type === 'keydown') wakingKeyIsDown = true;
        return true;
      }
      if (event.type !== 'keyup' || !wakingKeyIsDown) return false;
      wakingKeyIsDown = false;
      return true;
    }

    // A gamepad button isn't a key the site hears, so it gets one that does nothing else.
    function wake() {
      ['keydown', 'keyup'].forEach(type => document.dispatchEvent(new KeyboardEvent(type, { key: 'Shift', bubbles: true, cancelable: true })));
    }

    // The Cable box keeps input from the site, so its four-hour wait is restarted with a wheel event, which does nothing else there.
    function countAsActivity(event) {
      if (['keydown', 'pointerdown', 'wheel'].includes(event.type)) window.dispatchEvent(new Event('wheel'));
    }

    return {
      choices: CHOICES.map(minutes => (minutes ? minutes + ' Minutes' : 'Off')),
      chosenIndex: () => CHOICES.indexOf(chosen),
      choose: index => { chosen = CHOICES[index]; setSiteTimer(); },
      minutesLeft: () => (running && running === chosen ? Math.max(1, Math.ceil((endsAt - Date.now()) / 60000)) : 0),
      isAsleep,
      wake,
      takesInput,
      countAsActivity,
    };
  }
  // An element of the site's settings panel, once it is drawn; null after a second.
  async function cableElementAppears(selector) {
    for (const start = Date.now(); Date.now() - start < 1000; await new Promise(resolve => setTimeout(resolve, 20))) {
      const element = document.querySelector(selector);
      if (element) return element;
    }
    return null;
  }
