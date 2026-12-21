  // ---------------------------------------------------------------------------
  // Cable box channel banner: an Xfinity-style band across the bottom of the window for 5 seconds when the box opens and
  // on each channel change. Program details come from the site's own (hidden) now-playing info.
  // 03-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableBanner() {
    const BANNER_MS = 5000;
    const REFRESH_MS = 250;   // the clock ticks and late program info fills in
    const BANNER_CSS = `
.delve-cablebox-banner {
  --u: min(1vh, 0.5625vw);
  position: fixed; left: 0; right: 0; bottom: 0; z-index: 2147483647; visibility: visible !important;
  color: #fff; font: 400 calc(var(--u) * 3.6) / 1.25 'Arial Rounded MT Bold', 'Arial Rounded MT', 'Helvetica Rounded', 'Arial Black', Arial, sans-serif;
  text-shadow: calc(var(--u) * 0.25) calc(var(--u) * 0.25) 0 #000; text-align: left;
}
.delve-cablebox-banner[hidden] { display: none; }
.delve-cablebox-banner-top {
  display: flex; align-items: center; gap: calc(var(--u) * 2.4); box-sizing: border-box; height: calc(var(--u) * 7.5);
  padding: 0 calc(var(--u) * 3); background: linear-gradient(#4581f4, #001098);
}
.delve-cablebox-banner-title { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-banner-channel { flex: none; }
.delve-cablebox-banner-clock { flex: none; padding-left: calc(var(--u) * 2.4); border-left: calc(var(--u) * 0.3) solid #fff; line-height: 1.1; }
.delve-cablebox-banner-body { padding: calc(var(--u) * 2) calc(var(--u) * 3) calc(var(--u) * 4); background: #000ee4; }
.delve-cablebox-banner-body > div { min-height: 1.25em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
`;

    let banner = null, titleText, channelText, clockText, slotText, descText;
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
      banner.append(top, body);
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
      if (!info || Number(shownNumber) !== channel.dial) return null;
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

    let shownChannel = null, hideTimer = 0, refreshTimer = 0;
    function fill() {
      const now = new Date();
      const number = String(shownChannel.dial).padStart(2, '0');
      channelText.textContent = number + ' ' + shownChannel.name;
      clockText.textContent = hourMinute(now) + meridiem(now) + 'm';
      const program = siteProgram(shownChannel);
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
    function show(channel) {
      if (!ensureBanner()) return;
      shownChannel = channel;
      fill();
      banner.hidden = false;
      clearTimeout(hideTimer);
      clearInterval(refreshTimer);
      hideTimer = setTimeout(hide, BANNER_MS);
      refreshTimer = setInterval(fill, REFRESH_MS);
    }
    return { show };
  }

