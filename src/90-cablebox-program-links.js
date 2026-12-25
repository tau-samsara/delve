  // ---------------------------------------------------------------------------
  // Cable box links on the program screen: a button each for the program's Internet Archive page and, when it has one,
  // its IMDb page. They open in a new browser tab.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  // { archive: address, imdb: address }, each only when the program has it.
  function cableProgramLinks(details) {
    const { item, imdbId } = details || {}, links = {};
    if (item && item.id) links.archive = 'https://archive.org/details/' + encodeURIComponent(item.id);
    if (imdbId) links.imdb = 'https://www.imdb.com/title/' + imdbId + '/';
    return links;
  }
  function cableLinkActions(currentLinks) {
    const openLink = name => () => window.open(currentLinks()[name], '_blank', 'noopener,noreferrer');
    return {
      archive: { label: 'Open this tape on the Internet Archive', press: openLink('archive') },
      imdb: { label: 'Open this title on IMDb', press: openLink('imdb') },
    };
  }
  // A temple, and the letters IMDb in a box, on a 24-unit square.
  function cableLinkIcons() {
    const temple = 'M12 2 21.5 6.4v1.8h-19V6.4zM3.5 9.6h17v1.6h-17zM4.6 12.2h2.2v6H4.6zM9 12.2h2.2v6H9zM12.9 12.2h2.2v6h-2.2zM17.2 12.2h2.2v6h-2.2zM3.5 19.2h17v2.6h-17z';
    const letters = 'M4.3 9.2v5.6M7 14.8V9.2l2.2 3.4 2.2-3.4v5.6M14.1 9.2v5.6h.7c2.4 0 2.4-5.6 0-5.6zM18.7 9.2v5.6h.7c2 0 2-3.4 0-3.4h-.7';
    return {
      archive: [['path', { d: temple, fill: 'currentColor', stroke: 'none' }]],
      imdb: [['rect', { x: 0.9, y: 5.4, width: 22.2, height: 13.2, rx: 2, 'stroke-width': 1.5 }], ['path', { d: letters, 'stroke-width': 1.5 }]],
    };
  }
