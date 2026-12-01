  // ---------------------------------------------------------------------------
  // Key row icons: the player buttons Delve adds (THEATER, PICTURE, AUDIO, TUBE, WATERMARK, AUTO) show an icon, with the name in the tooltip.
  // ---------------------------------------------------------------------------
  const KEY_ICON_CSS = `
:is(.stage-volume-bar, .stage-dvr-bar) .delve-key-icon { display: inline-flex; align-items: center; justify-content: center; gap: 4px; }
.delve-key-icon svg { display: block; width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; pointer-events: none; }
@media (max-width: 480px) {
  .stage--watch:not(.stage--fill) .stage-keys.stage-keys--more { max-height: 260px; }
  .stage:not(.stage--fill) .stage-keys--more::before { content: ""; order: 13; flex: 0 0 100%; height: 0; }
  .stage:not(.stage--fill) .stage-keys--more :is(.stage-volume-bar, .stage-dvr-bar) > :is(.delve-audio-ctl, .delve-picture-ctl, .delve-crt-ctl, .delve-watermark-ctl, .delve-auto-ctl, .delve-theater-key) { order: 14; flex: 1 1 0; padding: 0 1px; }
  .stage:not(.stage--fill) .stage-keys--more .stage-volume-bar > .delve-theater-key { padding: 0; }
  .stage:not(.stage--fill) .stage-keys--more :is(.delve-audio-ctl, .delve-picture-ctl, .delve-crt-ctl, .delve-watermark-ctl, .delve-auto-ctl) > button { flex: 1 1 auto; }
}
`;
  const KEY_ICONS = {
    theater: '<rect x="1.5" y="3" width="13" height="10" rx="1"/><rect x="4.5" y="6" width="7" height="4" fill="currentColor"/>',
    picture: '<circle cx="8" cy="8" r="5.5"/><path d="M8 2.5v11a5.5 5.5 0 0 0 0-11z" fill="currentColor"/>',
    audio: '<path d="M4 2.5v11M8 2.5v11M12 2.5v11"/><rect x="2.5" y="9" width="3" height="2" fill="currentColor"/><rect x="6.5" y="4" width="3" height="2" fill="currentColor"/><rect x="10.5" y="7" width="3" height="2" fill="currentColor"/>',
    tube: '<rect x="2" y="2.5" width="12" height="9" rx="3"/><path d="M5.5 14h5"/>',
    auto: '<path d="M13.5 8a5.5 5.5 0 1 1-1.8-4.1"/><path d="M13.5 2.5v3.2h-3.2"/><circle cx="8" cy="8" r="1.2" fill="currentColor"/>',
    watermark: '<path d="M8 2s-4.5 4.6-4.5 8a4.5 4.5 0 0 0 9 0C12.5 6.6 8 2 8 2z"/><path d="M6 10.5a2.2 2.2 0 0 0 2 2" />',
  };
  function setKeyIcon(button, icon, name, tip) {
    button.classList.add('delve-key-icon');
    button.setAttribute('aria-label', name);
    button.title = tip;
    button.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true">' + KEY_ICONS[icon] + '</svg>';
  }
  // PICTURE (or TUBE), WATERMARK and THEATER sit together, in this order, at the end of the bar after the site's keys.
  const PICTURE_KEY_ORDER = ['delve-picture-ctl', 'delve-crt-ctl', 'delve-watermark-ctl', 'delve-theater-key'];
  function placePictureKey(bar, ctl) {
    const laterKeys = PICTURE_KEY_ORDER.slice(PICTURE_KEY_ORDER.findIndex(name => ctl.classList.contains(name)) + 1);
    const before = laterKeys.map(name => bar.querySelector(':scope > .' + name)).find(Boolean) || null;
    if (ctl.parentElement === bar && ctl.nextElementSibling === before) return;
    bar.insertBefore(ctl, before);
  }
