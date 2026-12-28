  // ---------------------------------------------------------------------------
  // Cable box list icons, on a 24-unit square: a list, alone or with a clock, a 2, a heart or a sparkle in its lower right corner.
  // 14-cablebox.js returns before this file runs; its screens call these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function cableListPath() {
    return [3.6, 8, 12.4, 16.8].map(y => `M1 ${y}h6v2.6H1zM7.9 ${y}H23v2.6H7.9z`).join('');
  }
  // The list with room left for a mark in its lower right corner.
  function cableListWithMarkPath(mark) {
    const firstColumn = [3.6, 8, 12.4, 16.8].map(y => `M1 ${y}h6v2.6H1z`).join('');
    const secondColumn = 'M7.9 3.6H20.6V6.2H7.9zM7.9 8H14.7A7 7 0 0 0 11.3 10.6H7.9zM7.9 12.4H10.4A7 7 0 0 0 10 15H7.9zM7.9 16.8H10.4A7 7 0 0 0 11.9 19.4H7.9z';
    return firstColumn + secondColumn + mark;
  }
  function cableListingsPath() {
    return cableListWithMarkPath('M17 8.6a6 6 0 1 0 0 12a6 6 0 1 0 0-12zM16.2 10.2h1.8v4.9l-3 3-1.3-1.3 2.5-2.5z');
  }
  function cableListByChannelPath() {
    return cableListWithMarkPath('M12.6 12.7C12.7 10.1 14.6 8.6 17.5 8.6C20.6 8.6 22.6 10.1 22.6 12.5C22.6 14.6 21.2 15.8 18.3 17.7H22.8V20.6H12.8V18L17.3 14.6C18.6 13.6 19.1 13.1 19.1 12.4C19.1 11.7 18.5 11.2 17.5 11.2C16.4 11.2 15.9 11.7 15.8 12.7z');
  }
  function cableFavoriteListingsPath() {
    return cableListWithMarkPath('M17 20.2C15.2 18.3 11 16.2 11 13.3C11 11.6 12.3 10.2 14 10.2C15.4 10.2 16.6 11.2 17 12.7C17.4 11.2 18.6 10.2 20 10.2C21.7 10.2 23 11.6 23 13.3C23 16.2 18.8 18.3 17 20.2z');
  }
  function cableWhatsNewPath() {
    return cableListWithMarkPath('M17 7.6C17.7 12.3 19 13.8 23.4 14.6C19 15.4 17.7 16.9 17 21.6C16.3 16.9 15 15.4 10.6 14.6C15 13.8 16.3 12.3 17 7.6z');
  }
