  // ---------------------------------------------------------------------------
  // Cable box channel banner: an Xfinity-style band across the bottom of the window for 5 seconds when the box opens and
  // on each channel change. Program details come from the site's own (hidden) now-playing info; during the site's ad breaks
  // it shows the next program, whose description is looked up on data.spelunkr.tv.
  // 03-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableBanner(getJSON) {
    const DATA_BASE = 'https://data.spelunkr.tv/';
    const BANNER_MS = 5000;
    const REFRESH_MS = 250;   // the clock ticks, late program info fills in, and the tape is watched for
    const BANNER_CSS = `
.delve-cablebox-banner {
  --u: min(1vh, 0.5625vw);
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 2147483647; visibility: visible !important;
  color: #fff; font: 400 calc(var(--u) * 3.6) / 1.25 'Arial Rounded MT Bold', 'Arial Rounded MT', 'Helvetica Rounded', 'Arial Black', Arial, sans-serif;
  text-shadow: calc(var(--u) * 0.25) calc(var(--u) * 0.25) 0 #000; text-align: left;
}
.delve-cablebox-banner[hidden] { display: none; }
.delve-cablebox-banner-top {
  display: flex; align-items: center; gap: calc(var(--u) * 2.4); box-sizing: border-box; min-height: calc(var(--u) * 7.5);
  padding: 0 calc(var(--u) * 3); background: linear-gradient(#4581f4, #001098);
}
.delve-cablebox-banner-title { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-banner-channel { flex: none; }
.delve-cablebox-banner-clock { flex: none; padding-left: calc(var(--u) * 2.4); border-left: calc(var(--u) * 0.3) solid #fff; line-height: 1.1; }
.delve-cablebox-banner-body { padding: calc(var(--u) * 2) calc(var(--u) * 3) calc(var(--u) * 1.6); background: #000ee4; }
.delve-cablebox-banner-keys { padding: 0 calc(var(--u) * 3) calc(var(--u) * 2.4); background: #000ee4; font-size: calc(var(--u) * 2.6); }
.delve-cablebox-banner-body > div { min-height: 1.25em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-banner-expanded :is(.delve-cablebox-banner-title, .delve-cablebox-banner-body > div) { white-space: normal; overflow: visible; }
.delve-cablebox-banner-expanded .delve-cablebox-banner-top { padding-block: calc(var(--u) * 1.6); }
`;

    let banner = null, keysText, titleText, channelText, clockText, slotText, descText;
    function ensureBanner() {
      if (banner || !document.body) return banner;
      const style = document.createElement('style');
      style.textContent = BANNER_CSS;
      root.appendChild(style);
      const line = className => { const node = document.createElement('div'); node.className = className; return node; };
      const top = line('delve-cablebox-banner-top');
      titleText = document.createElement('span');
      titleText.className = 'delve-cablebox-banner-title';
      channelText = document.createElement('span');
      channelText.className = 'delve-cablebox-banner-channel';
      clockText = document.createElement('span');
      clockText.className = 'delve-cablebox-banner-clock';
      top.append(titleText, channelText, clockText);
      slotText = line('delve-cablebox-banner-slot');
      descText = line('delve-cablebox-banner-desc');
      banner = line('delve-cablebox-banner');
      banner.hidden = true;
      const body = line('delve-cablebox-banner-body');
      body.append(slotText, descText);
      keysText = line('delve-cablebox-banner-keys');
      banner.append(top, body, keysText);
      document.body.appendChild(banner);
      return banner;
    }

    const hourMinute = date => (date.getHours() % 12 || 12) + ':' + String(date.getMinutes()).padStart(2, '0');
    const meridiem = date => (date.getHours() < 12 ? 'a' : 'p');
    const textOf = (scope, selector) => {
      const node = scope.querySelector(selector);
      return node ? node.textContent.trim() : '';
    };
    // "30:52" or "1:02:03" -> seconds
    const clockSeconds = text => (/^\d+(:\d{1,2}){1,2}$/.test(text) ? text.split(':').reduce((total, part) => total * 60 + Number(part), 0) : null);
    // The site's "3:05 PM" or "15:05", on the day of `after` or the next.
    function siteTime(text, after) {
      const match = /^(\d{1,2}):(\d{2})\s*([AP]M)?$/i.exec(text);
      if (!match) return null;
      let hours = Number(match[1]) % (match[3] ? 12 : 24);
      if (match[3] && match[3].toUpperCase() === 'PM') hours += 12;
      const time = new Date(after);
      time.setHours(hours, Number(match[2]), 0, 0);
      if (time < after) time.setDate(time.getDate() + 1);
      return time;
    }

    // The site's now-playing info, once it shows the channel the banner is for.
    function siteProgram(channel) {
      const shownNumber = textOf(document, '.stage-player-header .player-channel-num').replace(/\D/g, '');
      const info = document.querySelector('.stage-player-info');
      if (!info || info.classList.contains('stage-player-info--break') || Number(shownNumber) !== channel.dial) return null;
      const title = textOf(info, '.player-info-title');
      if (!title) return null;
      const year = (textOf(info, '.film-credits').match(/\b(1[89]\d\d|20\d\d)\b/) || [])[1] || '';
      const now = new Date();
      const elapsed = clockSeconds(textOf(info, '.vcr-elapsed'));
      const remaining = clockSeconds(textOf(info, '.vcr-remaining'));
      const start = elapsed === null ? null : new Date(now - elapsed * 1000);
      const end = siteTime(textOf(info, '.player-upcoming-time'), now) || (remaining === null ? null : new Date(+now + remaining * 1000));
      const slot = start && end ? hourMinute(start) + ' - ' + hourMinute(end) + meridiem(end) : '';
      return { title, year, slot, description: textOf(info, '.player-info-desc') };
    }

    // During an ad break: the site's first UP NEXT program, with its details once looked up.
    function siteNextProgram(channel) {
      const shownNumber = textOf(document, '.stage-player-header .player-channel-num').replace(/\D/g, '');
      const info = document.querySelector('.stage-player-info.stage-player-info--break');
      if (!info || Number(shownNumber) !== channel.dial) return null;
      const next = info.querySelector('.player-upcoming-item');
      const title = next ? textOf(next, '.player-upcoming-title') : '';
      if (!title) return null;
      const start = siteTime(textOf(next, '.player-upcoming-time'), new Date());
      const details = programDetails(channel, title) || { year: '', description: '' };
      return {
        title: 'Up Next: ' + title, year: details.year,
        slot: start ? 'Starts ' + hourMinute(start) + meridiem(start) : '', description: details.description,
      };
    }

    // { year, description } from the channel's data.spelunkr.tv details, or null until (or unless) found.
    const detailsByProgram = new Map(), versionFiles = new Map();
    function versionData(version) {
      if (!versionFiles.has(version.manifest)) {
        versionFiles.set(version.manifest, Promise.all([getJSON(DATA_BASE + version.manifest), getJSON(DATA_BASE + version.details)])
          .catch(err => { versionFiles.delete(version.manifest); throw err; }));
      }
      return versionFiles.get(version.manifest);
    }
    function programDetails(channel, title) {
      const key = channel.id + '\n' + title;
      if (detailsByProgram.has(key)) return detailsByProgram.get(key);
      detailsByProgram.set(key, null);
      const now = Date.now();
      const notYetInEffect = version => (version.effectiveAtMs <= now ? 0 : 1);
      const versions = (channel.versions || []).filter(version => version && version.manifest && version.details)
        .sort((a, b) => notYetInEffect(a) - notYetInEffect(b) || b.v - a.v);
      (async () => {
        for (const version of versions) {
          const [manifest, details] = await versionData(version);
          const index = (manifest.items || []).findIndex(item => item.title === title);
          if (index === -1) continue;
          const item = manifest.items[index], detail = (details.items || [])[index] || {};
          const year = item.year || detail.year;
          detailsByProgram.set(key, {
            year: year ? String(year) : '',
            description: typeof detail.description === 'string' ? detail.description : '',
          });
          return;
        }
      })().catch(() => {
        console.warn('[delve] data.spelunkr.tv program details not loaded; Cable box up-next description unavailable');
      });
      return null;
    }

    let shownChannel = null, hideTimer = 0, refreshTimer = 0;
    // The 5 seconds count from when the tape plays; after a channel change, the new channel's tape.
    let waitingForTape = false, waitingForNewTape = false, srcAtShow = null;
    function tapePlaying() {
      const wrap = document.querySelector('.stage-video-wrap');
      const video = document.querySelector('.stage-video');
      if (!wrap || !video) return false;
      if (wrap.classList.contains('switching') || video.getAttribute('src') !== srcAtShow) waitingForNewTape = false;
      return !waitingForNewTape && !wrap.classList.contains('switching') && !video.paused && video.readyState >= 3;
    }
    function tick() {
      fill();
      if (waitingForTape && tapePlaying()) {
        waitingForTape = false;
        hideTimer = setTimeout(hide, BANNER_MS);
      }
    }
    function fill() {
      const now = new Date();
      const number = String(shownChannel.dial).padStart(2, '0');
      channelText.textContent = number + ' ' + shownChannel.name;
      clockText.textContent = hourMinute(now) + meridiem(now) + 'm';
      const program = siteProgram(shownChannel) || siteNextProgram(shownChannel);
      titleText.textContent = program ? program.title : '';
      slotText.textContent = program ? program.slot : '';
      descText.textContent = program ? (program.year ? '(' + program.year + ') ' : '') + program.description : '';
    }
    function hide() {
      clearTimeout(hideTimer);
      clearInterval(refreshTimer);
      shownChannel = null;
      if (banner) banner.hidden = true;
    }
    // Stays until the next key: INFO again hides it, a channel change shows the normal banner.
    function expand() {
      clearTimeout(hideTimer);
      waitingForTape = false;
      banner.classList.add('delve-cablebox-banner-expanded');
      keysText.textContent = 'I - Close Banner';
    }
    function show(channel, channelChanged) {
      if (!ensureBanner()) return;
      shownChannel = channel;
      fill();
      banner.classList.remove('delve-cablebox-banner-expanded');
      keysText.textContent = 'I - Expand Banner';
      banner.hidden = false;
      clearTimeout(hideTimer);
      clearInterval(refreshTimer);
      const video = document.querySelector('.stage-video');
      srcAtShow = video && video.getAttribute('src');
      waitingForTape = true;
      waitingForNewTape = !!channelChanged;
      tick();
      refreshTimer = setInterval(tick, REFRESH_MS);
    }
    // INFO: banner hidden shows it, banner showing expands it, expanded hides it.
    function info(channel) {
      if (!banner || banner.hidden) show(channel);
      else if (!banner.classList.contains('delve-cablebox-banner-expanded')) expand();
      else hide();
    }
    return { show, info };
  }

