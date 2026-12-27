  // ---------------------------------------------------------------------------
  // Cable box favorites: the site's own list, which Delve's stars also use. The program screen's heart button changes it, the
  // guides mark its channels, and the quick menu opens the guide on them alone.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function createCableFavorites() {
    // The site's own.
    const STORAGE_KEY = 'spelunkr-favourites';
    const SITE_CHANGE_EVENT = 'spelunkr:this-tv';

    function ids() {
      try {
        const list = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        return Array.isArray(list) ? list.filter(id => typeof id === 'string') : [];
      } catch (e) { return []; }
    }
    const has = id => ids().includes(id);
    function toggle(id) {
      const list = has(id) ? ids().filter(other => other !== id) : ids().concat(id);
      try {
        if (list.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
        else localStorage.removeItem(STORAGE_KEY);
      } catch (e) { console.warn('[delve] could not save favorites', e); return; }
      window.dispatchEvent(new CustomEvent(SITE_CHANGE_EVENT));   // the site re-reads the list and syncs a signed-in account
    }
    return { has, toggle };
  }
  // The heart button's label.
  function cableFavoriteLabel(favorites, channel) {
    const channelName = channel.name || 'channel ' + cableChannelNumber(channel);
    return favorites.has(channel.id) ? 'Remove ' + channelName + ' from favorites' : 'Add ' + channelName + ' to favorites';
  }
  // The heart, on a 24-unit square.
  function cableHeartPath() {
    return 'M12 20s-8-4.6-8-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 8 2.4C20 15.4 12 20 12 20z';
  }
  function cableHeartMark(className) {
    const SVG = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('class', className);
    svg.setAttribute('viewBox', '3 4.5 18 16.5');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Favorite');
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', cableHeartPath());
    path.setAttribute('fill', 'currentColor');
    svg.appendChild(path);
    return svg;
  }

