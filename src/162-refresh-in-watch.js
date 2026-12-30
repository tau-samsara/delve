  // ---------------------------------------------------------------------------
  // Stay in Watch on refresh: a channel's address opens on its Chat (or channel) page, unless the history entry carries the
  // mark the site leaves for its own reloads. Refreshing in Watch leaves that mark, before the site's script reads it.
  // Hoisted function only; called by 62-start.js.
  // ---------------------------------------------------------------------------
  function stayInWatchOnRefresh() {
    if (!settings.stayInWatch) return;
    const [navigation] = performance.getEntriesByType('navigation');
    const wasInWatch = history.state?.screen === 'watch';
    const channelId = location.pathname.split('/')[1];
    if (navigation?.type !== 'reload' || !wasInWatch || !channelId) return;
    history.replaceState({ returnTo: channelId, watch: true }, '');
  }
