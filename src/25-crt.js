  // ---------------------------------------------------------------------------
  // CRT (lite): ported from the CRT v3 script with a reduced effect set.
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
html[data-delve-tube] .app--watch .stage--watch .crt-ctl { display: none !important; }
html[data-delve-tube][data-delve-theater] .app--watch .stage--watch .stage-video-col, html[data-delve-tube] .stage-video-col:fullscreen { background: #000 !important; }
[data-delve-tube] .popup-comments { left: var(--delve-tube-left, 0); top: var(--delve-tube-top, 0); right: auto; bottom: auto; width: var(--delve-tube-width, 100%); height: var(--delve-tube-height, 100%); }
[data-delve-tube-text] > :is(.tuning-slate:not(.standby-slate), .channel-switch-overlay, .channel-overlay, .dial-display, .no-signal) { visibility: hidden !important; }
[data-delve-tube-text] .tuning-slate-retune { visibility: visible !important; }
[data-delve-tube-subs] > .subtitles { opacity: 0 !important; }
[data-delve-tube-bump] > :is(.bump-renderer, .up-next-card) { opacity: 0; }
[data-delve-tube-snow] > :is(.bump-renderer, .up-next-card) { visibility: hidden; }
.delve-crt-cabinet { position: absolute; pointer-events: none; isolation: isolate; }
.delve-crt-cabinet > * { position: absolute; left: 0; top: 0; }
.delve-crt-panel[hidden] { display: none; }
.delve-crt-progress { position: absolute; left: 8px; top: 8px; z-index: 30; padding: 2px 6px; border-radius: 3px; background: rgba(0, 0, 0, 0.6); color: #ddd; font: 11px/1.4 system-ui, sans-serif; white-space: nowrap; pointer-events: none; }
.delve-crt-progress[hidden] { display: none; }
.delve-crt-ctl .delve-crt-panel { width: 320px; max-width: calc(100vw - 40px); left: auto; right: 0; transform: none; max-height: min(480px, calc(100vh - 120px)); overflow-y: auto; }
@media (max-width: 480px) { :root .delve-crt-ctl .delve-crt-panel { position: fixed; z-index: 1000; left: 50% !important; right: auto; top: 50%; bottom: auto; transform: translate(-50%, -50%) !important; max-height: calc(100vh - 40px); overflow-y: auto; } }
.delve-crt-panel .delve-seg.delve-crt-tabs { position: sticky; top: -8px; z-index: 1; margin: -8px -10px 0; padding: 8px 10px; background: inherit; }
.delve-crt-panel .delve-crt-tabs button { flex: 1; }
.delve-crt-panel .delve-crt-empty { margin: 0; font-size: 11px; opacity: 0.7; white-space: normal; }
.delve-crt-panel .cc-panel-head { text-align: left; }
:root .delve-crt-panel .delve-crt-subhead { margin: 12px 0 6px; font-size: 12px; text-transform: uppercase; }
:root .delve-crt-panel .delve-crt-subhead:first-child { margin-top: 0; }
.delve-crt-save { display: flex; gap: 6px; margin: 0 0 8px; }
.delve-crt-save input { flex: 1; min-width: 0; box-sizing: border-box; min-height: 34px; padding: 2px 6px; font: inherit; font-size: 16px; color: inherit; background: transparent; border: 1px solid currentColor; border-radius: 3px; }
.delve-crt-preset { display: flex; gap: 6px; margin: 0 0 4px; }
:root .delve-crt-panel :is(.delve-crt-preset, .delve-crt-save) button { padding: 0 8px; min-height: 34px; font-size: 16px; letter-spacing: 0; }
.delve-crt-preset button:first-child { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: left; }
.delve-crt-panel .delve-group-head { margin: 12px 0 6px; font-size: 12px; }
.delve-crt-panel .delve-group-head:first-child { margin-top: 0; }
.delve-crt-panel .delve-group-body { margin-bottom: 4px; }
.delve-crt-panel .delve-row { flex-wrap: wrap; margin: 0 0 12px; gap: 4px 8px; }
.delve-crt-panel [data-crt-section="basic"] > :last-child { margin-bottom: 0; }
.delve-crt-panel .delve-seg { gap: 4px; margin: 0; }
.delve-crt-panel .delve-row .delve-seg { flex: 1 0 100%; }
.delve-crt-panel .delve-seg[data-crt-choices^="crtReflection"] { display: grid; grid-template-columns: repeat(3, 1fr); }
.delve-crt-panel .delve-seg[data-crt-choices="crtReflectionFrom"] { grid-template-columns: repeat(2, 1fr); }
.delve-crt-panel [data-crt-choices="crtReflectionFrom"] [data-crt-key="light"] { grid-column: 1 / -1; }
:root .delve-crt-panel .delve-seg button { padding: 0 2px; min-height: 34px; font-size: 16px; letter-spacing: 0; }
.delve-crt-panel .delve-seg[data-crt-choices="crtTintColor"] button { flex: 1 1 auto; }
/* The Minimalist font is wider. */
:root[data-delve-skin="minimal"] .delve-crt-panel .delve-row .delve-seg button { flex: 1 1 auto; font-size: 14px; }
[data-delve-skin="minimal"] .delve-crt-panel .delve-seg[data-crt-choices="crtReflectionShape"] { grid-template-columns: repeat(3, auto); }
:root .delve-crt-panel .delve-row > button { padding: 0 8px; min-height: 34px; font-size: 16px; letter-spacing: 0; }
.delve-crt-slider { display: grid; grid-template-columns: 1fr auto; gap: 6px 8px; margin: 0 0 12px; }
.delve-crt-slider > input { grid-area: 2 / 1 / 3 / 3; }
:root .delve-crt-panel .delve-slider.player-volume-slider { display: block; flex: none; width: 100%; max-width: none; margin: 0; box-sizing: border-box; }
`;
  const CRT_VIEW_DISTANCE = 2.5;
  const CRT_PICTURE_SCALE = 1.5;   // canvas rows per scan line
  const CRT_MIN_LINES = 16;
  const CRT_REDRAW_SETTLE_MS = 150;   // the shader layers wait this long after the last size change
  const CRT_LINES = 480;             // visible scan lines, as on an NTSC set
  const CRT_PIXELS_PER_LINE = 640;   // pixels drawn along each line
  const CRT_FRINGE_MAX_PX = 3;       // red and blue offset at the edge at 100% fringing (v3's top value, at 480 lines)
  const CRT_SHARPNESS = 0.3;         // how crisply those pixels meet (v3's default)
  const CRT_DEFAULT_FRAME_MS = 1000 / 30, CRT_TEXT_TICK_MS = 100;   // until the video's own frame rate is seen
  const CRT_MODE_LINES = 0, CRT_MODE_BLOOM = 1, CRT_MODE_FRAME = 3, CRT_MODE_MASK = 4;
  const crtClamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const CRT_TABS = [['presets', 'Presets'], ['basic', 'Basic'], ['advanced', 'Advanced']];
  // Basic tab's combo sliders: each is [saved name, label, label at 0, label at 100, sliders set at 0, sliders set at 100, sliders shifted by their travel over the whole slider, optional [label, bend settings] of a toggle that turns those Follow curve settings off], and sets and shifts those sliders.
  const CRT_COMBOS = [['crtScreenSize', 'Screen size', 'Small', 'Large', [['crtCurve', 40], ['crtCorner', 60], ['crtGlassThickness', 4], ['crtTint', 0]], [['crtCurve', 15], ['crtCorner', 10], ['crtGlassThickness', 1], ['crtTint', 40]], []],
    ['crtAmbientLight', 'Ambient lighting', 'Dark', 'Bright', [['crtAmbient', 0], ['crtGlare', 0], ['crtGlareHaze', 0], ['crtGlareSize', 30], ['crtFrameGlow', 60], ['crtShadowSharp', 0], ['crtShadowLength', 5]], [['crtAmbient', 15], ['crtGlare', 40], ['crtGlareHaze', 40], ['crtGlareSize', 50], ['crtFrameGlow', 15], ['crtShadowSharp', 60], ['crtShadowLength', 100]], [['crtDiffusion', 40], ['crtHalation', 20], ['crtTint', 20], ['crtBrightness', -20], ['crtSaturation', -40], ['crtDim', -20]]],
    ['crtScreenBrightness', 'Screen brightness', 'Dim', 'Bright', [], [], [['crtBrightness', 30], ['crtGamma', 10], ['crtDim', -30], ['crtBloom', 20], ['crtHalation', 10]]],
    ['crtTubeAge', 'Tube age', 'Fresh', 'Worn', [['crtBurnIn', 0], ['crtAfterglow', 0]], [['crtBurnIn', 60], ['crtAfterglow', 150]], [['crtHalation', 30], ['crtDiffusion', 20], ['crtFringe', 20]]],
    ['crtMoire', 'Moire reduction', 'Off', 'Max', [], [], [['crtScan', -50], ['crtMask', -50]], ['Decouple from curve', ['crtLineBend', 'crtMaskBend']]]];
  // Basic tab's toggles: [label, sliders set when on, sliders set when off]; a toggle reads as on while any of its sliders is above its off value.
  const CRT_TOGGLES = [['Dust and scratches', [['crtDust', 60], ['crtScratches', 50], ['crtScratchCount', 70]], [['crtDust', 0], ['crtScratches', 0], ['crtScratchCount', 50]]]];
  const CRT_PANEL_SLIDERS = CRT_SLIDERS.concat(CRT_SIGNAL_SLIDERS, CRT_GLASS_SLIDERS, CRT_CABINET_SLIDERS, CRT_LIGHTING_SLIDERS, CRT_PICTURE_SLIDERS);
  let crt = null;
  let crtPanel = null;
  let crtTab = 'presets';   // not saved: the popup opens on Presets
  let crtLayoutQueued = false;

