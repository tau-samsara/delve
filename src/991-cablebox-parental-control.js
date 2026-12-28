  // ---------------------------------------------------------------------------
  // Cable box Parental Control (Setup): locks TV-MA programs with the site's own Hide TV-MA Tapes setting. A locked program is
  // called "TV-MA Programming" on every screen, and a LOCKED notice (1490) shows over the picture in place of the site's card.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function cableLocksMature() {
    try { return localStorage.getItem('spelunkr-hide-tvma') === '1'; } catch (e) { return false; }   // storage blocked
  }
  function cableLockedTitle() { return 'TV-MA Programming'; }
  // The site's own title for a hidden program becomes the Cable box's.
  function cableProgramTitle(title) { return title === '[TV-MA] HIDDEN' ? cableLockedTitle() : title; }
  // In place of schedule.programDetails()'s answer.
  function cableLockedDetails() {
    return { item: {}, year: '', description: '', director: '', imdbId: '', stars: [], mature: true, locked: true, definition: '' };
  }
  // The site's card is up in place of a hidden program.
  function cableShowsLockedProgram() { return !!document.querySelector('.stage-video-wrap .hidden-slate'); }
  function cableLockPath() {
    const keyhole = 'M12 12a1.7 1.7 0 1 0 0 3.4a1.7 1.7 0 1 0 0-3.4zM12 15.2L9.6 18.6H14.4z';
    return 'M6 10.6V8.6a6 6 0 0 1 12 0v2h2v9.8H4v-9.8zM8.6 10.6h6.8V8.6a3.4 3.4 0 0 0-6.8 0z' + keyhole;
  }
  function cableLockIcon(className) {
    const SVG = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('class', className);
    svg.setAttribute('viewBox', '4 2 16 19');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Locked');
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', cableLockPath());
    path.setAttribute('fill', 'currentColor');
    svg.appendChild(path);
    return svg;
  }

  function startCableParentalControl({ schedule, seriesTitles, currentChannel, onChange }) {
    const SITE_CHANGE_EVENT = 'spelunkr:this-tv', STORAGE_KEY = 'spelunkr-hide-tvma';
    const AHEAD_MS = 24 * 3600e3;

    // "Back at 5:58p with Tenchi Muyo!", or nothing until the listings are read.
    function whenBack() {
      const channel = currentChannel(), now = Date.now();
      const next = channel && schedule.programs(channel.id, now, now + AHEAD_MS).find(({ title, start }) => start > now && title !== cableLockedTitle());
      return next ? 'Back at ' + cableClockTime(new Date(next.start)) + ' with ' + seriesTitles.shown(channel, next.title).title : '';
    }

    // The setting can also change on the site's Profile page in another tab.
    let wasLocking = cableLocksMature();
    function noticeChange() {
      if (cableLocksMature() === wasLocking) return;
      wasLocking = !wasLocking;
      schedule.reload();
      onChange();
    }
    window.addEventListener(SITE_CHANGE_EVENT, noticeChange);
    window.addEventListener('storage', noticeChange);
    function changeLock(on) {
      try {
        if (on) localStorage.setItem(STORAGE_KEY, '1');
        else localStorage.removeItem(STORAGE_KEY);
      } catch (e) { console.warn('[delve] could not save the TV-MA lock', e); return; }
      window.dispatchEvent(new CustomEvent(SITE_CHANGE_EVENT));   // the site re-reads it
    }
    return {
      whenBack,
      settings: [
        { name: 'TV-MA Programs', about: 'Lock programs rated TV-MA and hide their titles.', choices: ['Unlocked', 'Locked'],
          get chosen() { return cableLocksMature() ? 1 : 0; }, change: index => changeLock(index === 1) },
      ],
    };
  }
