  // ---------------------------------------------------------------------------
  // Cable box Send Reactions (R while watching): a small box in the lower right with the site's reactions. Select presses the
  // site's own button, so no sign-in is needed. The site has no buttons in its ad breaks: the box doesn't open, or closes.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableSendReactions() {
    const IDLE_MS = 10000, REFRESH_MS = 250;
    const SITE_GAP_MS = 250;   // the site ignores a reaction sooner after the last
    const BARS = '.delve-cablebox-banner, .delve-cablebox-scrub';
    const BOX_CSS = `
.delve-cablebox-react {
  --u: var(--cb-u);
  position: fixed; right: calc(var(--cb-right) + var(--u) * 5); bottom: calc(var(--cb-bottom) + var(--cb-react-lift, 0px) + var(--u) * 5); z-index: 2147483646; visibility: visible !important;
  display: flex; gap: calc(var(--u) * 1.2); padding: calc(var(--u) * 1.8) calc(var(--u) * 2.2);
  background: linear-gradient(var(--cb-info-light), var(--cb-info-dark)); border: calc(var(--u) * 0.5) solid var(--cb-line);
}
.delve-cablebox-react[hidden] { display: none; }
.delve-cablebox-react-button {
  display: flex; align-items: center; justify-content: center; width: calc(var(--u) * 7.2); height: calc(var(--u) * 6.4);
  background: var(--cb-bar); color: var(--cb-text); border-radius: calc(var(--u) * 1); box-shadow: var(--cb-large-shadow);
}
.delve-cablebox-react-button > svg { width: calc(var(--u) * 4.6); height: calc(var(--u) * 4.6); }
.delve-cablebox-react-button--on { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
.delve-cablebox-react--waiting svg { opacity: 0.4; }
`;
    const siteButtons = () => [...document.querySelectorAll('.reaction-btn-inline')];
    const nameOf = button => (button.getAttribute('aria-label') || '').replace(/^React: /, '');
    const mustWait = button => button.getAttribute('aria-disabled') === 'true';
    const node = (className, ...content) => {
      const element = document.createElement('div');
      element.className = className;
      element.append(...content);
      return element;
    };

    let box = null, selectedName = '', idleSince = 0, sentAt = 0, refreshTimer = 0;
    const isOpen = () => !!box && !box.hidden;
    const keepOpen = () => { idleSince = Date.now(); };

    function ensureBox() {
      if (box) return;
      const style = document.createElement('style');
      style.textContent = BOX_CSS;
      root.appendChild(style);
      box = node('delve-cablebox-react');
      document.body.appendChild(box);
    }
    function render() {
      const reactions = siteButtons();
      const selected = reactions.find(button => nameOf(button) === selectedName) || reactions[0];
      selectedName = nameOf(selected);
      box.classList.toggle('delve-cablebox-react--waiting', mustWait(selected));
      box.replaceChildren(...reactions.map(button => {
        const name = nameOf(button);
        const element = node('delve-cablebox-react-button' + (name === selectedName ? ' delve-cablebox-react-button--on' : ''), ...[...button.children].map(icon => icon.cloneNode(true)));
        return cableMouseTarget(element, { point: () => { selectedName = name; keepOpen(); refresh(); } });
      }));
      const picture = document.querySelector('.stage-video-wrap');
      if (picture) root.style.setProperty('--cb-react-lift', cableCoveredHeight(picture, BARS) + 'px');
    }
    function refresh() {
      if (!siteButtons().length || Date.now() - idleSince >= IDLE_MS) close();
      else render();
    }
    function open() {
      if (!siteButtons().length) {
        if (!document.querySelector('.stage-dvr-bar--break')) console.warn('[delve] .reaction-btn-inline not found; Cable box sending reactions unavailable');
        return;
      }
      ensureBox();
      box.hidden = false;
      keepOpen();
      render();
      clearInterval(refreshTimer);
      refreshTimer = setInterval(refresh, REFRESH_MS);
    }
    function close() {
      clearInterval(refreshTimer);
      if (box) box.hidden = true;
    }
    function move(direction) {
      const names = siteButtons().map(nameOf);
      selectedName = names[names.indexOf(selectedName) + direction] || selectedName;
    }
    function send() {
      const button = siteButtons().find(siteButton => nameOf(siteButton) === selectedName);
      if (!button || mustWait(button) || Date.now() - sentAt < SITE_GAP_MS) return;
      button.click();
      sentAt = Date.now();
    }

    // A key while the box is open; true when it was for the box.
    function key(name, once = true) {
      const uses = { Escape: close, ArrowLeft: () => move(-1), ArrowRight: () => move(1), Enter: send };
      keepOpen();
      if (!uses[name]) return false;
      if (once) uses[name]();
      if (isOpen()) refresh();
      return true;
    }
    return { open, close, isOpen, key, toggle: () => (isOpen() ? close() : open()) };
  }
