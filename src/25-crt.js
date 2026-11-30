  // ---------------------------------------------------------------------------
  // CRT (lite): ported from the CRT v3 script (docs/reference/raw/spelunkr-crt-v3.user.js) with a reduced effect set.
  // The video is drawn onto a 2D canvas (the site's stream is cross-origin, so WebGL cannot read it), bent by a mesh of
  // tiles for the curvature, and covered by layers made once by a WebGL pass: scanlines, aperture-grille mask, and the curved
  // frame with its rounded corners. The vignette is a CSS gradient. The video stays underneath, untouched.
  // ---------------------------------------------------------------------------
  const CRT_CSS = `
.delve-crt { position: absolute; pointer-events: none; overflow: hidden; isolation: isolate; background: #000; }
.delve-crt > div, .delve-crt > div > div, .delve-crt canvas { position: absolute; left: 0; top: 0; width: 100%; height: 100%; }
.delve-crt > div, .delve-crt > div > div { isolation: isolate; background: #000; }
.delve-crt .delve-crt-multiply { mix-blend-mode: multiply; }
html[data-delve-tube] .app--watch .stage--watch .stage-video-wrap video:not(:fullscreen) { opacity: 0; }
[data-delve-tube-text] > :is(.tuning-slate:not(.standby-slate), .channel-switch-overlay, .channel-overlay, .dial-display, .no-signal) { visibility: hidden !important; }
[data-delve-tube-text] .tuning-slate-retune { visibility: visible !important; }
[data-delve-tube-subs] > .subtitles { opacity: 0 !important; }
[data-delve-tube-bump] > .delve-crt, [data-delve-tube-bump] > .delve-crt div { isolation: auto; background: none; filter: none !important; }
[data-delve-tube-bump] > .delve-crt canvas:not(.delve-crt-multiply) { display: none; }
[data-delve-tube-bump] > .delve-crt .delve-crt-multiply { z-index: 20; }
[data-delve-tube-bump] > .delve-crt .delve-crt-glass { display: none; }
.delve-crt-cabinet { position: absolute; pointer-events: none; isolation: isolate; }
.delve-crt-cabinet > * { position: absolute; left: 0; top: 0; }
[data-delve-tube-bump] > .delve-crt-cabinet .delve-crt-glow { display: none; }
[data-delve-tube-bump] > :is(.bump-renderer, .up-next-card) { filter: brightness(var(--delve-tube-gain, 1)); }
.delve-crt-panel[hidden] { display: none; }
.delve-crt-progress { position: absolute; left: 8px; top: 8px; z-index: 30; padding: 2px 6px; border-radius: 3px; background: rgba(0, 0, 0, 0.6); color: #ddd; font: 11px/1.4 system-ui, sans-serif; white-space: nowrap; pointer-events: none; }
.delve-crt-progress[hidden] { display: none; }
.delve-crt-ctl .delve-crt-panel { width: 240px; max-width: calc(100vw - 40px); left: auto; right: 0; transform: none; max-height: min(480px, calc(100vh - 120px)); overflow-y: auto; }
@media (max-width: 480px) { :root .delve-crt-ctl .delve-crt-panel { position: fixed; left: 50%; right: auto; top: 50%; bottom: auto; transform: translate(-50%, -50%); max-height: calc(100vh - 40px); overflow-y: auto; } }
.delve-crt-panel .cc-panel-head { display: flex; justify-content: space-between; text-align: left; }
.delve-crt-panel .delve-seg { gap: 4px; margin-bottom: 8px; }
:root .delve-crt-panel .delve-seg button { padding-left: 2px; padding-right: 2px; letter-spacing: 0; }
:root .delve-crt-panel .delve-slider.player-volume-slider { display: block; flex: none; width: 100%; max-width: none; margin: 0 0 4px; box-sizing: border-box; }
`;
  const CRT_VIEW_DISTANCE = 2.5;
  const CRT_DEFLECTION_DEGREES = 90;
  const CRT_PICTURE_SCALE = 1.5;   // canvas rows per scan line
  const CRT_MIN_LINES = 16;
  const CRT_LINES = 480;             // visible scan lines, as on an NTSC set
  const CRT_PIXELS_PER_LINE = 640;   // pixels drawn along each line
  const CRT_SHARPNESS = 0.3;         // how crisply those pixels meet (v3's default)
  const CRT_DEFAULT_FRAME_MS = 1000 / 30, CRT_TEXT_TICK_MS = 100;   // until the video's own frame rate is seen
  const CRT_MODE_LINES = 0, CRT_MODE_FRAME = 3, CRT_MODE_MASK = 4;
  const crtClamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const CRT_PANEL_SLIDERS = CRT_SLIDERS.concat(CRT_GLASS_SLIDERS, CRT_CABINET_SLIDERS, CRT_PICTURE_SLIDERS);
  const CRT_TABS = [['look', 'Look'], ['glass', 'Glass'], ['cabinet', 'Cabinet'], ['picture', 'Picture']];
  let crt = null;
  let crtPanel = null;
  let crtTab = 'look';
  let crtLayoutQueued = false;

