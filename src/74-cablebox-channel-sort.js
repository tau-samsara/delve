  // ---------------------------------------------------------------------------
  // Cable box channel sorting: the orders Guide Setup and Favorite Lists Setup offer.
  // 14-cablebox.js returns before this file runs; its screens call these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function cableChannelSorts() {
    return [{ key: 'number', name: 'Number' }, { key: 'name', name: 'Name' }, { key: 'watchers', name: 'Watchers' }, { key: 'favorites', name: 'Favorites' }];
  }
  function createCableChannelSorter(favorites) {
    let warned = false;
    const byNumber = (a, b) => a.dial - b.dial;
    // Each channel's value is read once, so an order holds while watchers and favorites change.
    function highestFirst(valueOf) {
      const values = new Map();
      const value = channel => {
        if (!values.has(channel.id)) values.set(channel.id, valueOf(channel));
        return values.get(channel.id);
      };
      return (a, b) => value(b) - value(a) || byNumber(a, b);
    }
    // A comparison for sort(), by a cableChannelSorts() key; list is the favorite list it goes by, or the active one.
    return (key, list) => {
      if (key === 'name') return (a, b) => a.name.localeCompare(b.name) || byNumber(a, b);
      if (key === 'favorites') return highestFirst(channel => Number(favorites.has(channel.id, list)));
      if (key !== 'watchers') return byNumber;
      if (!warned && !document.querySelector('.grid-channel-viewers')) {
        warned = true;
        console.warn('[delve] .grid-channel-viewers not found; Cable box sorting by watchers unavailable');
      }
      return highestFirst(channel => cableWatcherNumber(channel) || 0);
    };
  }
