  // ---------------------------------------------------------------------------
  // TV mode (?tv)
  // ---------------------------------------------------------------------------
  // Only Show Mouse (150-tv-mode-mouse.js) runs here. The other saved settings are not touched, so a normal page has them all.
  // The site decides TV mode once, at load, from the same test on the address.
  if (/[?&]tv(=|&|$)/.test(location.search) || root.classList.contains('tv')) {
    console.warn('[delve] ?tv mode; only Show Mouse is available');
    startTvModeMouse();
    return;
  }

  // The Cable box guide reads /schedule in an unseen frame; Delve stays out of it.
  if (window !== window.top && /[?&]delve-schedule(&|$)/.test(location.search)) return;

