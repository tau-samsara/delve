  // ---------------------------------------------------------------------------
  // Cable box channel banner: an Xfinity-style band across the bottom of the window for Banner Time when the box opens
  // and on each channel change. Program details come from the site's own (hidden) now-playing info; during the site's ad breaks
  // it shows the next program, whose description is looked up on data.spelunkr.tv, as the icons are for either.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableBanner(schedule, keyLines, favorites, seriesTitles, screenTimes) {
    const MESSAGE_MS = 5000;
    const REFRESH_MS = 250;   // the clock ticks, late program info fills in, and the tape is watched for
    const BANNER_CSS = `
.delve-cablebox-banner {
  --u: var(--cb-u);
  position: fixed; left: var(--cb-left); right: var(--cb-right); bottom: var(--cb-bottom); z-index: 2147483646; visibility: visible !important;
  background: var(--cb-bar);   /* no hairline of video between the parts */
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.25 var(--cb-font);
  text-align: left;
}
.delve-cablebox-banner[hidden] { display: none; }
.delve-cablebox-banner-top {
  display: flex; align-items: center; gap: calc(var(--u) * 1.3); box-sizing: border-box; min-height: calc(var(--u) * 7.7);
  padding: 0 var(--cb-text-left); background: linear-gradient(var(--cb-info-light), var(--cb-info-dark));
}
.delve-cablebox-banner-title { flex: 1; min-width: 0; color: var(--cb-highlight); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-banner-channel { flex: none; }
.delve-cablebox-banner-heart { width: 0.75em; height: 0.75em; margin-left: 0.3em; }
.delve-cablebox-banner-clock { flex: none; padding-left: calc(var(--u) * 1.3); border-left: calc(var(--u) * 0.3) solid var(--cb-text); line-height: 1.1; }
.delve-cablebox-banner-body { padding: calc(var(--u) * 0.4) var(--cb-text-left) 0; }
.delve-cablebox-banner-slot-line { display: flex; align-items: center; justify-content: space-between; min-height: 1.25em; white-space: nowrap; }
.delve-cablebox-banner-icons { flex: none; }
.delve-cablebox-banner-lock { height: 1.12em; filter: drop-shadow(var(--cb-text-shadow)); }
.delve-cablebox-banner-lock[hidden] { display: none; }
.delve-cablebox-banner-desc {
  margin-top: calc(var(--u) * 1.4); line-height: 1.2; min-height: 2.4em;
  display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden;
}
.delve-cablebox-banner-keys { padding: calc(var(--u) * 1.8) var(--cb-text-left) calc(var(--u) * 2.6); font-size: var(--cb-size-hint); }
.delve-cablebox-banner-expanded .delve-cablebox-banner-title { white-space: normal; overflow: visible; }
.delve-cablebox-banner-expanded .delve-cablebox-banner-desc { display: block; overflow: visible; }
.delve-cablebox-banner-expanded .delve-cablebox-banner-top { padding-block: calc(var(--u) * 1.6); }
`;

    let banner = null, keysText, titleText, channelText, clockText, slotText, icons, lockIcon, descText;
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
      slotText = document.createElement('span');
      slotText.className = 'delve-cablebox-banner-slot';
      icons = createCableProgramIcons('delve-cablebox-banner-icons');
      lockIcon = cableLockIcon('delve-cablebox-banner-lock');
      icons.element.append(lockIcon);
      const slotLine = line('delve-cablebox-banner-slot-line');
      slotLine.append(slotText, icons.element);
      descText = line('delve-cablebox-banner-desc');
      banner = line('delve-cablebox-banner');
      banner.hidden = true;
      const body = line('delve-cablebox-banner-body');
      body.append(slotLine, descText);
      keysText = line('delve-cablebox-banner-keys');
      banner.append(top, body, keysText);
      document.body.appendChild(banner);
      return banner;
    }

    const clockTime = cableClockTime;
    const textOf = (scope, selector) => {
      const node = scope.querySelector(selector);
      return node ? node.textContent.trim() : '';
    };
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
      const title = cableProgramTitle(textOf(info, '.player-info-title'));
      if (!title) return null;
      const year = (textOf(info, '.film-credits').match(/\b(1[89]\d\d|20\d\d)\b/) || [])[1] || '';
      const now = new Date();
      const elapsed = cableClockSeconds(textOf(info, '.vcr-elapsed'));
      const remaining = cableClockSeconds(textOf(info, '.vcr-remaining'));
      const start = elapsed === null ? null : new Date(now - elapsed * 1000);
      const end = siteTime(textOf(info, '.player-upcoming-time'), now) || (remaining === null ? null : new Date(+now + remaining * 1000));
      const slot = start && end ? cableTimeSlot(start, end) : '';
      const details = schedule.programDetails(channel, title);
      const series = seriesTitles.shown(channel, title);
      return { title: series.title, lead: series.lead, year, slot, description: textOf(info, '.player-info-desc'), details };
    }

    // During an ad break: the site's first UP NEXT program, with its details once looked up.
    function siteNextProgram(channel) {
      const shownNumber = textOf(document, '.stage-player-header .player-channel-num').replace(/\D/g, '');
      const info = document.querySelector('.stage-player-info.stage-player-info--break');
      if (!info || Number(shownNumber) !== channel.dial) return null;
      const next = info.querySelector('.player-upcoming-item');
      const title = next ? cableProgramTitle(textOf(next, '.player-upcoming-title')) : '';
      if (!title) return null;
      const start = siteTime(textOf(next, '.player-upcoming-time'), new Date());
      const details = schedule.programDetails(channel, title);
      const series = seriesTitles.shown(channel, title);
      return {
        title: 'Up Next: ' + series.title, lead: series.lead, year: details ? details.year : '',
        slot: start ? 'Starts at ' + clockTime(start) : '', description: details ? details.description : '', details,
      };
    }

    const showKeyHint = action => keysText.replaceChildren(...keyLines.drawHint([action, ['banner'], 'middle']));
    let shownChannel = null, hideTimer = 0, refreshTimer = 0;
    // Banner Time counts from when the tape plays; after a channel change, the new channel's tape.
    let waitingForTape = false, waitingForNewTape = false, srcAtShow = null;
    function tapePlaying() {
      const wrap = document.querySelector('.stage-video-wrap');
      const video = document.querySelector('.stage-video');
      if (!wrap || !video) return false;
      if (!wrap.classList.contains('switching') && cableShowsLockedProgram()) return true;   // no tape will play
      if (wrap.classList.contains('switching') || video.getAttribute('src') !== srcAtShow) waitingForNewTape = false;
      return !waitingForNewTape && !wrap.classList.contains('switching') && !video.paused && video.readyState >= 3;
    }
    function tick() {
      fill();
      if (waitingForTape && tapePlaying()) {
        waitingForTape = false;
        const showMs = screenTimes.bannerMs();
        if (showMs !== Infinity) hideTimer = setTimeout(hide, showMs);
      }
    }
    function fill() {
      const number = cableChannelNumber(shownChannel);
      channelText.textContent = number + ' ' + shownChannel.name;
      if (favorites.has(shownChannel.id)) channelText.append(cableHeartMark('delve-cablebox-banner-heart'));
      clockText.textContent = cableTimeNow();
      const program = siteProgram(shownChannel) || siteNextProgram(shownChannel);
      titleText.textContent = program ? program.title : '';
      slotText.textContent = program ? program.slot : '';
      icons.show(program && program.details);
      lockIcon.toggleAttribute('hidden', !(program && program.details && program.details.locked));
      descText.textContent = program ? cableYearAndDescription(program.lead, program.year, program.description) : '';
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
      showKeyHint('Close Banner');
    }
    function show(channel, channelChanged) {
      if (!ensureBanner()) return;
      shownChannel = channel;
      fill();
      banner.classList.remove('delve-cablebox-banner-expanded');
      showKeyHint('Expand Banner');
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
      if (!banner || banner.hidden || !shownChannel) show(channel);
      else if (!banner.classList.contains('delve-cablebox-banner-expanded')) expand();
      else hide();
    }
    // A channel number being typed, or one with no channel.
    function showInput(number, message) {
      if (!ensureBanner()) return;
      hide();
      banner.classList.remove('delve-cablebox-banner-expanded');
      channelText.textContent = number;
      titleText.textContent = message;
      clockText.textContent = cableTimeNow();
      slotText.textContent = descText.textContent = '';
      icons.show(null);
      keysText.textContent = '\u00A0';   // keeps the line's height
      banner.hidden = false;
    }
    function showMessage(channel, message) {
      showInput(cableChannelNumber(channel) + ' ' + channel.name, message);
      hideTimer = setTimeout(hide, MESSAGE_MS);
    }
    return { show, info, hide, showInput, showMessage };
  }

