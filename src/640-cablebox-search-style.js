  // ---------------------------------------------------------------------------
  // Cable box search look and helpers: the search pages' CSS, titles made plain for matching and sorting,
  // the magnifying glass, and the icon made from any one path.
  // 14-cablebox.js returns before this file runs, so it holds hoisted functions only.
  // ---------------------------------------------------------------------------
  // Title Search's look, which the other searches' pages (145) share.
  function addCableSearchStyle() {
    const ID = 'delve-cablebox-search-style';
    if (document.getElementById(ID)) return;
    const style = document.createElement('style');
    style.id = ID;
    style.textContent = `
.delve-cablebox-search {
  --u: var(--cb-u); --search-columns: 6.3% 28.5% 1fr; --search-right: calc(var(--cb-width) * 0.082); --cb-tick-width: calc(var(--cb-u) * 0.8);
  position: fixed; inset: var(--cb-top) var(--cb-right) var(--cb-bottom) var(--cb-left); z-index: 2147483645; visibility: visible !important;
  display: grid; grid-template-rows: 19.35% 17.65% 6.5% minmax(0, 1fr) 9.5%; background: #000;
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.2 var(--cb-font); text-align: left;
}
.delve-cablebox-search[hidden], html:is(.delve-cablebox-program-open, .delve-cablebox-airtimes-open) .delve-cablebox-search { display: none; }
/* No picture on this screen: the search covers it. */
html.delve-cablebox.delve-cablebox-search-open:not(.delve-cablebox-program-open, .delve-cablebox-airtimes-open) .stage-video-wrap { z-index: 2147483644 !important; }
.delve-cablebox-search-bar {
  position: relative; display: flex; align-items: last baseline; gap: calc(var(--u) * 2); padding: 0 var(--search-right) calc(var(--u) * 2) var(--cb-text-left);
  background: var(--cb-bar); border-bottom: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-search-name { font-size: var(--cb-size-name); font-weight: bold; line-height: 1; }
.delve-cablebox-search-heading { position: absolute; left: 50%; bottom: calc(var(--u) * 0.4); transform: translateX(-50%); white-space: nowrap; color: var(--cb-highlight); }
.delve-cablebox-search-heading > svg { width: 1.4em; height: 1.4em; margin-right: var(--cb-heading-icon-gap); vertical-align: -0.35em; }
.delve-cablebox-search-clock { margin-left: auto; }
.delve-cablebox-search-logo { height: calc(var(--u) * 8); image-rendering: pixelated; }
.delve-cablebox-search-info {
  display: grid; grid-template-columns: 1fr auto; grid-template-rows: repeat(3, auto); align-content: start; gap: var(--cb-info-gap); line-height: var(--cb-info-line-height);
  padding: calc(var(--u) * 0.4) var(--search-right) 0 var(--cb-text-left); background: linear-gradient(var(--cb-info-dark), var(--cb-info-light));
  border-bottom: var(--cb-divider-width) solid var(--cb-divider); color: var(--cb-info-text); min-height: 0; overflow: hidden;
}
.delve-cablebox-search-info > div { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-search-info-title { color: var(--cb-highlight); }
.delve-cablebox-search-info-channel { text-align: right; }
.delve-cablebox-search-info-desc { grid-column: 1 / 3; }
.delve-cablebox-search-icons { justify-self: end; }
.delve-cablebox-search-heads, .delve-cablebox-search-body { display: grid; grid-template-columns: var(--search-columns); min-height: 0; }
.delve-cablebox-search-heads { align-items: center; background: var(--cb-bar); border-bottom: var(--cb-divider-width) solid var(--cb-divider); }
.delve-cablebox-search-heads > span { padding-left: calc(var(--u) * 0.7); border-left: var(--cb-tick-width) solid; line-height: calc(var(--u) * 4); }
.delve-cablebox-search-heads > span:last-child { padding-left: calc(var(--u) * 1.6); }
.delve-cablebox-search-entry {
  grid-column: 2; display: grid; grid-template-rows: 14.9% 12% minmax(0, 1fr); min-height: 0; min-width: 0;
  border: solid var(--cb-line); border-width: 0 var(--cb-tick-width);
}
.delve-cablebox-search-text {
  display: flex; align-items: center; padding: 0 calc(var(--u) * 1.4); background: var(--cb-button); white-space: pre; overflow: hidden;
  border-bottom: calc(var(--u) * 0.7) solid var(--cb-line);
}
.delve-cablebox-search-text--on { box-shadow: inset 0 0 0 calc(var(--u) * 0.7) var(--cb-highlight); }
.delve-cablebox-search-text > span { flex: none; }
.delve-cablebox-search-cursor { animation: delve-cablebox-search-blink 1s steps(1) infinite; }
@keyframes delve-cablebox-search-blink { 50% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .delve-cablebox-search-cursor { animation: none; } }
.delve-cablebox-search-keys { display: grid; grid-template-columns: repeat(4, 1fr); gap: calc(var(--u) * 0.5); background: var(--cb-line); border-bottom: calc(var(--u) * 0.7) solid var(--cb-line); }
.delve-cablebox-search-keys > .delve-cablebox-search-key { background: var(--cb-program); }
.delve-cablebox-search-letters { display: grid; grid-template-columns: repeat(6, 1fr); grid-auto-rows: minmax(0, 1fr); min-height: 0; padding: calc(var(--u) * 0.9) calc(var(--u) * 0.6); }
.delve-cablebox-search-letters[hidden] { display: none; }
.delve-cablebox-search-key { display: grid; place-items: center; line-height: 1; min-height: 0; }
.delve-cablebox-search-key--off { color: color-mix(in srgb, currentColor, transparent 60%); text-shadow: none; }
.delve-cablebox-search-key > svg { width: calc(var(--u) * 2.6); height: calc(var(--u) * 2.6); }
.delve-cablebox-search-key--on { box-shadow: inset 0 0 0 calc(var(--u) * 0.7) var(--cb-highlight); }
/* Around a letter the box is larger than the letter's cell. */
.delve-cablebox-search-letters > .delve-cablebox-search-key--on { position: relative; box-shadow: none; }
.delve-cablebox-search-letters > .delve-cablebox-search-key--on::before {
  content: ""; position: absolute; inset: calc(var(--u) * -0.85) calc(var(--u) * -0.6); border: calc(var(--u) * 0.85) solid var(--cb-highlight);
}
.delve-cablebox-search-results { display: grid; grid-template-rows: repeat(7, minmax(0, 1fr)); min-height: 0; min-width: 0; }
.delve-cablebox-search-result, .delve-cablebox-search-none { display: flex; align-items: center; padding: 0 var(--cb-cell-indent) 0 calc(var(--u) * 3.2); min-width: 0; }
.delve-cablebox-search-result { background: var(--cb-program); border-bottom: var(--cb-line-width) solid var(--cb-line); }
.delve-cablebox-search-result > span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-search-result--movie { background: var(--cb-movie); }
.delve-cablebox-search-result--on { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
.delve-cablebox-search-more {
  position: relative; display: flex; align-items: flex-end; border-top: var(--cb-divider-width) solid var(--cb-divider); background: linear-gradient(var(--cb-hints-top), var(--cb-hints-bottom));
}
.delve-cablebox-search-more > .delve-cablebox-more-icon { position: absolute; top: calc(var(--u) * 1.2); left: 36.7%; }
.delve-cablebox-search-more > .delve-cablebox-key-line { width: 100%; padding-bottom: calc(var(--u) * 0.8); background: none; }
`;
    root.appendChild(style);
  }
  function cableWithoutAccents(title) {
    return title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }
  function cablePlainWords(title) {
    return cableWithoutAccents(title).replace(/['\u2019]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ');
  }
  // For A to Z: without a leading The, An or A.
  function cableTitleSortKey(title) {
    return (cablePlainWords(title).trim() + ' ').replace(/^(the|an|a) (?=.)/, '');
  }
  // A filled magnifying glass, on a 24-unit square.
  function cableMagnifierPath() {
    return 'M10 2.5a7.5 7.5 0 1 0 0 15a7.5 7.5 0 1 0 0-15zM10 5.3a4.7 4.7 0 1 1 0 9.4a4.7 4.7 0 1 1 0-9.4zM16 13.6l-2.4 2.4 6 6 2.4-2.4z';
  }
  function cablePathIcon(shape) {
    const SVG = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', shape);
    path.setAttribute('fill', 'currentColor');
    svg.appendChild(path);
    return svg;
  }

  // Runs at once, then at most once in this time; what was asked meanwhile runs together at its end.
  function cableAtMostEvery(ms, run) {
    let timer = 0, isAskedAgain = false;
    function runNow() {
      isAskedAgain = false;
      timer = setTimeout(() => {
        timer = 0;
        if (isAskedAgain) runNow();
      }, ms);
      run();
    }
    return () => {
      if (timer) isAskedAgain = true;
      else runNow();
    };
  }
