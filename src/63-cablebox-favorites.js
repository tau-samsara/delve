  // ---------------------------------------------------------------------------
  // Cable box favorite lists: the site's own, which Delve's stars also use, then up to four saved by Delve. One list is active, the last
  // one opened: heart buttons change it, the guides mark its channels, and the Favorites key uses it.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function cableFavoriteListLimit() { return 5; }   // with the site's
  function cableFavoriteListNameLength() { return 20; }
  // Delve's own lists: [{ id, name, channels }], channels as ids.
  function cableValidFavoriteLists(saved) {
    if (!Array.isArray(saved)) return [];
    const usable = saved.filter(list => list && typeof list.id === 'string' && list.id && typeof list.name === 'string' && list.name.trim() && Array.isArray(list.channels));
    return usable.filter((list, index) => usable.findIndex(other => other.id === list.id) === index).slice(0, cableFavoriteListLimit() - 1)
      .map(({ id, name, channels }) => ({ id, name: name.slice(0, cableFavoriteListNameLength()), channels: [...new Set(channels.filter(channel => typeof channel === 'string'))] }));
  }
  function createCableFavorites({ savedSetting, keepSetting }) {
    // The site's own.
    const STORAGE_KEY = 'spelunkr-favourites';
    const SITE_CHANGE_EVENT = 'spelunkr:this-tv';

    function ids() {
      try {
        const list = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        return Array.isArray(list) ? list.filter(id => typeof id === 'string') : [];
      } catch (e) { return []; }
    }
    let ownLists = cableValidFavoriteLists(savedSetting('cableBoxFavoriteLists')), activeId = savedSetting('cableBoxActiveFavoriteList');
    const siteList = { id: '', name: 'Favorites', isSite: true, get channels() { return ids(); } };
    const lists = () => [siteList, ...ownLists];
    const find = id => lists().find(list => list.id === id);
    const active = () => find(activeId) || siteList;
    function activate({ id }) {
      if (id === active().id) return;
      activeId = id;
      keepSetting('cableBoxActiveFavoriteList', id);
    }
    function keepLists(changed) {
      ownLists = changed;
      keepSetting('cableBoxFavoriteLists', ownLists);
    }
    const change = ({ id }, changes) => keepLists(ownLists.map(list => (list.id === id ? { ...list, ...changes } : list)));
    const canCreate = () => lists().length < cableFavoriteListLimit();
    // "List 01", or the next number no list has.
    function create() {
      const unused = isTaken => { let number = 1; while (isTaken(number)) number++; return number; };
      const nameWith = number => 'List ' + String(number).padStart(2, '0');
      const list = {
        id: 'list-' + unused(number => find('list-' + number)),
        name: nameWith(unused(number => ownLists.some(({ name }) => name === nameWith(number)))), channels: [],
      };
      keepLists([...ownLists, list]);
      return list;
    }
    function remove(removed) {
      if (removed.id === active().id) activate(siteList);
      keepLists(ownLists.filter(list => list.id !== removed.id));
    }
    const has = (id, list = active()) => list.channels.includes(id);
    function toggle(id, list = active()) {
      const channels = has(id, list) ? list.channels.filter(other => other !== id) : list.channels.concat(id);
      if (list.isSite) keepSiteList(channels);
      else change(list, { channels });
    }
    function keepSiteList(list) {
      try {
        if (list.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
        else localStorage.removeItem(STORAGE_KEY);
      } catch (e) { console.warn('[delve] could not save favorites', e); return; }
      window.dispatchEvent(new CustomEvent(SITE_CHANGE_EVENT));   // the site re-reads the list and syncs a signed-in account
    }
    return { lists, find, active, activate, canCreate, create, rename: (list, name) => change(list, { name }), remove, has, toggle };
  }
  // What the Favorites key shows in a guide: the active list, then each other list, then all channels again.
  function createCableListSteps(favorites) {
    let firstShownId = null;   // null while all channels show
    const showActive = () => { firstShownId = favorites.active().id; };
    const showAll = () => { firstShownId = null; };
    function nextList() {
      const lists = favorites.lists(), next = lists[(lists.indexOf(favorites.active()) + 1) % lists.length];
      return next.id === firstShownId ? null : next;
    }
    function step() {
      if (firstShownId === null) showActive();
      else if (nextList()) favorites.activate(nextList());
      else showAll();
    }
    return {
      showsList: () => firstShownId !== null, showActive, showAll, step,
      nextName: () => (firstShownId === null ? 'Favorites' : nextList() ? 'Next List' : 'All Channels'),
    };
  }
  // The heart button's label.
  function cableFavoriteLabel(favorites, channel) {
    const listName = favorites.active().name;
    const channelName = channel.name || 'channel ' + cableChannelNumber(channel);
    return favorites.has(channel.id) ? 'Remove ' + channelName + ' from ' + listName : 'Add ' + channelName + ' to ' + listName;
  }
  // The heart, on a 24-unit square.
  function cableHeartPath() {
    return 'M12 19.6C9.5 16.9 3.5 13.9 3.5 9.8C3.5 7.3 5.4 5.4 7.8 5.4C9.8 5.4 11.4 6.8 12 8.9C12.6 6.8 14.2 5.4 16.2 5.4C18.6 5.4 20.5 7.3 20.5 9.8C20.5 13.9 14.5 16.9 12 19.6z';
  }
  function cableHeartMark(className) {
    const SVG = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('class', className);
    svg.setAttribute('viewBox', '3 4.5 18 16');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Favorite');
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', cableHeartPath());
    path.setAttribute('fill', 'currentColor');
    svg.appendChild(path);
    return svg;
  }

