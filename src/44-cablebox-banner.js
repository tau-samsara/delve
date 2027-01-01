  // ---------------------------------------------------------------------------
  // Cable box channel banner: an Xfinity-style band across the bottom (or, with Banner Position, the top) of the window for Banner Time when the box opens
  // and on each channel change. Program details come from the site's own (hidden) now-playing info; during the site's ad breaks
  // it shows the next program, whose description is looked up on data.spelunkr.tv, as the icons are for either.
  // Its band of program lines is also the information panel's (993).
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableBanner(schedule, keyLines, marksOf, seriesTitles, screenTimes, tapeWontPlay, beforeShow) {
    const MESSAGE_MS = 5000;
    const REFRESH_MS = 250;   // the site's program info and the tape are watched for
    const REFILL_MS = 1000;   // the clock, listings and marks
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
.delve-cablebox-banner-clock { flex: none; padding-left: calc(var(--u) * 1.3); border-left: calc(var(--u) * 0.3) solid var(--cb-text); line-height: 1.1; }
.delve-cablebox-banner-body { padding: calc(var(--u) * 0.4) var(--cb-text-left) 0; }
.delve-cablebox-banner-slot-line { display: flex; align-items: center; justify-content: space-between; min-height: 1.25em; white-space: nowrap; }
.delve-cablebox-banner-icons { flex: none; }
.delve-cablebox-banner-desc {
  margin-top: calc(var(--u) * 1.4); line-height: 1.2; min-height: 2.4em;
  display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden;
}
.delve-cablebox-banner-list {
  position: absolute; left: 0; bottom: 100%; display: flex; align-items: center; gap: calc(var(--u) * 1.3); box-sizing: border-box; min-width: 50%; height: calc(var(--u) * 7);
  padding: 0 calc(var(--u) * 9) 0 var(--cb-text-left); color: var(--cb-highlight); white-space: nowrap;
  background: linear-gradient(var(--cb-info-dark), var(--cb-info-light)); clip-path: polygon(0 0, calc(100% - var(--u) * 6) 0, 100% 100%, 0 100%);
}
.delve-cablebox-banner-list[hidden] { display: none; }
.delve-cablebox-banner-list > svg { flex: none; width: 1.3em; height: 1.3em; color: var(--cb-text); }
.delve-cablebox-banner-keys { padding: calc(var(--u) * 1.8) var(--cb-text-left) calc(var(--u) * 2.6); font-size: var(--cb-size-hint); }
`;

    const node = (tag, className, ...content) => {
      const element = document.createElement(tag);
      element.className = className;
      element.append(...content);
      return element;
    };
    // The title, channel and clock over the time slot, icons and description, hidden until shown.
    function createBand() {
      const band = {
        title: node('span', 'delve-cablebox-banner-title'),
        channel: node('span', 'delve-cablebox-banner-channel'),
        clock: node('span', 'delve-cablebox-banner-clock'),
        slot: node('span', 'delve-cablebox-banner-slot'),
        icons: createCableProgramIcons('delve-cablebox-banner-icons'),
        desc: node('div', 'delve-cablebox-banner-desc'),
      };
      band.element = node('div', 'delve-cablebox-banner',
        node('div', 'delve-cablebox-banner-top', band.title, band.channel, band.clock),
        node('div', 'delve-cablebox-banner-body', node('div', 'delve-cablebox-banner-slot-line', band.slot, band.icons.element), band.desc));
      band.element.hidden = true;
      return band;
    }
    let banner = null, keysText, listTab = null;
    function ensureBanner() {
      if (banner || !document.body) return banner;
      const style = document.createElement('style');
      style.textContent = BANNER_CSS;
      root.appendChild(style);
      banner = createBand();
      keysText = node('div', 'delve-cablebox-banner-keys');
      listTab = node('div', 'delve-cablebox-banner-list');
      listTab.hidden = true;
      banner.element.append(keysText, listTab);
      document.body.appendChild(banner.element);
      return banner;
    }

    const clockTime = cableClockTime;
    const textOf = (scope, selector) => {
      const element = scope.querySelector(selector);
      return element ? element.textContent.trim() : '';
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

    // The program with this title in the listings, or its title alone until they are read.
    const listedProgram = (channel, title, until, isWanted) => schedule.programs(channel.id, Date.now(), until).find(program => program.title === title && isWanted(program)) || { title };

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
      const details = schedule.programDetails(channel, listedProgram(channel, title, +now + 1, () => true), refill);
      const series = seriesTitles.shown(channel, title, refill);
      return { listedTitle: title, title: series.title, lead: series.lead, start: start && +start, year, slot, description: textOf(info, '.player-info-desc'), details };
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
      const details = schedule.programDetails(channel, listedProgram(channel, title, Date.now() + cableListingsAheadMs(), program => program.start > Date.now()), refill);
      const series = seriesTitles.shown(channel, title, refill);
      return {
        listedTitle: title, title: 'Up Next: ' + series.title, lead: series.lead, start: start && +start, year: details ? details.year : '',
        slot: start ? 'Starts at ' + clockTime(start) : '', description: details ? details.description : '', details,
      };
    }

    let shownChannel = null, hideTimer = 0, refreshTimer = 0;
    // Banner Time counts from when the tape plays; after a channel change, the new channel's tape.
    let waitingForTape = false, waitingForNewTape = false, srcAtShow = null;
    function tapePlaying() {
      const wrap = document.querySelector('.stage-video-wrap');
      const video = document.querySelector('.stage-video');
      if (!wrap || !video) return false;
      if (!wrap.classList.contains('switching') && tapeWontPlay(shownChannel)) return true;
      if (wrap.classList.contains('switching') || video.getAttribute('src') !== srcAtShow) waitingForNewTape = false;
      return !waitingForNewTape && !wrap.classList.contains('switching') && !video.paused && video.readyState >= 3;
    }
    let filledFrom = '', filledAt = -Infinity;
    const siteInfoText = () => {
      const info = document.querySelector('.stage-player-info');
      return textOf(document, '.stage-player-header .player-channel-num') + (info ? info.className + info.textContent : '');
    };
    function refill() {
      if (!showsProgram()) return;
      filledFrom = siteInfoText();
      filledAt = performance.now();
      fillBand(banner, shownChannel);
    }
    function tick() {
      if (siteInfoText() !== filledFrom || performance.now() - filledAt >= REFILL_MS) refill();
      if (waitingForTape && tapePlaying()) {
        waitingForTape = false;
        const showMs = screenTimes.bannerMs();
        if (showMs !== Infinity) hideTimer = setTimeout(hide, showMs);
      }
    }
    const setText = (element, text) => { if (element.textContent !== text) element.textContent = text; };
    // Returns the program it shows, or null.
    function fillBand(band, channel, { allStars = false } = {}) {
      setText(band.channel, cableChannelNumber(channel) + ' ' + channel.name);
      setText(band.clock, cableTimeNow());
      const program = siteProgram(channel) || siteNextProgram(channel);
      setText(band.title, program ? program.title : '');
      setText(band.slot, program ? program.slot : '');
      band.icons.show(program && program.details, program ? marksOf(channel, { title: program.listedTitle, start: program.start }) : {});
      setText(band.desc, program ? cableDescription(program.lead, { ...program.details, year: program.year, description: program.description }, { allStars }) : '');
      return program;
    }
    const isOpen = () => !!banner && !banner.element.hidden;
    const showsProgram = () => isOpen() && !!shownChannel;   // not a typed number or a message
    function hide() {
      clearTimeout(hideTimer);
      clearInterval(refreshTimer);
      shownChannel = null;
      if (banner) banner.element.hidden = true;
    }
    // The favorite list the Favorites key goes through, on a tab beside the banner.
    function showListTab(list) {
      listTab.hidden = !list;
      if (list) listTab.replaceChildren(cablePathIcon(cableFavoriteListingsPath()), list.name);
    }
    const drawKeys = () => keysText.replaceChildren(...keyLines.drawHint(['More Information', ['banner'], 'middle']));
    function show(channel, channelChanged, favoriteList = null) {
      if (!ensureBanner()) return;
      beforeShow();
      shownChannel = channel;
      drawKeys();
      showListTab(favoriteList);
      banner.element.hidden = false;
      clearTimeout(hideTimer);
      clearInterval(refreshTimer);
      const video = document.querySelector('.stage-video');
      srcAtShow = video && video.getAttribute('src');
      waitingForTape = true;
      waitingForNewTape = !!channelChanged;
      refill();
      tick();
      refreshTimer = setInterval(tick, REFRESH_MS);
    }
    // A channel number being typed, or one with no channel.
    function showInput(number, message) {
      if (!ensureBanner()) return;
      beforeShow();
      hide();
      banner.channel.textContent = number;
      banner.title.textContent = message;
      banner.clock.textContent = cableTimeNow();
      banner.slot.textContent = banner.desc.textContent = '';
      banner.icons.show(null);
      showListTab(null);
      keysText.textContent = '\u00A0';   // keeps the line's height
      banner.element.hidden = false;
    }
    function showMessage(channel, message, favoriteList = null) {
      showInput(cableChannelNumber(channel) + ' ' + channel.name, message);
      showListTab(favoriteList);
      hideTimer = setTimeout(hide, MESSAGE_MS);
    }
    return { show, hide, isOpen, showsProgram, redrawKeys: () => { if (showsProgram()) drawKeys(); }, showInput, showMessage, createBand, fillBand };
  }

