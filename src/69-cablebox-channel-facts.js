  // ---------------------------------------------------------------------------
  // Cable box channel facts, beside the channel's name at the top of the guide: how many are watching, from the site's own
  // (hidden) guide, and the line-up version on the air, from the lineup.
  // 03-cablebox.js returns before this file runs; the guide calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function createCableChannelFacts() {
    let warned = false;
    // The site's eye icon and "67" ("67 watching" without the icon), or '' when the site shows no count for the channel.
    function watchers(channel) {
      const row = [...document.querySelectorAll('.grid-row[data-channel]')].find(siteRow => siteRow.dataset.channel === channel.id);
      const counter = row && row.querySelector('.grid-channel-viewers');
      if (!counter) {
        if (!warned && !document.querySelector('.grid-channel-viewers')) {
          warned = true;
          console.warn('[delve] .grid-channel-viewers not found; Cable box watcher counts unavailable');
        }
        return '';
      }
      const count = parseInt((counter.title || counter.textContent).replace(/\D/g, ''), 10);
      if (!Number.isFinite(count)) return '';
      const label = count.toLocaleString('en-US') + ' watching';
      const eye = counter.querySelector('svg');
      if (!eye) return label;
      const eyeAndCount = document.createElement('span');
      eyeAndCount.title = label;
      eyeAndCount.append(eye.cloneNode(true), count.toLocaleString('en-US'));
      return eyeAndCount;
    }
    // "v7 (12-14)": the newest version already in effect and the day it began, with the year if not this one; '' without one.
    function lineup(channel) {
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
    return { watchers, lineup };
  }
