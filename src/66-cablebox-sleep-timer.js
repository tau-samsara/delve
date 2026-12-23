  // ---------------------------------------------------------------------------
  // Cable box Sleep Timer (Cable Box Setup): the site's own sleep timer, set by pressing the buttons in its settings panel.
  // When it runs out, the site's fade and GOODNIGHT screen cover the Cable box, and any key or click wakes it.
  // 03-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableSleepTimer({ ended }) {
    const CHOICES = [0, 15, 30, 45, 60];   // the site's minutes; 0 is off
    const RETRY_MS = 1000;
    const TRIES_BEFORE_WARNING = 10;
    const PANEL_WAIT_MS = 1000;
    const SLEEP_CSS = `
/* the site's fade, drawn last so that it covers every Cable box screen */
html.delve-cablebox.sleep-fading body::after {
  content: ''; position: fixed; inset: 0; z-index: 2147483647; visibility: visible; background: #000; opacity: 0;
  animation: sleep-fade-in 6s linear forwards;
}
html.delve-cablebox .sign-off { visibility: visible !important; z-index: 2147483647 !important; }
html.delve-cablebox:has(.sign-off) body > [class*="delve-cablebox-"] { display: none !important; }
`;
    const style = document.createElement('style');
    style.textContent = SLEEP_CSS;
    root.appendChild(style);

    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
    async function appears(selector) {
      for (const start = Date.now(); Date.now() - start < PANEL_WAIT_MS; await wait(20)) {
        const element = document.querySelector(selector);
        if (element) return element;
      }
      return null;
    }

    // Settings, then SLEEP, then the minutes, which closes the panel.
    async function pressSiteButtons(minutes) {
      const settingsButton = document.querySelector('#stage-key-cog');
      if (!settingsButton) return false;
      if (!document.querySelector('#stage-key-cog-panel')) settingsButton.click();
      const sleepRow = await appears('#stage-key-sleep');
      if (!sleepRow) return false;
      if (!document.querySelector('#stage-key-sleep-panel')) sleepRow.click();
      const choice = await appears(`#stage-key-sleep-panel [data-minutes="${minutes}"]`);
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
        ended();
      }
      wasFading = isFading();
    }).observe(root, { attributes: true, attributeFilter: ['class'] });

    // The site wakes on the next key or click, so those go to it, along with the release of the waking key.
    let wakingKeyIsDown = false;
    function takesInput(event) {
      if (isFading() || document.querySelector('.sign-off')) {
        if (event.type === 'keydown') wakingKeyIsDown = true;
        return true;
      }
      if (event.type !== 'keyup' || !wakingKeyIsDown) return false;
      wakingKeyIsDown = false;
      return true;
    }

    return {
      choices: CHOICES.map(minutes => (minutes ? minutes + ' Minutes' : 'Off')),
      chosenIndex: () => CHOICES.indexOf(chosen),
      choose: index => { chosen = CHOICES[index]; setSiteTimer(); },
      minutesLeft: () => (running && running === chosen ? Math.max(1, Math.ceil((endsAt - Date.now()) / 60000)) : 0),
      takesInput,
    };
  }

