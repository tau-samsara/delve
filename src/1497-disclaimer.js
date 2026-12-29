  // ---------------------------------------------------------------------------
  // Disclaimer: the loud NOT AFFILIATED poster on the Delve menu's About page. Its colors and fonts are fixed on purpose:
  // it ignores the palette. Hoisted functions only.
  // ---------------------------------------------------------------------------
  function disclaimerCss() {
    return `
@keyframes delve-disclaimer-stripes { to { background-position: 56.57px 0; } }
@keyframes delve-disclaimer-burst { from { transform: rotate(4deg) scale(.95); } to { transform: rotate(16deg) scale(1.05); } }
.delve-disclaimer { flex: 1 1 0; min-height: 260px; container-type: size; }
/* Every size below is in em, and 1em is the poster's scale: a 76 x 40 em sheet grown to the space there is. */
.delve-disclaimer-frame { display: flex; box-sizing: border-box; height: 100%; padding: 1.4em; font-size: min(1.315cqw, 2.5cqh); background: repeating-linear-gradient(-45deg, #111 0 20px, #ffd400 20px 40px); background-size: 56.57px 56.57px; animation: delve-disclaimer-stripes 2s linear infinite; }
.delve-disclaimer-sheet { display: flex; flex: 1; flex-direction: column; min-width: 0; overflow: hidden; border: .5em solid #e2001a; background: #ffee60; color: #111; font-family: Arial, Helvetica, sans-serif; line-height: 1.3; letter-spacing: 0; text-align: center; }
.delve-disclaimer p { margin: 0; }
.delve-disclaimer-bar { flex: none; background: #e2001a; color: #fff; font-size: 1.6em; font-weight: 700; line-height: 1.6; white-space: nowrap; }
.delve-disclaimer-main { display: grid; flex: 1; grid-template-columns: 1fr 1fr; align-items: center; gap: 1.5em; min-height: 0; padding: 0 1.5em; }
.delve-disclaimer-shout { color: #e2001a; font: 7.6em/.98 Impact, "Arial Black", sans-serif; text-shadow: .03em .03em 0 #111; }
.delve-disclaimer .delve-disclaimer-text { margin-top: .5em; font: 700 1.75em/1.35 "Comic Sans MS", "Comic Sans", cursive; }
.delve-disclaimer-text em { padding: 0 .25em; background: #111; color: #ffee60; font-style: normal; }
.delve-disclaimer-text strong { color: #e2001a; font-size: 1.2em; }
.delve-disclaimer-row { display: flex; align-items: center; gap: 1em; }
.delve-disclaimer table { flex: 1; border: .2em solid #111; border-collapse: collapse; background: #fff; font-size: 1.3em; text-align: left; }
.delve-disclaimer :is(th, td) { padding: .22em .5em; border-bottom: .12em solid #111; font-weight: 700; white-space: nowrap; }
.delve-disclaimer td + td { color: #e2001a; font: 1.15em/1.1 Impact, "Arial Black", sans-serif; }
.delve-disclaimer-burst { flex: none; width: 12.5em; animation: delve-disclaimer-burst .7s ease-in-out infinite alternate; }
.delve-disclaimer .delve-disclaimer-aloud { margin-top: .6em; padding: .4em .6em; border: .2em dashed #e2001a; font-size: 1.2em; }
.delve-disclaimer-aloud b { color: #e2001a; }
.delve-disclaimer .delve-disclaimer-fine { flex: none; padding: 0 1.5em .5em; font-size: 1em; text-align: justify; }
@container (max-aspect-ratio: 5/4) {   /* a phone: one column on a 40 x 46 em sheet */
  .delve-disclaimer-frame { font-size: min(2.5cqw, 2.17cqh); }
  .delve-disclaimer-bar { font-size: 1.3em; }
  .delve-disclaimer-main { grid-template-columns: 1fr; align-content: space-evenly; gap: .5em; padding: 0 1em; }
  .delve-disclaimer-shout { font-size: 6.4em; }
  .delve-disclaimer .delve-disclaimer-text { font-size: 1.6em; }
  .delve-disclaimer .delve-disclaimer-aloud { display: none; }
  .delve-disclaimer-burst { width: 11.5em; }
  .delve-disclaimer .delve-disclaimer-fine { display: none; }
}
@media (prefers-reduced-motion: reduce) { .delve-disclaimer-frame, .delve-disclaimer-burst { animation: none; } }
`;
  }

  function createDisclaimer() {
    const disclaimer = el('div', 'delve-disclaimer');
    disclaimer.innerHTML = `<div class="delve-disclaimer-frame"><div class="delve-disclaimer-sheet">
      <div class="delve-disclaimer-bar">⚠ ATTENTION ⚠ ACHTUNG ⚠ ATENCIÓN ⚠ HEY, YOU ⚠</div>
      <div class="delve-disclaimer-main"><div><div class="delve-disclaimer-shout">NOT<br>AFFILIATED.</div>
      <p class="delve-disclaimer-text">Delve is an <u>UNOFFICIAL</u>, <u>FAN-MADE</u> userscript. It is <em>NOT</em> made, <em>NOT</em> endorsed and <em>NOT</em> supported by <u>Spelunkr</u> <strong>or its team!!!</strong></p></div><div>
      <div class="delve-disclaimer-row">
        <table><tbody>
          <tr><th>Did Spelunkr…</th><th>Answer</th></tr>
          <tr><td>make it?</td><td>NO</td></tr>
          <tr><td>endorse it?</td><td>NO</td></tr>
          <tr><td>support it?</td><td>ALSO NO</td></tr>
          <tr><td>…what about its team?</td><td>STILL NO</td></tr>
          <tr><td>maybe just a little?</td><td>PLEASE STOP</td></tr>
        </tbody></table>
        <svg class="delve-disclaimer-burst" viewBox="-2 -2 104 104" role="img" aria-label="Now with 0% affiliation!"><polygon points="50.0,0.0 57.1,9.6 67.1,3.0 70.5,14.5 82.1,11.7 81.4,23.6 93.3,25.0 88.5,36.0 99.2,41.3 91.0,50.0 99.2,58.7 88.5,64.0 93.3,75.0 81.4,76.4 82.1,88.3 70.5,85.5 67.1,97.0 57.1,90.4 50.0,100.0 42.9,90.4 32.9,97.0 29.5,85.5 17.9,88.3 18.6,76.4 6.7,75.0 11.5,64.0 0.8,58.7 9.0,50.0 0.8,41.3 11.5,36.0 6.7,25.0 18.6,23.6 17.9,11.7 29.5,14.5 32.9,3.0 42.9,9.6" fill="#e2001a" stroke="#111" stroke-width="1.5"/><g fill="#fff" font-family="Arial, sans-serif" font-size="8.5" font-weight="700" text-anchor="middle"><text x="50" y="33">NOW WITH</text><text x="50" y="60" fill="#ffee60" font-family="Impact, sans-serif" font-size="27" font-weight="400">0%</text><text x="50" y="72">AFFILIATION!</text></g></svg>
      </div>
      <p class="delve-disclaimer-aloud"><b>PLEASE READ ALOUD TO EVERYONE IN THE ROOM:</b> “Not affiliated. Delve is an unofficial, fan-made userscript. It is not made, endorsed or supported by Spelunkr or its team.” <b>NOW READ IT AGAIN, BUT LOUDER.</b></p></div></div>
      <p class="delve-disclaimer-fine">This disclaimer is not affiliated with any other disclaimer. Side effects of reading it may include knowing that Delve is not affiliated. If you find yourself believing that Delve is affiliated, put down the mouse, return to the top of this page and start over. Not affiliated on weekdays. Not affiliated on weekends or holidays. Void where affiliated, which is nowhere. Batteries not included, and not affiliated either. If you can read this, you are too close to the screen, and it is still not affiliated.</p>
      <div class="delve-disclaimer-bar">STILL NOT AFFILIATED ⚠ CLOSE THE MENU ⚠ STILL WON’T BE</div>
    </div></div>`;
    return disclaimer;
  }
