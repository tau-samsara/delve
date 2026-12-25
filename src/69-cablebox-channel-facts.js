  // ---------------------------------------------------------------------------
  // Cable box channel facts, beside the channel's number: how many are watching (top of the guide), from the site's own
  // (hidden) guide, and the line-up version on the air (the channel's own screen), from the lineup.
  // 14-cablebox.js returns before this file runs; its screens call these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function cableWatcherCounter(channel) {
    const row = [...document.querySelectorAll('.grid-row[data-channel]')].find(siteRow => siteRow.dataset.channel === channel.id);
    return row && row.querySelector('.grid-channel-viewers');
  }
  // NaN when the site shows no count for the channel.
  function cableWatcherNumber(channel) {
    const counter = cableWatcherCounter(channel);
    return counter ? parseInt((counter.title || counter.textContent).replace(/\D/g, ''), 10) : NaN;
  }
  function createCableWatcherCount() {
    let warned = false;
    // The site's eye icon and "67" ("67 watching" without the icon), or '' when the site shows no count for the channel.
    return channel => {
      const counter = cableWatcherCounter(channel);
      if (!counter) {
        if (!warned && !document.querySelector('.grid-channel-viewers')) {
          warned = true;
          console.warn('[delve] .grid-channel-viewers not found; Cable box watcher counts unavailable');
        }
        return '';
      }
      const count = cableWatcherNumber(channel);
      if (!Number.isFinite(count)) return '';
      const label = count.toLocaleString('en-US') + ' watching';
      const eye = counter.querySelector('svg');
      if (!eye) return label;
      const eyeAndCount = document.createElement('span');
      eyeAndCount.title = label;
      eyeAndCount.append(eye.cloneNode(true), count.toLocaleString('en-US'));
      return eyeAndCount;
    };
  }
  // "v7 (12-14)": the newest version already in effect and the day it began, with the year if not this one; '' without one.
  function cableLineupVersion(channel) {
    const now = new Date();
    const [version] = channel.versions
      .filter(candidate => candidate && Number.isInteger(candidate.v) && !(candidate.effectiveAtMs > now))
      .sort((a, b) => b.v - a.v);
    if (!version) return '';
    if (!(version.effectiveAtMs > 0)) return 'v' + version.v;
    const began = new Date(version.effectiveAtMs);
    const parts = [began.getMonth() + 1, began.getDate()].map(part => String(part).padStart(2, '0'));
    if (began.getFullYear() !== now.getFullYear()) parts.push(began.getFullYear());
    return 'v' + version.v + ' (' + parts.join('-') + ')';
  }
