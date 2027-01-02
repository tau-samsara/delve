  // ---------------------------------------------------------------------------
  // Lock playback controls: pause, rewind, fast forward and scrubbing do nothing; Play and Live always work. One setting for the
  // normal site (its buttons, scrub bar and keys) and the Cable box, whose video controls (77) and key list (80) ask isLocked.
  // Hoisted functions only: 14-cablebox.js returns before this file runs. 62-start.js starts the normal site's part.
  // ---------------------------------------------------------------------------
  function playbackLockCss() {
    return `
[data-delve-locked] { cursor: default !important; }
button[data-delve-locked] { opacity: .45 !important; }
`;
  }
  function isSiteVideoPaused() {
    const video = document.querySelector('.stage-video');
    return !!video && video.paused;
  }
  // The pause of media keys, headsets and picture-in-picture. The site's own handler can't be read back, so unlocking puts an equal one in its place.
  function createMediaPauseLock(isLocked) {
    const session = navigator.mediaSession;
    let isReplaced = false;
    function pressPause() {
      const button = document.querySelector('.dvr-pause-btn');
      if (button && !isSiteVideoPaused()) button.click();
    }
    function apply() {
      if (!session || (!isLocked() && !isReplaced)) return;
      session.setActionHandler('pause', isLocked() ? () => {} : pressPause);
      isReplaced = isLocked();
    }
    // The site sets its handler again around these.
    ['play', 'enterpictureinpicture', 'leavepictureinpicture'].forEach(type => document.addEventListener(type, () => setTimeout(apply), true));
    apply();
    return { apply };
  }

  function startPlaybackLock() {
    const TOOLTIP = 'Playback controls are locked in Delve';
    const PAUSE = '.stage-dvr-bar .dvr-pause-btn', SKIPS = '.stage-dvr-bar :is(.dvr-rw-btn, .dvr-ff-btn)';
    const SCRUB_BAR = '.vcr-bar--scrubable', COMMENT = '.comment-marker-sc', COMMENT_JUMPS = '.comment-seek-tick, .comment-popover-time--jump';
    const PAUSE_KEYS = [' ', 'k', 'K', 'MediaPlayPause', 'MediaPause'];
    const ARROWS = ['ArrowLeft', 'ArrowRight'], SKIP_KEYS = [...ARROWS, 'MediaRewind', 'MediaFastForward'];
    const isLocked = () => settings.playbackLocked;
    const lockedControls = () => (isLocked() ? [SKIPS, SCRUB_BAR, COMMENT_JUMPS, ...(isSiteVideoPaused() ? [] : [PAUSE])].join(', ') : '');
    const mediaPauseLock = createMediaPauseLock(isLocked);

    function lock(control) {
      if (control.title !== TOOLTIP) {
        control.dataset.delveSiteTitle = control.title;
        control.title = TOOLTIP;
      }
      control.dataset.delveLocked = '';
      control.setAttribute('aria-disabled', 'true');
    }
    function unlock(control) {
      const siteTitle = control.dataset.delveSiteTitle;
      if (control.title === TOOLTIP) {   // else the site has changed it since
        if (siteTitle) control.title = siteTitle;
        else control.removeAttribute('title');
      }
      delete control.dataset.delveSiteTitle;
      delete control.dataset.delveLocked;
      control.removeAttribute('aria-disabled');
    }
    function apply() {
      const controls = lockedControls();
      document.querySelectorAll('[data-delve-locked]').forEach(control => { if (!controls || !control.matches(controls)) unlock(control); });
      if (!controls) return;
      document.querySelectorAll(controls).forEach(lock);
      if (document.querySelector('.app--watch .stage--watch') && !document.querySelector(PAUSE)) warnMissing('.dvr-pause-btn', 'Lock playback controls');
    }

    function block(event) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
    document.addEventListener('click', event => {
      const button = event.target.closest('button');
      if (button && isLocked() && button.matches(lockedControls())) block(event);
    }, true);
    // A comment on the bar still opens; only its jump is blocked.
    document.addEventListener('mousedown', event => {
      if (!isLocked()) return;
      const isJump = event.target.closest(COMMENT_JUMPS), isScrub = event.target.closest(SCRUB_BAR) && !event.target.closest(COMMENT);
      if (isJump || isScrub) block(event);
    }, true);
    document.addEventListener('touchstart', event => {
      if (isLocked() && event.target.closest(SCRUB_BAR)) event.stopImmediatePropagation();   // the tap still becomes a mousedown
    }, { capture: true, passive: true });

    // The site's keys are read on window, after this.
    const hasOpenDialog = () => [...document.querySelectorAll('[role="dialog"]')].some(dialog => dialog.getClientRects().length);
    document.addEventListener('keydown', event => {
      if (!isLocked() || event.ctrlKey || event.altKey || event.metaKey || !document.querySelector('.app--watch')) return;
      if (event.target.closest('input, textarea, select, [role="checkbox"], [role="dialog"]')) return;
      if (ARROWS.includes(event.key) && hasOpenDialog()) return;   // the site moves through it with these
      if (ARROWS.includes(event.key) && isTvMode && document.activeElement?.hasAttribute('data-remote-ring')) return;   // and between TV mode's buttons
      if (!SKIP_KEYS.includes(event.key) && !(PAUSE_KEYS.includes(event.key) && !isSiteVideoPaused())) return;
      event.preventDefault();
      event.stopPropagation();
    });
    ['play', 'pause', 'emptied'].forEach(type => document.addEventListener(type, apply, true));

    applyPlaybackLock = () => { mediaPauseLock.apply(); apply(); };
    applyPlaybackLock();
  }

  function createCablePlaybackLock({ keptKey, keepSetting }) {
    let locked = keptKey('playbackLocked', [{ key: false }, { key: true }]);
    const isLocked = () => locked;
    const mediaPauseLock = createMediaPauseLock(isLocked);
    return {
      isLocked,
      // The video controls' action ids (78) that do nothing now.
      isBlocked: action => locked && (['rewind', 'forward', 'start'].includes(action) || (action === 'pause' && !isSiteVideoPaused())),
      settings: [{
        name: 'Lock Playback Controls', about: 'Block pause, rewind and fast forward.', choices: ['Off', 'On'],
        get chosen() { return locked ? 1 : 0; },
        change: index => { locked = index === 1; keepSetting('playbackLocked', locked); mediaPauseLock.apply(); },
      }],
    };
  }
