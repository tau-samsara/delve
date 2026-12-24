  // ---------------------------------------------------------------------------
  // Cable box clock: every time on its screens, 12-hour or 24-hour (Clock in Cable Box Setup, shared with Delve's 24-hour clock).
  // 03-cablebox.js returns before this file runs; its screens call this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function cableClockTime(date) {
    const hours = date.getHours(), minutes = String(date.getMinutes()).padStart(2, '0');
    if (root.classList.contains('delve-cablebox-clock24')) return String(hours).padStart(2, '0') + ':' + minutes;
    return (hours % 12 || 12) + ':' + minutes + (hours < 12 ? 'a' : 'p');
  }
  // The top bar's clock writes am and pm in full.
  function cableTopBarTime() {
    return cableClockTime(new Date()).replace(/[ap]$/, '$&m');
  }

