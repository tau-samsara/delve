  // ---------------------------------------------------------------------------
  // Cable box keys: what each key does while watching and in the guides, menus and lists. Every action has a primary and a
  // secondary key, changed on the Keybindings page (79) and kept in Delve's settings.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  // `as` is the name the screens' key functions know a menu action by. A `required` action always keeps a key.
  function cableKeyActions() {
    const EVERYWHERE = 'Everywhere', WATCHING = 'Watching', MENUS = 'Guides and Menus';
    return [
      { id: 'volumeUp', group: EVERYWHERE, name: 'Volume Up', keys: ['+', '='] },
      { id: 'volumeDown', group: EVERYWHERE, name: 'Volume Down', keys: ['-', '_'] },
      { id: 'mute', group: EVERYWHERE, name: 'Mute', keys: ['M', null] },
      { id: 'quickMenu', group: EVERYWHERE, name: 'Quick Menu', keys: ['Tab', null] },
      { id: 'showKeys', group: EVERYWHERE, name: 'Show Keys', keys: ['/', null] },
      { id: 'channelUp', group: WATCHING, name: 'Channel Up', keys: ['W', 'PageUp'] },
      { id: 'channelDown', group: WATCHING, name: 'Channel Down', keys: ['S', 'PageDown'] },
      { id: 'miniGuide', group: WATCHING, name: 'Mini-Guide', keys: ['E', 'Enter'] },
      { id: 'guide', group: WATCHING, name: 'Guide', keys: ['G', null] },
      { id: 'banner', group: WATCHING, name: 'Banner', keys: ['Q', null] },
      { id: 'nextFavorite', group: WATCHING, name: 'Next Favorite', keys: ['F', null] },
      { id: 'lastChannel', group: WATCHING, name: 'Last Channel', keys: ['Backspace', null] },
      { id: 'pause', group: WATCHING, name: 'Pause / Play', keys: ['P', ' '] },
      { id: 'rewind', group: WATCHING, name: 'Rewind', keys: [';', 'ArrowLeft'] },
      { id: 'forward', group: WATCHING, name: 'Fast Forward', keys: ['\'', 'ArrowRight'] },
      { id: 'start', group: WATCHING, name: 'Go to Start', keys: ['[', 'Home'] },
      { id: 'live', group: WATCHING, name: 'Go to Live', keys: [']', 'End'] },
      { id: 'holdLevel', group: WATCHING, name: 'Hold Level', keys: ['H', null] },
      { id: 'subtitles', group: WATCHING, name: 'Subtitles', keys: ['C', null] },
      { id: 'react', group: WATCHING, name: 'Send Reactions', keys: ['R', null] },
      { id: 'up', as: 'ArrowUp', group: MENUS, name: 'Up', keys: ['W', 'ArrowUp'], required: true },
      { id: 'down', as: 'ArrowDown', group: MENUS, name: 'Down', keys: ['S', 'ArrowDown'], required: true },
      { id: 'left', as: 'ArrowLeft', group: MENUS, name: 'Left', keys: ['A', 'ArrowLeft'], required: true },
      { id: 'right', as: 'ArrowRight', group: MENUS, name: 'Right', keys: ['D', 'ArrowRight'], required: true },
      { id: 'previousPage', as: 'PageUp', group: MENUS, name: 'Previous Page', keys: ['Shift+W', 'PageUp'] },
      { id: 'nextPage', as: 'PageDown', group: MENUS, name: 'Next Page', keys: ['Shift+S', 'PageDown'] },
      { id: 'previousDay', as: 'PreviousDay', group: MENUS, name: 'Day -', keys: ['Shift+A', null] },
      { id: 'nextDay', as: 'NextDay', group: MENUS, name: 'Day +', keys: ['Shift+D', null] },
      { id: 'select', as: 'Enter', group: MENUS, name: 'Select', keys: ['E', 'Enter'], required: true },
      { id: 'info', as: 'Info', group: MENUS, name: 'Information', keys: ['Q', null] },
      { id: 'favorites', as: 'Favorites', group: MENUS, name: 'Favorites / All Channels', keys: ['F', null] },
    ];
  }
  // A letter is written as a capital, with Shift+ when Shift is down; Shift is ignored with any other key.
  function cablePressedKey({ key, shiftKey }) {
    if (!/^\p{L}$/u.test(key) || key.toUpperCase().length !== 1) return key;
    return (shiftKey ? 'Shift+' : '') + key.toUpperCase();
  }
  // Backspace erases in Title Search, so only a watching action can take it.
  function cableKeyIsFixed(key, group) { return /^\d$/.test(key) || ['Escape', 'Delete'].includes(key) || (key === 'Backspace' && group !== 'Watching'); }
  // The valid part of the saved keys: { action id: [primary, secondary] }, only for changed actions.
  function cableChangedKeys(saved) {
    const isKey = (key, group) => key === null || (typeof key === 'string' && key.length > 0 && key.length <= 30 && !cableKeyIsFixed(key, group));
    const changed = {};
    for (const { id, group, required } of cableKeyActions()) {
      const keys = saved && typeof saved === 'object' ? saved[id] : null;
      if (Array.isArray(keys) && keys.length === 2 && keys.every(key => isKey(key, group)) && (!required || keys.some(Boolean))) changed[id] = keys.slice();
    }
    // The banner was on I at first: it stays there for viewers who gave Q to something else.
    const usesQ = ({ id, group }) => group !== 'Guides and Menus' && changed[id] && changed[id].includes('Q');
    if (!changed.banner && cableKeyActions().some(usesQ)) changed.banner = ['I', null];
    // The Day keys came later: they stay off a key the viewer already gave to something else that works in the menus.
    for (const id of ['previousDay', 'nextDay']) {
      const [key] = cableKeyActions().find(action => action.id === id).keys;
      const usesKey = action => action.group !== 'Watching' && action.id !== id && changed[action.id] && changed[action.id].includes(key);
      if (!changed[id] && cableKeyActions().some(usesKey)) changed[id] = [null, null];
    }
    return changed;
  }
  function cableKeyLabel(key) {
    const LABELS = { ' ': 'Space', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right', PageUp: 'Page Up', PageDown: 'Page Down', Escape: 'Esc' };
    return LABELS[key] || key;
  }
  function createCableKeys({ savedKeys, keep }) {
    const EVERYWHERE = 'Everywhere';
    const actions = cableKeyActions();
    let changed = cableChangedKeys(savedKeys);
    const actionWithId = id => actions.find(action => action.id === id);
    const keysOf = id => changed[id] || actionWithId(id).keys;
    const actionIn = (group, key) => actions.find(action => action.group === group && keysOf(action.id).includes(key));
    const actionFor = (group, event) => (actionIn(group, cablePressedKey(event)) || { id: '' }).id;
    // The name a screen knows the key by; '' for a key with no use there.
    function menuKey(event) {
      const key = cablePressedKey(event);
      const action = actionIn('Guides and Menus', key);
      return action ? action.as : cableKeyIsFixed(key) ? key : '';
    }
    // The action already using the key where this one would.
    const userOf = (key, { group }) => actions.find(action =>
      (group === EVERYWHERE || action.group === EVERYWHERE || action.group === group) && keysOf(action.id).includes(key));
    function change(id, slot, key) {
      const keys = keysOf(id).slice();
      keys[slot] = key;
      changed[id] = keys;
      keep(changed);
    }
    // Both return why the change was refused, or ''.
    function assign(id, slot, key) {
      if (cableKeyIsFixed(key, actionWithId(id).group)) return cableKeyLabel(key) + ' can\'t be used.';
      if (keysOf(id)[slot] === key) return '';
      const user = userOf(key, actionWithId(id));
      if (user) return cableKeyLabel(key) + ' is already used for ' + user.name + '.';
      change(id, slot, key);
      return '';
    }
    function clear(id, slot) {
      const { name, required } = actionWithId(id);
      if (required && !keysOf(id)[1 - slot]) return name + ' needs at least one key.';
      change(id, slot, null);
      return '';
    }
    function reset() {
      changed = {};
      keep(changed);
    }
    const label = id => cableKeyLabel(keysOf(id).find(Boolean) || '');
    return { actions, keysOf, actionFor, menuKey, assign, clear, reset, label };
  }
