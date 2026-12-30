  // ---------------------------------------------------------------------------
  // Audio: a new video element for a stream that can't be swapped. A hooked video would play the site's own stream silently, so
  // the site is made to build a new one.
  // 034-tv-mode.js and 14-cablebox.js return before this file runs, so nothing here may sit outside a function.

  function playWithoutSwap(video, url) {
    audioSkippedUrl = url;
    if (isVideoHooked(video) && videoRebuild !== 'unavailable') rebuildSiteVideo(video, url);
    else if (video.src !== url) video.src = url;
  }

  // The site drops its video element on a page without a player and makes a new, unhooked one on the way back.
  function rebuildSiteVideo(video, url) {
    if (videoRebuild === 'running') return;
    videoRebuild = 'running';
    const PAGE_WITHOUT_PLAYER = '/about', GIVE_UP_MS = 2000, CHECK_MS = 50;
    const address = location.pathname + location.search + location.hash, historyState = history.state;
    const visit = to => {
      history.replaceState(historyState, '', to);
      window.dispatchEvent(new CustomEvent('spelunkr:navigate'));   // the site's router follows it
    };
    const giveUpAt = performance.now() + GIVE_UP_MS;
    visit(PAGE_WITHOUT_PLAYER + location.search);
    const timer = setInterval(() => {
      const isGone = !video.isConnected;
      if (!isGone && performance.now() < giveUpAt) return;
      clearInterval(timer);
      videoRebuild = isGone ? 'idle' : 'unavailable';
      if (location.pathname === PAGE_WITHOUT_PLAYER) visit(address);
      if (isGone) return;
      console.warn('[delve] the site kept its video element; no sound on streams that cannot be swapped until the page is reloaded');
      video.src = url;
    }, CHECK_MS);
  }
