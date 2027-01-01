  // ---------------------------------------------------------------------------
  // Cable box picture notices: a box over the picture, also the small one beside the guides and menus, that says why no program is
  // playing: a hidden channel, a locked program (991), a tape that can't be played, or a stream that is slow or has stopped.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCablePictureNotices({ hiddenChannelIds, currentChannelId, nextProgramText }) {
    const REFRESH_MS = 250;
    const WAIT_BEFORE_NOTICE_MS = 5000;   // most tapes start sooner
    const NOTICE_CSS = `
.delve-cablebox-notice {
  --u: var(--cb-u);
  position: fixed; top: calc(var(--cb-top) + var(--cb-height) * 0.4); left: var(--cb-center-x); transform: translate(-50%, -50%); z-index: 2147483646; visibility: visible !important;
  box-sizing: border-box; width: min(var(--cb-width) - var(--u) * 6, var(--u) * 84); padding: calc(var(--u) * 3); pointer-events: none;
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.25 var(--cb-font); text-align: center; text-wrap: balance;
  background: linear-gradient(var(--cb-info-light), var(--cb-info-dark)); border: calc(var(--u) * 0.5) solid var(--cb-line);
}
.delve-cablebox-notice[hidden] { display: none; }
.delve-cablebox-notice-title { color: var(--cb-highlight); }
html:is(.delve-cablebox-guide-open, .delve-cablebox-main-open, .delve-cablebox-program-open, .delve-cablebox-airtimes-open, .delve-cablebox-list-open) .delve-cablebox-notice {
  top: calc(var(--cb-top) + var(--cb-height) * 0.217); left: calc(var(--cb-left) + var(--cb-width) - var(--cb-picture-width) / 2);
  width: calc(var(--cb-picture-width) * 0.92); padding: calc(var(--u) * 1.5); font-size: calc(var(--u) * 2.6); border-width: calc(var(--u) * 0.35);
}
/* Under the search screens, as the picture is. */
html.delve-cablebox-search-open:not(.delve-cablebox-program-open, .delve-cablebox-airtimes-open) .delve-cablebox-notice { z-index: 2147483644; }
html.delve-cablebox .stage-video-wrap:has(.hidden-slate, .unavailable-slate) .stage-video,
html.delve-cablebox.delve-cablebox-unauthorized :is(.stage-video-wrap, .stage-pic) > * { visibility: hidden !important; }
`;
    const style = document.createElement('style');
    style.textContent = NOTICE_CSS;
    root.appendChild(style);

    const inPicture = selector => !!document.querySelector('.stage-video-wrap ' + selector);
    const isHiddenChannel = () => hiddenChannelIds().includes(currentChannelId());
    const isBreak = () => !!document.querySelector('.stage-player-info--break');
    const isChangingChannel = () => !!document.querySelector('.stage-video-wrap.switching');
    const isStarting = () => !isBreak() && (isChangingChannel() || inPicture('.tuning-slate:not(.standby-slate)'));
    function isWaitingForStream() {
      if (isBreak()) return false;
      if (isStarting()) return true;
      const video = document.querySelector('.stage-video');
      return !!video && !video.paused && !video.ended && video.readyState < 3;
    }
    let waitingOn = '', waitingSince = 0;
    function hasWaitedLong() {
      if (!isWaitingForStream()) {
        waitingOn = '';
        return false;
      }
      if (waitingOn !== currentChannelId()) {
        waitingOn = currentChannelId();
        waitingSince = Date.now();
      }
      return Date.now() - waitingSince >= WAIT_BEFORE_NOTICE_MS;
    }
    // The title, then the lines under it; null while there is nothing to say.
    function currentNotice(isHidden) {
      const waitedLong = hasWaitedLong();
      if (isHidden) return ['NOT AUTHORIZED', 'You are not authorized to view this content.'];
      if (cableShowsLockedProgram()) return ['HIDDEN', 'This program is rated TV-MA.', nextProgramText()];
      if (inPicture('.difficulties-slate')) return ['PROGRAM UNAVAILABLE', 'The Internet Archive server for this program is offline.', nextProgramText()];
      if (inPicture('.unavailable-slate')) return ['PROGRAM UNAVAILABLE', 'This program can\'t be played right now.', nextProgramText()];
      if (!waitedLong) return null;
      return navigator.onLine === false ? ['NETWORK ISSUE', 'Please check your internet connection.'] : ['ONE MOMENT PLEASE', 'This channel should be available shortly.'];
    }

    let box = null, shownText = '';
    function draw(lines) {
      if (!box) {
        box = document.createElement('div');
        box.className = 'delve-cablebox-notice';
        document.body.insertBefore(box, document.querySelector('body > [class^="delve-cablebox-"]'));   // the other boxes draw over it
      }
      box.hidden = false;
      if (lines.join('\n') === shownText) return;
      shownText = lines.join('\n');
      box.replaceChildren(...lines.filter(Boolean).map((text, index) => {
        const line = document.createElement('div');
        if (index === 0) line.className = 'delve-cablebox-notice-title';
        line.textContent = text;
        return line;
      }));
    }
    function refresh() {
      if (!document.body) return;
      const isHidden = isHiddenChannel(), lines = currentNotice(isHidden);
      root.classList.toggle('delve-cablebox-unauthorized', isHidden);
      root.classList.toggle('delve-cablebox-no-program', !!lines || isStarting());   // no comments or reactions
      if (lines) draw(lines);
      else if (box) box.hidden = true;
    }
    setInterval(refresh, REFRESH_MS);

    // The site's breaks have their own sound.
    document.addEventListener('playing', event => { if (isHiddenChannel()) event.target.pause(); }, true);

    return {
      tapeWontPlay: channel => channel.id === currentChannelId() && (isHiddenChannel() || inPicture(':is(.hidden-slate, .unavailable-slate)')),
    };
  }
