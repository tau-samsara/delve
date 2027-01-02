  // ---------------------------------------------------------------------------
  // Feature information: what the ? on a feature's card in the Delve menu (17) opens, inside the card. Each FEATURES key (03) has its
  // text here. Hoisted functions only: 14-cablebox.js returns before this file runs; called by 17-menu.js.
  // ---------------------------------------------------------------------------
  function featureInformationCss() {
    return `
.delve-menu-feature-box { position: relative; display: flex; flex-direction: column; background: var(--menu-deep); box-shadow: inset 0 0 0 1px var(--menu-line); }
.delve-menu-feature-box:has(> [aria-pressed="true"]) { box-shadow: inset 0 0 0 1px var(--menu-gold); }
.delve-menu-feature-box--open { grid-column: 1 / -1; }
.delve-menu-info-key { position: absolute; top: 12px; right: 72px; width: 24px; height: 24px; padding: 0; border: 0; background: none; box-shadow: inset 0 0 0 1px var(--menu-line); color: var(--cyan, #00ccdd); font: inherit; line-height: 24px; text-align: center; cursor: pointer; }
.delve-menu-info-key:is(:hover, [aria-expanded="true"]) { box-shadow: inset 0 0 0 1px var(--menu-gold); color: var(--menu-gold); }
.delve-menu-info { display: grid; grid-template-columns: max-content minmax(0, 1fr); gap: 8px 14px; margin: 0 12px 12px; padding-top: 10px; border-top: 1px solid var(--menu-line); }
.delve-menu-info > p { grid-column: 1 / -1; margin: 0; }
.delve-menu-info > span { color: var(--menu-gold); }
@media (max-width: 700px) {
  .delve-menu-info { grid-template-columns: minmax(0, 1fr); gap: 2px; }
  .delve-menu-info > :not(span) { margin-bottom: 8px; }
}
`;
  }

  // what: what it does in full; where: where its button or effect is; note: limits and what else it needs.
  function featureInformation() {
    return {
      programInfo: {
        what: 'Program cards and the playing program get links to IMDb and the Internet Archive, each with a button that copies the link.',
        where: 'Click a program in the guide to open its card. The links are also under the playing program in the guide, Watch and Chat.',
        note: 'A program that is playing or already over opens its card too, instead of tuning to the channel.',
      },
      favoritesOn: {
        what: "Star the channels you like. The ★ Favorites button then shows only those.",
        where: "The star is at the left of each channel in the guide. A channel's own page has a FAVORITE button.",
        note: "These are the site's own favorites, so they follow your account when you are signed in.",
      },
      hideChannelsOn: {
        what: 'Hidden channels are gone from the guide. Channel Up and Down, SPELUNK, Auto spelunk and Search skip them.',
        where: "The ✕ beside each channel hides it, and so does HIDE CHANNEL on a channel's own page. ⊘ Hidden, above the guide, shows them again, each with a ↺ to bring it back.",
        note: 'A hidden channel you open by its address does not play.',
      },
      sortOn: {
        what: 'Order the channels by number, name or most watched, or with your favorites first.',
        where: 'The Sort drop-down above the guide.',
        note: 'A channel that moves up while you watch flashes yellow.',
      },
      searchOn: {
        what: 'Search channels, series, people, programs and their descriptions. Click a result to see when it is on.',
        where: 'The Search button above the guide. The drop-down in its window lists only series, or movies by genre.',
        note: "Hidden channels are left out. The site's own search, in the top bar, covers the next 24 hours and stays as it is.",
      },
      clock24: {
        what: "The clock and the program times use the 24-hour clock.",
        where: "The top bar's clock, the guide, Up next and the guide's tooltips.",
      },
      watcherTotal: {
        what: 'The number of people watching shows as 1,328 instead of 1.3K.',
        where: 'The top bar, left of the clock, instead of the guide.',
        note: 'In windows up to 640 pixels wide it stays in the guide.',
      },
      showBreaks: {
        what: 'A pale strip marks the break between two programs, as wide as the break is long.',
        where: 'In the guide. Otherwise each program is drawn up to the start of the next one.',
        note: 'A break that is on now is not marked.',
      },
      showAired: {
        what: 'The program before the one playing now stays in the guide while there is room for it, as on the site. Switch this off to leave its cell empty.',
        where: 'At the left edge of the guide.',
      },
      showPlayHead: {
        what: 'A thin red line marks the current time and moves as time passes.',
        where: "Down the whole guide, behind the titles.",
        note: 'It is out of view while the guide is moved to later times.',
      },
      guideTitlesOnly: {
        what: "Hides the line under each program's title: its tags, year and length.",
        where: 'In the guide. The block above it still shows them for the playing program.',
      },
      seriesTitles: {
        what: 'A program is called "Double Dare" instead of "Double Dare: Mad Dogs". The episode goes before the description: "Mad Dogs," S2/Ep1.',
        where: "The guide, Now playing, Up next, program cards, the site's schedule pages, Search and Program list.",
        note: 'Point at a program in the guide for its whole title. Marathons keep their titles, and so do programs shown without a description to hold the episode.',
      },
      tapesOn: {
        what: 'Check out up to 5 programs and keep them for 48 hours. They play one after another on a TAPES channel of your own.',
        where: 'The Check out tape button: for the playing program, on program cards and in Search. The TAPES tab above the guide lists your tapes, to play, reorder or return.',
        note: "A whole marathon can't be checked out, only its programs.",
      },
      programList: {
        what: "See everything in a channel's line-up from A to Z, what is new in it and what was removed, and when each program is next on.",
        where: "The list button to the right of each channel's name in the guide.",
      },
      theater: {
        what: 'The video fills the whole window on black. The buttons hide after 3 seconds and come back when you move the mouse.',
        where: 'The THEATER button under the video, in Watch and Chat. Press it again to go back.',
      },
      pictureOn: {
        what: 'Sliders for brightness, contrast, saturation, dimming, zoom, stretch and position, and a crop to 4:3, 16:9 or 21:9.',
        where: 'The PICTURE button under the video, in Watch and Chat.',
        note: "Can't be on together with Tube: switching one on switches the other off.",
      },
      audioOn: {
        what: 'Boosts or evens out the volume, removes hiss and hum, and has an equalizer, mono, audio sync and effects such as reverb.',
        where: 'The AUDIO button, left of the mute button under the video, in Watch and Chat.',
        note: 'Delve then loads the video from archive.org itself. Tampermonkey may ask once to allow that.',
      },
      preloadFavorites: {
        what: 'Loads the start of what is on now on your favorite channels, so they start faster when you change to one.',
        where: 'It works by itself; there is no button.',
        note: 'Needs Audio tweaks on, and uses more data.',
      },
      watermarkOn: {
        what: "Puts the channel's logo over a corner of the picture, as TV channels do. Choose its size, opacity, corner and colors.",
        where: 'The WATERMARK button under the video, in Watch and Chat.',
        note: 'The logo stays off until you turn it on there.',
      },
      crtOn: {
        what: 'Redraws the video as on an old TV, with scanlines, a curved screen, glass and a cabinet. Pick a preset or set up your own.',
        where: 'The TUBE button under the video, in Watch and Chat.',
        note: "Can't be on together with Picture tweaks: switching one on switches the other off.",
      },
      volumePopup: {
        what: 'Adds a small volume slider to the guide, where the site has only a mute button.',
        where: 'Point at the mute button under the small video in the guide.',
        note: 'The slider does not mute or unmute.',
      },
      autoSpelunkOn: {
        what: 'Presses SPELUNK for you every 15 or 30 seconds, or every 1 or 5 minutes.',
        where: 'The circular arrow next to the SPELUNK button, where you pick the time.',
        note: 'With Favorites on, it can pick from your starred channels only.',
      },
      playbackLocked: {
        what: "Blocks pause, rewind and fast forward, so a stray click or key doesn't take you off live. Play and Live always work.",
        where: "The player's buttons, which are dimmed, its progress bar and the site's keys.",
        note: 'This is the same switch as in the Cable box.',
      },
      stayInWatch: {
        what: "The site opens a channel's Chat page when you refresh in Watch. With this on, Watch opens again, on the same channel.",
        where: 'It works by itself; there is no button.',
        note: "Each refresh adds one more step to the browser's Back button.",
      },
    };
  }

  // The card's ? button and the text it opens.
  function addFeatureInformation(box, key, name) {
    const { what, where, note } = featureInformation()[key];
    const text = el('div', 'delve-menu-info'), infoKey = menuButton('delve-menu-info-key', '?', () => toggle());
    text.id = 'delve-info-' + key;
    text.append(el('p', '', what), el('span', '', 'Where'), el('div', '', where));
    if (note) text.append(el('span', '', 'Good to know'), el('div', '', note));
    infoKey.setAttribute('aria-label', 'About ' + name);
    infoKey.setAttribute('aria-controls', text.id);
    function setOpen(isOpened) {
      text.hidden = !isOpened;
      infoKey.setAttribute('aria-expanded', String(isOpened));
      box.classList.toggle('delve-menu-feature-box--open', isOpened);
    }
    // The opened card takes a whole row, which can move it: the list scrolls along, so the ? stays at the mouse's height.
    function toggle() {
      const top = infoKey.getBoundingClientRect().top;
      setOpen(text.hidden);
      infoKey.closest('.delve-menu-scroll').scrollTop += infoKey.getBoundingClientRect().top - top;
    }
    setOpen(false);
    box.append(infoKey, text);
  }
