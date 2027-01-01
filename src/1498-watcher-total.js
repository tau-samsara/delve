  // ---------------------------------------------------------------------------
  // Watcher count: the guide's total of people watching every channel, moved into the nav bar left of the clock and written
  // out in full (1,328, not 1.3K). Not in narrow windows, where the bar has no room. Hoisted functions only; started by 62-start.js.
  // ---------------------------------------------------------------------------
  function watcherTotalCss() {
    return `
html[data-delve-watcher-total] .grid-time-header .grid-time-viewers { display: none !important; }
html .prevue-header-bar > .delve-watcher-total.grid-time-viewers { display: inline-flex; order: 5; flex: none; margin-left: 8px; font-family: var(--8s-nav-f); font-size: var(--8s-nav-s); line-height: 16px; }
`;
  }

  // As the site shortens it: 1328 is "1.3K", 12345 is "12K".
  function shortWatcherTotal(total) {
    if (total < 1000) return String(total);
    if (total >= 10000) return Math.floor(total / 1000) + 'K';
    return (Math.floor(total / 100) / 10).toFixed(1).replace(/\.0$/, '') + 'K';
  }

  // The site only writes the short total; the channels' own counts add up to the full one.
  function fullWatcherTotal(siteText) {
    const total = [...document.querySelectorAll('.grid-row[data-channel] .grid-channel-viewers')]
      .reduce((sum, counter) => sum + (parseInt(counter.title.replace(/\D/g, ''), 10) || 0), 0);
    return shortWatcherTotal(total) === siteText ? total.toLocaleString('en-US') : siteText;
  }

  function startWatcherTotal() {
    const READ_EVERY_MS = 1000;   // the header clock's tick brings the next page pass
    let warned = false;
    let shownTotal = '', readFor = null, readAt = 0;
    function currentTotal(siteText) {
      if (siteText !== readFor || Date.now() - readAt >= READ_EVERY_MS) {
        shownTotal = fullWatcherTotal(siteText);
        readFor = siteText;
        readAt = Date.now();
      }
      return shownTotal;
    }

    function remove() {
      document.querySelector('.delve-watcher-total')?.remove();
      root.removeAttribute('data-delve-watcher-total');
    }

    function warnIfMissing() {
      if (warned || !document.querySelector('.grid-channel-viewers')) return;   // the counts load after the guide
      warned = true;
      console.warn('[delve] .grid-time-viewers not found; Watcher count unavailable');
    }

    function ensure() {
      const isNarrow = window.matchMedia('(max-width: 640px)').matches;
      const clock = document.querySelector('.prevue-header-bar > .prevue-header-clock');
      if (!settings.watcherTotal || isNarrow || !clock) return remove();
      const siteTotal = document.querySelector('.grid-time-header .grid-time-viewers');
      if (!siteTotal) {
        warnIfMissing();
        return remove();
      }
      let badge = document.querySelector('.delve-watcher-total');
      if (!badge) {
        badge = siteTotal.cloneNode(true);
        badge.classList.add('delve-watcher-total');
      }
      const text = ' ' + currentTotal(siteTotal.textContent.trim());
      if (badge.lastChild.data !== text) badge.lastChild.data = text;
      if (clock.previousElementSibling !== badge) clock.before(badge);
      root.setAttribute('data-delve-watcher-total', '');
    }
    return { ensure };
  }
