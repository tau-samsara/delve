  // ---------------------------------------------------------------------------
  // Titles only: the guide's programs show their title, without the line of tags, year and length under it.
  // Hoisted functions only; called by 62-start.js.
  // ---------------------------------------------------------------------------
  function guideTitlesOnlyCss() {
    return `
html[data-delve-titles-only] .tv-grid .grid-program :is(.grid-program-duration, .grid-program-year) { display: none !important; }
`;
  }
  function applyGuideTitlesOnly() { root.toggleAttribute('data-delve-titles-only', settings.guideTitlesOnly); }
