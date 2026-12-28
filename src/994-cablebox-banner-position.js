  // ---------------------------------------------------------------------------
  // Cable box Banner Position (Guide Setup): the channel banner and the information panel at the bottom or the top of the picture.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function cableBannerPositions() {
    return [{ key: 'bottom', name: 'Bottom' }, { key: 'top', name: 'Top' }];
  }
  function startCableBannerPosition({ keptKey, keepSetting }) {
    const TOP_CSS = `
html.delve-cablebox-top-banner .delve-cablebox-banner { top: var(--cb-top); bottom: auto; }
html.delve-cablebox-top-banner .delve-cablebox-banner-list {
  top: 100%; bottom: auto; background: linear-gradient(var(--cb-info-light), var(--cb-info-dark)); clip-path: polygon(0 0, 100% 0, calc(100% - var(--u) * 6) 100%, 0 100%);
}
`;
    const style = document.createElement('style');
    style.textContent = TOP_CSS;
    root.appendChild(style);

    const positions = cableBannerPositions();
    let position = keptKey('cableBoxBannerPosition', positions);
    const apply = () => root.classList.toggle('delve-cablebox-top-banner', position === 'top');
    apply();
    return {
      setting: { name: 'Banner Position', about: 'Choose where the channel banner shows.', choices: positions.map(({ name }) => name),
        get chosen() { return positions.findIndex(({ key }) => key === position); },
        change: index => { position = positions[index].key; keepSetting('cableBoxBannerPosition', position); apply(); } },
    };
  }
