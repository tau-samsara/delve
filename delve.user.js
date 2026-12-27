// ==UserScript==
// @name         Delve
// @namespace    https://spelunkr.tv/
// @author       tau-samsara
// @version      1.0.18
// @description  Adds quality-of-life features to spelunkr.tv that are commonly requested in the official discord feature-requests channel. Unofficial: not affiliated with or endorsed by Spelunkr.
// @updateURL    https://raw.githubusercontent.com/tau-samsara/delve/main/delve.user.js
// @downloadURL  https://raw.githubusercontent.com/tau-samsara/delve/main/delve.user.js
// @match        https://spelunkr.tv/*
// @run-at       document-start
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_xmlhttpRequest
// @grant        GM_info
// @connect      data.spelunkr.tv
// @connect      raw.githubusercontent.com
// @connect      archive.org
// @require      https://cdn.jsdelivr.net/npm/mp4box@0.5.3/dist/mp4box.all.min.js#sha384-RyFQqcBUUqiEfdv75igp1ok8+h4+91qRkmfKJKyQZkPUoJql/dyMfnO5BRJAEMQd
// ==/UserScript==

// MIT License
//
// Copyright (c) 2026 tau-samsara
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.

(function boot() {
  'use strict';

  // <html> may not exist yet at document-start; wait for it.
  if (!document.documentElement) { setTimeout(boot, 5); return; }
  const root = document.documentElement;

  // ---------------------------------------------------------------------------
  // TV mode (?tv)
  // ---------------------------------------------------------------------------
  // Not supported yet: Delve stays out of the page entirely. Saved settings are not touched, so a normal page has them all.
  // The site decides TV mode once, at load, from the same test on the address.
  if (/[?&]tv(=|&|$)/.test(location.search) || root.classList.contains('tv')) {
    console.warn('[delve] ?tv mode; Delve is off');
    return;
  }

  // The Cable box guide reads /schedule in an unseen frame; Delve stays out of it.
  if (window !== window.top && /[?&]delve-schedule(&|$)/.test(location.search)) return;

  // ---------------------------------------------------------------------------
  // Settings
  // One object under the single GM key 'settings'. Fields not in DEFAULTS are dropped on save.
  // ---------------------------------------------------------------------------
  const STORAGE_KEY = 'settings';
  const SITE_FAVORITES_KEY = 'spelunkr-favourites';   // the site's own favorites list, in localStorage
  const SITE_SETTINGS_EVENT = 'spelunkr:this-tv';     // on this the site re-reads that list and syncs it to a signed-in account
  const LAYOUTS = ['default', 'wide', 'split', 'adaptive'];
  const SIDES = ['left', 'right'];
  const PALETTES = [['site', 'Blue (Default)'], ['teal', 'Teal'], ['pink', 'Pink'], ['dark', 'Graphite'], ['coastal', 'Coastal'], ['stormy-morning', 'Stormy Morning'], ['matinee', 'Matinee'], ['lichen', 'Lichen'], ['driftwood', 'Driftwood']];
  const SKINS = [['classic', 'Classic (Default)'], ['minimal', 'Minimalist']];
  const MODES = [['auto', 'Auto'], ['light', 'Light'], ['dark', 'Dark']];
  const DEFAULTS = {
    layout: 'default',   // guide arrangement
    splitSide: 'left',   // side the video takes in every layout
    palette: 'site',     // color palette, PALETTES
    skin: 'classic',     // look of the elements, SKINS
    mode: 'auto',        // light or dark variant of the palette, MODES
    drawerClosed: [],    // drawer groups folded shut, DRAWER_GROUPS keys
    favOnly: false,      // show only favorite channels
    hiddenChannels: [],  // channel ids hidden from the guide
    showHidden: false,   // the Hidden button: hidden channels are shown, dimmed
    sort: 'dial',        // 'dial' | 'name' | 'viewers' | 'favorites'
    volume: 0.5,         // remembered between page loads
    muted: true,         // remembered between page loads
    cableBoxBannerTime: 5,   // seconds, a cableBannerTimes() key
    cableBoxMiniGuideTime: 10,   // seconds, a cableMiniGuideTimes() key
    cableBoxPalette: 'topaz-blue',   // the Cable box's guide colors, a cableBoxPalettes() key
    cableBoxAspect: 'auto',   // the Cable box's screen shape, a cableBoxAspects() key
    cableBoxCellHeight: 'double',   // the Cable box guide's rows, a cableCellHeights() key
    cableBoxGroupMarathons: true,
    cableBoxShowBreaks: false,
    cableBoxSeriesTitles: false,
    cableBoxKeys: {},   // the Cable box's changed keys, see cableChangedKeys()
    cableBoxReminders: [],   // programs with a Cable box reminder, see cableValidReminders()
    cableBoxReminderTime: 1,   // minutes before the program, a cableReminderTimes() key
    cableBoxReminderPush: false,   // reminders also as browser notifications
    cableBoxComments: false,   // viewers' comments over the Cable box's picture
    cableBoxReactions: false,
    cableBoxMouse: false,   // the mouse controls the Cable box
    cableBoxMuted: false,
    cableBoxHideMouse: true,   // the Cable box hides a still mouse pointer
    cableBoxStartupChannel: '',   // the channel id the Cable box opens on, '' for the last one
    cableBoxChannelSort: 'number',   // the Cable box guide's order, a cableChannelSorts() key
    // Feature switches in the drawer; all off by default
    programInfo: false,   // click-for-info card and IMDb / Archive links
    favoritesOn: false,   // stars and Favorites button
    hideChannelsOn: false,   // hide button on every channel and the Hidden button
    sortOn: false,        // Sort drop-down
    theater: false,       // THEATER button on the player
    clock24: false,       // times shown as 13:00 instead of 1:00 PM
    watchers: false,      // total watcher count beside the nav bar clock and as a card on the home page
    pictureOn: false,     // brightness and contrast sliders for the video
    brightness: 100,      // percent, PICTURE_SLIDERS
    contrast: 100,        // percent, PICTURE_SLIDERS
    saturation: 100,      // percent, PICTURE_SLIDERS
    dim: 0,               // percent toward black, PICTURE_SLIDERS
    pictureZoom: 100,     // percent, PICTURE_SLIDERS
    pictureWidth: 100,    // percent, stretches the picture sideways only, PICTURE_SLIDERS
    pictureHeight: 100,   // percent, stretches the picture up and down only, PICTURE_SLIDERS
    alignX: 0,            // percent of the width the picture is moved right (overscan), PICTURE_SLIDERS
    alignY: 0,            // percent of the height the picture is moved down, PICTURE_SLIDERS
    pictureCrop: 'off',   // PICTURE_CROPS
    pictureCropFit: 'fill',   // PICTURE_CROP_FITS: the picture fills the crop box or fits inside it
    audioOn: false,       // AUDIO button: the audio settings below
    boost: 100,           // percent, BOOST_RANGE
    mono: false,          // play one channel, or both mixed, in both ears
    monoSource: 'mix',    // MONO_SOURCES
    syncMs: 0,            // audio earlier (-) or later (+) than the video, SYNC_RANGE
    night: false,         // night mode: loud sounds pulled down toward quiet ones
    hiss: 'off',          // hiss reduction, HISS_CHOICES
    level: false,         // loudness leveling: quiet channels lifted, loud ones trimmed
    levelTarget: -23,     // LUFS, LEVEL_RANGE
    bumpMatch: false,     // leveling brings bumps to the tape's loudness instead of the page's 10.5 dB gap
    stereoWidth: 100,     // percent, STEREO_WIDTH_RANGE: 0 mono, 100 as recorded
    pseudoStereo: false,  // a mono tape spread across both speakers
    hum: 0,               // Hz of the mains hum cut (50 or 60), 0 off, HUM_FREQUENCIES
    eqBass: 0,            // dB, EQ_BANDS and EQ_RANGE
    eqLow: 0,
    eqMid: 0,
    eqVoice: 0,
    eqTreble: 0,
    watermarkOn: false,   // WATERMARK button: the channel logo shown over a corner of the picture
    watermarkShow: false, // the popup's On / Off
    watermarkSize: 8,     // percent of the picture height, WATERMARK_SLIDERS
    watermarkOpacity: 10, // percent, WATERMARK_SLIDERS
    watermarkAcross: 0,   // percent of the picture width, away from the corner's side, WATERMARK_SLIDERS
    watermarkDown: 0,     // percent of the picture height, away from the corner's edge, WATERMARK_SLIDERS
    watermarkCorner: 'bottom-right',   // WATERMARK_CORNERS
    watermarkLogo: 'original',         // WATERMARK_LOGOS
    crtOn: false,         // TUBE button: CRT look with scanlines, mask, curvature, corners and vignette over the video
    crtScan: 80,          // percent, CRT_SLIDERS
    crtBeam: 46,          // percent, CRT_SLIDERS
    crtBloom: 0,          // percent, CRT_SLIDERS: bright areas swell into the lines around them
    crtFringe: 0,         // percent, CRT_SLIDERS: red and blue drift apart toward the edges (100% = 3 px at 480 lines)
    crtAfterglow: 0,      // milliseconds, CRT_SLIDERS: how long a bright spot takes to fade after the picture moves on
    crtBurnIn: 0,         // percent, CRT_SLIDERS: areas lit for a long time dim, building over about a minute; lost on reload
    crtMask: 50,          // percent, CRT_SLIDERS
    crtCurve: 15,         // percent, CRT_SLIDERS
    crtCorner: 33,        // percent, CRT_SLIDERS
    crtVignette: 30,      // percent, CRT_SLIDERS
    crtDiffusion: 0,      // percent, CRT_GLASS_SLIDERS: the glass effects
    crtHalation: 0,
    crtGlassThickness: 0, // percent of the picture's width, CRT_GLASS_SLIDERS
    crtTint: 0,
    crtTintColor: 'grey', // CRT_TINTS
    crtScratches: 0,
    crtScratchCount: 50,
    crtDust: 0,           // percent, CRT_GLASS_SLIDERS: specks and fibers on the glass
    crtSmudges: 0,        // percent, CRT_GLASS_SLIDERS: fingerprints and oily wipes, shown by the room's light
    crtCabinet: 'off',    // CRT_CABINET_CHOICES: the monitor cabinet around the picture
    crtBezel: 5,          // percent of the monitor's width, CRT_CABINET_SLIDERS
    crtFace: 35,
    crtSlopeRadius: 30,
    crtSlopeThickness: 100,
    crtFrameGlow: 0,
    crtGlowSpecular: 0,
    crtGlowRate: 15,      // fps
    crtAmbient: 0,        // percent, CRT_LIGHTING_SLIDERS: room light lifting the blacks
    crtLightAngle: 45,    // degrees: the way the light travels, 0 right, 90 down; 45 comes from the top left
    crtGlare: 0,          // percent: a pale wash on the glass, strongest toward the light
    crtGlareSize: 60,
    crtGlareHaze: 0,      // percent: the same wash, even all over
    crtShadowSharp: 50,   // percent: how crisp the bezel's shadow on the picture is
    crtShadowLength: 0,   // percent: how far the bezel's shadow is thrown; 0 is no shadow
    crtReflection: 0,     // percent: how strong the reflection of a room object in the glass is; 0 is none
    crtReflectionShape: 'window',   // CRT_REFLECTION_SHAPES
    crtReflectionFrom: 'light',     // CRT_REFLECTION_FROMS
    crtReflectionWidth: 40,         // percent: the same eight values as the shape's preset in CRT_REFLECTION_PRESETS
    crtReflectionHeight: 60,
    crtReflectionForeshortenX: 80,
    crtReflectionForeshortenY: 0,
    crtReflectionSharp: 60,
    crtReflectionX: -66,
    crtReflectionY: 1,
    crtBrightness: 100,   // Tube's own picture settings, same meaning and ranges as Picture's, except Brightness and Contrast start at 0 (CRT_PICTURE_SLIDERS)
    crtContrast: 100,
    crtGamma: 0,          // hundredths of v3's gamma, -50 to 50
    crtSaturation: 100,
    crtHue: 0,            // degrees, -45 to 45
    crtWhitePoint: 6500,  // kelvin, 4000 to 12000; 6500 is neutral
    crtDim: 0,
    crtZoom: 100,
    crtWidth: 100,
    crtHeight: 100,
    crtAlignX: 0,
    crtAlignY: 0,
    crtAspect: 'off',     // CRT_ASPECTS: the tube's shape; off follows the video
    crtDeflection: '90',  // CRT_DEFLECTIONS: how wide the beam sweeps; a wider angle bends the picture more
    crtMaskType: 'grille', // CRT_MASK_TYPES
    crtPhosphor: 'color', // CRT_PHOSPHORS: a single-color tube shows the picture in that color and has no mask
    crtScreenSize: 50,    // percent, the Basic tab's Screen size slider (0 small, 100 large); it sets the sliders in CRT_COMBOS
    crtAmbientLight: 50,  // percent, the Basic tab's Ambient lighting slider (0 dark, 100 bright; 50 neutral)
    crtTubeAge: 0,        // percent, the Basic tab's Tube age slider (0 fresh, 100 worn)
    crtMoire: 0,          // percent, the Basic tab's Moire reduction slider (0 off, 100 most)
    crtScreenBrightness: 50,   // percent, the Basic tab's Screen brightness slider (0 dim, 100 bright; 50 neutral)
    crtClosed: ['phosphor', 'signal', 'tuner', 'glass', 'cabinet', 'lighting', 'reflection', 'picture'],   // CRT_GROUPS: the groups of the TUBE panel that are folded shut
    crtLineBend: 'on',    // CRT_BEND_CHOICES: scanlines follow the screen's curve (off: they stay straight)
    crtMaskBend: 'on',    // the mask follows the curve
    crtSignal: 'rgb',     // CRT_SIGNALS: how clean the signal reaching the tube is; RGB is untouched
    crtGhost: 0,          // percent, CRT_SIGNAL_SLIDERS: a faint second image
    crtGhostOffset: 6,    // pixels to the right of the picture, CRT_SIGNAL_SLIDERS
    crtTuner: 'tv',      // CRT_TUNERS: snow between channels, or a VCR's blue screen, tracking noise and text
    crtFit: 'fill',       // PICTURE_CROP_FITS: the picture fills the tube or fits inside it
    crtPresetApply: 'both',   // CRT_PRESET_PARTS: what applying one of My presets sets: its screen look, its cabinet or both
    crtPresets: [],       // saved Tube looks: { name, values } with a value for every CRT_LOOK_KEYS entry
    volumePopup: false,   // volume slider popup on the guide's mute button
    autoSpelunkOn: false, // AUTO button beside SPELUNK: tunes a random channel on a timer
    autoSpelunkSeconds: 0,   // AUTO_SPELUNK_INTERVALS; 0 is off
    spelunkFavoritesOnly: false,   // in the AUTO popup: SPELUNK and the timer pick only starred channels
    tapesOn: false,       // tape stack: Check out tape on program cards, a TAPES tab, and a TAPES channel
  };
  const DRAWER_GROUPS = [['layout', 'Layout'], ['theme', 'Theme'], ['guide', 'Guide'], ['player', 'Player']];
  const FEATURES = [['programInfo', 'Program information', 'guide'], ['favoritesOn', 'Favorites', 'guide'], ['hideChannelsOn', 'Hide channels', 'guide'],['sortOn', 'Sort', 'guide'], ['clock24', '24-hour clock', 'guide'], ['watchers', 'Watcher count', 'guide'], ['tapesOn', 'Tape stack', 'guide'], ['theater', 'Theater mode', 'player'], ['pictureOn', 'Picture tweaks', 'player'], ['audioOn', 'Audio tweaks', 'player'], ['watermarkOn', 'Watermark', 'player'], ['crtOn', 'Tube', 'player'],['volumePopup', 'Volume slider', 'player'], ['autoSpelunkOn', 'Auto spelunk', 'player']];
  const AUTO_SPELUNK_INTERVALS = [[0, 'Off'], [15, '15 s'], [30, '30 s'], [60, '1 min'], [300, '5 min']];
  const WATERMARK_SLIDERS = [['watermarkSize', 'Size', { min: 4, max: 20, step: 1 }], ['watermarkOpacity', 'Opacity', { min: 1, max: 50, step: 1 }], ['watermarkAcross', 'In from the side', { min: 0, max: 50, step: 1 }], ['watermarkDown', 'In from the top/bottom', { min: 0, max: 50, step: 1 }]];
  const WATERMARK_CORNERS = [['top-left', '↖', 'Top left'], ['top-right', '↗', 'Top right'], ['bottom-left', '↙', 'Bottom left'], ['bottom-right', '↘', 'Bottom right']];
  const WATERMARK_LOGOS = [['original', 'Original'], ['contrast', 'B&W']];
  const CRT_RANGE = { min: 0, max: 100, step: 1 };
  const CRT_SLIDERS = [['crtScan', 'Scanlines', CRT_RANGE], ['crtBeam', 'Beam width', CRT_RANGE], ['crtBloom', 'Bloom', CRT_RANGE], ['crtFringe', 'Color fringing', CRT_RANGE], ['crtAfterglow', 'Afterglow', { min: 0, max: 500, step: 5, unit: ' ms' }], ['crtBurnIn', 'Burn-in', { min: 0, max: 100, step: 5 }], ['crtMask', 'Mask', CRT_RANGE], ['crtCurve', 'Curvature', CRT_RANGE], ['crtCorner', 'Corners', CRT_RANGE], ['crtVignette', 'Vignette', CRT_RANGE]];
  const BOOST_RANGE = { min: 50, max: 400, step: 5 };
  const SYNC_RANGE = { min: -500, max: 500, step: 10 };   // ms
  const SYNC_IDLE_MS = 1500;   // pause in slider input after which the stream is refetched
  const LEVEL_RANGE = { min: -30, max: -10, step: 1 };
  const MONO_SOURCES = [['left', 'Left'], ['mix', 'Mix'], ['right', 'Right']];
  const HISS_CHOICES = [['off', 'Off'], ['light', 'Light'], ['strong', 'Strong'], ['removed', 'Removed']];
  const HUM_FREQUENCIES = [50, 60];
  const STEREO_WIDTH_RANGE = { min: 0, max: 200, step: 10 };
  const EQ_BANDS = [   // key, label, Hz, filter type
    ['eqBass', 'Bass', 80, 'lowshelf'],
    ['eqLow', 'Low mids', 250, 'peaking'],
    ['eqMid', 'Mids', 1000, 'peaking'],
    ['eqVoice', 'Voice', 3000, 'peaking'],
    ['eqTreble', 'Treble', 8000, 'highshelf'],
  ];
  const EQ_RANGE = { min: -12, max: 12, step: 1 };   // dB
  const PICTURE_SLIDERS = [
    ['brightness', 'Brightness', { min: 50, max: 150, step: 5 }],
    ['contrast', 'Contrast', { min: 50, max: 150, step: 5 }],
    ['saturation', 'Saturation', { min: 0, max: 200, step: 5 }],
    ['dim', 'Dim', { min: 0, max: 90, step: 5 }],
    ['pictureZoom', 'Zoom', { min: 50, max: 150, step: 1 }],
    ['pictureWidth', 'Width', { min: 50, max: 150, step: 1 }],
    ['pictureHeight', 'Height', { min: 50, max: 150, step: 1 }],
    ['alignX', 'Left / right', { min: -25, max: 25, step: 1 }],
    ['alignY', 'Up / down', { min: -25, max: 25, step: 1 }],
  ];
  const PICTURE_CROP_FITS = [['fill', 'Fill'], ['fit', 'Fit']];
  const PICTURE_CROPS = [['off', 'Off', 0], ['4:3', '4:3', 4 / 3], ['16:9', '16:9', 16 / 9], ['21:9', '21:9', 21 / 9]];
  const CRT_MASK_TYPES = [['grille', 'Grille'], ['shadow', 'Shadow'], ['slot', 'Slot']];
  const CRT_PHOSPHORS = [['color', 'Color'], ['green', 'Green P1'], ['amber', 'Amber P3'], ['white', 'White P4']];
  const CRT_GLASS_SLIDERS =[['crtDiffusion', 'Diffusion', CRT_RANGE], ['crtHalation', 'Halation', CRT_RANGE], ['crtGlassThickness', 'Glass thickness', { min: 0, max: 5, step: 0.1 }], ['crtTint', 'Tint', CRT_RANGE], ['crtScratches', 'Scratches', CRT_RANGE], ['crtScratchCount', 'Scratch count', CRT_RANGE], ['crtDust', 'Dust', CRT_RANGE], ['crtSmudges', 'Smudges', CRT_RANGE]];
  const CRT_TINTS = [['grey', 'Smoked grey', '#7c7c7c'], ['green', 'Green', '#7fae8c'], ['bronze', 'Bronze', '#b38d5e'], ['blue', 'Blue', '#7b95bd']];
  const CRT_CABINET_CHOICES = [['off', 'Off'], ['on', 'On']];
  const CRT_CABINET_SLIDERS = [['crtBezel', 'Bezel', { min: 2, max: 15, step: 0.5 }], ['crtFace', 'Flat face', { min: 10, max: 90, step: 5 }], ['crtSlopeRadius', 'Corner radius', { min: 0, max: 100, step: 5 }], ['crtSlopeThickness', 'Top and bottom thickness', { min: 20, max: 100, step: 5 }], ['crtFrameGlow', 'Frame glow', { min: 0, max: 100, step: 5 }], ['crtGlowSpecular', 'Glow specularity', { min: 0, max: 100, step: 5 }], ['crtGlowRate', 'Glow update rate', { min: 5, max: 60, step: 5, unit: ' fps' }]];
  const CRT_LIGHTING_SLIDERS = [['crtAmbient', 'Ambient', { min: 0, max: 30, step: 1 }], ['crtLightAngle', 'Light direction', { min: 0, max: 360, step: 5, unit: '°' }], ['crtGlare', 'Veiling glare (directional)', { min: 0, max: 100, step: 5 }], ['crtGlareSize', 'Directional size', { min: 20, max: 100, step: 5 }], ['crtGlareHaze', 'Veiling glare (even)', { min: 0, max: 100, step: 5 }], ['crtShadowSharp', 'Shadow sharpness', { min: 0, max: 100, step: 5 }], ['crtShadowLength', 'Shadow length', { min: 0, max: 300, step: 5 }],
    ['crtReflection', 'Reflection', CRT_RANGE], ['crtReflectionWidth', 'Width scale', { min: 40, max: 200, step: 5 }], ['crtReflectionHeight', 'Height scale', { min: 40, max: 200, step: 5 }],
    ['crtReflectionForeshortenX', 'Foreshortening X', { min: -100, max: 100, step: 5 }], ['crtReflectionForeshortenY', 'Foreshortening Y', { min: -100, max: 100, step: 5 }], ['crtReflectionSharp', 'Edge sharpness', CRT_RANGE],
    ['crtReflectionX', 'Horizontal position', { min: -70, max: 30, step: 1 }], ['crtReflectionY', 'Vertical position', { min: -10, max: 90, step: 1 }]];
  const CRT_REFLECTION_SHAPES = [['window', 'Window'], ['lamp', 'Lamp'], ['ceiling', 'Ceiling'], ['bar', 'Bar'], ['hotel', 'Hotel'], ['bigwindow', 'Big window'], ['twowindows', 'Two windows'], ['sunbeams', 'Sunbeams'], ['fireplace', 'Fireplace']];
  const CRT_REFLECTION_FROMS = [['light', 'Opposite the shadow'], ['ur', 'Upper right'], ['ul', 'Upper left'], ['lr', 'Lower right'], ['ll', 'Lower left']];
  const CRT_GROUPS = [['scanlines', 'Scanlines'], ['phosphor', 'Phosphor'], ['mask', 'Mask'], ['screen', 'Screen'], ['signal', 'Signal'], ['tuner', 'Tuner'], ['glass', 'Glass'], ['cabinet', 'Cabinet'], ['lighting', 'Lighting'], ['reflection', 'Reflection'], ['picture', 'Picture']];
  const CRT_BEND_CHOICES = [['on', 'On'], ['off', 'Off']];
  const CRT_DEFLECTIONS = [['70', '70°'], ['90', '90°'], ['110', '110°']];
  const CRT_TUNERS = [['tv', 'TV'], ['vcr', 'VCR']];
  const CRT_SIGNAL_SLIDERS = [['crtGhost', 'Ghost strength', { min: 0, max: 50, step: 1 }], ['crtGhostOffset', 'Ghost offset', { min: 1, max: 20, step: 1, unit: ' px' }]];
  const CRT_SIGNALS = [['rgb', 'RGB'], ['svideo', 'S-Video'], ['composite', 'Composite'], ['rf', 'RF']];
  const CRT_ASPECTS = [['off', 'Off', 0], ['4:3', '4:3', 4 / 3], ['5:4', '5:4', 5 / 4], ['16:9', '16:9', 16 / 9]];
  // Tube's picture settings: the saved name of each part of the look.
  const CRT_PICTURE_KEYS = { brightness: 'crtBrightness', contrast: 'crtContrast', gamma: 'crtGamma', saturation: 'crtSaturation', hue: 'crtHue', whitePoint: 'crtWhitePoint', dim: 'crtDim', zoom: 'crtZoom', width: 'crtWidth', height: 'crtHeight', alignX: 'crtAlignX', alignY: 'crtAlignY' };
  const CRT_PICTURE_SLIDERS = ['crtBrightness', 'crtContrast', 'crtSaturation', 'crtDim', 'crtZoom', 'crtWidth', 'crtHeight', 'crtAlignX', 'crtAlignY'].map((key, index) => [key, ...PICTURE_SLIDERS[index].slice(1)]);
  for (const slider of CRT_PICTURE_SLIDERS.slice(0, 2)) slider[2] = { ...slider[2], min: 0 };   // Tube's Brightness and Contrast start at 0
  CRT_PICTURE_SLIDERS.splice(2, 0, ['crtGamma', 'Gamma', { min: -50, max: 50, step: 5 }]);   // Tube only; v3's -0.5 to 0.5 in hundredths
  const CRT_NEUTRAL_WHITE_POINT = 6500;
  CRT_PICTURE_SLIDERS.splice(4, 0, ['crtHue', 'Tint', { min: -45, max: 45, step: 1, unit: '°' }]);   // Tube only: rotates the colors toward green or magenta (crtTint is the glass's)
  CRT_PICTURE_SLIDERS.splice(5, 0, ['crtWhitePoint', 'White point', { min: 4000, max: 12000, step: 100, unit: ' K' }]);   // Tube only, after Saturation
  // The saved values that make up a Tube look: everything but the on switch, the folded groups and the presets themselves.
  const CRT_LOOK_KEYS = Object.keys(DEFAULTS).filter(key => key.startsWith('crt') && !['crtOn', 'crtScreenSize', 'crtAmbientLight', 'crtTubeAge', 'crtMoire', 'crtScreenBrightness', 'crtClosed', 'crtPresets', 'crtPresetApply'].includes(key));
  const CRT_PRESET_PARTS = [['both', 'Both'], ['cabinet', 'Cabinet'], ['screen', 'Screen']];
  const CRT_PRESET_NAME_MAX = 30;
  const CRT_LOOK_CHOICES = { crtTintColor: CRT_TINTS, crtCabinet: CRT_CABINET_CHOICES, crtAspect: CRT_ASPECTS, crtFit: PICTURE_CROP_FITS, crtMaskType: CRT_MASK_TYPES, crtPhosphor: CRT_PHOSPHORS, crtLineBend: CRT_BEND_CHOICES, crtMaskBend: CRT_BEND_CHOICES, crtDeflection: CRT_DEFLECTIONS, crtTuner: CRT_TUNERS, crtSignal: CRT_SIGNALS, crtReflectionShape: CRT_REFLECTION_SHAPES, crtReflectionFrom: CRT_REFLECTION_FROMS };
  // A saved look with every value checked; anything missing or invalid takes its default.
  function cleanCrtLook(values) {
    const ranges = CRT_SLIDERS.concat(CRT_SIGNAL_SLIDERS, CRT_GLASS_SLIDERS, CRT_CABINET_SLIDERS, CRT_LIGHTING_SLIDERS, CRT_PICTURE_SLIDERS);
    const look = {};
    CRT_LOOK_KEYS.forEach(key => {
      const value = values[key];
      const choices = CRT_LOOK_CHOICES[key];
      const range = (ranges.find(([rangeKey]) => rangeKey === key) || [])[2];
      const valid = choices ? choices.some(([choice]) => choice === value) : Number.isFinite(value) && value >= range.min && value <= range.max;
      look[key] = valid ? value : DEFAULTS[key];
    });
    return look;
  }
  function cleanCrtPresets(list) {
    const seen = new Set();
    return list.filter(preset => preset && typeof preset === 'object' && typeof preset.name === 'string' && preset.values && typeof preset.values === 'object')
      .map(preset => ({ name: preset.name.trim().slice(0, CRT_PRESET_NAME_MAX), values: cleanCrtLook(preset.values) }))
      .filter(preset => preset.name && !seen.has(preset.name) && seen.add(preset.name));
  }
  const SORTS = { dial: 'Channel #', name: 'Name', viewers: 'Most watched', favorites: 'Favorites first' };

  function load() {
    const out = Object.assign({}, DEFAULTS);
    let resave = false;   // an old field was carried elsewhere: save once without it
    try {
      const raw = GM_getValue(STORAGE_KEY, null);
      const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (parsed && typeof parsed === 'object') {
        if (LAYOUTS.indexOf(parsed.layout) !== -1) out.layout = parsed.layout;
        if (SIDES.indexOf(parsed.splitSide) !== -1) out.splitSide = parsed.splitSide;
        if (parsed.palette === 'gruvbox') parsed.palette = 'driftwood';   // Driftwood was first called Gruvbox
        if (PALETTES.some(([key]) => key === parsed.palette)) out.palette = parsed.palette;
        else if (parsed.tealOn === true) out.palette = 'teal';   // 'tealOn' was the first form of the Teal palette
        if (SKINS.some(([key]) => key === parsed.skin)) out.skin = parsed.skin;
        if (MODES.some(([key]) => key === parsed.mode)) out.mode = parsed.mode;
        if (Array.isArray(parsed.drawerClosed)) out.drawerClosed = DRAWER_GROUPS.map(g => g[0]).filter(key => parsed.drawerClosed.includes(key));
        if (Array.isArray(parsed.favorites)) {   // Delve's own list, before favorites moved to the site's list
          addSiteFavorites(parsed.favorites.filter(x => typeof x === 'string'));
          resave = true;
        }
        if (typeof parsed.favOnly === 'boolean') out.favOnly = parsed.favOnly;
        if (cableBoxPalettes().some(palette => palette.key === parsed.cableBoxPalette)) out.cableBoxPalette = parsed.cableBoxPalette;
        if (cableBoxAspects().some(aspect => aspect.key === parsed.cableBoxAspect)) out.cableBoxAspect = parsed.cableBoxAspect;
        if (cableCellHeights().some(height => height.key === parsed.cableBoxCellHeight)) out.cableBoxCellHeight = parsed.cableBoxCellHeight;
        if (typeof parsed.cableBoxGroupMarathons === 'boolean') out.cableBoxGroupMarathons = parsed.cableBoxGroupMarathons;
        if (typeof parsed.cableBoxShowBreaks === 'boolean') out.cableBoxShowBreaks = parsed.cableBoxShowBreaks;
        if (typeof parsed.cableBoxSeriesTitles === 'boolean') out.cableBoxSeriesTitles = parsed.cableBoxSeriesTitles;
        if (cableChannelSorts().some(sort => sort.key === parsed.cableBoxChannelSort)) out.cableBoxChannelSort = parsed.cableBoxChannelSort;
        out.cableBoxReminders = cableValidReminders(parsed.cableBoxReminders);
        if (cableReminderTimes().some(time => time.key === parsed.cableBoxReminderTime)) out.cableBoxReminderTime = parsed.cableBoxReminderTime;
        if (cableBannerTimes().some(time => time.key === parsed.cableBoxBannerTime)) out.cableBoxBannerTime = parsed.cableBoxBannerTime;
        if (cableMiniGuideTimes().some(time => time.key === parsed.cableBoxMiniGuideTime)) out.cableBoxMiniGuideTime = parsed.cableBoxMiniGuideTime;
        if (typeof parsed.cableBoxReminderPush === 'boolean') out.cableBoxReminderPush = parsed.cableBoxReminderPush;
        if (typeof parsed.cableBoxComments === 'boolean') out.cableBoxComments = parsed.cableBoxComments;
        if (typeof parsed.cableBoxReactions === 'boolean') out.cableBoxReactions = parsed.cableBoxReactions;
        if (typeof parsed.cableBoxMouse === 'boolean') out.cableBoxMouse = parsed.cableBoxMouse;
        if (typeof parsed.cableBoxMuted === 'boolean') out.cableBoxMuted = parsed.cableBoxMuted;
        if (typeof parsed.cableBoxHideMouse === 'boolean') out.cableBoxHideMouse = parsed.cableBoxHideMouse;
        if (typeof parsed.cableBoxStartupChannel === 'string') out.cableBoxStartupChannel = parsed.cableBoxStartupChannel;
        out.cableBoxKeys = cableChangedKeys(parsed.cableBoxKeys);
        if (Array.isArray(parsed.hiddenChannels)) out.hiddenChannels = parsed.hiddenChannels.filter(x => typeof x === 'string');
        if (typeof parsed.showHidden === 'boolean') out.showHidden = parsed.showHidden;
        if (typeof parsed.volume === 'number' && parsed.volume >= 0 && parsed.volume <= 1) out.volume = parsed.volume;
        if (typeof parsed.muted === 'boolean') out.muted = parsed.muted;
        FEATURES.forEach(f => { if (typeof parsed[f[0]] === 'boolean') out[f[0]] = parsed[f[0]]; });
        if (out.pictureOn && out.crtOn) out.crtOn = false;   // never both: Picture tweaks and Tube
        PICTURE_SLIDERS.forEach(([key, , range]) => {
          const v = parsed[key];
          if (Number.isFinite(v) && v >= range.min && v <= range.max) out[key] = v;
        });
        if (PICTURE_CROPS.some(([key]) => key === parsed.pictureCrop)) out.pictureCrop = parsed.pictureCrop;
        if (PICTURE_CROP_FITS.some(([key]) => key === parsed.pictureCropFit)) out.pictureCropFit = parsed.pictureCropFit;
        if (Number.isFinite(parsed.boost) && parsed.boost >= BOOST_RANGE.min && parsed.boost <= BOOST_RANGE.max) out.boost = parsed.boost;
        if (Number.isInteger(parsed.syncMs) && parsed.syncMs >= SYNC_RANGE.min && parsed.syncMs <= SYNC_RANGE.max) out.syncMs = parsed.syncMs;
        else if (Number.isInteger(parsed.syncMs) && Math.abs(parsed.syncMs) <= 1000) out.syncMs = Math.min(SYNC_RANGE.max, Math.max(SYNC_RANGE.min, parsed.syncMs));   // the range was -1000 to 1000 ms
        if (typeof parsed.night === 'boolean') out.night = parsed.night;
        if (typeof parsed.hiss === 'boolean') out.hiss = parsed.hiss ? 'light' : 'off';   // older versions saved on or off
        if (HISS_CHOICES.some(([key]) => key === parsed.hiss)) out.hiss = parsed.hiss;
        if (typeof parsed.level === 'boolean') out.level = parsed.level;
        if (Number.isInteger(parsed.levelTarget) && parsed.levelTarget >= LEVEL_RANGE.min && parsed.levelTarget <= LEVEL_RANGE.max) out.levelTarget = parsed.levelTarget;
        if (typeof parsed.bumpMatch === 'boolean') out.bumpMatch = parsed.bumpMatch;
        if (HUM_FREQUENCIES.includes(parsed.hum)) out.hum = parsed.hum;
        if (Number.isInteger(parsed.stereoWidth) && parsed.stereoWidth >= STEREO_WIDTH_RANGE.min && parsed.stereoWidth <= STEREO_WIDTH_RANGE.max) out.stereoWidth = parsed.stereoWidth;
        if (typeof parsed.pseudoStereo === 'boolean') out.pseudoStereo = parsed.pseudoStereo;
        EQ_BANDS.forEach(([key]) => {
          const v = parsed[key];
          if (Number.isInteger(v) && v >= EQ_RANGE.min && v <= EQ_RANGE.max) out[key] = v;
        });
        if (typeof parsed.mono === 'boolean') out.mono = parsed.mono;
        if (MONO_SOURCES.some(([key]) => key === parsed.monoSource)) out.monoSource = parsed.monoSource;
        // Hide options was removed: the site's own REACTIONS and COMMENTS ticks take over the saved choice
        if (parsed.hideOn === true) hideOnSite(parsed.hideMode);
        if ('hideOn' in parsed || 'hideMode' in parsed) resave = true;
        if (typeof parsed.spelunkFavoritesOnly === 'boolean') out.spelunkFavoritesOnly = parsed.spelunkFavoritesOnly;
        if (AUTO_SPELUNK_INTERVALS.some(([seconds]) => seconds === parsed.autoSpelunkSeconds)) out.autoSpelunkSeconds = parsed.autoSpelunkSeconds;
        if (typeof parsed.watermarkShow === 'boolean') out.watermarkShow = parsed.watermarkShow;
        // 0.34.0 and 0.34.1 allowed 10-100; a saved value above the maximum becomes the maximum
        if (Number.isInteger(parsed.watermarkOpacity) && parsed.watermarkOpacity > 50 && parsed.watermarkOpacity <= 100) parsed.watermarkOpacity = 50;
        WATERMARK_SLIDERS.forEach(([key, , range]) => {
          if (Number.isInteger(parsed[key]) && parsed[key] >= range.min && parsed[key] <= range.max) out[key] = parsed[key];
        });
        if (CRT_TINTS.some(([key]) => key === parsed.crtTintColor)) out.crtTintColor = parsed.crtTintColor;
        CRT_GLASS_SLIDERS.forEach(([key, , range]) => {
          if (Number.isFinite(parsed[key]) && parsed[key] >= range.min && parsed[key] <= range.max) out[key] = parsed[key];
        });
        if (CRT_CABINET_CHOICES.some(([key]) => key === parsed.crtCabinet)) out.crtCabinet = parsed.crtCabinet;
        CRT_CABINET_SLIDERS.forEach(([key, , range]) => {
          if (Number.isFinite(parsed[key]) && parsed[key] >= range.min && parsed[key] <= range.max) out[key] = parsed[key];
        });
        if (CRT_REFLECTION_SHAPES.some(([key]) => key === parsed.crtReflectionShape)) out.crtReflectionShape = parsed.crtReflectionShape;
        if (CRT_REFLECTION_FROMS.some(([key]) => key === parsed.crtReflectionFrom)) out.crtReflectionFrom = parsed.crtReflectionFrom;
        CRT_LIGHTING_SLIDERS.forEach(([key, , range]) => {
          if (Number.isFinite(parsed[key]) && parsed[key] >= range.min && parsed[key] <= range.max) out[key] = parsed[key];
        });
        CRT_SLIDERS.forEach(([key, , range]) => {
          if (Number.isInteger(parsed[key]) && parsed[key] >= range.min && parsed[key] <= range.max) out[key] = parsed[key];
        });
        CRT_SIGNAL_SLIDERS.forEach(([key, , range]) => {
          if (Number.isInteger(parsed[key]) && parsed[key] >= range.min && parsed[key] <= range.max) out[key] = parsed[key];
        });
        CRT_PICTURE_SLIDERS.forEach(([key, , range]) => {
          if (Number.isFinite(parsed[key]) && parsed[key] >= range.min && parsed[key] <= range.max) out[key] = parsed[key];
        });
        if (CRT_ASPECTS.some(([key]) => key === parsed.crtAspect)) out.crtAspect = parsed.crtAspect;
        else if (parsed.crtAspect === '21:9') out.crtAspect = '16:9';   // 21:9 was replaced by 5:4
        if (PICTURE_CROP_FITS.some(([key]) => key === parsed.crtFit)) out.crtFit = parsed.crtFit;
        if (CRT_MASK_TYPES.some(([key]) => key === parsed.crtMaskType)) out.crtMaskType = parsed.crtMaskType;
        if (CRT_PHOSPHORS.some(([key]) => key === parsed.crtPhosphor)) out.crtPhosphor = parsed.crtPhosphor;
        if (Number.isInteger(parsed.crtAmbientLight) && parsed.crtAmbientLight >= 0 && parsed.crtAmbientLight <= 100) out.crtAmbientLight = parsed.crtAmbientLight;
        if (Number.isInteger(parsed.crtTubeAge) && parsed.crtTubeAge >= 0 && parsed.crtTubeAge <= 100) out.crtTubeAge = parsed.crtTubeAge;
        if (Number.isInteger(parsed.crtMoire) && parsed.crtMoire >= 0 && parsed.crtMoire <= 100) out.crtMoire = parsed.crtMoire;
        if (Number.isInteger(parsed.crtScreenBrightness) && parsed.crtScreenBrightness >= 0 && parsed.crtScreenBrightness <= 100) out.crtScreenBrightness = parsed.crtScreenBrightness;
        if (Number.isInteger(parsed.crtScreenSize) && parsed.crtScreenSize >= 0 && parsed.crtScreenSize <= 100) out.crtScreenSize = parsed.crtScreenSize;
        if (Array.isArray(parsed.crtClosed)) out.crtClosed = CRT_GROUPS.map(g => g[0]).filter(key => parsed.crtClosed.includes(key));
        if (CRT_BEND_CHOICES.some(([key]) => key === parsed.crtLineBend)) out.crtLineBend = parsed.crtLineBend;
        if (CRT_BEND_CHOICES.some(([key]) => key === parsed.crtMaskBend)) out.crtMaskBend = parsed.crtMaskBend;
        if (CRT_DEFLECTIONS.some(([key]) => key === parsed.crtDeflection)) out.crtDeflection = parsed.crtDeflection;
        if (CRT_TUNERS.some(([key]) => key === parsed.crtTuner)) out.crtTuner = parsed.crtTuner;
        if (CRT_SIGNALS.some(([key]) => key === parsed.crtSignal)) out.crtSignal = parsed.crtSignal;
        if (CRT_PRESET_PARTS.some(([key]) => key === parsed.crtPresetApply)) out.crtPresetApply = parsed.crtPresetApply;
        if (Array.isArray(parsed.crtPresets)) out.crtPresets = cleanCrtPresets(parsed.crtPresets);
        if (WATERMARK_CORNERS.some(([key]) => key === parsed.watermarkCorner)) out.watermarkCorner = parsed.watermarkCorner;
        if (WATERMARK_LOGOS.some(([key]) => key === parsed.watermarkLogo)) out.watermarkLogo = parsed.watermarkLogo;
        if (Object.prototype.hasOwnProperty.call(SORTS, parsed.sort)) out.sort = parsed.sort;
      }
    } catch (e) { /* use defaults */ }
    if (resave) save(out);   // so a later change on the site is not overwritten by the old value
    return out;
  }

  // The site keeps what its Settings key hides in two localStorage keys, read when the player starts.
  function hideOnSite(mode) {
    const parts = { both: 'reactions,comments', comments: 'comments', reactions: 'reactions' }[mode];
    if (!parts) return;
    try {
      localStorage.setItem('spelunkr-hide-parts', parts);
      localStorage.setItem('spelunkr-popup-comments', mode === 'both' ? 'off' : 'on');
    } catch (e) { console.warn('[delve] could not carry the Hide choice to the site', e); }
  }

  function save(s) {
    try { GM_setValue(STORAGE_KEY, s); }
    catch (e) { console.warn('[delve] could not save settings', e); }
  }

  let settings = load();
  function setSettings(patch) {
    // Picture tweaks and Tube cannot both be on: the one switched on turns the other off
    if (patch.crtOn) patch = Object.assign({}, patch, { pictureOn: false });
    else if (patch.pictureOn) patch = Object.assign({}, patch, { crtOn: false });
    settings = Object.assign({}, settings, patch);
    save(settings);
    applyLayout();
    applyPicture();
    applyAudio();
    applyWatermark();
    applyCrt();
    applyPalette();
    applySkin();
    syncDrawer();
  }
  // ---------------------------------------------------------------------------
  // Audio: volume boost. The streams come from archive.org without CORS headers, so Web Audio would play silence from them.
  // With the feature on, each stream is fetched through GM_xmlhttpRequest, cut into fragments by MP4Box and fed to the
  // video through MediaSource (a blob: source Web Audio may read). A video's Web Audio source can't be undone, so once the
  // first stream has been swapped every later one is too, until the page reloads.
  // ---------------------------------------------------------------------------
  const AUDIO_CSS = `
.delve-audio-panel[hidden] { display: none; }
.delve-audio-ctl .delve-audio-panel { width: 300px; max-width: calc(100vw - 40px); left: 0; right: auto; transform: none; }
@media (max-width: 480px) { :root .delve-audio-ctl .delve-audio-panel { position: fixed; left: 50%; right: auto; top: 50%; bottom: auto; transform: translate(-50%, -50%); max-height: calc(100vh - 40px); overflow-y: auto; } }
.delve-audio-panel .delve-seg { gap: 4px; }
:root .delve-audio-panel .delve-seg button { padding-left: 2px; padding-right: 2px; letter-spacing: 0; font-size: 16px; }
.delve-audio-panel .cc-panel-head { display: flex; justify-content: space-between; text-align: left; }
:root .delve-audio-panel .delve-slider.player-volume-slider { display: block; flex: none; width: 100%; max-width: none; margin: 6px 0 0; box-sizing: border-box; }
.delve-audio-panel [data-audio-section] > .cc-panel-head:not(:first-child) { margin-top: 12px; }
.delve-audio-panel .delve-eq-bands { display: flex; justify-content: space-between; gap: 4px; margin-top: 10px; }
.delve-audio-panel .delve-eq-band { display: flex; flex: 1; flex-direction: column; align-items: center; gap: 6px; }
.delve-audio-panel .delve-eq-track { position: relative; width: 24px; height: 120px; }
:root .delve-audio-panel .delve-eq-track .delve-slider.player-volume-slider { position: absolute; left: 50%; top: 50%; width: 120px; margin: 0; transform: translate(-50%, -50%) rotate(-90deg); }
.delve-audio-panel .delve-eq-name { text-align: center; line-height: 1.2; white-space: nowrap; }
.delve-audio-panel .delve-eq-name small { display: block; font-size: 9px; opacity: .7; }
.delve-audio-panel .cc-panel-head + .delve-seg { margin-top: 4px; }
.delve-audio-panel .delve-audio-tabs { margin: 0 0 8px; }
.delve-audio-panel .delve-audio-tabs button { flex: 1; }
.delve-audio-panel .popup-toggle-btn:disabled { opacity: .5; cursor: default; }
.delve-audio-panel .delve-group-head { margin: 12px 0 6px; font-size: 12px; }
.delve-audio-panel .delve-eq-preset-name { margin-left: auto; padding-right: 6px; color: var(--text, #fff); letter-spacing: 0; text-transform: none; }
`;
  const STREAM_CHUNK_BYTES = 2 * 1024 * 1024;
  const STREAM_BUFFER_AHEAD_SEC = 60;
  const STREAM_RETRIES = 2;            // failed range requests retried before the site's own stream takes over
  const STREAM_RETRY_DELAY_MS = 800;
  const STREAM_TIMEOUT_MS = 20000;
  const STREAM_SWAP_RETRIES = 3, STREAM_SWAP_RETRY_DELAY_MS = 3000;   // whole swap tried again after the requests kept failing, once the audio graph exists
  const STREAM_FULL_RETRY_MS = 1000;   // wait before appending again to a full buffer
  let audioGraph = null;          // { context, gain }
  let audioStreamUrl = '';        // the archive.org URL being fed through MediaSource, '' when none
  let audioSkippedUrl = '';       // a stream that failed to swap; the site's own playback is restored for it
  let swapRetries = { url: '', count: 0 };
  let stopAudioStream = () => {};
  let resyncAudioStream = () => {};   // re-applies the audio sync setting to the running stream
  let isAudioStreamBusy = () => true;   // false once enough of the running stream is loaded ahead
  const tapeIndexes = new Map();   // archiveFileKey() -> what has been read of its index, see newTapeIndex(): the running tape's and those read ahead
  const indexPreload = { timer: 0, request: null, urls: [], askedFor: '', askedAt: 0, failedAt: new Map(), warned: false };
  const audioWatchedVideos = new WeakSet();
  let changeAudioSettings = patch => setSettings(patch);   // the Cable box has its own
  let cableAudioChanged = () => {};   // the Cable box's Audio Setup page, in place of the AUDIO panel

  const HISS_SHELF_HZ = 6000, HISS_CUT_DB = -6;   // Light
  const HISS_CUTOFF_HZ = 4800, HISS_CUTOFF_Q_DB = [-5.85, -4.42, -0.91, 8.17];   // Strong: four filters making one steep (48 dB per octave) cut

  function ensureAudioGraph(video) {
    if (audioGraph) return;
    const context = new AudioContext();
    const gain = context.createGain();
    const monoBus = context.createGain();   // one channel in, played in both ears
    monoBus.channelCount = 1; monoBus.channelCountMode = 'explicit';
    monoBus.connect(gain);
    // Leveling: the boost's output goes through levelGain, a limiter and a fade-in; a loudness meter listens to the source.
    const levelGain = context.createGain(), fade = context.createGain();
    const limiter = context.createDynamicsCompressor();
    limiter.threshold.value = -2; limiter.knee.value = 0; limiter.ratio.value = 20; limiter.attack.value = 0.003; limiter.release.value = 0.12;
    levelGain.connect(limiter); limiter.connect(fade); fade.connect(context.destination);
    // Night mode: a compressor that pulls loud sounds down (the browser adds its own makeup gain).
    const nightCompressor = context.createDynamicsCompressor();
    nightCompressor.threshold.value = -30; nightCompressor.knee.value = 20; nightCompressor.ratio.value = 6;
    nightCompressor.attack.value = 0.01; nightCompressor.release.value = 0.25;
    const hiss = createHissStage(context);
    const equalizer = createEqualizer(context);
    gain.connect(equalizer[0]); equalizer[equalizer.length - 1].connect(hiss.input);
    const stereo = createStereoStage(context);
    hiss.output.connect(stereo.input); stereo.output.connect(context.destination);
    const humFilter = createHumFilter(context, equalizer[0]);   // switched in between the boost and the equalizer
    const humMeter = createHumMeter(context);
    gain.connect(humMeter);
    const weightHighpass = context.createBiquadFilter(), weightShelf = context.createBiquadFilter();   // K-weighting for LUFS
    weightHighpass.type = 'highpass'; weightHighpass.frequency.value = 38.13; weightHighpass.Q.value = -6;
    weightShelf.type = 'highshelf'; weightShelf.frequency.value = 1681.97; weightShelf.gain.value = 4;
    const meterSplitter = context.createChannelSplitter(2), meterLeft = context.createAnalyser(), meterRight = context.createAnalyser();
    [meterLeft, meterRight].forEach(meter => { meter.fftSize = 4096; meter.smoothingTimeConstant = 0; });
    weightHighpass.connect(weightShelf); weightShelf.connect(meterSplitter);
    meterSplitter.connect(meterLeft, 0); meterSplitter.connect(meterRight, 1);
    const resume = () => { if (context.state === 'suspended') context.resume(); };
    ['pointerdown', 'keydown'].forEach(type => document.addEventListener(type, resume, true));
    video.addEventListener('play', resume);
    audioGraph = {
      context, video, gain, humFilter, humMeter, humOn: false, equalizer, hiss, stereo, monoBus, levelGain, fade, nightCompressor, weightHighpass, meterLeft, meterRight,
      meterBufferLeft: new Float32Array(4096), meterBufferRight: new Float32Array(4096),
      source: context.createMediaElementSource(video), splitter: context.createChannelSplitter(2), route: '', leveling: false, night: false,
    };
    setInterval(() => { levelTick(); detectTick(); humTick(); hissTick(); }, LEVEL_TICK_MS);
    applyAudio();
    routeBumpAudioElements();
  }

  // The video's source and the routed bump sources all feed the same chain.
  function connectAudioSource(source, route) {
    const graph = audioGraph;
    source.connect(graph.weightHighpass);
    if (route === 'stereo') source.connect(graph.gain);
    else if (route === 'mix') source.connect(graph.monoBus);
    else source.connect(graph.splitter);
  }

  function routeAudio() {
    const graph = audioGraph;
    const route = settings.audioOn && settings.mono ? settings.monoSource : 'stereo';
    if (route === graph.route) return;
    graph.route = route;
    graph.splitter.disconnect();
    [graph.source, ...routedBumps.values()].forEach(source => { source.disconnect(); connectAudioSource(source, route); });
    if (route === 'left' || route === 'right') graph.splitter.connect(graph.monoBus, route === 'left' ? 0 : 1);
  }

  // Boost gain -> hum notches (if on) -> equalizer -> hiss reduction -> stereo width -> night compressor (if on) -> leveling (if on) -> output.
  function routeOutput() {
    const graph = audioGraph;
    applyHiss();
    applyHumFilter();
    applyEqualizer();
    applyStereo();
    const leveling = settings.audioOn && settings.level, night = settings.audioOn && settings.night;
    if (leveling === graph.leveling && night === graph.night) return;
    const levelingChanged = leveling !== graph.leveling;
    graph.leveling = leveling; graph.night = night;
    graph.stereo.output.disconnect(); graph.nightCompressor.disconnect();
    const next = leveling ? graph.levelGain : graph.context.destination;
    if (night) { graph.stereo.output.connect(graph.nightCompressor); graph.nightCompressor.connect(next); }
    else graph.stereo.output.connect(next);
    if (levelingChanged) resetLeveler();
  }

  function applyAudio() {
    syncAudioPanel();
    resyncOnAudioSwitch();
    if (!audioGraph) return;
    const factor = settings.audioOn ? settings.boost / 100 : 1;
    audioGraph.gain.gain.setTargetAtTime(factor, audioGraph.context.currentTime, 0.01);
    routeAudio();
    routeOutput();
  }

  // Loudness leveling, from the user's stream-swap script: measures the short-term loudness (LUFS) of the source and moves
  // levelGain toward the target, cutting fast and lifting slowly. Quiet passages hold the gain.
  const LEVEL_TICK_MS = 100, LEVEL_SHORT_TICKS = 30, LEVEL_SHORT_MIN_TICKS = 10, LEVEL_MOMENTARY_TICKS = 4;
  const LEVEL_GATE_LUFS = -70, LEVEL_HOLD_LUFS = -45, LEVEL_BOOST_MAX_DB = 15, LEVEL_CUT_MAX_DB = -12;
  const LEVEL_TAU_CUT = 0.8, LEVEL_TAU_LIFT = 4, LEVEL_TAU_SETTLE = 1, LEVEL_SETTLE_MS = 6000, LEVEL_MIN_VOLUME = 0.02, LEVEL_FADE_SEC = 1;
  const LUFS_OFFSET = -0.43;
  const lufsToPower = lufs => Math.pow(10, (lufs - LUFS_OFFSET) / 10);
  const levelers = { tape: { powers: [], gainDb: 0, settleUntil: 0, lastTickMs: 0 }, bump: { powers: [], gainDb: 0, settleUntil: 0, lastTickMs: 0 } };
  let levelFadePending = false;
  const mean = values => values.reduce((sum, value) => sum + value, 0) / values.length;
  function meanSquare(samples) {   // a plain loop: runs on 8192 samples every tick
    let sum = 0;
    for (let i = 0; i < samples.length; i++) sum += samples[i] * samples[i];
    return sum / samples.length;
  }
  const clampBetween = (value, low, high) => Math.min(high, Math.max(low, value));

  // New stream or leveling switched on: start from no gain and fade the sound in once it plays.
  // A held show that is only restarted (same stream) keeps its gain.
  function resetLeveler(nextStreamUrl) {
    const keepTape = levelHoldKeeps(nextStreamUrl);
    if (!keepTape) releaseLevelHold();
    Object.values(levelers).forEach(leveler => {
      if (keepTape && leveler === levelers.tape) { leveler.lastTickMs = 0; return; }
      leveler.powers = []; leveler.gainDb = 0; leveler.lastTickMs = 0; leveler.settleUntil = performance.now() + LEVEL_SETTLE_MS;
    });
    syncAudioPanel();
    if (!audioGraph) return;
    const now = audioGraph.context.currentTime;
    audioGraph.levelGain.gain.cancelScheduledValues(now); audioGraph.levelGain.gain.setValueAtTime(keepTape ? Math.pow(10, levelers.tape.gainDb / 20) : 1, now);
    audioGraph.fade.gain.cancelScheduledValues(now); audioGraph.fade.gain.setValueAtTime(audioGraph.leveling ? 0 : 1, now);
    levelFadePending = audioGraph.leveling;
  }

  function fadeInWhenPlaying() {
    const { video, context, fade } = audioGraph;
    const videoReady = !video.paused && !video.seeking && video.readyState >= 3;
    if (!levelFadePending || !(videoReady || playingBumpAudio())) return;
    fade.gain.cancelScheduledValues(context.currentTime);
    fade.gain.setValueAtTime(0, context.currentTime);
    fade.gain.linearRampToValueAtTime(1, context.currentTime + LEVEL_FADE_SEC);
    levelFadePending = false;
  }

  function stepLeveler(leveler, power, seconds, nowMs) {
    leveler.powers.push(power >= lufsToPower(LEVEL_GATE_LUFS) ? power : 0);
    if (leveler.powers.length > LEVEL_SHORT_TICKS) leveler.powers.shift();
    const audible = leveler.powers.filter(value => value > 0);
    const recent = leveler.powers.slice(-LEVEL_MOMENTARY_TICKS);
    const shortTerm = audible.length >= LEVEL_SHORT_MIN_TICKS ? mean(audible) : 0;
    const momentary = recent.length === LEVEL_MOMENTARY_TICKS && recent.every(value => value > 0) ? mean(recent) : 0;
    const measured = Math.max(shortTerm, momentary);
    if (measured <= 0) return;
    const loudness = LUFS_OFFSET + 10 * Math.log10(measured);
    if (loudness < LEVEL_HOLD_LUFS) return;
    const wantedDb = clampBetween(settings.levelTarget - loudness, LEVEL_CUT_MAX_DB, LEVEL_BOOST_MAX_DB);
    const tau = wantedDb < leveler.gainDb ? LEVEL_TAU_CUT : nowMs < leveler.settleUntil ? LEVEL_TAU_SETTLE : LEVEL_TAU_LIFT;
    leveler.gainDb += (wantedDb - leveler.gainDb) * (1 - Math.exp(-seconds / tau));
  }

  // Channel detection (the AUTO choice next to LEFT | MIX | RIGHT). Listens to the left and right meters; once it is confident
  // it turns Mono on with Left (right side dead), Right (left side dead) or Mix (sides uneven), then stops until the user
  // selects AUTO again. Evenly balanced sound changes nothing.
  const DETECT_MIN_SOUNDS = 100, DETECT_WINDOW_SOUNDS = 300;   // 10 s of sound before deciding, the last 30 s kept
  const DETECT_DEAD_DB = 30, DETECT_UNEVEN_DB = 1;               // left-right energy difference that counts as dead / uneven
  let monoDetection = null;   // { sounds: [[left power, right power], ...] } while listening, otherwise null

  function startMonoDetection() {
    monoDetection = { sounds: [] };
    syncAudioPanel();
  }

  function classifyChannels(sounds) {
    const left = sounds.reduce((sum, sound) => sum + sound[0], 0), right = sounds.reduce((sum, sound) => sum + sound[1], 0);
    const differenceDb = 10 * Math.log10((left + 1e-20) / (right + 1e-20));
    if (differenceDb >= DETECT_DEAD_DB) return 'left';
    if (differenceDb <= -DETECT_DEAD_DB) return 'right';
    return Math.abs(differenceDb) >= DETECT_UNEVEN_DB ? 'mix' : 'even';
  }

  function detectTick() {
    if (!monoDetection || !audioGraph || !settings.audioOn) return;
    const { video, context, meterLeft, meterRight, meterBufferLeft, meterBufferRight } = audioGraph;
    if (context.state !== 'running' || video.paused || video.muted || video.ended || !(video.volume >= LEVEL_MIN_VOLUME)) return;
    meterLeft.getFloatTimeDomainData(meterBufferLeft); meterRight.getFloatTimeDomainData(meterBufferRight);
    const left = meanSquare(meterBufferLeft) / (video.volume * video.volume), right = meanSquare(meterBufferRight) / (video.volume * video.volume);
    if (Math.max(left, right) < lufsToPower(LEVEL_GATE_LUFS)) return;   // silence says nothing about the channels
    const sounds = monoDetection.sounds;
    sounds.push([left, right]);
    if (sounds.length > DETECT_WINDOW_SOUNDS) sounds.shift();
    if (sounds.length < DETECT_MIN_SOUNDS) return;
    const half = Math.floor(sounds.length / 2);
    const verdict = classifyChannels(sounds);
    if (classifyChannels(sounds.slice(0, half)) !== verdict || classifyChannels(sounds.slice(half)) !== verdict) return;   // not steady yet
    monoDetection = null;
    if (verdict === 'even') syncAudioPanel();
    else changeAudioSettings({ mono: true, monoSource: verdict });
  }

  // What the meters hear: a playing bump or sting, else the video. A bump's volume is the page's own (your volume x 0.3);
  // with Bumps match tape on, that factor is taken out so the bump is leveled as if it played at your volume.
  function levelSource() {
    const bump = playingBumpAudio();
    if (bump) return { element: bump, leveler: levelers.bump, volume: settings.bumpMatch ? bump.volume / BUMP_VOLUME_FACTOR : bump.volume };
    return { element: audioGraph.video, leveler: levelers.tape, volume: audioGraph.video.volume };
  }

  function levelTick() {
    if (!audioGraph || !audioGraph.leveling) return;
    const { context, levelGain, meterLeft, meterRight, meterBufferLeft, meterBufferRight } = audioGraph;
    fadeInWhenPlaying();
    const { element, leveler, volume } = levelSource();
    const nowMs = performance.now();
    const seconds = clampBetween((nowMs - (leveler.lastTickMs || nowMs - LEVEL_TICK_MS)) / 1000, 0.01, 1);
    leveler.lastTickMs = nowMs;
    const held = leveler === levelers.tape && !!levelHold;
    if (!held && context.state === 'running' && !element.paused && !element.muted && !element.ended && volume >= LEVEL_MIN_VOLUME) {
      meterLeft.getFloatTimeDomainData(meterBufferLeft); meterRight.getFloatTimeDomainData(meterBufferRight);
      stepLeveler(leveler, (meanSquare(meterBufferLeft) + meanSquare(meterBufferRight)) / (volume * volume), seconds, nowMs);
    }
    levelGain.gain.setTargetAtTime(Math.pow(10, leveler.gainDb / 20), context.currentTime, 0.05);
  }

  // Where the first box of this type ends in the data; 0 when there is none, or a box of a type in `stopAt` comes first.
  function endOfBox(data, wantedType, stopAt = []) {
    const view = new DataView(data);
    let position = 0;
    while (position + 16 <= data.byteLength) {
      const type = String.fromCharCode(...new Uint8Array(data, position + 4, 4));
      const size = view.getUint32(position) === 1 ? Number(view.getBigUint64(position + 8)) : view.getUint32(position);
      if (stopAt.includes(type) || !size) return 0;
      position += size;
      if (type === wantedType) return position;
    }
    return 0;
  }
  // Where the file continues after a media-data box (mdat) that comes before the index (moov); 0 when the index is first.
  const offsetAfterLeadingMdat = data => endOfBox(data, 'mdat', ['moov']);
  const endOfIndex = data => endOfBox(data, 'moov', ['mdat']);

  // Archive.org serves one file from several addresses; this is its id and file name.
  function archiveFileKey(url) {
    const path = /\/(?:download|items)\/(.+)$/.exec(url);
    try { return path ? decodeURIComponent(path[1]) : url; } catch (e) { return url; }
  }
  // The pieces of the file read so far to get its index, and where to read on. `end` is 0 until a piece says how long the index is.
  function newTapeIndex() { return { fileSize: 0, pieces: [], nextOffset: 0, end: 0, isComplete: false }; }
  function nextIndexRange(index, pieceBytes) {
    const start = index.nextOffset, isRest = index.end > start;
    const end = isRest ? index.end : start + pieceBytes;
    return { start, end: (index.fileSize ? Math.min(end, index.fileSize) : end) - 1, isRest };
  }
  function addIndexPiece(index, data, fileSize) {
    const start = data.fileStart, dataEnd = start + data.byteLength;
    const indexLength = index.end > start ? 0 : endOfIndex(data);
    if (indexLength) index.end = start + indexLength;
    index.fileSize = fileSize;
    index.pieces.push(data);
    index.nextOffset = (start === 0 && offsetAfterLeadingMdat(data)) || dataEnd;
    index.isComplete = index.end > 0 && dataEnd >= index.end;
  }
  // The whole file's size from the answer to a range request; 0 when the answer is not a byte range.
  function sizeOfRangedFile(response) {
    const total = /content-range:\s*bytes\s+\d+-\d+\/(\d+)/i.exec(response.responseHeaders);
    return response.status === 206 && total ? parseInt(total[1], 10) : 0;
  }

  // The browser ignores edit lists. A track whose list starts with an empty edit begins late (its audio would run early
  // against the video), so the edit list is removed and the delay applied as a timestamp offset. Returns the delay in seconds.
  function takeStartDelaySec(mp4, track) {
    const trak = mp4.getTrackById(track.id);
    const edits = trak && trak.edts && trak.edts.elst ? trak.edts.elst.entries : null;
    if (!edits || edits.length < 2) return 0;
    const movieTimescale = (mp4.moov && mp4.moov.mvhd && mp4.moov.mvhd.timescale) || 1000;
    let emptySec = 0;
    for (const edit of edits) {
      if (edit.media_time === -1) { emptySec += edit.segment_duration / movieTimescale; continue; }
      const delaySec = emptySec - edit.media_time / track.timescale;
      if (!(delaySec > 0.001)) return 0;
      trak.boxes = trak.boxes.filter(box => box.type !== 'edts');
      return delaySec;
    }
    return 0;
  }

  // MP4Box writes a corrupt init segment when a video entry holds a uuid box, so those boxes are dropped first.
  function dropUuidBoxes(mp4, track) {
    const trak = mp4.getTrackById(track.id);
    const stsd = trak && trak.mdia && trak.mdia.minf && trak.mdia.minf.stbl && trak.mdia.minf.stbl.stsd;
    if (stsd && stsd.entries) stsd.entries.forEach(entry => { if (entry.boxes) entry.boxes = entry.boxes.filter(box => box.type !== 'uuid'); });
  }

  // Audio sync applies only with Audio tweaks on; switching them refetches the running stream at the new offset.
  const appliedSyncMs = () => (settings.audioOn ? settings.syncMs : 0);
  let syncAudioOn = null;
  function resyncOnAudioSwitch() {
    if (syncAudioOn !== null && syncAudioOn !== settings.audioOn && settings.syncMs) resyncAudioStream(0);
    syncAudioOn = settings.audioOn;
  }

  function startAudioStream(video, url) {
    stopAudioStream();
    stopIndexPreload();
    resetLeveler(url);
    forgetLearnedHiss();
    if (monoDetection) monoDetection.sounds = [];
    if (humDetection) humDetection = { spectrumSum: null, ticks: 0 };
    const mediaSource = new MediaSource();
    const objectUrl = URL.createObjectURL(mediaSource);
    const mp4 = MP4Box.createFile();
    const sourceBuffers = {}, queues = {}, trackStartDelaySec = {}, audioTrackIds = [];
    const trackIds = [], trackById = {}, cursor = {}, fedUntilSec = {};   // per track: MP4Box track, next sample to fetch, seconds fetched up to
    const index = tapeIndexes.get(archiveFileKey(url)) || newTapeIndex();
    tapeIndexes.set(archiveFileKey(url), index);
    let fileSize = index.fileSize, flushing = false, syncTimer = 0, ready = false, started = false, stopped = false, request = null, requestId = 0, finishTimer = 0, failedRequests = 0;

    const stop = () => {
      stopped = true;
      requestId++;
      if (request && request.abort) request.abort();
      request = null;
      clearInterval(bufferTimer); clearInterval(finishTimer); clearTimeout(syncTimer);
      video.removeEventListener('seeking', onSeeking);
      video.removeEventListener('loadedmetadata', onMetadata);
      video.removeEventListener('loadeddata', onLoaded);
      video.removeEventListener('error', onVideoError);
      URL.revokeObjectURL(objectUrl);
      audioStreamUrl = '';
      stopAudioStream = () => {}; resyncAudioStream = () => {}; isAudioStreamBusy = () => true;
      syncAudioPanel();   // Hold level is only available with a stream
    };
    const fail = (reason, networkFailure) => {
      if (stopped) return;
      const staleObjectUrl = objectUrl;
      stop();
      if (!networkFailure) tapeIndexes.delete(archiveFileKey(url));
      if (networkFailure && audioGraph) {   // the graph would play the site's own stream as silence, so try the swap again first
        if (swapRetries.url !== url) swapRetries = { url, count: 0 };
        if (++swapRetries.count <= STREAM_SWAP_RETRIES) {
          console.warn('[delve] ' + reason + '; trying the stream again (' + swapRetries.count + ' of ' + STREAM_SWAP_RETRIES + ')');
          setTimeout(() => { if (video.src === staleObjectUrl && !audioStreamUrl) startAudioStream(video, url); }, STREAM_SWAP_RETRY_DELAY_MS);
          return;
        }
      }
      console.warn('[delve] ' + reason + '; Audio tweaks unavailable for this stream');
      audioSkippedUrl = url;
      video.src = url;
    };
    stopAudioStream = stop;
    audioStreamUrl = url;
    syncAudioPanel();

    const appendNext = id => {
      const buffer = sourceBuffers[id], queue = queues[id];
      if (stopped || !buffer || buffer.updating || !queue.length) return;
      try { buffer.appendBuffer(queue[0]); queue.shift(); } catch (e) {
        if (mediaSource.readyState === 'closed') stop();   // the site replaced the source
        else if (e.name === 'QuotaExceededError') setTimeout(() => appendNext(id), STREAM_FULL_RETRY_MS);   // this track is full (its data runs far ahead of the other track's); playing frees room
        else fail('stream append failed (' + e.name + ')');
      }
    };

    const bufferedAheadSec = () => {
      for (let i = 0; i < video.buffered.length; i++) {
        if (video.currentTime >= video.buffered.start(i) && video.currentTime <= video.buffered.end(i)) return video.buffered.end(i) - video.currentTime;
      }
      return 0;
    };

    const finishWhenAppended = () => {
      if (mediaSource.readyState !== 'open' || finishTimer) return;
      finishTimer = setInterval(() => {
        const busy = Object.values(sourceBuffers).some(b => b.updating) || Object.values(queues).some(q => q.length);
        if (busy) return;
        clearInterval(finishTimer);
        if (mediaSource.readyState === 'open') mediaSource.endOfStream();
      }, 100);
    };

    const retryChunk = reason => {
      index.end = 0;   // the rest of the index is then read in pieces
      if (++failedRequests > STREAM_RETRIES) { fail(reason, true); return; }
      const timer = setTimeout(() => { request = null; fetchNextChunk(); }, STREAM_RETRY_DELAY_MS);
      request = { abort: () => clearTimeout(timer) };   // holds off new requests while waiting
    };

    // Given up after 20 s, or with `mayTakeLong` after 20 s without any new data.
    const requestRange = (start, end, onData, mayTakeLong = false) => {
      const id = ++requestId;
      let stallTimer = 0;
      const giveUpWhenStalled = () => {
        clearTimeout(stallTimer);
        if (!mayTakeLong || id !== requestId) return;
        stallTimer = setTimeout(() => {
          if (id !== requestId) return;
          requestId++;
          request.abort();
          request = null;
          retryChunk('stream request timed out');
        }, STREAM_TIMEOUT_MS);
      };
      request = GM_xmlhttpRequest({
        method: 'GET', url, headers: { Range: 'bytes=' + start + '-' + end }, responseType: 'arraybuffer', timeout: mayTakeLong ? 0 : STREAM_TIMEOUT_MS,
        onprogress: giveUpWhenStalled,
        onload: response => {
          clearTimeout(stallTimer);
          if (id !== requestId) return;
          request = null;
          const total = sizeOfRangedFile(response);
          if (!total) { retryChunk('stream request returned HTTP ' + response.status + ' instead of a byte range'); return; }
          fileSize = total;
          const data = response.response;
          if (!data || !data.byteLength) { retryChunk('stream returned no data'); return; }
          failedRequests = 0;
          data.fileStart = start;
          onData(data);
        },
        onerror: () => { if (id !== requestId) return; request = null; retryChunk('stream request failed'); },
        ontimeout: () => { if (id !== requestId) return; request = null; retryChunk('stream request timed out'); },
      });
      giveUpWhenStalled();
    };

    // Until MP4Box has the index, read the file from the front (or past a leading mdat box to an index at the end).
    // The first piece of the index says how long it is, and the rest is requested at once.
    const fetchIndexChunk = () => {
      if (fileSize && index.nextOffset >= fileSize) { fail('stream index not found'); return; }
      const { start, end, isRest } = nextIndexRange(index, STREAM_CHUNK_BYTES);
      requestRange(start, end, data => {
        addIndexPiece(index, data, fileSize);
        mp4.appendBuffer(data);
        index.isComplete = ready;
        if (!ready) fetchNextChunk(); else setTimeout(fetchIfNeeded, 100);
      }, isRest);
    };
    // The index may have been read ahead, whole or in part.
    const startReading = () => {
      index.pieces.forEach(piece => mp4.appendBuffer(piece));
      if (!ready) fetchNextChunk();
    };

    // MP4Box keeps every chunk it is given (bytes of the other track or skipped by a seek are never "used"), so memory
    // would grow with playing time and seeks. Chunks that end before every track's next unread sample are not needed.
    const dropConsumedChunks = () => {
      const chunks = mp4.stream && mp4.stream.buffers;
      if (!Array.isArray(chunks)) return;
      const unreadFrom = Math.min(...trackIds.map(id => { const sample = trackById[id].samples[trackById[id].nextSample]; return sample ? sample.offset : Infinity; }));
      for (let i = chunks.length - 1; i >= 0; i--) if (chunks[i].fileStart + chunks[i].byteLength <= unreadFrom) chunks.splice(i, 1);
    };

    // After that, each track is fetched from its own position: some files store the audio and video far apart.
    const hasSamplesLeft = id => cursor[id] < trackById[id].samples.length;
    const openTrackIds = () => trackIds.filter(id => hasSamplesLeft(id) && fedUntilSec[id] < video.currentTime + STREAM_BUFFER_AHEAD_SEC);
    const nextOffsetOf = id => trackById[id].samples[cursor[id]].offset;
    // Tracks stored close together share a request, which starts at the earliest byte either still needs.
    const trackToFetch = open => {
      const behind = open.reduce((a, b) => fedUntilSec[a] <= fedUntilSec[b] ? a : b);
      const earliest = trackIds.filter(hasSamplesLeft).reduce((a, b) => nextOffsetOf(a) <= nextOffsetOf(b) ? a : b);
      return nextOffsetOf(behind) - nextOffsetOf(earliest) < STREAM_CHUNK_BYTES ? earliest : behind;
    };
    const fetchTrackChunk = () => {
      const open = openTrackIds();
      if (!open.length) { if (!trackIds.some(hasSamplesLeft)) finishWhenAppended(); return; }
      const id = trackToFetch(open);
      const sample = trackById[id].samples[cursor[id]];
      const start = sample.offset, end = Math.min(fileSize - 1, Math.max(start + STREAM_CHUNK_BYTES, start + sample.size) - 1);
      requestRange(start, end, data => {
        mp4.appendBuffer(data);
        dropConsumedChunks();
        const before = cursor[id];
        trackIds.forEach(trackId => {
          const samples = trackById[trackId].samples;
          while (hasSamplesLeft(trackId) && samples[cursor[trackId]].offset >= start && samples[cursor[trackId]].offset + samples[cursor[trackId]].size <= end + 1) cursor[trackId]++;
          if (trackId === id && cursor[id] === before) cursor[id]++;   // never ask for the same bytes twice
          const last = samples[cursor[trackId] - 1];
          if (last) fedUntilSec[trackId] = Math.max(fedUntilSec[trackId], last.cts / last.timescale + trackOffsetSec(trackId));
        });
        setTimeout(fetchIfNeeded, 100);
      });
    };

    // Start each track's fetching at the sample for the playing position (after a seek, a sync change or the index).
    let fedFromSec = 0;
    const restartAtPlayhead = () => {
      fedFromSec = video.currentTime;
      mp4.seek(Math.max(0, video.currentTime - seekLeadSec()), true);
      trackIds.forEach(id => { cursor[id] = trackById[id].nextSample; fedUntilSec[id] = video.currentTime; });
    };

    const fetchNextChunk = () => {
      if (request) return;
      if (ready) fetchTrackChunk(); else fetchIndexChunk();
    };
    const fetchFromPlayhead = () => {
      restartAtPlayhead();
      if (!started) { started = true; mp4.start(); }
      fetchNextChunk();
    };
    const fetchIfNeeded = () => { if (started && !flushing && openTrackIds().length) fetchNextChunk(); };
    const bufferTimer = setInterval(fetchIfNeeded, 500);
    isAudioStreamBusy = () => !started || !!request || openTrackIds().length > 0;

    // Where each track sits on the timeline: its own start delay, plus the sync setting for audio.
    const trackOffsetSec = id => (trackStartDelaySec[id] || 0) + (audioTrackIds.includes(id) ? appliedSyncMs() / 1000 : 0);
    const seekLeadSec = () => Math.max(0, ...trackIds.map(trackOffsetSec));

    // A seek just past the buffered end, into data already fetched, needs no restart. A restart keeps the queued
    // segments: MP4Box doesn't make them again after mp4.seek, so dropping them leaves a hole in the video.
    const onTheWay = () => {
      const t = video.currentTime, fedTo = Math.min(...trackIds.map(id => (hasSamplesLeft(id) ? fedUntilSec[id] : Infinity)));
      return t >= fedFromSec && t < fedTo - 0.5;
    };
    const onSeeking = () => {
      if (!ready || flushing || (started && (bufferedAheadSec() > 1 || onTheWay()))) return;
      requestId++;
      if (request && request.abort) request.abort();
      request = null;
      fetchFromPlayhead();
    };
    video.addEventListener('seeking', onSeeking);
    // The site jumps to the live position on loadedmetadata, and onSeeking starts the fetching there. Without a jump it starts here.
    const onMetadata = () => setTimeout(() => { if (ready && !started && !stopped && !flushing && !video.seeking) fetchFromPlayhead(); }, 0);
    video.addEventListener('loadedmetadata', onMetadata);
    const onLoaded = () => { swapRetries = { url: '', count: 0 }; ensureAudioGraph(video); };   // graph not before: a swapped video that can't play must still fall back to the site's stream
    const onVideoError = () => fail('browser could not play the stream (' + (video.error && video.error.message) + ')');
    video.addEventListener('loadeddata', onLoaded, { once: true });
    video.addEventListener('error', onVideoError);

    mp4.onError = () => fail('stream is not a readable MP4');
    mp4.onSegment = (id, user, buffer, sampleNumber) => {
      queues[id].push(buffer);
      appendNext(id);
      mp4.releaseUsedSamples(id, sampleNumber);
    };
    mp4.onReady = info => {
      const tracks = info.tracks.filter(track => track.type === 'video' || track.type === 'audio');
      const mimeOf = track => (track.type === 'video' ? 'video/mp4' : 'audio/mp4') + '; codecs="' + track.codec + '"';
      const unsupported = tracks.find(track => !MediaSource.isTypeSupported(mimeOf(track)));
      if (unsupported) { fail('stream codec ' + unsupported.codec + ' is not supported'); return; }
      ready = true;
      mediaSource.duration = info.duration / info.timescale;
      tracks.forEach(track => {
        const buffer = mediaSource.addSourceBuffer(mimeOf(track));
        sourceBuffers[track.id] = buffer;
        queues[track.id] = [];
        buffer.addEventListener('updateend', () => appendNext(track.id));
        trackStartDelaySec[track.id] = takeStartDelaySec(mp4, track);
        if (track.type === 'audio') audioTrackIds.push(track.id);
        if (trackOffsetSec(track.id)) buffer.timestampOffset = trackOffsetSec(track.id);
        dropUuidBoxes(mp4, track);
        mp4.setSegmentOptions(track.id, buffer, { nbSamples: 60 });
      });
      mp4.initializeSegmentation().forEach(segment => { queues[segment.id].push(segment.buffer); appendNext(segment.id); });
      tracks.forEach(track => { trackIds.push(track.id); trackById[track.id] = mp4.getTrackById(track.id); });
    };

    // Moving the audio needs everything buffered to be dropped and fetched again from the playing position.
    const clearBuffer = buffer => new Promise(resolve => {
      const clear = () => { buffer.addEventListener('updateend', resolve, { once: true }); try { buffer.remove(0, Infinity); } catch (e) { resolve(); } };
      if (buffer.updating) buffer.addEventListener('updateend', clear, { once: true }); else clear();
    });
    const refetchWithNewSync = async () => {
      flushing = true;
      requestId++;
      if (request && request.abort) request.abort();
      request = null;
      Object.keys(queues).forEach(id => { queues[id] = []; });
      await Promise.all(Object.values(sourceBuffers).map(clearBuffer));
      if (stopped) return;
      audioTrackIds.forEach(id => { sourceBuffers[id].timestampOffset = trackOffsetSec(id); });
      flushing = false;
      fetchFromPlayhead();
    };
    resyncAudioStream = delayMs => {
      clearTimeout(syncTimer);
      if (ready) syncTimer = setTimeout(refetchWithNewSync, delayMs);
    };

    mediaSource.addEventListener('sourceopen', startReading, { once: true });
    video.src = objectUrl;
    startIndexPreload();
  }

  function swapStreamIfNeeded(video) {
    const url = video.src;
    if (!url) { stopAudioStream(); return; }
    if (url.startsWith('blob:') || url === audioSkippedUrl) return;
    if (!settings.audioOn && !audioGraph) return;
    startAudioStream(video, url);
  }

  function restoreSiteStream(video) {
    if (!audioStreamUrl || audioGraph) return;
    const url = audioStreamUrl;
    stopAudioStream();
    stopIndexPreload();
    audioSkippedUrl = url;
    video.src = url;
  }

  // ---------------------------------------------------------------------------
  // Audio tweaks on the page's <audio> elements: bumps and up-next stings (at your volume x 0.3), and channel sound such as
  // music and the projector hum. With Audio tweaks on, they feed the same Web Audio graph as the video, so every AUDIO
  // setting reaches them. Only bumps count for leveling; the other elements are routed but not measured.
  // The files come from another host (audio.spelunkr.tv), and Web Audio plays silence from cross-origin audio unless it was
  // loaded with CORS. So each element is reloaded once with crossOrigin set, and routed when its metadata is in; if that load
  // fails, the flag is dropped and the bump plays as the site made it.
  // An element's source can't be undone: once routed, a bump stays in the graph until reload (it passes unchanged with
  // Audio tweaks off). Elements the page already routed (iOS) can't be routed twice and are left alone.
  // Music from archive.org (channel overlay music, some bump tracks) refuses CORS, and the page treats the failed load as a
  // bad track. So it is fetched whole through GM_xmlhttpRequest instead and swapped in as a same-origin blob: URL, keeping
  // its position; until the copy is in, it plays as the site made it (silent if the element is already routed).
  // ---------------------------------------------------------------------------
  const BUMP_AUDIO_PATH = '/bumps/';
  const BUMP_VOLUME_FACTOR = 0.3;
  const routedBumps = new Map();   // <audio> -> its MediaElementSource
  const bumpCorsRefused = new WeakSet();
  let warnedBumpMixer = false;

  const isBumpAudio = element => element instanceof HTMLAudioElement && !!element.src
    && new URL(element.src, location.href).pathname.includes(BUMP_AUDIO_PATH);
  const isPageAudio = element => element instanceof HTMLAudioElement && !!element.src;
  const isSameOriginAudio = element => new URL(element.src, location.href).origin === location.origin;
  const isArchiveAudio = element => /(^|\.)archive\.org$/.test(new URL(element.src, location.href).hostname);
  const ARCHIVE_AUDIO_CACHE_SIZE = 4;
  const ARCHIVE_AUDIO_REVOKE_DELAY_MS = 60000;   // an evicted copy may still be playing
  const archiveAudioCopies = new Map();   // archive.org URL -> Promise of a blob: URL

  function fetchArchiveAudio(url) {
    if (!archiveAudioCopies.has(url)) {
      archiveAudioCopies.set(url, new Promise((resolve, reject) => GM_xmlhttpRequest({
        method: 'GET', url, responseType: 'arraybuffer',
        onload: response => (response.status >= 200 && response.status < 300 && response.response
          ? resolve(URL.createObjectURL(new Blob([response.response]))) : reject(new Error('HTTP ' + response.status))),
        onerror: () => reject(new Error('request failed')),
      })));
      if (archiveAudioCopies.size > ARCHIVE_AUDIO_CACHE_SIZE) {
        const [oldestUrl, oldestCopy] = archiveAudioCopies.entries().next().value;
        archiveAudioCopies.delete(oldestUrl);
        oldestCopy.then(copy => setTimeout(() => URL.revokeObjectURL(copy), ARCHIVE_AUDIO_REVOKE_DELAY_MS), () => {});
      }
    }
    return archiveAudioCopies.get(url);
  }

  function swapArchiveAudio(element) {
    const url = element.src;
    fetchArchiveAudio(url).then(copy => {
      if (element.src === url) reloadBumpAudio(element, () => { element.src = copy; });
    }, error => {
      archiveAudioCopies.delete(url);
      console.warn('[delve] archive.org music could not be fetched (' + error.message + '); Audio tweaks unavailable for it');
    });
  }

  // A new load starts from zero and paused, so the start position and play are put back.
  function reloadBumpAudio(element, change) {
    const startAt = element.currentTime, wasPlaying = !element.paused;
    change();
    element.load();
    element.currentTime = startAt;
    if (wasPlaying) element.play().catch(() => {});
  }

  function requestBumpCors(element) {
    if (!(settings.audioOn || audioGraph) || !isPageAudio(element) || element.dataset.level === 'mixer') return;
    if (isArchiveAudio(element)) { swapArchiveAudio(element); return; }
    if (isSameOriginAudio(element) || element.crossOrigin === 'anonymous' || bumpCorsRefused.has(element)) return;
    reloadBumpAudio(element, () => { element.crossOrigin = 'anonymous'; });
  }

  function dropBumpCors(element) {
    if (!isPageAudio(element) || element.crossOrigin !== 'anonymous' || routedBumps.has(element) || isSameOriginAudio(element)) return;
    bumpCorsRefused.add(element);
    reloadBumpAudio(element, () => element.removeAttribute('crossorigin'));
  }

  function routeBumpAudio(element) {
    if (!audioGraph || routedBumps.has(element) || !isPageAudio(element) || element.readyState < 1) return;
    if (element.dataset.level === 'mixer') {
      if (!warnedBumpMixer) console.warn('[delve] bump audio already routed by the page; Audio tweaks on bumps unavailable');
      warnedBumpMixer = true;
      return;
    }
    if (!isSameOriginAudio(element) && element.crossOrigin !== 'anonymous') return;
    const source = audioGraph.context.createMediaElementSource(element);
    routedBumps.set(element, source);
    connectAudioSource(source, audioGraph.route);
    if (audioGraph.context.state === 'suspended') audioGraph.context.resume();
  }

  function routeBumpAudioElements() {
    document.querySelectorAll('audio').forEach(routeBumpAudio);
  }

  function playingBumpAudio() {
    for (const element of routedBumps.keys()) if (isBumpAudio(element) && !element.paused && !element.ended && !element.muted) return element;
    return null;
  }

  document.addEventListener('loadstart', event => requestBumpCors(event.target), true);
  document.addEventListener('error', event => dropBumpCors(event.target), true);
  ['loadedmetadata', 'play'].forEach(type => document.addEventListener(type, event => routeBumpAudio(event.target), true));
  let audioPanel = null;
  const AUDIO_TABS = [['volume', 'Volume'], ['sound', 'Sound']];
  const MONO_CHOICE_TIPS = {
    off: 'Plays both sides as recorded',
    auto: 'Listen for a silent or weak side, then turn Mono on with Left, Right or Mix',
    left: 'Plays the left side in both ears',
    mix: 'Plays both sides mixed together in both ears',
    right: 'Plays the right side in both ears',
  };
  const HISS_CHOICE_TIPS = {
    off: 'Plays the highs as recorded',
    light: 'Turns the highs above 6 kHz down to soften tape hiss',
    strong: 'Cuts everything above 4.8 kHz, for loud hiss or buzz',
    removed: 'Learns the steady noise under the show and takes it out',
  };
  const AUDIO_TAB_TIPS = { volume: 'Boost, leveling and night mode', sound: 'Tape fixes, equalizer, mono, stereo and sync' };
  let audioTab = 'volume';   // not saved: each page load opens on Volume
  function setAudioTab(tab) {
    audioTab = tab;
    syncAudioPanel();
    keepPanelInWindow(audioPanel);
  }
  function syncAudioPanel() {
    cableAudioChanged();
    if (!audioPanel) return;
    audioPanel.querySelectorAll('[data-audio-tab]').forEach(button => {
      const on = button.dataset.audioTab === audioTab;
      button.setAttribute('aria-pressed', String(on));
      button.classList.toggle('popup-toggle-btn--on', on);
    });
    audioPanel.querySelectorAll('[data-audio-section]').forEach(section => { section.hidden = section.dataset.audioSection !== audioTab; });
    const slider = audioPanel.querySelector('input');
    slider.value = settings.boost;
    slider.style.setProperty('--volume-pct', (settings.boost - BOOST_RANGE.min) / (BOOST_RANGE.max - BOOST_RANGE.min) * 100 + '%');
    audioPanel.querySelector('[data-audio-value]').textContent = settings.boost + '%';
    const nightToggle = audioPanel.querySelector('[data-audio-night]');
    nightToggle.textContent = settings.night ? 'On' : 'Off';
    nightToggle.setAttribute('aria-pressed', String(settings.night));
    nightToggle.classList.toggle('popup-toggle-btn--on', settings.night);
    audioPanel.querySelectorAll('[data-hiss-choice]').forEach(button => {
      const on = button.dataset.hissChoice === settings.hiss;
      button.setAttribute('aria-pressed', String(on));
      button.classList.toggle('popup-toggle-btn--on', on);
    });
    const syncSlider = audioPanel.querySelector('input[data-sync]');
    syncSlider.value = settings.syncMs;
    syncSlider.style.setProperty('--volume-pct', (settings.syncMs - SYNC_RANGE.min) / (SYNC_RANGE.max - SYNC_RANGE.min) * 100 + '%');
    audioPanel.querySelector('[data-sync-value]').textContent = (settings.syncMs > 0 ? '+' : '') + settings.syncMs + ' ms';
    const levelToggle = audioPanel.querySelector('[data-audio-level]');
    levelToggle.textContent = settings.level ? 'On' : 'Off';
    levelToggle.setAttribute('aria-pressed', String(settings.level));
    levelToggle.classList.toggle('popup-toggle-btn--on', settings.level);
    const bumpToggle = audioPanel.querySelector('[data-audio-bump]');
    bumpToggle.textContent = settings.bumpMatch ? 'On' : 'Off';
    bumpToggle.setAttribute('aria-pressed', String(settings.bumpMatch));
    bumpToggle.classList.toggle('popup-toggle-btn--on', settings.bumpMatch);
    const levelSlider = audioPanel.querySelector('input[data-level-target]');
    levelSlider.value = settings.levelTarget;
    levelSlider.style.setProperty('--volume-pct', (settings.levelTarget - LEVEL_RANGE.min) / (LEVEL_RANGE.max - LEVEL_RANGE.min) * 100 + '%');
    audioPanel.querySelector('[data-level-value]').textContent = settings.levelTarget + ' LUFS';
    audioPanel.querySelectorAll('[data-mono-choice]').forEach(button => {
      const choice = button.dataset.monoChoice;
      const on = choice === 'auto' ? !!monoDetection : !monoDetection && (choice === 'off' ? !settings.mono : settings.mono && settings.monoSource === choice);
      button.setAttribute('aria-pressed', String(on));
      button.classList.toggle('popup-toggle-btn--on', on);
    });
    syncLevelHoldControls(audioPanel);
    syncHumControls(audioPanel);
    syncEqualizerControls(audioPanel);
    syncStereoControls(audioPanel);
  }
  function buildAudioPanel() {
    audioPanel = document.createElement('div');
    audioPanel.className = 'cc-panel delve-audio-panel';
    audioPanel.hidden = true;
    const label = document.createElement('label');
    label.className = 'cc-panel-head';
    const value = document.createElement('span');
    value.dataset.audioValue = '';
    const slider = document.createElement('input');
    slider.type = 'range'; slider.className = 'player-volume-slider delve-slider';
    slider.min = BOOST_RANGE.min; slider.max = BOOST_RANGE.max; slider.step = BOOST_RANGE.step;
    slider.addEventListener('input', () => setSettings({ boost: Number(slider.value) }));
    label.append('Volume boost', value);
    const monoHead = document.createElement('div');
    monoHead.className = 'cc-panel-head';
    monoHead.append('Mono');
    const monoChoices = document.createElement('div');
    monoChoices.className = 'delve-seg';
    [['off', 'Off'], ['auto', 'Auto'], ...MONO_SOURCES].forEach(([key, name]) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'popup-toggle-btn'; button.dataset.monoChoice = key; button.textContent = name;
      button.title = MONO_CHOICE_TIPS[key];
      button.addEventListener('click', () => {
        if (key === 'auto') { startMonoDetection(); return; }
        monoDetection = null;
        setSettings(key === 'off' ? { mono: false } : { mono: true, monoSource: key });
      });
      monoChoices.append(button);
    });
    const levelHead = document.createElement('div');
    levelHead.className = 'cc-panel-head';
    const levelToggle = document.createElement('button');
    levelToggle.type = 'button'; levelToggle.className = 'popup-toggle-btn'; levelToggle.dataset.audioLevel = '';
    levelToggle.addEventListener('click', () => setSettings({ level: !settings.level }));
    levelHead.append('Leveling', levelToggle);
    const targetLabel = document.createElement('label');
    targetLabel.className = 'cc-panel-head';
    const targetValue = document.createElement('span');
    targetValue.dataset.levelValue = '';
    const targetSlider = document.createElement('input');
    targetSlider.type = 'range'; targetSlider.className = 'player-volume-slider delve-slider'; targetSlider.dataset.levelTarget = '';
    targetSlider.min = LEVEL_RANGE.min; targetSlider.max = LEVEL_RANGE.max; targetSlider.step = LEVEL_RANGE.step;
    targetSlider.addEventListener('input', () => setSettings({ levelTarget: Number(targetSlider.value) }));
    targetLabel.append('Target loudness', targetValue);
    const bumpHead = document.createElement('div');
    bumpHead.className = 'cc-panel-head';
    const bumpToggle = document.createElement('button');
    bumpToggle.type = 'button'; bumpToggle.className = 'popup-toggle-btn'; bumpToggle.dataset.audioBump = '';
    bumpToggle.addEventListener('click', () => setSettings({ bumpMatch: !settings.bumpMatch }));
    bumpHead.append('Bumps match tape', bumpToggle);
    const syncLabel = document.createElement('label');
    syncLabel.className = 'cc-panel-head';
    const syncValue = document.createElement('span');
    syncValue.dataset.syncValue = '';
    const syncSlider = document.createElement('input');
    syncSlider.type = 'range'; syncSlider.className = 'player-volume-slider delve-slider'; syncSlider.dataset.sync = '';
    syncSlider.min = SYNC_RANGE.min; syncSlider.max = SYNC_RANGE.max; syncSlider.step = SYNC_RANGE.step;
    // Each refetch stalls the picture, so wait for the release (change) or a pause in the dragging.
    syncSlider.addEventListener('input', () => { setSettings({ syncMs: Number(syncSlider.value) }); resyncAudioStream(SYNC_IDLE_MS); });
    syncSlider.addEventListener('change', () => resyncAudioStream(0));
    syncLabel.append('Audio sync', syncValue);
    const nightHead = document.createElement('div');
    nightHead.className = 'cc-panel-head';
    const nightToggle = document.createElement('button');
    nightToggle.type = 'button'; nightToggle.className = 'popup-toggle-btn'; nightToggle.dataset.audioNight = '';
    nightToggle.addEventListener('click', () => setSettings({ night: !settings.night }));
    nightHead.append('Night mode', nightToggle);
    const hissHead = document.createElement('div');
    hissHead.className = 'cc-panel-head';
    hissHead.append('Hiss reduction');
    const hissChoices = document.createElement('div');
    hissChoices.className = 'delve-seg';
    HISS_CHOICES.forEach(([key, name]) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'popup-toggle-btn'; button.dataset.hissChoice = key; button.textContent = name;
      button.title = HISS_CHOICE_TIPS[key];
      button.addEventListener('click', () => setSettings({ hiss: key }));
      hissChoices.append(button);
    });
    const describe = (text, ...elements) => elements.forEach(element => { element.title = text; });
    describe('Louder or quieter than the player\'s own volume allows; 100% leaves it as it is', label, slider);
    describe('Evens out loudness: quiet channels are lifted and loud ones turned down toward the target', levelHead);
    describe('The loudness Leveling aims for; higher is louder', targetLabel, targetSlider);
    describe('Leveling brings bumps to the same loudness as the show, not the site\'s 10.5 dB lower', bumpHead);
    describe('Pulls loud moments down toward quiet ones, for listening at low volume', nightHead);
    describe('Softens or removes steady tape noise', hissHead);
    describe('Plays one side, or both mixed, in both ears, for tapes with sound on one side only', monoHead);
    describe('Moves the sound earlier (-) or later (+) to match the picture', syncLabel, syncSlider);
    const tabs = document.createElement('div');
    tabs.className = 'delve-seg delve-audio-tabs';
    AUDIO_TABS.forEach(([tab, text]) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'popup-toggle-btn'; button.textContent = text; button.dataset.audioTab = tab; button.title = AUDIO_TAB_TIPS[tab];
      button.addEventListener('click', () => setAudioTab(tab));
      tabs.append(button);
    });
    const volumeSection = document.createElement('div');
    volumeSection.dataset.audioSection = 'volume';
    volumeSection.append(label, slider, levelHead, ...buildLevelHoldControls(), targetLabel, targetSlider, bumpHead, nightHead);
    const soundSection = document.createElement('div');
    soundSection.dataset.audioSection = 'sound';
    soundSection.append(hissHead, hissChoices, ...buildHumControls(), ...buildEqualizerControls(), monoHead, monoChoices, ...buildStereoControls(), syncLabel, syncSlider);
    audioPanel.append(tabs, volumeSection, soundSection);
    syncAudioPanel();
  }
  function setAudioPanelOpen(open) {
    if (!audioPanel) return;
    audioPanel.hidden = !open;
    syncEqualizerControls(audioPanel);
    if (open) keepPanelInWindow(audioPanel);
    audioPanel.parentElement.classList.toggle('subtitle-ctl--open', open);
    audioPanel.parentElement.querySelector('#delve-audio').setAttribute('aria-expanded', open);
  }
  document.addEventListener('mousedown', e => {
    if (audioPanel && !audioPanel.hidden && !e.target.closest('.delve-audio-ctl')) setAudioPanelOpen(false);
  }, true);
  function ensureAudioButton() {
    const stage = document.querySelector('.app--watch .stage--watch');
    const bar = stage && stage.querySelector('.stage-volume-bar');
    if (!settings.audioOn || !stage || !bar) {
      if (settings.audioOn && stage) warnMissing('.stage-volume-bar', 'Audio tweaks');
      setAudioPanelOpen(false);
      document.querySelector('.delve-audio-ctl')?.remove();
      return;
    }
    let ctl = document.querySelector('.delve-audio-ctl');
    if (!ctl) {
      ctl = document.createElement('span');
      ctl.className = 'subtitle-ctl keys-more-item delve-audio-ctl';
      const button = document.createElement('button');
      button.id = 'delve-audio'; button.type = 'button'; button.className = 'popup-toggle-btn';;
      setKeyIcon(button, 'audio', 'Audio', 'Audio tweaks');
      button.setAttribute('aria-expanded', 'false');
      if (!audioPanel) buildAudioPanel();
      button.addEventListener('click', () => setAudioPanelOpen(audioPanel.hidden));
      ctl.append(button, audioPanel);
    }
    const muteButton = bar.querySelector(':scope > .player-mute-btn');
    if (ctl.parentElement !== bar || ctl.nextElementSibling !== muteButton) bar.insertBefore(ctl, muteButton);
  }
  function ensureAudio() {
    ensureAudioButton();
    ensureAudioStream();
  }
  function ensureAudioStream() {
    const video = document.querySelector('video');
    if (!video) return;
    if (!settings.audioOn) { restoreSiteStream(video); return; }
    if (typeof MP4Box === 'undefined') { warnMissing('MP4Box', 'Audio tweaks'); return; }
    if (!audioWatchedVideos.has(video)) {
      audioWatchedVideos.add(video);
      new MutationObserver(() => { if (settings.audioOn || audioGraph) swapStreamIfNeeded(video); }).observe(video, { attributes: true, attributeFilter: ['src'] });
    }
    swapStreamIfNeeded(video);
  }
  // ---------------------------------------------------------------------------
  // Audio: equalizer. Five filters between the volume boost and hiss reduction; a band at 0 dB passes the sound unchanged,
  // as do all bands with Audio tweaks off. Bands and saved values are in EQ_BANDS (settings).
  // ---------------------------------------------------------------------------
  const EQ_PEAKING_Q = 0.9;   // about an octave and a half wide
  const EQ_PRESETS = [   // name, dB for each of EQ_BANDS in order, tooltip
    ['Flat', [0, 0, 0, 0, 0], 'All bands at 0 dB: the sound as recorded'],
    ['Voice', [-4, -2, 1, 5, 1], 'Clearer speech, less rumble'],
    ['Warm', [4, 2, 0, -1, -3], 'Fuller lows, softer highs'],
    ['Bright', [-1, -1, 0, 2, 5], 'Crisper highs'],
    ['Bass', [6, 2, 0, 0, 0], 'More low end'],
  ];
  const EQ_BAND_TIPS = { eqBass: 'Deep low end', eqLow: 'Body and warmth', eqMid: 'The middle of most sounds', eqVoice: 'Speech clarity', eqTreble: 'Brightness and detail' };

  const presetValues = values => Object.fromEntries(EQ_BANDS.map(([key], i) => [key, values[i]]));
  const activePresetName = () => (EQ_PRESETS.find(([, values]) => EQ_BANDS.every(([key], i) => settings[key] === values[i])) || [''])[0];
  const bandFrequencyLabel = hz => (hz >= 1000 ? hz / 1000 + ' kHz' : hz + ' Hz');
  const decibelLabel = db => (db > 0 ? '+' : '') + db + ' dB';

  function createEqualizer(context) {
    const filters = EQ_BANDS.map(([, , hz, type]) => {
      const filter = context.createBiquadFilter();
      filter.type = type; filter.frequency.value = hz;
      if (type === 'peaking') filter.Q.value = EQ_PEAKING_Q;
      return filter;
    });
    for (let i = 1; i < filters.length; i++) filters[i - 1].connect(filters[i]);
    return filters;
  }

  function applyEqualizer() {
    const { context, equalizer } = audioGraph;
    EQ_BANDS.forEach(([key], i) => equalizer[i].gain.setTargetAtTime(settings.audioOn ? settings[key] : 0, context.currentTime, 0.02));
  }

  // The popup's Equalizer part: a heading that folds it (closed on each page load), then presets and one slider per band.
  let equalizerOpen = false;
  function buildEqualizerControls() {
    const heading = document.createElement('button');
    heading.type = 'button'; heading.className = 'delve-group-head'; heading.dataset.eqHead = '';
    heading.title = 'Shapes the tone band by band; click to show or hide';
    const presetName = document.createElement('span');
    presetName.className = 'delve-eq-preset-name';
    heading.append('Equalizer', presetName);
    heading.insertAdjacentHTML('beforeend', GROUP_ARROW);
    heading.addEventListener('click', () => {
      equalizerOpen = !equalizerOpen;
      syncAudioPanel();
      keepPanelInWindow(audioPanel);
    });
    const body = document.createElement('div');
    body.className = 'delve-group-body'; body.dataset.eqBody = '';
    const presets = document.createElement('div');
    presets.className = 'delve-seg';
    EQ_PRESETS.forEach(([name, values, tip]) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'popup-toggle-btn'; button.dataset.eqPreset = name; button.textContent = name; button.title = tip;
      button.addEventListener('click', () => setSettings(presetValues(values)));
      presets.append(button);
    });
    body.append(presets);
    // Vertical sliders: the site's horizontal slider turned a quarter, so its fill and thumb follow every palette and skin.
    const bands = document.createElement('div');
    bands.className = 'delve-eq-bands';
    EQ_BANDS.forEach(([key, label, hz]) => {
      const band = document.createElement('label');
      band.className = 'delve-eq-band'; band.title = EQ_BAND_TIPS[key];
      const value = document.createElement('span');
      value.dataset.eqValue = key;
      const track = document.createElement('span');
      track.className = 'delve-eq-track';
      const slider = document.createElement('input');
      slider.type = 'range'; slider.className = 'player-volume-slider delve-slider'; slider.dataset.eqBand = key;
      slider.min = EQ_RANGE.min; slider.max = EQ_RANGE.max; slider.step = EQ_RANGE.step;
      slider.addEventListener('input', () => setSettings({ [key]: Number(slider.value) }));
      track.append(slider);
      const name = document.createElement('span');
      name.className = 'delve-eq-name';
      const frequency = document.createElement('small');
      frequency.textContent = bandFrequencyLabel(hz);
      name.append(label, frequency);
      band.append(value, track, name);
      bands.append(band);
    });
    body.append(bands);
    return [heading, body];
  }

  function syncEqualizerControls(panel) {
    const preset = activePresetName();
    panel.querySelector('[data-eq-head]').setAttribute('aria-expanded', String(equalizerOpen && !panel.hidden));   // a closed panel must not say so, see syncCrtGroups()
    panel.querySelector('[data-eq-body]').hidden = !equalizerOpen;
    panel.querySelector('.delve-eq-preset-name').textContent = preset || 'Custom';
    panel.querySelectorAll('[data-eq-preset]').forEach(button => {
      const on = button.dataset.eqPreset === preset;
      button.setAttribute('aria-pressed', String(on));
      button.classList.toggle('popup-toggle-btn--on', on);
    });
    EQ_BANDS.forEach(([key]) => {
      const slider = panel.querySelector(`input[data-eq-band="${key}"]`);
      slider.value = settings[key];
      slider.style.setProperty('--volume-pct', (settings[key] - EQ_RANGE.min) / (EQ_RANGE.max - EQ_RANGE.min) * 100 + '%');
      panel.querySelector(`[data-eq-value="${key}"]`).textContent = decibelLabel(settings[key]);
    });
  }
  // ---------------------------------------------------------------------------
  // Audio: hum filter. Narrow notches on the mains frequency (50 or 60 Hz) and its overtones, switched in between the volume
  // boost and the equalizer. Auto averages a fine spectrum of the video for a few seconds and compares the peaks at 50 Hz
  // and its overtones with those at 60 Hz, each against the level just around it; it picks the stronger if it stands out.
  // ---------------------------------------------------------------------------
  const HUM_HARMONICS = 5, HUM_NOTCH_Q = 25;
  const HUM_METER_FFT = 32768;   // about 1.5 Hz per bin at 48 kHz
  const HUM_LISTEN_TICKS = 60;   // ticks of playing video averaged before deciding
  const HUM_SCORED_OVERTONES = 4, HUM_NEIGHBOR_HZ = 12, HUM_PEAK_HALF_WIDTH_HZ = 3;
  const HUM_MIN_PROMINENCE_DB = 8;   // average peak height above its surroundings that counts as hum
  const HUM_CHOICES = [['off', 'Off'], ['auto', 'Auto'], ...HUM_FREQUENCIES.map(hz => [String(hz), hz + ' Hz'])];
  let humDetection = null;   // { spectrumSum, ticks } while listening, otherwise null

  function createHumFilter(context, next) {
    const notches = Array.from({ length: HUM_HARMONICS }, () => {
      const notch = context.createBiquadFilter();
      notch.type = 'notch'; notch.Q.value = HUM_NOTCH_Q;
      return notch;
    });
    for (let i = 1; i < notches.length; i++) notches[i - 1].connect(notches[i]);
    notches[notches.length - 1].connect(next);
    return notches;
  }

  function createHumMeter(context) {
    const meter = context.createAnalyser();
    meter.fftSize = HUM_METER_FFT; meter.smoothingTimeConstant = 0;
    return meter;
  }

  function applyHumFilter() {
    const graph = audioGraph;
    const hz = settings.audioOn ? settings.hum : 0;
    if (hz) graph.humFilter.forEach((notch, i) => { notch.frequency.value = hz * (i + 1); });
    if (!!hz === graph.humOn) return;
    graph.humOn = !!hz;
    graph.gain.disconnect(hz ? graph.equalizer[0] : graph.humFilter[0]);
    graph.gain.connect(hz ? graph.humFilter[0] : graph.equalizer[0]);
  }

  function startHumDetection() {
    humDetection = { spectrumSum: null, ticks: 0 };
    syncAudioPanel();
  }

  // How far, on average, the peaks at the base frequency's first overtones rise above the median level around them (dB).
  function humProminence(spectrum, binHz, baseHz) {
    let total = 0;
    for (let overtone = 1; overtone <= HUM_SCORED_OVERTONES; overtone++) {
      const hz = baseHz * overtone, center = Math.round(hz / binHz);
      const peak = Math.max(spectrum[center - 1], spectrum[center], spectrum[center + 1]);
      const around = [];
      for (let bin = Math.round((hz - HUM_NEIGHBOR_HZ) / binHz); bin <= Math.round((hz + HUM_NEIGHBOR_HZ) / binHz); bin++) {
        if (Math.abs(bin * binHz - hz) >= HUM_PEAK_HALF_WIDTH_HZ) around.push(spectrum[bin]);
      }
      around.sort((a, b) => a - b);
      total += peak - around[Math.floor(around.length / 2)];
    }
    return total / HUM_SCORED_OVERTONES;
  }

  function humTick() {
    if (!humDetection || !audioGraph || !settings.audioOn || playingBumpAudio()) return;
    const { video, context, humMeter } = audioGraph;
    if (context.state !== 'running' || video.paused || video.muted || video.ended) return;
    const spectrum = new Float32Array(humMeter.frequencyBinCount);
    humMeter.getFloatFrequencyData(spectrum);
    if (!Number.isFinite(spectrum[10])) return;   // silence reads as -Infinity
    if (!humDetection.spectrumSum) humDetection.spectrumSum = new Float32Array(spectrum.length);
    for (let i = 0; i < spectrum.length; i++) humDetection.spectrumSum[i] += spectrum[i];
    if (++humDetection.ticks < HUM_LISTEN_TICKS) return;
    const average = humDetection.spectrumSum.map(sum => sum / humDetection.ticks);
    const binHz = context.sampleRate / humMeter.fftSize;
    const scores = HUM_FREQUENCIES.map(hz => [hz, humProminence(average, binHz, hz)]);
    const [bestHz, bestScore] = scores.reduce((best, score) => (score[1] > best[1] ? score : best));
    humDetection = null;
    if (bestScore >= HUM_MIN_PROMINENCE_DB) changeAudioSettings({ hum: bestHz });
    else syncAudioPanel();
  }

  // The popup's Hum filter row: Off, Auto and one button per mains frequency.
  function buildHumControls() {
    const head = document.createElement('div');
    head.className = 'cc-panel-head';
    head.append('Hum filter');
    head.title = 'Cuts mains hum (a low, steady buzz) and its overtones';
    const choices = document.createElement('div');
    choices.className = 'delve-seg';
    HUM_CHOICES.forEach(([key, name]) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'popup-toggle-btn'; button.dataset.humChoice = key; button.textContent = name;
      button.title = key === 'off' ? 'No hum filter' : key === 'auto' ? 'Listen for mains hum, then pick 50 or 60 Hz' : 'Cuts hum at ' + name + ' and its overtones';
      button.addEventListener('click', () => {
        if (key === 'auto') { startHumDetection(); return; }
        humDetection = null;
        setSettings({ hum: key === 'off' ? 0 : Number(key) });
      });
      choices.append(button);
    });
    return [head, choices];
  }

  function syncHumControls(panel) {
    panel.querySelectorAll('[data-hum-choice]').forEach(button => {
      const choice = button.dataset.humChoice;
      const on = choice === 'auto' ? !!humDetection : !humDetection && choice === (settings.hum ? String(settings.hum) : 'off');
      button.setAttribute('aria-pressed', String(on));
      button.classList.toggle('popup-toggle-btn--on', on);
    });
  }
  // ---------------------------------------------------------------------------
  // Audio: stereo width and pseudo-stereo, between hiss reduction and night mode. The sound is split into mid (L+R)/2 and
  // side (L-R)/2; side is scaled by the width, then L = mid + side and R = mid - side. Pseudo-stereo adds a delayed,
  // band-limited copy of mid to side, so it lands in one speaker and is taken from the other: a mono tape spreads across
  // both, and the two still add up to the original when played in mono.
  // ---------------------------------------------------------------------------
  const PSEUDO_STEREO_AMOUNT = 0.45, PSEUDO_STEREO_DELAY_SEC = 0.013, PSEUDO_STEREO_LOW_HZ = 250, PSEUDO_STEREO_HIGH_HZ = 5000;
  const PSEUDO_STEREO_MIN_WIDTH = 0.5;   // pseudo-stereo keeps some spread even with the width turned down

  function createStereoStage(context) {
    const input = context.createGain();
    input.channelCount = 2; input.channelCountMode = 'explicit'; input.channelInterpretation = 'speakers';   // mono arrives as L = R
    const splitter = context.createChannelSplitter(2);
    const mid = context.createGain(), side = context.createGain(), rightInverted = context.createGain();
    mid.gain.value = 0.5; side.gain.value = 0.5; rightInverted.gain.value = -1;
    input.connect(splitter);
    splitter.connect(mid, 0); splitter.connect(mid, 1);
    splitter.connect(side, 0); splitter.connect(rightInverted, 1); rightInverted.connect(side);
    const width = context.createGain(), sideSum = context.createGain(), sideInverted = context.createGain();
    sideInverted.gain.value = -1;
    side.connect(width); width.connect(sideSum);
    const pseudoHighpass = context.createBiquadFilter(), pseudoLowpass = context.createBiquadFilter();
    pseudoHighpass.type = 'highpass'; pseudoHighpass.frequency.value = PSEUDO_STEREO_LOW_HZ;
    pseudoLowpass.type = 'lowpass'; pseudoLowpass.frequency.value = PSEUDO_STEREO_HIGH_HZ;
    const pseudoDelay = context.createDelay(0.1), pseudo = context.createGain();
    pseudoDelay.delayTime.value = PSEUDO_STEREO_DELAY_SEC; pseudo.gain.value = 0;
    mid.connect(pseudoHighpass); pseudoHighpass.connect(pseudoLowpass); pseudoLowpass.connect(pseudoDelay); pseudoDelay.connect(pseudo); pseudo.connect(sideSum);
    sideSum.connect(sideInverted);
    const merger = context.createChannelMerger(2), output = context.createGain();
    mid.connect(merger, 0, 0); sideSum.connect(merger, 0, 0);
    mid.connect(merger, 0, 1); sideInverted.connect(merger, 0, 1);
    merger.connect(output);
    return { input, output, width, pseudo };
  }

  function applyStereo() {
    const { context, stereo } = audioGraph;
    const width = settings.audioOn ? settings.stereoWidth / 100 : 1;
    const pseudo = settings.audioOn && settings.pseudoStereo ? PSEUDO_STEREO_AMOUNT * Math.max(width, PSEUDO_STEREO_MIN_WIDTH) : 0;
    stereo.width.gain.setTargetAtTime(width, context.currentTime, 0.02);
    stereo.pseudo.gain.setTargetAtTime(pseudo, context.currentTime, 0.02);
  }

  // The popup's Stereo width slider and Pseudo-stereo toggle.
  function buildStereoControls() {
    const widthLabel = document.createElement('label');
    widthLabel.className = 'cc-panel-head';
    const widthValue = document.createElement('span');
    widthValue.dataset.stereoWidthValue = '';
    widthLabel.append('Stereo width', widthValue);
    widthLabel.title = 'How far the sound spreads between the speakers: 0% is mono, 100% as recorded';
    const widthSlider = document.createElement('input');
    widthSlider.type = 'range'; widthSlider.className = 'player-volume-slider delve-slider'; widthSlider.dataset.stereoWidth = ''; widthSlider.title = widthLabel.title;
    widthSlider.min = STEREO_WIDTH_RANGE.min; widthSlider.max = STEREO_WIDTH_RANGE.max; widthSlider.step = STEREO_WIDTH_RANGE.step;
    widthSlider.addEventListener('input', () => setSettings({ stereoWidth: Number(widthSlider.value) }));
    const pseudoHead = document.createElement('div');
    pseudoHead.className = 'cc-panel-head';
    const pseudoToggle = document.createElement('button');
    pseudoToggle.type = 'button'; pseudoToggle.className = 'popup-toggle-btn'; pseudoToggle.dataset.pseudoStereo = '';
    pseudoToggle.addEventListener('click', () => setSettings({ pseudoStereo: !settings.pseudoStereo }));
    pseudoHead.append('Pseudo-stereo', pseudoToggle);
    pseudoHead.title = 'Spreads a mono tape across both speakers; it still sounds the same in mono';
    return [widthLabel, widthSlider, pseudoHead];
  }

  function syncStereoControls(panel) {
    const slider = panel.querySelector('input[data-stereo-width]');
    slider.value = settings.stereoWidth;
    slider.style.setProperty('--volume-pct', (settings.stereoWidth - STEREO_WIDTH_RANGE.min) / (STEREO_WIDTH_RANGE.max - STEREO_WIDTH_RANGE.min) * 100 + '%');
    panel.querySelector('[data-stereo-width-value]').textContent = settings.stereoWidth + '%';
    const toggle = panel.querySelector('[data-pseudo-stereo]');
    toggle.textContent = settings.pseudoStereo ? 'On' : 'Off';
    toggle.setAttribute('aria-pressed', String(settings.pseudoStereo));
    toggle.classList.toggle('popup-toggle-btn--on', settings.pseudoStereo);
  }
  // ---------------------------------------------------------------------------
  // Audio: Hold level. Freezes Leveling's gain for the show playing now, until the stream changes or Leveling goes off.
  // Bumps keep leveling. Not saved: a reload releases it.
  // ---------------------------------------------------------------------------
  let levelHold = null;   // { url } of the stream it was set on, otherwise null

  const levelHoldKeeps = nextStreamUrl => !!levelHold && !!audioGraph && audioGraph.leveling && levelHold.url === nextStreamUrl;
  const formatGainDb = db => (db > 0 ? '+' : '') + db.toFixed(1) + ' dB';

  function releaseLevelHold() {
    if (!levelHold) return;
    levelHold = null;
    syncAudioPanel();
  }

  function toggleLevelHold() {
    if (levelHold) { releaseLevelHold(); return; }
    if (!audioGraph || !audioGraph.leveling || !audioStreamUrl) return;
    levelHold = { url: audioStreamUrl };
    syncAudioPanel();
  }

  // The popup's Hold level row, under Leveling. Its label shows the held gain.
  function buildLevelHoldControls() {
    const head = document.createElement('div');
    head.className = 'cc-panel-head';
    const label = document.createElement('span');
    label.dataset.levelHoldLabel = '';
    const toggle = document.createElement('button');
    toggle.type = 'button'; toggle.className = 'popup-toggle-btn'; toggle.dataset.levelHold = '';
    toggle.addEventListener('click', toggleLevelHold);
    head.append(label, toggle);
    head.title = 'Keeps the show at the level it has now, until the next show (bumps still level)';
    return [head];
  }

  function syncLevelHoldControls(panel) {
    const held = !!levelHold;
    panel.querySelector('[data-level-hold-label]').textContent = held ? 'Hold level · ' + formatGainDb(levelers.tape.gainDb) : 'Hold level';
    const toggle = panel.querySelector('[data-level-hold]');
    toggle.textContent = held ? 'On' : 'Off';
    toggle.disabled = !held && !(audioGraph && audioGraph.leveling && audioStreamUrl);
    toggle.setAttribute('aria-pressed', String(held));
    toggle.classList.toggle('popup-toggle-btn--on', held);
  }
  // ---------------------------------------------------------------------------
  // Cable box (?cablebox): the site's video fills the window. 78-cablebox-keys.js says what each key does;
  // the rest do nothing. The mouse is in 81-cablebox-mouse.js. Nothing else of Delve runs here.
  // ---------------------------------------------------------------------------
  function startCableBox() {
    const LINEUP_URL = 'https://data.spelunkr.tv/lineup.json';
    const LINEUP_WAIT_MS = 20000;
    const LINEUP_RETRY_DELAYS_MS = [2000, 5000, 15000, 30000, 60000];
    const SITE_LAST_CHANNEL_KEY = 'spelunkr-last-channel';
    const SITE_DIAL_DIGITS = 3;   // the site tunes at once when this many digits are typed
    const CURSOR_IDLE_MS = 3000;
    const SCHEDULE_DELAY_MS = 5000;   // the guide's listings load once the channel has had time to start
    const CABLE_BOX_CSS = `
html.delve-cablebox, html.delve-cablebox body { background: #000 !important; overflow: hidden !important; }
/* The look of every Cable box screen; the palette colors here are Topaz Blue's, and the kept palette replaces them.
   The Cable box screen is --cb-width by --cb-height, centered in the room there is (the window, less the touch bar on a phone, 98): all of it, or the chosen aspect ratio.
   --cb-u is 1% of its height, less when narrower than 4:3. */
html.delve-cablebox {
  --cb-window-height: 100vh; --cb-room-width: 100vw; --cb-room-height: var(--cb-window-height);
  --cb-width: var(--cb-room-width); --cb-height: var(--cb-room-height);
  --cb-left: calc((var(--cb-room-width) - var(--cb-width)) / 2); --cb-top: calc((var(--cb-room-height) - var(--cb-height)) / 2);
  --cb-right: calc(100vw - var(--cb-left) - var(--cb-width)); --cb-bottom: calc(var(--cb-window-height) - var(--cb-top) - var(--cb-height));
  --cb-center-x: calc(var(--cb-room-width) / 2); --cb-center-y: calc(var(--cb-room-height) / 2);
  --cb-u: min(var(--cb-height) / 100, var(--cb-width) * 0.0075);
  --cb-font: Verdana, Geneva, sans-serif; --cb-weight: normal;
  --cb-text: #cfe9f6;
  --cb-bar: #094071; --cb-divider: #03060c; --cb-info-dark: #16272f; --cb-info-light: #376594; --cb-info-text: #e6e8ea;
  --cb-program: #033e6e; --cb-movie: #3a2050; --cb-marathon: #17503a; --cb-mature: #5a1f2b; --cb-offline: #3d444c; --cb-offline-text: #aebac2; --cb-button: #385c95; --cb-channel: #89aad1; --cb-channel-text: #040e28;
  --cb-channel-edge: color-mix(in srgb, var(--cb-channel), #fff 80%);
  --cb-text-shadow: calc(var(--cb-u) * 0.12) calc(var(--cb-u) * 0.25) calc(var(--cb-u) * 0.25) rgb(0 0 0 / 0.75);   /* light text only */
  --cb-line: #89aad1; --cb-reaction: #67a7f3; --cb-highlight: #f5f6b6; --cb-highlight-text: #060801;
  --cb-hints-top: #396192; --cb-hints-bottom: #203649;
  --cb-size-name: calc(var(--cb-u) * 8); --cb-size-text: calc(var(--cb-u) * 3.8);
  --cb-size-hint: calc(var(--cb-u) * 2.8);
  --cb-divider-width: calc(var(--cb-u) * 0.7); --cb-line-width: calc(var(--cb-u) * 0.35);
  --cb-header-height: 43.4%; --cb-header-rows: 44.7% 1fr; --cb-picture-width: calc(var(--cb-width) * 0.398); --cb-actions-height: 22.4%;
  --cb-text-left: calc(var(--cb-width) * 0.06); --cb-text-right: calc(var(--cb-picture-width) + var(--cb-u));   /* clear of the picture */
  --cb-bar-padding: 0 var(--cb-text-right) calc(var(--cb-u) * 2) var(--cb-text-left); --cb-bar-gap: calc(var(--cb-u) * 1.2);
  --cb-info-padding: calc(var(--cb-u) * 0.4) var(--cb-text-right) 0 var(--cb-text-left); --cb-info-gap: 0 calc(var(--cb-u) * 2); --cb-info-line-height: 1.2;
  --cb-heading-icon-size: 1.2em; --cb-heading-icon-gap: 0.3em; --cb-cell-indent: calc(var(--cb-u) * 0.5);
  --cb-list-icon-size: 1.3em; --cb-list-icon-gap: calc(var(--cb-u) * 3.4); --cb-list-indent: calc(var(--cb-u) * 1.9);
  --cb-edge-width: calc(var(--cb-u) * 0.55); --cb-tick-width: calc(var(--cb-u) * 0.5);
}
html.delve-cablebox.delve-cablebox-aspect { --cb-width: min(var(--cb-room-width), var(--cb-room-height) * var(--cb-aspect)); --cb-height: min(var(--cb-room-height), var(--cb-room-width) / var(--cb-aspect)); }
html.delve-cablebox body { visibility: hidden !important; }
html.delve-cablebox body > [class^="delve-cablebox-"] { text-shadow: var(--cb-text-shadow); }   /* not the one the site's theme puts on body */
html.delve-cablebox body > :is(.delve-cablebox-volume, .delve-cablebox-status) { text-shadow: none; }
.delve-cablebox-icons { display: inline-flex; align-items: center; gap: 0.2em; }
.delve-cablebox-badge { flex: none; height: 1.12em; filter: drop-shadow(var(--cb-text-shadow)); }
:is(.delve-cablebox-icons, .delve-cablebox-badge)[hidden] { display: none; }
.delve-cablebox-more-icon { width: calc(var(--cb-u) * 3.6); height: calc(var(--cb-u) * 3.6); filter: drop-shadow(var(--cb-text-shadow)); }
/* The name sits a little above the clock's line. */
:is(.delve-cablebox-guide-name, .delve-cablebox-main-name, .delve-cablebox-program-name, .delve-cablebox-list-name, .delve-cablebox-favorites-name, .delve-cablebox-keybindings-name, .delve-cablebox-search-name) {
  position: relative; top: calc(var(--cb-u) * -1.3);
}
html.delve-cablebox .stage-video-wrap {
  visibility: visible !important; position: fixed !important; inset: var(--cb-top) var(--cb-right) var(--cb-bottom) var(--cb-left) !important; z-index: 2147483646 !important;
  width: var(--cb-width) !important; height: var(--cb-height) !important; min-height: 0 !important; max-width: none !important; max-height: none !important;
  margin: 0 !important; padding: 0 !important; border: 0 !important; border-radius: 0 !important;
  box-shadow: none !important; transform: none !important; aspect-ratio: auto !important; background: #000 !important;
}
/* The picture in the header the guide, menus and program screens share. */
html.delve-cablebox:is(.delve-cablebox-guide-open, .delve-cablebox-main-open, .delve-cablebox-program-open, .delve-cablebox-airtimes-open, .delve-cablebox-list-open) .stage-video-wrap {
  left: calc(var(--cb-left) + var(--cb-width) - var(--cb-picture-width)) !important; top: var(--cb-top) !important; right: auto !important; bottom: auto !important;
  width: var(--cb-picture-width) !important; height: calc(var(--cb-height) * 0.434) !important; box-sizing: border-box !important;
}
html.delve-cablebox :is(.stage-video-wrap, .stage-pic) > * { visibility: hidden !important; }
html.delve-cablebox :is(.stage-video-wrap, .stage-pic) > :is(.stage-video, .bump-renderer, .up-next-card) { visibility: visible !important; }
html.delve-cablebox :is(.stage-video-wrap, .stage-pic) > .stage-video {
  position: absolute !important; inset: 0 !important; width: 100% !important; height: 100% !important;
  object-fit: contain !important; background: #000 !important;
}
html.delve-cablebox .stage-video-wrap.switching .stage-video { visibility: hidden !important; }
html.delve-cablebox, html.delve-cablebox * { cursor: default !important; }
html.delve-cablebox:not(.delve-cablebox-idle) a[href] { cursor: pointer !important; }
html.delve-cablebox.delve-cablebox-idle, html.delve-cablebox.delve-cablebox-idle * { cursor: none !important; }
`;

    root.classList.add('delve-cablebox');
    const style = document.createElement('style');
    style.textContent = CABLE_BOX_CSS;
    root.appendChild(style);

    const currentChannelId = () => decodeURIComponent(location.pathname.split('/')[1] || '');
    function hiddenChannelIds() {
      try {
        const raw = GM_getValue('settings', null);
        const saved = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (!saved || saved.hideChannelsOn !== true || !Array.isArray(saved.hiddenChannels)) return [];
        return saved.hiddenChannels.filter(id => typeof id === 'string');
      } catch (e) { return []; }
    }

    // Start on the site's Watch screen for the Startup Channel or the site's last one; replacing the address adds no history entry, so Back leaves.
    let siteLastChannel = null;
    try { siteLastChannel = localStorage.getItem(SITE_LAST_CHANNEL_KEY); } catch (e) { /* storage blocked */ }
    const startupChannel = createCableStartupChannel({ savedSetting, keepSetting, hiddenChannelIds, visibleChannels: () => visibleChannels() });
    const startedOn = currentChannelId() ? '' : startupChannel.id();
    const firstChannelId = startedOn || siteLastChannel;
    if (!currentChannelId() && firstChannelId) {
      history.replaceState(history.state, '', '/' + encodeURIComponent(firstChannelId) + location.search + location.hash);
    }

    function getJSON(url) {
      return fetch(url)
        .then(response => { if (!response.ok) throw new Error('HTTP ' + response.status); return response.json(); })
        .catch(err => {
          if (typeof GM_xmlhttpRequest !== 'function') throw err;
          return new Promise((resolve, reject) => GM_xmlhttpRequest({
            method: 'GET', url, responseType: 'json',
            onload: r => {
              if (r.status >= 300) return reject(new Error('HTTP ' + r.status));
              try { resolve(typeof r.response === 'string' ? JSON.parse(r.response) : r.response); }
              catch (e) { reject(e); }
            },
            onerror: reject,
          }));
        });
    }
    async function loadLineup() {
      for (let failures = 0; ; failures++) {
        try {
          const lineup = await cableWithinTime(getJSON(LINEUP_URL), LINEUP_WAIT_MS);
          if (!lineup || !Array.isArray(lineup.channels)) throw new Error('no channels');
          return lineup;
        } catch (err) {
          if (failures === LINEUP_RETRY_DELAYS_MS.length) throw err;
          await new Promise(resolve => setTimeout(resolve, LINEUP_RETRY_DELAYS_MS[failures]));
        }
      }
    }
    let subtitlesPath = '';
    const schedule = startCableSchedule(getJSON, () => subtitlesPath);
    const keys = createCableKeys({ savedKeys: savedSetting('cableBoxKeys'), keep: changed => keepSetting('cableBoxKeys', changed) });
    const favorites = createCableFavorites();
    const seriesTitles = createCableSeriesTitles({ schedule, isOn: () => guideSetup.usesSeriesTitles() });
    const mouseInput = startCableMouseInput({ keptKey, keepSetting, hideMouseChanged: () => showCursor() });
    const keyLines = createCableKeyLines({ keys, mouseInput, openKeyList: () => keyList.open() });
    const screenTimes = createCableScreenTimes({ keptKey, keepSetting });
    const banner = startCableBanner(schedule, keyLines, favorites, seriesTitles, screenTimes);
    const videoControls = startCableVideoControls({ hideBanner: () => banner.hide() });
    let dialOrder = null;   // [{ id, dial, name, versions, description, color, logomark, family }] in dial order
    const visibleChannels = () => (dialOrder ? dialOrder.filter(channel => hiddenChannelIds().indexOf(channel.id) === -1) : []);
    const comparisonBy = createCableChannelSorter(favorites);
    const guideSetup = createCableGuideSetup({ keptKey, keepSetting, comparisonBy });
    const hasReminder = (channel, program) => [program, ...(program.shows || [])].some(each => reminders.find(channel, each));
    const guide = startCableGuide({
      schedule, seriesTitles, guideSetup, visibleChannels, currentChannelId, favorites, hasReminder, keys, keyLines, watch: watchChannel,
      showInfo: (channel, program) => programView.open(channel, program),
    });
    // Guide colors: the kept palette is saved in Delve's settings; Guide Colors Setup previews others on the way.
    function keptKey(name, choices, defaultKey = choices[0].key) {
      try {
        const raw = GM_getValue('settings', null);
        const saved = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (saved && choices.some(choice => choice.key === saved[name])) return saved[name];
      } catch (e) { /* unreadable settings: the default */ }
      return defaultKey;
    }
    function savedSetting(name) {
      try {
        const raw = GM_getValue('settings', null);
        const saved = typeof raw === 'string' ? JSON.parse(raw) : raw;
        return saved && saved[name];
      } catch (e) { return null; }   // unreadable settings: the defaults
    }
    const keptPaletteKey = () => keptKey('cableBoxPalette', cableBoxPalettes());
    function showPalette(key) {
      const palette = cableBoxPalettes().find(candidate => candidate.key === key) || cableBoxPalettes()[0];
      for (const name in palette.colors) root.style.setProperty('--cb-' + name, palette.colors[name]);
    }
    function keepSetting(name, value) {
      try {
        const raw = GM_getValue('settings', null);
        const saved = typeof raw === 'string' ? JSON.parse(raw) : raw;
        GM_setValue('settings', Object.assign(saved && typeof saved === 'object' ? saved : {}, { [name]: value }));
      } catch (e) { console.warn('[delve] could not save the Cable box setting ' + name, e); }
    }
    showPalette(keptPaletteKey());
    let aspectKey = keptKey('cableBoxAspect', cableBoxAspects());
    function showAspect(key) {
      const { ratio } = cableBoxAspects().find(aspect => aspect.key === key);
      root.classList.toggle('delve-cablebox-aspect', ratio !== null);
      if (ratio !== null) root.style.setProperty('--cb-aspect', ratio);
    }
    showAspect(aspectKey);
    // The clock is Delve's own 24-hour clock setting.
    const showClock24 = on => root.classList.toggle('delve-cablebox-clock24', on);
    showClock24(keptKey('clock24', [{ key: false }, { key: true }]));
    const sleepTimer = startCableSleepTimer({ onChange: () => mainMenu.render() });
    const commentsAndReactions = startCableCommentsAndReactions({ keptKey, keepSetting });
    const reminders = startCableReminders({
      schedule, savedReminders: () => savedSetting('cableBoxReminders'), keptKey, keepSetting, visibleChannels, currentChannelId, isAsleep: sleepTimer.isAsleep,
      beforeNotice: () => { if (keybindings.isCapturing()) keybindings.capture({ key: 'Escape' }); },
      closeScreens: () => { channelInput.cancel(); closeMenus(); [keyList, quickMenu, miniGuide].forEach(screen => screen.close()); },
      watch: watchChannel, changed: () => [guide, miniGuide, programView, mainMenu].forEach(screen => screen.render()),
    });
    const audioSetup = startCableAudioSetup({ keepSetting, onChange: () => mainMenu.render(), openAdvanced: () => mainMenu.openSubpage('advancedAudio') });
    const subtitles = startCableSubtitles({ showStatus: audioSetup.showStatus });
    const mainMenu = startCableMainMenu({
      keyLines,
      palettes: cableBoxPalettes(), keptPalette: keptPaletteKey, previewPalette: showPalette,
      keepPalette: key => keepSetting('cableBoxPalette', key),
      aspects: cableBoxAspects(), keptAspect: () => aspectKey,
      changeAspect: key => { aspectKey = key; showAspect(key); keepSetting('cableBoxAspect', key); },
      isClock24: () => root.classList.contains('delve-cablebox-clock24'),
      changeClock24: on => { showClock24(on); keepSetting('clock24', on); },
      sleepTimer, screenTimeSettings: screenTimes.settings, guideSettings: guideSetup.settings, reminderSettings: reminders.settings, commentSettings: commentsAndReactions.settings, subtitleSettings: subtitles.settings, mouseSettings: mouseInput.settings, startupSettings: startupChannel.settings, audioSettings: audioSetup.settings, advancedAudioSettings: audioSetup.advancedSettings,
      openTitleSearch: () => titleSearch.open(), openGuide: goBack => switchTo(guide, { goBack }), openChannelList: () => channelList.open(),
      openFavoritesSetup: () => favoritesSetup.open(), openKeybindings: () => keybindings.open(),
    });
    const updateCheck = createUpdateCheck(() => {});   // the quick menu asks when it opens
    updateCheck.start();
    const quickMenu = startCableQuickMenu({
      isUpdateAvailable: updateCheck.isAvailable,
      installUpdate: () => window.open(updateCheck.scriptUrl, '_blank', 'noopener,noreferrer'),
      openMainMenu: () => switchTo(mainMenu), openGuide: () => switchTo(guide),
      openSearch: () => switchTo(mainMenu, { page: 'search' }),
      openFavorites: () => switchTo(guide, { favoritesOnly: true }),
      openAudioSetup: () => switchTo(mainMenu, { page: 'audio' }),
      exitCableBox: () => location.assign(location.pathname),   // the same channel on the normal site
    });
    const closeMenus = () => [sendReactions, programView, airtimes, titleSearch, channelList, favoritesSetup, keybindings, guide, mainMenu].forEach(screen => screen.close());
    function switchTo(screen, options) {
      closeMenus();
      screen.open(options);
    }
    const programView = startCableProgramView({
      keyLines, schedule, seriesTitles, favorites, reminders, openAirtimes: (airing, goBack) => airtimes.open(airing, goBack),
      openListings: (channel, goBack) => channelList.open({ channel, goBack }), closed: () => guide.refreshChannels(),
      watch: channel => {
        [guide, miniGuide, titleSearch, channelList, mainMenu].forEach(screen => screen.close());
        watchChannel(channel);
      },
    });
    const showInfoFromMenu = (channel, program, goBack) => programView.open(channel, program, { backLabel: 'Go back to the previous screen', goBack });
    const titleSearch = startCableTitleSearch({ keyLines, schedule, seriesTitles, visibleChannels, showInfo: showInfoFromMenu });
    const channelList = startCableChannelList({ keyLines, schedule, seriesTitles, visibleChannels, currentChannelId, showInfo: showInfoFromMenu });
    const favoritesSetup = startCableFavoritesSetup({ keyLines, visibleChannels, favorites, comparisonBy });
    const keybindings = startCableKeybindings({ keys });
    const airtimes = startCableAirtimes({ keyLines, schedule, seriesTitles, visibleChannels, showInfo: showInfoFromMenu });
    const miniGuide = startCableMiniGuide({
      schedule, seriesTitles, guideSetup, visibleChannels, currentChannelId, favorites, hasReminder, keyLines, screenTimes, watch: watchChannel,
      showInfo: (channel, program) => programView.open(channel, program),
      isCovered: () => [programView, airtimes, channelList, keyList].some(screen => screen.isOpen()),
    });
    loadLineup()
      .then(lineup => {
        subtitlesPath = typeof lineup.subtitles === 'string' ? lineup.subtitles : '';
        dialOrder = lineup.channels
          .filter(channel => channel && typeof channel.id === 'string' && Number.isInteger(channel.dial) && !channel.comingSoon)
          .sort((a, b) => a.dial - b.dial)
          .map(channel => ({
            id: channel.id, dial: channel.dial, name: typeof channel.name === 'string' ? channel.name : '',
            versions: Array.isArray(channel.versions) ? channel.versions : [],
            description: typeof channel.description === 'string' ? channel.description : '',
            color: typeof channel.color === 'string' ? channel.color : '', logomark: channel.logomark || null, family: channel.family,
          }));
        guide.render();
        setTimeout(() => schedule.load(), SCHEDULE_DELAY_MS);
        if (!dialOrder.length) throw new Error('no channels');
        const startupIsGone = !!startedOn && currentChannelId() === startedOn && !dialOrder.some(channel => channel.id === startedOn);
        if (!currentChannelId() || startupIsGone) {
          const last = startupIsGone && dialOrder.find(channel => channel.id === siteLastChannel);
          const first = last || dialOrder.find(channel => hiddenChannelIds().indexOf(channel.id) === -1);
          if (first) location.replace('/' + encodeURIComponent(first.id) + location.search + location.hash);
          return;
        }
        guardHiddenChannel();
        const current = dialOrder.find(channel => channel.id === currentChannelId());
        if (current && hiddenChannelIds().indexOf(current.id) === -1 && currentScreen() === 'watching') banner.show(current);
      })
      .catch(() => console.warn('[delve] data.spelunkr.tv lineup.json not loaded; Cable box channel keys unavailable'));

    const lastChannel = createCableLastChannel({ visibleChannels, currentChannelId });
    // The site's own direct dial: typed digits tune that channel.
    function tune(dial) {
      lastChannel.remember();
      for (const key of String(dial).padStart(SITE_DIAL_DIGITS, '0')) {
        document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      }
    }
    function nextVisibleChannel(direction, isWanted = () => true) {
      if (!dialOrder) return null;
      const hidden = hiddenChannelIds();
      const count = dialOrder.length;
      let index = dialOrder.findIndex(channel => channel.id === currentChannelId());
      if (index === -1) index = direction > 0 ? -1 : 0;
      for (let step = 1; step <= count; step++) {
        const channel = dialOrder[((index + direction * step) % count + count) % count];
        if (hidden.indexOf(channel.id) === -1 && isWanted(channel)) return channel;
      }
      return null;
    }
    function changeChannel(direction) {
      const channel = nextVisibleChannel(direction);
      if (!channel || channel.id === currentChannelId()) return;
      tune(channel.dial);
      banner.show(channel, true);
    }

    // Enter in the guide: tune the highlighted channel, or just show the banner when it is already on.
    function watchChannel(channel) {
      if (channel.id !== currentChannelId()) tune(channel.dial);
      banner.show(channel, channel.id !== currentChannelId());
    }

    function nextFavorite() {
      const favorite = nextVisibleChannel(1, channel => favorites.has(channel.id));
      const current = visibleChannels().find(channel => channel.id === currentChannelId());
      if (favorite) watchChannel(favorite);
      else if (current) banner.showMessage(current, 'No favorite channels');
    }

    function goToLastChannel() {
      const last = lastChannel.channel(), current = visibleChannels().find(channel => channel.id === currentChannelId());
      if (last) watchChannel(last);
      else if (current) banner.showMessage(current, 'No last channel');
    }

    const sendReactions = startCableSendReactions();
    const keyList = startCableKeyList({ keys, mouseInput, currentScreen, menuHasPages: mainMenu.hasPages });
    function currentScreen() {
      if (quickMenu.isOpen()) return 'quickMenu';
      if (programView.isOpen()) return programView.showsSeries() ? 'series' : programView.showsMarathon() ? 'marathon' : 'program';
      if (mainMenu.isOpen() && ![airtimes, titleSearch, keybindings, favoritesSetup, channelList].some(screen => screen.isOpen())) {
        return !mainMenu.isSettingsPage() ? 'menu' : mainMenu.hasButton() ? 'settingsWithButton' : 'settings';
      }
      const screens = { airtimes, titleSearch, keybindings, favoritesSetup, channelList, guide, miniGuide, reactions: sendReactions };
      return Object.keys(screens).find(name => screens[name].isOpen()) || 'watching';
    }

    const openListings = () => [favoritesSetup, channelList, miniGuide, guide].find(screen => screen.isOpen());
    const channelInput = startCableChannelInput({
      maxDigits: SITE_DIAL_DIGITS, banner,
      guide: {
        isOpen: () => !!openListings(),
        highlight: channel => openListings().highlight(channel),
      },
      channelNumbered: number => (guide.isOpen() && !channelList.isOpen() ? guide.listedChannels() : visibleChannels()).find(channel => channel.dial === number),
      watch: watchChannel,
    });
    const canTypeChannel = () => !!dialOrder && !(guide.isOpen() && guide.isLoading());

    function showInfo() {
      const current = dialOrder && dialOrder.find(channel => channel.id === currentChannelId());
      if (!current || hiddenChannelIds().indexOf(current.id) !== -1) return;
      banner.info(current);
    }

    // A hidden channel never plays: it moves on to the next visible one, or stays black when every channel is hidden.
    let watchedVideo = null, movedOffChannel = '';
    function guardHiddenChannel() {
      const video = document.querySelector('.stage-video');
      if (video && video !== watchedVideo) {
        watchedVideo = video;
        new MutationObserver(guardHiddenChannel).observe(video, { attributes: true, attributeFilter: ['src'] });
      }
      const channel = currentChannelId();
      if (hiddenChannelIds().indexOf(channel) === -1) return;
      if (video && video.getAttribute('src')) { video.pause(); video.removeAttribute('src'); video.load(); }
      if (!dialOrder || movedOffChannel === channel) return;
      movedOffChannel = channel;
      changeChannel(1);
    }
    new MutationObserver(() => {
      if (document.querySelector('.stage-video') !== watchedVideo) guardHiddenChannel();
      volume.refresh();
      audioSetup.refresh();
      subtitles.refresh();
    }).observe(root, { childList: true, subtree: true });

    // The site has a TAP FOR SOUND button (unseen here) while the browser blocks sound; the first click or key presses it.
    // Browsers don't count every key (Esc), and pause a video unmuted too soon.
    function turnSoundOn() {
      if (navigator.userActivation && !navigator.userActivation.isActive) return;
      audioSetup.resumeSound();
      const prompt = document.querySelector('.stage-sound-prompt');
      if (prompt && !volume.isMuted()) prompt.click();
    }

    // The volume Delve remembers for the normal site.
    function keptVolume() {
      try {
        const raw = GM_getValue('settings', null);
        const saved = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (saved && typeof saved.volume === 'number' && saved.volume >= 0 && saved.volume <= 1) return saved.volume;
      } catch (e) { /* unreadable settings: the default */ }
      return 0.5;
    }
    const volume = startCableVolume({
      keptVolume, keepVolume: value => keepSetting('volume', value), turnSoundOn,
      keptMuted: keptKey('cableBoxMuted', [{ key: false }, { key: true }]), keepMuted: isMuted => keepSetting('cableBoxMuted', isMuted),
    });

    // Capture on window runs before any of the site's listeners; the site sees only the digits Delve types.
    const UP_DOWN_AND_PAGES = ['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown'];   // these repeat while held, even where Left and Right don't
    const WATCHING_ACTIONS = {
      miniGuide: () => { sendReactions.close(); if (miniGuide.open()) banner.hide(); },
      guide: () => { sendReactions.close(); banner.hide(); guide.open(); },
      banner: showInfo,
      nextFavorite,
      lastChannel: goToLastChannel,
      holdLevel: audioSetup.pressHoldKey,
      subtitles: subtitles.pressKey,
      react: sendReactions.toggle,
    };
    function openQuickMenu() {
      channelInput.cancel();
      banner.hide();
      miniGuide.close();
      sendReactions.close();
      quickMenu.open();
    }
    const BROWSER_NAVIGATION_KEYS = ['BrowserBack', 'BrowserForward'];
    function blockKey(event) {
      if (event.isTrusted) videoControls.watchHeldKey(event);
      if (!event.isTrusted || sleepTimer.takesInput(event)) return;
      event.stopImmediatePropagation();
      sleepTimer.countAsActivity(event);
      const browserShortcut = event.ctrlKey || event.altKey || event.metaKey || /^F\d+$/.test(event.key)
        || BROWSER_NAVIGATION_KEYS.indexOf(event.key) !== -1;
      if (browserShortcut) return;
      event.preventDefault();
      if (event.type !== 'keydown') return;
      const once = !event.repeat;
      const searching = titleSearch.isOpen() && ![programView, airtimes, quickMenu].some(screen => screen.isOpen());
      const typesCharacter = searching && titleSearch.isTyping() && event.key.length === 1;
      if (reminders.isOpen()) {
        if (typesCharacter || volume.key(keys.actionFor('Everywhere', event), once)) return;
        turnSoundOn();
        if (once) reminders.key(keys.menuKey(event));
        return;
      }
      if (keybindings.isCapturing()) {
        if (once) keybindings.capture(event);
        return;
      }
      if (miniGuide.isOpen()) miniGuide.keepOpen();
      const name = keys.menuKey(event);
      const everywhereAction = typesCharacter ? '' : keys.actionFor('Everywhere', event);
      if (!searching && volume.key(everywhereAction, once)) return;
      turnSoundOn();
      if (keyList.isOpen()) {
        if (once && (everywhereAction === 'showKeys' || name === 'Escape')) keyList.close();
        return;
      }
      if (everywhereAction === 'showKeys') {
        if (once) { channelInput.cancel(); keyList.open(); }
        return;
      }
      const isMove = name.startsWith('Arrow') || name.startsWith('Page');
      if (quickMenu.isOpen()) {
        if (once) quickMenu.key(name);
        return;
      }
      if (everywhereAction === 'quickMenu') {
        if (once) openQuickMenu();
        return;
      }
      if (programView.isOpen()) {
        if (once) programView.key(name);
        return;
      }
      if (airtimes.isOpen()) {
        if (once || UP_DOWN_AND_PAGES.includes(name)) airtimes.key(name);
        return;
      }
      if (searching) {
        if (once || event.key === 'Backspace' || (isMove && !typesCharacter)) titleSearch.key(name, event.key);
        return;
      }
      if (keybindings.isOpen()) {
        if (once || UP_DOWN_AND_PAGES.includes(name)) keybindings.key(name);
        return;
      }
      if (mainMenu.isOpen() && !channelList.isOpen() && !favoritesSetup.isOpen()) {
        if (once || mainMenu.repeats(name)) mainMenu.key(name);
        return;
      }
      if (once && canTypeChannel() && channelInput.key(openListings() ? name : event.key)) return;
      if (favoritesSetup.isOpen()) {
        if (once || UP_DOWN_AND_PAGES.includes(name)) favoritesSetup.key(name);
        return;
      }
      if (channelList.isOpen()) {
        if (once || isMove) channelList.key(name);
        return;
      }
      if (guide.isOpen()) {
        if (once || isMove) guide.key(name);
        return;
      }
      const action = keys.actionFor('Watching', event);
      if (miniGuide.isOpen()) {
        const used = (once || isMove) && miniGuide.key(name);
        if (once && !used && action === 'guide') { miniGuide.close(); guide.open(); }
        return;
      }
      if (sendReactions.isOpen() && action !== 'react' && sendReactions.key(name, once)) return;
      if (once && name === 'Escape') banner.hide();
      if (videoControls.key(action, event.key, once)) return;
      if (action === 'channelUp' || action === 'channelDown') changeChannel(action === 'channelUp' ? 1 : -1);
      else if (once && WATCHING_ACTIONS[action]) WATCHING_ACTIONS[action]();
    }
    ['keydown', 'keypress', 'keyup'].forEach(type => window.addEventListener(type, blockKey, true));

    // The mouse presses a menu key on the current screen.
    function pressKey(name) {
      if (reminders.isOpen()) {
        reminders.key(name);
        return;
      }
      if (keyList.isOpen()) {
        if (name === 'Escape') keyList.close();
        return;
      }
      const LISTINGS = { favoritesSetup, channelList, guide, miniGuide };
      const SCREENS = { ...LISTINGS, quickMenu, reactions: sendReactions, airtimes, titleSearch, keybindings,
        program: programView, marathon: programView, series: programView, menu: mainMenu, settings: mainMenu, settingsWithButton: mainMenu };
      const current = currentScreen();
      if (name === 'Escape' && LISTINGS[current] && canTypeChannel() && channelInput.key(name)) return;
      if (SCREENS[current]) SCREENS[current].key(name, name);
    }
    const frontScreen = () => (reminders.isOpen() ? (reminders.isNotice() ? 'reminderNotice' : 'reminderChoice') : keyList.isOpen() ? 'keyList' : currentScreen());
    const PAGED_SCREENS = { guide, channelList, titleSearch, airtimes, favoritesSetup, keybindings, series: programView, marathon: programView, menu: mainMenu, settings: mainMenu, settingsWithButton: mainMenu };
    // The wheel. These screens have no page keys, or ones that move the highlight.
    function turnPage(direction) {
      const OWN_PAGES = { menu: mainMenu, settings: mainMenu, settingsWithButton: mainMenu, channelList, titleSearch, airtimes, favoritesSetup, series: programView };
      const screen = OWN_PAGES[currentScreen()];
      if (screen) screen.turnPage(direction);
      else pressKey(direction > 0 ? 'PageDown' : 'PageUp');
    }
    const isOverPicture = () => ![guide, mainMenu, programView, airtimes, titleSearch, channelList, favoritesSetup, keybindings].some(screen => screen.isOpen());
    const touchBar = startCableTouchBar({
      currentScreen: frontScreen, isOverPicture,
      hasPages: () => { const screen = PAGED_SCREENS[currentScreen()]; return !!screen && screen.hasPages(); },
      actions: {
        back: () => mouse.goBack(), menu: openQuickMenu, guide: () => (isOverPicture() ? WATCHING_ACTIONS.guide() : switchTo(guide)),
        info: () => (currentScreen() === 'watching' ? showInfo() : pressKey('Info')),
        channelUp: () => changeChannel(1), channelDown: () => changeChannel(-1), previousPage: () => turnPage(-1), nextPage: () => turnPage(1),
      },
    });
    const mouse = startCableMouse({
      touchBar,
      mouseInput, sleepTimer, turnSoundOn, waitsForSound: volume.waitsForSound, pressKey, openQuickMenu, showBanner: showInfo, hideBanner: () => banner.hide(), changeChannel, miniGuide, keybindings, titleSearch, turnPage,
      currentScreen: frontScreen,
      cancelChannelInput: channelInput.cancel,
    });

    let cursorTimer = 0;
    function showCursor() {
      root.classList.remove('delve-cablebox-idle');
      clearTimeout(cursorTimer);
      if (mouseInput.hidesMouse()) cursorTimer = setTimeout(() => root.classList.add('delve-cablebox-idle'), CURSOR_IDLE_MS);
    }
    window.addEventListener('mousemove', showCursor, true);
    showCursor();
  }
  function cableWithinTime(promise, ms) {
    let timer = 0;
    const timeLimit = new Promise((resolve, reject) => { timer = setTimeout(() => reject(new Error('no answer in time')), ms); });
    return Promise.race([promise, timeLimit]).finally(() => clearTimeout(timer));
  }
  // Cable Box Setup's aspect ratios; the first is the default and fills the window.
  function cableBoxAspects() {
    return [{ key: 'auto', name: 'Auto', ratio: null }, { key: '16:9', name: '16:9', ratio: 16 / 9 }, { key: '4:3', name: '4:3', ratio: 4 / 3 }];
  }
  // The guide color palettes: 13 sampled from an Explorer guide's Guide Colors Setup, then Delve's own; the first is the default.
  // Each sets the theme's palette colors; the guide's channel cells and grid lines take the menu's button border.
  // Program cells keep one blue in every palette.
  function cableBoxPalettes() {
    return [   // key (saved), name, top bar, panel top, panel bottom, button fill, button border, bottom strip top and bottom, text, floating reactions (the button border unless given)
      ['topaz-blue', 'Topaz Blue', '#094071', '#16272f', '#376594', '#385c95', '#89aad1', '#396192', '#203649', '#cfe9f6', '#67a7f3'],
      ['navy-blue', 'Navy Blue', '#202741', '#0c0f1c', '#272c59', '#333659', '#a1a6bb', '#2a2f53', '#151a2e', '#e0e2f0', '#8a98d2'],
      ['big-sky-blue', 'Big Sky Blue', '#205f82', '#051d26', '#195676', '#39799f', '#7aa7bc', '#1a5677', '#0e2f3d', '#cbe9f3', '#56b4e1'],
      ['peacock-blue', 'Peacock Blue', '#074151', '#17272f', '#40688e', '#345d81', '#87abc0', '#3d6a8b', '#1e3b4a', '#cee8ed', '#66b4e1'],
      ['pewter', 'Pewter', '#202741', '#0d1017', '#1e2137', '#3a3a4e', '#9ba0b4', '#1d2137', '#0e151c', '#dfe2ed', '#8392cc'],
      ['black-onyx', 'Black Onyx', '#4c5149', '#171c16', '#464b45', '#2e3032', '#a2a7a1', '#454a44', '#282823', '#e6e6e2', '#9fab9c'],
      ['eggplant', 'Eggplant', '#2f2b42', '#050c0f', '#17152e', '#3d394d', '#a7a3b5', '#19152a', '#0d0f15', '#e5e2ec', '#9b8eca'],
      ['purple-royale', 'Purple Royale', '#3b2251', '#161420', '#473257', '#53396a', '#ad9ec1', '#483059', '#261d33', '#e9ddf1', '#a985da'],
      ['burgundy', 'Burgundy', '#4a2131', '#140f10', '#482638', '#583340', '#b49ba7', '#492736', '#26161c', '#eedbe5', '#cc83a6'],
      ['mountain-silver', 'Mountain Silver', '#294853', '#141d1b', '#385862', '#435d6b', '#93a8b0', '#3b5662', '#202f35', '#d6e7ec', '#79b4ca'],
      ['arctic-silver', 'Arctic Silver', '#495d98', '#202b2f', '#5a70a7', '#6476a8', '#8c9dc2', '#5c70a5', '#343e50', '#d7e4f6', '#6d91e1'],
      ['evergreen', 'Evergreen', '#0a514a', '#041d15', '#064b40', '#08584f', '#83b8b4', '#064a40', '#072a22', '#c8eae6', '#62d9d0'],
      ['sage', 'Sage', '#416030', '#151f0f', '#375626', '#5a7640', '#93ab85', '#3a5627', '#1e2e13', '#e2ebd1', '#8bc967'],
      ['copper', 'Copper', '#5a341f', '#1c120c', '#7a4b2e', '#7d4d30', '#c9a288', '#744729', '#33200f', '#f5e3d4'],
      ['cherry-red', 'Cherry Red', '#661c22', '#1d0b0c', '#842b31', '#8a3036', '#cf9a9a', '#7c282e', '#360f12', '#f7dedd'],
      ['harvest-gold', 'Harvest Gold', '#57471a', '#1a160a', '#746026', '#766127', '#c8b782', '#6e5a22', '#2f270f', '#f4ecce'],
      ['dusty-rose', 'Dusty Rose', '#6b3550', '#1d1017', '#874868', '#8a4b6b', '#d0a4ba', '#7f4361', '#381b2a', '#f7dfeb'],
      ['hot-pink', 'Hot Pink', '#a80f63', '#2b0419', '#b81a70', '#c2207a', '#ff9ccf', '#b81a70', '#4d0a2e', '#ffe6f3'],
      ['tangerine', 'Tangerine', '#9c3f06', '#2a1002', '#a8470a', '#b3500f', '#ffb57a', '#a8470a', '#471c03', '#fff0e2'],
      ['slime-green', 'Slime Green', '#2c6a0c', '#0c1f04', '#317210', '#3a7d14', '#a6e86a', '#317210', '#143305', '#efffdc'],
      ['electric-violet', 'Electric Violet', '#4d1fa8', '#12052e', '#5c2cc0', '#6636cc', '#bfa3ff', '#5c2cc0', '#220d50', '#efe6ff'],
    ].map(([key, name, bar, panelTop, panelBottom, button, border, stripTop, stripBottom, text, reaction = border]) => ({ key, name, colors: {
      bar, 'info-dark': panelTop, 'info-light': panelBottom, button, channel: border,
      line: border, 'hints-top': stripTop, 'hints-bottom': stripBottom, text, reaction,
    } }));
  }
  if (/[?&]cablebox(=|&|$)/.test(location.search)) {
    startCableBox();
    return;
  }


  function applyPicture() {
    if (!settings.pictureOn) { root.removeAttribute('data-delve-picture'); return; }
    const { brightness, contrast, saturation, dim, pictureZoom, pictureWidth, pictureHeight, alignX, alignY } = settings;
    root.style.setProperty('--delve-picture-filter', `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%) brightness(${100 - dim}%)`);
    root.style.setProperty('--delve-picture-scale-x', pictureZoom * pictureWidth / 10000);
    root.style.setProperty('--delve-picture-scale-y', pictureZoom * pictureHeight / 10000);
    root.style.setProperty('--delve-picture-align', `${alignX}% ${alignY}%`);
    root.setAttribute('data-delve-picture', '');
    updatePictureCrop();
    syncPicturePanel();
  }
  // The crop box is the largest rectangle of the chosen shape that fits the video element, centered. The picture is scaled
  // to fill it (the overflow is clipped) or to fit inside it. The clip is in the element's own coordinates, before the scale.
  const NO_CROP = { cropScale: 1, insetX: 0, insetY: 0 };
  function pictureCropGeometry(video, cropKey = settings.pictureCrop, fitKey = settings.pictureCropFit) {
    const aspect = PICTURE_CROPS.find(([key]) => key === cropKey)[2];
    if (!aspect || !video || !video.videoWidth || !video.clientWidth || !video.clientHeight) return NO_CROP;
    const { clientWidth: frameWidth, clientHeight: frameHeight } = video;
    const pictureScale = Math.min(frameWidth / video.videoWidth, frameHeight / video.videoHeight);
    const pictureWidth = video.videoWidth * pictureScale, pictureHeight = video.videoHeight * pictureScale;
    const boxWidth = Math.min(frameWidth, frameHeight * aspect), boxHeight = boxWidth / aspect;
    const [widthRatio, heightRatio] = [boxWidth / pictureWidth, boxHeight / pictureHeight];
    const cropScale = fitKey === 'fit' ? Math.min(widthRatio, heightRatio) : Math.max(widthRatio, heightRatio);
    return { cropScale, insetX: (frameWidth - boxWidth / cropScale) / 2, insetY: (frameHeight - boxHeight / cropScale) / 2 };
  }
  function updatePictureCrop() {
    const crop = pictureCropGeometry(document.querySelector('video'));
    root.style.setProperty('--delve-picture-crop-scale', crop.cropScale);
    root.style.setProperty('--delve-picture-crop-clip', crop === NO_CROP ? 'none' : `inset(${crop.insetY}px ${crop.insetX}px)`);
    placeWatermark();
  }

  // ---------------------------------------------------------------------------
  // Layouts
  //   default  - the site's own layout
  //   wide     - full width; the guide fills the window height
  //   split    - 50/50: video column (with stage info) on one side, guide on the other
  //   adaptive - picks by window width
  // ---------------------------------------------------------------------------
  const SPLIT_MIN = 1400;      // px; Split needs at least this width, otherwise Wide
  const ADAPTIVE_MIN = 700;    // px; below this Adaptive uses Default
  const SITE_NARROW_MAX = 768; // px; at or below this the site is single-column and every layout steps aside

  function effectiveLayout() {
    const w = window.innerWidth;
    if (w <= SITE_NARROW_MAX) return 'default';
    switch (settings.layout) {
      case 'wide': return 'wide';
      case 'split': return w >= SPLIT_MIN ? 'split' : 'wide';
      case 'adaptive': return w < ADAPTIVE_MIN ? 'default' : (w < SPLIT_MIN ? 'wide' : 'split');
      default: return 'default';
    }
  }

  function applyLayout() {
    const eff = effectiveLayout();
    if (eff === 'default') root.removeAttribute('data-delve-layout');
    else root.setAttribute('data-delve-layout', eff);
    root.setAttribute('data-delve-side', settings.splitSide);
    syncDrawer();
  }

  // Wide and Split share the base rules. Row height is left to the site.
  const L = 'html[data-delve-layout]';
  const LAYOUT_CSS = `
/* The site's theme centers content in a 1392px column using gutters that grow with the window. Wide and Split use the
   whole window, so use the narrow gutter the theme uses on small screens. */
${L} .app--guide { --8s-gutter: 24px; }
${L} .app--guide, ${L} .app--watch { border-left: 0; border-right: 0; }
/* (F28) Minimum layout height: below 760px the page scrolls instead of squeezing everything (the card, the video, the guide rows). */
${L} { --delve-h: max(100vh, 760px); }
${L} .app--guide { height: var(--delve-h); min-height: 0; overflow: hidden; }
${L} .stage--guide .stage-info-col { min-height: 0; overflow-y: auto; padding-top: 8px; padding-bottom: 0; }
${L} .stage--guide .guide-info-credits:empty { display: none; }
${L} .stage--guide .guide-info-description { margin-bottom: 6px; }
/* Keep WATCH / VIEW CHANNEL reachable in short windows. */
/* (F27) A footer bar: it takes the card's own background, so the text that scrolls under it does not show through the gaps
   between the buttons (it used to be drawn over "Up next" like a glitch). */
${L} .stage--guide .guide-actions { position: sticky; bottom: -9px; z-index: 2; margin: auto -18px -9px; padding: 6px 18px 15px; background: inherit; overflow: hidden; flex: none; }   /* flush with the card's padding (18px side, 9px bottom in Wide and Split); margin-top: auto keeps the bar at the bottom */
/* The bar covers the card's stepped ring at its sides and bottom: draw the ring again over it. The top band lies above the bar and is cut off by its overflow. */
${L} .stage--guide .guide-actions::before { content: ''; position: absolute; inset: -8px 0 0; box-shadow: var(--8s-ring, none); pointer-events: none; }
${L} .tv-grid { min-height: 0; }
${L} .app--guide .grid-row.active .grid-channel-num::after { content: ' \\25B6'; color: var(--gold); font-size: .8em; }
${L} .app--guide .prevue-header-clock { white-space: nowrap; }
/* Only guide view, watch mode and channel mode (.app--watch.app--channel), not the other pages. */
${L} .app--guide *, ${L} .app--watch * { scrollbar-width: thin; }
/* Default layout: keep the page scrollbar's room so the width does not jump between Guide, Watch and Channel (T1). */
html:not([data-delve-layout]):has(.app--guide, .app--watch) { scrollbar-gutter: stable; }
${L} .app--guide ::-webkit-scrollbar, ${L} .app--watch ::-webkit-scrollbar { width: 10px; height: 10px; }
${L} .app--guide ::-webkit-scrollbar-track, ${L} .app--watch ::-webkit-scrollbar-track { background: transparent; }

/* Wide: video and info above the guide, capped at 44% of the window height. Spacing follows an 8px rule: the app's gap
   supplies 8px between header, stage, guide and footer; the guide's frame is drawn 8px outside its box, so its margins
   are 8px larger. The video column is the site's default size: 42% of the width, at most 600px. */
html[data-delve-layout="wide"] .app--guide { gap: 8px; }
/* .app--guide is needed for specificity: the theme's "html.theme-8s .stage" padding and ".tv-grid" margin load later
   with the same specificity. */
html[data-delve-layout="wide"] .app--guide .stage--guide { flex: 0 0 auto; max-height: max(calc(var(--delve-h) * .44), 390px); min-height: 0; overflow: hidden; padding: 0; margin: 0 8px; }
html[data-delve-layout="wide"] .stage--guide .stage-video-col { flex: 0 0 min(600px, 42%); min-height: 0; overflow: hidden; }
html[data-delve-layout="wide"] .app--guide .tv-grid { flex: 1 1 0; margin: 8px 16px; }
/* Same 8px frames as Split; the guide already draws its frame outward. */
html[data-delve-layout="wide"] .stage--guide .stage-video-col { padding: 8px; box-shadow: var(--8s-ring); }
/* (F27) The site keeps the video 16:9 with padding-top: 56.25%, which cannot shrink, so when the stage is capped (44vh, short windows) the
   video pushed its controls bar out of the panel (8 of 23 px left at 1280x700). A real 16:9 box instead: same size when there is room,
   and it shrinks (the video letterboxes) when there is not. */
html[data-delve-layout="wide"] .app--guide .stage--guide .stage-video-wrap { padding-top: 0; height: auto; aspect-ratio: 16 / 9; flex: 1 1 auto; min-height: 0; }
html[data-delve-layout="wide"] .stage--guide .stage-info-col { padding: 8px 18px 9px; }

/* Channel mode: player and channel panel side by side. Wide and Split behave the same: they fit the window without
   scrolling. The theme caps the player's width and centers it; let the player column fill the space instead (the video
   letterboxes). The channel panel supplies the 8px gap with its own left margin. */
html[data-delve-layout] .app--channel { height: var(--delve-h); min-height: 0; overflow: hidden; gap: 8px; }
html[data-delve-layout] .app--channel .screen-row--channel { flex: 1 1 0; min-height: 0; padding: 0 8px; }
html[data-delve-layout] .app--channel .stage--watch { min-width: 0; min-height: 0; height: calc(var(--delve-h) - 100px); }   /* header 48 + footer 36 + three 8px gaps; explicit so it can animate */
html[data-delve-layout] .app--channel .stage--watch .stage-video-col { flex: 1 1 100%; min-height: 0; padding: 8px; box-shadow: var(--8s-ring); }
html[data-delve-layout] .app--channel .stage--watch .stage-video-wrap { padding-top: 0; min-height: 0; }

/* Watch mode (channel mode is .app--watch.app--channel, handled above): the video stage fills the screen (window height
   minus header and two 8px gaps) and the whole guide is rendered below, so the page scrolls to it. Wide and Split are the
   same. The video keeps its shape with black bars inside its frame. Guide margins are 8px larger than the visible gap
   because its frame is drawn outside its box. */
html[data-delve-layout] .app--watch:not(.app--channel) { gap: 8px; }
html[data-delve-layout] .app--watch:not(.app--channel) .stage--watch { flex: 0 0 auto; height: calc(var(--delve-h) - 64px); min-height: 0; margin: 0 8px; padding: 0; }
html[data-delve-layout] .app--watch:not(.app--channel) .stage--watch .stage-video-col { flex: 1 1 100%; min-height: 0; padding: 8px; box-shadow: var(--8s-ring); }
html[data-delve-layout] .app--watch:not(.app--channel) .stage-video-wrap { padding-top: 0; min-height: 0; }
html[data-delve-layout] .app--watch:not(.app--channel) .tv-grid { margin: 8px 16px; }

/* Switching between watch and channel mode. The site grows the channel panel with its own animation and closes it with a
   negative margin, so with the player filling the width it snaps, lags, then snaps again. Instead the player's height
   eases between modes and the closing panel shrinks to nothing while the player widens. The site keeps the closing panel
   in the page for about half a second, so keep its row laid out as a row meanwhile. */
@keyframes delve-panel-out { from { flex-basis: calc(var(--cv-w) + var(--cv-gap)); opacity: 1; } to { flex-basis: 0; opacity: 0; } }
html[data-delve-layout] .app--watch .stage--watch { transition: height .5s cubic-bezier(.4, 0, .2, 1); }
/* Wide: going from watch/channel to guide used to snap the stage to the guide's capped height, because "auto, at most 44vh"
   cannot ease from a fixed height and the site's pull class (transition: none !important) holds transitions off. The stage
   now interpolates to and from auto, eases height and max-height together, and overrides the hold for the stage only
   (its children keep the site's animation). */
html[data-delve-layout="wide"] .stage > * { interpolate-size: numeric-only; }
html[data-delve-layout="wide"] .stage.stage--guide { interpolate-size: allow-keywords; transition: height .5s cubic-bezier(.4, 0, .2, 1), max-height .5s cubic-bezier(.4, 0, .2, 1) !important; }
/* Guide -> watch must NOT interpolate from auto: it stalls, then jumps. */
html[data-delve-layout="wide"] .stage.stage--watch { interpolate-size: numeric-only; transition: height .5s cubic-bezier(.4, 0, .2, 1) !important; }
html[data-delve-layout="wide"] .app--watch .stage--watch { max-height: var(--delve-h); }
@media (prefers-reduced-motion: reduce) { html[data-delve-layout="wide"] .stage.stage--guide, html[data-delve-layout="wide"] .stage.stage--watch { transition-duration: 1ms !important; } }
html[data-delve-layout] .app--watch:not(.app--channel) .screen-row:has(> .cv-panel) { padding: 0 8px; flex: 0 0 auto; }
html[data-delve-layout] .app--watch:not(.app--channel) .screen-row:has(> .cv-panel) > .stage--watch { margin: 0; flex: 1 1 0; min-width: 0; }
html[data-delve-layout] .app--watch:not(.app--channel) .cv-panel--closing { margin-left: 0; animation: delve-panel-out .5s cubic-bezier(.4, 0, .2, 1) both; }
@media (prefers-reduced-motion: reduce) {
  html[data-delve-layout] .app--watch .stage--watch { transition-duration: 1ms; }
  html[data-delve-layout] .app--watch:not(.app--channel) .cv-panel--closing { animation-duration: 1ms; }
}

/* Split: two equal columns under the header, status bar across the bottom. */
html[data-delve-layout="split"] .app--guide {
  display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr) auto;
  gap: 8px;
}
html[data-delve-layout="split"] .app--guide > .prevue-header-bar { grid-column: 1 / -1; grid-row: 1; }
html[data-delve-layout="split"] .app--guide > .statusbar { grid-column: 1 / -1; grid-row: 3; }
/* One 8px gap everywhere. The stage has no padding; its panels are 8px apart and 8px from the window edge. The guide's
   frame is drawn outside its box, so its margins are 8px larger: 16px at the window edge, 8px elsewhere. */
html[data-delve-layout="split"] .app--guide .stage--guide {
  grid-row: 2; grid-column: 1; display: flex; flex-direction: column; gap: 8px; padding: 0; margin: 0 0 0 8px;
  max-height: none; min-height: 0; overflow: hidden;
}
html[data-delve-layout="split"] .app--guide > .tv-grid { grid-row: 2; grid-column: 2; margin: 8px 16px 8px 8px; }
html[data-delve-side="right"][data-delve-layout="split"] .app--guide .stage--guide { grid-column: 2; margin: 0 8px 0 0; }
.stage-guide-controls:has(.guide-ctrl-mute) #delve-mute { display: none !important; }   /* the site drew its own mute button */
/* Video on the right (Default and Wide): reverse the row, also while the site changes view (stage--pull) so the info card
   doesn't jump sides. Not in the site's single-column mode. */
@media (min-width: 769px) { html[data-delve-side="right"]:not([data-delve-layout="split"]) :is(.app--guide .stage--guide, .stage.stage--pull) { flex-direction: row-reverse; } }
html[data-delve-side="right"][data-delve-layout="split"] .app--guide > .tv-grid { grid-column: 1; margin: 8px 8px 8px 16px; }
/* Video on the right, going to the guide view: the theme centers the video column with auto margins in watch mode and the
   guide rule drops them only at the end, so the info card slid in from the far left. No auto margins in the reversed row. */
@media (min-width: 769px) { html[data-delve-side="right"]:not([data-delve-layout="split"]) :is(.app--guide .stage--guide, .stage.stage--pull) .stage-video-col { margin: 0 !important; } }
/* Fit the video column to the column at 16:9 instead of sizing it from the video's pixel dimensions. */
/* (F26) The info card gets the height its content needs and the video column takes what is left, so "Up next" is not cut off
   (it used to be: the 16:9 video took about 705 px of the 900 px column). The video letterboxes inside its frame. */
html[data-delve-layout="split"] .app--guide .stage--guide .stage-video-col { flex: 1 1 0; width: 100%; max-width: 100%; min-width: 0; min-height: 0; box-sizing: border-box; }
html[data-delve-layout="split"] .app--guide .stage--guide .stage-video-wrap { flex: 1 1 0; width: 100%; height: auto; min-height: 0; aspect-ratio: auto; padding-top: 0; }   /* the site keeps 16:9 with padding-top: 56.25% */
html[data-delve-layout="split"] .app--guide .stage--guide .stage-video { width: 100%; height: 100%; }
/* Both stage panels get the info panel's 8px frame (the guide draws the same outward). The video panel's padding drops
   from 16px to 8px to match. */
html[data-delve-layout="split"] .app--guide .stage--guide .stage-video-col { padding: 8px; box-shadow: var(--8s-ring); }
html[data-delve-layout="split"] .app--guide .stage--guide .stage-info-col { flex: 0 1 auto; padding: 8px 18px 9px; }

/* Split, watch mode: the player on one half, the guide on the other, fitted to the window like the guide view. */
html[data-delve-layout="split"] .app--watch:not(.app--channel) {
  display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); grid-template-rows: auto minmax(0, 1fr) auto;
  gap: 8px; height: var(--delve-h); min-height: 0; overflow: hidden;
}
html[data-delve-layout="split"] .app--watch:not(.app--channel) > .prevue-header-bar { grid-column: 1 / -1; grid-row: 1; }
html[data-delve-layout="split"] .app--watch:not(.app--channel) > .statusbar { grid-column: 1 / -1; grid-row: 3; }
html[data-delve-layout="split"] .app--watch:not(.app--channel) > .screen-row { grid-row: 2; grid-column: 1; display: flex; min-width: 0; min-height: 0; padding: 0 0 0 8px; }
html[data-delve-layout="split"] .app--watch:not(.app--channel) > .screen-row > .stage--watch { flex: 1 1 0; height: auto; min-width: 0; margin: 0; }
html[data-delve-layout="split"] .app--watch:not(.app--channel) > .tv-grid { grid-row: 2; grid-column: 2; margin: 8px 16px 8px 8px; min-height: 0; overflow-y: auto; }
html[data-delve-side="right"][data-delve-layout="split"] .app--watch:not(.app--channel) > .screen-row { grid-column: 2; padding: 0 8px 0 0; }
html[data-delve-side="right"][data-delve-layout="split"] .app--watch:not(.app--channel) > .tv-grid { grid-column: 1; margin: 8px 8px 8px 16px; }
`;

  // ---------------------------------------------------------------------------
  // Drawer. Colors, fonts and borders come from the site's CSS variables.
  // ---------------------------------------------------------------------------
  const DRAWER_CSS = `
.delve-scrim { position: fixed; inset: 0; z-index: 2147483000; background: transparent; display: none; }
.delve-scrim.open { display: block; }
.delve-drawer {
  position: fixed; top: 0; right: 0; bottom: 0; z-index: 2147483001; box-sizing: border-box;
  width: min(340px, 100vw); display: flex; flex-direction: column;
  background: var(--bg-deep, #060b1e); color: var(--text, #e8eaf0);
  border-left: 1px solid var(--border-color, rgb(38, 82, 178));
  font-family: var(--font-mono, "Courier New", monospace); font-size: 14px; line-height: 1.4;
  transform: translateX(100%); visibility: hidden; transition: transform .2s ease, visibility 0s linear .2s;
}
/* Only the left edge shows the ring: the other three are pushed 5 px past the window (ring 4 px + outline 1 px). */
html.theme-8s .delve-drawer { top: -5px; right: -5px; bottom: -5px; width: min(345px, calc(100vw + 5px)); padding: 5px 5px 5px 0; background: var(--8s-box); border: 0; box-shadow: var(--8s-ring-thin), 0 0 0 1px #141414; }
.delve-drawer.open { transform: none; visibility: visible; transition: transform .2s ease; }
.delve-head { display: flex; align-items: center; justify-content: space-between; padding: var(--space-4, 16px); }
.delve-title { margin: 0; font-size: 20px; letter-spacing: .08em; color: var(--gold, #ffd740); }
.delve-scroll { flex: 1 1 auto; overflow-y: auto; padding: 0 var(--space-4, 16px); }
.delve-group-head { display: flex; align-items: center; justify-content: space-between; width: 100%; margin: var(--space-3, 12px) 0 var(--space-2, 8px); padding: 0 0 4px; background: none; border: 0; border-bottom: 1px solid var(--border-color, rgb(38, 82, 178)); color: var(--gold, #ffd740); font: inherit; font-size: 13px; letter-spacing: .08em; text-transform: uppercase; cursor: pointer; }
.delve-group-head .desc-toggle-arrow { color: #fff; }
.delve-group-head[aria-expanded="true"] .desc-toggle-arrow { color: var(--8s-yellow, #ffd740); }
.delve-group-head[aria-expanded="true"] .desc-toggle-arrow svg { transform: rotate(180deg); }
.delve-group-head:focus-visible { outline: 2px solid var(--cyan, #00ccdd); outline-offset: 2px; }
.delve-row { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3, 12px); margin: 0 0 var(--space-2, 8px); }
.delve-label { flex: 1 1 auto; color: var(--cyan, #00ccdd); letter-spacing: .06em; text-transform: uppercase; font-size: 12px; }
/* Buttons and the drop-down reuse the site's button classes (bbtn bbtn-outline / bbtn-gold). */
.delve-close { min-height: 30px; padding: 0 10px; }
.delve-select { display: block; box-sizing: border-box; height: 36px; min-height: 36px; padding: 0 10px; line-height: normal; text-align: left; color-scheme: dark; }
.delve-drawer .delve-select { flex: 0 0 200px; width: 200px; }
.delve-select option { color: #fff; background: var(--bg-deep, #060b1e); }
.delve-seg { display: flex; gap: var(--space-2, 8px); }
.delve-drawer .delve-seg { flex: 0 0 200px; }
/* Left/Right use the site's toggle buttons: grey when off, blue with gold text when on (popup-toggle-btn--on). */
.delve-seg button, .delve-toggle { flex: 1 1 0; text-transform: uppercase; letter-spacing: 1px; font-weight: 700; cursor: pointer; }
.delve-toggle { display: block; flex: 0 0 96px; width: 96px; }
.delve-select:focus-visible, .delve-seg button:focus-visible, .delve-toggle:focus-visible, .delve-close:focus-visible { outline: 2px solid var(--cyan, #00ccdd); outline-offset: 2px; }
.header-nav-delve { cursor: pointer; }
/* A newer version is published: the DELVE button pulses with a gold glow. */
@keyframes delve-update-glow {
  0%, 100% { box-shadow: 0 0 3px 0 var(--gold, #ffd740), 0 0 6px 1px rgba(255, 215, 64, .35); }
  50% { box-shadow: 0 0 8px 2px var(--gold, #ffd740), 0 0 16px 4px rgba(255, 215, 64, .55); }
}
html[data-delve-update] [data-delve-btn] { border-color: var(--gold, #ffd740); animation: delve-update-glow 2s ease-in-out infinite; }
@media (max-width: 480px) { html[data-delve-update] .page-menu-key { animation: delve-update-glow 2s ease-in-out infinite; } }   /* DELVE is inside this menu */
@media (prefers-reduced-motion: reduce) {
  html[data-delve-update] [data-delve-btn] { animation: none; box-shadow: 0 0 8px 2px var(--gold, #ffd740); }
  @media (max-width: 480px) { html[data-delve-update] .page-menu-key { animation: none; box-shadow: 0 0 8px 2px var(--gold, #ffd740); } }
}
.delve-cablebox-bar { padding: var(--space-3, 12px) var(--space-4, 16px); }
.delve-cablebox-link { display: block; box-sizing: border-box; width: 100%; text-align: center; text-decoration: none; text-transform: uppercase; letter-spacing: 1px; font-weight: 700; }
.delve-cablebox-link:focus-visible { outline: 2px solid var(--cyan, #00ccdd); outline-offset: 2px; }
.delve-footer { padding: var(--space-4, 16px); border-top: 1px solid var(--border-color, rgb(38, 82, 178)); }
.delve-update-status { display: block; margin-bottom: var(--space-3, 12px); font-size: 12px; }
.delve-update-btn { display: block; box-sizing: border-box; width: 100%; text-align: center; text-decoration: none; text-transform: uppercase; letter-spacing: 1px; font-weight: 700; }
.delve-news-btn { display: block; box-sizing: border-box; width: 100%; margin-top: var(--space-3, 12px); text-transform: uppercase; letter-spacing: 1px; font-weight: 700; cursor: pointer; }
.delve-news-btn:focus-visible { outline: 2px solid var(--cyan, #00ccdd); outline-offset: 2px; }
.delve-reset-btn { display: block; box-sizing: border-box; width: 100%; margin-top: var(--space-3, 12px); text-transform: uppercase; letter-spacing: 1px; font-weight: 700; cursor: pointer; }
.delve-reset-btn:focus-visible, .delve-update-btn:focus-visible { outline: 2px solid var(--cyan, #00ccdd); outline-offset: 2px; }
/* The site orders header items with flex "order" (clock last), so give the button the highest. */
html .prevue-header-bar > .header-nav-item.header-nav-delve { order: 99; margin-left: var(--space-2, 8px); }
`;

  const PANEL_CSS = `
html .delve-prog-links { -webkit-line-clamp: unset; overflow: visible; }
.delve-card-links { margin-top: 6px; }
.delve-prog-links a { color: var(--8s-yellow, var(--gold, #ffd740)); text-decoration: underline; }
.delve-link { display: inline-flex; align-items: center; gap: 4px; margin-right: 18px; white-space: nowrap; }
.delve-link a { display: inline-flex; align-items: center; gap: 5px; }
.delve-copy { display: inline-flex; align-items: center; padding: 2px; margin: 0; border: 0; background: none; color: var(--8s-yellow, var(--gold, #ffd740)); opacity: .75; cursor: pointer; }
.delve-copy:hover, .delve-copy:focus-visible { opacity: 1; }
.delve-icon { flex: 0 0 auto; }
`;

  const LAYOUT_NAMES = { default: 'Default', wide: 'Wide', split: 'Split', adaptive: 'Adaptive' };
  const SIDE_NAMES = { left: 'Left', right: 'Right' };

  const STYLE_ID = 'delve-style';
  function applyStyle() {
    let s = document.getElementById(STYLE_ID);
    if (!s) {
      s = document.createElement('style');
      s.id = STYLE_ID;
      s.textContent = LAYOUT_CSS + DRAWER_CSS + PANEL_CSS + BAR_CSS + CHANGELOG_CSS + THEATER_CSS + KEY_ICON_CSS + WATCHERS_CSS + PICTURE_CSS + CRT_CSS + AUDIO_CSS + AUTO_SPELUNK_CSS + WATERMARK_CSS + VOLUME_POPUP_CSS + TAPES_CSS + allPaletteCss() + MINIMAL_CSS;
      (document.head || root).appendChild(s);
    }
  }

  let drawer = null, scrim = null, lastFocus = null;
  const RESET_LABEL = 'Reset all settings';
  // The site's expander chevron (as on the program description toggle), wrapped in its arrow button class.
  const GROUP_ARROW = '<span class="desc-toggle-arrow" aria-hidden="true"><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="16" height="16"><path d="M12.53 16.28a.75.75 0 0 1-1.06 0l-7.5-7.5a.75.75 0 0 1 1.06-1.06L12 14.69l6.97-6.97a.75.75 0 1 1 1.06 1.06l-7.5 7.5Z" fill-rule="evenodd" clip-rule="evenodd"/></svg></span>';

  function buildDrawer() {
    scrim = document.createElement('div');
    scrim.className = 'delve-scrim';
    scrim.addEventListener('click', closeDrawer);

    drawer = document.createElement('aside');
    drawer.className = 'delve-drawer';
    drawer.setAttribute('role', 'dialog');
    drawer.setAttribute('aria-label', 'Delve');

    const head = document.createElement('div');
    head.className = 'delve-head';
    const title = document.createElement('h2');
    title.className = 'delve-title';
    title.textContent = 'DELVE';
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'delve-close bbtn bbtn-outline';
    close.setAttribute('aria-label', 'Close Delve');
    close.textContent = '✕';
    close.addEventListener('click', closeDrawer);
    head.append(title, close);

    // View type: a drop-down.
    const viewRow = document.createElement('div');
    viewRow.className = 'delve-row';
    const viewLabel = document.createElement('label');
    viewLabel.className = 'delve-label';
    viewLabel.htmlFor = 'delve-view';
    viewLabel.textContent = 'View type';
    const select = document.createElement('select');
    select.id = 'delve-view';
    select.className = 'delve-select bbtn bbtn-outline';
    LAYOUTS.forEach(v => {
      const o = document.createElement('option');
      o.value = v;
      o.textContent = LAYOUT_NAMES[v];
      select.append(o);
    });
    select.addEventListener('change', () => setSettings({ layout: select.value }));
    viewRow.append(viewLabel, select);

    // Video side: left/right buttons.
    const sideRow = document.createElement('div');
    sideRow.className = 'delve-row';
    const sideLabel = document.createElement('span');
    sideLabel.className = 'delve-label';
    sideLabel.id = 'delve-side-label';
    sideLabel.textContent = 'Video side';
    const seg = document.createElement('div');
    seg.className = 'delve-seg';
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-labelledby', 'delve-side-label');
    SIDES.forEach(v => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'popup-toggle-btn';
      b.dataset.side = v;
      b.textContent = SIDE_NAMES[v];
      b.addEventListener('click', () => setSettings({ splitSide: v }));
      seg.append(b);
    });
    sideRow.append(sideLabel, seg);

    // Palette: drop-down.
    const paletteRow = document.createElement('div');
    paletteRow.className = 'delve-row';
    const paletteLabel = document.createElement('label');
    paletteLabel.className = 'delve-label';
    paletteLabel.htmlFor = 'delve-palette';
    paletteLabel.textContent = 'Palette';
    const paletteSelect = document.createElement('select');
    paletteSelect.id = 'delve-palette';
    paletteSelect.className = 'delve-select bbtn bbtn-outline';
    PALETTES.forEach(([key, name]) => {
      const o = document.createElement('option');
      o.value = key;
      o.textContent = name;
      paletteSelect.append(o);
    });
    paletteSelect.addEventListener('change', () => setSettings({ palette: paletteSelect.value }));
    paletteRow.append(paletteLabel, paletteSelect);

    // Skin: drop-down.
    const skinRow = document.createElement('div');
    skinRow.className = 'delve-row';
    const skinLabel = document.createElement('label');
    skinLabel.className = 'delve-label';
    skinLabel.htmlFor = 'delve-skin';
    skinLabel.textContent = 'Skin';
    const skinSelect = document.createElement('select');
    skinSelect.id = 'delve-skin';
    skinSelect.className = 'delve-select bbtn bbtn-outline';
    SKINS.forEach(([key, name]) => {
      const o = document.createElement('option');
      o.value = key;
      o.textContent = name;
      skinSelect.append(o);
    });
    skinSelect.addEventListener('change', () => setSettings({ skin: skinSelect.value }));
    skinRow.append(skinLabel, skinSelect);

    // Mode: drop-down.
    const modeRow = document.createElement('div');
    modeRow.className = 'delve-row';
    const modeLabel = document.createElement('label');
    modeLabel.className = 'delve-label';
    modeLabel.htmlFor = 'delve-mode';
    modeLabel.textContent = 'Mode';
    const modeSelect = document.createElement('select');
    modeSelect.id = 'delve-mode';
    modeSelect.className = 'delve-select bbtn bbtn-outline';
    MODES.forEach(([key, name]) => {
      const o = document.createElement('option');
      o.value = key;
      o.textContent = name;
      modeSelect.append(o);
    });
    modeSelect.addEventListener('change', () => setSettings({ mode: modeSelect.value }));
    modeRow.append(modeLabel, modeSelect);

    // Feature switches: one toggle each
    const featRows = FEATURES.map(([key, name, group]) => {
      const row = document.createElement('div');
      row.className = 'delve-row';
      const label = document.createElement('span');
      label.className = 'delve-label';
      label.id = 'delve-feat-' + key;
      label.textContent = name;
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'popup-toggle-btn delve-toggle';
      b.dataset.feature = key;
      b.setAttribute('aria-labelledby', label.id);
      b.addEventListener('click', () => {
        setSettings({ [key]: !settings[key] });
        ensureGuide();
        ensureTheater();
        ensurePicture();
        ensureAudio();
        ensureClock24();
        ensureWatchers();
        ensureTapes();
      });
      row.append(label, b);
      row.dataset.group = group;
      return row;
    });
    viewRow.dataset.group = sideRow.dataset.group = 'layout';
    skinRow.dataset.group = paletteRow.dataset.group = modeRow.dataset.group = 'theme';

    const scroll = document.createElement('div');
    scroll.className = 'delve-scroll';
    DRAWER_GROUPS.forEach(([key, name]) => {
      const heading = document.createElement('button');
      heading.type = 'button';
      heading.className = 'delve-group-head';
      heading.dataset.group = key;
      heading.textContent = name;
      heading.insertAdjacentHTML('beforeend', GROUP_ARROW);
      heading.addEventListener('click', () => {
        const closed = settings.drawerClosed.includes(key);
        setSettings({ drawerClosed: closed ? settings.drawerClosed.filter(k => k !== key) : settings.drawerClosed.concat(key) });
      });
      const body = document.createElement('div');
      body.className = 'delve-group-body';
      body.dataset.group = key;
      body.append(...[viewRow, sideRow, skinRow, paletteRow, modeRow, ...featRows].filter(row => row.dataset.group === key));
      scroll.append(heading, body);
    });

    const footer = document.createElement('div');
    footer.className = 'delve-footer';
    const updateStatus = document.createElement('span');
    updateStatus.className = 'delve-update-status';
    const updateBtn = document.createElement('a');
    updateBtn.className = 'delve-update-btn bbtn bbtn-outline';
    updateBtn.href = updateCheck.scriptUrl;
    updateBtn.addEventListener('click', e => {
      if (updateCheck.isAvailable()) return;   // the link installs
      e.preventDefault();
      updateCheck.check(true);
    });
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'delve-reset-btn bbtn bbtn-outline';
    resetBtn.textContent = RESET_LABEL;
    let resetTimer = 0;
    resetBtn.addEventListener('click', () => {
      clearTimeout(resetTimer);
      if (resetBtn.textContent === RESET_LABEL) {
        resetBtn.textContent = 'Click again to confirm';
        resetTimer = setTimeout(() => { resetBtn.textContent = RESET_LABEL; }, 4000);
        return;
      }
      resetBtn.textContent = RESET_LABEL;
      setSettings(JSON.parse(JSON.stringify(DEFAULTS)));
      ensureGuide();
      ensureTheater();
      ensurePicture();
      ensureAudio();
      ensureClock24();
      ensureWatchers();
      ensureTapes();
    });
    const newsBtn = document.createElement('button');
    newsBtn.type = 'button';
    newsBtn.className = 'delve-news-btn bbtn bbtn-outline';
    newsBtn.textContent = "What's new";
    newsBtn.addEventListener('click', openChangelog);
    footer.append(updateStatus, updateBtn, newsBtn, resetBtn);

    // Cable box: a link, not a switch; it opens in this tab so Back returns here.
    const cableBoxBar = document.createElement('div');
    cableBoxBar.className = 'delve-cablebox-bar';
    const cableBoxLink = document.createElement('a');
    cableBoxLink.className = 'delve-cablebox-link bbtn bbtn-outline';
    cableBoxLink.href = '/?cablebox';
    cableBoxLink.textContent = 'Cable box';
    cableBoxBar.append(cableBoxLink);

    drawer.append(head, scroll, cableBoxBar, footer);
    root.append(scrim, drawer);
  }

  function syncDrawer() {
    if (!drawer) return;
    drawer.querySelector('#delve-view').value = settings.layout;
    drawer.querySelector('#delve-palette').value = settings.palette;
    drawer.querySelector('#delve-skin').value = settings.skin;
    drawer.querySelector('#delve-mode').value = settings.mode;
    drawer.querySelectorAll('.delve-group-head').forEach(h => {
      const open = !settings.drawerClosed.includes(h.dataset.group);
      h.setAttribute('aria-expanded', String(open));
      drawer.querySelector('.delve-group-body[data-group="' + h.dataset.group + '"]').hidden = !open;
    });
    drawer.querySelectorAll('.delve-seg button').forEach(b => {
      const on = b.dataset.side === settings.splitSide;
      b.setAttribute('aria-pressed', String(on));
      b.classList.toggle('popup-toggle-btn--on', on);   // the site's "on" look: blue with gold text
    });
    drawer.querySelectorAll('.delve-toggle').forEach(b => {
      const on = !!settings[b.dataset.feature];
      b.textContent = on ? 'On' : 'Off';
      b.setAttribute('aria-pressed', String(on));
      b.classList.toggle('popup-toggle-btn--on', on);
    });
    const { installedVersion } = updateCheck, latest = updateCheck.latestVersion(), available = updateCheck.isAvailable();
    drawer.querySelector('.delve-update-status').textContent = available
      ? latest + ' available (installed ' + installedVersion + ')'
      : installedVersion + (latest ? ' (up to date)' : '');
    const updateBtn = drawer.querySelector('.delve-update-btn');
    updateBtn.textContent = available ? 'Update Available' : 'Check for Updates';
    updateBtn.classList.toggle('bbtn-gold', available);
    updateBtn.classList.toggle('bbtn-outline', !available);
  }

  function isOpen() { return !!drawer && drawer.classList.contains('open'); }

  function openDrawer() {
    if (!drawer) buildDrawer();
    syncDrawer();
    lastFocus = document.activeElement;
    scrim.classList.add('open');
    drawer.classList.add('open');
    const first = drawer.querySelector('.delve-select');
    if (first) first.focus({ preventScroll: true });
    setExpanded(true);
  }

  function closeDrawer() {
    if (!isOpen()) return;
    scrim.classList.remove('open');
    drawer.classList.remove('open');
    setExpanded(false);
    // preventScroll: the DELVE button is at the top; focusing it must not scroll the page up
    if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }

  function setExpanded(v) {
    document.querySelectorAll('[data-delve-btn]').forEach(b => b.setAttribute('aria-expanded', String(v)));
  }

  // ---------------------------------------------------------------------------
  // Update check. About once an hour (shared across tabs) the published @version is read from GitHub. A newer one makes
  // the DELVE button glow and the drawer's Update button gold; Update opens the script URL, which Tampermonkey installs.
  // The Cable box shows it in its quick menu. 14-cablebox.js returns before this file runs there, so what the Cable box
  // uses stays inside the hoisted function.
  // ---------------------------------------------------------------------------
  function createUpdateCheck(changed) {
    const SCRIPT_URL = 'https://raw.githubusercontent.com/tau-samsara/delve/main/delve.user.js';
    const UPDATE_KEY = 'updateCheck';
    const UPDATE_EVERY_MS = 60 * 60 * 1000;
    const VERSION_RE = /^\d+(\.\d+){0,2}$/;
    const installedVersion = (typeof GM_info === 'object' && GM_info.script && GM_info.script.version) || '';

    function loadUpdateState() {
      const out = { checkedAt: 0, latest: '' };
      try {
        const raw = GM_getValue(UPDATE_KEY, null);
        if (raw && typeof raw === 'object') {
          if (Number.isFinite(raw.checkedAt)) out.checkedAt = raw.checkedAt;
          if (typeof raw.latest === 'string' && VERSION_RE.test(raw.latest)) out.latest = raw.latest;
        }
      } catch (e) { /* none yet */ }
      return out;
    }

    let updateState = loadUpdateState();

    function saveUpdateState() {
      try { GM_setValue(UPDATE_KEY, updateState); }
      catch (e) { console.warn('[delve] could not save update check', e); }
    }

    function isNewerVersion(a, b) {
      const x = a.split('.').map(Number), y = b.split('.').map(Number);
      for (let i = 0; i < 3; i++) {
        const d = (x[i] || 0) - (y[i] || 0);
        if (d) return d > 0;
      }
      return false;
    }

    function isAvailable() {
      return !!updateState.latest && VERSION_RE.test(installedVersion) && isNewerVersion(updateState.latest, installedVersion);
    }

    function fetchPublishedVersion() {
      return new Promise((resolve, reject) => GM_xmlhttpRequest({
        method: 'GET', url: SCRIPT_URL,
        onload: r => {
          const m = r.status < 300 && /^\/\/ @version\s+(\S+)/m.exec(r.responseText);
          if (m && VERSION_RE.test(m[1])) resolve(m[1]); else reject(new Error('no @version in response (HTTP ' + r.status + ')'));
        },
        onerror: reject,
      }));
    }

    function check(force) {
      updateState = loadUpdateState();   // another tab may have checked already
      if (force !== true && Date.now() - updateState.checkedAt < UPDATE_EVERY_MS - 60 * 1000) { changed(); return; }
      updateState.checkedAt = Date.now();   // a failed check also waits an hour
      saveUpdateState();
      fetchPublishedVersion()
        .then(v => { updateState.latest = v; saveUpdateState(); })
        .catch(e => console.warn('[delve] could not read the published version; update check unavailable', e))
        .then(changed);
    }

    function start() {
      if (typeof GM_xmlhttpRequest === 'function' && VERSION_RE.test(installedVersion)) {
        check();
        setInterval(check, UPDATE_EVERY_MS);
      } else console.warn('[delve] GM_xmlhttpRequest or script version not available; update check unavailable');
    }
    return { scriptUrl: SCRIPT_URL, installedVersion, latestVersion: () => updateState.latest, isAvailable, check, start };
  }

  const updateCheck = createUpdateCheck(syncUpdate);

  function syncUpdate() {
    if (updateCheck.isAvailable()) root.setAttribute('data-delve-update', '');
    else root.removeAttribute('data-delve-update');
    syncDrawer();
  }

  // ---------------------------------------------------------------------------
  // What's new. A popup with CHANGELOG.md, fetched from GitHub each time it opens until one fetch succeeds.
  // ---------------------------------------------------------------------------
  const CHANGELOG_URL = 'https://raw.githubusercontent.com/tau-samsara/delve/main/CHANGELOG.md';
  const CHANGELOG_CSS = `
.delve-changelog-scrim { position: fixed; inset: 0; z-index: 2147483002; display: flex; align-items: flex-start; justify-content: center; padding: 6vh var(--space-4, 16px) 0; box-sizing: border-box; background: rgba(0, 0, 0, .6); }
.delve-changelog-scrim[hidden] { display: none; }
.delve-changelog { display: flex; flex-direction: column; width: min(640px, 100%); height: min(84vh, 680px); box-sizing: border-box; padding: var(--space-4, 16px); background: var(--bg-deep, #060b1e); color: var(--text, #e8eaf0); border: 1px solid var(--border-color, rgb(38, 82, 178)); font-family: var(--font-mono, "Courier New", monospace); font-size: 14px; line-height: 1.4; }
html.theme-8s .delve-changelog { background: var(--8s-box); border: 0; box-shadow: var(--8s-ring-thin), 0 0 0 1px #141414; }
.delve-changelog-body { flex: 1 1 0; min-height: 0; overflow-y: auto; }
.delve-changelog-body h3 { margin: var(--space-4, 16px) 0 var(--space-2, 8px); font-size: 14px; letter-spacing: .08em; color: var(--gold, #ffd740); }
.delve-changelog-body h3:first-child { margin-top: 0; }
.delve-changelog-body h4 { margin: var(--space-2, 8px) 0 var(--space-1, 4px); font-size: 13px; font-weight: normal; opacity: .75; }
.delve-changelog-body ul { margin: 0; padding-left: 1.2em; }
.delve-changelog-body li { margin-bottom: var(--space-1, 4px); }
.delve-changelog-note { opacity: .75; }
`;
  let changelogScrim = null, changelogBody = null, changelogLoaded = false, changelogLastFocus = null;

  function fetchChangelog() {
    return new Promise((resolve, reject) => GM_xmlhttpRequest({
      method: 'GET', url: CHANGELOG_URL,
      onload: r => { if (r.status < 300) resolve(r.responseText); else reject(new Error('HTTP ' + r.status)); },
      onerror: reject,
    }));
  }

  function renderChangelog(markdown) {
    let list = null;
    const nodes = [];
    markdown.split(/\r?\n/).forEach(line => {
      if (line.startsWith('## ')) { nodes.push(el('h3', '', line.slice(3).replace(/^\[([^\]]*)\]/, '$1'))); list = null; }
      else if (line.startsWith('### ') && nodes.length) { nodes.push(el('h4', '', line.slice(4))); list = null; }
      else if (line.startsWith('- ') && nodes.length) {
        if (!list) { list = el('ul'); nodes.push(list); }
        list.append(el('li', '', line.slice(2)));
      }
    });
    changelogBody.replaceChildren(...nodes);
  }

  function buildChangelog() {
    changelogScrim = el('div', 'delve-changelog-scrim');
    changelogScrim.hidden = true;
    changelogScrim.addEventListener('click', e => { if (e.target === changelogScrim) closeChangelog(); });
    const box = el('div', 'delve-changelog');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-label', "What's new");
    const head = el('div', 'delve-head');
    const close = el('button', 'delve-close bbtn bbtn-outline', '✕');
    close.type = 'button';
    close.setAttribute('aria-label', "Close what's new");
    close.addEventListener('click', closeChangelog);
    head.append(el('h2', 'delve-title', "WHAT'S NEW"), close);
    changelogBody = el('div', 'delve-changelog-body');
    box.append(head, changelogBody);
    changelogScrim.append(box);
    root.append(changelogScrim);
  }

  function openChangelog() {
    if (!changelogScrim) buildChangelog();
    changelogLastFocus = document.activeElement;
    changelogScrim.hidden = false;
    changelogScrim.querySelector('.delve-close').focus({ preventScroll: true });
    if (changelogLoaded) return;
    changelogBody.replaceChildren(el('p', 'delve-changelog-note', 'Loading…'));
    fetchChangelog()
      .then(text => { renderChangelog(text); changelogLoaded = true; })
      .catch(e => {
        console.warn('[delve] could not load CHANGELOG.md; what\'s new unavailable', e);
        changelogBody.replaceChildren(el('p', 'delve-changelog-note', "Couldn't load the changelog. Check your connection and try again."));
      });
  }

  function closeChangelog() {
    if (!changelogScrim || changelogScrim.hidden) return;
    changelogScrim.hidden = true;
    if (changelogLastFocus && changelogLastFocus.focus) { try { changelogLastFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }

  // ---------------------------------------------------------------------------
  // DELVE button. At the right end of the site's top nav on every page; on the landing page it joins the corner links.
  // On phones the header has no room for it, so it goes in the site's Pages menu.
  // The site re-renders, so re-add it when missing.
  // ---------------------------------------------------------------------------
  function ensureButtons() {
    // Far right of the top bar: after the clock where there is one (guide view), else at the end of the nav links.
    const narrow = window.matchMedia('(max-width: 480px)').matches;
    document.querySelectorAll('.prevue-header-bar').forEach(bar => {
      const clock = bar.querySelector(':scope > .prevue-header-clock');
      const nav = bar.querySelector(':scope > .header-nav');
      if (!clock && !nav) return;
      const pageMenu = nav && nav.querySelector(':scope > .page-menu');
      if (narrow && pageMenu) {
        bar.querySelector('.header-nav-delve')?.remove();
        ensureMenuItem(pageMenu);
        return;
      }
      bar.querySelector('.page-menu-item[data-delve-btn]')?.remove();
      let b = bar.querySelector('[data-delve-btn]');
      if (!b) {
        b = document.createElement('button');
        b.type = 'button';
        b.className = 'header-nav-item header-nav-delve bbtn bbtn-outline';
        b.textContent = 'DELVE';
        b.setAttribute('data-delve-btn', '');
        b.setAttribute('aria-haspopup', 'dialog');
        b.setAttribute('aria-expanded', String(isOpen()));
      }
      if (clock && !(narrow && nav)) {
        if (clock.nextElementSibling !== b) clock.after(b);
      } else {
        if (nav) {
          if (b.parentNode !== nav || b.nextElementSibling !== pageMenu) nav.insertBefore(b, pageMenu);
        }
      }
    });
    document.querySelectorAll('.hp-corner').forEach(corner => {
      if (corner.querySelector(':scope > [data-delve-btn]')) return;
      corner.append(delveLink('hp-about-link hp-delve-link'));
    });
  }

  function delveLink(className) {
    const a = document.createElement('a');
    a.href = '#';
    a.setAttribute('role', 'button');
    a.className = className;
    a.textContent = 'DELVE';
    a.setAttribute('data-delve-btn', '');
    a.setAttribute('aria-haspopup', 'dialog');
    a.setAttribute('aria-expanded', String(isOpen()));
    return a;
  }

  // The site only draws the list while the menu is open.
  function ensureMenuItem(pageMenu) {
    const list = pageMenu.querySelector(':scope > .page-menu-list');
    if (list && !list.querySelector('[data-delve-btn]')) list.append(delveLink('page-menu-item'));
  }

  function closePageMenu(pageMenu) {
    const key = pageMenu.querySelector(':scope > .page-menu-key');
    if (!key) return;
    key.focus({ preventScroll: true });   // the drawer gives focus back to it on closing
    key.click();
  }

  document.addEventListener('click', e => {
    const t = e.target;
    if (!t || !t.closest || !t.closest('[data-delve-btn]')) return;
    e.preventDefault();
    e.stopPropagation();
    const pageMenu = t.closest('.page-menu');
    if (pageMenu) closePageMenu(pageMenu);
    if (isOpen()) closeDrawer(); else openDrawer();
  }, true);

  // ---------------------------------------------------------------------------
  // Program information: IMDb / Internet Archive links on the site's program card and in its "now playing" blocks, and a click on
  // the playing program opens the site's card instead of tuning the channel.
  // ---------------------------------------------------------------------------
  const DATA_BASE = 'https://data.spelunkr.tv/';
  function getJSON(url) {
    return fetch(url)
      .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .catch(err => {
        if (typeof GM_xmlhttpRequest !== 'function') throw err;
        return new Promise((resolve, reject) => GM_xmlhttpRequest({
          method: 'GET', url, responseType: 'json',
          onload: r => {
            if (r.status >= 300) return reject(new Error('HTTP ' + r.status));
            try { resolve(typeof r.response === 'string' ? JSON.parse(r.response) : r.response); }
            catch (e) { reject(e); }
          },
          onerror: reject,
        }));
      });
  }
  const dataCache = { lineup: null, lineupAt: 0, versions: new Map() };
  function getLineup() {
    if (dataCache.lineup && Date.now() - dataCache.lineupAt < 10 * 60 * 1000) return dataCache.lineup;
    dataCache.lineupAt = Date.now();
    dataCache.lineup = getJSON(DATA_BASE + 'lineup.json').catch(e => { dataCache.lineup = null; throw e; });
    return dataCache.lineup;
  }
  function getVersion(v) {
    const key = v.manifest;
    if (!dataCache.versions.has(key)) {
      dataCache.versions.set(key, Promise.all([getJSON(DATA_BASE + v.manifest), getJSON(DATA_BASE + v.details)])
        .then(([m, d]) => ({ m, d }))
        .catch(e => { dataCache.versions.delete(key); throw e; }));
    }
    return dataCache.versions.get(key);
  }
  function orderedVersions(ch) {
    const now = Date.now();
    const eff = v => (v.effectiveAtMs <= now ? 0 : 1);
    return (ch.versions || []).slice().sort((a, b) => eff(a) - eff(b) || b.v - a.v);
  }
  // Find the playlist item behind a guide cell. Returns { ch, item, detail }.
  async function findProgram(channelId, title, durSec) {
    if (channelId === TAPES_CHANNEL_ID) {
      const tape = tapes.find(t => t.item.title === title && Math.abs(t.item.duration - durSec) <= 1) || tapes.find(t => t.item.title === title);
      const ch = { id: TAPES_CHANNEL_ID, name: 'TAPES', description: 'Your checked-out tapes, one after another.' };
      return { ch, item: tape ? tape.item : null, detail: tape ? tape.detail || {} : null };
    }
    const lineup = await getLineup();
    const ch = (lineup.channels || []).find(c => c.id === channelId);
    if (!ch) return { ch: null, item: null, detail: null };
    for (const v of orderedVersions(ch)) {
      const { m, d } = await getVersion(v);
      const hits = [];
      m.items.forEach((it, i) => { if (it.title === title) hits.push(i); });
      if (hits.length) {
        let idx = hits.find(i => Math.abs(m.items[i].duration - durSec) <= 1);
        if (idx === undefined) idx = hits[0];
        return { ch, item: m.items[idx], detail: (d.items || [])[idx] || {} };
      }
    }
    return { ch, item: null, detail: null };
  }

  function el(tag, cls, text) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  const warnedMissing = new Set();
  function warnMissing(selector, unavailableFeature) {
    const message = selector + ' not found; ' + unavailableFeature + ' unavailable';
    if (warnedMissing.has(message)) return;
    warnedMissing.add(message);
    console.warn('[delve] ' + message);
  }
  const fmtDur = sec => {
    const m = Math.round(sec / 60);
    return m >= 60 ? Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'm' : m + ' min';
  };
  const highlightedChannel = () => {
    const hl = document.querySelector(':is(.app--guide, .app--watch:not(.app--channel)) .grid-row.highlighted');
    return hl ? hl.dataset.channel : null;
  };
  // Small pixel icons in the site's crisp style: external-link arrow, copy, and copy check.
  const ICONS = {
    external: '<path d="M0 2h5v1H1v8h8V7h1v5H0zM7 0h5v5h-1V1H7zM5 6h1v1H5zM6 5h1v1H6zM7 4h1v1H7zM8 3h1v1H8zM9 2h1v1H9z"/>',
    copy: '<path d="M4 4h8v8H4z"/><path d="M0 0h8v2H2v6H0z"/>',
    check: '<path d="M1 6h2v2H1zM3 8h2v2H3zM5 6h2v2H5zM7 4h2v2H7zM9 2h2v2H9z"/>',
  };
  function icon(name) {
    const t = document.createElement('template');
    t.innerHTML = '<svg class="delve-icon" width="12" height="12" viewBox="0 0 12 12" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true">' + ICONS[name] + '</svg>';
    return t.content.firstChild;
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise((resolve, reject) => {
      const ta = document.createElement('textarea');
      ta.value = text; ta.style.cssText = 'position:fixed;opacity:0';
      document.body.append(ta); ta.select();
      try { document.execCommand('copy') ? resolve() : reject(new Error('copy failed')); } catch (e) { reject(e); }
      ta.remove();
    });
  }
  // One link: label + "opens in a new tab" arrow, then a button that copies the address.
  function linkItem(label, href) {
    const box = el('span', 'delve-link');
    const a = el('a', null);
    a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer';
    a.append(document.createTextNode(label), icon('external'));
    const btn = el('button', 'delve-copy');
    btn.type = 'button';
    btn.title = 'Copy link'; btn.setAttribute('aria-label', 'Copy ' + label + ' link');
    btn.append(icon('copy'));
    btn.addEventListener('click', e => {
      e.preventDefault(); e.stopPropagation();
      copyText(href).then(() => {
        btn.textContent = ''; btn.append(icon('check'));
        setTimeout(() => { btn.textContent = ''; btn.append(icon('copy')); }, 1200);
      }).catch(() => {});
    });
    box.append(a, btn);
    return box;
  }

  // IMDb / Internet Archive links, or null when the program has neither.
  // `block`: a site block that may already show a link (the watch page has its own "via archive.org" tag); that link is skipped.
  function makeLinks(detail, item, cls, block) {
    const links = el('div', (cls || 'guide-info-now-desc') + ' delve-prog-links');
    const siteHas = sel => !!block && !!block.querySelector(sel + ':not(.delve-link a)');
    if (detail && detail.imdbId && /^tt\d+$/.test(detail.imdbId) && !siteHas('a[href*="imdb.com/title"]')) {
      links.append(linkItem('IMDb', 'https://www.imdb.com/title/' + detail.imdbId + '/'));
    }
    if (item && item.id && !siteHas('a[href*="archive.org/details"]')) {
      links.append(linkItem('Internet Archive', 'https://archive.org/details/' + encodeURIComponent(item.id)));
    }
    return links.childNodes.length ? links : null;
  }

  // The same links in the site's "now playing" block (the tuned channel's current program).
  const nowCache = new Map();   // channel|title -> { detail, item }
  let nowPending = '';
  const clockSecs = s => {
    const p = String(s || '').replace(/[^\d:]/g, '').split(':').map(Number);
    return !p.length || p.some(isNaN) ? 0 : p.reduce((a, v) => a * 60 + v, 0);
  };
  function putNowLinks(block, key, cls) {
    const old = block.querySelector('.delve-now-links');
    if (old && old.dataset.key === key) return;
    if (old) old.remove();
    const hit = nowCache.get(key);
    const links = hit && makeLinks(hit.detail, hit.item, cls, block);
    if (!links) return;
    links.classList.add('delve-now-links');
    links.dataset.key = key;
    const anchor = block.querySelector('.vcr-progress');
    block.insertBefore(links, anchor || null);
  }
  // Where the site shows the playing program: the guide's info column, and the info under the player in watch and channel
  // mode. Each has its own title element and text class; the channel comes from the guide's highlighted row, or from the
  // address in watch/channel mode.
  const NOW_BLOCKS = [
    { block: '.app--guide .stage-info-col > .guide-info-now', title: '.guide-info-now-title', cls: 'guide-info-now-desc' },
    { block: '.app--watch .stage-player-info > .player-info-current', title: '.player-info-title', cls: 'player-info-desc' },
  ];
  function ensureNowLinks() {
    if (!settings.programInfo) document.querySelectorAll('.delve-now-links').forEach(n => n.remove());
    if (!settings.programInfo && !settings.tapesOn) return;   // Check out tape reads the same lookup
    NOW_BLOCKS.forEach(t => {
      const block = document.querySelector(t.block);
      if (!block) return;
      const chId = block.closest('.app--guide') ? highlightedChannel() : decodeURIComponent(location.pathname.split('/')[1] || '');
      const titleEl = block.querySelector(t.title);
      const title = titleEl && titleEl.textContent.trim();
      if (!chId || !title) return;
      const key = chId + '|' + title;
      if (nowCache.has(key)) return settings.programInfo ? putNowLinks(block, key, t.cls) : undefined;
      if (nowPending === key) return;
      nowPending = key;
      const el1 = block.querySelector('.vcr-elapsed'), el2 = block.querySelector('.vcr-remaining');
      const durSec = clockSecs(el1 && el1.textContent) + clockSecs(el2 && el2.textContent);
      findProgram(chId, title, durSec).then(found => {
        nowCache.set(key, { detail: found.detail, item: found.item });
      }).catch(() => {}).then(() => { nowPending = ''; ensureNowLinks(); if (settings.tapesOn) ensureTapes(); });
    });
  }

  // The site opens its program card for programs that have not started and tunes the channel for the playing one. To open the
  // card for the playing program, its cell is shown to the site as a future one for the length of one re-sent click.
  let resendingClick = false;
  function openSiteCardForPlaying(cell, e) {
    const start = cell.getAttribute('data-start');
    cell.setAttribute('data-start', String(Date.now() + 365 * 86400000));
    cell.classList.remove('current');
    // A site version without cards here does not cancel the click, so it tunes as before.
    resendingClick = true;
    try { cell.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, clientX: e.clientX, clientY: e.clientY })); }
    finally { resendingClick = false; }
    if (start === null) cell.removeAttribute('data-start'); else cell.setAttribute('data-start', start);
    cell.classList.add('current');
  }

  // Capture phase, before the site: a hidden channel's dimmed row can't be tuned, and the playing program opens the card.
  document.addEventListener('click', e => {
    if (resendingClick) return;
    const t = e.target;
    if (!t || !t.closest || t.closest('.delve-star, .delve-hidebtn')) return;
    if (t.closest('.grid-row[data-delve-dim]')) { e.stopPropagation(); e.preventDefault(); return; }
    const playingCell = settings.programInfo && t.closest(':is(.app--guide, .app--watch:not(.app--channel)) .tv-grid-body .grid-program.current');
    if (playingCell) { e.stopPropagation(); e.preventDefault(); openSiteCardForPlaying(playingCell, e); }
  }, true);

  // Program information adds IMDb / Archive links to the site's program card, under its description; Tape stack adds a Check out
  // tape button to its buttons while the program is playing. The card is found by its channel, title and start time.
  const cardCache = new Map();   // channel|title|start -> { detail, item }
  let cardPending = '';
  function ensureCardLinks() {
    const card = (settings.programInfo || settings.tapesOn) && document.querySelector(':is(.app--guide, .app--watch:not(.app--channel)) .guide-card .scard');
    const oldLinks = document.querySelector('.delve-card-links'), oldTape = document.querySelector('.delve-card-tape');
    if (oldLinks && (!card || !settings.programInfo)) oldLinks.remove();
    if (oldTape && (!card || !settings.tapesOn)) oldTape.remove();
    if (!card) return;
    const titleEl = card.querySelector('.scard-title'), left = card.querySelector('.scard-left'), acts = card.querySelector('.scard-acts');
    const title = titleEl && titleEl.textContent.trim();
    if (!title || !left) { warnMissing('.scard-title', 'Program information links on the program card'); return; }
    const key = [card.dataset.channel, title, card.dataset.start].join('|');
    const hit = cardCache.get(key);
    if (!hit) {
      if (cardPending === key) return;
      cardPending = key;
      const lengthText = Array.from(card.querySelectorAll('.scard-meta > span'), x => x.textContent).find(x => /(HR|MIN)/.test(x)) || '';
      const hours = /(\d+)\s*HR/.exec(lengthText), minutes = /(\d+)\s*MIN/.exec(lengthText);
      const durSec = (hours ? +hours[1] : 0) * 3600 + (minutes ? +minutes[1] : 0) * 60;
      findProgram(card.dataset.channel, title, durSec).then(found => { cardCache.set(key, { detail: found.detail, item: found.item }); })
        .catch(() => { cardCache.set(key, { detail: null, item: null }); })
        .then(() => { cardPending = ''; ensureCardLinks(); });
      return;
    }
    if (settings.programInfo && !(oldLinks && oldLinks.dataset.key === key && left.contains(oldLinks))) {
      if (oldLinks) oldLinks.remove();
      const links = makeLinks(hit.detail, hit.item, 'delve-card-links');
      if (links) {
        links.dataset.key = key;
        const desc = left.querySelector('.scard-desc');
        if (desc) desc.after(links); else left.append(links);
      }
    }
    if (settings.tapesOn) {
      const start = Number(card.dataset.start), item = hit.item;
      const playing = !!item && Date.now() >= start && Date.now() < start + item.duration * 1000;
      if (oldTape && (!playing || oldTape.dataset.key !== key || !acts || !acts.contains(oldTape))) oldTape.remove();
      if (playing && acts && !acts.querySelector('.delve-card-tape')) {
        const button = makeTapeButton(item);
        if (button) { button.classList.add('delve-card-tape'); button.dataset.key = key; acts.insertBefore(button, acts.querySelector('.scard-close')); }
      }
    }
  }
  // ---------------------------------------------------------------------------
  // Guide toolbar: Favorites and Sort at the top of the guide, plus a star on every channel. Guide view only.
  // Channels are hidden / re-ordered with an attribute and CSS `order`, so the site's elements are never moved or rebuilt.
  // ---------------------------------------------------------------------------
  const BAR_CSS = `
.delve-bar { position: sticky; top: 0; z-index: 8; flex: 0 0 auto; box-sizing: border-box; height: 52px; padding: 8px; display: flex; align-items: center; gap: 8px; background: inherit; }
.delve-bar button { min-height: 36px; padding: 0 14px; text-transform: uppercase; letter-spacing: 1px; font-weight: 700; cursor: pointer; }
.delve-bar .delve-select { display: inline-block; width: auto; min-width: 190px; }
.delve-bar > [hidden] { display: none !important; }   /* the site's button classes set a display that beats [hidden] */
@media (max-width: 480px) {
  .delve-bar button { padding: 0 8px; letter-spacing: 0; }
  .delve-bar .delve-select { min-width: 0; flex: 1 1 0; width: 0; }
  .delve-bar .delve-fav-label, .delve-bar .delve-hidden-label { display: none; }
}
html[data-delve-bar] :is(.app--guide, .app--watch:not(.app--channel)) .tv-grid .grid-time-header { top: 52px; }
:is(.app--guide, .app--watch:not(.app--channel)) .grid-time-header { order: -1; }
:is(.app--guide, .app--watch:not(.app--channel)) :is(.grid-row[data-delve-hide], .grid-row[data-delve-hide] + .guide-card) { display: none !important; }
:is(.app--guide, .app--watch:not(.app--channel)) .grid-row[data-delve-dim] { opacity: .45; }
@keyframes delve-rise { from { background-color: color-mix(in srgb, var(--8s-yellow, #ffd740) 30%, transparent); } to { background-color: transparent; } }
:is(.app--guide, .app--watch:not(.app--channel)) .grid-row[data-delve-rise] { animation: delve-rise 2s ease-out; }
.delve-chan-actions { grid-column: 1 / -1; display: flex; gap: 8px; }
.delve-chan-actions button { flex: 1 1 0; }
.delve-chan-actions [hidden] { display: none; }
.delve-star, .delve-hidebtn { flex: 0 0 auto; align-self: center; width: 16px; height: 28px; margin: 0 0 0 -2px; padding: 0; border: 0; background: transparent; cursor: pointer; font-size: 16px; line-height: 28px; color: inherit; opacity: .35; }
.delve-star:hover, .delve-hidebtn:hover { opacity: 1; }
html[data-delve-favorites] .grid-channel-fav { display: none; }
.delve-star.on { opacity: 1; color: var(--8s-yellow, #ffd740); }
.delve-bar button:focus-visible, .delve-bar select:focus-visible, .delve-star:focus-visible, .delve-hidebtn:focus-visible { outline: 2px solid var(--cyan, #00ccdd); outline-offset: 2px; }
`;

  const guideRows = () => Array.from(document.querySelectorAll(':is(.app--guide, .app--watch:not(.app--channel)) .tv-grid .grid-row'));
  // Favorites are the site's own list: its Profile page edits the same one, and signed in it follows the account.
  function siteFavorites() {
    try {
      const list = JSON.parse(localStorage.getItem(SITE_FAVORITES_KEY) || '[]');
      return Array.isArray(list) ? list.filter(id => typeof id === 'string') : [];
    } catch (e) { return []; }
  }
  function setSiteFavorites(list) {
    try {
      if (list.length) localStorage.setItem(SITE_FAVORITES_KEY, JSON.stringify(list));
      else localStorage.removeItem(SITE_FAVORITES_KEY);
    } catch (e) { console.warn('[delve] could not save favorites', e); return; }
    window.dispatchEvent(new CustomEvent(SITE_SETTINGS_EVENT));
  }
  function addSiteFavorites(ids) {
    const list = siteFavorites();
    const added = ids.filter((id, i) => id && !list.includes(id) && ids.indexOf(id) === i);
    if (added.length) setSiteFavorites(list.concat(added));
  }
  const isFav = id => siteFavorites().includes(id);
  function toggleFav(id) {
    const list = siteFavorites();
    setSiteFavorites(list.includes(id) ? list.filter(other => other !== id) : list.concat(id));
    ensureGuide();
  }
  // The Profile page, another tab or a signed-in account can change the list too.
  window.addEventListener(SITE_SETTINGS_EVENT, () => ensureGuide());
  window.addEventListener('storage', e => { if (e.key === SITE_FAVORITES_KEY || e.key === null) ensureGuide(); });

  const isHiddenChannel = id => settings.hiddenChannels.indexOf(id) !== -1;
  function toggleHiddenChannel(id) {
    const list = settings.hiddenChannels.slice();
    const i = list.indexOf(id);
    if (i === -1) list.push(id); else list.splice(i, 1);
    setSettings({ hiddenChannels: list });
    ensureGuide();
  }

  let bar = null, favBtn = null, hiddenBtn = null, sortSel = null;
  function buildBar() {
    const b = el('div', 'delve-bar');
    favBtn = el('button', 'delve-favbtn popup-toggle-btn');
    favBtn.append('★', el('span', 'delve-fav-label', ' Favorites'));   // the label hides on phones (see BAR_CSS)
    favBtn.title = 'Favorites only';
    favBtn.type = 'button';
    favBtn.addEventListener('click', () => { setSettings({ favOnly: !settings.favOnly }); ensureGuide(); });
    hiddenBtn = el('button', 'delve-hiddenbtn popup-toggle-btn');
    hiddenBtn.append('⊘', el('span', 'delve-hidden-label', ' Hidden'));
    hiddenBtn.title = 'Show hidden channels';
    hiddenBtn.type = 'button';
    hiddenBtn.addEventListener('click', () => { setSettings({ showHidden: !settings.showHidden }); ensureGuide(); });
    sortSel = el('select', 'delve-select bbtn bbtn-outline');
    sortSel.setAttribute('aria-label', 'Sort channels');
    Object.keys(SORTS).forEach(k => { const o = el('option', null, (window.matchMedia('(max-width: 480px)').matches ? '' : 'Sort: ') + SORTS[k]); o.value = k; sortSel.append(o); });
    sortSel.addEventListener('change', () => { setSettings({ sort: sortSel.value }); ensureGuide(); });
    b.append(favBtn, hiddenBtn, sortSel);
    return b;
  }
  // The sort in effect: Channel # when the Sort feature is off, or when "Favorites first" is chosen but Favorites is off.
  const effectiveSort = () => !settings.sortOn ? 'dial' : (settings.sort === 'favorites' && !settings.favoritesOn ? 'dial' : settings.sort);

  function ensureBar() {
    const grid = document.querySelector(':is(.app--guide, .app--watch:not(.app--channel)) .tv-grid');
    // With every tool switched off there is nothing to put on the bar, so there is no bar.
    if (!grid || !(settings.favoritesOn || settings.hideChannelsOn || settings.sortOn)) {
      if (bar && bar.parentNode) bar.remove();
      root.removeAttribute('data-delve-bar');
      return;
    }
    if (!bar) bar = buildBar();
    const first = grid.firstElementChild;
    const slot = first && first.classList.contains('delve-modebar') ? first.nextElementSibling : first;   // the tape stack's tabs, when on, come first
    if (slot !== bar) grid.insertBefore(bar, slot);
    root.setAttribute('data-delve-bar', '1');
    favBtn.hidden = !settings.favoritesOn;
    hiddenBtn.hidden = !settings.hideChannelsOn;
    hiddenBtn.classList.toggle('popup-toggle-btn--on', settings.showHidden);
    hiddenBtn.setAttribute('aria-pressed', String(settings.showHidden));
    sortSel.hidden = !settings.sortOn;
    const favOpt = sortSel.querySelector('option[value="favorites"]');
    if (favOpt) { favOpt.disabled = !settings.favoritesOn; favOpt.hidden = !settings.favoritesOn; }
    favBtn.classList.toggle('popup-toggle-btn--on', settings.favOnly);
    favBtn.setAttribute('aria-pressed', String(settings.favOnly));
    if (sortSel.value !== effectiveSort()) sortSel.value = effectiveSort();
  }

  function ensureStars(rows) {
    if (root.hasAttribute('data-delve-favorites') !== settings.favoritesOn) root.toggleAttribute('data-delve-favorites', settings.favoritesOn);   // Delve's star replaces the site's
    if (!settings.favoritesOn) { document.querySelectorAll('.delve-star').forEach(n => n.remove()); return; }
    rows.forEach(row => {
      const info = row.querySelector('.grid-channel-info');
      if (!info) { warnMissing('.grid-channel-info', 'Favorites'); return; }
      let star = info.querySelector(':scope > .delve-star');
      if (!star) {
        star = el('button', 'delve-star');
        star.type = 'button';
        star.textContent = '★';
        info.prepend(star);   // left of the channel number
      }
      const on = isFav(row.dataset.channel);
      star.classList.toggle('on', on);
      star.setAttribute('aria-pressed', String(on));
      const label = on ? 'Remove from favorites' : 'Add to favorites';
      if (star.title !== label) { star.title = label; star.setAttribute('aria-label', label); }
    });
  }

  function ensureHideButtons(rows) {
    if (!settings.hideChannelsOn) { document.querySelectorAll('.delve-hidebtn').forEach(n => n.remove()); return; }
    rows.forEach(row => {
      const info = row.querySelector('.grid-channel-info');
      if (!info) { warnMissing('.grid-channel-info', 'Hide channels'); return; }
      let btn = info.querySelector(':scope > .delve-hidebtn');
      if (!btn) {
        btn = el('button', 'delve-hidebtn');
        btn.type = 'button';
        const star = info.querySelector(':scope > .delve-star');
        if (star) star.after(btn); else info.prepend(btn);
      }
      const hidden = isHiddenChannel(row.dataset.channel);
      const text = hidden ? '↺' : '✕';
      if (btn.textContent !== text) btn.textContent = text;
      const label = hidden ? 'Unhide channel' : 'Hide channel';
      if (btn.title !== label) { btn.title = label; btn.setAttribute('aria-label', label); }
    });
  }

  function applyFilter(rows) {
    rows.forEach(row => {
      const id = row.dataset.channel;
      const channelHidden = settings.hideChannelsOn && isHiddenChannel(id);
      const hide = (settings.favoritesOn && settings.favOnly && !isFav(id)) || (channelHidden && !settings.showHidden);
      if (hide !== row.hasAttribute('data-delve-hide')) row.toggleAttribute('data-delve-hide', hide);
      const dim = channelHidden && settings.showHidden;
      if (dim !== row.hasAttribute('data-delve-dim')) row.toggleAttribute('data-delve-dim', dim);
    });
  }

  let orderSig = '';
  let lastRanks = null;
  function flashRise(id, rows) {
    rows.filter(r => r.dataset.channel === id).forEach(row => {
      row.removeAttribute('data-delve-rise');
      void row.offsetWidth;   // restart the animation
      row.setAttribute('data-delve-rise', '');
      setTimeout(() => row.removeAttribute('data-delve-rise'), 2200);
    });
  }
  const rowViewers = row => {
    const v = row.querySelector('.grid-channel-viewers');
    if (!v) return 0;
    return parseInt(((v.getAttribute('title') || v.textContent) + '').replace(/[^\d]/g, ''), 10) || 0;
  };
  const rowName = row => (((row.querySelector('.grid-channel-name-text') || {}).textContent) || row.dataset.channel || '').trim().toLowerCase();
  function applyOrder(rows) {
    const sortKey = effectiveSort();
    let style = document.getElementById('delve-order');
    if (sortKey === 'dial') {
      if (orderSig !== 'dial' && style) style.textContent = '';
      orderSig = 'dial';
      lastRanks = null;
      return;
    }
    const seen = new Set();   // one order per channel
    const items = rows.filter(r => !seen.has(r.dataset.channel) && seen.add(r.dataset.channel))
      .map((row, i) => ({ id: row.dataset.channel, i, name: rowName(row), viewers: rowViewers(row), fav: isFav(row.dataset.channel) ? 0 : 1 }));
    // Names and viewer counts fill in after the rows appear, and change while watching: they belong in the signature.
    const sig = sortKey + '|' + items.map(it => [it.id, it.name, it.viewers, it.fav].join(':')).join(',');
    if (sig === orderSig && style && style.isConnected) return;
    orderSig = sig;
    if (!style) {
      style = document.createElement('style');
      style.id = 'delve-order';
    }
    if (!style.isConnected) (document.head || root).appendChild(style);
    const cmp = {
      name: (a, b) => a.name.localeCompare(b.name) || a.i - b.i,
      viewers: (a, b) => b.viewers - a.viewers || a.i - b.i,
      favorites: (a, b) => a.fav - b.fav || a.i - b.i,
    }[sortKey];
    items.sort(cmp);
    const ranks = new Map(items.map((it, n) => [it.id, n]));
    if (lastRanks && lastRanks.sortKey === sortKey) items.forEach(it => { if (lastRanks.map.has(it.id) && ranks.get(it.id) < lastRanks.map.get(it.id)) flashRise(it.id, rows); });
    lastRanks = { sortKey, map: ranks };
    // The site's program card is its own element right after the channel's row: it takes the row's order (ties keep page order).
    style.textContent = items.map((it, n) => {
      const id = CSS.escape(it.id), guide = ':is(.app--guide, .app--watch:not(.app--channel))';
      return guide + ' .grid-row[data-channel="' + id + '"], ' + guide + ' .guide-card:has(.scard[data-channel="' + id + '"]){order:' + (n + 1) + '}';
    }).join('\n');
  }

  // ---------------------------------------------------------------------------
  // Key row icons: the player buttons Delve adds (THEATER, PICTURE, AUDIO, TUBE, WATERMARK, AUTO) show an icon, with the name in the tooltip.
  // ---------------------------------------------------------------------------
  const KEY_ICON_CSS = `
:is(.stage-volume-bar, .stage-dvr-bar) .delve-key-icon { display: inline-flex; align-items: center; justify-content: center; gap: 4px; }
.delve-key-icon svg { display: block; width: 14px; height: 14px; fill: none; stroke: currentColor; stroke-width: 1.5; stroke-linecap: round; stroke-linejoin: round; pointer-events: none; }
@media (max-width: 480px) {
  .stage--watch:not(.stage--fill) .stage-keys.stage-keys--more { max-height: 260px; }
  .stage:not(.stage--fill) .stage-keys--more::before { content: ""; order: 13; flex: 0 0 100%; height: 0; }
  .stage:not(.stage--fill) .stage-keys--more :is(.stage-volume-bar, .stage-dvr-bar) > :is(.delve-audio-ctl, .delve-picture-ctl, .delve-crt-ctl, .delve-watermark-ctl, .delve-auto-ctl, .delve-theater-key) { order: 14; flex: 1 1 0; padding: 0 1px; }
  .stage:not(.stage--fill) .stage-keys--more .stage-volume-bar > .delve-theater-key { padding: 0; }
  .stage:not(.stage--fill) .stage-keys--more :is(.delve-audio-ctl, .delve-picture-ctl, .delve-crt-ctl, .delve-watermark-ctl, .delve-auto-ctl) > button { flex: 1 1 auto; }
}
`;
  const KEY_ICONS = {
    theater: '<rect x="1.5" y="3" width="13" height="10" rx="1"/><rect x="4.5" y="6" width="7" height="4" fill="currentColor"/>',
    picture: '<circle cx="8" cy="8" r="5.5"/><path d="M8 2.5v11a5.5 5.5 0 0 0 0-11z" fill="currentColor"/>',
    audio: '<path d="M4 2.5v11M8 2.5v11M12 2.5v11"/><rect x="2.5" y="9" width="3" height="2" fill="currentColor"/><rect x="6.5" y="4" width="3" height="2" fill="currentColor"/><rect x="10.5" y="7" width="3" height="2" fill="currentColor"/>',
    tube: '<rect x="2" y="2.5" width="12" height="9" rx="3"/><path d="M5.5 14h5"/>',
    auto: '<path d="M13.5 8a5.5 5.5 0 1 1-1.8-4.1"/><path d="M13.5 2.5v3.2h-3.2"/><circle cx="8" cy="8" r="1.2" fill="currentColor"/>',
    watermark: '<path d="M8 2s-4.5 4.6-4.5 8a4.5 4.5 0 0 0 9 0C12.5 6.6 8 2 8 2z"/><path d="M6 10.5a2.2 2.2 0 0 0 2 2" />',
  };
  function setKeyIcon(button, icon, name, tip) {
    button.classList.add('delve-key-icon');
    button.setAttribute('aria-label', name);
    button.title = tip;
    button.innerHTML = '<svg viewBox="0 0 16 16" aria-hidden="true">' + KEY_ICONS[icon] + '</svg>';
  }
  // PICTURE (or TUBE), WATERMARK and THEATER sit together, in this order, at the end of the bar after the site's keys.
  const PICTURE_KEY_ORDER = ['delve-picture-ctl', 'delve-crt-ctl', 'delve-watermark-ctl', 'delve-theater-key'];
  function placePictureKey(bar, ctl) {
    const laterKeys = PICTURE_KEY_ORDER.slice(PICTURE_KEY_ORDER.findIndex(name => ctl.classList.contains(name)) + 1);
    const before = laterKeys.map(name => bar.querySelector(':scope > .' + name)).find(Boolean) || null;
    if (ctl.parentElement === bar && ctl.nextElementSibling === before) return;
    bar.insertBefore(ctl, before);
  }
  // ---------------------------------------------------------------------------
  // Guide mute button, volume memory and the volume slider popup. (The Now line and playhead went with the Extended guide.)
  // ---------------------------------------------------------------------------
  // Mute button in the guide. The site draws its mute button in the guide controls only after audio is unlocked by a click; on
  // a fresh load the browser mutes the video and there is no button. Add one in the same place, with the same look and icon.
  // Its click sets the video's muted flag itself (the browser only allows unmuting from a click), then clicks the site's
  // hidden button if the site's muted state no longer matches. Hidden by CSS (and removed) whenever the site's own button is there.
  const MUTE_SVG = d => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" width="16" height="16" aria-hidden="true">' + d + '</svg>';
  const MUTE_ICON_ON = MUTE_SVG('<path d="M13.5 4.06c0-1.336-1.616-2.005-2.56-1.06l-4.5 4.5H4.508c-1.141 0-2.318.664-2.66 1.905A9.76 9.76 0 0 0 1.5 12c0 .898.121 1.768.35 2.595.341 1.24 1.518 1.905 2.659 1.905h1.93l4.5 4.5c.945.945 2.561.276 2.561-1.06V4.06ZM17.78 9.22a.75.75 0 1 0-1.06 1.06L18.44 12l-1.72 1.72a.75.75 0 1 0 1.06 1.06l1.72-1.72 1.72 1.72a.75.75 0 1 0 1.06-1.06L20.56 12l1.72-1.72a.75.75 0 1 0-1.06-1.06l-1.72 1.72-1.72-1.72Z"></path>');   // the site's own "muted" speaker
  const MUTE_ICON_OFF = MUTE_SVG('<path d="M13.5 4.06c0-1.336-1.616-2.005-2.56-1.06l-4.5 4.5H4.508c-1.141 0-2.318.664-2.66 1.905A9.76 9.76 0 0 0 1.5 12c0 .898.121 1.768.35 2.595.341 1.24 1.518 1.905 2.659 1.905h1.93l4.5 4.5c.945.945 2.561.276 2.561-1.06V4.06ZM18.584 5.106a.75.75 0 0 1 1.06 0c3.808 3.807 3.808 9.98 0 13.788a.75.75 0 0 1-1.06-1.06 8.25 8.25 0 0 0 0-11.668.75.75 0 0 1 0-1.06Z"></path><path d="M15.932 7.757a.75.75 0 0 1 1.061 0 6 6 0 0 1 0 8.486.75.75 0 0 1-1.06-1.061 4.5 4.5 0 0 0 0-6.364.75.75 0 0 1 0-1.06Z"></path>');   // the site's own "sound on" speaker
  function setMuted(toMuted) {
    const v = document.querySelector('video'), s = document.querySelector('.stage-volume-bar .player-mute-btn');
    if (!v) { if (s) s.click(); return; }
    v.muted = toMuted;
    if (!toMuted) {   // the video starts at full volume and the site's slider only applies after a mute toggle: apply it now
      const sl = document.querySelector('.player-volume-slider'), want = sl ? parseFloat(sl.value) : NaN;
      if (want >= 0 && want <= 1 && v.volume !== want) v.volume = want;
    }
    if (s) setTimeout(() => { if (/^Unmute/.test(s.title) !== toMuted) s.click(); }, 0);
  }
  function muteClick() {
    const v = document.querySelector('video');
    if (!v) { const s = document.querySelector('.stage-volume-bar .player-mute-btn'); if (s) s.click(); return; }
    setMuted(!v.muted);
  }
  // Volume memory. The site keeps no volume between loads. Delve saves the volume when it changes while unmuted, and applies
  // it to the site's slider once per page load.
  let volRestored = false;
  function restoreVolume() {
    if (volRestored) return;
    const sl = document.querySelector('.player-volume-slider:not(.delve-slider)');
    if (!sl) return;
    volRestored = true;
    if (parseFloat(sl.value) === settings.volume) return;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(sl, String(settings.volume));
    sl.dispatchEvent(new Event('input', { bubbles: true }));
  }
  // Mute memory: saved when you change it (a click or key just before), not on page load (the browser starts the video muted).
  // If you left it unmuted, the first click or key unmutes it (the browser requires a gesture), unless that click is on a mute
  // button or the key is M.
  let lastGesture = 0, autoUnmuteDone = false;
  const gesture = () => { lastGesture = Date.now(); };
  document.addEventListener('pointerdown', gesture, true);
  document.addEventListener('keydown', gesture, true);
  document.addEventListener('volumechange', e => {
    const v = e.target;
    if (!volRestored || !v || v.tagName !== 'VIDEO') return;
    if (!v.muted) {
      const vol = Math.round(v.volume * 100) / 100;
      if (vol !== settings.volume) { settings.volume = vol; save(settings); }
    }
    if (Date.now() - lastGesture < 1500 && v.muted !== settings.muted) { settings.muted = v.muted; save(settings); }
  }, true);
  function autoUnmute(e) {
    if (autoUnmuteDone) return;
    const v = document.querySelector('video');
    if (!v || !volRestored) return;
    autoUnmuteDone = true;
    if (settings.muted !== false || !v.muted) return;
    if (e.type === 'keydown' ? (e.key === 'm' || e.key === 'M') : (e.target && e.target.closest && e.target.closest('.player-mute-btn, .guide-ctrl-mute, #delve-mute'))) return;
    setMuted(false);
  }
  document.addEventListener('click', autoUnmute, true);
  document.addEventListener('keydown', autoUnmute, true);
  function ensureMute() {
    restoreVolume();
    const all = document.querySelectorAll('#delve-mute');
    for (let i = 1; i < all.length; i++) all[i].remove();
    let mine = all[0];
    const ctl = document.querySelector('.app--guide .stage-guide-controls');
    const src = document.querySelector('.stage-volume-bar .player-mute-btn');
    if (!ctl || !src || document.querySelector('.guide-ctrl-mute')) { if (mine) mine.remove(); return; }
    if (!mine) {
      mine = document.createElement('button');
      mine.id = 'delve-mute'; mine.type = 'button'; mine.className = 'guide-ctrl-btn';
      mine.addEventListener('click', muteClick);
    }
    if (mine.parentElement !== ctl) ctl.append(mine);
    const v = document.querySelector('video');
    const muted = v ? v.muted : /^Unmute/.test(src.title);   // the video's real state (on a fresh load the site says "unmuted" while the browser keeps the video muted)
    const title = muted ? 'Unmute (M)' : 'Mute (M)', icon = muted ? MUTE_ICON_ON : MUTE_ICON_OFF;
    if (mine.title !== title) mine.title = title;
    if (mine.dataset.state !== (muted ? 'muted' : 'on')) { mine.dataset.state = muted ? 'muted' : 'on'; mine.innerHTML = icon; }
  }
  document.addEventListener('volumechange', () => { if (document.getElementById('delve-mute')) ensureMute(); }, true);   // media events do not bubble: capture

  // Volume slider in the guide: the site's slider is clipped away in the compact player, so hovering a mute button shows one.
  const MUTE_BUTTON_SELECTOR = '#delve-mute, .guide-ctrl-mute';
  const VOLUME_POPUP_CSS = `
:root #delve-volume-popup { position: fixed; z-index: 1000; bottom: auto; transform: none; width: 180px; box-sizing: border-box; }
:root #delve-volume-popup[hidden] { display: none; }
#delve-volume-popup .cc-panel-head { display: flex; justify-content: space-between; text-align: left; }
:root #delve-volume-popup .delve-slider.player-volume-slider { display: block; flex: none; width: 100%; max-width: none; margin: 0 0 4px; box-sizing: border-box; }
`;
  let volumePopup = null, volumePopupSlider = null, volumePopupValue = null, volumePopupHideTimer = 0;
  function showVolumeInPopup(volume) {
    volumePopupSlider.value = volume;
    volumePopupSlider.style.setProperty('--volume-pct', volume * 100 + '%');
    volumePopupValue.textContent = Math.round(volume * 100) + '%';
  }
  function setVolumeFromPopup() {
    const video = document.querySelector('video'), siteSlider = document.querySelector('.player-volume-slider:not(.delve-slider)');
    const volume = Number(volumePopupSlider.value);
    showVolumeInPopup(volume);
    if (video) video.volume = volume;
    if (!siteSlider) return;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(siteSlider, String(volume));
    siteSlider.dispatchEvent(new Event('input', { bubbles: true }));
  }
  function showVolumePopup(button) {
    const video = document.querySelector('video');
    if (!video) return;
    clearTimeout(volumePopupHideTimer);
    if (!volumePopup) {
      volumePopup = document.createElement('div');
      volumePopup.id = 'delve-volume-popup'; volumePopup.className = 'cc-panel'; volumePopup.hidden = true;
      volumePopupSlider = document.createElement('input');
      volumePopupSlider.type = 'range'; volumePopupSlider.className = 'player-volume-slider delve-slider';
      volumePopupSlider.min = 0; volumePopupSlider.max = 1; volumePopupSlider.step = 0.01;
      volumePopupSlider.addEventListener('input', setVolumeFromPopup);
      volumePopupValue = document.createElement('span');
      const head = document.createElement('label');
      head.className = 'cc-panel-head';
      head.append('Volume', volumePopupValue);
      volumePopup.append(head, volumePopupSlider);
      document.body.append(volumePopup);
    }
    showVolumeInPopup(video.volume);
    volumePopup.hidden = false;
    const buttonBox = button.getBoundingClientRect(), popupBox = volumePopup.getBoundingClientRect();
    const left = Math.min(Math.max(4, buttonBox.left + buttonBox.width / 2 - popupBox.width / 2), innerWidth - popupBox.width - 4);
    const above = buttonBox.top - popupBox.height - 2;
    volumePopup.style.left = left + 'px';
    volumePopup.style.top = (above >= 4 ? above : buttonBox.bottom + 2) + 'px';
  }
  document.addEventListener('mouseover', e => {
    if (!volumePopup && !settings.volumePopup) return;
    const over = e.target.closest ? e.target : e.target.parentElement;
    const button = over && over.closest(MUTE_BUTTON_SELECTOR);
    if (button && settings.volumePopup) { showVolumePopup(button); return; }
    if (!volumePopup || volumePopup.hidden || e.buttons || (over && over.closest('#delve-volume-popup'))) return;
    clearTimeout(volumePopupHideTimer);
    volumePopupHideTimer = setTimeout(() => { volumePopup.hidden = true; }, 250);
  });

  // The site hides its own watcher badge in this theme; Delve's copy uses the same class and shows itself.
  const WATCHERS_CSS = `
#delve-watchers { display: inline-flex !important; order: 7; margin-left: var(--space-2); }
`;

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
@media (max-width: 480px) { :root .delve-crt-ctl .delve-crt-panel { position: fixed; left: 50%; right: auto; top: 50%; bottom: auto; transform: translate(-50%, -50%); max-height: calc(100vh - 40px); overflow-y: auto; } }
.delve-crt-panel .delve-crt-tabs { margin: 0 0 8px; }
.delve-crt-panel .delve-crt-tabs button { flex: 1; }
.delve-crt-panel .delve-crt-empty { margin: 0; font-size: 11px; opacity: 0.7; white-space: normal; }
.delve-crt-panel .delve-crt-subhead { margin: 8px 0 6px; font-size: 12px; color: var(--cyan, #00ccdd); letter-spacing: 0.04em; text-transform: uppercase; }
.delve-crt-panel .delve-crt-subhead:first-child { margin-top: 0; }
.delve-crt-save { display: flex; gap: 6px; margin: 0 0 8px; }
.delve-crt-save input { flex: 1; min-width: 0; box-sizing: border-box; min-height: 22px; padding: 2px 6px; font: inherit; font-size: 11px; color: inherit; background: transparent; border: 1px solid currentColor; border-radius: 3px; }
.delve-crt-preset { display: flex; gap: 6px; margin: 0 0 4px; }
:root .delve-crt-panel :is(.delve-crt-preset, .delve-crt-save) button { padding: 2px 8px; min-height: 22px; font-size: 11px; line-height: 1.2; letter-spacing: 0; }
.delve-crt-preset button:first-child { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: left; }
.delve-crt-panel .delve-group-head { margin: 8px 0 6px; font-size: 12px; }
.delve-crt-panel .delve-group-head:first-child { margin-top: 0; }
.delve-crt-panel .delve-group-body { margin-bottom: 4px; }
.delve-crt-panel .delve-row { margin: 0 0 6px; gap: 8px; }
.delve-crt-panel .delve-label { font-size: 11px; }
.delve-crt-panel .delve-crt-stack { flex-wrap: wrap; }
.delve-crt-panel .delve-crt-stack .delve-seg { flex: 1 0 100%; }
.delve-crt-panel .delve-seg { flex: 0 0 auto; gap: 4px; margin: 0; }
:root .delve-crt-panel .delve-seg button { padding: 2px 8px; min-height: 22px; font-size: 11px; line-height: 1.2; letter-spacing: 0; }
.delve-crt-slider { display: grid; grid-template-columns: 104px 1fr 40px; gap: 6px; align-items: center; margin: 0 0 6px; font-size: 11px; color: var(--cyan, #00ccdd); letter-spacing: 0.04em; text-transform: uppercase; }
.delve-crt-slider > :last-child { text-align: right; }
.delve-crt-slider > :first-child { white-space: normal; overflow-wrap: anywhere; line-height: 1.15; }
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

  // Sphere seen from a distance: maps a point of the screen (-0.5..0.5 each way) to the point of the flat picture shown there.
  function crtSphereWarp(curvature, aspect, angle) {
    if (!(curvature > 0)) return null;
    const R = 1 / curvature, D = CRT_VIEW_DISTANCE, L = 0.5 / Math.tan(angle * Math.PI / 360);
    const diagonal = Math.hypot(aspect, 1), w = aspect / diagonal, h = 1 / diagonal;
    const forward = (u, v) => {
      const a = u * u + v * v + L * L, b = (R - L) * L, c = L * L - 2 * R * L;
      const t = (-b + Math.sqrt(b * b - a * c)) / a;
      const k = D / (D - L * (t - 1));
      return [u * t * k, v * t * k];
    };
    const sx0 = forward(w / 2, 0)[0], sy0 = forward(0, h / 2)[1];
    const warp = (cx, cy) => {
      const dx = 2 * cx * sx0, dy = 2 * cy * sy0;
      const a = dx * dx + dy * dy + D * D, b = D * (D + R), c = D * D + 2 * D * R;
      const disc = b * b - a * c;
      if (disc < 0) return [cx * 4, cy * 4];
      const t = c / (b + Math.sqrt(disc));
      const k = L - D * (t - 1);
      if (k <= 1e-6) return [cx * 4, cy * 4];
      return [dx * t * L / k / w, dy * t * L / k / h];
    };
    warp.gl = { R, D, L, w, h, sx0, sy0 };
    return warp;
  }

  // The picture cut into tiles, each drawn with the affine transform that best matches the warp there.
  function crtBuildMesh(width, height, warp) {
    const curvature = 1 / warp.gl.R;
    const cell = crtClamp(96 * Math.sqrt(0.6 / (2.2 * curvature)), Math.sqrt(width * height / 1200), 96);
    const nx = Math.max(2, Math.ceil(width / cell)), ny = Math.max(2, Math.ceil(height / cell));
    const stride = nx + 1;
    const nodeX = new Float32Array(stride * (ny + 1)), nodeY = new Float32Array(stride * (ny + 1));
    for (let j = 0; j <= ny; j++) {
      for (let i = 0; i <= nx; i++) {
        const [sx, sy] = warp(i / nx - 0.5, j / ny - 0.5);
        nodeX[j * stride + i] = (sx + 0.5) * width;
        nodeY[j * stride + i] = (sy + 0.5) * height;
      }
    }
    const tiles = [];
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const p00 = j * stride + i, p10 = p00 + 1, p01 = p00 + stride, p11 = p01 + 1;
        const sxs = [nodeX[p00], nodeX[p10], nodeX[p01], nodeX[p11]], sys = [nodeY[p00], nodeY[p10], nodeY[p01], nodeY[p11]];
        const sx0 = Math.max(0, Math.min(...sxs) - 1), sx1 = Math.min(width, Math.max(...sxs) + 1);
        const sy0 = Math.max(0, Math.min(...sys) - 1), sy1 = Math.min(height, Math.max(...sys) + 1);
        if (sx1 - sx0 < 0.5 || sy1 - sy0 < 0.5) continue;
        const ux = (nodeX[p10] - nodeX[p00] + nodeX[p11] - nodeX[p01]) / 2, uy = (nodeY[p10] - nodeY[p00] + nodeY[p11] - nodeY[p01]) / 2;
        const vx = (nodeX[p01] - nodeX[p00] + nodeX[p11] - nodeX[p10]) / 2, vy = (nodeY[p01] - nodeY[p00] + nodeY[p11] - nodeY[p10]) / 2;
        const centerX = (sxs[0] + sxs[1] + sxs[2] + sxs[3]) / 4, centerY = (sys[0] + sys[1] + sys[2] + sys[3]) / 4;
        const det = ux * vy - vx * uy;
        if (Math.abs(det) < 1e-9) continue;
        const tileW = width / nx, tileH = height / ny, destX = (i + 0.5) * tileW, destY = (j + 0.5) * tileH;
        const a = tileW * vy / det, c = -tileW * vx / det, b = -tileH * uy / det, d = tileH * ux / det;
        tiles.push([a, b, c, d, destX - (a * centerX + c * centerY), destY - (b * centerX + d * centerY), sx0, sy0, sx1 - sx0, sy1 - sy0]);
      }
    }
    return tiles;
  }
  function crtDrawMesh(ctx, source, tiles) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'low';
    for (const t of tiles) {
      ctx.setTransform(t[0], t[1], t[2], t[3], t[4], t[5]);
      ctx.drawImage(source, t[6], t[7], t[8], t[9], t[6], t[7], t[8], t[9]);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  // The mask patterns from v3: which color lights each cell of the tile (-1 is a dark slot). The other colors are 1 - strength.
  const CRT_MASK_CELLS = {
    grille: { w: 3, h: 1, channel: x => x },
    shadow: { w: 6, h: 2, channel: (x, y) => Math.floor(((x + y * 3) % 6) / 2) },
    slot: { w: 6, h: 4, channel: (x, y) => (x < 3 ? y === 3 : y === 1) ? -1 : x % 3 },
  };
  // average is the mean light that gets through; data is the tile's pixels (read back from the canvas they would be blocked by some browsers' fingerprinting protection).
  function crtMaskTile(type, strength) {
    const cells = CRT_MASK_CELLS[type];
    const canvas = document.createElement('canvas');
    canvas.width = cells.w; canvas.height = cells.h;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(cells.w, cells.h);
    const dark = Math.round((1 - strength) * 255);
    let sum = 0;
    for (let y = 0; y < cells.h; y++) {
      for (let x = 0; x < cells.w; x++) {
        const lit = cells.channel(x, y), at = (y * cells.w + x) * 4;
        for (let channel = 0; channel < 3; channel++) { image.data[at + channel] = channel === lit ? 255 : dark; sum += image.data[at + channel]; }
        image.data[at + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    return { tile: canvas, average: sum / (cells.w * cells.h * 3 * 255), data: image.data, width: cells.w, height: cells.h };
  }

  // Mean brightness the scanlines leave, so the picture can be lifted back (the gain).
  function crtBeamResponse({ H, ey, phase, amt, sN }) {
    const span = ey / H;
    const gauss = (d, s) => Math.exp(-(d * d) / (2 * s * s));
    const profile = f => {
      let sum = 0;
      for (let tap = 0; tap < 4; tap++) {
        const d = f + ((tap + 0.5) / 4 - 0.5) * span - 0.5;
        sum += gauss(d, sN) + gauss(d - 1, sN) + gauss(d + 1, sN);
      }
      return Math.min(1, sum / 4);
    };
    let total = 0;
    for (let y = 0; y < H; y++) {
      const t = (y + 0.5) / H * ey + phase;
      total += 1 - amt * (1 - profile(t - Math.floor(t)));
    }
    return total / H;
  }

  // The WebGL pass: scanline light, mask and curved frame as images at screen resolution. Drawn once per change, not per frame.
  const CRT_VERTEX = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }';
  const CRT_FRAGMENT = `
precision highp float;
uniform vec2 uRes;
uniform float uEy, uPhase, uAmt, uSN, uSW, uMode, uMaskMode, uMaskOn, uLineBend;
uniform int uWarp;
uniform float uR, uD, uL, uRW, uRH, uSX0, uSY0, uCorner, uRAsp;
uniform sampler2D uMask;
uniform vec2 uMaskSize;
float gauss(float d, float s) { return exp(-(d * d) / (2.0 * s * s)); }
float profile(float f, float s, float win) {
  float sum = 0.0;
  for (int k = 0; k < 4; k++) {
    float d = f + ((float(k) + 0.5) / 4.0 - 0.5) * win - 0.5;
    sum += gauss(d, s) + gauss(d - 1.0, s) + gauss(d + 1.0, s);
  }
  return min(1.0, sum / 4.0);
}
vec3 maskAt(vec2 p) { return texture2D(uMask, (mod(p, uMaskSize) + 0.5) / uMaskSize).rgb; }
vec3 smoothAt(vec2 mp) {
  vec2 m0 = floor(mp), fr = mp - m0;
  vec3 top = mix(maskAt(m0), maskAt(m0 + vec2(1.0, 0.0)), fr.x);
  vec3 bot = mix(maskAt(m0 + vec2(0.0, 1.0)), maskAt(m0 + vec2(1.0, 1.0)), fr.x);
  return mix(top, bot, fr.y);
}
vec2 warp(vec2 c) {
  if (uWarp != 2) return c;
  float dx = 2.0 * c.x * uSX0, dy = 2.0 * c.y * uSY0;
  float a = dx * dx + dy * dy + uD * uD, b = uD * (uD + uR), cc = uD * uD + 2.0 * uD * uR;
  float disc = b * b - a * cc;
  if (disc < 0.0) return c * 4.0;
  float t = cc / (b + sqrt(disc));
  float k = uL - uD * (t - 1.0);
  if (k <= 1e-6) return c * 4.0;
  return vec2(dx * t * uL / k / uRW, dy * t * uL / k / uRH);
}
void main() {
  vec2 pix = vec2(gl_FragCoord.x - 0.5, uRes.y - gl_FragCoord.y - 0.5);
  vec2 c = (pix + 0.5) / uRes - 0.5;
  vec2 s = warp(c);
  float cov;
  if (uCorner > 0.0) {
    vec2 q = vec2(abs(s.x) * uRAsp - (0.5 * uRAsp - uCorner), abs(s.y) - (0.5 - uCorner));
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uCorner;
    cov = clamp(0.5 - d * uRes.y, 0.0, 1.0);
  } else {
    cov = clamp((0.5 - abs(s.x)) * uRes.x + 0.5, 0.0, 1.0) * clamp((0.5 - abs(s.y)) * uRes.y + 0.5, 0.0, 1.0);
  }
  float f = fract(((uLineBend > 0.5 ? s.y : c.y) + 0.5) * uEy + uPhase);
  float v = 1.0 - uAmt * (1.0 - profile(f, uMode > 0.5 && uMode < 1.5 ? uSW : uSN, uEy / uRes.y));
  if (uMode > 2.5) v = 1.0;
  if (uMode > 3.5) cov = 1.0;
  vec3 col = vec3(v * cov);
  if (uMaskOn > 0.5) {
    if (uWarp == 2 && uMaskMode > 0.5) {
      vec2 bend = vec2(s.x - warp(vec2(c.x, 0.0)).x, s.y - warp(vec2(0.0, c.y)).y) * uRes;
      col *= smoothAt(pix + bend);
    } else col *= maskAt(pix);
  }
  gl_FragColor = vec4(col, 1.0);
}`;
  const CRT_UNIFORMS = ['uRes', 'uEy', 'uPhase', 'uAmt', 'uSN', 'uSW', 'uMode', 'uMask', 'uMaskSize', 'uMaskOn', 'uWarp', 'uMaskMode', 'uLineBend', 'uR', 'uD', 'uL', 'uRW', 'uRH', 'uSX0', 'uSY0', 'uCorner', 'uRAsp'];
  const crtGl = { canvas: null, gl: null, uniforms: null, maskTexture: null, maskTile: null, broken: false };

  function crtGlInit() {
    if (crtGl.gl) return true;
    if (crtGl.broken) return false;
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true });
      if (!gl) throw new Error('no WebGL');
      const precision = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
      if (!precision || precision.precision < 16) throw new Error('no highp float in fragment shaders');
      const compile = (type, source) => {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
        return shader;
      };
      const program = gl.createProgram();
      gl.attachShader(program, compile(gl.VERTEX_SHADER, CRT_VERTEX));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, CRT_FRAGMENT));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      const uniforms = {};
      CRT_UNIFORMS.forEach(name => { uniforms[name] = gl.getUniformLocation(program, name); });
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]
        .forEach(([name, value]) => gl.texParameteri(gl.TEXTURE_2D, name, value));
      gl.uniform1i(uniforms.uMask, 0);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const position = gl.getAttribLocation(program, 'p');
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
      canvas.addEventListener('webglcontextlost', event => { event.preventDefault(); crtGlFail('context lost'); });
      Object.assign(crtGl, { canvas, gl, uniforms, maskTexture: texture });
      return true;
    } catch (error) { crtGlFail(error.message || error); return false; }
  }
  function crtGlFail(reason) {
    if (!crtGl.broken) console.warn('[delve] WebGL unavailable (' + reason + '); drawing the CRT scanlines, mask and frame on a 2D canvas instead, which is slower when settings change');
    crtGl.broken = true;
    crtGl.gl = null;
    if (crt) { crt.mapsKey = ''; crt.frameKey = ''; crt.layerKeys = {}; }   // drawn again by the 2D fallback
    requestCrtLayout();
  }
  // A layer's canvas is sized (which clears it) before WebGL draws it; the fallback leaves the old layer (and its size) until the new one is ready.
  function crtSizeLayer(element, width, height) {
    if (crtGl.broken) return;
    element.width = width; element.height = height;
  }
  // targets: [context, mode] pairs; each is drawn by the shader and copied into the 2D context.
  function crtGlRender(p, targets) {
    if (!crtGlInit()) return crtSoftRender(p, targets);
    const { canvas, gl, uniforms } = crtGl;
    try {
      if (canvas.width !== p.W || canvas.height !== p.H) { canvas.width = p.W; canvas.height = p.H; }
      gl.viewport(0, 0, p.W, p.H);
      gl.uniform2f(uniforms.uRes, p.W, p.H);
      gl.uniform1f(uniforms.uEy, p.ey);
      gl.uniform1f(uniforms.uPhase, p.phase);
      gl.uniform1f(uniforms.uAmt, p.amt);
      gl.uniform1f(uniforms.uSN, p.sN);
      gl.uniform1f(uniforms.uSW, p.sW || p.sN);
      gl.uniform1i(uniforms.uWarp, p.warp ? 2 : 0);
      gl.uniform1f(uniforms.uMaskMode, p.warp && p.maskBend ? 1 : 0);
      gl.uniform1f(uniforms.uLineBend, p.lineBend ? 1 : 0);
      if (p.warp) {
        const w = p.warp;
        gl.uniform1f(uniforms.uR, w.R); gl.uniform1f(uniforms.uD, w.D); gl.uniform1f(uniforms.uL, w.L);
        gl.uniform1f(uniforms.uRW, w.w); gl.uniform1f(uniforms.uRH, w.h); gl.uniform1f(uniforms.uSX0, w.sx0); gl.uniform1f(uniforms.uSY0, w.sy0);
      }
      gl.uniform1f(uniforms.uCorner, p.corner);
      gl.uniform1f(uniforms.uRAsp, p.W / p.H);
      if (p.maskTile) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, crtGl.maskTexture);
        if (crtGl.maskTile !== p.maskTile) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, p.maskTile); crtGl.maskTile = p.maskTile; }
        gl.uniform2f(uniforms.uMaskSize, p.maskTile.width, p.maskTile.height);
      }
      for (const [ctx, mode] of targets) {
        gl.uniform1f(uniforms.uMode, mode);
        gl.uniform1f(uniforms.uMaskOn, p.maskTile && mode === CRT_MODE_MASK ? 1 : 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        ctx.globalCompositeOperation = 'copy';
        ctx.drawImage(canvas, 0, 0);
      }
      return !gl.isContextLost();
    } catch (error) { crtGlFail(error.message || error); return false; }
  }

  // The same layers without WebGL (a browser with it off): the shader's maths run for each pixel on the CPU. The work is done in
  // a Web Worker (one per layer) so the page keeps its frame rate, and a small "Drawing 42%" readout beside the TUBE button
  // shows how far it is. Where a worker cannot be made (the page's security policy), the same work is done on the page a few
  // rows between animation frames. A layer is swapped in whole when done; a newer request replaces a draw that is less than
  // half done and otherwise waits for it. The curve is worked out on a coarse grid of points and interpolated between them.
  const CRT_SOFT_TABLE = 1024, CRT_SOFT_GRID = 8, CRT_SOFT_ROWS = 8, CRT_SOFT_BUDGET_MS = 6;
  const crtSoft = { workers: {}, urls: [], broken: false, flights: new Map(), nextId: 1, jobs: new Map(), queued: new Map(), handle: 0, grid: { key: '', x: null, y: null }, batch: { total: 0, done: 0 }, showTimer: 0, hideTimer: 0 };

  function crtSoftRender(p, targets) {
    for (const [ctx, mode] of targets) {
      crtSoft.batch.total++;
      const worker = crtSoftWorker(mode);
      if (worker) {
        const id = crtSoft.nextId++;
        crtSoft.flights.set(id, { ctx, p, mode, progress: 0 });
        const { maskInfo } = p;
        try {
          worker.postMessage({ id, mode, p: { W: p.W, H: p.H, ey: p.ey, phase: p.phase, amt: p.amt, sN: p.sN, sW: p.sW, corner: p.corner, curvature: p.curvature, deflection: p.deflection, aspect: p.aspect, lineBend: p.lineBend, maskBend: p.maskBend, maskInfo: maskInfo && { data: maskInfo.data, width: maskInfo.width, height: maskInfo.height } } });
        } catch (error) { crtSoft.flights.delete(id); crtSoftLocal(p, ctx, mode); }
      } else crtSoftLocal(p, ctx, mode);
    }
    crtSoftReport();
    return true;
  }

  // The worker's source is made from this script's own functions, so it cannot drift from the page's maths.
  function crtSoftWorkerSource() {
    return [
      'const CRT_VIEW_DISTANCE = ' + CRT_VIEW_DISTANCE, 'const CRT_MODE_BLOOM = ' + CRT_MODE_BLOOM, 'const CRT_MODE_FRAME = ' + CRT_MODE_FRAME, 'const CRT_MODE_MASK = ' + CRT_MODE_MASK,
      'const CRT_SOFT_TABLE = ' + CRT_SOFT_TABLE, 'const CRT_SOFT_GRID = ' + CRT_SOFT_GRID,
      'const crtClamp = ' + crtClamp.toString(), crtSphereWarp.toString(), crtSoftJob.toString(), crtSoftWorkerMain.toString(), 'crtSoftWorkerMain();',
    ].join(';\n');
  }
  function crtSoftWorker(mode) {
    if (crtSoft.broken || typeof Worker === 'undefined') return null;
    if (!crtSoft.workers[mode]) {
      try {
        const url = URL.createObjectURL(new Blob([crtSoftWorkerSource()], { type: 'text/javascript' }));
        const worker = new Worker(url);
        worker.onmessage = crtSoftMessage;
        worker.onerror = event => { event.preventDefault(); crtSoftWorkerFailed(); };
        crtSoft.workers[mode] = worker;
        crtSoft.urls.push(url);
      } catch (error) { crtSoft.broken = true; return null; }
    }
    return crtSoft.workers[mode];
  }
  // A worker that cannot start (blocked by the page's policy) or fails: everything it had goes to the page instead.
  function crtSoftWorkerFailed() {
    if (crtSoft.broken) return;
    crtSoft.broken = true;
    const lost = [...crtSoft.flights.values()];
    crtSoftStop();
    crtSoft.broken = true;
    lost.forEach(({ p, ctx, mode }) => crtSoftLocal(p, ctx, mode));
  }
  function crtSoftMessage(event) {
    const message = event.data, flight = crtSoft.flights.get(message.id);
    if (!flight) return;
    if (message.done) {
      const { ctx, p } = flight, { canvas } = ctx;
      if (canvas.width !== p.W || canvas.height !== p.H) { canvas.width = p.W; canvas.height = p.H; }
      ctx.putImageData(new ImageData(new Uint8ClampedArray(message.buffer), p.W, p.H), 0, 0);
    }
    if (message.done || message.dropped) { crtSoft.flights.delete(message.id); crtSoft.batch.done++; } else flight.progress = message.progress;
    crtSoftReport();
  }
  // Tube turned off: the workers and what they were doing are dropped.
  function crtSoftStop() {
    Object.values(crtSoft.workers).forEach(worker => worker.terminate());
    crtSoft.urls.forEach(url => URL.revokeObjectURL(url));
    Object.assign(crtSoft, { workers: {}, urls: [] });
    crtSoft.flights.clear(); crtSoft.jobs.clear(); crtSoft.queued.clear();
    crtSoft.batch = { total: 0, done: 0 };
    crtSoftReport();
  }

  // The readout beside the TUBE button: appears after 0.3 s of drawing, leaves half a second after it ends.
  function crtSoftReport() {
    const chip = document.querySelector('.delve-crt-progress');
    if (!chip) return;
    const active = [...crtSoft.flights.values()].map(flight => flight.progress).concat([...crtSoft.jobs.values()].map(job => job.row / job.p.H));
    if (!active.length) {
      clearTimeout(crtSoft.showTimer); crtSoft.showTimer = 0;
      crtSoft.batch = { total: 0, done: 0 };
      if (!chip.hidden && !crtSoft.hideTimer) crtSoft.hideTimer = setTimeout(() => { chip.hidden = true; crtSoft.hideTimer = 0; }, 500);
      return;
    }
    clearTimeout(crtSoft.hideTimer); crtSoft.hideTimer = 0;
    const percent = Math.min(99, Math.round(100 * (crtSoft.batch.done + active.reduce((sum, value) => sum + value, 0)) / crtSoft.batch.total));
    chip.textContent = 'Drawing ' + percent + '%';
    if (chip.hidden && !crtSoft.showTimer) crtSoft.showTimer = setTimeout(() => { crtSoft.showTimer = 0; chip.hidden = false; }, 300);
  }

  // The same work on the page, a few rows between animation frames.
  function crtSoftLocal(p, ctx, mode) {
    const running = crtSoft.jobs.get(ctx);
    if (running && running.row >= running.p.H / 2) {
      if (crtSoft.queued.has(ctx)) crtSoft.batch.done++;
      crtSoft.queued.set(ctx, { p, mode });
    } else {
      if (running) crtSoft.batch.done++;
      crtSoft.queued.delete(ctx);
      crtSoft.jobs.set(ctx, crtSoftLocalJob(p, ctx, mode));
    }
    if (!crtSoft.handle) crtSoft.handle = requestAnimationFrame(crtSoftTick);
  }
  function crtSoftLocalJob(p, ctx, mode) {
    const image = ctx.createImageData(p.W, p.H);
    const job = crtSoftJob(p, mode, image.data, crtSoft.grid);
    return Object.assign(job, { p, image });
  }
  function crtSoftTick() {
    crtSoft.handle = 0;
    const end = performance.now() + CRT_SOFT_BUDGET_MS;
    for (const [ctx, job] of crtSoft.jobs) {
      while (job.row < job.p.H && performance.now() < end) job.draw(job.row + CRT_SOFT_ROWS);
      if (job.row >= job.p.H) {
        const { canvas } = ctx;
        if (canvas.width !== job.p.W || canvas.height !== job.p.H) { canvas.width = job.p.W; canvas.height = job.p.H; }
        ctx.putImageData(job.image, 0, 0);
        crtSoft.jobs.delete(ctx);
        crtSoft.batch.done++;
        const next = crtSoft.queued.get(ctx);
        if (next) { crtSoft.queued.delete(ctx); crtSoft.jobs.set(ctx, crtSoftLocalJob(next.p, ctx, next.mode)); }
      }
      if (performance.now() >= end) break;
    }
    crtSoftReport();
    if (crtSoft.jobs.size) crtSoft.handle = requestAnimationFrame(crtSoftTick);
  }

  // The worker's side: one layer at a time, in slices of about 20 ms between which new requests are heard. Runs inside the worker
  // (this function's source is what the worker is made from), so it may only use what crtSoftWorkerSource gives it.
  function crtSoftWorkerMain() {
    const grid = { key: '', x: null, y: null };
    let current = null, queued = null, running = false;
    const begin = message => {
      const out = new Uint8ClampedArray(message.p.W * message.p.H * 4);
      return { id: message.id, p: message.p, out, job: crtSoftJob(message.p, message.mode, out, grid) };
    };
    self.onmessage = event => {
      const message = event.data;
      if (current && current.job.row >= current.p.H / 2) {
        if (queued) postMessage({ id: queued.id, dropped: true });
        queued = message;
      } else {
        if (current) postMessage({ id: current.id, dropped: true });
        if (queued) { postMessage({ id: queued.id, dropped: true }); queued = null; }
        current = begin(message);
      }
      if (!running) run();
    };
    async function run() {
      running = true;
      while (current) {
        const active = current, end = Date.now() + 20;
        while (current === active && active.job.row < active.p.H && Date.now() < end) active.job.draw(active.job.row + 8);
        if (current === active) {
          if (active.job.row >= active.p.H) {
            postMessage({ id: active.id, done: true, buffer: active.out.buffer }, [active.out.buffer]);
            current = queued ? begin(queued) : null;
            queued = null;
          } else postMessage({ id: active.id, progress: active.job.row / active.p.H });
        }
        await new Promise(resolve => setTimeout(resolve, 0));
      }
      running = false;
    }
  }

  // One layer: draw(rowEnd) fills the pixels into out up to that row. Self-contained: it also runs in the worker.
  function crtSoftJob(p, mode, out, grid) {
    const { W, H, corner } = p;
    const warp = p.curvature > 0 ? crtSphereWarp(p.curvature, p.aspect, p.deflection) : null;
    const lineSpan = p.ey / H, sharp = 2 * (mode === CRT_MODE_BLOOM ? p.sW : p.sN) ** 2, aspect = W / H;
    const profile = new Float32Array(CRT_SOFT_TABLE + 1);
    for (let index = 0; index <= CRT_SOFT_TABLE; index++) {
      const f = index / CRT_SOFT_TABLE;
      let sum = 0;
      for (let tap = 0; tap < 4; tap++) {
        const d = f + ((tap + 0.5) / 4 - 0.5) * lineSpan - 0.5;
        sum += Math.exp(-d * d / sharp) + Math.exp(-(d - 1) * (d - 1) / sharp) + Math.exp(-(d + 1) * (d + 1) / sharp);
      }
      profile[index] = Math.min(1, sum / 4);
    }
    // The curve at the grid's points, kept between layers (it only changes with the size and the curvature).
    const columns = Math.ceil(W / CRT_SOFT_GRID) + 2;
    let columnAt, columnFraction, acrossX, acrossY;
    if (warp) {
      const key = [W, H, p.curvature].join();
      if (key !== grid.key) {
        grid.key = key;
        const rows = Math.ceil(H / CRT_SOFT_GRID) + 2;
        grid.x = new Float32Array(columns * rows); grid.y = new Float32Array(columns * rows);
        for (let row = 0; row < rows; row++) {
          for (let column = 0; column < columns; column++) {
            const at = warp(column * CRT_SOFT_GRID / W - 0.5, row * CRT_SOFT_GRID / H - 0.5);
            grid.x[row * columns + column] = at[0]; grid.y[row * columns + column] = at[1];
          }
        }
      }
      columnAt = new Int32Array(W); columnFraction = new Float32Array(W);
      for (let x = 0; x < W; x++) { const at = (x + 0.5) / CRT_SOFT_GRID; columnAt[x] = Math.floor(at); columnFraction[x] = at - columnAt[x]; }
      // The mask follows the bend of the lines it is on: the curve along the middle row and column.
      acrossX = new Float32Array(W); acrossY = new Float32Array(H);
      for (let x = 0; x < W; x++) acrossX[x] = warp((x + 0.5) / W - 0.5, 0)[0];
      for (let y = 0; y < H; y++) acrossY[y] = warp(0, (y + 0.5) / H - 0.5)[1];
    }
    const mask = mode === CRT_MODE_MASK ? p.maskInfo : null;
    const job = { row: 0 };
    job.draw = rowEnd => {
      const end = Math.min(rowEnd, H);
      for (let y = job.row; y < end; y++) {
        let rowAt = 0, rowFraction = 0;
        if (warp) { const at = (y + 0.5) / CRT_SOFT_GRID; rowAt = Math.floor(at); rowFraction = at - rowAt; }
        for (let x = 0; x < W; x++) {
          const at = (y * W + x) * 4;
          out[at + 3] = 255;
          let sx, sy;
          if (warp) {
            const a = rowAt * columns + columnAt[x], fx = columnFraction[x];
            sx = (grid.x[a] * (1 - fx) + grid.x[a + 1] * fx) * (1 - rowFraction) + (grid.x[a + columns] * (1 - fx) + grid.x[a + columns + 1] * fx) * rowFraction;
            sy = (grid.y[a] * (1 - fx) + grid.y[a + 1] * fx) * (1 - rowFraction) + (grid.y[a + columns] * (1 - fx) + grid.y[a + columns + 1] * fx) * rowFraction;
          } else { sx = (x + 0.5) / W - 0.5; sy = (y + 0.5) / H - 0.5; }
          if (mask) {
            const { data, width, height } = mask;
            if (!warp || !p.maskBend) {
              const cell = ((y % height) * width + (x % width)) * 4;
              out[at] = data[cell]; out[at + 1] = data[cell + 1]; out[at + 2] = data[cell + 2];
              continue;
            }
            const maskX = x + (sx - acrossX[x]) * W, maskY = y + (sy - acrossY[y]) * H;
            const column = Math.floor(maskX), row = Math.floor(maskY), fx = maskX - column, fy = maskY - row;
            const left = (((column % width) + width) % width), right = (left + 1) % width, top = (((row % height) + height) % height) * width, bottom = ((top / width + 1) % height) * width;
            const topLeft = (top + left) * 4, topRight = (top + right) * 4, bottomLeft = (bottom + left) * 4, bottomRight = (bottom + right) * 4;
            for (let channel = 0; channel < 3; channel++) {
              out[at + channel] = (data[topLeft + channel] * (1 - fx) + data[topRight + channel] * fx) * (1 - fy) + (data[bottomLeft + channel] * (1 - fx) + data[bottomRight + channel] * fx) * fy;
            }
            continue;
          }
          let coverage;
          if (corner > 0) {
            const qx = Math.abs(sx) * aspect - (0.5 * aspect - corner), qy = Math.abs(sy) - (0.5 - corner);
            const distance = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - corner;
            coverage = crtClamp(0.5 - distance * H, 0, 1);
          } else coverage = crtClamp((0.5 - Math.abs(sx)) * W + 0.5, 0, 1) * crtClamp((0.5 - Math.abs(sy)) * H + 0.5, 0, 1);
          let level = coverage;
          if (mode < CRT_MODE_FRAME) {
            const f = ((p.lineBend ? sy : (y + 0.5) / H - 0.5) + 0.5) * p.ey + p.phase;
            level *= 1 - p.amt * (1 - profile[Math.round((f - Math.floor(f)) * CRT_SOFT_TABLE)]);
          }
          out[at] = out[at + 1] = out[at + 2] = level * 255;
        }
      }
      job.row = end;
    };
    return job;
  }
  // Settings in v3's own units: beam 0-1, beam width 0.1-0.45, bloom 0-1 (swells the beam towards 0.4), mask 0-1, curvature 0-1, corners 0-0.15, vignette 0-1.
  function crtLook() {
    const percent = key => settings[key] / 100;
    const sN = 0.1 + percent('crtBeam') * 0.35;
    return { amt: percent('crtScan'), sN, sW: sN + percent('crtBloom') * Math.max(0, 0.4 - sN), maskStrength: settings.crtPhosphor === 'color' ? percent('crtMask') : 0, curvature: percent('crtCurve'), corner: percent('crtCorner') * 0.15, vignette: percent('crtVignette') };
  }

  function makeCrtLayer(parent, tag, multiply) {
    const element = document.createElement(tag);
    if (multiply) element.className = 'delve-crt-multiply';
    parent.append(element);
    return element;
  }
  // The real number of device pixels per CSS pixel, measured on a probe element. A browser that resists fingerprinting
  // reports a devicePixelRatio of 2 whatever the screen, and the layers would be drawn at twice the real pixel size.
  // Returns the function that stops watching, or null where the measurement is not supported (devicePixelRatio is used then).
  function crtWatchPixelRatio() {
    if (typeof ResizeObserver === 'undefined') return null;
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;left:0;top:0;width:1000px;height:1px;visibility:hidden;pointer-events:none';
    document.body.append(probe);
    const observer = new ResizeObserver(entries => {
      const entry = entries[entries.length - 1];
      const device = entry.devicePixelContentBoxSize && entry.devicePixelContentBoxSize[0], css = entry.contentBoxSize && entry.contentBoxSize[0];
      if (!crt || !device || !css || !css.inlineSize) return;
      const ratio = device.inlineSize / css.inlineSize;
      const used = crt.pixelRatio || window.devicePixelRatio || 1;
      crt.pixelRatio = ratio;
      if (Math.abs(ratio - used) > 0.002) requestCrtLayout();
    });
    try { observer.observe(probe, { box: ['device-pixel-content-box'] }); } catch (error) { observer.disconnect(); probe.remove(); return null; }
    return () => { observer.disconnect(); probe.remove(); };
  }
  function mountCrt(wrap, video) {
    if (crt && crt.video === video && crt.box.isConnected) return;
    unmountCrt();
    const box = document.createElement('div');
    box.className = 'delve-crt';
    const tube = makeCrtLayer(box, 'div');
    const group = makeCrtLayer(tube, 'div');
    group.style.overflow = 'hidden';   // a zoomed picture stays off the glass's ring
    const canvas = makeCrtLayer(group, 'canvas');
    const lines = makeCrtLayer(group, 'canvas', true);
    const bloom = makeCrtLayer(tube, 'div');
    bloom.className = 'delve-crt-glass';
    bloom.style.cssText = 'display:none;overflow:hidden;mix-blend-mode:' + CRT_ADD_BLEND;
    const bloomPicture = makeCrtLayer(bloom, 'canvas');
    const bloomLines = makeCrtLayer(bloom, 'canvas', true);
    const maskMap = makeCrtLayer(tube, 'canvas', true);
    const vignette = makeCrtLayer(tube, 'div', true);
    const frame = makeCrtLayer(tube, 'canvas', true);
    const context = element => element.getContext('2d');
    const [small, pic, wide, wider, fringeRed, fringeBlue, trail, burn, burnInverse] = [1, 2, 3, 4, 5, 6, 7, 8, 9].map(() => document.createElement('canvas'));
    const glass = crtMakeGlass(tube, vignette, frame), cabinet = crtMakeCabinet();
    crt = {
      glass, cabinet, lighting: crtMakeLighting(tube, glass, cabinet, frame), zoom: { scaleX: 1, scaleY: 1, shiftX: 0, shiftY: 0 },
      video, wrap, box, tube, group, canvas, lines, bloom, bloomPicture, bloomLines, bloomOn: false, maskMap, vignette, frame, small, pic,
      ctx: context(canvas), linesCtx: context(lines), bloomPictureCtx: context(bloomPicture), bloomLinesCtx: context(bloomLines), maskCtx: context(maskMap), frameCtx: context(frame), smallCtx: context(small), picCtx: context(pic), wideCtx: context(wide), widerCtx: context(wider), wide, wider, fringeRed, fringeBlue, fringeRedCtx: context(fringeRed), fringeBlueCtx: context(fringeBlue), fringe: 0, burn, burnCtx: context(burn), burnInverse, burnInverseCtx: context(burnInverse), burnAt: 0, burnTime: -1, trail, trailCtx: context(trail), trailAt: 0, trailTime: -1, trailUntil: 0,
      mesh: null, meshKey: '', mapsKey: '', redrawWantedAt: -1e9, layoutAt: -1e9, redrawForced: false, changeGap: 0, settleTimer: 0, layerKeys: {}, frameKey: '', vignetteKey: '', gain: 1, ey: 1, phase: 0, lineLocked: false, newFrame: true, frameHandle: 0, ready: false,
      snow: false, cover: false, text: false, looping: false, loopHandle: 0, renderTimer: 0, lastRenderAt: 0, tickDue: 0, frameMs: CRT_DEFAULT_FRAME_MS, lastFrameAt: 0, lastWidth: 0, lastHeight: 0, pixelRatio: 0,
      wasSnowing: false, snowRolling: false, syncPhase: 0, syncAt: 0, lockStart: 0, locking: false, transport: null, sourceAt: 0, playAt: 0, position: 0,
      textKey: '', textImage: null, captionKey: '', captionImage: null, memo: null, lingering: false, hadPicture: false, pictureAt: 0, deviceWidth: 0, deviceHeight: 0, pageScale: 1,
    };
    vignette.after(frame);   // the frame blacks out the picture's corners only; the glass and light layers lie over them
    frame.after(glass.diffusionHolder, glass.haloHolder, glass.halo2Holder);   // the glow spreads out from the picture's outline, so the frame does not cut it
    [burn, burnInverse].forEach(layer => { layer.width = CRT_BURN_WIDTH; layer.height = CRT_BURN_HEIGHT; });
    crt.burnCtx.fillStyle = '#000';
    crt.burnCtx.fillRect(0, 0, CRT_BURN_WIDTH, CRT_BURN_HEIGHT);
    video.after(box);
    box.before(crt.cabinet.face, crt.cabinet.backing);
    crt.progress = document.createElement('span');
    crt.progress.className = 'delve-crt-progress';
    crt.progress.hidden = true;
    wrap.append(crt.progress);
    box.after(crt.cabinet.element);
    crt.unbindTransport = crtBindTransport();
    crt.unwatchPixelRatio = crtWatchPixelRatio();
    root.setAttribute('data-delve-tube', '');
    crt.observer = new ResizeObserver(requestCrtLayout);
    crt.observer.observe(video);
    crt.events = ['loadedmetadata', 'loadeddata', 'resize', 'emptied'];
    crt.events.forEach(type => video.addEventListener(type, requestCrtLayout));
    crt.staticObserver = new MutationObserver(updateCrtOverlays);
    crt.staticObserver.observe(wrap, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] });
    scheduleCrtFrame();
    requestCrtLayout();
    updateCrtOverlays();
  }
  function unmountCrt() {
    if (!crt) return;
    const { video, wrap, box, cabinet, glass, observer, events, frameHandle, loopHandle, renderTimer, settleTimer, staticObserver } = crt;
    crt.unbindTransport();
    crtSoftStop();
    crtBackgroundStop();
    crt.progress.remove();
    if (crt.unwatchPixelRatio) crt.unwatchPixelRatio();
    crtClearCover(crt.sizedCover || []);
    const watermark = box.querySelector('.delve-wm-picture');
    if (watermark) wrap.append(watermark);
    crt = null;
    observer.disconnect();
    staticObserver.disconnect();
    cancelAnimationFrame(loopHandle);
    clearTimeout(renderTimer);
    clearTimeout(settleTimer);
    ['snow', 'text', 'subs', 'bump'].forEach(name => wrap.removeAttribute('data-delve-tube-' + name));
    wrap.style.removeProperty('--delve-tube-gain');
    ['left', 'top', 'width', 'height'].forEach(name => wrap.style.removeProperty('--delve-tube-' + name));
    events.forEach(type => video.removeEventListener(type, requestCrtLayout));
    if (video.cancelVideoFrameCallback) video.cancelVideoFrameCallback(frameHandle); else cancelAnimationFrame(frameHandle);
    box.remove();
    cabinet.element.remove();
    cabinet.backing.remove();
    cabinet.face.remove();
    wrap.style.removeProperty('clip-path');
    root.removeAttribute('data-delve-tube');
    document.getElementById('delve-crt-levels')?.remove();
  }
  function requestCrtLayout() {
    if (crtLayoutQueued) return;
    crtLayoutQueued = true;
    requestAnimationFrame(() => { crtLayoutQueued = false; layoutCrt(); });
  }
  function scheduleCrtFrame() {
    const { video } = crt;
    const onFrame = (now = performance.now()) => { if (!crt || crt.video !== video) return; noteCrtFrame(now); renderCrt(); scheduleCrtFrame(); };
    if (video.requestVideoFrameCallback) { crt.frameHandle = video.requestVideoFrameCallback(onFrame); return; }
    let lastTime = -1;
    const poll = () => { if (!crt || crt.video !== video) return; if (video.currentTime !== lastTime) { lastTime = video.currentTime; onFrame(); } else crt.frameHandle = requestAnimationFrame(poll); };
    crt.frameHandle = requestAnimationFrame(poll);
  }

  // The video's frame interval, smoothed: the tube's own clocks (static, text) never tick faster than this.
  function noteCrtFrame(now) {
    const interval = now - crt.lastFrameAt;
    crt.lastFrameAt = now;
    if (interval > 8 && interval < 250) crt.frameMs = crt.frameMs * 0.9 + interval * 0.1;
  }

  // Tube's picture settings, put on the picture canvas the way Picture puts its own on the video (same math).
  // The overlay layers (scanlines, mask, vignette, frame) stay where they are; only the picture moves under them.
  // Red, green and blue gains that move white from 6500 K to the chosen temperature (v3's black-body fit), the largest gain 1.
  function crtWhitePointGains(kelvin) {
    const blackBody = k => {
      const t = k / 100;
      const red = t <= 66 ? 255 : 329.698727446 * Math.pow(t - 60, -0.1332047592);
      const green = t <= 66 ? 99.4708025861 * Math.log(t) - 161.1195681661 : 288.1221695283 * Math.pow(t - 60, -0.0755148492);
      const blue = t >= 66 ? 255 : t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307;
      return [red, green, blue].map(value => crtClamp(value, 0, 255));
    };
    const reference = blackBody(6500);
    const gains = blackBody(kelvin).map((value, index) => value / reference[index]);
    const largest = Math.max(...gains);
    return gains.map(value => value / largest);
  }

  // CSS has no gamma or white point filter functions, so they are one SVG filter the picture's filter chain points at
  // (v3's: per-channel gains for the white point, then a curve with exponent 2^(2 x gamma)).
  function crtFilterSvg() {
    let svg = document.getElementById('delve-crt-levels');
    if (!svg) {
      const holder = document.createElement('div');
      holder.innerHTML = '<svg id="delve-crt-levels" width="0" height="0" style="position:absolute" aria-hidden="true"><filter id="delve-crt-filter" color-interpolation-filters="sRGB">'
        + '<feComponentTransfer id="delve-crt-white"><feFuncR type="linear"/><feFuncG type="linear"/><feFuncB type="linear"/></feComponentTransfer>'
        + '<feComponentTransfer id="delve-crt-curve"><feFuncR type="gamma"/><feFuncG type="gamma"/><feFuncB type="gamma"/></feComponentTransfer></filter>'
        + '<filter id="delve-crt-phosphor-filter" color-interpolation-filters="sRGB"><feComponentTransfer id="delve-crt-phosphor"><feFuncR type="linear"/><feFuncG type="linear"/><feFuncB type="linear"/></feComponentTransfer></filter></svg>';
      svg = holder.firstChild;
      document.body.append(svg);
    }
    return svg;
  }

  // Red, green and blue gains of a single-color tube's phosphor (v3's).
  const CRT_PHOSPHOR_GAINS = { green: [0.25, 1, 0.35], amber: [1, 0.68, 0.1], white: [0.92, 0.96, 1] };
  function crtPhosphorFilterRef(phosphor) {
    crtFilterSvg().querySelectorAll('#delve-crt-phosphor > *').forEach((gain, index) => gain.setAttribute('slope', CRT_PHOSPHOR_GAINS[phosphor][index]));
    return 'url(#delve-crt-phosphor-filter)';
  }

  function crtLevelsFilterRef(gamma, kelvin) {
    const svg = crtFilterSvg();
    const gains = crtWhitePointGains(kelvin);
    svg.querySelectorAll('#delve-crt-white > *').forEach((gain, index) => gain.setAttribute('slope', gains[index].toFixed(4)));
    const exponent = Math.pow(2, 2 * gamma / 100).toFixed(4);
    svg.querySelectorAll('#delve-crt-curve > *').forEach(curve => curve.setAttribute('exponent', exponent));
    return 'url(#delve-crt-filter)';
  }

  function applyCrtPicture() {
    const { video, canvas } = crt;
    const keys = CRT_PICTURE_KEYS, style = canvas.style;
    const [brightness, contrast, saturation, dim, gamma, whitePoint, hue] = [settings[keys.brightness], settings[keys.contrast], settings[keys.saturation], settings[keys.dim], settings[keys.gamma], settings[keys.whitePoint], settings[keys.hue]];
    const levelsRef = gamma === 0 && whitePoint === CRT_NEUTRAL_WHITE_POINT ? '' : ' ' + crtLevelsFilterRef(gamma, whitePoint);
    const mono = settings.crtPhosphor !== 'color';
    const coloring = mono ? `saturate(0) ${crtPhosphorFilterRef(settings.crtPhosphor)}` : `saturate(${saturation}%) hue-rotate(${hue}deg)`;
    style.filter = !mono && brightness === 100 && contrast === 100 && saturation === 100 && dim === 0 && hue === 0 && !levelsRef ? '' : `brightness(${brightness}%) contrast(${contrast}%)${levelsRef} ${coloring} brightness(${100 - dim}%)`;
    const scaleX = settings[keys.zoom] * settings[keys.width] / 10000;
    const scaleY = settings[keys.zoom] * settings[keys.height] / 10000;
    style.scale = scaleX === 1 && scaleY === 1 ? '' : scaleX + ' ' + scaleY;
    const [shiftX, shiftY] = [settings[keys.alignX] / 100 * video.clientWidth, settings[keys.alignY] / 100 * video.clientHeight];
    style.translate = shiftX === 0 && shiftY === 0 ? '' : shiftX + 'px ' + shiftY + 'px';
    crt.zoom = { scaleX, scaleY, shiftX, shiftY };
    placeWatermark();
  }

  // The part of the video element showing the picture, for the Watermark: the picture as Tube shapes it, kept inside the tube.
  function crtVisiblePicture() {
    const { video, box, target } = crt;
    const keys = CRT_PICTURE_KEYS;
    const boxWidth = box.offsetWidth, boxHeight = box.offsetHeight;
    const width = boxWidth * target.w * settings[keys.zoom] * settings[keys.width] / 10000;
    const height = boxHeight * target.h * settings[keys.zoom] * settings[keys.height] / 10000;
    const centerX = box.offsetLeft - video.offsetLeft + boxWidth / 2 + settings[keys.alignX] / 100 * video.clientWidth;
    const centerY = box.offsetTop - video.offsetTop + boxHeight / 2 + settings[keys.alignY] / 100 * video.clientHeight;
    const tubeLeft = box.offsetLeft - video.offsetLeft, tubeTop = box.offsetTop - video.offsetTop;
    return {
      left: Math.max(centerX - width / 2, tubeLeft), right: Math.min(centerX + width / 2, tubeLeft + boxWidth),
      top: Math.max(centerY - height / 2, tubeTop), bottom: Math.min(centerY + height / 2, tubeTop + boxHeight),
    };
  }

  // The site shrinks its docked mini-picture with a CSS scale, which measured rectangles include and Tube's sizes must not.
  function crtMeasurePageScale() {
    const { transform } = getComputedStyle(crt.wrap);
    crt.pageScale = transform && transform !== 'none' ? new DOMMatrix(transform).a || 1 : 1;
  }
  function crtUnscaledRect({ left, top, width, height }) {
    const scale = crt.pageScale;
    return { left: left / scale, top: top / scale, width: width / scale, height: height / scale };
  }

  // Sizes the box over the video's picture, the canvases and the overlay images.
  function layoutCrt() {
    if (!crt) return;
    const { video, box } = crt;
    crtMeasurePageScale();
    const videoRect = crtUnscaledRect(video.getBoundingClientRect());
    const ew = videoRect.width, eh = videoRect.height;
    if (video.videoWidth) { crt.lastWidth = video.videoWidth; crt.lastHeight = video.videoHeight; }
    // While the picture is unknown (a channel change), the static is drawn at the last picture's size.
    const standIn = crt.snow || crt.cover || crt.text;
    const videoWidth = video.videoWidth || (standIn ? crt.lastWidth || 640 : 0), videoHeight = video.videoHeight || (standIn ? crt.lastHeight || 480 : 0);
    if (!ew || !eh || !videoWidth || !videoHeight) { box.hidden = true; crt.cabinet.element.hidden = crt.cabinet.backing.hidden = crt.cabinet.face.hidden = true; crt.wrap.style.removeProperty('clip-path'); crt.ready = false; return; }
    box.hidden = false;
    const dpr = crt.pixelRatio || window.devicePixelRatio || 1;
    const videoAspect = videoWidth / videoHeight;
    const aspect = CRT_ASPECTS.find(([key]) => key === settings.crtAspect)[2] || videoAspect;   // the tube's shape
    // With the cabinet on, the picture and its bezel (a share of the monitor's width on each side) fit the video together.
    const bezelShare = settings.crtCabinet === 'on' ? settings.crtBezel / 100 : 0;
    // The glass's ring (a share of the picture's width on each side) has to fit inside the bezel too.
    const glassShare = settings.crtGlassThickness / 100;
    const ringedShape = (1 / aspect + 2 * glassShare) / (1 + 2 * glassShare);
    // The bezel is as deep at the top and bottom as the slope's thickness makes it, so the monitor is taller or shorter than the picture alone makes it by that.
    const bezelDepthShare = bezelShare === 0 ? 0 : 2 * bezelShare * (1 - (1 - settings.crtSlopeThickness / 100) * (1 - settings.crtFace / 100));
    const monitorShape = (1 - 2 * bezelShare) * ringedShape + bezelDepthShare;
    const heightBound = eh / monitorShape < ew;
    const monitorWidth = heightBound ? eh / monitorShape : ew;
    const w = monitorWidth * (1 - 2 * bezelShare) / (1 + 2 * glassShare), h = w / aspect;
    // The box covers the picture's rectangle on the device pixel grid, rounded outward, so no edge of the picture is left bare.
    const pictureLeft = videoRect.left + (ew - w) / 2, pictureTop = videoRect.top + (eh - h) / 2;
    const leftDevice = Math.floor(pictureLeft * dpr + 0.01), topDevice = Math.floor(pictureTop * dpr + 0.01);
    const W = Math.max(1, Math.ceil((pictureLeft + w) * dpr - 0.01) - leftDevice);
    let H = Math.max(1, Math.ceil((pictureTop + h) * dpr - 0.01) - topDevice);
    let ey = CRT_LINES;
    const pitch = Math.max(2, Math.round(H / ey));
    ey = Math.max(CRT_MIN_LINES, Math.ceil(H / pitch));
    H = ey * pitch;
    const cssW = W / dpr, cssH = H / dpr;
    // Where the video goes in the tube: filled (the video's overflow is cut) or fitted (bars). Fractions of the video and of the canvas.
    const wide = videoAspect > cssW / cssH;
    const ratio = wide ? cssW / cssH / videoAspect : videoAspect / (cssW / cssH);   // narrower side over wider side, below 1 unless equal
    const fill = settings.crtFit === 'fill';
    crt.source = fill ? { x: wide ? (1 - ratio) / 2 : 0, y: wide ? 0 : (1 - ratio) / 2, w: wide ? ratio : 1, h: wide ? 1 : ratio } : { x: 0, y: 0, w: 1, h: 1 };
    crt.target = fill ? { x: 0, y: 0, w: 1, h: 1 } : { x: wide ? 0 : (1 - ratio) / 2, y: wide ? (1 - ratio) / 2 : 0, w: wide ? 1 : ratio, h: wide ? ratio : 1 };
    const parent = box.offsetParent || document.body, parentRect = crtUnscaledRect(parent.getBoundingClientRect());
    const boxLeft = leftDevice / dpr - parentRect.left - parent.clientLeft, boxTop = topDevice / dpr - parentRect.top - parent.clientTop;
    Object.assign(box.style, { left: boxLeft + 'px', top: boxTop + 'px', width: cssW + 'px', height: cssH + 'px' });
    if (parent === crt.wrap) ['left', 'top', 'width', 'height'].forEach((name, index) => crt.wrap.style.setProperty('--delve-tube-' + name, [boxLeft, boxTop, cssW, cssH][index] + 'px'));

    crtFitCover();
    applyCrtPicture();
    const look = crtLook();
    const deflection = Number(settings.crtDeflection);
    const warp = crtSphereWarp(look.curvature, cssW / cssH, deflection);
    crt.warp = warp;
    const picRows = ey;
    const PH = crtClamp(Math.round(picRows * CRT_PICTURE_SCALE), 1, H), PW = Math.max(1, Math.round(PH * W / H));
    const { canvas, pic, small } = crt;
    if (canvas.width !== PW || canvas.height !== PH) { canvas.width = PW; canvas.height = PH; }
    if (pic.width !== PW || pic.height !== PH) { pic.width = PW; pic.height = PH; }
    // Pixels per line: the picture is drawn this wide, widened by a whole factor (sharpness) without smoothing, then scaled to the canvas.
    const lineWidth = crtClamp(CRT_PIXELS_PER_LINE, 8, PW);
    if (small.width !== lineWidth || small.height !== picRows) { small.width = lineWidth; small.height = picRows; }
    if (lineWidth < PW) {
      const factor = Math.max(1, Math.round(1 + (Math.floor(PW / lineWidth) - 1) * CRT_SHARPNESS));
      if (crt.wide.width !== lineWidth * factor || crt.wide.height !== picRows) { crt.wide.width = lineWidth * factor; crt.wide.height = picRows; }
      if (crt.wider.width !== PW || crt.wider.height !== picRows) { crt.wider.width = PW; crt.wider.height = picRows; }
    }
    const meshKey = [PW, PH, look.curvature, deflection, cssW, cssH].join();
    if (meshKey !== crt.meshKey) { crt.meshKey = meshKey; crt.mesh = warp ? crtBuildMesh(PW, PH, warp) : null; }
    const phase = pitch % 2 === 0 ? 0.5 / pitch : 0;
    Object.assign(crt, { ey, phase, lineLocked: picRows === ey });

    const maskOn = look.maskStrength > 0;
    const mask = maskOn ? crtMaskTile(settings.crtMaskType, look.maskStrength) : null;
    const wantLines = look.amt > 0 || !!warp;
    crt.fringe = 2 * settings.crtFringe / 100 * CRT_FRINGE_MAX_PX / ey;
    if (crt.fringe > 0) [crt.fringeRed, crt.fringeBlue].forEach(layer => { if (layer.width !== PW || layer.height !== PH) { layer.width = PW; layer.height = PH; } });
    if (settings.crtAfterglow > 0 && (crt.trail.width !== PW || crt.trail.height !== PH)) { crt.trail.width = PW; crt.trail.height = PH; crt.trailAt = 0; }
    const wantBloom = look.amt > 0 && look.sW > look.sN;
    const mapsKey = [W, H, ey, phase, look.amt, look.sN, look.sW, look.maskStrength, settings.crtMaskType, look.curvature, deflection, settings.crtLineBend, settings.crtMaskBend].join();
    const frameOn = !!warp || look.corner > 0;
    const frameKey = [W, H, look.curvature, deflection, look.corner].join();
    // The shader layers are drawn again only once the size has stopped changing (a slider drag); until then the old ones stretch to the new size.
    const redraw = mapsKey !== crt.mapsKey || (frameOn && frameKey !== crt.frameKey);
    // How long to wait is twice the time between changes, so a slow browser, whose layouts come further apart, still waits.
    const now = performance.now(), sinceWanted = now - crt.redrawWantedAt, sinceLayout = now - crt.layoutAt, forced = crt.redrawForced;
    crt.redrawForced = false;
    crt.layoutAt = now;
    if (redraw && !forced) crt.changeGap = sinceLayout < 1000 ? sinceLayout : 0;
    const settleMs = Math.max(CRT_REDRAW_SETTLE_MS, 2 * crt.changeGap);
    const settling = redraw && !forced && sinceWanted < settleMs;
    if (redraw) crt.redrawWantedAt = now;
    if (settling) {
      clearTimeout(crt.settleTimer);
      crt.settleTimer = setTimeout(() => { crt.redrawForced = true; requestCrtLayout(); }, settleMs + 20);
    }
    if (mapsKey !== crt.mapsKey && !settling) {
      crt.mapsKey = mapsKey;
      const targets = [];
      // Each layer is drawn again only when what it is made from changed.
      const want = (on, element, ctx, mode, key) => { if (!on || crt.layerKeys[mode] === key) return; crt.layerKeys[mode] = key; crtSizeLayer(element, W, H); targets.push([ctx, mode]); };
      want(wantLines, crt.lines, crt.linesCtx, CRT_MODE_LINES, [W, H, ey, phase, look.amt, look.sN, look.curvature, deflection, settings.crtLineBend].join());
      want(wantBloom, crt.bloomLines, crt.bloomLinesCtx, CRT_MODE_BLOOM, [W, H, ey, phase, look.amt, look.sW, look.curvature, deflection, settings.crtLineBend].join());
      want(maskOn, crt.maskMap, crt.maskCtx, CRT_MODE_MASK, [W, H, settings.crtMaskType, look.maskStrength, look.curvature, deflection, settings.crtMaskBend].join());
      const params = { W, H, ey, phase, amt: look.amt, sN: look.sN, sW: look.sW, maskTile: mask && mask.tile, maskInfo: mask, warp: warp && warp.gl, curvature: look.curvature, deflection, aspect: cssW / cssH, lineBend: settings.crtLineBend === 'on', maskBend: settings.crtMaskBend === 'on', corner: 0 };
      crt.mapsOk = targets.length ? crtGlRender(params, targets) : true;
      crt.gain = (wantLines || maskOn) && crt.mapsOk ? 1 / (mask ? mask.average : 1) / Math.sqrt(crtBeamResponse(params) || 1) : 1;
    }
    crt.lines.style.display = wantLines && crt.mapsOk ? '' : 'none';
    crt.maskMap.style.display = maskOn && crt.mapsOk ? '' : 'none';
    crt.bloomOn = wantBloom && crt.mapsOk;
    crt.bloom.style.display = crt.bloomOn ? '' : 'none';
    if (crt.bloomOn) {
      const { bloomPicture, canvas: picture } = crt;
      if (bloomPicture.width !== PW || bloomPicture.height !== PH) { bloomPicture.width = PW; bloomPicture.height = PH; }
      Object.assign(bloomPicture.style, { filter: picture.style.filter, scale: picture.style.scale, translate: picture.style.translate });
    }
    const filter = crt.gain === 1 ? '' : 'brightness(' + crt.gain.toFixed(3) + ')';
    if (crt.tube.style.filter !== filter) crt.tube.style.filter = filter;

    if (frameOn && frameKey !== crt.frameKey && !settling) {
      crt.frameKey = frameKey;
      crtSizeLayer(crt.frame, W, H);
      crt.frameOk = crtGlRender({ W, H, ey: 1, phase: 0, amt: 0, sN: 0.1, maskTile: null, warp: warp && warp.gl, curvature: look.curvature, deflection, aspect: cssW / cssH, corner: look.corner }, [[crt.frameCtx, CRT_MODE_FRAME]]);
    }
    crt.frame.style.display = frameOn && crt.frameOk ? '' : 'none';

    const vignetteKey = [look.vignette.toFixed(3), settings.crtGlassThickness, cssW].join();
    if (vignetteKey !== crt.vignetteKey) {
      crt.vignetteKey = vignetteKey;
      const grey = amount => { const level = Math.round(255 * (1 - Math.min(amount, 1))); return 'rgb(' + level + ',' + level + ',' + level + ')'; };
      crt.vignette.style.display = look.vignette > 0 ? '' : 'none';
      crt.vignette.style.boxShadow = crtVignetteEdgeShadow(cssW, look.vignette);
      crt.vignette.style.background = 'radial-gradient(ellipse farthest-corner at 50% 50%, #fff 0%, #fff 30%, ' + grey(look.vignette * 0.18) + ' 55%, ' + grey(look.vignette * 0.5) + ' 80%, ' + grey(look.vignette * 0.8) + ' 100%)';
    }
    crtApplyGlass(PW, PH);
    crtApplyGlassBorder(cssW, cssH, look.corner, look.curvature, warp);
    crtApplyDust(W, H, cssW, settling);
    crtApplySmudges(W, H, cssW, settling);
    const wrapRect = crtUnscaledRect(crt.wrap.getBoundingClientRect());
    crtApplyCabinet(cssW, cssH, boxLeft, boxTop, monitorWidth, heightBound ? eh : ew, heightBound, look.curvature, warp, parentRect.left + parent.clientLeft - wrapRect.left, parentRect.top + parent.clientTop - wrapRect.top);
    crtApplyLighting(cssW, cssH, W / cssW, mask ? mask.average : 1, settling);
    if (redraw && !settling) crt.redrawWantedAt = performance.now();   // after the slow draws, so the next layout counts as part of the same change
    crt.ready = true;
    crt.wrap.style.setProperty('--delve-tube-gain', crt.gain);
    [crt.deviceWidth, crt.deviceHeight] = [W, H];
    refreshCrtText(performance.now());
    startCrtOverlayLoop();
    scheduleCrtRender();
  }

  // A redraw that is not a new video frame (a layout, the static, the text) waits until a video frame's time has passed since
  // the last draw, so the tube never redraws faster than the video.
  function scheduleCrtRender() {
    if (!crt || crt.renderTimer) return;
    const wait = crt.lastRenderAt + crt.frameMs - performance.now();
    if (wait <= 4) { renderCrt(); return; }
    crt.renderTimer = setTimeout(() => { if (!crt) return; crt.renderTimer = 0; scheduleCrtRender(); }, wait);
  }

  // Per video frame: video into a picture-sized canvas, the scan lines on it, the mesh warp onto the visible canvas.
  function renderCrt() {
    if (!crt || !crt.ready || (crt.video.readyState < 2 && !crt.snow && !crt.text && !crt.cover)) return;
    crt.lastRenderAt = performance.now();
    if (!crt.video.seeking) crt.position = crt.video.currentTime;
    const { video, small, smallCtx, canvas, ctx, pic, picCtx, mesh, ey, phase, lineLocked } = crt;
    smallCtx.globalCompositeOperation = 'source-over';
    smallCtx.fillStyle = '#000';
    smallCtx.fillRect(0, 0, small.width, small.height);
    smallCtx.imageSmoothingEnabled = true;
    smallCtx.imageSmoothingQuality = small.height < video.videoHeight || small.width < video.videoWidth ? 'high' : 'low';
    const { source, target } = crt, videoWidth = video.videoWidth, videoHeight = video.videoHeight;
    if (crt.snow && crtVcr()) { smallCtx.fillStyle = CRT_VCR_BLUE; smallCtx.fillRect(0, 0, small.width, small.height); }
    else if (crt.snow) crtDrawSnow(smallCtx, small, crt.lastRenderAt);
    else if (crt.cover) crtDrawBump(smallCtx, small);
    else smallCtx.drawImage(video, source.x * videoWidth, source.y * videoHeight, source.w * videoWidth, source.h * videoHeight, target.x * small.width, target.y * small.height, target.w * small.width, target.h * small.height);
    if (!crt.snow) crtApplySignal();
    const W = canvas.width, H = canvas.height;
    const flat = mesh ? picCtx : ctx;
    flat.globalCompositeOperation = 'source-over';
    flat.fillStyle = '#000';
    flat.fillRect(0, 0, W, H);
    flat.imageSmoothingEnabled = true;
    flat.imageSmoothingQuality = 'low';
    const lineHeight = H / ey;
    const offset = lineLocked ? -phase * lineHeight : 0, drawnHeight = lineLocked ? H + lineHeight : H;
    let line = small;
    if (small.width < W && crt.wider.width === W) {
      const { wideCtx, widerCtx, wide, wider } = crt;
      wideCtx.globalCompositeOperation = 'copy';
      wideCtx.imageSmoothingEnabled = false;
      wideCtx.drawImage(small, 0, 0, wide.width, wide.height);
      widerCtx.globalCompositeOperation = 'copy';
      widerCtx.imageSmoothingEnabled = true;
      widerCtx.imageSmoothingQuality = 'low';
      widerCtx.drawImage(wide, 0, 0, wider.width, wider.height);
      line = wider;
    }
    const lockProgress = (crt.lastRenderAt - crt.lockStart) / crtLockMs();
    if (crt.locking && crtVcr()) crtDrawTracking(flat, line, W, offset, drawnHeight, lockProgress, crt.lastRenderAt);
    else if (crt.locking) crtDrawRoll(flat, line, W, offset, drawnHeight, lockProgress);
    else flat.drawImage(line, 0, offset, W, drawnHeight);
    if (crt.textImage) flat.drawImage(crt.textImage, 0, offset, W, drawnHeight);
    if (crt.captionImage) flat.drawImage(crt.captionImage, 0, offset, W, drawnHeight);
    crtDrawWatermark(flat, W, H);
    if (mesh) {
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, W, H);
      crtDrawMesh(ctx, pic, mesh);
    }
    crtRenderFringe();
    crtRenderAfterglow(crt.lastRenderAt);
    crtRenderBurnIn(crt.lastRenderAt);
    crtRenderBloom();
    crtRenderGlass();
    crtRenderGlow(crt.lastRenderAt);
  }

  // Color fringing: the red picture is drawn a little smaller and the blue a little larger than the green, so they drift apart toward the edges.
  function crtRenderFringe() {
    if (!(crt.fringe > 0)) return;
    const { ctx, canvas, fringe } = crt, W = canvas.width, H = canvas.height;
    for (const [layerCtx, scale, color] of [[crt.fringeRedCtx, 1 / (1 + fringe), '#f00'], [crt.fringeBlueCtx, 1 / (1 - fringe), '#00f']]) {
      const width = W * scale, height = H * scale;
      layerCtx.globalCompositeOperation = 'copy';
      layerCtx.fillStyle = '#000';
      layerCtx.fillRect(0, 0, W, H);
      layerCtx.globalCompositeOperation = 'source-over';
      layerCtx.imageSmoothingEnabled = true;
      layerCtx.imageSmoothingQuality = 'low';
      layerCtx.drawImage(canvas, (W - width) / 2, (H - height) / 2, width, height);
      layerCtx.globalCompositeOperation = 'multiply';
      layerCtx.fillStyle = color;
      layerCtx.fillRect(0, 0, W, H);
    }
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = '#0f0';
    ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'lighter';
    ctx.drawImage(crt.fringeRed, 0, 0);
    ctx.drawImage(crt.fringeBlue, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
  }

  // Afterglow: the picture is kept in a second canvas that fades toward black over the set time; the brighter of the two is shown.
  function crtRenderAfterglow(now) {
    const fade = settings.crtAfterglow;
    if (!(fade > 0)) { crt.trailAt = 0; return; }
    const { ctx, canvas, trail, trailCtx } = crt;
    const kept = crt.trailAt ? Math.min(1, Math.exp(-(now - crt.trailAt) / fade)) : 0;
    trailCtx.globalCompositeOperation = 'source-over';
    trailCtx.fillStyle = 'rgba(0,0,0,' + (1 - kept).toFixed(4) + ')';
    trailCtx.fillRect(0, 0, trail.width, trail.height);
    trailCtx.globalCompositeOperation = 'lighten';
    trailCtx.drawImage(canvas, 0, 0);
    ctx.globalCompositeOperation = 'copy';
    ctx.drawImage(trail, 0, 0);
    ctx.globalCompositeOperation = 'source-over';
    crt.trailAt = now;
    // A paused picture keeps redrawing until the trail has faded; only a new frame extends that.
    if (crt.video.currentTime !== crt.trailTime) { crt.trailTime = crt.video.currentTime; crt.trailUntil = now + 6 * fade; }
    startCrtOverlayLoop();
  }

  // Burn-in: a small canvas slowly averages the picture (a sample every 250 ms, each worth 0.4%); its inverse is multiplied over the picture,
  // so areas that were lit for long come out darker. Only a new frame adds to it, and a channel's static does not.
  const CRT_BURN_WIDTH = 160, CRT_BURN_HEIGHT = 120, CRT_BURN_SAMPLE_MS = 250, CRT_BURN_WEIGHT = 0.004;
  function crtRenderBurnIn(now) {
    const amount = settings.crtBurnIn / 100;
    if (!(amount > 0)) return;
    const { ctx, canvas, burn, burnCtx, burnInverse, burnInverseCtx, video } = crt, W = canvas.width, H = canvas.height;
    if (!crt.snow && now - crt.burnAt >= CRT_BURN_SAMPLE_MS && video.currentTime !== crt.burnTime) {
      crt.burnAt = now;
      crt.burnTime = video.currentTime;
      burnCtx.globalCompositeOperation = 'source-over';
      burnCtx.globalAlpha = CRT_BURN_WEIGHT;
      burnCtx.imageSmoothingEnabled = true;
      burnCtx.drawImage(canvas, 0, 0, CRT_BURN_WIDTH, CRT_BURN_HEIGHT);
      burnCtx.globalAlpha = 1;
      burnInverseCtx.globalCompositeOperation = 'copy';
      burnInverseCtx.fillStyle = '#fff';
      burnInverseCtx.fillRect(0, 0, CRT_BURN_WIDTH, CRT_BURN_HEIGHT);
      burnInverseCtx.globalCompositeOperation = 'difference';
      burnInverseCtx.drawImage(burn, 0, 0);
    }
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = amount;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(burnInverse, 0, 0, W, H);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  // Bloom: the picture times itself (bright areas count for more), added back through the wider beam's lines.
  function crtRenderBloom() {
    if (!crt.bloomOn) return;
    const { bloomPictureCtx, canvas } = crt;
    bloomPictureCtx.globalCompositeOperation = 'copy';
    bloomPictureCtx.drawImage(canvas, 0, 0);
    bloomPictureCtx.globalCompositeOperation = 'multiply';
    bloomPictureCtx.drawImage(canvas, 0, 0);
    bloomPictureCtx.globalCompositeOperation = 'source-over';
  }

  // Static between channels: while the site shows its tuning static, Tube draws snow as the picture, so the scanlines, mask
  // and curve apply to it, and the site's own static (a GIF background) is hidden.
  const CRT_SNOW_GRAINS = 240, CRT_SNOW_ROWS = 512, CRT_SNOW_TILES = 6;
  let crtSnowTiles = null;
  function crtBuildSnow() {
    const tiles = [];
    for (let tile = 0; tile < CRT_SNOW_TILES; tile++) {
      const canvas = document.createElement('canvas');
      canvas.width = CRT_SNOW_GRAINS; canvas.height = CRT_SNOW_ROWS;
      const context = canvas.getContext('2d');
      const image = context.createImageData(CRT_SNOW_GRAINS, CRT_SNOW_ROWS);
      for (let y = 0; y < CRT_SNOW_ROWS; y++) {
        const gain = 0.8 + Math.random() * 0.35;
        const streak = Math.random() < 0.04;
        const streakStart = Math.random() * CRT_SNOW_GRAINS, streakEnd = streakStart + 20 + Math.random() * 90;
        for (let x = 0; x < CRT_SNOW_GRAINS; x++) {
          let level = (Math.random() + Math.random() + Math.random()) / 3;
          level = Math.max(0, (level - 0.25) * 1.6) * gain;
          if (streak && x > streakStart && x < streakEnd) level = level * 0.5 + 0.45;
          const offset = (y * CRT_SNOW_GRAINS + x) * 4;
          image.data[offset] = image.data[offset + 1] = image.data[offset + 2] = level * 200;
          image.data[offset + 3] = 255;
        }
      }
      context.putImageData(image, 0, 0);
      tiles.push(canvas);
    }
    return tiles;
  }
  // A dark sync band drifts down through the snow (fast while the site's own channel change rolls).
  const CRT_SYNC_BAND_SPEED = 0.12, CRT_SYNC_BAND_ROLL_SPEED = 2.5, CRT_SYNC_BAND_HEIGHT = 0.14;
  function crtDrawSyncBand(context, target, now) {
    const seconds = Math.min(100, Math.max(0, now - (crt.syncAt || now))) / 1000;
    crt.syncAt = now;
    crt.syncPhase = (crt.syncPhase + (crt.snowRolling ? CRT_SYNC_BAND_ROLL_SPEED : CRT_SYNC_BAND_SPEED) * seconds) % 1;
    const height = target.height, bandHeight = height * CRT_SYNC_BAND_HEIGHT, center = crt.syncPhase * height;
    for (const shift of [-height, 0, height]) {
      const top = center + shift - bandHeight / 2;
      if (top > height || top + bandHeight < 0) continue;
      const gradient = context.createLinearGradient(0, top, 0, top + bandHeight);
      gradient.addColorStop(0, 'rgba(0,0,0,0)');
      gradient.addColorStop(0.25, 'rgba(0,0,0,0.2)');
      gradient.addColorStop(0.5, 'rgba(0,0,0,0.4)');
      gradient.addColorStop(0.75, 'rgba(0,0,0,0.2)');
      gradient.addColorStop(1, 'rgba(0,0,0,0)');
      context.fillStyle = gradient;
      context.fillRect(0, top, target.width, bandHeight);
    }
  }
  function crtDrawSnow(context, target, now) {
    const tile = crtSnowTiles[Math.floor(Math.random() * CRT_SNOW_TILES)];
    const offset = Math.floor(Math.random() * CRT_SNOW_ROWS);
    const rowHeight = target.height / CRT_SNOW_ROWS;
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = 'low';
    context.globalCompositeOperation = 'copy';
    context.drawImage(tile, 0, offset, CRT_SNOW_GRAINS, CRT_SNOW_ROWS - offset, 0, 0, target.width, (CRT_SNOW_ROWS - offset) * rowHeight);
    context.globalCompositeOperation = 'source-over';
    if (offset > 0) context.drawImage(tile, 0, 0, CRT_SNOW_GRAINS, offset, 0, (CRT_SNOW_ROWS - offset) * rowHeight, target.width, offset * rowHeight);
    crtDrawSyncBand(context, target, now);
  }
  // Bumps (and the ad hold, which uses the same element) and the up-next card are page elements over the video. While one shows
  // (and the tuning static is not up) the tube draws it as its picture (crtDrawBump) and the page's copy is made transparent.
  const CRT_COVER_ELEMENTS = ':scope > .bump-renderer, :scope > .up-next-card';
  // The bump or card is sized to the tube's shape, so the selected aspect ratio applies to it too.
  const crtClearCover = elements => elements.forEach(element => ['inset', 'left', 'top', 'width', 'height'].forEach(property => element.style.removeProperty(property)));
  function crtFitCover() {
    const { box, wrap } = crt;
    const sized = [...wrap.querySelectorAll(CRT_COVER_ELEMENTS)];
    crtClearCover((crt.sizedCover || []).filter(element => !sized.includes(element)));
    crt.sizedCover = sized;
    if (!crt.cover || box.hidden) return;
    sized.forEach(element => Object.assign(element.style, { inset: 'auto', left: box.style.left, top: box.style.top, width: box.style.width, height: box.style.height }));
  }
  function updateCrtOverlays() {
    if (!crt) return;
    const cover = !!crt.wrap.querySelector(CRT_COVER_ELEMENTS) && !crtReadOverlays(crt.wrap).snow;   // the tuning static is drawn by the tube, over the bump
    const before = crtOverlayState();
    crt.cover = cover;
    crtFitCover();
    crt.wrap.toggleAttribute('data-delve-tube-bump', cover);
    const changed = refreshCrtText(performance.now());
    startCrtOverlayLoop();
    if (crtOverlayState() !== before) requestCrtLayout();
    else if (changed) scheduleCrtRender();
  }
  const crtOverlayState = () => [crt.snow, crt.cover, crt.text].join();
  // While the site's text or static is up the tube redraws on its own clock: the static at the video's frame rate, the text at most every 100 ms.
  function startCrtOverlayLoop() {
    if (crt.looping || !(crt.snow || crt.cover || crt.text || crt.lingering || crt.locking || crt.trailUntil > performance.now())) return;
    if (crt.snow) crtSnowTiles = crtSnowTiles || crtBuildSnow();
    crt.looping = true;
    crt.loopHandle = requestAnimationFrame(tickCrtOverlays);
  }
  function tickCrtOverlays(now) {
    if (!crt) return;
    if (now >= crt.tickDue) {
      const trailing = crt.trailUntil > now;
      const interval = crt.snow || crt.cover || crt.locking || trailing ? crt.frameMs : Math.max(CRT_TEXT_TICK_MS, crt.frameMs);
      crt.tickDue = now - crt.tickDue > interval ? now + interval : crt.tickDue + interval;
      const before = crtOverlayState();
      const changed = refreshCrtText(now);
      if (crtOverlayState() !== before) requestCrtLayout();
      else if (changed || crt.locking || crt.cover || (crt.snow && !crtVcr()) || (trailing && crt.video.paused)) scheduleCrtRender();
    }
    if (crt.snow || crt.cover || crt.text || crt.lingering || crt.locking || crt.trailUntil > now) crt.loopHandle = requestAnimationFrame(tickCrtOverlays);
    else crt.looping = false;
  }
  function applyCrt() {
    syncCrtPanel();
    ensureCrt();
    if (crt) layoutCrt();
  }

  function setCrtTab(tab) {
    crtTab = tab;
    syncCrtPanel();
    keepPanelInWindow(crtPanel);
  }

  function syncCrtPanel() {
    if (!crtPanel) return;
    crtPanel.querySelectorAll('[data-crt-tab]').forEach(button => {
      const on = button.dataset.crtTab === crtTab;
      button.setAttribute('aria-pressed', String(on));
      button.classList.toggle('popup-toggle-btn--on', on);
    });
    crtPanel.querySelectorAll('[data-crt-section]').forEach(section => { section.hidden = section.dataset.crtSection !== crtTab; });
    CRT_COMBOS.forEach(([key]) => {
      const slider = crtPanel.querySelector('input[data-crt-combo="' + key + '"]');
      slider.value = settings[key];
      slider.style.setProperty('--volume-pct', settings[key] + '%');
    });
    CRT_PANEL_SLIDERS.forEach(([key, , range]) => {
      const slider = crtPanel.querySelector('input[data-crt="' + key + '"]');
      slider.value = settings[key];
      slider.style.setProperty('--volume-pct', (settings[key] - range.min) / (range.max - range.min) * 100 + '%');
      const sign = range.min < 0 && settings[key] > 0 ? '+' : '';
      crtPanel.querySelector('[data-crt-value="' + key + '"]').textContent = sign + settings[key] + (range.unit || '%');
    });
    crtPanel.querySelectorAll('[data-crt-choice]').forEach(button => {
      const on = settings[button.dataset.crtChoice] === button.dataset.crtKey;
      button.setAttribute('aria-pressed', String(on));
      button.classList.toggle('popup-toggle-btn--on', on);
    });
    crtPanel.querySelectorAll('[data-crt-decouple]').forEach(button => {
      const on = button.dataset.crtDecouple.split(' ').every(bendKey => settings[bendKey] === 'off');
      button.setAttribute('aria-pressed', String(on));
      button.classList.toggle('popup-toggle-btn--on', on);
    });
    crtPanel.querySelectorAll('[data-crt-toggle]').forEach(button => {
      const on = CRT_TOGGLES[button.dataset.crtToggle][2].some(([key, off]) => settings[key] > off);
      button.setAttribute('aria-pressed', String(on));
      button.classList.toggle('popup-toggle-btn--on', on);
    });
    syncCrtPresets();
    syncCrtGroups();
  }
  // In a closed panel no group says it is expanded: the site keeps its mini-picture away while anything on the player does.
  function syncCrtGroups() {
    crtPanel.querySelectorAll('.delve-group-head').forEach(heading => {
      const open = !settings.crtClosed.includes(heading.dataset.group);
      heading.setAttribute('aria-expanded', String(open && !crtPanel.hidden));
      crtPanel.querySelector('.delve-group-body[data-group="' + heading.dataset.group + '"]').hidden = !open;
    });
  }
  // Built-in screen looks from v3, in Tube's units. Each is CRT_BUILTIN_BASE plus its own changes; missing effects (overscan, reflections, wear) are left out, and none sets the lighting. They never set the cabinet.
  const CRT_BUILTIN_BASE = {
    crtScan: 80, crtBeam: 46, crtBloom: 50, crtFringe: 17, crtAfterglow: 10, crtBurnIn: 0, crtMask: 50, crtMaskType: 'grille', crtCurve: 12, crtCorner: 33, crtVignette: 25,
    crtDiffusion: 0, crtHalation: 20, crtGlassThickness: 1.4, crtTint: 0, crtTintColor: 'grey', crtScratches: 0, 
    crtSaturation: 100, crtGamma: 0, crtContrast: 100, crtWhitePoint: 6500, crtPhosphor: 'color', crtSignal: 'rgb', crtGhost: 0, crtGhostOffset: 6, crtTuner: 'tv', crtAspect: '4:3',
  };
  const CRT_BUILTINS = [
    ['Consumer TV', { crtHalation: 25, crtCorner: 40, crtVignette: 35, crtSaturation: 110, crtWhitePoint: 9300, crtSignal: 'composite', crtMaskType: 'shadow', crtMask: 45, crtScan: 70, crtBeam: 57, crtBloom: 65, crtCurve: 19, crtFringe: 33, crtAfterglow: 15, crtGhost: 5, crtTint: 12 }],
    ['Trinitron', { crtCorner: 27, crtSaturation: 105, crtWhitePoint: 9300, crtSignal: 'svideo', crtBeam: 49, crtCurve: 10, crtFringe: 20, crtTint: 10 }],
    ['Arcade cabinet', { crtHalation: 30, crtVignette: 30, crtSaturation: 115, crtGamma: 10, crtMaskType: 'slot', crtMask: 55, crtScan: 90, crtBeam: 40, crtBloom: 45, crtCurve: 18, crtFringe: 20, crtContrast: 110, crtTint: 25, crtTintColor: 'bronze', crtBurnIn: 25 }],
    ['Green terminal', { crtHalation: 35, crtCorner: 40, crtVignette: 30, crtSignal: 'composite', crtScan: 90, crtBloom: 45, crtCurve: 13, crtFringe: 0, crtContrast: 110, crtPhosphor: 'green', crtAfterglow: 150, crtTint: 20, crtTintColor: 'green', crtBurnIn: 40 }],
    ['Clean CRT', { crtCurve: 8, crtScan: 60, crtBeam: 57, crtBloom: 30, crtMask: 30, crtHalation: 10, crtFringe: 7, crtVignette: 15, crtTint: 5 }],
    ['Subtle scanlines', { crtCurve: 0, crtCorner: 0, crtMask: 0, crtScan: 50, crtBeam: 57, crtBloom: 20, crtHalation: 0, crtVignette: 0, crtFringe: 0 }],
  ].map(([name, changes]) => ({ name, values: cleanCrtLook(Object.assign({}, CRT_BUILTIN_BASE, changes)) }));
  // Built-in cabinets: v3's presets differ only in bezel width, so these take their names from the sets that used them.
  const CRT_BUILTIN_CABINETS = [['No cabinet', { crtCabinet: 'off' }], ['Pro monitor', { crtCabinet: 'on', crtBezel: 4 }], ['Trinitron', { crtCabinet: 'on', crtBezel: 6 }], ['Terminal', { crtCabinet: 'on', crtBezel: 8 }], ['Consumer TV', { crtCabinet: 'on', crtBezel: 9 }], ['Arcade cabinet', { crtCabinet: 'on', crtBezel: 10 }]]
    .map(([name, changes]) => ({ name, values: cleanCrtLook(changes) }));
  const CRT_CABINET_KEYS = ['crtCabinet'].concat(CRT_CABINET_SLIDERS.map(([key]) => key));
  const CRT_PART_KEYS = { both: CRT_LOOK_KEYS, cabinet: CRT_CABINET_KEYS, screen: CRT_LOOK_KEYS.filter(key => !CRT_CABINET_KEYS.includes(key)) };
  function addPresetRow(list, preset, part, onDelete) {
    const row = document.createElement('div');
    row.className = 'delve-crt-preset';
    const apply = document.createElement('button');
    apply.type = 'button'; apply.className = 'popup-toggle-btn'; apply.textContent = preset.name; apply.title = 'Apply ' + preset.name;
    const keys = CRT_PART_KEYS[part];
    const matches = keys.every(key => settings[key] === preset.values[key]);
    apply.setAttribute('aria-pressed', String(matches));
    apply.classList.toggle('popup-toggle-btn--on', matches);
    apply.addEventListener('click', () => setSettings(Object.fromEntries(keys.map(key => [key, preset.values[key]]))));
    row.append(apply);
    if (onDelete) {
      const remove = document.createElement('button');
      remove.type = 'button'; remove.className = 'popup-toggle-btn'; remove.textContent = '×';
      remove.setAttribute('aria-label', 'Delete ' + preset.name); remove.title = 'Delete ' + preset.name;
      remove.addEventListener('click', onDelete);
      row.append(remove);
    }
    list.append(row);
  }
  function syncCrtPresets() {
    const builtIn = crtPanel.querySelector('[data-crt-builtin-list]');
    const cabinets = crtPanel.querySelector('[data-crt-cabinet-list]');
    const mine = crtPanel.querySelector('[data-crt-preset-list]');
    if (!mine) return;
    builtIn.replaceChildren();
    CRT_BUILTINS.forEach(preset => addPresetRow(builtIn, preset, 'screen'));
    cabinets.replaceChildren();
    CRT_BUILTIN_CABINETS.forEach(preset => addPresetRow(cabinets, preset, 'cabinet'));
    mine.replaceChildren();
    if (!settings.crtPresets.length) {
      const empty = document.createElement('p');
      empty.className = 'delve-crt-empty'; empty.textContent = 'None yet. Set the look on Advanced, then name and save it here.';
      mine.append(empty);
      return;
    }
    settings.crtPresets.forEach(preset => addPresetRow(mine, preset, settings.crtPresetApply, () => setSettings({ crtPresets: settings.crtPresets.filter(saved => saved !== preset) })));
  }
  // What each group holds, in order: a slider's saved name, or [saved name, label, choices] for a row of choices.
  function crtGroupRows(group) {
    const pictureSliders = CRT_PICTURE_SLIDERS.map(([key]) => key);
    const lightingKeys = CRT_LIGHTING_SLIDERS.map(([key]) => key);   // the first seven are the room's light, the rest the reflection's
    return {
      scanlines: ['crtScan', 'crtBeam', 'crtBloom', 'crtFringe', ['crtLineBend', 'Follow curve', CRT_BEND_CHOICES]],
      phosphor: [['crtPhosphor', 'Phosphor', CRT_PHOSPHORS], 'crtAfterglow', 'crtBurnIn'],
      mask: ['crtMask',['crtMaskType', 'Type', CRT_MASK_TYPES], ['crtMaskBend', 'Follow curve', CRT_BEND_CHOICES]],
      screen: ['crtCurve', ['crtDeflection', 'Deflection angle', CRT_DEFLECTIONS], 'crtCorner', 'crtVignette'],
      signal: [['crtSignal', 'Type', CRT_SIGNALS], 'crtGhost', 'crtGhostOffset'],
      tuner: [['crtTuner', 'Type', CRT_TUNERS]],
      glass: ['crtDiffusion', 'crtHalation', 'crtGlassThickness', 'crtTint', ['crtTintColor', 'Tint color', CRT_TINTS], 'crtScratches', 'crtScratchCount', 'crtDust', 'crtSmudges'],
      cabinet: [['crtCabinet', 'Cabinet', CRT_CABINET_CHOICES]].concat(CRT_CABINET_SLIDERS.map(([key]) => key)),
      lighting: lightingKeys.slice(0, 7),
      reflection: lightingKeys.slice(7, 8).concat([['crtReflectionShape', 'Shape', CRT_REFLECTION_SHAPES], ['crtReflectionFrom', 'From', CRT_REFLECTION_FROMS]], lightingKeys.slice(8)),
      picture: pictureSliders.concat([['crtAspect', 'Aspect ratio', CRT_ASPECTS], ['crtFit', 'Picture fit', PICTURE_CROP_FITS]]),
    }[group];
  }
  function buildCrtPanel() {
    crtPanel = document.createElement('div');
    crtPanel.className = 'cc-panel delve-crt-panel';
    crtPanel.hidden = true;
    const addSlider = (body, key) => {
      const [, name, range] = CRT_PANEL_SLIDERS.find(([sliderKey]) => sliderKey === key);
      const row = document.createElement('label');
      row.className = 'delve-crt-slider';
      const label = document.createElement('span');
      label.textContent = name;
      const value = document.createElement('span');
      value.dataset.crtValue = key;
      const slider = document.createElement('input');
      slider.type = 'range'; slider.className = 'player-volume-slider delve-slider'; slider.dataset.crt = key;
      slider.min = range.min; slider.max = range.max; slider.step = range.step;
      slider.addEventListener('input', () => setSettings({ [key]: Number(slider.value) }));
      row.append(label, slider, value);
      body.append(row);
    };
    const addChoice = (body, setting, name, choices) => {
      const row = document.createElement('div');
      row.className = 'delve-row' + (choices.length > 3 ? ' delve-crt-stack' : '');
      const label = document.createElement('span');
      label.className = 'delve-label'; label.textContent = name;
      const seg = document.createElement('div');
      seg.className = 'delve-seg';
      choices.forEach(([key, text]) => {
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'popup-toggle-btn'; button.textContent = text;
        button.dataset.crtChoice = setting; button.dataset.crtKey = key;
        button.addEventListener('click', () => setSettings(setting === 'crtReflectionShape' ? { [setting]: key, ...CRT_REFLECTION_PRESETS[key] } : { [setting]: key }));   // a shape brings its own size and place
        seg.append(button);
      });
      row.append(label, seg);
      body.append(row);
    };
    const tabs = document.createElement('div');
    tabs.className = 'delve-seg delve-crt-tabs';
    CRT_TABS.forEach(([tab, text]) => {
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'popup-toggle-btn'; button.textContent = text; button.dataset.crtTab = tab;
      button.addEventListener('click', () => setCrtTab(tab));
      tabs.append(button);
    });
    const basic = document.createElement('div');
    basic.dataset.crtSection = 'basic';
    CRT_COMBOS.forEach(([key, name, lowLabel, highLabel, atLow, atHigh, shifts, decouple]) => {
      const heading = document.createElement('p');
      heading.className = 'delve-crt-subhead'; heading.textContent = name;
      const row = document.createElement('label');
      row.className = 'delve-crt-slider';
      const low = document.createElement('span');
      low.textContent = lowLabel;
      const high = document.createElement('span');
      high.textContent = highLabel;
      const slider = document.createElement('input');
      slider.type = 'range'; slider.className = 'player-volume-slider delve-slider'; slider.dataset.crtCombo = key;
      slider.min = 0; slider.max = 100; slider.step = 1;
      slider.addEventListener('input', () => {
        const along = Number(slider.value) / 100;
        const before = settings[key];
        const changes = { [key]: Number(slider.value) };
        atLow.forEach(([target, from], index) => {
          const step = CRT_PANEL_SLIDERS.find(([sliderKey]) => sliderKey === target)[2].step;
          changes[target] = Math.round((from + (atHigh[index][1] - from) * along) / step) * step;
        });
        shifts.forEach(([target, travel]) => {
          const [, , range] = CRT_PANEL_SLIDERS.find(([sliderKey]) => sliderKey === target);
          const shifted = settings[target] + Math.round(travel * along) - Math.round(travel * before / 100);   // rounded at both ends so small moves add up
          changes[target] = crtClamp(shifted, range.min, range.max);
        });
        setSettings(changes);
      });
      row.append(low, slider, high);
      basic.append(heading, row);
      if (!decouple) return;
      const [decoupleLabel, bendKeys] = decouple;
      const toggleRow = document.createElement('div');
      toggleRow.className = 'delve-row';
      const toggleLabel = document.createElement('span');
      toggleLabel.className = 'delve-label'; toggleLabel.textContent = decoupleLabel;
      const toggle = document.createElement('button');
      toggle.type = 'button'; toggle.className = 'popup-toggle-btn'; toggle.textContent = 'On'; toggle.dataset.crtDecouple = bendKeys.join(' ');
      toggle.addEventListener('click', () => {
        const decoupled = bendKeys.every(bendKey => settings[bendKey] === 'off');
        setSettings(Object.fromEntries(bendKeys.map(bendKey => [bendKey, decoupled ? 'on' : 'off'])));
      });
      toggleRow.append(toggleLabel, toggle);
      basic.append(toggleRow);
    });
    CRT_TOGGLES.forEach(([label, atOn, atOff], index) => {
      const toggleRow = document.createElement('div');
      toggleRow.className = 'delve-row';
      const toggleLabel = document.createElement('span');
      toggleLabel.className = 'delve-label'; toggleLabel.textContent = label;
      const toggle = document.createElement('button');
      toggle.type = 'button'; toggle.className = 'popup-toggle-btn'; toggle.textContent = 'On'; toggle.dataset.crtToggle = index;
      toggle.addEventListener('click', () => {
        const on = atOff.some(([key, off]) => settings[key] > off);
        setSettings(Object.fromEntries((on ? atOff : atOn).map(([key, value]) => [key, value])));
      });
      toggleRow.append(toggleLabel, toggle);
      basic.append(toggleRow);
    });
    const presets = document.createElement('div');
    presets.dataset.crtSection = 'presets';
    const saveRow = document.createElement('div');
    saveRow.className = 'delve-crt-save';
    const nameInput = document.createElement('input');
    nameInput.type = 'text'; nameInput.maxLength = CRT_PRESET_NAME_MAX; nameInput.placeholder = 'Preset name'; nameInput.setAttribute('aria-label', 'Preset name');
    const saveButton = document.createElement('button');
    saveButton.type = 'button'; saveButton.className = 'popup-toggle-btn'; saveButton.textContent = 'Save';
    const savePreset = () => {
      const name = nameInput.value.trim();
      if (!name) return;
      const values = {};
      CRT_LOOK_KEYS.forEach(key => { values[key] = settings[key]; });
      setSettings({ crtPresets: settings.crtPresets.filter(preset => preset.name !== name).concat({ name, values }) });
      nameInput.value = '';
    };
    saveButton.addEventListener('click', savePreset);
    ['keydown', 'keyup', 'keypress'].forEach(type => nameInput.addEventListener(type, event => event.stopPropagation()));   // typing must not trigger the site's keys
    const presetList = document.createElement('div');
    presetList.dataset.crtPresetList = '';
    saveRow.append(nameInput, saveButton);
    const subhead = text => { const heading = document.createElement('p'); heading.className = 'delve-crt-subhead'; heading.textContent = text; return heading; };
    const builtInList = document.createElement('div');
    builtInList.dataset.crtBuiltinList = '';
    const cabinetList = document.createElement('div');
    cabinetList.dataset.crtCabinetList = '';
    presets.append(subhead('Built-in screens'), builtInList, subhead('Built-in cabinets'), cabinetList, subhead('My presets'));
    addChoice(presets, 'crtPresetApply', 'Overwrite', CRT_PRESET_PARTS);
    presets.append(saveRow, presetList);
    const advanced = document.createElement('div');
    advanced.dataset.crtSection = 'advanced';
    crtPanel.append(tabs, basic, presets, advanced);
    CRT_GROUPS.forEach(([group, name]) => {
      const heading = document.createElement('button');
      heading.type = 'button';
      heading.className = 'delve-group-head';
      heading.dataset.group = group;
      heading.textContent = name;
      heading.insertAdjacentHTML('beforeend', GROUP_ARROW);
      heading.addEventListener('click', () => {
        const closed = settings.crtClosed.includes(group);
        setSettings({ crtClosed: closed ? settings.crtClosed.filter(key => key !== group) : settings.crtClosed.concat(group) });
        if (!crtPanel.hidden) keepPanelInWindow(crtPanel);
      });
      const body = document.createElement('div');
      body.className = 'delve-group-body';
      body.dataset.group = group;
      crtGroupRows(group).forEach(row => { if (typeof row === 'string') addSlider(body, row); else addChoice(body, ...row); });
      advanced.append(heading, body);
    });
    syncCrtPanel();
  }
  function setCrtPanelOpen(open) {
    if (!crtPanel) return;
    crtPanel.hidden = !open;
    syncCrtGroups();
    if (open) keepPanelInWindow(crtPanel);
    crtPanel.parentElement.classList.toggle('subtitle-ctl--open', open);
    crtPanel.parentElement.querySelector('#delve-crt').setAttribute('aria-expanded', open);
  }
  document.addEventListener('mousedown', event => {
    if (crtPanel && !crtPanel.hidden && !event.target.closest('.delve-crt-ctl')) setCrtPanelOpen(false);
  }, true);

  function ensureCrt() {
    const stage = document.querySelector('.app--watch .stage--watch');
    const wrap = stage && (stage.querySelector('.stage-pic') || stage.querySelector('.stage-video-wrap'));
    const video = wrap && wrap.querySelector('video');
    const bar = stage && stage.querySelector('.stage-volume-bar');
    if (!settings.crtOn || !video || !bar) {
      if (settings.crtOn && stage) warnMissing(video ? '.stage-volume-bar' : '.stage-video-wrap video', 'Tube');
      setCrtPanelOpen(false);
      document.querySelector('.delve-crt-ctl')?.remove();
      unmountCrt();
      return;
    }
    let ctl = document.querySelector('.delve-crt-ctl');
    if (!ctl) {
      ctl = document.createElement('span');
      ctl.className = 'subtitle-ctl keys-more-item delve-crt-ctl';
      const button = document.createElement('button');
      button.id = 'delve-crt'; button.type = 'button'; button.className = 'popup-toggle-btn';;
      setKeyIcon(button, 'tube', 'Tube', 'Tube: CRT look, with scanlines, mask, curvature, corners, vignette, the tuner, the glass, the cabinet, and the picture settings');
      button.setAttribute('aria-expanded', 'false');
      if (!crtPanel) buildCrtPanel();
      button.addEventListener('click', () => setCrtPanelOpen(crtPanel.hidden));
      ctl.append(button, crtPanel);
    }
    placePictureKey(bar, ctl);
    mountCrt(wrap, video);
  }

  // ---------------------------------------------------------------------------
  // Tube text (from v3): the site's channel and tuning text and its captions are drawn on the picture in a dot-matrix font,
  // so the scanlines, mask and curve apply to them, and the site's own elements are hidden while they are drawn.
  // ---------------------------------------------------------------------------
  const CRT_FONT_SRC = {
    '0': '.###. #...# #..## #.#.# ##..# #...# .###.', '1': '..#.. .##.. ..#.. ..#.. ..#.. ..#.. .###.',
    '2': '.###. #...# ....# ...#. ..#.. .#... #####', '3': '##### ...#. ..#.. ...#. ....# #...# .###.',
    '4': '...#. ..##. .#.#. #..#. ##### ...#. ...#.', '5': '##### #.... ####. ....# ....# #...# .###.',
    '6': '..##. .#... #.... ####. #...# #...# .###.', '7': '##### ....# ...#. ..#.. .#... .#... .#...',
    '8': '.###. #...# #...# .###. #...# #...# .###.', '9': '.###. #...# #...# .#### ....# ...#. .##..',
    'A': '.###. #...# #...# ##### #...# #...# #...#', 'B': '####. #...# #...# ####. #...# #...# ####.',
    'C': '.###. #...# #.... #.... #.... #...# .###.', 'D': '###.. #..#. #...# #...# #...# #..#. ###..',
    'E': '##### #.... #.... ####. #.... #.... #####', 'F': '##### #.... #.... ####. #.... #.... #....',
    'G': '.###. #...# #.... #.### #...# #...# .####', 'H': '#...# #...# #...# ##### #...# #...# #...#',
    'I': '.###. ..#.. ..#.. ..#.. ..#.. ..#.. .###.', 'J': '..### ...#. ...#. ...#. ...#. #..#. .##..',
    'K': '#...# #..#. #.#.. ##... #.#.. #..#. #...#', 'L': '#.... #.... #.... #.... #.... #.... #####',
    'M': '#...# ##.## #.#.# #.#.# #...# #...# #...#', 'N': '#...# #...# ##..# #.#.# #..## #...# #...#',
    'O': '.###. #...# #...# #...# #...# #...# .###.', 'P': '####. #...# #...# ####. #.... #.... #....',
    'Q': '.###. #...# #...# #...# #.#.# #..#. .##.#', 'R': '####. #...# #...# ####. #.#.. #..#. #...#',
    'S': '.#### #.... #.... .###. ....# ....# ####.', 'T': '##### ..#.. ..#.. ..#.. ..#.. ..#.. ..#..',
    'U': '#...# #...# #...# #...# #...# #...# .###.', 'V': '#...# #...# #...# #...# #...# .#.#. ..#..',
    'W': '#...# #...# #...# #.#.# #.#.# #.#.# .#.#.', 'X': '#...# #...# .#.#. ..#.. .#.#. #...# #...#',
    'Y': '#...# #...# .#.#. ..#.. ..#.. ..#.. ..#..', 'Z': '##### ....# ...#. ..#.. .#... #.... #####',
    '.': '..... ..... ..... ..... ..... .##.. .##..', ',': '..... ..... ..... ..... .##.. ..#.. .#...',
    ':': '..... .##.. .##.. ..... .##.. .##.. .....', ';': '..... .##.. .##.. ..... .##.. ..#.. .#...',
    '-': '..... ..... ..... ##### ..... ..... .....', '·': '..... ..... ..... .##.. .##.. ..... .....',
    '/': '..... ....# ...#. ..#.. .#... #.... .....', '!': '..#.. ..#.. ..#.. ..#.. ..#.. ..... ..#..',
    '?': '.###. #...# ....# ...#. ..#.. ..... ..#..', "'": '..#.. ..#.. .#... ..... ..... ..... .....',
    '"': '.#.#. .#.#. ..... ..... ..... ..... .....', '(': '...#. ..#.. .#... .#... .#... ..#.. ...#.',
    ')': '.#... ..#.. ...#. ...#. ...#. ..#.. .#...', '&': '.##.. #..#. #.#.. .#... #.#.# #..#. .##.#',
    '+': '..... ..#.. ..#.. ##### ..#.. ..#.. .....', '#': '.#.#. .#.#. ##### .#.#. ##### .#.#. .#.#.',
    '%': '##... ##..# ...#. ..#.. .#... #..## ...##', '=': '..... ..... ##### ..... ##### ..... .....',
    '*': '..... ..#.. #.#.# .###. #.#.# ..#.. .....', '_': '..... ..... ..... ..... ..... ..... #####',
    '@': '.###. #...# ....# .##.# #.#.# #.#.# .###.', '$': '..#.. .#### #.#.. .###. ..#.# ####. ..#..',
  };
  const crtParseFont = source => Object.fromEntries(Object.entries(source).map(([character, rows]) => [character, rows.split(' ').map(row => [...row].map(dot => dot === '#'))]));
  const CRT_FONT = crtParseFont(CRT_FONT_SRC);
  const CRT_LINGER_MS = 2000;   // the channel number and info stay this long after the picture arrives
  const CRT_CAPTION_FONT = '"Star4000", "Space Mono", "Courier New", monospace';
  const CRT_OSD_GREEN = '#4dff58', CRT_OSD_WHITE = '#f2f2f2';
  const crtCanvas = (width, height) => {
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    return [canvas, canvas.getContext('2d')];
  };
  const crtOsdText = value => String(value || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase()
    .replace(/[•∙]/g, '·').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-')
    .replace(/[^ 0-9A-Z.,:;\-·/!?'"()&+#%=*_@$]/g, ' ').replace(/\s+/g, ' ').trim();

  // What the site shows over the video, as text: the centre lines, the channel number (corner) and the info lines.
  function crtReadOverlays(wrap) {
    const overlays = { snow: false, rolling: false, centre: [], corner: '', cornerSub: '', info: [], dots: false, present: false };
    const text = element => (element ? crtOsdText(element.textContent) : '');
    const slate = wrap.querySelector(':scope > .tuning-slate:not(.standby-slate)');
    if (slate) {
      overlays.snow = true;
      const sub = slate.querySelector('.tuning-slate-sub');
      const wait = slate.querySelector('.tuning-slate-wait');
      overlays.centre.push(text(slate.querySelector('.tuning-slate-title')));
      if (sub) {
        overlays.centre.push(crtOsdText(sub.firstChild && sub.firstChild.nodeType === 3 ? sub.firstChild.textContent : sub.textContent.replace(/\.+$/, '')));
        overlays.dots = true;
      }
      overlays.centre.push(text(slate.querySelector('.tuning-slate-notice')));
      if (wait) overlays.centre.push('', text(wait.querySelector('.tuning-slate-wait-note')), text(wait.querySelector('.tuning-slate-wait-time')));
      const channel = slate.querySelector('.tuning-slate-ch');
      if (channel && channel.classList.contains('unavailable-slate-next')) overlays.centre.push('', text(channel));
      else if (channel) {
        const match = /^CH\s*(\S+)\s*(?:·\s*)?(.*)$/.exec(text(channel));
        if (match) { overlays.corner = 'CH ' + match[1]; overlays.info.push(match[2]); } else overlays.info.push(text(channel));
      }
    }
    const noSignal = wrap.querySelector(':scope > .no-signal');
    if (noSignal) {
      overlays.snow = true;
      overlays.centre = [text(noSignal)];
      overlays.dots = false;
    }
    const channelSwitch = wrap.querySelector(':scope > .channel-switch-overlay');
    if (channelSwitch) {
      if (/channel-switch--(static|roll)/.test(channelSwitch.className)) overlays.snow = true;
      overlays.rolling = channelSwitch.classList.contains('channel-switch--roll');
      const match = /^CH\s*(\S+)\s*(.*)$/.exec(text(channelSwitch.querySelector('.channel-switch-num')));
      if (match) { overlays.corner = 'CH ' + match[1]; overlays.cornerSub = match[2]; }
    }
    const dial = wrap.querySelector(':scope > .dial-display');
    if (dial) { overlays.corner = text(dial); overlays.cornerSub = ''; }
    const info = wrap.querySelector(':scope > .channel-overlay');
    if (info && !info.classList.contains('channel-overlay--fading')) {
      const number = text(info.querySelector('.channel-overlay-num'));
      if (!overlays.corner && number) overlays.corner = number;
      overlays.info = [text(info.querySelector('.channel-overlay-name')), text(info.querySelector('.channel-overlay-title'))];
    }
    overlays.present = !!(slate || noSignal || channelSwitch || dial || info);
    overlays.centre = overlays.centre.filter((line, index, lines) => line || (index > 0 && lines[index - 1]));
    const bare = overlays.corner.replace(/^CH\s*/, '');
    overlays.info = overlays.info.filter(line => line && line !== overlays.corner && line !== overlays.cornerSub && line !== bare && line !== 'CH ' + bare);
    return overlays;
  }
  // The corner and info are kept for a while after the picture arrives, when the site has already taken them down.
  function crtEffectiveOverlays(now) {
    const overlays = crtReadOverlays(crt.wrap);
    crt.lingering = false;
    if (overlays.corner || overlays.info.length) {
      crt.memo = { corner: overlays.corner, cornerSub: overlays.cornerSub, info: overlays.info };
      return overlays;
    }
    if (crt.memo && crt.hadPicture && now < crt.pictureAt + CRT_LINGER_MS) {
      crt.lingering = true;
      return Object.assign({}, overlays, crt.memo);
    }
    crt.memo = null;
    return overlays;
  }

  // The text as an image the size of the small canvas: black dot outlines, a soft glow, then the dots.
  function crtBuildOsd(overlays, { width, height, lines, deviceWidth, deviceHeight, dots, vcr, transport }) {
    const [canvas, context] = crtCanvas(width, height);
    const lineHeight = height / lines;
    const dotLines = Math.max(1, lines / 160);
    // The VCR has its own taller font, drawn smaller and all in white.
    const face = vcr ? { font: CRT_VCR_FONT, columns: 7, rows: 9, advance: 8, pitch: 11, size: 0.55, white: '#ffffff' } : { font: CRT_FONT, columns: 5, rows: 7, advance: 6, pitch: 9, size: 1, white: null };
    const dotWidthFor = scale => scale * face.size * dotLines * (deviceHeight / lines) * 1.15 * (width / deviceWidth);
    const runs = [];
    const write = (text, line, scale, color, align, anchorX) => {
      const dotWidth = dotWidthFor(scale), dotHeight = face.size * dotLines * scale;
      const textWidth = text.length * face.advance * dotWidth - dotWidth;
      let x = align === 'centre' ? (width - textWidth) / 2 : align === 'right' ? anchorX - textWidth : anchorX;
      for (const character of text) {
        const glyph = face.font[character];
        if (glyph) for (let row = 0; row < face.rows; row++) for (let column = 0; column < face.columns; column++) if (glyph[row][column]) runs.push([x + column * dotWidth, line + row * dotHeight, dotWidth, dotHeight, face.white || color]);
        x += face.advance * dotWidth;
      }
    };
    const fit = scale => Math.max(4, Math.floor((width * 0.86) / (face.advance * dotWidthFor(scale))));
    const wrapText = (text, limit) => {
      const out = [];
      let current = '';
      for (const word of text.split(' ')) {
        if (current && (current + ' ' + word).length > limit) { out.push(current); current = ''; }
        current = current ? current + ' ' + word : word.slice(0, limit);
      }
      if (current) out.push(current);
      return out;
    };
    const rowLines = scale => face.pitch * face.size * dotLines * scale;

    const top = Math.round(lines * 0.09), right = width * 0.9;
    const cornerHeight = overlays.corner ? rowLines(2) + (overlays.cornerSub ? rowLines(1) : 0) : 0;
    const cornerBottom = top + cornerHeight + (vcr && transport ? rowLines(1) : 0);
    if (overlays.centre.length) {
      const layoutCentre = largeTitle => {
        const blocks = [];
        overlays.centre.forEach((text, index) => {
          const scale = largeTitle && index === 0 && text.length <= fit(2) ? 2 : 1;
          const withDots = index === 1 && overlays.dots;
          const parts = text ? wrapText(text, fit(scale)) : [''];
          parts.forEach((part, partIndex) => {
            blocks.push([withDots && partIndex === parts.length - 1 ? ' '.repeat(4) + part + '.'.repeat(dots) + ' '.repeat(4 - dots) : part, scale]);
          });
        });
        const total = blocks.reduce((sum, [, scale]) => sum + rowLines(scale), 0);
        return { blocks, start: Math.round((lines - total) / 2) };
      };
      // On a small tube the large title would run into the corner text, so it drops to the normal size.
      let centre = layoutCentre(true);
      if (centre.start < cornerBottom) centre = layoutCentre(false);
      let line = centre.start;
      for (const [text, scale] of centre.blocks) { write(text, line, scale, CRT_OSD_WHITE, 'centre'); line += rowLines(scale); }
    }
    if (vcr) {
      let line = top;
      if (transport) { write(CRT_TRANSPORT[transport], line, 1, CRT_OSD_WHITE, 'left', width * 0.1); line += rowLines(1); }
      if (overlays.corner) {
        write(overlays.corner.slice(0, fit(2)), line, 2, CRT_OSD_WHITE, 'left', width * 0.1);
        if (overlays.cornerSub) write(overlays.cornerSub.slice(0, fit(1)), line + rowLines(2), 1, CRT_OSD_WHITE, 'left', width * 0.1);
      }
    } else if (overlays.corner) {
      write(overlays.corner.slice(0, fit(2)), top, 2, CRT_OSD_GREEN, 'right', right);
      if (overlays.cornerSub) write(overlays.cornerSub.slice(0, fit(1)), top + rowLines(2), 1, CRT_OSD_GREEN, 'right', right);
    }
    if (overlays.info.length) {
      let line = Math.round(lines * 0.91) - overlays.info.length * rowLines(1);
      overlays.info.forEach((text, index) => { write(text.slice(0, fit(1)), line, 1, index === 0 ? CRT_OSD_GREEN : CRT_OSD_WHITE, 'left', width * 0.1); line += rowLines(1); });
    }
    if (!runs.length) return null;

    const rectangle = (run, growX, growY) => {
      const rectTop = Math.round((run[1] - growY) * lineHeight);
      const rectBottom = Math.round((run[1] + run[3] + growY) * lineHeight);
      const rectLeft = Math.round(run[0] - growX * run[2]), rectRight = Math.round(run[0] + run[2] + growX * run[2]);   // whole pixels, so neighbouring dots meet without a seam
      return [rectLeft, rectTop, Math.max(1, rectRight - rectLeft), Math.max(1, rectBottom - rectTop)];
    };
    context.fillStyle = '#000';
    if (!vcr) for (const run of runs) context.fillRect(...rectangle(run, 0.75, Math.max(1, dotLines * 0.75)));
    const [glow, glowContext] = crtCanvas(Math.max(1, Math.round(width / 4)), Math.max(1, Math.round(height / 4)));
    glowContext.scale(glow.width / width, glow.height / height);
    for (const run of runs) { glowContext.fillStyle = run[4]; glowContext.fillRect(...rectangle(run, 0, 0)); }
    context.globalAlpha = 0.45;
    context.imageSmoothingEnabled = true;
    context.drawImage(glow, 0, 0, width, height);
    context.globalAlpha = 1;
    for (const run of runs) { context.fillStyle = run[4]; context.fillRect(...rectangle(run, 0, 0)); }
    return canvas;
  }

  // The music credit a bump shows (the site's .bump-attribution), as caption lines: the song, then who made the bump.
  function crtReadCredit(wrap) {
    const element = wrap.querySelector(':scope > .bump-renderer .bump-attribution');
    if (!element) return [];
    const by = element.querySelector('.bump-attribution-by');
    const byText = by ? by.textContent : '';
    return [element.textContent.replace(byText, ''), byText.replace(/^\s*·\s*/, '')].map(line => line.replace(/\s+/g, ' ').trim()).filter(Boolean);
  }
  function crtCaptionLines() {
    const element = crt.wrap.querySelector('.subtitles');
    if (!element || !element.checkVisibility()) return [];
    const spans = element.querySelectorAll('.subtitle-line');
    const source = spans.length ? [...spans].map(span => span.textContent) : [element.textContent];
    return source.map(line => line.replace(/\s+/g, ' ').trim()).filter(Boolean);
  }
  function crtBuildCaptions(lines, width, height) {
    const [canvas, context] = crtCanvas(width, height);
    const size = Math.max(8, Math.round(width * 0.035));
    context.font = size + 'px ' + CRT_CAPTION_FONT;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    const maxWidth = width * 0.8;
    const rows = [];
    for (const line of lines) {
      let current = '';
      for (const word of line.split(' ')) {
        const next = current ? current + ' ' + word : word;
        if (current && context.measureText(next).width > maxWidth) { rows.push(current); current = word; } else current = next;
      }
      if (current) rows.push(current);
    }
    const rowHeight = Math.round(size * 1.2), padding = size * 0.5, shadow = Math.max(1, Math.round(size / 32));
    let y = Math.round(height * 0.9) - rows.length * rowHeight;
    for (const row of rows) {
      const boxWidth = Math.min(width, context.measureText(row).width + 2 * padding);
      context.fillStyle = 'rgba(0, 0, 0, 0.78)';
      context.fillRect(Math.round((width - boxWidth) / 2), y, Math.round(boxWidth), rowHeight);
      context.fillStyle = '#000';
      context.fillText(row, width / 2 + shadow, y + rowHeight / 2 + shadow);
      context.fillStyle = '#fff';
      context.fillText(row, width / 2, y + rowHeight / 2);
      y += rowHeight;
    }
    return canvas;
  }

  // Reads the site's overlays and captions into crt (the snow, text and caption state and their images). True when an image changed.
  function refreshCrtText(now) {
    const { video, wrap } = crt;
    const ready = video.readyState >= 2 && video.videoWidth > 0;
    if (ready && !crt.hadPicture) crt.pictureAt = now;
    crt.hadPicture = ready;
    const overlays = crtEffectiveOverlays(now);
    if (overlays.snow) crt.wasSnowing = true;
    else if (crt.wasSnowing && ready) { crt.wasSnowing = false; crt.lockStart = now; }
    const wasLocking = crt.locking;
    crt.locking = crt.lockStart > 0 && now - crt.lockStart < crtLockMs();
    if (!crt.locking) crt.lockStart = 0;
    if (!video.seeking) crt.position = video.currentTime;
    const transport = crtVcr() ? crtTransportMode(now, ready, overlays) : '';
    const hasText = overlays.centre.length > 0 || !!overlays.corner || overlays.info.length > 0 || !!transport;
    const captions = crt.cover ? crtReadCredit(wrap) : ready && !overlays.snow ? crtCaptionLines() : [];
    crt.snow = overlays.snow;
    crt.snowRolling = overlays.rolling;
    crt.text = hasText;
    wrap.toggleAttribute('data-delve-tube-snow', overlays.snow);
    wrap.toggleAttribute('data-delve-tube-text', overlays.present);
    wrap.toggleAttribute('data-delve-tube-subs', captions.length > 0);
    if (!crt.ready) return false;
    const { small, canvas } = crt;
    const dots = hasText && overlays.dots ? Math.floor(now / 350) % 5 : 0;
    const textKey = hasText ? [overlays.centre.join('/'), overlays.corner, overlays.cornerSub, overlays.info.join('/'), dots, small.width + 'x' + small.height, crt.ey, crt.deviceWidth + 'x' + crt.deviceHeight, crtVcr(), transport].join('|') : '';
    const captionKey = captions.length ? [captions.join('\n'), canvas.width + 'x' + canvas.height, document.fonts.check('16px "Star4000"')].join('|') : '';
    let changed = wasLocking !== crt.locking;
    if (textKey !== crt.textKey) {
      crt.textKey = textKey;
      crt.textImage = hasText ? crtBuildOsd(overlays, { width: small.width, height: small.height, lines: crt.ey, deviceWidth: crt.deviceWidth, deviceHeight: crt.deviceHeight, dots, vcr: crtVcr(), transport }) : null;
      changed = true;
    }
    if (captionKey !== crt.captionKey) {
      crt.captionKey = captionKey;
      crt.captionImage = captions.length ? crtBuildCaptions(captions, canvas.width, canvas.height) : null;
      changed = true;
    }
    return changed;
  }
  // ---------------------------------------------------------------------------
  // Tube's VCR tuner (from v3): with the tuner set to VCR, the time between channels is a blue screen instead of snow, a channel
  // that arrives tears with tracking noise for a second, and the text is the VCR's own: a status line (PLAY, PAUSE, FF, RW)
  // and the channel number at the top left, in a taller font, all white.
  // ---------------------------------------------------------------------------
  const CRT_VCR_BLUE = '#1018c8';
  const CRT_VCR_LOCK_MS = 1000;
  const CRT_TV_LOCK_MS = 450, CRT_ROLL_BLANKING = 0.08;
  const crtLockMs = () => crtVcr() ? CRT_VCR_LOCK_MS : CRT_TV_LOCK_MS;
  const CRT_TRANSPORT = { play: '> PLAY', pause: '| PAUSE', ff: '>> FF', rw: '<< RW' };
  const CRT_VCR_FONT_SRC = {
    '0': '.#####. ##...## ##...## ##...## ##...## ##...## ##...## ##...## .#####.', '1': '...##.. ..###.. .####.. ...##.. ...##.. ...##.. ...##.. ...##.. .######',
    '2': '.#####. ##...## .....## ....##. ...##.. ..##... .##.... ##..... #######', '3': '.#####. ##...## .....## ..####. .....## .....## .....## ##...## .#####.',
    '4': '....##. ...###. ..####. .##.##. ##..##. ####### ....##. ....##. ....##.', '5': '####### ##..... ##..... ######. .....## .....## .....## ##...## .#####.',
    '6': '.#####. ##...## ##..... ######. ##...## ##...## ##...## ##...## .#####.', '7': '####### .....## ....##. ....##. ...##.. ...##.. ..##... ..##... ..##...',
    '8': '.#####. ##...## ##...## .#####. ##...## ##...## ##...## ##...## .#####.', '9': '.#####. ##...## ##...## ##...## .###### .....## .....## ##...## .#####.',
    'A': '..###.. .##.##. ##...## ##...## ####### ##...## ##...## ##...## ##...##', 'B': '######. ##...## ##...## ######. ##...## ##...## ##...## ##...## ######.',
    'C': '.#####. ##...## ##..... ##..... ##..... ##..... ##..... ##...## .#####.', 'D': '#####.. ##..##. ##...## ##...## ##...## ##...## ##...## ##..##. #####..',
    'E': '####### ##..... ##..... #####.. ##..... ##..... ##..... ##..... #######', 'F': '####### ##..... ##..... #####.. ##..... ##..... ##..... ##..... ##.....',
    'G': '.#####. ##...## ##..... ##..... ##.#### ##...## ##...## ##...## .#####.', 'H': '##...## ##...## ##...## ##...## ####### ##...## ##...## ##...## ##...##',
    'I': '.#####. ..###.. ..###.. ..###.. ..###.. ..###.. ..###.. ..###.. .#####.', 'J': '..##### ....### .....## .....## .....## .....## ##...## ##...## .#####.',
    'K': '##...## ##..##. ##.##.. ####... ###.... ####... ##.##.. ##..##. ##...##', 'L': '##..... ##..... ##..... ##..... ##..... ##..... ##..... ##..... #######',
    'M': '##...## ###.### ####### ##.#.## ##.#.## ##...## ##...## ##...## ##...##', 'N': '##...## ###..## ####.## ####### ##.#### ##..### ##...## ##...## ##...##',
    'O': '.#####. ##...## ##...## ##...## ##...## ##...## ##...## ##...## .#####.', 'P': '######. ##...## ##...## ##...## ######. ##..... ##..... ##..... ##.....',
    'Q': '.#####. ##...## ##...## ##...## ##...## ##.#.## ##..### ##...## .######', 'R': '######. ##...## ##...## ##...## ######. ##.##.. ##..##. ##...## ##...##',
    'S': '.#####. ##...## ##..... ##..... .#####. .....## .....## ##...## .#####.', 'T': '####### ..###.. ..###.. ..###.. ..###.. ..###.. ..###.. ..###.. ..###..',
    'U': '##...## ##...## ##...## ##...## ##...## ##...## ##...## ##...## .#####.', 'V': '##...## ##...## ##...## ##...## ##...## .##.##. .##.##. ..###.. ...#...',
    'W': '##...## ##...## ##...## ##...## ##.#.## ##.#.## ####### ###.### ##...##', 'X': '##...## ##...## .##.##. ..###.. ...#... ..###.. .##.##. ##...## ##...##',
    'Y': '##...## ##...## .##.##. ..###.. ..###.. ..###.. ..###.. ..###.. ..###..', 'Z': '####### .....## ....##. ...##.. ..###.. .##.... ##..... ##..... #######',
    '.': '....... ....... ....... ....... ....... ....... ..###.. ..###.. ..###..', ',': '....... ....... ....... ....... ....... ....... ..###.. ..###.. .##....',
    ':': '....... ....... ..###.. ..###.. ....... ....... ..###.. ..###.. .......', ';': '....... ....... ..###.. ..###.. ....... ....... ..###.. ..###.. .##....',
    '-': '....... ....... ....... ....... .#####. .#####. ....... ....... .......', '·': '....... ....... ....... ....... ..###.. ..###.. ....... ....... .......',
    '/': '.....## .....## ....##. ....##. ...##.. ..##... ..##... .##.... .##....', '!': '..###.. ..###.. ..###.. ..###.. ..###.. ..###.. ....... ..###.. ..###..',
    '?': '.#####. ##...## .....## ....##. ...##.. ...##.. ....... ...##.. ...##..', "'": '..###.. ..###.. ..###.. ....... ....... ....... ....... ....... .......',
    '"': '.##.##. .##.##. .##.##. ....... ....... ....... ....... ....... .......', '(': '...##.. ..##... .##.... .##.... .##.... .##.... .##.... ..##... ...##..',
    ')': '..##... ...##.. ....##. ....##. ....##. ....##. ....##. ...##.. ..##...', '&': '.###... ##.##.. ##.##.. .###... .###.## ##.#### ##..### ##...## .###.##',
    '+': '....... ..###.. ..###.. ..###.. ####### ..###.. ..###.. ..###.. .......', '#': '....... .##.##. .##.##. ####### .##.##. ####### .##.##. .##.##. .......',
    '%': '##...## ##..##. ....##. ...##.. ..##... .##.... .##..## ##...## .......', '=': '....... ....... .#####. .#####. ....... .#####. .#####. ....... .......',
    '*': '....... ....... .#.#.#. ..###.. ####### ..###.. .#.#.#. ....... .......', '_': '....... ....... ....... ....... ....... ....... ....... ....... #######',
    '>': '....... ##..... ###.... #####.. ####### #####.. ###.... ##..... .......',
    '<': '....... .....## ....### ..##### ####### ..##### ....### .....## .......', '|': '....... .##.##. .##.##. .##.##. .##.##. .##.##. .##.##. .##.##. .......',
  };
  const CRT_VCR_FONT = crtParseFont(CRT_VCR_FONT_SRC);
  const crtVcr = () => settings.crtTuner === 'vcr';

  // FF and RW are read from seeks that are not a channel change or the start of play; PLAY shows for a moment after play starts.
  function crtBindTransport() {
    const { video } = crt;
    const onSeeking = () => {
      const time = video.currentTime, now = performance.now(), moved = time - crt.position;
      crt.position = time;
      if (now - crt.sourceAt < 1500 || now - crt.playAt < 1000 || Math.abs(moved) < 0.05) return;
      crt.transport = { mode: moved > 0 ? 'ff' : 'rw', at: now };
      updateCrtOverlays();
    };
    const onPlay = () => { crt.playAt = performance.now(); crt.transport = { mode: 'play', at: crt.playAt }; updateCrtOverlays(); };
    const onSource = () => { crt.sourceAt = performance.now(); crt.transport = null; crt.position = 0; };
    const listeners = [['seeking', onSeeking], ['play', onPlay], ['pause', updateCrtOverlays], ['loadstart', onSource]];
    listeners.forEach(([type, listener]) => video.addEventListener(type, listener));
    return () => listeners.forEach(([type, listener]) => video.removeEventListener(type, listener));
  }
  function crtTransportMode(now, ready, overlays) {
    const { video } = crt;
    if (ready && video.paused && !video.ended) return 'pause';
    if (crt.transport && now - crt.transport.at < CRT_LINGER_MS) return crt.transport.mode;
    if (ready && !overlays.snow && (overlays.corner || overlays.info.length)) return 'play';
    return '';
  }

  // TV lock-in: the picture rolls up past a black blanking bar and slows to a stop; progress 0 to 1 over CRT_TV_LOCK_MS.
  function crtDrawRoll(context, source, width, top, height, progress) {
    const cycle = height * (1 + CRT_ROLL_BLANKING);
    const roll = (0.8 * (1 - progress) * (1 - progress) * height) % cycle;
    context.drawImage(source, 0, top + roll - cycle, width, height);
    context.drawImage(source, 0, top + roll, width, height);
  }

  // A channel arriving: bands of the picture slide sideways, with a noise band moving down; it settles over progress 0 to 1.
  function crtDrawTracking(context, source, width, top, height, progress, now) {
    crtSnowTiles = crtSnowTiles || crtBuildSnow();
    const amplitude = (1 - progress) * (1 - progress);
    const bands = 40, sourceBand = source.height / bands, drawnBand = height / bands;
    const bandY = ((0.05 + progress * 1.3) % 1) * height, bandHeight = height * 0.07;
    for (let band = 0; band < bands; band++) {
      const y = (band + 0.5) * drawnBand;
      const distance = (y - bandY) / (height * 0.09);
      const shift = (Math.sin(y * 0.045 + now * 0.02) * 0.012 + Math.exp(-distance * distance) * 0.09 + (Math.random() - 0.5) * 0.01) * amplitude * width;
      context.drawImage(source, 0, band * sourceBand, source.width, sourceBand, shift, top + band * drawnBand, width, drawnBand + 1);
      if (shift > 0) context.drawImage(source, 0, band * sourceBand, source.width, sourceBand, shift - width, top + band * drawnBand, width, drawnBand + 1);
      else if (shift < 0) context.drawImage(source, 0, band * sourceBand, source.width, sourceBand, shift + width, top + band * drawnBand, width, drawnBand + 1);
    }
    const tile = crtSnowTiles[Math.floor(Math.random() * CRT_SNOW_TILES)];
    context.imageSmoothingEnabled = true;
    context.globalAlpha = Math.min(1, 0.25 + amplitude);
    context.drawImage(tile, 0, 0, CRT_SNOW_GRAINS, 28, 0, top + bandY - bandHeight / 2, width, bandHeight);
    context.globalAlpha = Math.min(1, 0.15 + amplitude * 0.7);
    context.drawImage(tile, 0, 40, CRT_SNOW_GRAINS, 8, 0, top + ((bandY + height * 0.45) % height), width, bandHeight * 0.4);
    context.globalAlpha = 1;
  }

  // Tube's signal type (from v3): the picture as it reaches the set. S-Video and Composite smear the color sideways (less
  // detail in the color than in the brightness) and delay it; Composite also shows dot crawl, the shimmer where color and
  // brightness are not fully separated. Drawn on the small canvas (one pixel per dot along each line) before the scanlines.
  // luma and chroma are how many pixels across each is kept (luma 0: untouched); delay is in chroma pixels; crawl is the strength;
  // noise is how strongly faint snow (the same grain as the static between channels) is laid over the picture, RF only.
  const CRT_SIGNAL_TYPES = {
    svideo: { luma: 0, chroma: 160, delay: 0, crawl: 0 },
    composite: { luma: 370, chroma: 140, delay: 1.5, crawl: 0.45 },
    rf: { luma: 280, chroma: 110, delay: 2, crawl: 0.55, noise: 0.09 },
  };
  const CRT_SUBCARRIER = 190, CRT_CRAWL_PERIOD = 10;
  let crtCrawlTile = null;
  // A two-line tile of hues; each line is half a period behind the one above, which is what makes the crawl.
  function crtBuildCrawlTile() {
    const tile = document.createElement('canvas');
    tile.width = CRT_CRAWL_PERIOD; tile.height = 2;
    const context = tile.getContext('2d');
    for (let y = 0; y < 2; y++) {
      for (let x = 0; x < CRT_CRAWL_PERIOD; x++) {
        context.fillStyle = 'hsl(' + Math.round(((x / CRT_CRAWL_PERIOD + y / 2) % 1) * 360) + ', 100%, 50%)';
        context.fillRect(x, y, 1, 1);
      }
    }
    return tile;
  }
  function crtSignalCanvases() {
    if (!crt.signal) {
      const make = () => { const canvas = document.createElement('canvas'); return { canvas, context: canvas.getContext('2d') }; };
      crt.signal = { luma: make(), chroma: make(), edges: make(), inverse: make(), echo: make(), crawlPhase: 0 };
    }
    return crt.signal;
  }
  // Ghosting: a faint copy of the picture a few pixels to the right, as from a reflected signal.
  function crtDrawGhost() {
    const { small, smallCtx } = crt, signal = crtSignalCanvases(), echo = signal.echo;
    if (echo.canvas.width !== small.width || echo.canvas.height !== small.height) { echo.canvas.width = small.width; echo.canvas.height = small.height; }
    echo.context.globalCompositeOperation = 'copy';
    echo.context.drawImage(small, 0, 0);
    smallCtx.globalCompositeOperation = 'source-over';
    smallCtx.globalAlpha = settings.crtGhost / 100;
    smallCtx.drawImage(echo.canvas, settings.crtGhostOffset, 0);
    smallCtx.globalAlpha = 1;
  }
  function crtApplySignal() {
    if (settings.crtGhost > 0) crtDrawGhost();
    const signal = CRT_SIGNAL_TYPES[settings.crtSignal];
    if (!signal) return;
    const { small, smallCtx } = crt, width = small.width, height = small.height;
    const { luma, chroma, edges, inverse } = crtSignalCanvases();
    const crawl = signal.crawl > 0;
    if (crawl) {
      // The edges: where the picture changes color from one dot to the next, as the color carrier would pick them up.
      const edgeWidth = Math.min(width, CRT_SUBCARRIER * 4);
      for (const layer of [edges, inverse]) {
        if (layer.canvas.width !== edgeWidth || layer.canvas.height !== height) { layer.canvas.width = edgeWidth; layer.canvas.height = height; }
      }
      const edge = edges.context, flipped = inverse.context;
      edge.globalCompositeOperation = 'copy';
      edge.imageSmoothingEnabled = true;
      edge.imageSmoothingQuality = 'low';
      edge.drawImage(small, 0, 0, edgeWidth, height);
      edge.globalCompositeOperation = 'difference';
      edge.drawImage(small, 2, 0, edgeWidth, height);
      edge.globalCompositeOperation = 'saturation';
      edge.fillStyle = '#808080';
      edge.fillRect(0, 0, edgeWidth, height);
      flipped.globalCompositeOperation = 'copy';
      flipped.drawImage(edges.canvas, 0, 0);
      flipped.globalCompositeOperation = 'difference';
      flipped.fillStyle = '#fff';
      flipped.fillRect(0, 0, edgeWidth, height);
      edge.globalCompositeOperation = 'multiply';
      crtCrawlTile = crtCrawlTile || crtBuildCrawlTile();
      crt.signal.crawlPhase = (crt.signal.crawlPhase + 1) % 2;
      edge.translate(crt.signal.crawlPhase * CRT_CRAWL_PERIOD / 2, 0);
      edge.fillStyle = edge.createPattern(crtCrawlTile, 'repeat');
      edge.fillRect(-CRT_CRAWL_PERIOD, 0, edgeWidth + CRT_CRAWL_PERIOD, height);
      edge.setTransform(1, 0, 0, 1, 0, 0);
    }
    // Each part kept at its own width: the picture shrunk across, then drawn back out wider.
    const shrink = (pixels, layer) => {
      const shrunk = Math.max(1, Math.min(width, Math.round(pixels)));
      if (layer.canvas.width !== shrunk || layer.canvas.height !== height) { layer.canvas.width = shrunk; layer.canvas.height = height; }
      layer.context.globalCompositeOperation = 'copy';
      layer.context.imageSmoothingEnabled = true;
      layer.context.imageSmoothingQuality = 'high';
      layer.context.drawImage(small, 0, 0, shrunk, height);
    };
    const lumaPixels = signal.luma && signal.luma < width ? signal.luma : 0;
    shrink(lumaPixels || width, luma);
    shrink(signal.chroma, chroma);
    const shift = signal.delay ? (signal.delay / (lumaPixels || signal.chroma)) * width : 0;
    smallCtx.globalCompositeOperation = 'copy';
    smallCtx.imageSmoothingEnabled = true;
    smallCtx.imageSmoothingQuality = 'low';
    smallCtx.drawImage(chroma.canvas, shift, 0, width, height);
    if (shift > 0) {
      smallCtx.globalCompositeOperation = 'destination-over';
      smallCtx.drawImage(chroma.canvas, 0, 0, width, height);
    }
    smallCtx.globalCompositeOperation = 'luminosity';
    smallCtx.drawImage(luma.canvas, 0, 0, width, height);
    if (crawl) {
      smallCtx.globalAlpha = signal.crawl;
      smallCtx.globalCompositeOperation = 'multiply';
      smallCtx.drawImage(inverse.canvas, 0, 0, width, height);
      smallCtx.globalCompositeOperation = 'lighter';
      smallCtx.drawImage(edges.canvas, 0, 0, width, height);
      smallCtx.globalAlpha = 1;
    }
    smallCtx.globalCompositeOperation = 'source-over';
    if (signal.noise) crtDrawSignalNoise(signal.noise);
  }
  // A random piece of a snow tile, wrapped round its edges, over the picture's area only.
  function crtDrawSignalNoise(strength) {
    crtSnowTiles = crtSnowTiles || crtBuildSnow();
    const { small, smallCtx, target } = crt;
    const tile = crtSnowTiles[Math.floor(Math.random() * CRT_SNOW_TILES)];
    const startX = Math.floor(Math.random() * CRT_SNOW_GRAINS), startY = Math.floor(Math.random() * CRT_SNOW_ROWS);
    const left = target.x * small.width, top = target.y * small.height, width = target.w * small.width, height = target.h * small.height;
    smallCtx.globalAlpha = strength;
    for (const [sourceX, sourceWidth, offsetX] of [[startX, CRT_SNOW_GRAINS - startX, 0], [0, startX, CRT_SNOW_GRAINS - startX]]) {
      for (const [sourceY, sourceHeight, offsetY] of [[startY, CRT_SNOW_ROWS - startY, 0], [0, startY, CRT_SNOW_ROWS - startY]]) {
        if (sourceWidth > 0 && sourceHeight > 0) smallCtx.drawImage(tile, sourceX, sourceY, sourceWidth, sourceHeight, left + offsetX / CRT_SNOW_GRAINS * width, top + offsetY / CRT_SNOW_ROWS * height, sourceWidth / CRT_SNOW_GRAINS * width, sourceHeight / CRT_SNOW_ROWS * height);
      }
    }
    smallCtx.globalAlpha = 1;
  }
  // ---------------------------------------------------------------------------
  // Tube glass (from v3's Glass page): thickness, tint, scratches, diffusion and halation, and Tube's own dust. Tint and scratches are layers made once;
  // diffusion and halation are blurred copies of the picture, redrawn with each picture. Curvature, corners and vignette are
  // in the Look tab. Glass thickness is the black ring round the picture, under the other layers; the scratches' shadows are in 39-crt-lighting.js.
  // ---------------------------------------------------------------------------
  const CRT_ADD_BLEND = typeof CSS !== 'undefined' && CSS.supports && CSS.supports('mix-blend-mode', 'plus-lighter') ? 'plus-lighter' : 'screen';

  // Fine hairlines, the same each time for one count, mostly running one way. Drawn dark: v3 also has a light copy, left out.
  function crtScratchPaths(count) {
    let seed = 12345;
    const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    const lines = Math.round(10 + count * 70);
    let paths = '';
    for (let line = 0; line < lines; line++) {
      const centreX = random() * 100, centreY = random() * 100;
      const length = random() < 0.18 ? 25 + random() * 45 : 3 + random() * 14;
      const angle = (random() < 0.6 ? 25 + (random() - 0.5) * 50 : random() * 180) * Math.PI / 180;
      const dx = Math.cos(angle) * length / 2, dy = Math.sin(angle) * length / 2;
      const bend = (random() - 0.5) * length * 0.25;
      const opacity = (0.15 + random() * 0.45).toFixed(2);
      paths += '<path d="M' + (centreX - dx).toFixed(2) + ' ' + (centreY - dy).toFixed(2) + 'Q' + (centreX - dy * bend / length * 2).toFixed(2) + ' ' + (centreY + dx * bend / length * 2).toFixed(2) + ' ' + (centreX + dx).toFixed(2) + ' ' + (centreY + dy).toFixed(2) + '" stroke-opacity="' + opacity + '"/>';
    }
    return paths;
  }

  // The glass layers inside the tube: the picture copies sit under the vignette, the tint and scratches over it, and the frame (the picture's rounded corners) is moved under them.
  function crtMakeGlass(tube, vignette, frame) {
    const layer = (tag, blend, before) => {
      const element = document.createElement(tag);
      element.className = 'delve-crt-glass';
      element.style.display = 'none';
      if (tag === 'div') element.style.background = 'transparent';
      if (blend) element.style.mixBlendMode = blend;
      tube.insertBefore(element, before);
      return element;
    };
    const copy = () => document.createElement('canvas');
    // A blurred copy of the picture sits in a holder that cuts it to the picture before the holder's blur spreads it, so a zoomed picture's cropped part does not light the ring.
    const glow = blend => {
      const holder = layer('div', blend, vignette), canvas = document.createElement('canvas');
      holder.style.overflow = 'hidden';
      canvas.className = 'delve-crt-glass';
      holder.append(canvas);
      return { holder, canvas };
    };
    const [diffusion, halo, halo2] = [glow(''), glow(CRT_ADD_BLEND), glow(CRT_ADD_BLEND)];
    const glass = {
      diffusion: diffusion.canvas, halo: halo.canvas, halo2: halo2.canvas, diffusionHolder: diffusion.holder, haloHolder: halo.holder, halo2Holder: halo2.holder,
      tint: layer('div', 'multiply', frame), scratches: layer('div', 'multiply', frame), border: crtMakeBorder(), clip: '',
      dust: layer('canvas', '', frame), dustKey: '', ring: null,
      quarter: copy(), fortyEighth: copy(), scratchKey: -1, diffusionOn: false, halationOn: false,
    };
    tube.prepend(glass.border);
    ['diffusion', 'halo', 'halo2', 'quarter', 'fortyEighth'].forEach(name => { glass[name + 'Ctx'] = glass[name].getContext('2d'); });
    // Dust also dims the picture and casts a shadow on it, as copies of its canvas under the pale layer (see crtApplyBlemishes).
    ['dust'].forEach(name => {
      glass[name + 'Dark'] = layer('canvas', 'multiply', glass[name]);
      glass[name + 'Shadow'] = layer('canvas', 'color-burn', glass[name]);
      glass[name + 'Cast'] = layer('canvas', 'color-burn', glass[name]);
    });
    glass.smudges = crtMakeSmudges(tube, frame);
    return glass;
  }

  // Run with each layout: which layers show, their strength, and the sizes of the copies.
  function crtApplyGlass(width, height) {
    const { glass, canvas } = crt;
    const amount = key => settings[key] / 100;
    const diffusion = amount('crtDiffusion'), halation = amount('crtHalation'), tint = amount('crtTint'), scratches = amount('crtScratches');
    glass.diffusionOn = diffusion > 0;
    glass.halationOn = halation > 0;
    const fit = (element, divisor) => {
      const copyWidth = Math.max(1, Math.round(width / divisor)), copyHeight = Math.max(1, Math.round(height / divisor));
      if (element.width !== copyWidth || element.height !== copyHeight) { element.width = copyWidth; element.height = copyHeight; }
    };
    const copiesOn = glass.diffusionOn || glass.halationOn;
    glass.diffusionHolder.style.display = glass.diffusionOn ? '' : 'none';
    glass.haloHolder.style.display = glass.halo2Holder.style.display = glass.halationOn ? '' : 'none';
    if (copiesOn) {
      fit(glass.quarter, 4); fit(glass.diffusion, 16);
      // The copies are not darkened by the scanlines and mask, so the tube's brightness gain is taken off them.
      const filter = [canvas.style.filter, crt.gain === 1 ? '' : 'brightness(' + (1 / crt.gain).toFixed(3) + ')'].filter(Boolean).join(' ');
      // Each copy is tiny, so it is blurred by about the size of one of its pixels to hide the blocks when it is stretched.
      [[glass.diffusionHolder, glass.diffusion], [glass.haloHolder, glass.halo], [glass.halo2Holder, glass.halo2]].forEach(([holder, element]) => {
        const blur = 'blur(' + (crt.box.clientWidth / element.width * 0.7).toFixed(1) + 'px)';
        holder.style.filter = filter ? filter + ' ' + blur : blur;
        element.style.scale = canvas.style.scale; element.style.translate = canvas.style.translate;
      });
      glass.diffusionHolder.style.opacity = (diffusion * 0.5).toFixed(3);
      if (glass.halationOn) {
        fit(glass.fortyEighth, 48); fit(glass.halo, 16); fit(glass.halo2, 48);
        glass.haloHolder.style.opacity = (halation * 0.2).toFixed(3);
        glass.halo2Holder.style.opacity = (halation * 0.3).toFixed(3);
      }
    }
    glass.tint.style.display = tint > 0 ? '' : 'none';
    if (tint > 0) {
      glass.tint.style.background = CRT_TINTS.find(([key]) => key === settings.crtTintColor)[2];
      glass.tint.style.opacity = tint.toFixed(3);
    }
    glass.scratches.style.display = scratches > 0 ? '' : 'none';
    if (scratches > 0) {
      const count = amount('crtScratchCount');
      if (count !== glass.scratchKey) {
        glass.scratchKey = count;
        glass.scratches.innerHTML = '<svg viewBox="0 0 100 100" preserveAspectRatio="none" width="100%" height="100%" style="position:absolute;left:0;top:0" fill="none" stroke="#9a9a9a" stroke-width="0.5" stroke-linecap="round">' + crtScratchPaths(count).replace(/<path /g, '<path vector-effect="non-scaling-stroke" ') + '</svg>';
      }
      glass.scratches.style.opacity = (scratches * 0.28).toFixed(3);
    }
  }

  // Run with each picture: the picture shrunk in steps, the small copies are the blur; halation squares them to favour the bright parts.
  function crtRenderGlass() {
    const { glass, canvas } = crt;
    if (!glass.diffusionOn && !glass.halationOn) return;
    const step = (context, target, source) => {
      context.globalCompositeOperation = 'copy';
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = 'low';
      context.drawImage(source, 0, 0, target.width, target.height);
    };
    step(glass.quarterCtx, glass.quarter, canvas);
    step(glass.diffusionCtx, glass.diffusion, glass.quarter);
    if (!glass.halationOn) return;
    step(glass.fortyEighthCtx, glass.fortyEighth, glass.diffusion);
    [[glass.haloCtx, glass.halo, glass.diffusion], [glass.halo2Ctx, glass.halo2, glass.fortyEighth]].forEach(([context, target, source]) => {
      step(context, target, source);
      context.globalCompositeOperation = 'multiply';
      context.drawImage(source, 0, 0, target.width, target.height);
      context.globalCompositeOperation = 'source-over';
    });
  }

  // The glass's thickness: a black ring round the picture, the tube's lowest layer. The tube is cut to the ring's outer edge, and the glass and
  // lighting layers (see crtPlaceGlassLayers) reach over the ring too, so the light that falls on the picture falls on it.
  function crtMakeBorder() {
    const border = document.createElementNS(CRT_SVG, 'svg');
    border.style.position = 'absolute';
    border.style.pointerEvents = 'none';
    border.style.display = 'none';
    border.innerHTML = '<path fill="#000" fill-rule="evenodd"/>';
    return border;
  }
  function crtApplyGlassBorder(cssW, cssH, corner, curvature, warp) {
    const { glass, box } = crt, { border } = glass;
    const thickness = settings.crtGlassThickness / 100;
    border.style.display = thickness > 0 ? '' : 'none';
    if (!(thickness > 0)) {
      glass.clip = ''; border.dataset.key = ''; glass.ring = null;
      box.style.overflow = box.style.overflowClipMargin = '';
      crtPlaceGlassLayers();
      return;
    }
    const key = [thickness, cssW, cssH, curvature, warp && warp.gl.L, corner].join();
    if (key !== border.dataset.key) {
      border.dataset.key = key;
      const margin = Math.ceil(thickness * cssW) + 3, totalW = cssW + 2 * margin, totalH = cssH + 2 * margin;
      const grow = thickness * cssW / cssH, overlap = 1.5 / cssH;
      const identity = warp || ((x, y) => [x, y]), toPixels = ([x, y]) => [(x + 0.5) * cssW, (y + 0.5) * cssH];
      const outerPoints = crtGlassOutline(identity, cssW / cssH, corner + grow, CRT_RAMP_POINTS, -grow).map(toPixels);
      const outer = crtClosedPath(outerPoints, margin, margin);
      const inner = crtClosedPath(crtGlassOutline(identity, cssW / cssH, Math.max(0, corner - overlap), CRT_RAMP_POINTS, overlap).map(toPixels), margin, margin);
      // Without the cabinet the tube is cut to the ring's outer edge, so its square corners do not show past the ring.
      glass.clip = "path('" + crtClosedPath(outerPoints, 0, 0) + "')";
      Object.assign(border.style, { left: -margin + 'px', top: -margin + 'px', width: totalW + 'px', height: totalH + 'px' });
      border.setAttribute('viewBox', '0 0 ' + totalW + ' ' + totalH);
      border.firstElementChild.setAttribute('d', outer + inner);
      glass.ring = { margin, totalW, totalH, path: outer + inner, key };
    }
    box.style.overflow = 'clip';
    box.style.overflowClipMargin = glass.ring.margin + 'px';
    crtPlaceGlassLayers();
  }

  // The layers over the picture that also lie over the ring: the glass's tint, scratches and dust, and the room's light and shadows.
  // Each is the picture's size plus the ring's margin on every side, so its own coordinates start at -margin.
  function crtPlaceGlassLayers() {
    const { glass, lighting } = crt, { ring } = glass;
    const place = ring ? { left: -ring.margin + 'px', top: -ring.margin + 'px', width: ring.totalW + 'px', height: ring.totalH + 'px' } : { left: '0px', top: '0px', width: '100%', height: '100%' };
    [glass.tint, glass.scratches, glass.dust, glass.dustDark, glass.dustShadow, glass.dustCast, glass.smudges.canvas, lighting.ambient, lighting.glare, lighting.reflection.element, lighting.scratchShadow, lighting.scratchCast, lighting.shadow]
      .forEach(layer => Object.assign(layer.style, place));
  }

  // With Glass thickness the glass shades the picture's edge: a soft dark shadow whose reach follows the ring's width, scaled by the Vignette.
  function crtVignetteEdgeShadow(cssW, vignette) {
    const thickness = settings.crtGlassThickness / 100;
    if (!(thickness > 0) || !(vignette > 0)) return '';
    const ring = thickness * cssW, strength = Math.min(1, vignette * 2) * Math.min(1, thickness / 0.03);
    return 'inset 0 0 ' + (ring * 5).toFixed(1) + 'px ' + (ring * 1.5).toFixed(1) + 'px rgba(0,0,0,' + (strength * 0.95).toFixed(2) + ')';
  }
  // ---------------------------------------------------------------------------
  // Tube dust: a grey-brown film over the glass and over the black ring Glass thickness makes, drawn once for a size and an amount. Its
  // brightness, dimming and shadows follow the lighting (39-crt-lighting.js); the glass layers it sits in are made in 35-crt-glass.js.
  // ---------------------------------------------------------------------------
  // The pattern is drawn once for the whole glass, the picture and the ring round it, so the ring's dust carries on from the picture's.
  // Seeded, so the same marks come each time.
  const crtSeededRandom = seed => { let state = seed >>> 0; return () => { state = (state * 1664525 + 1013904223) >>> 0; return state / 4294967296; }; };
  const crtBell = random => (random() + random() + random() - 1.5) / 1.5;   // -1 to 1, mostly near 0

  // Run with each layout, after the ring is placed, with the tube's size in device pixels and in css pixels. The old dust stretches while the size is still changing (settling) and until the new one is drawn.
  function crtApplyDust(width, height, cssW, settling) {
    const { glass } = crt, { dust, ring } = glass, amount = settings.crtDust / 100;
    const copies = [glass.dustDark, glass.dustShadow, glass.dustCast, crt.lighting.reflection.mask];
    dust.style.display = amount > 0 ? '' : 'none';
    copies.forEach(copy => { copy.style.display = dust.style.display; });
    if (!(amount > 0)) { glass.dustKey = ''; return; }
    const margin = ring ? Math.round(ring.margin * width / cssW) : 0;
    const drawKey = [width, height, margin, amount].join();
    if (glass.dustKey === drawKey || (settling && glass.dustKey)) return;
    glass.dustKey = drawKey;
    crtDrawInBackground('dust', [width + 2 * margin, height + 2 * margin, amount, margin], image => {
      if (crt.glass !== glass || glass.dustKey !== drawKey) return;
      dust.width = image.width; dust.height = image.height;
      dust.getContext('2d').drawImage(image, 0, 0);
      if (image.close) image.close();
      dust.style.filter = 'blur(0.4px)';
      // Drawn over itself so the thin film still dims and casts a shadow you can see.
      copies.forEach((copy, index) => { copy.width = dust.width; copy.height = dust.height; for (let pass = 0; pass < 2 + index; pass++) copy.getContext('2d').drawImage(dust, 0, 0); });
    });
  }
  // The whole dust film, seeded so the same marks come each time. Runs in a worker where it can (42-crt-background.js).
  function crtDustImage(width, height, amount, inset) {
    const canvas = crtNewCanvas(width, height);
    crtDrawDust(canvas.getContext('2d'), width, height, amount, crtSeededRandom(7919), inset);
    return canvas;
  }
  const crtCurve = (context, x, y, angle, length, bend) => {
    const cos = Math.cos(angle), sin = Math.sin(angle);
    context.beginPath();
    context.moveTo(x, y);
    context.quadraticCurveTo(x + cos * length / 2 - sin * bend, y + sin * length / 2 + cos * bend, x + cos * length, y + sin * length);
    context.stroke();
  };
  // Dust is grey-brown: the film's colour, and a paler one for the specks, fibers and ridges.
  const CRT_DUST_FILM = '172,156,136', CRT_DUST_PALE = '206,190,166';
  // Soft blotchy noise: a few random cells stretched smooth over the canvas, alpha 0 to 1.
  function crtDustNoise(width, height, cellsAcross, cellsDown, random) {
    const cells = crtNewCanvas(cellsAcross, cellsDown);
    const cellContext = cells.getContext('2d'), image = cellContext.createImageData(cellsAcross, cellsDown);
    for (let at = 0; at < image.data.length; at += 4) image.data[at + 3] = 255 * random();
    cellContext.putImageData(image, 0, 0);
    const noise = crtNewCanvas(width, height);
    const noiseContext = noise.getContext('2d');
    noiseContext.imageSmoothingEnabled = true;
    noiseContext.imageSmoothingQuality = 'high';
    noiseContext.drawImage(cells, 0, 0, width, height);
    return noise;
  }
  // A grain of dust: a small lumpy polygon, not a disc.
  function crtDustGrain(context, x, y, radius, random) {
    const corners = 5 + Math.floor(random() * 3), turn = random() * 2 * Math.PI;
    context.beginPath();
    for (let corner = 0; corner < corners; corner++) {
      const angle = turn + corner / corners * 2 * Math.PI, reach = radius * (0.55 + random() * 0.6);
      context[corner ? 'lineTo' : 'moveTo'](x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
    }
    context.fill();
  }
  // The cloth never reaches the rim, so dust cakes there (inset is the ring's width, which the band reaches across): a narrow uneven band
  // with a hard line against the frame, thinning inward in drifts of crumbs, a little heavier along the bottom and in the corners.
  function crtCakeDustAtEdges(context, width, height, amount, random, inset) {
    const unit = height / 720, reach = (18 + 22 * amount) * unit + inset, strength = 0.55 + 0.45 * amount;
    const caked = crtNewCanvas(width, height);
    const cake = caked.getContext('2d');
    const edges = [[0, 0, 1, 0, 1], [width, 0, -1, 0, 1], [0, 0, 0, 1, 0.8], [0, height, 0, -1, 1.3]];
    edges.forEach(([x, y, inX, inY, weight]) => {
      const depth = reach * weight, band = cake.createLinearGradient(x, y, x + inX * depth, y + inY * depth);
      band.addColorStop(0, 'rgba(' + CRT_DUST_FILM + ',' + (0.6 * strength).toFixed(3) + ')');
      band.addColorStop(0.15, 'rgba(' + CRT_DUST_FILM + ',' + (0.3 * strength).toFixed(3) + ')');
      band.addColorStop(0.5, 'rgba(' + CRT_DUST_FILM + ',' + (0.08 * strength).toFixed(3) + ')');
      band.addColorStop(1, 'rgba(' + CRT_DUST_FILM + ',0)');
      cake.fillStyle = band;
      cake.fillRect(inX ? Math.min(x, x + inX * depth) : 0, inY ? Math.min(y, y + inY * depth) : 0, inX ? depth : width, inY ? depth : height);
    });
    // Drifts: clusters of crumbs along the edges, packed tight at the rim and scattering inward.
    const crumb = (x, y) => {
      cake.fillStyle = 'rgba(' + (random() < 0.5 ? CRT_DUST_PALE : CRT_DUST_FILM) + ',' + (0.25 + random() * 0.5 * strength).toFixed(3) + ')';
      crtDustGrain(cake, x, y, (0.4 + random() * random() * 2.2) * unit, random);
    };
    for (let drift = 0, drifts = Math.round((width + height) / (40 * unit) * strength); drift < drifts; drift++) {
      const side = Math.floor(random() * 4), along = random(), spread = (10 + random() * 50) * unit;
      for (let at = 0, crumbs = 20 + random() * 60 * strength; at < crumbs; at++) {
        const shift = along + crtBell(random) * spread / (side < 2 ? height : width), depth = reach * edges[side][4] * random() * random() * random() * 1.4;
        if (side === 0) crumb(depth, shift * height);
        else if (side === 1) crumb(width - depth, shift * height);
        else if (side === 2) crumb(shift * width, depth);
        else crumb(shift * width, height - depth);
      }
    }
    [[0, 0], [width, 0], [0, height], [width, height]].forEach(([cornerX, cornerY]) => {
      for (let at = 0; at < 160 * strength; at++) {
        const angle = random() * Math.PI / 2, distance = reach * 1.6 * random() * random();
        crumb(cornerX + Math.cos(angle) * distance * (cornerX ? -1 : 1), cornerY + Math.sin(angle) * distance * (cornerY ? -1 : 1));
      }
    });
    cake.lineWidth = 1.5 * unit;
    cake.strokeStyle = 'rgba(' + CRT_DUST_PALE + ',' + (0.35 * strength).toFixed(3) + ')';
    cake.strokeRect(unit, unit, width - 2 * unit, height - 2 * unit);
    // Uneven along its length: thick in places, almost gone in others.
    cake.globalCompositeOperation = 'destination-in';
    cake.drawImage(crtDustNoise(width, height, 18, 10, () => 0.25 + 0.75 * random()), 0, 0);
    context.drawImage(caked, 0, 0);
  }
  // Dust, as a film over the whole glass: fine grain and soft mottling, cut through by broad cloth wipes (arcs of bundled strokes with fine streaks),
  // then a few specks and fibers. Its brightness follows the lighting (39-crt-lighting.js).
  function crtDrawDust(context, width, height, amount, random, inset) {
    const unit = height / 720;
    const grain = crtNewCanvas(Math.ceil(width / 2), Math.ceil(height / 2));
    const grainContext = grain.getContext('2d'), image = grainContext.createImageData(grain.width, grain.height);
    for (let at = 0; at < image.data.length; at += 4) {
      [image.data[at], image.data[at + 1], image.data[at + 2]] = CRT_DUST_FILM.split(',');
      image.data[at + 3] = 255 * (0.12 + 0.35 * random() * random());
    }
    grainContext.putImageData(image, 0, 0);
    // A thin even film, mottled thicker and thinner, with the grain on top.
    const mottle = crtDustNoise(width, height, 24, 14, random), film = crtNewCanvas(width, height);
    const filmContext = film.getContext('2d');
    filmContext.fillStyle = 'rgba(' + CRT_DUST_FILM + ',0.22)';
    filmContext.fillRect(0, 0, width, height);
    filmContext.globalCompositeOperation = 'destination-in';
    filmContext.drawImage(mottle, 0, 0);
    context.fillStyle = 'rgba(' + CRT_DUST_FILM + ',0.05)';
    context.fillRect(0, 0, width, height);
    context.drawImage(film, 0, 0);
    context.globalAlpha = 0.5;
    context.imageSmoothingEnabled = true;
    context.drawImage(grain, 0, 0, width, height);
    context.globalAlpha = 1;
    // Someone has wiped most of the film away: each wipe is a bundle of wide arcs about one centre, with fine streaks along it. Most run across the screen, one or two up and down.
    // The cloth pushes film into a ridge at the edge of each bundle, and the corners stay dusty.
    context.globalCompositeOperation = 'destination-out';
    context.lineCap = 'round';
    const ridges = [];
    const acrossWipes = 6 + Math.round(random() * 2);
    for (let wipe = 0, wipes = acrossWipes + 1 + Math.round(random()); wipe < wipes; wipe++) {
      const across = wipe < acrossWipes, radius = (1.5 + random() * 3) * height;
      const theta = (across ? (random() < 0.5 ? -1 : 1) * Math.PI / 2 : random() < 0.5 ? 0 : Math.PI) + (random() - 0.5) * 0.3, sweep = (across ? width : height) * (0.7 + random() * 0.3) / radius;
      const aimX = width * (0.5 + crtBell(random) * (across ? 0.2 : 0.4)), aimY = height * (0.5 + crtBell(random) * (across ? 0.4 : 0.15));
      const centerX = aimX - Math.cos(theta) * radius, centerY = aimY - Math.sin(theta) * radius;
      let offset = 0;
      for (let band = 0, bands = 4 + Math.round(random() * 3); band < bands; band++) {
        const brush = (50 + random() * 110) * unit, reach = sweep * (0.7 + random() * 0.3);
        // Three passes, narrower each time, soften the edges.
        [1, 0.75, 0.5].forEach(share => {
          context.lineWidth = brush * share;
          context.strokeStyle = 'rgba(0,0,0,' + (0.07 + random() * 0.1).toFixed(2) + ')';
          context.beginPath();
          context.arc(centerX, centerY, radius + offset, theta - reach / 2, theta + reach / 2);
          context.stroke();
        });
        offset += brush * 0.6;
      }
      for (let streak = 0; streak < 70; streak++) {
        context.lineWidth = (0.5 + random() * 0.7) * unit;
        context.strokeStyle = 'rgba(0,0,0,' + (0.3 + random() * 0.5).toFixed(2) + ')';
        const start = theta - sweep / 2 + random() * sweep * 0.2;
        context.beginPath();
        context.arc(centerX, centerY, radius + random() * offset, start, start + sweep * (0.5 + random() * 0.5));
        context.stroke();
      }
      ridges.push([centerX, centerY, radius + offset, theta - sweep / 2, theta + sweep / 2]);
    }
    context.globalCompositeOperation = 'source-over';
    ridges.forEach(([centerX, centerY, radius, start, end]) => {
      context.lineWidth = 2.5 * unit;
      context.strokeStyle = 'rgba(' + CRT_DUST_PALE + ',' + (0.1 + random() * 0.08).toFixed(3) + ')';
      context.beginPath();
      context.arc(centerX, centerY, radius, start, end);
      context.stroke();
    });
    crtCakeDustAtEdges(context, width, height, amount, random, inset);
    // Specks: mostly single fine grains, a few larger crumbs.
    for (let speck = 0, count = Math.round(amount * width * height / 1500); speck < count; speck++) {
      context.fillStyle = 'rgba(' + CRT_DUST_PALE + ',' + (0.3 + random() * 0.5).toFixed(2) + ')';
      crtDustGrain(context, random() * width, random() * height, Math.max(0.7, (0.35 + Math.pow(random(), 4) * 2.4) * unit), random);
    }
    context.lineCap = 'round';
    for (let fiber = 0, count = Math.round(amount * 20); fiber < count; fiber++) {
      context.lineWidth = (0.5 + random() * 0.4) * unit;
      context.strokeStyle = 'rgba(' + CRT_DUST_PALE + ',' + (0.25 + random() * 0.35).toFixed(2) + ')';
      const length = (8 + random() * 32) * unit;
      crtCurve(context, random() * width, random() * height, random() * Math.PI, length, (random() - 0.5) * length * 0.9);
    }
    // Even at its dirtiest the middle of the screen stays almost clear.
    context.save();
    context.translate(width / 2, height / 2);
    context.scale(width / height, 1);
    const clear = context.createRadialGradient(0, 0, 0, 0, 0, height * 0.5);
    clear.addColorStop(0, 'rgba(0,0,0,0.97)');
    clear.addColorStop(0.45, 'rgba(0,0,0,0.9)');
    clear.addColorStop(1, 'rgba(0,0,0,0)');
    context.globalCompositeOperation = 'destination-out';
    context.fillStyle = clear;
    context.fillRect(-height, -height, 2 * height, 2 * height);
    context.restore();
  }
  // ---------------------------------------------------------------------------
  // Tube cabinet (from v3's Cabinet page): the sloped plastic bezel around the picture, and the frame glow, the picture's light
  // spilling onto it. It is drawn in a layer beside the tube, and the tube shrinks to leave room for the bezel. The flat face
  // of the bezel is drawn under the tube, and the player is masked to the monitor's outline. The slope is lit from the Lighting
  // group's light direction; the bezel's shadow on the picture is in 39-crt-lighting.js.
  // ---------------------------------------------------------------------------
  const CRT_RAMP_POINTS = 480, CRT_FAN_STEPS = 8, CRT_SLOPE_LIT = 0.08, CRT_SLOPE_DARK = 0.5, CRT_RAMP_SHADE = 0.6, CRT_RAMP_SHADE_BLUR = 0.3;
  const CRT_GLOW_RES = 96, CRT_GLOW_MIRROR_RES = 192, CRT_GLOW_REACH = 0.8, CRT_GLOW_GROW = 1, CRT_GLOW_BAND = 0.55, CRT_GLOW_FADE = 0.18;
  const CRT_SVG = 'http://www.w3.org/2000/svg';

  // Where a point of the flat picture lands on the curved screen: the warp run backwards.
  function crtInvertWarp(warp, targetX, targetY) {
    let x = targetX, y = targetY;
    for (let step = 0; step < 14; step++) {
      const at = warp(x, y), errorX = at[0] - targetX, errorY = at[1] - targetY;
      if (Math.abs(errorX) + Math.abs(errorY) < 1e-8) break;
      const h = 1e-4, atX = warp(x + h, y), atY = warp(x, y + h);
      const a = (atX[0] - at[0]) / h, b = (atY[0] - at[0]) / h, c = (atX[1] - at[1]) / h, d = (atY[1] - at[1]) / h;
      const det = a * d - b * c;
      if (Math.abs(det) < 1e-9) break;
      x -= (d * errorX - b * errorY) / det;
      y -= (-c * errorX + a * errorY) / det;
    }
    return [x, y];
  }

  // The outline of the picture's edge (a rectangle with rounded corners, corner in picture heights; inset moves it in, negative out) as seen on the curved screen.
  function crtGlassOutline(warp, aspect, corner, count, inset = 0) {
    const halfWidth = 0.5 * aspect - inset, halfHeight = 0.5 - inset, radius = Math.min(corner, halfHeight, halfWidth);
    const density = count / (4 * (halfWidth - radius) + 4 * (halfHeight - radius) + 2 * Math.PI * radius);
    const parts = [];
    const line = (x0, y0, x1, y1) => parts.push({ steps: Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * density)), at: t => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t] });
    const arc = (centerX, centerY, start) => {
      if (radius < 1e-6) return;
      parts.push({ arc: true, steps: Math.max(24, Math.ceil(radius * Math.PI / 2 * density)), at: t => [centerX + radius * Math.cos(start + t * Math.PI / 2), centerY + radius * Math.sin(start + t * Math.PI / 2)] });
    };
    line(halfWidth, 0, halfWidth, halfHeight - radius);
    arc(halfWidth - radius, halfHeight - radius, 0);
    line(halfWidth - radius, halfHeight, -(halfWidth - radius), halfHeight);
    arc(-(halfWidth - radius), halfHeight - radius, Math.PI / 2);
    line(-halfWidth, halfHeight - radius, -halfWidth, -(halfHeight - radius));
    arc(-(halfWidth - radius), -(halfHeight - radius), Math.PI);
    line(-(halfWidth - radius), -halfHeight, halfWidth - radius, -halfHeight);
    arc(halfWidth - radius, -(halfHeight - radius), Math.PI * 1.5);
    line(halfWidth, -(halfHeight - radius), halfWidth, 0);
    const points = [];
    points.arcs = [];
    for (const part of parts) {
      if (part.arc) points.arcs.push([points.length, part.steps]);
      for (let step = 0; step < part.steps; step++) {
        const [x, y] = part.at(step / part.steps);
        points.push(crtInvertWarp(warp, x / aspect, y));
      }
    }
    return points;
  }

  // A smooth closed path through the points (Catmull-Rom as Beziers), moved by the offset.
  function crtClosedPath(points, offsetX, offsetY) {
    const count = points.length;
    const X = point => offsetX + point[0], Y = point => offsetY + point[1];
    const fixed = number => number.toFixed(2);
    let path = 'M' + fixed(X(points[0])) + ',' + fixed(Y(points[0]));
    for (let index = 0; index < count; index++) {
      const p0 = points[(index + count - 1) % count], p1 = points[index], p2 = points[(index + 1) % count], p3 = points[(index + 2) % count];
      path += 'C' + fixed(X(p1) + (X(p2) - X(p0)) / 6) + ',' + fixed(Y(p1) + (Y(p2) - Y(p0)) / 6) + ' ' + fixed(X(p2) - (X(p3) - X(p1)) / 6) + ',' + fixed(Y(p2) - (Y(p3) - Y(p1)) / 6) + ' ' + fixed(X(p2)) + ',' + fixed(Y(p2));
    }
    return path + 'Z';
  }

  // A rectangle with round corners as a path.
  function crtRoundedRectangle(x0, y0, x1, y1, corner) {
    if (!(corner >= 0.5)) return 'M' + x0 + ',' + y0 + 'H' + x1 + 'V' + y1 + 'H' + x0 + 'Z';
    const arc = (x, y) => 'A' + corner + ',' + corner + ' 0 0 1 ' + x + ',' + y;
    return 'M' + (x0 + corner) + ',' + y0 + 'H' + (x1 - corner) + arc(x1, y0 + corner) + 'V' + (y1 - corner) + arc(x1 - corner, y1) + 'H' + (x0 + corner) + arc(x0, y1 - corner) + 'V' + (y0 + corner) + arc(x0 + corner, y0) + 'Z';
  }

  // The cabinet layer: the slope drawn as an SVG, and above it the frame glow (a small canvas of the picture, blurred, added to the slope).
  function crtMakeCabinet() {
    const element = document.createElement('div');
    element.className = 'delve-crt-cabinet';
    element.hidden = true;
    // Black under the tube, the shape of the slope's opening, so no gap shows between the glass ring and the slope at the corners.
    const backing = document.createElement('div');
    backing.hidden = true;
    Object.assign(backing.style, { position: 'absolute', pointerEvents: 'none', background: '#000' });
    // The bezel's flat face: the whole monitor in the slope's dark plastic, under the tube and the backing.
    const face = document.createElement('div');
    face.hidden = true;
    Object.assign(face.style, { position: 'absolute', pointerEvents: 'none', background: '#060607' });
    const slope = document.createElementNS(CRT_SVG, 'svg');
    slope.innerHTML = '<defs><clipPath id="delve-crt-slope" clipPathUnits="userSpaceOnUse"><path clip-rule="evenodd"/></clipPath><filter id="delve-crt-slope-blur" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="1"/></filter></defs>'
      + '<path data-part="fill" fill-rule="evenodd" fill="#060607"/>'
      + '<g clip-path="url(#delve-crt-slope)"><path data-part="top"/><path data-part="left"/><path data-part="right"/><path data-part="bottom"/><path data-part="seam" fill="none" stroke="#000" stroke-opacity="0.9" stroke-width="1"/><path data-part="glint" fill="none" stroke="#fff" stroke-opacity="0.09" stroke-width="1"/></g>'
      + '<g clip-path="url(#delve-crt-slope)"><path data-part="shade" fill="none" stroke="#000" stroke-opacity="0.85" filter="url(#delve-crt-slope-blur)"/></g>'
      + '<path data-part="edge" fill="none" stroke="#000" stroke-width="1.5"/>';
    const part = name => slope.querySelector('[data-part="' + name + '"]');
    const fans = [];
    for (let index = 0; index < 4 * CRT_FAN_STEPS; index++) {
      const fan = document.createElementNS(CRT_SVG, 'path');
      part('seam').before(fan);
      fans.push(fan);
    }
    const glow = document.createElement('div');
    glow.className = 'delve-crt-glow';
    glow.style.mixBlendMode = CRT_ADD_BLEND;
    glow.style.overflow = 'hidden';
    const [glowCanvas, mirror, source] = [1, 2, 3].map(() => document.createElement('canvas'));
    [glowCanvas, mirror].forEach(layer => { layer.style.position = 'absolute'; layer.style.left = layer.style.top = '0'; });
    glow.append(glowCanvas, mirror);
    element.append(slope, glow);
    return {
      element, backing, face, slope, glow, glowCanvas, mirror, source, fans, key: '', holePath: '', outerPath: '', depth: 0, totalWidth: 0, totalHeight: 0, glowOn: false, glowAt: 0, glowRect: [0, 0, 1, 1], mirrorRect: [0, 0, 1, 1], pictureWidth: 1, pictureHeight: 1,
      glowCtx: glowCanvas.getContext('2d'), mirrorCtx: mirror.getContext('2d'), sourceCtx: source.getContext('2d'),
      parts: { clip: slope.querySelector('clipPath path'), blur: slope.querySelector('filter feGaussianBlur'), fill: part('fill'), top: part('top'), left: part('left'), right: part('right'), bottom: part('bottom'), seam: part('seam'), glint: part('glint'), shade: part('shade'), edge: part('edge') },
    };
  }

  // Run with each layout. Shows or hides the cabinet and, when its shape changed, redraws the slope; returns nothing.
  function crtApplyCabinet(cssW, cssH, left, top, monitorWidth, fitSpace, heightBound, curvature, warp, wrapX, wrapY) {
    const { cabinet, box, canvas } = crt;
    const half = settings.crtBezel / 200 * monitorWidth;
    if (settings.crtCabinet !== 'on' || !(half >= 1)) {
      cabinet.element.hidden = cabinet.backing.hidden = cabinet.face.hidden = true; cabinet.glowOn = false; cabinet.key = ''; box.style.clipPath = crt.glass.clip;
      crt.wrap.style.removeProperty('clip-path');
      crt.progress.style.left = crt.progress.style.top = '';
      return;
    }
    cabinet.element.hidden = cabinet.backing.hidden = cabinet.face.hidden = false;
    const key = [cssW, cssH, left, top, half, settings.crtFace, settings.crtSlopeThickness, settings.crtSlopeRadius, settings.crtGlassThickness, settings.crtLightAngle, curvature, fitSpace, heightBound, warp && warp.gl.L, wrapX, wrapY].join();
    if (key !== cabinet.key) { cabinet.key = key; crtDrawCabinet(cssW, cssH, left, top, half, fitSpace, heightBound, warp, wrapX, wrapY); }
    box.style.clipPath = crt.glass.clip || cabinet.edgeClip;
    const glowAmount = settings.crtFrameGlow / 100, specular = settings.crtGlowSpecular / 100;
    const picture = canvas.style.filter ? canvas.style.filter + ' ' : '';
    cabinet.glowCanvas.style.filter = picture + 'blur(' + (CRT_GLOW_REACH * half).toFixed(1) + 'px) brightness(1.8)';
    cabinet.glowCanvas.style.opacity = (glowAmount * (1 - 0.6 * specular)).toFixed(3);
    cabinet.mirror.style.display = specular > 0 ? '' : 'none';
    cabinet.mirror.style.filter = picture + 'blur(' + ((0.35 - 0.3 * specular) * half).toFixed(1) + 'px) brightness(1.2)';
    cabinet.mirror.style.opacity = (glowAmount * specular * 0.9).toFixed(3);
    cabinet.glowOn = glowAmount > 0;
    cabinet.glow.hidden = !cabinet.glowOn;
    cabinet.glowAt = 0;
  }

  function crtDrawCabinet(cssW, cssH, left, top, half, fitSpace, heightBound, warp, wrapX, wrapY) {
    const { cabinet, box } = crt;
    const { parts, slope, glow, glowCanvas, mirror, source, fans } = cabinet;
    const face = settings.crtFace / 100, thickness = settings.crtSlopeThickness / 100, radius = settings.crtSlopeRadius / 100;
    // The glass's ring is half under the slope: the slope's inner edge sits half a ring out from the picture.
    const ring = settings.crtGlassThickness / 200 * cssW;
    const margin = Math.ceil(half + ring) + 3, offset = half + margin + ring, totalW = cssW + 2 * offset, totalH = cssH + 2 * offset;
    const frame = { left: left - offset + 'px', top: top - offset + 'px', width: totalW + 'px', height: totalH + 'px' };
    Object.assign(cabinet.element.style, frame);
    Object.assign(cabinet.backing.style, frame);
    Object.assign(cabinet.face.style, frame);
    slope.setAttribute('viewBox', '0 0 ' + totalW + ' ' + totalH);
    slope.setAttribute('width', totalW); slope.setAttribute('height', totalH);
    const aspect = cssW / cssH, identity = (x, y) => [x, y], toPixels = ([x, y]) => [(x + 0.5) * cssW, (y + 0.5) * cssH];
    const edgePoints = crtGlassOutline(warp || identity, aspect, 0, CRT_RAMP_POINTS).map(toPixels);
    const holePoints = ring > 0 ? crtGlassOutline(warp || identity, aspect, 0, CRT_RAMP_POINTS, -ring / cssH).map(toPixels) : edgePoints;
    // The slope's depth beside the picture, and above and below it.
    const depth = (1 - face) * 2 * half, depthVertical = depth * thickness;
    const corner = Math.min(radius * depth, (cssW + 2 * depth) / 2, (cssH + 2 * depthVertical) / 2);
    const round = corner >= 0.5;
    let slopePoints = holePoints;
    if (round) {
      const raw = crtGlassOutline(warp || identity, aspect, corner / cssH, CRT_RAMP_POINTS, -ring / cssH);
      slopePoints = raw.map(toPixels);
      slopePoints.arcs = raw.arcs;
    }
    const x0 = offset - depth - ring, y0 = offset - depthVertical - ring, x1 = offset + cssW + depth + ring, y1 = offset + cssH + depthVertical + ring;
    const outer = crtRoundedRectangle(x0, y0, x1, y1, round ? corner : 0);
    // The monitor's whole outline: the slope and the flat face beyond it. The face is drawn under the tube, and the player is cut to it.
    // The face is as wide on every side; the picture is rounded up to whole pixels and lines, so its width is what is left of the space the monitor fits (the video's height or width).
    const nominalFace = 2 * ring + 2 * half - ring - depth;
    const fitFace = heightBound ? (fitSpace - cssH) / 2 - ring - depthVertical : (fitSpace - cssW) / 2 - ring - depth;
    const flatFace = crtClamp(fitFace, 0, 2 * nominalFace + 4);
    const faceInsetX = ring + depth + flatFace, faceInsetY = ring + depthVertical + flatFace;
    const faceX0 = offset - faceInsetX, faceY0 = offset - faceInsetY, faceX1 = offset + cssW + faceInsetX, faceY1 = offset + cssH + faceInsetY;
    // A pixel larger than the cut, so the smoothed edge of the cut never shows what is behind the face.
    cabinet.face.style.clipPath = "path('" + crtRoundedRectangle(faceX0 - 1, faceY0 - 1, faceX1 + 1, faceY1 + 1, 0) + "')";
    const shiftX = left - offset + wrapX, shiftY = top - offset + wrapY;
    // The progress readout sits at the monitor's top left.
    crt.progress.style.left = faceX0 + shiftX + 8 + 'px'; crt.progress.style.top = faceY0 + shiftY + 8 + 'px';
    crt.wrap.style.clipPath = "path('" + crtRoundedRectangle(faceX0 + shiftX, faceY0 + shiftY, faceX1 + shiftX, faceY1 + shiftY, 0) + "')";
    const inner = crtClosedPath(slopePoints, offset, offset);
    cabinet.edgeClip = "path('" + crtClosedPath(edgePoints, 0, 0) + "')";
    cabinet.holePath = crtClosedPath(holePoints, 0, 0);
    Object.assign(cabinet, { depth, outerPath: outer, totalWidth: totalW, totalHeight: totalH });
    parts.blur.setAttribute('stdDeviation', (CRT_RAMP_SHADE_BLUR * half).toFixed(2));
    cabinet.backing.style.clipPath = "path('" + inner + "')";
    parts.shade.setAttribute('stroke-width', (CRT_RAMP_SHADE * half).toFixed(2));
    parts.shade.setAttribute('d', inner);
    parts.clip.setAttribute('d', outer + inner);
    parts.fill.setAttribute('d', outer + inner);
    parts.edge.setAttribute('d', inner);

    // The slope as lit and shadowed facets: four sides, and a fan of small facets round each rounded corner.
    const centerX = cssW / 2, centerY = cssH / 2;
    const apex = (signX, signY) => {
      let best = slopePoints[0], bestValue = -Infinity;
      for (const point of slopePoints) {
        const value = signX * (point[0] - centerX) / centerX + signY * (point[1] - centerY) / centerY;
        if (value > bestValue) { bestValue = value; best = point; }
      }
      return [offset + best[0], offset + best[1]];
    };
    const quad = (...points) => 'M' + points.map(point => point[0].toFixed(2) + ',' + point[1].toFixed(2)).join('L') + 'Z';
    const lightAngle = settings.crtLightAngle * Math.PI / 180, lightX = -Math.cos(lightAngle), lightY = -Math.sin(lightAngle);   // toward the light
    const shade = (element, facing) => {
      element.setAttribute('fill', facing > 0 ? '#fff' : '#000');
      element.setAttribute('fill-opacity', (facing > 0 ? facing * CRT_SLOPE_LIT : -facing * CRT_SLOPE_DARK).toFixed(3));
    };
    [['top', -lightY], ['left', -lightX], ['right', lightX], ['bottom', lightY]].forEach(([side, facing]) => shade(parts[side], facing));
    let seam = '';
    if (!round) {
      const innerTopLeft = apex(-1, -1), innerTopRight = apex(1, -1), innerBottomRight = apex(1, 1), innerBottomLeft = apex(-1, 1);
      const outerTopLeft = [x0, y0], outerTopRight = [x1, y0], outerBottomRight = [x1, y1], outerBottomLeft = [x0, y1];
      parts.top.setAttribute('d', quad(outerTopLeft, outerTopRight, innerTopRight, innerTopLeft));
      parts.left.setAttribute('d', quad(outerBottomLeft, outerTopLeft, innerTopLeft, innerBottomLeft));
      parts.right.setAttribute('d', quad(outerTopRight, outerBottomRight, innerBottomRight, innerTopRight));
      parts.bottom.setAttribute('d', quad(outerBottomRight, outerBottomLeft, innerBottomLeft, innerBottomRight));
      seam = [[outerTopLeft, innerTopLeft], [outerTopRight, innerTopRight], [outerBottomRight, innerBottomRight], [outerBottomLeft, innerBottomLeft]].map(([from, to]) => 'M' + from[0].toFixed(2) + ',' + from[1].toFixed(2) + 'L' + to[0].toFixed(2) + ',' + to[1].toFixed(2)).join('');
      fans.forEach(fan => fan.setAttribute('d', ''));
    } else {
      const corners = [[x0 + corner, y0 + corner, Math.PI], [x1 - corner, y0 + corner, 1.5 * Math.PI], [x1 - corner, y1 - corner, 0], [x0 + corner, y1 - corner, 0.5 * Math.PI]];
      const arcOf = [2, 3, 0, 1];
      const inside = corners.map((_, index) => {
        const [start, count] = slopePoints.arcs[arcOf[index]];
        return Array.from({ length: CRT_FAN_STEPS + 1 }, (__, step) => {
          const point = slopePoints[(start + Math.round(step / CRT_FAN_STEPS * count)) % slopePoints.length];
          return [offset + point[0], offset + point[1]];
        });
      });
      parts.top.setAttribute('d', quad([x0 + corner, y0], [x1 - corner, y0], inside[1][0], inside[0][CRT_FAN_STEPS]));
      parts.right.setAttribute('d', quad([x1, y0 + corner], [x1, y1 - corner], inside[2][0], inside[1][CRT_FAN_STEPS]));
      parts.bottom.setAttribute('d', quad([x1 - corner, y1], [x0 + corner, y1], inside[3][0], inside[2][CRT_FAN_STEPS]));
      parts.left.setAttribute('d', quad([x0, y1 - corner], [x0, y0 + corner], inside[0][0], inside[3][CRT_FAN_STEPS]));
      for (let index = 0; index < 4; index++) {
        const [arcX, arcY, startAngle] = corners[index];
        for (let step = 0; step < CRT_FAN_STEPS; step++) {
          const fan = fans[index * CRT_FAN_STEPS + step];
          const a0 = startAngle + step / CRT_FAN_STEPS * 0.5 * Math.PI, a1 = startAngle + (step + 1) / CRT_FAN_STEPS * 0.5 * Math.PI, middle = (a0 + a1) / 2;
          fan.setAttribute('d', quad([arcX + corner * Math.cos(a0), arcY + corner * Math.sin(a0)], [arcX + corner * Math.cos(a1), arcY + corner * Math.sin(a1)], inside[index][step + 1], inside[index][step]));
          shade(fan, Math.cos(middle) * lightX + Math.sin(middle) * lightY);
        }
      }
    }
    parts.seam.setAttribute('d', seam);
    parts.glint.setAttribute('d', seam);
    parts.glint.setAttribute('transform', 'translate(1,0)');

    // The glow: kept to the slope, to the middle of each side, and drawn from small canvases.
    Object.assign(glow.style, { width: totalW + 'px', height: totalH + 'px', clipPath: "path(evenodd, '" + outer + inner + "')" });
    const low = (1 - CRT_GLOW_BAND) / 2 * 100, high = 100 - low, fade = CRT_GLOW_FADE * 100;
    const band = direction => 'linear-gradient(' + direction + ', transparent ' + (low - fade).toFixed(1) + '%, #000 ' + (low + fade).toFixed(1) + '%, #000 ' + (high - fade).toFixed(1) + '%, transparent ' + (high + fade).toFixed(1) + '%)';
    glow.style.maskImage = glow.style.webkitMaskImage = band('to right') + ', ' + band('to bottom');
    const glowWidth = CRT_GLOW_RES, glowHeight = Math.max(8, Math.round(CRT_GLOW_RES * totalH / totalW));
    glowCanvas.width = glowWidth; glowCanvas.height = glowHeight;
    Object.assign(glowCanvas.style, { width: totalW + 'px', height: totalH + 'px' });
    const grow = CRT_GLOW_GROW * half;
    cabinet.glowRect = [(offset - grow) / totalW * glowWidth, (offset - grow) / totalH * glowHeight, (cssW + 2 * grow) / totalW * glowWidth, (cssH + 2 * grow) / totalH * glowHeight];
    const mirrorWidth = CRT_GLOW_MIRROR_RES, mirrorHeight = Math.max(8, Math.round(CRT_GLOW_MIRROR_RES * totalH / totalW));
    mirror.width = mirrorWidth; mirror.height = mirrorHeight;
    Object.assign(mirror.style, { width: totalW + 'px', height: totalH + 'px' });
    cabinet.mirrorRect = [offset / totalW * mirrorWidth, offset / totalH * mirrorHeight, cssW / totalW * mirrorWidth, cssH / totalH * mirrorHeight];
    // The picture is mirrored in the glass's outer edge, so each copy lies a ring's width (twice, both sides of the edge) farther out.
    cabinet.mirrorGap = [2 * ring / totalW * mirrorWidth, 2 * ring / totalH * mirrorHeight];
    source.width = CRT_GLOW_RES; source.height = Math.max(8, Math.round(CRT_GLOW_RES * cssH / cssW));
    cabinet.pictureWidth = cssW; cabinet.pictureHeight = cssH;
  }

  // Run with each picture, at the glow update rate: the picture as it is zoomed and shifted, shrunk; the glow and the mirrored copies are made from it.
  function crtRenderGlow(now) {
    const { cabinet, canvas, zoom } = crt;
    if (!cabinet.glowOn || now - cabinet.glowAt < 1000 / settings.crtGlowRate - 4) return;
    cabinet.glowAt = now;
    const { source, sourceCtx, glowCtx, glowCanvas, mirrorCtx, mirror } = cabinet;
    sourceCtx.globalCompositeOperation = 'source-over';
    sourceCtx.clearRect(0, 0, source.width, source.height);
    sourceCtx.imageSmoothingEnabled = true;
    const width = source.width * zoom.scaleX, height = source.height * zoom.scaleY;
    sourceCtx.drawImage(canvas, source.width / 2 + zoom.shiftX / cabinet.pictureWidth * source.width - width / 2, source.height / 2 + zoom.shiftY / cabinet.pictureHeight * source.height - height / 2, width, height);
    glowCtx.clearRect(0, 0, glowCanvas.width, glowCanvas.height);
    glowCtx.imageSmoothingEnabled = true;
    glowCtx.drawImage(source, ...cabinet.glowRect);
    if (mirror.style.display === 'none') return;
    const [mirrorX, mirrorY, mirrorW, mirrorH] = cabinet.mirrorRect, [gapX, gapY] = cabinet.mirrorGap;
    mirrorCtx.clearRect(0, 0, mirror.width, mirror.height);
    mirrorCtx.imageSmoothingEnabled = true;
    for (const stepX of [-1, 0, 1]) {
      for (const stepY of [-1, 0, 1]) {
        if (!stepX && !stepY) continue;
        mirrorCtx.save();
        mirrorCtx.translate(mirrorX + stepX * (mirrorW + gapX) + (stepX ? mirrorW : 0), mirrorY + stepY * (mirrorH + gapY) + (stepY ? mirrorH : 0));
        mirrorCtx.scale(stepX ? -1 : 1, stepY ? -1 : 1);
        mirrorCtx.drawImage(source, 0, 0, mirrorW, mirrorH);
        mirrorCtx.restore();
      }
    }
  }
  // ---------------------------------------------------------------------------
  // Tube bumps: a bump or the up-next card is page markup, so while one shows it is redrawn into the tube's picture from its
  // computed styles (backgrounds, inset rings, text, video) and bends, scans and glows like the show. The page's copy is made
  // transparent (it stays in place, so its link stays clickable).
  // ---------------------------------------------------------------------------
  const CRT_BUMP_SKIP = '.bump-attribution, .tuning-slate-scan';   // the credit is a caption (crtReadCredit); the scan is the site's own static
  const CRT_BUMP_COLOUR = /rgba?\([^)]*\)/g;
  const CRT_BUMP_SHADOW = /(rgba?\([^)]*\))\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+([\d.]+)px(?:\s+([\d.]+)px)?(\s+inset)?/g;

  function crtDrawBump(context, target) {
    const root = crt.wrap.querySelector(CRT_COVER_ELEMENTS);
    context.fillStyle = '#000';
    context.fillRect(0, 0, target.width, target.height);
    crtMeasurePageScale();
    const rect = root && crtUnscaledRect(root.getBoundingClientRect());
    if (!rect || !rect.width || !rect.height) return;
    context.setTransform(target.width / rect.width, 0, 0, target.height / rect.height, 0, 0);
    crtDrawBumpElement(context, root, rect, 1, true);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalAlpha = 1;
  }
  function crtDrawBumpElement(context, element, origin, parentAlpha, isRoot) {
    const style = getComputedStyle(element);
    if (style.display === 'none' || element.matches(CRT_BUMP_SKIP)) return;
    const alpha = parentAlpha * (isRoot ? 1 : Number(style.opacity));
    if (!(alpha > 0)) return;
    const rect = crtUnscaledRect(element.getBoundingClientRect());
    const box = [rect.left - origin.left, rect.top - origin.top, rect.width, rect.height];
    context.globalAlpha = alpha;
    if (style.visibility !== 'hidden') crtDrawBumpBox(context, element, style, box, alpha);
    for (const child of element.childNodes) {
      if (child.nodeType === 1) crtDrawBumpElement(context, child, origin, alpha, false);
      else if (child.nodeType === 3 && style.visibility !== 'hidden') crtDrawBumpText(context, child, style, origin, alpha);
    }
  }
  function crtDrawBumpBox(context, element, style, [x, y, width, height], alpha) {
    context.globalAlpha = alpha;
    context.fillStyle = style.backgroundColor;
    if (style.backgroundColor !== 'rgba(0, 0, 0, 0)') context.fillRect(x, y, width, height);
    const colours = style.backgroundImage.startsWith('linear-gradient') ? style.backgroundImage.match(CRT_BUMP_COLOUR) : null;
    if (colours && colours.length > 1) {
      const horizontal = /to (left|right)|\b(90|270)deg/.test(style.backgroundImage);
      const gradient = horizontal ? context.createLinearGradient(x, 0, x + width, 0) : context.createLinearGradient(0, y, 0, y + height);
      colours.forEach((colour, index) => gradient.addColorStop(index / (colours.length - 1), colour));
      context.fillStyle = gradient;
      context.fillRect(x, y, width, height);
    }
    const rings = [...style.boxShadow.matchAll(CRT_BUMP_SHADOW)].filter(match => match[6] && !Number(match[4]));
    for (const [, colour, , , , spread] of rings.reverse()) {
      const inset = Number(spread) || 0;
      context.fillStyle = colour;
      context.beginPath();
      context.rect(x, y, width, height);
      context.rect(x + inset, y + inset, width - 2 * inset, height - 2 * inset);
      context.fill('evenodd');
    }
    if (element.tagName === 'VIDEO' && element.readyState >= 2 && element.videoWidth) {
      const cover = style.objectFit === 'cover';
      const fit = Math[cover ? 'max' : 'min'](width / element.videoWidth, height / element.videoHeight);
      const drawnWidth = element.videoWidth * fit, drawnHeight = element.videoHeight * fit;
      context.save();
      context.beginPath();
      context.rect(x, y, width, height);
      context.clip();
      context.drawImage(element, x + (width - drawnWidth) / 2, y + (height - drawnHeight) / 2, drawnWidth, drawnHeight);
      context.restore();
    }
  }
  // Each line of the text node as the browser wrapped it, drawn with the element's font, colour and text shadows.
  function crtDrawBumpText(context, node, style, origin, alpha) {
    const text = node.textContent;
    if (!text.trim()) return;
    const transform = style.textTransform === 'uppercase' ? value => value.toUpperCase() : style.textTransform === 'lowercase' ? value => value.toLowerCase() : value => value;
    const range = document.createRange();
    const lines = [];
    for (let index = 0; index < text.length; index++) {
      range.setStart(node, index);
      range.setEnd(node, index + 1);
      const measured = range.getClientRects()[0];
      if (!measured) continue;
      const rect = crtUnscaledRect(measured);
      const line = lines[lines.length - 1];
      if (line && Math.abs(rect.top - line.top) < rect.height / 2) line.text += text[index];
      else lines.push({ text: text[index], left: rect.left, top: rect.top, height: rect.height });
    }
    context.globalAlpha = alpha;
    context.font = [style.fontStyle, style.fontWeight, style.fontSize, style.fontFamily].join(' ');
    context.letterSpacing = style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
    context.textBaseline = 'middle';
    context.textAlign = 'left';
    const shadows = [...style.textShadow.matchAll(CRT_BUMP_SHADOW)].reverse();   // the first shadow is on top
    for (const { text: value, left, top, height } of lines) {
      const x = left - origin.left, y = top - origin.top + height / 2;
      const shown = transform(value.replace(/\s+$/, ''));
      for (const [, colour, offsetX, offsetY] of shadows) {
        context.fillStyle = colour;
        context.fillText(shown, x + Number(offsetX), y + Number(offsetY));
      }
      context.fillStyle = style.color;
      context.fillText(shown, x, y);
    }
  }
  // ---------------------------------------------------------------------------
  // Tube lighting (from v3's Lighting page): the room's light on the screen. Ambient light lifts the blacks; the veiling glare is a
  // pale wash on the glass, strongest toward the light or even all over; the cabinet's bezel casts a shadow on the picture's edge and
  // its flat face one on the slope; the glass scratches cast shadows too. The light direction is the way the light travels (0 degrees
  // right, 90 down), so 45 comes from the top left; it also lights the cabinet's slope. The reflection of a room object is in 40-crt-reflections.js.
  // ---------------------------------------------------------------------------
  const CRT_AMBIENT_SCALE = 0.5, CRT_GLARE_PEAK = 0.5, CRT_GLARE_EDGE = 0.18, CRT_GLARE_HAZE = 0.22, CRT_GLARE_REACH = 0.38;
  // How much each light brings out the dust (at full strength), and how much of it shows in a dark room.
  // How much each light brings out the dust and the abrasions (at full strength).
  const CRT_LIT_AMBIENT = 0.3, CRT_LIT_GLARE = 0.6, CRT_LIT_HAZE = 0.4;
  // A shadow is three blurred copies of an opening's outline: [name, blur, throw (both in slope widths), opacity].
  const CRT_SHADOW_LAYERS = [['a', 0.45, 0.35, 0.75], ['m', 0.15, 0.57, 0.7], ['c', 0.035, 0.17, 0.85]];

  // Three blurred paths in parent, their filters in defs; returns [{ path, filter }] in CRT_SHADOW_LAYERS order.
  function crtAddShadowPaths(parent, defs, prefix, fill) {
    return CRT_SHADOW_LAYERS.map(([name, , , opacity]) => {
      const filter = document.createElementNS(CRT_SVG, 'filter');
      filter.id = prefix + name;
      filter.setAttribute('filterUnits', 'userSpaceOnUse');
      filter.append(document.createElementNS(CRT_SVG, 'feGaussianBlur'));
      defs.append(filter);
      const path = document.createElementNS(CRT_SVG, 'path');
      path.setAttribute('fill', fill);
      path.setAttribute('fill-opacity', opacity);
      path.setAttribute('fill-rule', 'evenodd');
      path.setAttribute('filter', 'url(#' + prefix + name + ')');
      parent.append(path);
      return { path, filter };
    });
  }

  // The lighting layers: ambient under the tint, glare and the scratch shadows under the scratches, and the picture's shadow over the frame.
  function crtMakeLighting(tube, glass, cabinet, frame) {
    const layer = (blend, before) => {
      const element = document.createElement('div');
      element.style.display = 'none';
      element.style.background = 'transparent';
      element.style.mixBlendMode = blend;
      tube.insertBefore(element, before);
      return element;
    };
    const shadow = document.createElementNS(CRT_SVG, 'svg');
    Object.assign(shadow.style, { position: 'absolute', left: '0', top: '0', width: '100%', height: '100%', display: 'none', mixBlendMode: 'color-burn' });
    const shadowDefs = document.createElementNS(CRT_SVG, 'defs');
    shadow.append(shadowDefs);
    const shadowLayers = crtAddShadowPaths(shadow, shadowDefs, 'delve-crt-shadow-', '#999');
    frame.after(shadow);
    // The same on the slope, black, under the slope's own shading and kept to the slope.
    const slopeGroup = document.createElementNS(CRT_SVG, 'g');
    slopeGroup.setAttribute('clip-path', 'url(#delve-crt-slope)');
    const slopeLayers = crtAddShadowPaths(slopeGroup, cabinet.slope.querySelector('defs'), 'delve-crt-slope-shadow-', '#000');
    cabinet.parts.shade.parentNode.before(slopeGroup);
    const glare = layer('screen', glass.scratches);
    glare.append(document.createElement('canvas'));
    return {
      ambient: layer(CRT_ADD_BLEND, glass.tint), glare, reflection: crtMakeReflection(layer('screen', glass.scratches)), scratchShadow: layer('color-burn', glass.scratches), scratchCast: layer('color-burn', glass.scratches),
      shadow, shadowLayers, slopeGroup, slopeLayers, shadowKey: '', scratchKey: -1, glareKey: '',
    };
  }

  // Run with each layout. averageMask is how much light the mask lets through (1 without a mask), as the brightness gain makes up for it.
  function crtApplyLighting(cssW, cssH, pixelScale, averageMask, settling) {
    const { lighting, cabinet } = crt;
    const amount = key => settings[key] / 100;
    const angle = settings.crtLightAngle * Math.PI / 180;

    const ambient = amount('crtAmbient');
    lighting.ambient.style.display = ambient > 0 ? '' : 'none';
    if (ambient > 0) {
      const level = Math.round(255 * ambient * CRT_AMBIENT_SCALE * averageMask);
      lighting.ambient.style.background = 'rgb(' + level + ',' + level + ',' + level + ')';
    }

    const glare = amount('crtGlare'), haze = amount('crtGlareHaze'), size = amount('crtGlareSize');
    // The glare and its mask lie over the glass's ring too, so their coordinates are moved by the ring's margin.
    const shift = crt.glass.ring ? crt.glass.ring.margin : 0;
    const centerX = (0.5 - Math.cos(angle) * CRT_GLARE_REACH) * cssW + shift, centerY = (0.5 - Math.sin(angle) * CRT_GLARE_REACH) * cssH + shift;
    lighting.glare.style.display = glare > 0 || haze > 0 ? '' : 'none';
    if (glare > 0 || haze > 0) {
      const ring = crt.glass.ring;
      crtDrawGlare(ring ? ring.totalW : cssW, ring ? ring.totalH : cssH, pixelScale, centerX, centerY, size * cssW, size * cssH, glare, haze, settling);
    } else {
      lighting.glareKey = '';
      lighting.glare.firstElementChild.width = 0;
    }

    // Dust shows as much as the room is lit and glint most where the glare is.
    const lit = Math.min(1, ambient / 0.3 * CRT_LIT_AMBIENT + glare * CRT_LIT_GLARE + haze * CRT_LIT_HAZE);
    const glareMask = glare > 0 ? 'radial-gradient(ellipse ' + (size * cssW).toFixed(1) + 'px ' + (size * cssH).toFixed(1) + 'px at ' + centerX.toFixed(1) + 'px ' + centerY.toFixed(1) + 'px, #000, rgba(0,0,0,' + (1 - 0.6 * glare).toFixed(2) + '))' : '';
    crtLightBlemishes(cssW, angle, lit, glareMask);
    crtLightSmudges(angle, lit, glareMask);

    crtApplyScratchShadows(cssW, angle);
    crtApplyReflection(cssW, cssH, settling);

    const length = amount('crtShadowLength');
    const shadowOn = length > 0 && !cabinet.element.hidden && !!cabinet.holePath;
    const ring = crt.glass.ring;
    // Like the reflection, the blurred shadows are hidden while a size slider is dragged.
    lighting.shadow.style.display = lighting.slopeGroup.style.display = shadowOn && !settling ? '' : 'none';
    if (!shadowOn) { lighting.shadowKey = ''; return; }
    const key = [cssW, cssH, cabinet.depth, settings.crtShadowSharp, settings.crtLightAngle, settings.crtShadowLength, cabinet.holePath, cabinet.outerPath, ring && ring.key].join();
    if (key === lighting.shadowKey) return;
    lighting.shadowKey = key;
    const { depth } = cabinet;
    const reach = 4 * 0.9 * depth + 1.8 * depth + 8, blurScale = 2 * (1 - amount('crtShadowSharp'));
    // Each shadow is the area outside an opening, moved by the throw and blurred.
    const place = (layers, width, height, opening) => {
      const outline = 'M' + (-2 * reach) + ',' + (-2 * reach) + 'H' + (width + 2 * reach) + 'V' + (height + 2 * reach) + 'H' + (-2 * reach) + 'Z' + opening;
      layers.forEach(({ path, filter }, index) => {
        const [, blur, thrown] = CRT_SHADOW_LAYERS[index];
        filter.firstElementChild.setAttribute('stdDeviation', Math.max(0.3, blur * depth * blurScale).toFixed(2));
        [['x', -reach], ['y', -reach], ['width', width + 2 * reach], ['height', height + 2 * reach]].forEach(([name, value]) => filter.setAttribute(name, value.toFixed(2)));
        path.setAttribute('transform', 'translate(' + (thrown * depth * length * Math.cos(angle)).toFixed(2) + ',' + (thrown * depth * length * Math.sin(angle)).toFixed(2) + ')');
        path.setAttribute('d', outline);
      });
    };
    // The shadow also lies over the glass's ring, so its box starts at the ring and its coordinates at the picture.
    lighting.shadow.setAttribute('viewBox', ring ? [-ring.margin, -ring.margin, ring.totalW, ring.totalH].join(' ') : '0 0 ' + cssW + ' ' + cssH);
    place(lighting.shadowLayers, cssW, cssH, cabinet.holePath);
    place(lighting.slopeLayers, cabinet.totalWidth, cabinet.totalHeight, cabinet.outerPath);
  }

  // The glare's fade spans few levels over many pixels, so it is drawn with up to half a level of noise (dithering) to hide the steps.
  // A layer box of boxW by boxH css pixels; the spot is an ellipse at (centerX, centerY) in it, under an even veil.
  function crtDrawGlare(boxW, boxH, pixelScale, centerX, centerY, radiusX, radiusY, glare, haze, settling) {
    const { lighting } = crt, canvas = lighting.glare.firstElementChild;
    const width = Math.round(boxW * pixelScale), height = Math.round(boxH * pixelScale);
    const key = [width, height, centerX.toFixed(1), centerY.toFixed(1), radiusX.toFixed(1), radiusY.toFixed(1), glare, haze].join();
    if (key === lighting.glareKey || (settling && lighting.glareKey)) return;
    lighting.glareKey = key;
    crtDrawInBackground('glare', [width, height, boxW, boxH, centerX, centerY, radiusX, radiusY, glare, haze], pixels => {
      if (crt.lighting !== lighting || lighting.glareKey !== key) return;
      canvas.width = width; canvas.height = height;
      canvas.getContext('2d').putImageData(new ImageData(pixels, width, height), 0, 0);
    });
  }
  // Runs in a worker where it can (42-crt-background.js).
  function crtGlarePixels(width, height, boxW, boxH, centerX, centerY, radiusX, radiusY, glare, haze, memory) {
    if (!memory.glareDither) memory.glareDither = Float32Array.from({ length: 64 * 64 }, () => Math.random() - 0.5);
    const dither = memory.glareDither, pixels = new Uint8ClampedArray(width * height * 4);
    const peak = glare * CRT_GLARE_PEAK, edge = glare * CRT_GLARE_EDGE, veil = haze * CRT_GLARE_HAZE;
    const scaleX = width / boxW, scaleY = height / boxH;
    for (let y = 0; y < height; y++) {
      const down = ((y + 0.5) / scaleY - centerY) / radiusY, downSquared = down * down, ditherRow = (y & 63) * 64;
      for (let x = 0; x < width; x++) {
        const across = ((x + 0.5) / scaleX - centerX) / radiusX, distance = Math.sqrt(across * across + downSquared);
        const spot = distance >= 1 ? 0 : distance < 0.45 ? peak + (edge - peak) * distance / 0.45 : edge * (1 - distance) / 0.55;
        const pixel = (y * width + x) * 4;
        pixels[pixel] = pixels[pixel + 1] = pixels[pixel + 2] = 255;
        pixels[pixel + 3] = (spot + veil - spot * veil) * 255 + dither[ditherRow + (x & 63)];
      }
    }
    return pixels;
  }

  // The blemishes that follow the light: [layer, saved amount, share showing in a dark room, dimming, scatters light].
  const CRT_LIT_BLEMISHES = [['dust', 'crtDust', 0.35, 0.6, true]];
  function crtLightBlemishes(cssW, angle, lit, glareMask) {
    const { glass } = crt;
    // Like the scratches, the dust casts a close shadow and a soft one thrown by the glass's thickness; with no thickness there is none.
    const thrown = settings.crtGlassThickness / 100 * cssW, near = thrown * 0.2;
    CRT_LIT_BLEMISHES.forEach(([name, key, dark, dim, scatters]) => {
      const strength = 0.4 + 0.6 * settings[key] / 100, pale = glass[name], dimmer = glass[name + 'Dark'];
      pale.style.opacity = (strength * (dark + (1 - dark) * lit)).toFixed(3);
      pale.style.maskImage = pale.style.webkitMaskImage = glareMask;
      // Dust also scatters the light: a halo round every mark that grows with the light on it.
      if (scatters) pale.style.filter = 'blur(0.4px) brightness(' + (0.45 + 0.55 * lit).toFixed(2) + ') drop-shadow(0 0 ' + (1 + 3 * lit).toFixed(1) + 'px rgba(' + CRT_DUST_PALE + ',' + (0.25 + 0.6 * lit).toFixed(2) + '))';
      dimmer.style.filter = 'brightness(0.35)';
      dimmer.style.opacity = (dim * strength).toFixed(3);
      [[glass[name + 'Shadow'], near, 0, 0.8], [glass[name + 'Cast'], thrown, thrown * 0.25, 0.75]].forEach(([caster, distance, blur, opacity]) => {
        caster.style.filter = 'grayscale(1) brightness(0.95)' + (blur ? ' blur(' + blur.toFixed(1) + 'px)' : '');
        caster.style.transform = 'translate(' + (Math.cos(angle) * distance).toFixed(2) + 'px,' + (Math.sin(angle) * distance).toFixed(2) + 'px)';
        if (!(thrown > 0)) caster.style.display = 'none';
        caster.style.opacity = (opacity * strength).toFixed(3);
      });
    });
  }

  // The scratches cast two shadows on the glass's depth: a close one and a soft one thrown by the glass's thickness.
  function crtApplyScratchShadows(cssW, angle) {
    const { lighting, glass } = crt;
    const thickness = settings.crtGlassThickness / 100, scratches = settings.crtScratches / 100;
    const on = scratches > 0 && thickness > 0;
    lighting.scratchShadow.style.display = lighting.scratchCast.style.display = on ? '' : 'none';
    if (!on) return;
    if (lighting.scratchKey !== glass.scratchKey) {
      lighting.scratchKey = glass.scratchKey;
      const grey = glass.scratches.innerHTML.replace('stroke="#9a9a9a"', 'stroke="#999"');
      lighting.scratchShadow.innerHTML = grey;
      lighting.scratchCast.innerHTML = grey.replace('stroke-width="0.5"', 'stroke-width="1.6"');
    }
    const thrown = thickness * cssW, near = thrown * 0.2;
    lighting.scratchShadow.style.transform = 'translate(' + (Math.cos(angle) * near).toFixed(2) + 'px,' + (Math.sin(angle) * near).toFixed(2) + 'px)';
    lighting.scratchShadow.style.opacity = (scratches * 0.8).toFixed(3);
    lighting.scratchCast.style.transform = 'translate(' + (Math.cos(angle) * thrown).toFixed(2) + 'px,' + (Math.sin(angle) * thrown).toFixed(2) + 'px)';
    lighting.scratchCast.style.filter = 'blur(' + (thrown * 0.25).toFixed(1) + 'px)';
    lighting.scratchCast.style.opacity = (scratches * 0.75).toFixed(3);
  }
  // ---------------------------------------------------------------------------
  // Tube reflections (from v3's Lighting page): a pale reflection of a room object in the glass, drawn as a small SVG scene (a window, a lamp,
  // ceiling lights, ...), flipped to the side the light comes from, tilted for foreshortening and blurred by the edge sharpness. Choosing a
  // shape also sets its size and place. The layer follows the screen's curvature through the picture's own warp, as an SVG displacement map,
  // and the dust on the glass (35-crt-glass.js) hides it. The layer lies over the glass's ring too: the scene keeps its place on the picture and the warp goes on past its edge.
  // v3's eleven holiday scenes are not ported.
  // ---------------------------------------------------------------------------
  const CRT_REFLECTION_ID = 'delve-crt-reflection-';
  // Each shape's size and place, as saved (percent): [width, height, foreshortening X, foreshortening Y, horizontal, vertical, sharpness].
  const CRT_REFLECTION_PRESETS = Object.fromEntries([
    ['window', 40, 60, 80, 0, -66, 1, 60], ['lamp', 60, 70, 0, 0, -70, 14, 50], ['ceiling', 155, 120, 0, 0, -34, 0, 65], ['bar', 80, 80, 30, 0, -30, 8, 50],
    ['hotel', 90, 80, 20, 0, -20, 10, 80], ['bigwindow', 46, 75, 80, 0, -45, 1, 60], ['twowindows', 40, 70, 80, 0, -46, 1, 60], ['sunbeams', 65, 75, 40, 0, -50, 5, 40],
    ['fireplace', 90, 90, 20, 0, -30, 10, 60],
  ].map(([shape, width, height, foreshortenX, foreshortenY, x, y, sharp]) => [shape, {
    crtReflectionWidth: width, crtReflectionHeight: height, crtReflectionForeshortenX: foreshortenX, crtReflectionForeshortenY: foreshortenY, crtReflectionX: x, crtReflectionY: y, crtReflectionSharp: sharp,
  }]));
  // Where the scene turns, as a share of its box.
  const CRT_REFLECTION_ORIGIN = { window: '77% 38%', lamp: '79% 33%', ceiling: '66% 20%', bar: '55% 28%', hotel: '60% 34%', bigwindow: '62% 40%', twowindows: '60% 40%', sunbeams: '60% 45%', fireplace: '58% 65%' };
  const CRT_REFLECTION_FLIPS = { ur: [1, 1], ul: [-1, 1], lr: [1, -1], ll: [-1, -1] };

  // Rows of window panes with trees beyond them; the id keeps the two gradients apart from other scenes.
  function crtWindowPanes(id, groups) {
    const panes = [], trees = [];
    for (const { x, cols } of groups) {
      const width = cols === 3 ? 34 : 27;
      for (let column = 0; column < cols; column++) {
        for (const y of [2, 39]) panes.push('<rect x="' + (x + column * (width + 3)) + '" y="' + y + '" width="' + width + '" height="' + (y === 2 ? 34 : 37) + '" fill="url(#' + id + (y === 2 ? 'w' : 'v') + ')"/>');
      }
      const span = cols * width + (cols - 1) * 3;
      trees.push('<ellipse cx="' + (x + span * 0.2) + '" cy="68" rx="' + span * 0.17 + '" ry="9" fill="#1d321d" opacity="0.6"/><ellipse cx="' + (x + span * 0.55) + '" cy="66" rx="' + span * 0.2 + '" ry="11" fill="#1d321d" opacity="0.65"/><ellipse cx="' + (x + span * 0.85) + '" cy="70" rx="' + span * 0.14 + '" ry="7" fill="#16281a" opacity="0.6"/>');
    }
    return crtWindowDefs(id) + '<g transform="translate(6 0) skewX(-5)">' + panes.join('') + trees.join('') + '</g>';
  }
  function crtWindowDefs(id) {
    return `<defs><linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbfdff" stop-opacity="0.98"/><stop offset="1" stop-color="#d6e6fb" stop-opacity="0.85"/></linearGradient><linearGradient id="${id}v" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e4eefc" stop-opacity="0.8"/><stop offset="1" stop-color="#9fb89a" stop-opacity="0.45"/></linearGradient></defs>`;
  }

  // The scenes, drawn in a 160 x 90 box; each takes an id for its gradients.
  const CRT_REFLECTION_SCENES = {
    window: id => {
      const panes = [];
      for (const x of [92, 124]) for (const y of [2, 33]) panes.push(`<rect x="${x}" y="${y}" width="29" height="${y === 2 ? 28 : 31}" fill="url(#${id}${y === 2 ? 'w' : 'v'})"/>`);
      return crtWindowDefs(id) + `<g transform="translate(6 0) skewX(-5)">${panes.join('')}<ellipse cx="108" cy="62" rx="14" ry="9" fill="#1d321d" opacity="0.6"/><ellipse cx="140" cy="60" rx="12" ry="11" fill="#1d321d" opacity="0.65"/><ellipse cx="126" cy="64" rx="9" ry="6" fill="#16281a" opacity="0.6"/></g>`;
    },
    lamp: id => `<defs><radialGradient id="${id}h"><stop offset="0" stop-color="#ffecbe" stop-opacity="0.9"/><stop offset="0.35" stop-color="#ffd08a" stop-opacity="0.3"/><stop offset="1" stop-color="#ffb860" stop-opacity="0"/></radialGradient><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe0a8" stop-opacity="0.35"/><stop offset="1" stop-color="#ffd08a" stop-opacity="0.7"/></linearGradient></defs><circle cx="126" cy="30" r="30" fill="url(#${id}h)"/><polygon points="116,14 136,14 143,34 109,34" fill="url(#${id}s)"/><circle cx="126" cy="30" r="5.5" fill="#fff8e2"/>`,
    ceiling: () => {
      const rows = [];
      [[6, 4.4, 19], [15, 3.6, 17], [23, 3, 15]].forEach(([y, height, width], row) => {
        for (let light = 0; light < 4; light++) rows.push(`<rect x="${58 + light * (width + 4) + row * 2}" y="${y}" width="${width}" height="${height}" fill="#eaf2ff" opacity="${(0.79 - row * 0.12).toFixed(2)}"/>`);
      });
      return `<g transform="skewX(-12) translate(18 0)">${rows.join('')}</g>`;
    },
    bar: id => {
      const pendant = (x, y, radius) => `<line x1="${x}" y1="-4" x2="${x}" y2="${y - radius - 4}" stroke="#2a2118" stroke-width="0.8"/><rect x="${x - 2.2}" y="${y - radius - 4}" width="4.4" height="3" fill="#3a2e22"/><circle cx="${x}" cy="${y}" r="${radius * 3.2}" fill="url(#${id}p)"/><circle cx="${x}" cy="${y}" r="${radius}" fill="#fff4d6"/>`;
      return `<defs><radialGradient id="${id}p"><stop offset="0" stop-color="#ffe2a8" stop-opacity="0.75"/><stop offset="0.4" stop-color="#ffb860" stop-opacity="0.25"/><stop offset="1" stop-color="#ff9a40" stop-opacity="0"/></radialGradient></defs>${pendant(70, 24, 4.2)}${pendant(104, 18, 3.4)}${pendant(138, 26, 4.6)}`;
    },
    hotel: id => {
      const lamp = cx => `<circle cx="${cx}" cy="30" r="26" fill="url(#${id}h)"/><rect x="${cx - 1.6}" y="38" width="3.2" height="14" fill="#2b2118" opacity="0.7"/><ellipse cx="${cx}" cy="53" rx="7" ry="2" fill="#2b2118" opacity="0.7"/><polygon points="${cx - 8},16 ${cx + 8},16 ${cx + 12},38 ${cx - 12},38" fill="url(#${id}s)"/><ellipse cx="${cx}" cy="38" rx="12" ry="2.2" fill="#fff0cc" opacity="0.8"/><circle cx="${cx}" cy="30" r="4" fill="#fff8e2"/>`;
      return `<defs><radialGradient id="${id}h"><stop offset="0" stop-color="#ffe8b8" stop-opacity="0.85"/><stop offset="0.4" stop-color="#ffd08a" stop-opacity="0.28"/><stop offset="1" stop-color="#ffb860" stop-opacity="0"/></radialGradient><linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe6b8" stop-opacity="0.4"/><stop offset="1" stop-color="#ffd08a" stop-opacity="0.8"/></linearGradient></defs>${lamp(46)}${lamp(128)}`;
    },
    bigwindow: id => crtWindowPanes(id, [{ x: 34, cols: 3 }]),
    twowindows: id => crtWindowPanes(id, [{ x: 8, cols: 2 }, { x: 80, cols: 2 }]),
    sunbeams: id => {
      const patches = [];
      for (const x of [34, 74]) for (const y of [6, 46]) patches.push(`<rect x="${x}" y="${y}" width="36" height="36" fill="url(#${id}b)"/>`);
      return `<defs><radialGradient id="${id}w" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffe7b0" stop-opacity="0.32"/><stop offset="1" stop-color="#ffd890" stop-opacity="0"/></radialGradient><linearGradient id="${id}b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3d2" stop-opacity="0.95"/><stop offset="1" stop-color="#ffd58a" stop-opacity="0.5"/></linearGradient></defs><ellipse cx="86" cy="44" rx="78" ry="48" fill="url(#${id}w)"/><g transform="translate(14 0) skewX(-26)">${patches.join('')}</g>`;
    },
    fireplace: id => {
      let seed = 127;
      const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
      const tongue = 'M0,0 C-5,-3 -4,-11 0,-19 C4,-11 5,-3 0,0 Z';
      const flames = [[82, 0.8], [93, 1], [104, 1.1], [115, 0.9], [124, 0.7]].map(([x, size]) => {
        const duration = 0.5 + random() * 0.5;
        const begin = '-' + (random() * duration).toFixed(2) + 's';
        const layer = (scale, fill, opacity) => `<g transform="scale(${scale})"><path d="${tongue}" fill="${fill}" opacity="${opacity}"/></g>`;
        return `<g transform="translate(${x} 70) scale(${size})"><g>${layer(1.1, '#ff4a1a', 0.5)}${layer(0.78, '#ff9a2a', 0.65)}${layer(0.45, '#ffe070', 0.8)}<animateTransform attributeName="transform" type="scale" values="1 1;0.88 1.2;1.1 0.85;0.95 1.12;1 1" dur="${duration.toFixed(2)}s" begin="${begin}" repeatCount="indefinite"/></g></g>`;
      }).join('');
      const embers = Array.from({ length: 8 }, () => {
        const x = 80 + random() * 40;
        const duration = 2.5 + random() * 2.5;
        const begin = '-' + (random() * duration).toFixed(1) + 's';
        return `<circle cx="${x.toFixed(1)}" cy="62" r="${(0.5 + random() * 0.5).toFixed(2)}" fill="#ffb040" opacity="0"><animateTransform attributeName="transform" type="translate" values="0 0;${((random() - 0.5) * 8).toFixed(1)} -${(14 + random() * 8).toFixed(1)}" dur="${duration.toFixed(1)}s" begin="${begin}" repeatCount="indefinite"/><animate attributeName="opacity" values="0;0.9;0.5;0" keyTimes="0;0.1;0.6;1" dur="${duration.toFixed(1)}s" begin="${begin}" repeatCount="indefinite"/></circle>`;
      }).join('');
      const logs = '<rect x="76" y="70" width="48" height="3.4" rx="1.7" fill="#ff7a2a" opacity="0.65"/><rect x="82" y="66.5" width="36" height="3" rx="1.5" fill="#ff9a3a" opacity="0.55"/>';
      return `<defs><clipPath id="${id}c"><rect x="70" y="38" width="60" height="38"/></clipPath><radialGradient id="${id}h"><stop offset="0" stop-color="#ff7a2a" stop-opacity="0.6"/><stop offset="0.5" stop-color="#ff4a1a" stop-opacity="0.22"/><stop offset="1" stop-color="#e03010" stop-opacity="0"/></radialGradient><filter id="${id}f" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1"/></filter></defs><ellipse cx="100" cy="60" rx="54" ry="36" fill="url(#${id}h)" opacity="0.4"><animate attributeName="opacity" values="0.34;0.46;0.3;0.42;0.36;0.46;0.34" dur="1.1s" repeatCount="indefinite"/></ellipse><ellipse cx="100" cy="82" rx="56" ry="7" fill="url(#${id}h)" opacity="0.55"><animate attributeName="opacity" values="0.5;0.62;0.46;0.58;0.5" dur="0.9s" repeatCount="indefinite"/></ellipse><g clip-path="url(#${id}c)"><ellipse cx="100" cy="68" rx="34" ry="24" fill="url(#${id}h)"/><g filter="url(#${id}f)">${logs}${flames}</g>${embers}</g><rect x="64" y="34" width="72" height="1.2" fill="#ffb060" opacity="0.16"/>`;
    },
  };

  // The warp map for a curvature, shape and deflection; runs in a worker where it can (42-crt-background.js).
  function crtWarpMap(curvature, aspect, deflection, cssW, cssH, margin) {
    return crtDisplacementMap(crtSphereWarp(curvature, aspect, deflection), cssW, cssH, margin);
  }
  // For each point of the screen, how far the flat picture point shown there lies from it, as a small 24-bit BMP (red: sideways, green: down; 128 is
  // no shift) that the displacement filter reads. Built by hand: reading a canvas back is blocked by some browsers. scale is the shift the full range stands for.
  // The map covers the picture and margin more on every side (the glass's ring), where the warp goes on past the picture's edge.
  function crtDisplacementMap(warp, cssW, cssH, margin) {
    const mapW = cssW + 2 * margin, mapH = cssH + 2 * margin;
    const columns = Math.max(2, Math.ceil(mapW / 4)), rows = Math.max(2, Math.ceil(mapH / 4));
    const shifts = new Float32Array(columns * rows * 2);
    let largest = 1;
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const x = ((column + 0.5) / columns - 0.5) * mapW / cssW, y = ((row + 0.5) / rows - 0.5) * mapH / cssH;
        const [flatX, flatY] = warp(x, y);
        const at = (row * columns + column) * 2;
        shifts[at] = crtClamp((flatX - x) * cssW, -0.35 * cssW, 0.35 * cssW);
        shifts[at + 1] = crtClamp((flatY - y) * cssH, -0.35 * cssH, 0.35 * cssH);
        largest = Math.max(largest, Math.abs(shifts[at]), Math.abs(shifts[at + 1]));
      }
    }
    const scale = 2 * largest;
    const stride = (columns * 3 + 3) & ~3, size = 54 + stride * rows;
    const bytes = new Uint8Array(size), view = new DataView(bytes.buffer);
    bytes[0] = 0x42; bytes[1] = 0x4d;
    view.setUint32(2, size, true); view.setUint32(10, 54, true); view.setUint32(14, 40, true);
    view.setInt32(18, columns, true); view.setInt32(22, rows, true); view.setUint16(26, 1, true); view.setUint16(28, 24, true);
    const level = shift => Math.round(crtClamp(255 * (shift / scale + 0.5), 0, 255));
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const at = 54 + (rows - 1 - row) * stride + column * 3, shift = (row * columns + column) * 2;
        bytes[at] = 128; bytes[at + 1] = level(shifts[shift + 1]); bytes[at + 2] = level(shifts[shift]);
      }
    }
    let binary = '';
    for (let from = 0; from < size; from += 8192) binary += String.fromCharCode.apply(null, bytes.subarray(from, from + 8192));
    return { url: 'data:image/bmp;base64,' + btoa(binary), scale };
  }

  // The reflection's layer: the scene turns in its box (object), and the box slides and flips (patch). The warp and blur are on the content;
  // the mask over it is a black copy of the dust, which is not warped or blurred, so the reflection is cut out wherever there is dust.
  function crtMakeReflection(element) {
    const box = () => {
      const part = document.createElement('div');
      Object.assign(part.style, { position: 'absolute', left: '0', top: '0', width: '100%', height: '100%', background: 'transparent' });
      return part;
    };
    const content = box(), patch = box(), object = box();
    patch.append(object);
    content.append(patch);
    const mask = document.createElement('canvas');
    mask.style.filter = 'brightness(0)';
    element.append(content, mask);
    const svg = document.createElementNS(CRT_SVG, 'svg');
    svg.setAttribute('width', '0'); svg.setAttribute('height', '0'); svg.style.position = 'absolute';
    const filter = document.createElementNS(CRT_SVG, 'filter');
    filter.id = CRT_REFLECTION_ID + 'warp';
    ['x', 'y'].forEach(name => filter.setAttribute(name, '0'));
    ['width', 'height'].forEach(name => filter.setAttribute(name, '1'));
    filter.setAttribute('color-interpolation-filters', 'sRGB');
    const map = document.createElementNS(CRT_SVG, 'feImage');
    map.setAttribute('preserveAspectRatio', 'none'); map.setAttribute('result', 'map');
    const displace = document.createElementNS(CRT_SVG, 'feDisplacementMap');
    displace.setAttribute('in', 'SourceGraphic'); displace.setAttribute('in2', 'map'); displace.setAttribute('xChannelSelector', 'R'); displace.setAttribute('yChannelSelector', 'G');
    filter.append(map, displace);
    svg.append(filter);
    element.append(svg);
    return { element, content, mask, patch, object, map, displace, filter, shape: '', warpKey: '' };
  }

  // Run with each layout.
  function crtApplyReflection(cssW, cssH, settling) {
    const reflection = crt.lighting.reflection;
    const { element, content, mask, patch, object } = reflection;
    const amount = key => settings[key] / 100;
    const strength = amount('crtReflection');
    // Hidden while a size slider is dragged (settling): the warped, blurred layer is slow to repaint each time its box changes.
    element.style.display = strength > 0 && !settling ? '' : 'none';
    if (!(strength > 0) || settling) return;
    element.style.opacity = (strength * 0.6).toFixed(3);
    const shape = settings.crtReflectionShape;
    if (shape !== reflection.shape) {
      reflection.shape = shape;
      object.innerHTML = '<svg viewBox="0 0 160 90" preserveAspectRatio="xMaxYMin meet" width="100%" height="100%" style="position:absolute;left:0;top:0;overflow:visible">' + CRT_REFLECTION_SCENES[shape](CRT_REFLECTION_ID + shape) + '</svg>';
    }
    let [flipX, flipY] = CRT_REFLECTION_FLIPS[settings.crtReflectionFrom] || [1, 1];
    if (settings.crtReflectionFrom === 'light') {
      const angle = settings.crtLightAngle * Math.PI / 180;
      flipX = -Math.cos(angle) >= 0 ? 1 : -1;
      flipY = -Math.sin(angle) > 0 ? -1 : 1;
    }
    object.style.transformOrigin = CRT_REFLECTION_ORIGIN[shape];
    object.style.transform = 'perspective(700px) rotateY(' + (amount('crtReflectionForeshortenX') * 60).toFixed(1) + 'deg) rotateX(' + (amount('crtReflectionForeshortenY') * 60).toFixed(1)
      + 'deg) scale(' + amount('crtReflectionWidth').toFixed(3) + ', ' + amount('crtReflectionHeight').toFixed(3) + ')';
    patch.style.transform = 'translate(' + (flipX * settings.crtReflectionX).toFixed(1) + '%, ' + (flipY * settings.crtReflectionY).toFixed(1) + '%) scale(' + flipX + ', ' + flipY + ')';
    const warp = crt.warp;
    // The layer is the picture plus the ring's margin; the scene's boxes and the filter's area are the picture's, widened by the margin.
    const ring = crt.glass.ring, margin = ring ? ring.margin : 0;
    Object.assign(content.style, ring ? { left: margin + 'px', top: margin + 'px', width: cssW + 'px', height: cssH + 'px' } : { left: '0px', top: '0px', width: '100%', height: '100%' });
    const warpKey = warp ? [cssW, cssH, margin, warp.gl.R, warp.gl.L].join() : '';
    if (warp && warpKey !== reflection.warpKey) {
      crtDrawInBackground('warp', [crtLook().curvature, cssW / cssH, Number(settings.crtDeflection), cssW, cssH, margin], ({ url, scale }) => {
        if (crt.lighting.reflection !== reflection || reflection.warpKey !== warpKey) return;
        const { map, displace, filter } = reflection;
        map.setAttribute('href', url);
        [['x', -margin], ['y', -margin], ['width', cssW + 2 * margin], ['height', cssH + 2 * margin]].forEach(([name, value]) => map.setAttribute(name, value));
        [['x', -margin / cssW], ['y', -margin / cssH], ['width', 1 + 2 * margin / cssW], ['height', 1 + 2 * margin / cssH]].forEach(([name, value]) => filter.setAttribute(name, value));
        displace.setAttribute('scale', scale.toFixed(2));
      });
    }
    reflection.warpKey = warpKey;
    mask.style.opacity = (0.4 + 0.6 * amount('crtDust')).toFixed(3);
    content.style.filter = (warp ? 'url(#' + CRT_REFLECTION_ID + 'warp) ' : '') + 'blur(' + (cssW * 0.024 * (1 - amount('crtReflectionSharp'))).toFixed(1) + 'px)';
  }
  // ---------------------------------------------------------------------------
  // Tube smudges: an oily film on the glass (a faint uneven haze) kept as a height map.
  // The film is invisible in a dark room; the room's light makes it shine, most under the directional glare, and its thicker
  // patches catch the light on the side facing the Light direction. The map is drawn once for a size at full Smudges, and relit when the light turns;
  // the Smudges amount only scales it, through the canvas opacity.
  // ---------------------------------------------------------------------------
  const CRT_SMUDGE_SHEEN = [232, 236, 242];   // a cool pale grey: oil gives back the room's light, not its own colour

  // A screen-blended canvas over the glass, above the dust.
  function crtMakeSmudges(tube, before) {
    const canvas = document.createElement('canvas');
    canvas.className = 'delve-crt-glass';
    canvas.style.display = 'none';
    canvas.style.mixBlendMode = 'screen';
    tube.insertBefore(canvas, before);
    return { canvas, width: 0, height: 0, inset: 0, drawKey: '', lightKey: '' };
  }

  // Seeded lattice noise: a value from 0 to 1 at each whole point, smoothed between them.
  const crtSmudgeHash = (x, y, seed) => {
    let hash = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(seed, 1442695041) | 0;
    hash = Math.imul(hash ^ (hash >>> 13), 1274126177);
    return ((hash ^ (hash >>> 16)) >>> 0) / 4294967296;
  };
  function crtSmudgeNoise(x, y, seed) {
    const left = Math.floor(x), top = Math.floor(y), fx = x - left, fy = y - top;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const upper = crtSmudgeHash(left, top, seed) + (crtSmudgeHash(left + 1, top, seed) - crtSmudgeHash(left, top, seed)) * sx;
    const lower = crtSmudgeHash(left, top + 1, seed) + (crtSmudgeHash(left + 1, top + 1, seed) - crtSmudgeHash(left, top + 1, seed)) * sx;
    return upper + (lower - upper) * sy;
  }

  // Run with each layout, after the dust, with the same sizes. Notes the film's size; crtLightSmudges has it drawn and lit.
  function crtApplySmudges(width, height, cssW, settling) {
    const { glass } = crt, smudges = glass.smudges, amount = settings.crtSmudges / 100;
    smudges.canvas.style.display = amount > 0 ? '' : 'none';
    if (!(amount > 0)) { smudges.drawKey = ''; crtBackground.memory.smudgeFilm = null; return; }
    const margin = glass.ring ? Math.round(glass.ring.margin * width / cssW) : 0;
    const drawKey = [width, height, margin].join();
    if (smudges.drawKey === drawKey || (settling && smudges.drawKey)) return;
    smudges.drawKey = drawKey;
    smudges.lightKey = '';
    smudges.width = width + 2 * margin; smudges.height = height + 2 * margin; smudges.inset = margin;
  }

  // The film's thickness at each pixel at full Smudges, about 0 to 1.
  function crtSmudgeFilm(width, height, inset) {
    const film = new Float32Array(width * height), unit = (height - 2 * inset) / 720;
    crtSmudgeHaze(film, width, height, unit);
    return film;
  }

  // Two hazes, the second with its own pattern and smaller blotches, blended by a mask of broad patches.
  const CRT_SMUDGE_FULL = 0.12, crtSmudgeThickness = amount => 0.04 + 0.08 * amount;   // haze strength at full Smudges, and at an amount
  const CRT_SMUDGE_HAZES = [{ seed: 11, size: 1 }, { seed: 21, size: 0.55 }], CRT_SMUDGE_MASK = { seed: 31, size: 2.5 };
  const crtSmudgeBlotch = (x, y, scale, { seed, size }) => {
    const at = scale / size, blotch = crtSmudgeNoise(x * at, y * at, seed) * 0.7 + crtSmudgeNoise(x * at * 3.1, y * at * 3.1, seed + 1) * 0.3;
    return blotch * blotch;
  };
  // A faint uneven haze, thicker toward the edges and the bottom. It is soft, so it is worked out every few pixels and smoothed between.
  function crtSmudgeHaze(film, width, height, unit) {
    const scale = 1 / (110 * unit), strength = CRT_SMUDGE_FULL, step = 4;
    const columns = Math.ceil(width / step) + 1, rows = Math.ceil(height / step) + 1, coarse = new Float32Array(columns * rows);
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const x = column * step, y = row * step, across = Math.abs(x / width - 0.5) * 2, down = y / height;
        const [first, second] = CRT_SMUDGE_HAZES.map(haze => crtSmudgeBlotch(x, y, scale, haze));
        const share = crtClamp((crtSmudgeNoise(x * scale / CRT_SMUDGE_MASK.size, y * scale / CRT_SMUDGE_MASK.size, CRT_SMUDGE_MASK.seed) - 0.35) / 0.3, 0, 1);
        const blotch = first + (second - first) * share * share * (3 - 2 * share);
        coarse[row * columns + column] = strength * blotch * (0.5 + 0.5 * across * across + 0.6 * down * down);
      }
    }
    for (let y = 0; y < height; y++) {
      const row = Math.floor(y / step), fy = y / step - row, upper = row * columns, lower = upper + columns;
      for (let x = 0; x < width; x++) {
        const column = Math.floor(x / step), fx = x / step - column;
        const top = coarse[upper + column] + (coarse[upper + column + 1] - coarse[upper + column]) * fx;
        const bottom = coarse[lower + column] + (coarse[lower + column + 1] - coarse[lower + column]) * fx;
        film[y * width + x] += top + (bottom - top) * fy;
      }
    }
  }

  // Run from the lighting with each layout: the film's own sheen plus the slopes that face the light, as bright as the room is lit.
  // lit and glareMask are the dust's (crtApplyLighting).
  function crtLightSmudges(angle, lit, glareMask) {
    const smudges = crt.glass.smudges, { canvas, width, height, inset } = smudges;
    if (!smudges.drawKey) return;
    const lightKey = smudges.drawKey + ',' + settings.crtLightAngle;
    if (lightKey !== smudges.lightKey) {
      smudges.lightKey = lightKey;
      crtDrawInBackground('smudges', [width, height, inset, angle], pixels => {
        if (crt.glass.smudges !== smudges || smudges.lightKey !== lightKey) return;
        canvas.width = width; canvas.height = height;
        canvas.getContext('2d').putImageData(new ImageData(pixels, width, height), 0, 0);
        canvas.style.filter = 'blur(0.35px)';
      });
    }
    // Oil does not glow: almost nothing shows in a dark room.
    const amount = settings.crtSmudges / 100, strength = (0.5 + 0.5 * amount) * crtSmudgeThickness(amount) / CRT_SMUDGE_FULL;
    canvas.style.opacity = (strength * (0.06 + 0.94 * lit)).toFixed(3);
    canvas.style.maskImage = canvas.style.webkitMaskImage = glareMask;
  }

  // The film (kept in memory for its size) lit from angle: its own sheen plus the slopes that face the light. Runs in a worker where it can.
  function crtSmudgePixels(width, height, inset, angle, memory) {
    const filmKey = [width, height, inset].join();
    if (memory.smudgeKey !== filmKey || !memory.smudgeFilm) { memory.smudgeKey = filmKey; memory.smudgeFilm = crtSmudgeFilm(width, height, inset); }
    return crtSmudgeSheen(memory.smudgeFilm, width, height, angle);
  }
  function crtSmudgeSheen(film, width, height, angle) {
    const pixels = new Uint8ClampedArray(width * height * 4);
    // Light travels along (towardX, towardY): a slope rising that way faces the light.
    const towardX = Math.cos(angle), towardY = Math.sin(angle);
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const at = y * width + x, thickness = film[at];
        if (thickness < 0.004) continue;
        const facing = (film[at + 1] - film[at - 1]) * towardX + (film[at + width] - film[at - width]) * towardY;
        const shine = crtClamp(thickness * 0.9 + Math.max(0, facing) * 1.6, 0, 1);
        const pixel = at * 4;
        [pixels[pixel], pixels[pixel + 1], pixels[pixel + 2]] = CRT_SMUDGE_SHEEN;
        pixels[pixel + 3] = 255 * shine;
      }
    }
    return pixels;
  }
  // ---------------------------------------------------------------------------
  // Tube background drawing: the size-bound layers that are slow to draw (the dust, the smudges' sheen, the glare and the reflection's
  // warp map) are drawn in Web Workers, one per layer, so a size change (theater, fullscreen) does not stall the video. Until a layer's
  // new drawing comes back, its old one stretches to the new size. Without workers (the page's security policy) they are drawn on the page.
  // ---------------------------------------------------------------------------
  const crtBackground = { workers: {}, urls: [], broken: false, busy: {}, waiting: {}, memory: {} };

  // A canvas on the page, or an offscreen one in a worker.
  function crtNewCanvas(width, height) {
    if (typeof document === 'undefined') return new OffscreenCanvas(width, height);
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    return canvas;
  }

  // Runs on the page or in a worker. memory keeps what a later job of the same kind can reuse.
  function crtBackgroundJob(kind, args, memory) {
    if (kind === 'dust') return crtDustImage(...args);
    if (kind === 'smudges') return crtSmudgePixels(...args, memory);
    if (kind === 'glare') return crtGlarePixels(...args, memory);
    return crtWarpMap(...args);
  }

  // Asks for a layer's drawing; done(result) runs with it when it is ready. One job per kind is in flight at a time;
  // while it runs, only the latest request waits. done checks that the drawing is still the one wanted.
  function crtDrawInBackground(kind, args, done) {
    const worker = crtBackgroundWorker(kind);
    if (!worker) { done(crtBackgroundJob(kind, args, crtBackground.memory)); return; }
    const request = { args, done };
    if (crtBackground.busy[kind]) crtBackground.waiting[kind] = request;
    else crtBackgroundSend(kind, request);
  }
  function crtBackgroundSend(kind, request) {
    crtBackground.busy[kind] = request;
    try { crtBackground.workers[kind].postMessage({ kind, args: request.args }); } catch (error) { crtBackgroundFailed(); }
  }
  function crtBackgroundMessage(event) {
    const { kind, result } = event.data, finished = crtBackground.busy[kind], next = crtBackground.waiting[kind];
    crtBackground.busy[kind] = crtBackground.waiting[kind] = null;
    if (next) crtBackgroundSend(kind, next);
    if (finished && crt) finished.done(result);
  }

  // The worker's source is made from this script's own functions, so it cannot drift from the page's drawing.
  function crtBackgroundSource() {
    const constants = { CRT_VIEW_DISTANCE, CRT_DUST_FILM, CRT_DUST_PALE, CRT_SMUDGE_FULL, CRT_SMUDGE_HAZES, CRT_SMUDGE_MASK, CRT_SMUDGE_SHEEN, CRT_GLARE_PEAK, CRT_GLARE_EDGE, CRT_GLARE_HAZE };
    const arrows = { crtClamp, crtSeededRandom, crtBell, crtCurve, crtSmudgeHash, crtSmudgeBlotch };
    return [
      ...Object.entries(constants).map(([name, value]) => 'const ' + name + ' = ' + JSON.stringify(value)),
      ...Object.entries(arrows).map(([name, arrow]) => 'const ' + name + ' = ' + arrow),
      crtNewCanvas, crtBackgroundJob, crtSphereWarp, crtDisplacementMap, crtWarpMap,
      crtDustNoise, crtDustGrain, crtCakeDustAtEdges, crtDrawDust, crtDustImage,
      crtSmudgeNoise, crtSmudgeHaze, crtSmudgeFilm, crtSmudgeSheen, crtSmudgePixels, crtGlarePixels,
      crtBackgroundWorkerMain, 'crtBackgroundWorkerMain()',
    ].join(';\n');
  }
  function crtBackgroundWorkerMain() {
    const memory = {};
    self.onmessage = event => {
      const { kind, args } = event.data, transfer = [];
      let result = crtBackgroundJob(kind, args, memory);
      if (typeof OffscreenCanvas !== 'undefined' && result instanceof OffscreenCanvas) result = result.transferToImageBitmap();
      if (typeof ImageBitmap !== 'undefined' && result instanceof ImageBitmap) transfer.push(result);
      if (result instanceof Uint8ClampedArray) transfer.push(result.buffer);
      self.postMessage({ kind, result }, transfer);
    };
  }

  // The dust is drawn with canvas paths, so its worker needs an offscreen 2D canvas.
  function crtBackgroundWorker(kind) {
    if (crtBackground.broken || typeof Worker === 'undefined') return null;
    if (kind === 'dust' && !crtBackground.offscreen) {
      try { crtBackground.offscreen = typeof OffscreenCanvas !== 'undefined' && !!new OffscreenCanvas(1, 1).getContext('2d') ? 'yes' : 'no'; } catch (error) { crtBackground.offscreen = 'no'; }
    }
    if (kind === 'dust' && crtBackground.offscreen !== 'yes') return null;
    if (!crtBackground.workers[kind]) {
      try {
        const url = URL.createObjectURL(new Blob([crtBackgroundSource()], { type: 'text/javascript' }));
        const worker = new Worker(url);
        worker.onmessage = crtBackgroundMessage;
        worker.onerror = event => { event.preventDefault(); crtBackgroundFailed(); };
        crtBackground.workers[kind] = worker;
        crtBackground.urls.push(url);
      } catch (error) { crtBackground.broken = true; return null; }
    }
    return crtBackground.workers[kind];
  }
  // A worker that cannot start or fails: what it had is drawn on the page instead, and so is everything after.
  function crtBackgroundFailed() {
    if (crtBackground.broken) return;
    const lost = Object.keys(crtBackground.busy).map(kind => [kind, crtBackground.waiting[kind] || crtBackground.busy[kind]]).filter(([, request]) => request);
    crtBackgroundStop();
    crtBackground.broken = true;
    if (crt) lost.forEach(([kind, { args, done }]) => done(crtBackgroundJob(kind, args, crtBackground.memory)));
  }
  // Tube turned off: the workers and what they were doing are dropped.
  function crtBackgroundStop() {
    Object.values(crtBackground.workers).forEach(worker => worker.terminate());
    crtBackground.urls.forEach(url => URL.revokeObjectURL(url));
    Object.assign(crtBackground, { workers: {}, urls: [], busy: {}, waiting: {}, memory: {} });
  }
  // ---------------------------------------------------------------------------
  // Theater mode. Watch and channel mode: the video fills the window with nothing else on the page. Not saved; stays on when
  // the channel changes; ends when the watch view is left or the feature is switched off.
  // ---------------------------------------------------------------------------
  const THEATER_CSS = `
html[data-delve-theater] { overflow: hidden !important; background: #000 !important; }
html[data-delve-theater] .app--watch .stage--watch { position: fixed !important; inset: 0 !important; z-index: 9000 !important; width: auto !important; height: auto !important; max-height: none !important; margin: 0 !important; padding: 0 !important; background: #000; transition: none !important; }
html[data-delve-theater] .app--watch .stage--watch .stage-video-col { position: relative; height: 100%; padding: 0 !important; box-shadow: none !important; }
html[data-delve-theater] .app--watch .stage--watch .stage-video-wrap { height: 100%; padding-top: 0 !important; }
html[data-delve-theater] .app--watch .stage--watch .stage-keys { display: block !important; height: auto !important; max-height: none !important; position: absolute; left: 0; right: 0; bottom: 0; z-index: 20; background: rgba(0, 0, 0, .6) !important; transition: transform .3s; }
html[data-delve-theater] .app--watch .stage--watch :is(.stage-player-header, .stage-player-info, .stage-visit-channel) { display: none !important; }
html[data-delve-theater] .app--watch .stage--watch .stage-keys :is(button, .cc-panel) { background: #000 !important; color: #ccc !important; border-color: #555 !important; box-shadow: none !important; }
html[data-delve-theater] .app--watch .stage--watch .stage-keys :is(.popup-toggle-btn--on, [aria-pressed="true"], [aria-expanded="true"]) { color: #fff !important; border-color: #fff !important; }
html[data-delve-theater-idle] .app--watch .stage--watch, html[data-delve-theater-idle] .app--watch .stage--watch * { cursor: none !important; }
html[data-delve-theater-idle] .app--watch .stage--watch .stage-keys { transform: translateY(100%); }
`;
  const PICTURE_CSS = `
html[data-delve-picture] video { filter: var(--delve-picture-filter); translate: var(--delve-picture-align); scale: calc(var(--delve-picture-scale-x) * var(--delve-picture-crop-scale, 1)) calc(var(--delve-picture-scale-y) * var(--delve-picture-crop-scale, 1)); clip-path: var(--delve-picture-crop-clip, none); }
html[data-delve-picture] :is(.app--watch .stage--watch, .app--guide .stage--guide) :is(.stage-video-wrap, .stage-pic) { overflow: hidden; }
.delve-picture-panel[hidden] { display: none; }
/* Panel, heading and button come from the site's CRT/ZZZ popups (cc-panel); only the slider sizing is ours. */
.delve-picture-ctl .delve-picture-panel { width: 240px; max-width: calc(100vw - 40px); left: auto; right: 0; transform: none; }
@media (max-width: 480px) { :root .delve-picture-ctl .delve-picture-panel { position: fixed; left: 50%; right: auto; top: 50%; bottom: auto; transform: translate(-50%, -50%); max-height: calc(100vh - 40px); overflow-y: auto; } }
.delve-picture-panel .cc-panel-head { display: flex; justify-content: space-between; text-align: left; }
.delve-picture-panel .delve-seg { gap: 4px; margin-bottom: 8px; }
:root .delve-picture-panel .delve-seg button { padding-left: 2px; padding-right: 2px; letter-spacing: 0; }
:root .delve-picture-panel .delve-slider.player-volume-slider { display: block; flex: none; width: 100%; max-width: none; margin: 0 0 4px; box-sizing: border-box; }
`;
  let picturePanel = null;
  function syncPicturePanel() {
    if (!picturePanel) return;
    PICTURE_SLIDERS.forEach(([key, , range]) => {
      const slider = picturePanel.querySelector('input[data-picture="' + key + '"]');
      slider.value = settings[key];
      slider.style.setProperty('--volume-pct', (settings[key] - range.min) / (range.max - range.min) * 100 + '%');
      const sign = range.min < 0 && settings[key] > 0 ? '+' : '';
      picturePanel.querySelector('[data-picture-value="' + key + '"]').textContent = sign + settings[key] + '%';
    });
    picturePanel.querySelectorAll('[data-picture-choice]').forEach(button => {
      const on = settings[button.dataset.pictureChoice] === button.dataset.pictureKey;
      button.setAttribute('aria-pressed', String(on));
      button.classList.toggle('popup-toggle-btn--on', on);
    });
  }
  function buildPicturePanel() {
    picturePanel = document.createElement('div');
    picturePanel.className = 'cc-panel delve-picture-panel';
    picturePanel.hidden = true;
    PICTURE_SLIDERS.forEach(([key, name, range]) => {
      const label = document.createElement('label');
      label.className = 'cc-panel-head';
      const value = document.createElement('span');
      value.dataset.pictureValue = key;
      const slider = document.createElement('input');
      slider.type = 'range'; slider.className = 'player-volume-slider delve-slider'; slider.dataset.picture = key;
      slider.min = range.min; slider.max = range.max; slider.step = range.step;
      slider.addEventListener('input', () => setSettings({ [key]: Number(slider.value) }));
      label.append(name, value);
      picturePanel.append(label, slider);
    });
    [['pictureCrop', 'Crop', PICTURE_CROPS], ['pictureCropFit', 'Crop fit', PICTURE_CROP_FITS]].forEach(([setting, name, choices]) => {
      const head = document.createElement('div');
      head.className = 'cc-panel-head';
      head.append(name);
      const row = document.createElement('div');
      row.className = 'delve-seg';
      choices.forEach(([key, text]) => {
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'popup-toggle-btn'; button.textContent = text;
        button.dataset.pictureChoice = setting; button.dataset.pictureKey = key;
        button.addEventListener('click', () => setSettings({ [setting]: key }));
        row.append(button);
      });
      picturePanel.append(head, row);
    });
    syncPicturePanel();
  }
  // Right-aligned panels slide right just enough to stay inside the stage, which clips them.
  function keepPanelInWindow(panel) {
    panel.style.translate = '';
    panel.style.maxHeight = '';
    panel.style.overflowY = '';
    if (getComputedStyle(panel).position === 'fixed') return;
    const stage = panel.closest('.stage--watch');
    const leftLimit = Math.max(0, stage ? stage.getBoundingClientRect().left : 0) + 8;
    const rect = panel.getBoundingClientRect();
    const overflowLeft = leftLimit - rect.left;
    if (overflowLeft > 0) panel.style.translate = overflowLeft + 'px 0';
    const topLimit = (stage ? stage.getBoundingClientRect().top : 0) + 8;
    if (rect.top < topLimit) {
      panel.style.maxHeight = rect.height - (topLimit - rect.top) + 'px';
      panel.style.overflowY = 'auto';
      panel.scrollTop = 0;
    }
  }
  function setPicturePanelOpen(open) {
    if (!picturePanel) return;
    picturePanel.hidden = !open;
    if (open) keepPanelInWindow(picturePanel);
    picturePanel.parentElement.classList.toggle('subtitle-ctl--open', open);
    picturePanel.parentElement.querySelector('#delve-picture').setAttribute('aria-expanded', open);
  }
  document.addEventListener('mousedown', e => {
    if (picturePanel && !picturePanel.hidden && !e.target.closest('.delve-picture-ctl')) setPicturePanelOpen(false);
  }, true);
  const pictureWatchedVideos = new WeakSet();
  function ensurePicture() {
    const video = settings.pictureOn && document.querySelector('video');
    if (video && !pictureWatchedVideos.has(video)) {
      pictureWatchedVideos.add(video);
      ['loadedmetadata', 'resize'].forEach(type => video.addEventListener(type, updatePictureCrop));
      new ResizeObserver(updatePictureCrop).observe(video);
    }
    const stage = document.querySelector('.app--watch .stage--watch');
    const bar = stage && stage.querySelector('.stage-volume-bar');
    if (!settings.pictureOn || !stage || !bar) {
      if (settings.pictureOn && stage) warnMissing('.stage-volume-bar', 'Picture tweaks');
      setPicturePanelOpen(false);
      document.querySelector('.delve-picture-ctl')?.remove();
      return;
    }
    let ctl = document.querySelector('.delve-picture-ctl');
    if (!ctl) {
      ctl = document.createElement('span');
      ctl.className = 'subtitle-ctl keys-more-item delve-picture-ctl';
      const button = document.createElement('button');
      button.id = 'delve-picture'; button.type = 'button'; button.className = 'popup-toggle-btn';;
      setKeyIcon(button, 'picture', 'Picture', 'Picture tweaks: brightness, contrast, saturation, dim, zoom, alignment and crop');
      button.setAttribute('aria-expanded', 'false');
      if (!picturePanel) buildPicturePanel();
      button.addEventListener('click', () => setPicturePanelOpen(picturePanel.hidden));
      ctl.append(button, picturePanel);
    }
    placePictureKey(bar, ctl);
  }

  // ---------------------------------------------------------------------------
  // Cable box channel banner: an Xfinity-style band across the bottom of the window for Banner Time when the box opens
  // and on each channel change. Program details come from the site's own (hidden) now-playing info; during the site's ad breaks
  // it shows the next program, whose description is looked up on data.spelunkr.tv, as the icons are for either.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableBanner(schedule, keyLines, favorites, seriesTitles, screenTimes) {
    const MESSAGE_MS = 5000;
    const REFRESH_MS = 250;   // the clock ticks, late program info fills in, and the tape is watched for
    const BANNER_CSS = `
.delve-cablebox-banner {
  --u: var(--cb-u);
  position: fixed; left: var(--cb-left); right: var(--cb-right); bottom: var(--cb-bottom); z-index: 2147483646; visibility: visible !important;
  background: var(--cb-bar);   /* no hairline of video between the parts */
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.25 var(--cb-font);
  text-align: left;
}
.delve-cablebox-banner[hidden] { display: none; }
.delve-cablebox-banner-top {
  display: flex; align-items: center; gap: calc(var(--u) * 1.3); box-sizing: border-box; min-height: calc(var(--u) * 7.7);
  padding: 0 var(--cb-text-left); background: linear-gradient(var(--cb-info-light), var(--cb-info-dark));
}
.delve-cablebox-banner-title { flex: 1; min-width: 0; color: var(--cb-highlight); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-banner-channel { flex: none; }
.delve-cablebox-banner-heart { width: 0.75em; height: 0.75em; margin-left: 0.3em; }
.delve-cablebox-banner-clock { flex: none; padding-left: calc(var(--u) * 1.3); border-left: calc(var(--u) * 0.3) solid var(--cb-text); line-height: 1.1; }
.delve-cablebox-banner-body { padding: calc(var(--u) * 0.4) var(--cb-text-left) 0; }
.delve-cablebox-banner-slot-line { display: flex; align-items: center; justify-content: space-between; min-height: 1.25em; white-space: nowrap; }
.delve-cablebox-banner-icons { flex: none; }
.delve-cablebox-banner-desc {
  margin-top: calc(var(--u) * 1.4); line-height: 1.2; min-height: 2.4em;
  display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden;
}
.delve-cablebox-banner-keys { padding: calc(var(--u) * 1.8) var(--cb-text-left) calc(var(--u) * 2.6); font-size: var(--cb-size-hint); }
.delve-cablebox-banner-expanded .delve-cablebox-banner-title { white-space: normal; overflow: visible; }
.delve-cablebox-banner-expanded .delve-cablebox-banner-desc { display: block; overflow: visible; }
.delve-cablebox-banner-expanded .delve-cablebox-banner-top { padding-block: calc(var(--u) * 1.6); }
`;

    let banner = null, keysText, titleText, channelText, clockText, slotText, icons, descText;
    function ensureBanner() {
      if (banner || !document.body) return banner;
      const style = document.createElement('style');
      style.textContent = BANNER_CSS;
      root.appendChild(style);
      const line = className => { const node = document.createElement('div'); node.className = className; return node; };
      const top = line('delve-cablebox-banner-top');
      titleText = document.createElement('span');
      titleText.className = 'delve-cablebox-banner-title';
      channelText = document.createElement('span');
      channelText.className = 'delve-cablebox-banner-channel';
      clockText = document.createElement('span');
      clockText.className = 'delve-cablebox-banner-clock';
      top.append(titleText, channelText, clockText);
      slotText = document.createElement('span');
      slotText.className = 'delve-cablebox-banner-slot';
      icons = createCableProgramIcons('delve-cablebox-banner-icons');
      const slotLine = line('delve-cablebox-banner-slot-line');
      slotLine.append(slotText, icons.element);
      descText = line('delve-cablebox-banner-desc');
      banner = line('delve-cablebox-banner');
      banner.hidden = true;
      const body = line('delve-cablebox-banner-body');
      body.append(slotLine, descText);
      keysText = line('delve-cablebox-banner-keys');
      banner.append(top, body, keysText);
      document.body.appendChild(banner);
      return banner;
    }

    const clockTime = cableClockTime;
    const textOf = (scope, selector) => {
      const node = scope.querySelector(selector);
      return node ? node.textContent.trim() : '';
    };
    // The site's "3:05 PM" or "15:05", on the day of `after` or the next.
    function siteTime(text, after) {
      const match = /^(\d{1,2}):(\d{2})\s*([AP]M)?$/i.exec(text);
      if (!match) return null;
      let hours = Number(match[1]) % (match[3] ? 12 : 24);
      if (match[3] && match[3].toUpperCase() === 'PM') hours += 12;
      const time = new Date(after);
      time.setHours(hours, Number(match[2]), 0, 0);
      if (time < after) time.setDate(time.getDate() + 1);
      return time;
    }

    // The site's now-playing info, once it shows the channel the banner is for.
    function siteProgram(channel) {
      const shownNumber = textOf(document, '.stage-player-header .player-channel-num').replace(/\D/g, '');
      const info = document.querySelector('.stage-player-info');
      if (!info || info.classList.contains('stage-player-info--break') || Number(shownNumber) !== channel.dial) return null;
      const title = textOf(info, '.player-info-title');
      if (!title) return null;
      const year = (textOf(info, '.film-credits').match(/\b(1[89]\d\d|20\d\d)\b/) || [])[1] || '';
      const now = new Date();
      const elapsed = cableClockSeconds(textOf(info, '.vcr-elapsed'));
      const remaining = cableClockSeconds(textOf(info, '.vcr-remaining'));
      const start = elapsed === null ? null : new Date(now - elapsed * 1000);
      const end = siteTime(textOf(info, '.player-upcoming-time'), now) || (remaining === null ? null : new Date(+now + remaining * 1000));
      const slot = start && end ? cableTimeSlot(start, end) : '';
      const details = schedule.programDetails(channel, title);
      const series = seriesTitles.shown(channel, title);
      return { title: series.title, lead: series.lead, year, slot, description: textOf(info, '.player-info-desc'), details };
    }

    // During an ad break: the site's first UP NEXT program, with its details once looked up.
    function siteNextProgram(channel) {
      const shownNumber = textOf(document, '.stage-player-header .player-channel-num').replace(/\D/g, '');
      const info = document.querySelector('.stage-player-info.stage-player-info--break');
      if (!info || Number(shownNumber) !== channel.dial) return null;
      const next = info.querySelector('.player-upcoming-item');
      const title = next ? textOf(next, '.player-upcoming-title') : '';
      if (!title) return null;
      const start = siteTime(textOf(next, '.player-upcoming-time'), new Date());
      const details = schedule.programDetails(channel, title);
      const series = seriesTitles.shown(channel, title);
      return {
        title: 'Up Next: ' + series.title, lead: series.lead, year: details ? details.year : '',
        slot: start ? 'Starts at ' + clockTime(start) : '', description: details ? details.description : '', details,
      };
    }

    const showKeyHint = action => keysText.replaceChildren(...keyLines.drawHint([action, ['banner'], 'middle']));
    let shownChannel = null, hideTimer = 0, refreshTimer = 0;
    // Banner Time counts from when the tape plays; after a channel change, the new channel's tape.
    let waitingForTape = false, waitingForNewTape = false, srcAtShow = null;
    function tapePlaying() {
      const wrap = document.querySelector('.stage-video-wrap');
      const video = document.querySelector('.stage-video');
      if (!wrap || !video) return false;
      if (wrap.classList.contains('switching') || video.getAttribute('src') !== srcAtShow) waitingForNewTape = false;
      return !waitingForNewTape && !wrap.classList.contains('switching') && !video.paused && video.readyState >= 3;
    }
    function tick() {
      fill();
      if (waitingForTape && tapePlaying()) {
        waitingForTape = false;
        const showMs = screenTimes.bannerMs();
        if (showMs !== Infinity) hideTimer = setTimeout(hide, showMs);
      }
    }
    function fill() {
      const number = cableChannelNumber(shownChannel);
      channelText.textContent = number + ' ' + shownChannel.name;
      if (favorites.has(shownChannel.id)) channelText.append(cableHeartMark('delve-cablebox-banner-heart'));
      clockText.textContent = cableTimeNow();
      const program = siteProgram(shownChannel) || siteNextProgram(shownChannel);
      titleText.textContent = program ? program.title : '';
      slotText.textContent = program ? program.slot : '';
      icons.show(program && program.details);
      descText.textContent = program ? cableYearAndDescription(program.lead, program.year, program.description) : '';
    }
    function hide() {
      clearTimeout(hideTimer);
      clearInterval(refreshTimer);
      shownChannel = null;
      if (banner) banner.hidden = true;
    }
    // Stays until the next key: INFO again hides it, a channel change shows the normal banner.
    function expand() {
      clearTimeout(hideTimer);
      waitingForTape = false;
      banner.classList.add('delve-cablebox-banner-expanded');
      showKeyHint('Close Banner');
    }
    function show(channel, channelChanged) {
      if (!ensureBanner()) return;
      shownChannel = channel;
      fill();
      banner.classList.remove('delve-cablebox-banner-expanded');
      showKeyHint('Expand Banner');
      banner.hidden = false;
      clearTimeout(hideTimer);
      clearInterval(refreshTimer);
      const video = document.querySelector('.stage-video');
      srcAtShow = video && video.getAttribute('src');
      waitingForTape = true;
      waitingForNewTape = !!channelChanged;
      tick();
      refreshTimer = setInterval(tick, REFRESH_MS);
    }
    // INFO: banner hidden shows it, banner showing expands it, expanded hides it.
    function info(channel) {
      if (!banner || banner.hidden || !shownChannel) show(channel);
      else if (!banner.classList.contains('delve-cablebox-banner-expanded')) expand();
      else hide();
    }
    // A channel number being typed, or one with no channel.
    function showInput(number, message) {
      if (!ensureBanner()) return;
      hide();
      banner.classList.remove('delve-cablebox-banner-expanded');
      channelText.textContent = number;
      titleText.textContent = message;
      clockText.textContent = cableTimeNow();
      slotText.textContent = descText.textContent = '';
      icons.show(null);
      keysText.textContent = '\u00A0';   // keeps the line's height
      banner.hidden = false;
    }
    function showMessage(channel, message) {
      showInput(cableChannelNumber(channel) + ' ' + channel.name, message);
      hideTimer = setTimeout(hide, MESSAGE_MS);
    }
    return { show, info, hide, showInput, showMessage };
  }

  // ---------------------------------------------------------------------------
  // Cable box schedule: the next 24 hours of every channel from the site's scheduling functions (94-cablebox-site-listings.js),
  // or when those can't be used, read from its /schedule grid in an unseen frame (every program's card is opened: a marathon's
  // card lists its programs). Also program details from data.spelunkr.tv.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableSchedule(getJSON, subtitlesPath) {
    const DATA_BASE = 'https://data.spelunkr.tv/';
    const marksFor = createCableProgramMarks(getJSON, DATA_BASE, subtitlesPath);
    const tapeHeight = createCableTapeHeights(getJSON);
    const isOffline = createCableArchiveIssues(getJSON, DATA_BASE, () => listeners.forEach(listener => listener()));
    const OFFLINE_TEXT = 'This tape\'s server at the Internet Archive is currently offline.';   // the site's words
    const definitionOf = height => (height > 0 ? cableDefinitions().find(({ fromLines }) => height >= fromLines).name : '');
    const SCHEDULE_URL = '/schedule?delve-schedule';   // the marker keeps Delve out of the frame
    const HOUR_MS = 3600 * 1000, AHEAD_MS = 24 * HOUR_MS;
    const STALE_MS = 30 * 60 * 1000;
    const SITE_BEFORE_MS = 6 * 3600 * 1000, SITE_AFTER_MS = 3 * 3600 * 1000;   // around the 24 hours, so marathons on the edges come whole
    const MAX_LATER_PRESSES = 60;
    const WAIT_MS = 20000, POLL_MS = 8;
    const MAX_MISSING_CARDS = 3;

    const MOVIE_CELLS_ON = false;   // off until movies can be told apart more reliably
    // The site has no program types: a movie is a long program outside a series, on a film channel or with a director.
    const FILM_CHANNEL_MOVIE_MINUTES = 40, OTHER_MOVIE_MINUTES = 60;
    function isMovie(channel, item, detail) {
      if (item.show || detail.season || detail.episode) return false;
      const minutes = ((item.outS || item.duration) - (item.inS || 0)) / 60;
      if (channel.family === 'film') return minutes >= FILM_CHANNEL_MOVIE_MINUTES;
      return !!detail.director && minutes >= OTHER_MOVIE_MINUTES;
    }

    // Screens waiting for details; each is told once for all the programs found together.
    const waitingByProgram = new Map(), toTell = new Set();
    function tellWaiting(key) {
      if (!toTell.size) setTimeout(() => {
        const listeners = [...toTell];
        toTell.clear();
        listeners.forEach(listener => listener());
      }, 0);
      (waitingByProgram.get(key) || []).forEach(listener => toTell.add(listener));
      waitingByProgram.delete(key);
    }

    // { item, year, description, director, stars, mature, offTv, isNew, subtitled, definition, movie } from the channel's data.spelunkr.tv details, or null until found.
    // definition is a cableDefinitions() name or '' (unknown), and null while archive.org is asked.
    const detailsByProgram = new Map(), foundByProgram = new Map(), versionFiles = new Map();
    let warnedDetails = false;
    function versionFile(path) {
      if (!versionFiles.has(path)) versionFiles.set(path, getJSON(DATA_BASE + path).catch(err => { versionFiles.delete(path); throw err; }));
      return versionFiles.get(path);
    }
    const versionData = version => Promise.all([versionFile(version.manifest), versionFile(version.details)]);
    // The line-up in effect first, then the newest.
    function versionsToSearch(channel) {
      const now = Date.now();
      const notYetInEffect = version => (version.effectiveAtMs <= now ? 0 : 1);
      return (channel.versions || []).filter(version => version && version.manifest && version.details)
        .sort((a, b) => notYetInEffect(a) - notYetInEffect(b) || b.v - a.v);
    }
    function warnNoDetails() {
      if (!warnedDetails) console.warn('[delve] data.spelunkr.tv program details not loaded; Cable box program descriptions unavailable');
      warnedDetails = true;
    }
    function tellWhenFound(key, onFound) {
      if (onFound) waitingByProgram.set(key, (waitingByProgram.get(key) || new Set()).add(onFound));
    }
    function programDetails(channel, title, onFound) {
      const key = channel.id + '\n' + title;
      const known = withOfflineText(detailsByProgram.get(key));
      if (known && known.definition !== null) return known;
      tellWhenFound(key, onFound);
      if (detailsByProgram.has(key)) return known;
      detailsByProgram.set(key, null);
      (async () => {
        for (const version of versionsToSearch(channel)) {
          const [[manifest, details], marksOf] = await Promise.all([versionData(version), marksFor(version)]);
          const index = (manifest.items || []).findIndex(item => item.title === title);
          if (index === -1) continue;
          const item = manifest.items[index], detail = (details.items || [])[index] || {};
          const year = item.year || detail.year;
          const height = tapeHeight(item);
          const program = {
            item,
            year: year ? String(year) : '',
            description: typeof detail.description === 'string' ? detail.description : '',
            director: typeof detail.director === 'string' ? detail.director : '',
            imdbId: /^tt\d+$/.test(detail.imdbId) ? detail.imdbId : '',
            stars: Array.isArray(detail.stars) ? detail.stars.filter(star => typeof star === 'string') : [],
            mature: item.mature === true, offTv: item.offAir === true, ...marksOf(item), definition: height instanceof Promise ? null : definitionOf(height),
            movie: isMovie(channel, item, detail),
          };
          detailsByProgram.set(key, program);
          tellWaiting(key);
          program.definition = definitionOf(await height);
          tellWaiting(key);
          return;
        }
      })().catch(warnNoDetails);
      return null;
    }
    function withOfflineText(details) {
      if (!details || !isOffline(details.item)) return details;
      return { ...details, description: [OFFLINE_TEXT, details.description].filter(Boolean).join(' ') };
    }
    // What `findIn` gives for the first of the channel's line-ups that has the title, or null until found.
    function lookUp(kind, channel, title, onFound, findIn) {
      const key = kind + '\n' + channel.id + '\n' + title;
      if (foundByProgram.get(key)) return foundByProgram.get(key);
      tellWhenFound(key, onFound);
      if (foundByProgram.has(key)) return null;
      foundByProgram.set(key, null);
      (async () => {
        for (const version of versionsToSearch(channel)) {
          const found = await findIn(version);
          if (!found) continue;
          foundByProgram.set(key, found);
          tellWaiting(key);
          return;
        }
      })().catch(warnNoDetails);
      return null;
    }
    // 'offline', 'mature' or '': for the guides' colors, without the details' requests to archive.org.
    function programNotice(channel, title, onFound) {
      const item = lookUp('notice', channel, title, onFound, async version => ((await versionFile(version.manifest)).items || []).find(candidate => candidate.title === title));
      return !item ? '' : isOffline(item) ? 'offline' : item.mature === true ? 'mature' : '';
    }
    // { series, episode, number, episodes } of a program, or null until found.
    const seriesByVersion = new Map();
    function programSeries(channel, title, onFound) {
      return lookUp('series', channel, title, onFound, async version => {
        const [manifest, details] = await versionData(version);
        if (!seriesByVersion.has(version.manifest)) {
          seriesByVersion.set(version.manifest, cableSeriesByTitle(manifest.items || [], details.items || [], {
            channelSeries: cableChannelSeries(channel.id),
            isRewind: item => channel.family === 'rewind' || item.offAir === true,   // what the site labels REWIND
            isMovie: (item, detail) => channel.family !== 'film' && isMovie(channel, item, detail),   // the film channels' split titles are hosted shows
          }));
        }
        return seriesByVersion.get(version.manifest).get(title);
      });
    }
    const isMovieTitle = (channel, title, onFound) => MOVIE_CELLS_ON && (programDetails(channel, title, onFound) || { movie: false }).movie;

    // Minutes after midnight of "4:43 PM", or null.
    function clockMinutes(text) {
      const match = /(\d{1,2}):(\d{2})\s*([AP]M)/i.exec(text || '');
      return match && (Number(match[1]) % 12 + (match[3].toUpperCase() === 'PM' ? 12 : 0)) * 60 + Number(match[2]);
    }
    // The times (ms) a clock reads "4:43 PM" on the days around `near`, nearest first; two on the night the clocks go back.
    function clockTimes(text, near) {
      const minutes = clockMinutes(text);
      if (minutes === null) return [];
      return [-1, 0, 1].flatMap(days => {
        const time = new Date(near);
        time.setDate(time.getDate() + days);
        time.setHours(0, minutes, 0, 0);
        const hourLater = new Date(+time + HOUR_MS);
        return hourLater.getHours() === time.getHours() ? [+time, +hourLater] : [+time];
      }).sort((a, b) => Math.abs(a - near) - Math.abs(b - near));
    }
    const clockNear = (text, near) => clockTimes(text, near)[0] ?? null;
    // Like clockNear, but of an hour that comes twice, the one after `previous`.
    function clockAfter(text, previous) {
      const times = clockTimes(text, previous);
      return times.find(time => minuteOf(time) > minuteOf(previous) && time - times[0] <= HOUR_MS) ?? times[0] ?? null;
    }
    // The grid's scale from its time ticks: { firstTick, msPerPercent }.
    function gridScale(ticks, near) {
      const lefts = ticks.map(tick => parseFloat(tick.style.left)), minutes = ticks.map(tick => clockMinutes(tick.textContent));
      const steps = ticks.slice(1).map((tick, i) => ((minutes[i + 1] - minutes[i] + 1440) % 1440) * 60000 / (lefts[i + 1] - lefts[i]));
      const msPerPercent = steps.sort((a, b) => a - b)[Math.floor(steps.length / 2)];   // one step is off when the clocks change
      const sinceFirst = index => (lefts[index] - lefts[0]) * msPerPercent;
      const comesOnce = index => {
        const [time, other] = clockTimes(ticks[index].textContent, near + sinceFirst(index));
        return Math.abs(time - other) > HOUR_MS;
      };
      const anchor = Math.max(0, ticks.findIndex((tick, index) => comesOnce(index)));
      return { firstTick: clockNear(ticks[anchor].textContent, near + sinceFirst(anchor)) - sinceFirst(anchor), msPerPercent };
    }
    const waitFor = (test, ms = WAIT_MS) => new Promise(resolve => {
      const started = Date.now();
      (function poll() {
        const found = test();
        if (found || Date.now() - started > ms) resolve(found || null);
        else setTimeout(poll, POLL_MS);
      })();
    });

    // channelId -> Map(start minute -> listing: { title, start, end, shows }); shows is a marathon's programs [{ title, start }],
    // empty for a single program and null until its card was opened.
    let byChannel = new Map(), loadedAt = 0, loading = null, firstReadDone = false;
    const listeners = [];
    const siteListings = createCableSiteListings();
    let warnedSiteListings = false;
    const minuteOf = ms => Math.floor(ms / 60000);
    function addListing(channelId, title, start, end) {
      if (!byChannel.has(channelId)) byChannel.set(channelId, new Map());
      const listings = byChannel.get(channelId), known = listings.get(minuteOf(start));
      if (known && known.title === title) {
        known.end = end;
        return known;
      }
      const listing = { title, start, end, shows: null };
      listings.set(minuteOf(start), listing);
      return listing;
    }

    // Upcoming listings an earlier read found and this one did not, up to the last one it saw on each channel.
    function dropMissing(readListings) {
      for (const listings of byChannel.values()) {
        const lastRead = Math.max(0, ...[...listings.values()].filter(listing => readListings.has(listing)).map(listing => listing.start));
        for (const [minute, listing] of listings) {
          if (!readListings.has(listing) && listing.start > Date.now() && listing.start <= lastRead) listings.delete(minute);
        }
      }
    }

    const gridPosition = doc => {
      const track = doc.querySelector('.sgrid-row--head .sgrid-track'), tick = doc.querySelector('.sgrid-row--head .sgrid-tick');
      return (track ? track.style.left : '') + ' ' + (tick ? tick.textContent : '');
    };

    async function readFrame(doc) {
      const grid = await waitFor(() => [...doc.querySelectorAll('.sgrid-seg button.sched-key')].find(key => key.textContent.trim() === 'Grid'));
      if (!grid) throw new Error('no Grid key');
      grid.click();
      const sixHours = await waitFor(() => doc.querySelector('button.sched-key[aria-label="Show 6 hours"]'), 3000);
      if (sixHours) sixHours.click();
      if (!await waitFor(() => doc.querySelector('.sgrid-row[data-channel] .sgrid-cell'))) throw new Error('no grid cells');
      // The site fills the rows a few at a time.
      await waitFor(() => [...doc.querySelectorAll('.sgrid-row[data-channel]')].every(row => row.querySelector('.sgrid-cell')));

      let missingCards = 0;
      async function openCard({ cell, listing }) {
        if (listing.shows || listing.end <= Date.now() || missingCards >= MAX_MISSING_CARDS || !cell.isConnected) return;
        cell.click();
        const card = await waitFor(() => doc.querySelector('.sgrid-card .scard[data-start]'), 2000);
        if (!card) {
          missingCards++;
          if (missingCards === MAX_MISSING_CARDS) console.warn('[delve] spelunkr.tv/schedule program cards not found; Cable box marathon programs unavailable');
          return;
        }
        const exactStart = Number(card.getAttribute('data-start'));
        if (minuteOf(exactStart) === minuteOf(listing.start)) listing.start = exactStart;
        let showStart = exactStart;
        listing.shows = [...card.querySelectorAll('.scard-shows li')].map((show, index) => {
          const at = show.querySelector('.scard-show-at');
          showStart = (index ? clockAfter : clockNear)(at ? at.textContent : '', showStart);
          return { title: show.textContent.slice(at ? at.textContent.length : 0).trim(), start: showStart };
        }).filter(show => show.title && Number.isFinite(show.start));
        const [firstShow] = listing.shows;
        if (firstShow && minuteOf(firstShow.start) === minuteOf(exactStart)) firstShow.start = exactStart;
        const close = card.querySelector('.scard-close');
        if (close) close.click();
        await waitFor(() => !doc.querySelector('.sgrid-card .scard'), 1000);
      }
      async function openCards(found) {
        for (const each of found) await openCard(each);
      }

      const readListings = new Set();
      // A program on since before the grid's left edge: its start as already read, else the last such time before the edge.
      function cutOffStart(channelId, title, clock, edge) {
        const times = clockTimes(clock, edge), listings = byChannel.get(channelId) || new Map();
        const started = times.filter(time => time < edge + 60000 && Math.abs(time - times[0]) <= HOUR_MS);
        const wasRead = time => {
          const listing = listings.get(minuteOf(time));
          return readListings.has(listing) && listing.title === title;
        };
        return started.find(wasRead) ?? started[0] ?? times[0] ?? null;
      }
      let tickReference = Date.now();
      const until = Date.now() + AHEAD_MS;
      for (let presses = 0; presses <= MAX_LATER_PRESSES; presses++) {
        const ticks = [...doc.querySelectorAll('.sgrid-row--head .sgrid-tick')];
        if (ticks.length < 2) throw new Error('no time ticks');
        const { firstTick, msPerPercent } = gridScale(ticks, tickReference);
        tickReference = firstTick;
        const timeAt = percent => firstTick + (percent - parseFloat(ticks[0].style.left)) * msPerPercent;
        let latest = 0;
        const found = [];
        for (const row of doc.querySelectorAll('.sgrid-row[data-channel]')) {
          const channelId = row.getAttribute('data-channel');
          for (const cell of row.querySelectorAll('.sgrid-cell')) {
            const left = parseFloat(cell.style.left), width = parseFloat(String(cell.style.width).replace(/^calc\(/, ''));
            const estimate = timeAt(left), end = Math.round(timeAt(left + width) / 1000) * 1000;   // percentages miss whole seconds slightly
            const clock = (/, (\d{1,2}:\d{2}\s*[AP]M) on [^,]*$/i.exec(cell.getAttribute('aria-label') || '') || [])[1];
            const title = cell.getAttribute('title');
            const start = left > 0 ? clockNear(clock, estimate) : cutOffStart(channelId, title, clock, estimate);
            if (start === null) continue;
            latest = Math.max(latest, start);
            if (!title) continue;
            const listing = addListing(channelId, title, start, end);
            readListings.add(listing);
            found.push({ cell, listing });
          }
        }
        found.sort((a, b) => a.listing.start - b.listing.start);
        if (!firstReadDone) {   // the guide waits only for the cards of the programs on now
          await openCards(found.filter(({ listing }) => listing.start <= Date.now()));
          firstReadDone = true;
          listeners.forEach(listener => listener());
        }
        await openCards(found);
        if (presses === 0) listeners.forEach(listener => listener());
        if (latest >= until) break;
        const later = doc.querySelector('button.sched-key[aria-label="Later"]');
        if (!later || later.disabled) break;
        // The grid takes about a quarter second to move after each press.
        const before = gridPosition(doc);
        later.click();
        await waitFor(() => gridPosition(doc) !== before, 2000);
      }
      dropMissing(readListings);
      loadedAt = Date.now();
      listeners.forEach(listener => listener());
    }

    async function readSiteListings() {
      const now = Date.now();
      const channels = await siteListings.read(now - SITE_BEFORE_MS, now + AHEAD_MS + SITE_AFTER_MS);
      for (const [channelId, listings] of Object.entries(channels)) {
        byChannel.set(channelId, new Map(listings.map(listing => [minuteOf(listing.start), listing])));
      }
      loadedAt = now;
      firstReadDone = true;
      listeners.forEach(listener => listener());
    }

    function readHiddenFrame() {
      const frame = document.createElement('iframe');
      frame.src = SCHEDULE_URL;
      frame.tabIndex = -1;
      frame.setAttribute('aria-hidden', 'true');
      frame.style.cssText = 'position: fixed; left: -10000px; top: 0; width: 1280px; height: 800px; border: 0; opacity: 0; pointer-events: none;';
      const frameLoads = new Promise(resolve => frame.addEventListener('load', resolve, { once: true }));
      (document.body || root).appendChild(frame);
      return cableWithinTime(frameLoads, WAIT_MS)
        .then(() => readFrame(frame.contentDocument))
        .catch(() => console.warn('[delve] spelunkr.tv/schedule grid not read; Cable box guide listings unavailable'))
        .finally(() => frame.remove());
    }

    function load() {
      if (loading) return loading;
      if (loadedAt && Date.now() - loadedAt < STALE_MS) return Promise.resolve();
      loading = readSiteListings()
        .catch(err => {
          if (!warnedSiteListings) console.warn('[delve] site schedule functions not usable (' + err.message + '); Cable box guide reads spelunkr.tv/schedule instead');
          warnedSiteListings = true;
          return readHiddenFrame();
        })
        .finally(() => { loading = null; firstReadDone = true; });
      return loading;
    }

    // The channel's programs overlapping [from, to), in time order: { title, start, end, airEnd, shows };
    // shows is a grouped marathon's programs, else null.
    // end is the next one's start; airEnd leaves out the break before it. Inside a marathon the breaks are unknown.
    function programs(channelId, from, to, { groupMarathons = false } = {}) {
      const list = [...(byChannel.get(channelId) || new Map()).values()].flatMap(({ title, start, end, shows }) => {
        const isMarathon = !!shows && shows.length > 0;
        if (!isMarathon || groupMarathons) return [{ title, start, airEnd: end, shows: isMarathon ? shows : null }];
        return shows.map((show, index) => ({ ...show, airEnd: index === shows.length - 1 ? end : NaN, shows: null }));
      }).sort((a, b) => a.start - b.start);
      return list.map((program, index) => {
        const end = index + 1 < list.length ? list[index + 1].start : program.airEnd;
        return { ...program, end, airEnd: program.airEnd < end ? program.airEnd : end };
      }).filter(program => program.start < to && (program.end > from || Number.isNaN(program.end)));
    }
    // The upcoming airing of a title nearest to a time: null when there is none, undefined while that can't be told.
    function upcomingAiring(channelId, title, near) {
      const listings = [...(byChannel.get(channelId) || new Map()).values()];
      if (!loadedAt || !listings.length) return undefined;
      const now = Date.now();
      const [nearest] = [false, true].flatMap(groupMarathons => programs(channelId, now, Infinity, { groupMarathons }))
        .filter(program => program.title === title && program.start > now)
        .sort((a, b) => Math.abs(a.start - near) - Math.abs(b.start - near));
      if (nearest) return nearest;
      const isInUnreadListing = listings.some(({ start, end, shows }) => !shows && start <= near && end > near);
      return isInUnreadListing ? undefined : null;
    }
    // True once there are listings to show, or the first read failed.
    const isReady = () => firstReadDone;
    return { load, isReady, programs, upcomingAiring, programDetails, programNotice, programSeries, isMovieTitle, onUpdate: listener => listeners.push(listener) };
  }

  // ---------------------------------------------------------------------------
  // Cable box grid guide: program info top left, the playing channel top right, five channel rows by three half-hours,
  // and a line of key hints. Opened from Favorites, or after the Favorites key, it lists only favorite channels. Listings come from startCableSchedule; keys come from 14-cablebox.js.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableGuide({ schedule, seriesTitles, guideSetup, visibleChannels, currentChannelId, favorites, hasReminder, keys, keyLines, watch, showInfo }) {
    const ROWS = 5;
    const noFavoritesText = () => 'You have no favorite channels. To add one, open a program\'s information in the guide' + (keys.label('info') ? ' (' + keys.label('info') + ')' : '') + ' and choose the heart, or open Favorite Lists Setup in the Main Menu, under Setup.';
    const REFRESH_MS = 15000;
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const GUIDE_CSS = `
.delve-cablebox-guide {
  --u: var(--cb-u);
  position: fixed; inset: var(--cb-top) var(--cb-right) var(--cb-bottom) var(--cb-left); z-index: 2147483645; visibility: visible !important; background: #000;
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.2 var(--cb-font);
  text-align: left;
}
.delve-cablebox-guide[hidden] { display: none; }
.delve-cablebox-guide-box { position: absolute; inset: 0; display: grid; grid-template-columns: minmax(0, 1fr); grid-template-rows: var(--cb-header-height) 5.7% 1fr 6.6%; }
.delve-cablebox-guide-panel { display: grid; grid-template-rows: var(--cb-header-rows); min-height: 0; }
.delve-cablebox-guide-bar {
  display: flex; align-items: last baseline; justify-content: space-between; gap: var(--cb-bar-gap); padding: var(--cb-bar-padding);
  background: var(--cb-bar); border-bottom: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-guide-name { flex: 1; font-size: var(--cb-size-name); font-weight: bold; line-height: 1; }
.delve-cablebox-guide-heading { display: flex; flex-direction: column; line-height: 1.15; white-space: nowrap; }
.delve-cablebox-guide-heading > .delve-cablebox-guide-clock { align-self: flex-end; }
.delve-cablebox-guide-logo { height: calc(var(--u) * 8); image-rendering: pixelated; }
.delve-cablebox-guide-info {
  display: grid; grid-template-columns: 1fr auto; grid-template-rows: auto auto 1fr; gap: var(--cb-info-gap); line-height: var(--cb-info-line-height);
  padding: var(--cb-info-padding); background: linear-gradient(var(--cb-info-dark), var(--cb-info-light));
  color: var(--cb-info-text); min-height: 0; overflow: hidden;
}
.delve-cablebox-guide-info-title { color: var(--cb-highlight); }
.delve-cablebox-guide-info-title, .delve-cablebox-guide-info-slot { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-guide-info-channel { text-align: right; white-space: nowrap; }
.delve-cablebox-guide-info-slot { grid-area: 2 / 1 / auto / -1; }   /* the whole line, so a long channel name can't cut it off */
.delve-cablebox-guide-icons { grid-area: 2 / 2; justify-self: end; }
.delve-cablebox-guide-info-desc {
  grid-column: 1 / 3; align-self: start; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; min-height: 0;
}
.delve-cablebox-guide-info--channel > :not(.delve-cablebox-guide-about, .delve-cablebox-guide-info-desc), .delve-cablebox-guide-about[hidden] { display: none; }
.delve-cablebox-guide-about { grid-column: 1 / 3; display: flex; align-items: center; gap: calc(var(--u) * 1.2); }
.delve-cablebox-guide-about-icon { flex: none; width: calc(var(--u) * 7.2); height: calc(var(--u) * 7.2); }
.delve-cablebox-guide-about-text { flex: 1; min-width: 0; }
.delve-cablebox-guide-about-text > .delve-cablebox-guide-about-number { display: flex; justify-content: space-between; }
.delve-cablebox-guide-about-number svg { width: 1em; height: 1em; margin-right: .3em; vertical-align: -.12em; }
.delve-cablebox-guide-about-text > div { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
/* On a tall window the rows have room to keep a cut-off third title line out of view. */
@media (max-aspect-ratio: 1) { html:not(.delve-cablebox-aspect) .delve-cablebox-guide .delve-cablebox-guide-cell > span { line-height: 1.2; padding-bottom: 0; } }
.delve-cablebox-guide-empty { grid-row: 1 / -1; align-self: center; padding: 0 calc(var(--u) * 8); text-align: center; line-height: 1.3; }
/* Until the channels and listings are in: only the top bar and the time row. */
.delve-cablebox-guide--loading .delve-cablebox-guide-rows { background: var(--cb-bar); }
.delve-cablebox-guide--loading .delve-cablebox-guide-info > * { visibility: hidden; }
.delve-cablebox-guide--loading:not(.delve-cablebox-guide--no-favorites) .delve-cablebox-guide-keys > * { visibility: hidden; }
`;

    const node = (tag, className, text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text != null) element.textContent = text;
      return element;
    };

    const watcherCount = createCableWatcherCount();
    let favoritesOnly = false;
    const listedChannels = () => (favoritesOnly ? visibleChannels().filter(channel => favorites.has(channel.id)) : visibleChannels());
    const noFavorites = () => favoritesOnly && visibleChannels().length > 0 && !listedChannels().length;
    const rows = createCableGuideRows({ doubleRowCount: ROWS, guideSetup, schedule, seriesTitles, visibleChannels: listedChannels, currentChannelId, favorites, hasReminder, onDetails: render });
    const isLoading = () => rows.isLoading() && !noFavorites();
    const { selectedChannel, selectedProgram } = rows;
    let guide = null, parts = null, refreshTimer = 0;
    function ensureGuide() {
      if (guide || !document.body) return guide;
      const style = document.createElement('style');
      style.textContent = GUIDE_CSS;
      root.appendChild(style);
      rows.addStyle();
      parts = {
        heading: node('span'),
        clock: node('span', 'delve-cablebox-guide-clock'),
        title: node('div', 'delve-cablebox-guide-info-title'),
        channel: node('div', 'delve-cablebox-guide-info-channel'),
        slot: node('div', 'delve-cablebox-guide-info-slot'),
        icons: createCableProgramIcons('delve-cablebox-guide-icons'),
        about: node('div', 'delve-cablebox-guide-about'),
        desc: node('div', 'delve-cablebox-guide-info-desc'),
        info: node('div', 'delve-cablebox-guide-info'),
        keys: node('div', 'delve-cablebox-key-line delve-cablebox-guide-keys'),
      };
      const logo = node('img', 'delve-cablebox-guide-logo');
      logo.src = LOGO_URL;
      logo.alt = '';
      const bar = node('div', 'delve-cablebox-guide-bar');
      const heading = node('div', 'delve-cablebox-guide-heading');
      heading.append(parts.heading, parts.clock);
      bar.append(node('span', 'delve-cablebox-guide-name', 'Spelunkr'), heading, logo);
      parts.info.append(parts.title, parts.channel, parts.slot, parts.icons.element, parts.about, parts.desc);
      const panel = node('div', 'delve-cablebox-guide-panel');
      panel.append(bar, parts.info);
      const box = node('div', 'delve-cablebox-guide-box');
      box.append(panel, rows.times, rows.list, parts.keys);
      guide = node('div', 'delve-cablebox-guide');
      guide.hidden = true;
      guide.appendChild(box);
      document.body.appendChild(guide);
      return guide;
    }

    function drawKeyLine() {
      const switchList = [favoritesOnly ? 'All Channels' : 'Favorites', ['favorites']];
      if (noFavorites()) keyLines.draw(parts.keys, { hints: [switchList], escape: 'Close' });
      else keyLines.drawGuideKeys(parts.keys, { hintIfRoom: switchList, hasPages: rows.hasPages() });
    }
    function render() {
      if (!guide || guide.hidden) return;
      parts.clock.textContent = cableTimeNow();
      parts.heading.textContent = favoritesOnly ? 'Favorites' : 'TV Listings';
      rows.render();
      drawKeyLine();
      if (noFavorites()) rows.list.replaceChildren(node('div', 'delve-cablebox-guide-empty', noFavoritesText()));
      guide.classList.toggle('delve-cablebox-guide--loading', rows.isLoading());
      guide.classList.toggle('delve-cablebox-guide--no-favorites', noFavorites());
      if (rows.isLoading()) return;
      const channel = selectedChannel(), program = selectedProgram();
      const showsChannel = !!channel && rows.isOnChannel();
      parts.info.classList.toggle('delve-cablebox-guide-info--channel', showsChannel);
      parts.about.hidden = !showsChannel;
      if (showsChannel) {
        const text = node('div', 'delve-cablebox-guide-about-text');
        const number = node('div', 'delve-cablebox-guide-about-number');
        number.append(node('span', '', cableChannelNumber(channel)), watcherCount(channel));
        text.append(number, node('div', '', channel.name));
        parts.about.replaceChildren(...[cableChannelIcon(channel, 'delve-cablebox-guide-about-icon'), text].filter(Boolean));
        parts.desc.textContent = channel.description;
        return;
      }
      parts.channel.textContent = channel ? cableChannelNumber(channel) + ' ' + channel.name : '';
      const series = channel && program && !program.shows ? seriesTitles.shown(channel, program.title, render) : null;
      parts.title.textContent = series ? series.title : program ? program.title : '';
      parts.slot.textContent = program && Number.isFinite(program.end) ? cableTimeSlot(program.start, program.end) : '';
      const details = channel && program && !program.shows ? schedule.programDetails(channel, program.title, render) : null;
      parts.icons.show(details);
      if (program && program.shows) parts.desc.textContent = cableMarathonTitles(program);
      else parts.desc.textContent = details ? cableYearAndDescription(series.lead, details.year, details.description) : '';
    }

    // goBack: opens the screen Esc returns to; without it, Esc closes to the picture.
    let goBack = null;
    function open({ favoritesOnly: onlyFavorites = false, goBack: previous = null } = {}) {
      if (!ensureGuide()) return;
      favoritesOnly = onlyFavorites;
      goBack = previous;
      rows.startNow();
      root.classList.add('delve-cablebox-guide-open');
      guide.hidden = false;
      render();
      clearInterval(refreshTimer);
      refreshTimer = setInterval(render, REFRESH_MS);
      schedule.load().then(render);
    }
    function close() {
      clearInterval(refreshTimer);
      root.classList.remove('delve-cablebox-guide-open');
      if (guide) guide.hidden = true;
    }
    function leave() {
      close();
      if (goBack) goBack();
    }
    const isOpen = () => !!guide && !guide.hidden;

    function highlight(channel) {
      rows.highlight(channel);
      render();
    }

    // After the program screen, where a favorite can be removed.
    function refreshChannels() {
      if (!isOpen() || rows.isLoading()) return;
      rows.refreshChannels();
      render();
    }

    // A key while the guide is open; true when the guide used it.
    function key(name) {
      if (name === 'Escape') leave();
      else if (name === 'Favorites' && !isLoading()) {
        favoritesOnly = !favoritesOnly;
        rows.changeList();
      } else if (rows.isLoading()) return false;
      else if (name === 'Enter') {
        const channel = selectedChannel();
        close();
        if (channel) watch(channel);
        return true;
      } else if (name === 'Info') {
        const channel = selectedChannel(), program = selectedProgram();
        if (channel) showInfo(channel, program);
        return true;
      } else if (!rows.move(name)) return false;
      render();
      return true;
    }
    schedule.onUpdate(render);
    return { open, close, isOpen, isLoading, hasPages: rows.hasPages, listedChannels, highlight, refreshChannels, key, render };
  }

  // ---------------------------------------------------------------------------
  // Cable box program view (I in the guide): the guide's top bar and picture, the highlighted program's title, time
  // slot, channel and rating, its whole description, and a strip of action buttons (Back, Other Airtimes, Series Information, Watch while it airs or Reminder before, Favorite, and its links).
  // Opened without a program it is the channel's own screen, with the channel's whole description,
  // its line-up version and a button to its listings. A marathon's screen has its programs to pick from instead of a description.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableProgramView({ keyLines, schedule, seriesTitles, favorites, reminders, watch, openAirtimes, openListings, closed }) {
    const REFRESH_MS = 15000;
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const VIEW_CSS = `
.delve-cablebox-program {
  --u: var(--cb-u);
  position: fixed; inset: var(--cb-top) var(--cb-right) var(--cb-bottom) var(--cb-left); z-index: 2147483645; visibility: visible !important; display: grid; grid-template-rows: var(--cb-header-height) 1fr var(--cb-actions-height);
  background: var(--cb-bar); color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.25 var(--cb-font);
  text-align: left;
}
:is(.delve-cablebox-program, .delve-cablebox-program-actions)[hidden] { display: none; }
.delve-cablebox-program-panel { display: grid; grid-template-rows: var(--cb-header-rows); min-height: 0; }
.delve-cablebox-program-bar {
  display: flex; align-items: last baseline; gap: var(--cb-bar-gap); padding: var(--cb-bar-padding);
  background: var(--cb-bar); border-bottom: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-program-name { flex: 1; font-size: var(--cb-size-name); font-weight: bold; line-height: 1; }
.delve-cablebox-program-logo { height: calc(var(--u) * 8); image-rendering: pixelated; }
.delve-cablebox-program-info {
  display: grid; grid-template-columns: 1fr auto; align-content: start; gap: var(--cb-info-gap);
  padding: var(--cb-info-padding); background: linear-gradient(var(--cb-info-dark), var(--cb-info-light));
  color: var(--cb-info-text); line-height: var(--cb-info-line-height); min-height: 0; overflow: hidden;
}
.delve-cablebox-program-title, .delve-cablebox-program-slot, .delve-cablebox-program-channel-text > div { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-program-title { grid-column: 1 / 3; color: var(--cb-highlight); }
.delve-cablebox-program .delve-cablebox-program-title { white-space: normal; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
@media (max-aspect-ratio: 1) { html:not(.delve-cablebox-aspect) .delve-cablebox-program .delve-cablebox-program-title { -webkit-line-clamp: none; } }
.delve-cablebox-program .delve-cablebox-program-info > div:empty { display: none; }   /* a channel has no title or slot: no gaps for them */
.delve-cablebox-program .delve-cablebox-program-slot { white-space: normal; }
.delve-cablebox-program-channel { grid-column: 1 / 3; display: flex; align-items: center; gap: calc(var(--u) * 1.2); }
.delve-cablebox-program-channel-icon { flex: none; width: calc(var(--u) * 7.2); height: calc(var(--u) * 7.2); }
.delve-cablebox-program-channel-text { flex: 1; min-width: 0; }
.delve-cablebox-program-channel-text > .delve-cablebox-program-channel-number { display: flex; justify-content: space-between; }
.delve-cablebox-program-desc {
  padding: calc(var(--u) * 0.5) calc(var(--cb-width) * 0.09) calc(var(--u) * 0.5) var(--cb-text-left); border-top: var(--cb-divider-width) solid var(--cb-divider);
  line-height: 1.2; min-height: 0; overflow: hidden;
}
${cableMarathonCss()}
${cableSeriesInformationCss()}
${cableButtonStripCss()}`;
    const SVG = 'http://www.w3.org/2000/svg';
    const ICONS = {   // [tag, attributes] on a 24-unit square
      back: [['path', { d: cableBackPath(), fill: 'currentColor', stroke: 'none' }]],
      nextPage: [['path', { d: 'M2 7.5h20L12 17.5z', fill: 'currentColor', stroke: 'none' }]],
      previousPage: [['path', { d: 'M2 16.5h20L12 6.5z', fill: 'currentColor', stroke: 'none' }]],
      airtimes: [['path', { d: cableClockPath(), fill: 'currentColor', stroke: 'none' }]],
      seriesInfo: [['path', { d: cableSeriesInfoPath(), fill: 'currentColor', stroke: 'none' }]],
      listings: [['path', { d: cableListByChannelPath(), fill: 'currentColor', stroke: 'none' }]],
      watch: [['path', { d: 'M1 12C4.8 7.9 8.3 6.2 12 6.2S19.2 7.9 23 12c-3.8 4.1-7.3 5.8-11 5.8S4.8 16.1 1 12zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0 2.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z', fill: 'currentColor', 'fill-rule': 'evenodd', stroke: 'none' }]],
      reminder: [['path', { d: cableBellPath(), fill: 'currentColor', stroke: 'none' }]],
      favorite: [['path', { d: cableHeartPath(), fill: 'currentColor' }]],
      ...cableLinkIcons(),
    };
    let links = {}, hasSeries = false;   // the shown program's
    const ACTIONS = {
      back: { get label() { return shown.backLabel; }, press: () => leave() },
      nextPage: { label: 'Next page', press: () => { shown.lineup.turnPage(1); render(); } },
      previousPage: { label: 'Previous page', press: () => { shown.lineup.turnPage(-1); render(); } },
      airtimes: {
        label: 'View upcoming times for this title',
        press: () => { const { channel, program } = shown; openAirtimes({ channel, program }, closeForNow()); },
      },
      seriesInfo: {
        label: cableSeriesButtonLabel(),
        press: () => { const { channel, program } = shown; openSeries(channel, program, closeForNow()); },
      },
      listings: {
        label: 'View listings for this channel',
        press: () => { const { channel } = shown; openListings(channel, closeForNow()); },
      },
      watch: { label: 'Watch this channel', press: () => { const channel = shown.channel; close(); watch(channel); } },
      reminder: {
        get label() {
          const reminder = reminders.find(shown.channel, shown.program);
          return reminder ? (reminder.autoTune ? 'Auto Tune' : 'Reminder') + ' is on. Select to remove it' : 'Set a reminder for this program';
        },
        press: () => reminders.toggle(shown.channel, shown.program),
      },
      favorite: {
        get label() {
          const { id, name } = shown.channel, channelName = name || 'channel ' + cableChannelNumber(shown.channel);
          return favorites.has(id) ? 'Remove ' + channelName + ' from favorites' : 'Add ' + channelName + ' to favorites';
        },
        press: () => { favorites.toggle(shown.channel.id); render(); },
      },
      ...cableLinkActions(() => links),
    };

    const node = (tag, className, text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text != null) element.textContent = text;
      return element;
    };
    function icon(name) {
      const svg = document.createElementNS(SVG, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', '2.6');
      svg.setAttribute('stroke-linecap', 'round');
      svg.setAttribute('stroke-linejoin', 'round');
      svg.setAttribute('aria-hidden', 'true');
      for (const [tag, attributes] of ICONS[name]) {
        const shape = document.createElementNS(SVG, tag);
        for (const attribute in attributes) shape.setAttribute(attribute, attributes[attribute]);
        svg.appendChild(shape);
      }
      return svg;
    }

    let view = null, parts = null, shown = null, selected = 'back', refreshTimer = 0;
    function ensureView() {
      if (view || !document.body) return view;
      const style = document.createElement('style');
      style.textContent = VIEW_CSS;
      root.appendChild(style);
      parts = {
        clock: node('span', 'delve-cablebox-program-clock'),
        title: node('div', 'delve-cablebox-program-title'),
        slot: node('div', 'delve-cablebox-program-slot'),
        icons: createCableProgramIcons('delve-cablebox-program-icons'),
        channel: node('div', 'delve-cablebox-program-channel'),
        about: node('div', 'delve-cablebox-program-about'),
        info: node('div', 'delve-cablebox-program-info'),
        desc: node('div', 'delve-cablebox-program-desc'),
        buttons: node('div', 'delve-cablebox-program-buttons'),
        label: node('div', 'delve-cablebox-program-label'),
        more: node('div', 'delve-cablebox-program-more'),
        actions: node('div', 'delve-cablebox-program-actions'),
        keyLine: node('div', 'delve-cablebox-key-line'),
      };
      const logo = node('img', 'delve-cablebox-program-logo');
      logo.src = LOGO_URL;
      logo.alt = '';
      const bar = node('div', 'delve-cablebox-program-bar');
      bar.append(node('span', 'delve-cablebox-program-name', 'Spelunkr'), parts.clock, logo);
      parts.info.append(parts.title, parts.slot, parts.icons.element, parts.channel, parts.about);
      const panel = node('div', 'delve-cablebox-program-panel');
      panel.append(bar, parts.info);
      parts.actions.append(parts.buttons, parts.label, parts.more);
      view = node('div', 'delve-cablebox-program');
      view.hidden = true;
      view.append(panel, parts.desc, parts.actions, parts.keyLine);
      document.body.appendChild(view);
      return view;
    }
    const airing = program => !!program && program.start <= Date.now() && !(program.end <= Date.now());
    const isLater = program => !!program && program.start > Date.now();
    const buttonNames = () => ['back', ...(shown.lineup && shown.lineup.hasPages() ? ['nextPage', 'previousPage'] : []), ...(shown.program ? [shown.program.start && 'airtimes', hasSeries && 'seriesInfo', airing(shown.program) && 'watch', isLater(shown.program) && 'reminder'] : ['watch', 'listings']), 'favorite', ...Object.keys(links)].filter(Boolean);
    // The description, then the year, director and stars in brackets.
    function description(details) {
      const extras = [];
      if (details.year) extras.push(details.year);
      if (details.director) extras.push('Directed by ' + details.director);
      if (details.stars && details.stars.length) extras.push('with ' + details.stars.join(', '));
      return [details.description || '', extras.length ? '(' + extras.join(', ') + (extras.length === 1 && details.year ? ')' : '.)') : ''].filter(Boolean).join(' ');
    }
    function render() {
      if (!shown || !isOpen()) return;
      const { channel, program, lineup } = shown;
      const described = lineup ? lineup.selectedProgram() : program;
      const details = (described && schedule.programDetails(channel, described.title, render)) || {};
      links = program && !lineup ? cableProgramLinks(details) : {};
      const found = program && !lineup ? schedule.programSeries(channel, program.title, render) : null;
      hasSeries = !!found && !!found.series;
      parts.clock.textContent = cableTimeNow();
      const series = described && !described.shows ? seriesTitles.shown(channel, described.title, render, !!lineup && lineup.isSeries) : { title: described ? described.title : '', lead: '' };
      parts.title.textContent = series.title;
      const isNextEpisode = showsSeries() && isLater(described);
      parts.slot.textContent = !described ? '' : described.start ? (isNextEpisode ? 'Next: ' : '') + cableTimeSlot(described.start, described.end) : 'Not on in the next 24 hours';
      parts.icons.show(lineup && !described.start ? null : details);   // no room beside that line
      const channelText = node('div', 'delve-cablebox-program-channel-text');
      const number = node('div', 'delve-cablebox-program-channel-number');
      number.append(node('span', '', cableChannelNumber(channel)), program ? '' : cableLineupVersion(channel));
      channelText.append(number, node('div', '', channel.name));
      if (lineup) parts.channel.textContent = cableChannelNumber(channel) + ' ' + channel.name;
      else parts.channel.replaceChildren(...[cableChannelIcon(channel, 'delve-cablebox-program-channel-icon'), channelText].filter(Boolean));
      parts.about.textContent = lineup ? cableYearAndDescription(series.lead, details.year, details.description) : '';
      parts.info.classList.toggle('delve-cablebox-program-info--marathon', !!lineup);
      parts.desc.classList.toggle('delve-cablebox-marathon', !!lineup);
      view.classList.toggle('delve-cablebox-program--series', showsSeries());
      parts.actions.hidden = showsSeries();
      parts.keyLine.hidden = !showsSeries();
      parts.more.replaceChildren(...(lineup && lineup.hasMore() ? [cableMoreIcon()] : []));
      if (lineup) parts.desc.replaceChildren(...lineup.draw(render, title => seriesTitles.shown(channel, title, render).title));
      else parts.desc.textContent = program ? cableLeadAndDescription(series.lead, description(details)) : channel.description;
      if (showsSeries()) {
        keyLines.draw(parts.keyLine, { hints: [['Move', ['up', 'down']], ['Open', ['select'], 'left']],
          hasPages: lineup.hasPages(), hasMore: lineup.hasMore(), turnPage: () => turnPage(1) });
        return;
      }
      const names = buttonNames();
      if (!names.includes(selected)) selected = 'back';   // Watch goes when the program ends
      const onButtons = !lineup || !lineup.isInRows();
      parts.buttons.replaceChildren(...names.map(name => {
        const button = node('div', 'delve-cablebox-program-button' + (onButtons && name === selected ? ' delve-cablebox-program-button--on' : ''));
        button.appendChild(icon(name));
        return cableMouseTarget(button, { point: () => {
          if (lineup) lineup.leaveRows();
          selected = name;
          render();
        } });
      }));
      parts.label.textContent = onButtons ? ACTIONS[selected].label : '';
    }
    function openSeries(channel, program, goBack) {
      const { episodes } = schedule.programSeries(channel, program.title, render);
      open(channel, program, { backLabel: 'Go back to the previous screen', goBack, lineup: createCableSeriesLineup({ schedule, channel, title: program.title, episodes }) });
    }
    // goBack: opens the screen this one replaced; without it, the screen underneath shows again.
    function open(channel, program, { backLabel = 'Go back to the guide', goBack = null, button = 'back', lineup = program && program.shows ? createCableMarathonLineup(program) : null } = {}) {
      if (!ensureView()) return;
      shown = { channel, program, backLabel, goBack, lineup };
      selected = button;
      document.body.appendChild(view);   // over the screens already open
      root.classList.add('delve-cablebox-program-open');
      view.hidden = false;
      render();
      clearInterval(refreshTimer);
      refreshTimer = setInterval(render, REFRESH_MS);
    }
    function close() {
      if (!isOpen()) return;
      clearInterval(refreshTimer);
      shown = null;
      root.classList.remove('delve-cablebox-program-open');
      view.hidden = true;
      closed();
    }
    // Closes, and returns what opens it again on the same button or row.
    function closeForNow() {
      const { channel, program, backLabel, goBack, lineup } = shown, button = selected;
      close();
      return () => open(channel, program, { backLabel, goBack, button, lineup });
    }
    function leave() {
      const { goBack } = shown;
      close();
      if (goBack) goBack();
    }
    const isOpen = () => !!view && !view.hidden;
    const showsSeries = () => !!shown && !!shown.lineup && !!shown.lineup.isSeries;
    const showsMarathon = () => !!shown && !!shown.lineup && !showsSeries();

    // The wheel over a series' episodes.
    function turnPage(direction) {
      shown.lineup.turnPage(direction);
      render();
    }
    // A key while a marathon's line-up or a series' episodes are open; true when it was for the rows.
    function lineupKey(name) {
      const { channel, lineup } = shown;
      if (name in lineup.moves) {
        const wasInRows = lineup.isInRows();
        lineup.moves[name]();
        if (wasInRows && !lineup.isInRows()) selected = lineup.hasPages() ? 'nextPage' : 'back';
        render();
        return true;
      }
      if (!lineup.isInRows()) return false;
      if (name === 'Enter' || name === 'Info') open(channel, lineup.selectedProgram(), { backLabel: lineup.isSeries ? 'Go back to Series Information' : 'Go back to the marathon', goBack: closeForNow() });
      return name !== 'Escape';
    }
    // A key while the view is open.
    function key(name) {
      if (shown.lineup && lineupKey(name)) return;
      if (name === 'Escape') leave();
      else if (name === 'ArrowLeft' || name === 'ArrowRight') {
        const names = buttonNames();
        selected = names[names.indexOf(selected) + (name === 'ArrowRight' ? 1 : -1)] || selected;
        render();
      } else if (name === 'Enter') ACTIONS[selected].press();
    }
    return { open, close, isOpen, showsMarathon, showsSeries, hasPages: () => !!shown && !!shown.lineup && shown.lineup.hasPages(), turnPage, key, render };
  }

  // The strip of action buttons under a program or a list, with the arrow for more rows.
  function cableButtonStripCss() {
    return `.delve-cablebox-program-more { position: absolute; left: max(50%, var(--u) * 80); top: calc(var(--u) * 6.15); transform: translate(-50%, -50%); }
.delve-cablebox-program-actions {
  position: relative; display: flex; flex-direction: column; gap: calc(var(--u) * 0.5); padding: calc(var(--u) * 1.9) calc(var(--u) * 2.4) 0 var(--cb-text-left);
  background: linear-gradient(var(--cb-hints-top), var(--cb-hints-bottom)); border-top: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-program-buttons { display: flex; gap: calc(var(--u) * 1.5); }
.delve-cablebox-program-button {
  display: flex; align-items: center; justify-content: center; box-sizing: border-box; width: calc(var(--u) * 9.5); height: calc(var(--u) * 8.5);
  background: var(--cb-bar); border-radius: calc(var(--u) * 1); box-shadow: calc(var(--u) * 0.25) calc(var(--u) * 0.3) rgb(0 0 0 / 0.55);
}
.delve-cablebox-program-button > svg { width: 80%; height: 80%; }
.delve-cablebox-program-button--on { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
`;
  }
  // The Back button's arrow, on a 24-unit square.
  function cableBackPath() {
    return 'M10.2 2.8 2.6 8.8l7.6 6v-3.6c5.6-.2 8.3 2.3 5.6 9.5C22.4 14.6 20.8 6.6 10.2 6.4z';
  }
  // The TV-MA rating badge: near-black letters on a rounded box in the text color.
  function cableMatureIcon() {
    const SVG = 'http://www.w3.org/2000/svg';
    const letters = 'M40 29H150V50H111V109H79V50H40Z'
      + 'M172 29H208L239 78L270 29H305L255 109H223Z'
      + 'M34 244V139H70L104 192L138 139H174V244H143V186L115 230H93L65 186V244Z'
      + 'M180 244L229 139H269L318 244H283L274 222H224L215 244ZM233 202H265L249 164Z';
    const shape = (tag, attributes) => {
      const element = document.createElementNS(SVG, tag);
      for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
      return element;
    };
    const svg = shape('svg', { class: 'delve-cablebox-badge', viewBox: '0 0 348 277', role: 'img', 'aria-label': 'TV-MA' });
    svg.append(shape('rect', { width: 348, height: 277, rx: 48, fill: 'currentColor' }),
      shape('path', { d: letters, fill: '#0b0d14', 'fill-rule': 'evenodd' }));
    return svg;
  }
  // At least two digits, as on the site: "01".
  function cableChannelNumber(channel) { return String(channel.dial).padStart(2, '0'); }

  // A channel's pixel icon from the lineup, drawn as the site draws it; null when the channel has none.
  function cableChannelIcon(channel, className) {
    const rows = channel.logomark && channel.logomark.type === 'pixel' && Array.isArray(channel.logomark.rows) ? channel.logomark.rows : null;
    if (!rows || !rows.length || rows.some(line => typeof line !== 'string' || line.length !== rows.length)) return null;
    const colors = cableIconColors(channel.color);
    const SVG = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + rows.length + ' ' + rows.length);
    svg.setAttribute('shape-rendering', 'crispEdges');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', className);
    rows.forEach((line, y) => {
      for (let x = 0; x < line.length;) {
        let end = x + 1;
        while (end < line.length && line[end] === line[x]) end++;
        if (line[x] !== '.') {
          const run = document.createElementNS(SVG, 'rect');
          run.setAttribute('x', x); run.setAttribute('y', y); run.setAttribute('width', end - x); run.setAttribute('height', 1);
          run.setAttribute('fill', colors[line[x]] || colors.p);
          svg.appendChild(run);
        }
        x = end;
      }
    });
    return svg;
  }
  // The site's icon colors by letter: fixed ones, plus the channel color (c), a shade (d) and a light (l) of it.
  function cableIconColors(color) {
    const base = /^#[0-9a-f]{6}$/i.test(color || '') ? color.toLowerCase() : '#666666';
    const [red, green, blue] = [1, 3, 5].map(at => parseInt(base.slice(at, at + 2), 16) / 255);
    const max = Math.max(red, green, blue), spread = max - Math.min(red, green, blue);
    let sixth = 0;
    if (spread) sixth = max === red ? (green - blue) / spread + (green < blue ? 6 : 0) : max === green ? (blue - red) / spread + 2 : (red - green) / spread + 4;
    const hue = sixth * 60, saturation = max ? spread / max : 0;
    const hex = (h, s, v) => '#' + [5, 3, 1].map(shift => {
      const k = (shift + h / 60) % 6;
      return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, '0');
    }).join('');
    const hueToward = (toward, step) => {
      const turn = (toward - hue + 540) % 360 - 180;
      return (hue + Math.sign(turn) * Math.min(step, Math.abs(turn)) + 360) % 360;
    };
    return {
      k: '#0b0f26', n: '#2a3580', s: '#8899cc', p: '#e8eaf0', g: '#ffd740', o: '#d2500c', r: '#c8143c', h: '#1b7a3a', c: base,
      d: hex(hueToward(255, 14), Math.min(1, saturation * 1.1), max * 0.6),
      l: hex(hueToward(50, 10), saturation * 0.6, max + (1 - max) * 0.6),
    };
  }
  // ---------------------------------------------------------------------------
  // Cable box quick menu (Tab): a strip across the bottom over any Cable box screen, with Main Menu, Guide, Search,
  // Favorites, Audio Setup and Exit Cable Box buttons and the highlighted button's label.
  // While a newer Delve is published, the title says so and an Update Available button comes before Exit.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableQuickMenu({ openMainMenu, openGuide, openSearch, openFavorites, openAudioSetup, isUpdateAvailable, installUpdate, exitCableBox }) {
    const MENU_CSS = `
.delve-cablebox-quick {
  --u: var(--cb-u);
  position: fixed; left: var(--cb-left); right: var(--cb-right); bottom: var(--cb-bottom); z-index: 2147483646; visibility: visible !important; background: var(--cb-divider);
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.25 var(--cb-font);
  display: grid; grid-template-rows: calc(var(--u) * 6.9) calc(var(--u) * 24.8); text-align: center;
}
.delve-cablebox-quick[hidden] { display: none; }
.delve-cablebox-quick-title {
  display: flex; align-items: center; justify-content: center; white-space: pre; background: linear-gradient(var(--cb-bar), color-mix(in srgb, var(--cb-bar), #000 32%) 62%, var(--cb-bar));
  border-bottom: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-quick-body {
  display: flex; flex-direction: column; align-items: center; padding-top: calc(var(--u) * 1.5);
  background: linear-gradient(var(--cb-hints-top), var(--cb-hints-bottom));
}
.delve-cablebox-quick-buttons { display: flex; gap: calc(var(--u) * 2); }
.delve-cablebox-quick-button {
  display: flex; align-items: center; justify-content: center; width: calc(var(--u) * 9); height: calc(var(--u) * 8);
  background: var(--cb-bar); border-radius: calc(var(--u) * 1); box-shadow: calc(var(--u) * 0.25) calc(var(--u) * 0.3) rgb(0 0 0 / 0.55);
}
.delve-cablebox-quick-button > svg { width: 78%; height: 78%; }
.delve-cablebox-quick-button--on { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
:is(.delve-cablebox-quick-label-name, .delve-cablebox-quick-update) { color: var(--cb-highlight); }
`;
    const SVG = 'http://www.w3.org/2000/svg';
    // The word MENU over two columns of lines.
    const MENU_WORD = 'M2 11.4V2h5v9.4M4.5 2v7M12.2 2H9.4v8.6h2.8M9.4 6.3h2.4M14.2 11.4V1.2M14.2 2h.9l1.9 8.6h.8M17.6 11.4V1.2M20 1.2v9.4h2.6V1.2';
    const MENU_LINES = 'M2 13.6h9.3v2.2H2zM12.7 13.6H22v2.2h-9.3zM2 17.2h9.3v2.2H2zM12.7 17.2H22v2.2h-9.3zM2 20.8h9.3V23H2zM12.7 20.8H22V23h-9.3z';
    const BUTTONS = [   // icon shapes as [tag, attributes] on a 24-unit square
      { name: 'Main Menu', about: 'Go to the Main Menu.', press: () => openMainMenu(),
        icon: [['path', { d: MENU_WORD, 'stroke-width': 1.6, 'stroke-linecap': 'butt', 'stroke-linejoin': 'miter' }],
          ['path', { d: MENU_LINES, fill: 'currentColor', stroke: 'none' }]] },
      { name: 'Guide', about: 'Go to the TV Guide.', press: () => openGuide(),
        icon: [['path', { d: cableListingsClockPath(), fill: 'currentColor', stroke: 'none' }]] },
      { name: 'Search', about: 'Search for programs.', press: () => openSearch(),
        icon: [['path', { d: cableMagnifierPath(), fill: 'currentColor', stroke: 'none' }]] },
      { name: 'Favorites', about: 'Go to your favorite channels.', press: () => openFavorites(),
        icon: [['path', { d: cableHeartPath(), fill: 'currentColor' }]] },
      { name: 'Audio Setup', about: 'Adjust the sound of your programs.', press: () => openAudioSetup(),
        icon: [['path', { d: 'M2 9h4.5L12 4.5v15L6.5 15H2z', fill: 'currentColor', stroke: 'none' }],
          ['path', { d: 'M15.4 8.8a4.6 4.6 0 0 1 0 6.4M18.6 5.8a8.8 8.8 0 0 1 0 12.4', 'stroke-width': 2 }]] },
      { name: 'Update Available', about: 'Install the new version of Delve.', press: () => installUpdate(), isShown: () => isUpdateAvailable(),
        icon: [['path', { d: 'M12 2.5v12M7.4 10.2L12 14.8l4.6-4.6M3.5 16v5h17v-5' }]] },
      { name: 'Exit Cable Box', about: 'Return to the Spelunkr site.', press: () => exitCableBox(),
        icon: [['path', { d: 'M12.5 3H4v18h8.5M9.5 12H21M16.8 7.6L21.2 12l-4.4 4.4' }]] },
    ];

    const node = (tag, className, text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text != null) element.textContent = text;
      return element;
    };
    function icon(shapes) {
      const svg = document.createElementNS(SVG, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('fill', 'none');
      svg.setAttribute('stroke', 'currentColor');
      svg.setAttribute('stroke-width', '2.4');
      svg.setAttribute('stroke-linecap', 'round');
      svg.setAttribute('stroke-linejoin', 'round');
      svg.setAttribute('aria-hidden', 'true');
      for (const [tag, attributes] of shapes) {
        const shape = document.createElementNS(SVG, tag);
        for (const attribute in attributes) shape.setAttribute(attribute, attributes[attribute]);
        svg.appendChild(shape);
      }
      return svg;
    }

    let menu = null, title = null, buttons = null, label = null, shownButtons = [], selected = 0;
    function ensureMenu() {
      if (menu || !document.body) return menu;
      const style = document.createElement('style');
      style.textContent = MENU_CSS;
      root.appendChild(style);
      buttons = node('div', 'delve-cablebox-quick-buttons');
      title = node('div', 'delve-cablebox-quick-title');
      label = node('div', 'delve-cablebox-quick-label');
      const body = node('div', 'delve-cablebox-quick-body');
      body.append(buttons, label);
      menu = node('div', 'delve-cablebox-quick');
      menu.hidden = true;
      menu.append(title, body);
      document.body.appendChild(menu);
      return menu;
    }
    function drawButtons() {
      shownButtons = BUTTONS.filter(button => !button.isShown || button.isShown());
      buttons.replaceChildren(...shownButtons.map((button, index) => {
        const element = node('div', 'delve-cablebox-quick-button');
        element.appendChild(icon(button.icon));
        return cableMouseTarget(element, { point: () => { selected = index; render(); } });
      }));
      title.replaceChildren('Quick Menu', ...(isUpdateAvailable() ? [' - ', node('span', 'delve-cablebox-quick-update', 'Delve update available')] : []));
    }
    function render() {
      [...buttons.children].forEach((element, index) => element.classList.toggle('delve-cablebox-quick-button--on', index === selected));
      label.replaceChildren(node('span', 'delve-cablebox-quick-label-name', shownButtons[selected].name), ' - ' + shownButtons[selected].about);
    }
    function open() {
      if (!ensureMenu()) return;
      selected = 0;
      drawButtons();
      menu.hidden = false;
      render();
    }
    function close() {
      if (menu) menu.hidden = true;
    }
    const isOpen = () => !!menu && !menu.hidden;

    // A key while the menu is open.
    function key(name) {
      if (name === 'Escape') close();
      else if (name === 'ArrowLeft' || name === 'ArrowRight') {
        selected = Math.max(0, Math.min(shownButtons.length - 1, selected + (name === 'ArrowRight' ? 1 : -1)));
        render();
      } else if (name === 'Enter') {
        close();
        shownButtons[selected].press();
      }
    }
    return { open, close, isOpen, key };
  }
  // ---------------------------------------------------------------------------
  // Cable box Main Menu (from the quick menu) and its Setup, Guide Setup, Guide Colors Setup, Cable Box Setup, Comments and Reactions, Audio Setup and Advanced Audio pages, plus
  // the Search Menu, which the quick menu also opens directly: the top bar, a panel naming the highlighted button with the
  // picture over its right side, and a grid of pill buttons, 10 to a sheet (a long list of settings: 5). Placeholder buttons do nothing.
  // Guide Setup, Cable Box Setup, Comments and Reactions, Audio Setup and Advanced Audio list settings instead: Left and Right pick a value. A change applies and is saved at once.
  // On Guide Colors Setup the highlighted palette is shown at once, Enter keeps it, and Esc puts back the kept one.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableMainMenu({ keyLines, palettes, keptPalette, previewPalette, keepPalette, aspects, keptAspect, changeAspect,
    isClock24, changeClock24, sleepTimer, screenTimeSettings, guideSettings, reminderSettings, commentSettings, subtitleSettings, mouseSettings, startupSettings, audioSettings, advancedAudioSettings, openFavoritesSetup, openKeybindings, openTitleSearch, openGuide, openChannelList }) {
    const REFRESH_MS = 15000;
    const COLUMNS = 2;
    const SHEET_SIZE = 10, SETTINGS_ON_ONE_SHEET = 7, SETTINGS_PER_SHEET = 5;
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const MENU_CSS = `
.delve-cablebox-main {
  --u: var(--cb-u);
  position: fixed; inset: var(--cb-top) var(--cb-right) var(--cb-bottom) var(--cb-left); z-index: 2147483645; visibility: visible !important; display: grid; grid-template-rows: var(--cb-header-height) 1fr 7%;
  background: var(--cb-bar); color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.25 var(--cb-font);
  text-align: left;
}
.delve-cablebox-main[hidden] { display: none; }
.delve-cablebox-main-panel { display: grid; grid-template-rows: var(--cb-header-rows); min-height: 0; }
.delve-cablebox-main-bar {
  display: flex; align-items: last baseline; gap: var(--cb-bar-gap); padding: var(--cb-bar-padding);
  background: var(--cb-bar); border-bottom: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-main-name { flex: 1; font-size: var(--cb-size-name); font-weight: bold; line-height: 1; }
.delve-cablebox-main-logo { height: calc(var(--u) * 8); image-rendering: pixelated; }
.delve-cablebox-main-about {
  display: grid; align-content: start; gap: var(--cb-info-gap); line-height: var(--cb-info-line-height);
  padding: var(--cb-info-padding);
  background: linear-gradient(var(--cb-info-dark), var(--cb-info-light)); color: var(--cb-info-text); min-height: 0; overflow: hidden;
}
.delve-cablebox-main-heading, .delve-cablebox-main-item { display: flex; align-items: center; gap: var(--cb-heading-icon-gap); }
.delve-cablebox-main-heading { justify-content: center; margin-left: calc(var(--u) - var(--cb-text-left)); }   /* centered beside the picture */
.delve-cablebox-main-item { color: var(--cb-highlight); }
.delve-cablebox-main-heading > svg, .delve-cablebox-main-item > svg { flex: none; width: var(--cb-heading-icon-size); height: var(--cb-heading-icon-size); }
.delve-cablebox-main-lower {
  display: flex; flex-direction: column; gap: calc(var(--u) * 3.4); min-height: 0;
  padding: calc(var(--u) * 1.7) calc(var(--cb-width) * 0.0725) 0; border-top: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-main-buttons { display: grid; grid-template-columns: repeat(${COLUMNS}, 1fr); gap: calc(var(--u) * 1.17) calc(var(--cb-width) * 0.0125);
  align-content: start; min-height: calc(var(--u) * 35.4);   /* a full sheet, so More Choices stays put */
}
.delve-cablebox-main-more { display: flex; justify-content: center; align-items: center; gap: calc(var(--u) * 2.1); }
.delve-cablebox-main-more-arrow { width: calc(var(--u) * 5.6); height: calc(var(--u) * 2.8); background: currentColor; clip-path: polygon(0 0, 100% 0, 50% 100%); }
.delve-cablebox-main-more-arrow--up { transform: scaleY(-1); }
.delve-cablebox-main-more[hidden] { display: none; }
.delve-cablebox-main-button {
  padding: calc(var(--u) * 0.28) 0; text-align: center; background: var(--cb-button);
  border: calc(var(--u) * 0.5) solid var(--cb-line); border-radius: 999px;
}
.delve-cablebox-main-button--on { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
.delve-cablebox-main-setting { grid-column: 1 / -1; display: grid; grid-template-columns: 1fr auto 42% auto; align-items: center; gap: calc(var(--u) * 1); }
.delve-cablebox-main-buttons:has(> .delve-cablebox-main-setting:nth-child(7)) { row-gap: calc(var(--u) * 0.4); }   /* seven settings still fit */
.delve-cablebox-main-arrow--off { visibility: hidden; }
`;
    const SVG = 'http://www.w3.org/2000/svg';
    const WRENCH = 'M14.5 3.5a5 5 0 0 0-5.6 6.7L3.4 15.7a2 2 0 0 0 2.9 2.9l5.5-5.5a5 5 0 0 0 6.7-5.6l-3 3-2.6-.6-.6-2.6z';
    const LISTINGS_BY_CHANNEL = { name: 'TV Listings By Channel', about: 'View a list of TV shows by channel and time.',
      icon: cableListByChannelPath(), press: () => openChannelList() };
    // Esc in the guide returns to the button that opened it.
    function openListings() {
      const highlight = selected;
      openGuide(() => open({ highlight }));
    }
    // back is the page Esc returns to (none, or the menu opened on this page: Esc closes);
    // highlight runs when a button is highlighted, leave when the page is left.
    // A button with choices is a setting; chosen is the index of its value, change applies it.
    // repeats lets a held Left or Right keep changing it.
    // On a page of settings a button is drawn as one, with pressLabel in place of a value.
    const PAGES = {
      main: { heading: 'Main Menu', back: null, buttons: [
        { name: 'Find Shows', about: 'Search for shows.', icon: cableMagnifierPath(), press: () => openSubpage('search') },
        { name: 'TV Listings', about: 'View the TV listings grid.', icon: cableListingsClockPath(), press: openListings },
        LISTINGS_BY_CHANNEL,
        { name: 'Setup', about: 'Access guide, favorites and other settings.', icon: WRENCH, press: () => openSubpage('setup') },
      ] },
      setup: { heading: 'Setup', icon: WRENCH, back: 'main', buttons: [
        { name: 'Guide Setup', about: 'Configure the general settings for your program guide.', press: () => openSubpage('guide') },
        { name: 'Favorite Lists Setup', about: 'Add and remove your favorite channels.', press: () => openFavoritesSetup() },
        { name: 'Guide Colors Setup', about: 'Choose the colors for your program guide.',
          press: () => openSubpage('colors', palettes.findIndex(palette => palette.key === keptPalette())) },
        { name: 'Cable Box Setup', about: 'Configure the general settings for your cable box.', press: () => openSubpage('cableBox') },
        { name: 'Comments and Reactions', about: 'Choose what viewers add to the picture.', press: () => openSubpage('comments') },
        { name: 'Audio Setup', about: 'Adjust the sound of your programs.', press: () => openSubpage('audio') },
      ] },
      search: { heading: 'Search Menu', icon: cableMagnifierPath(), back: 'main', buttons: [
        { name: 'TV Title Search', about: 'Find a program by entering any part of a title.', icon: cableMagnifierPath(), press: () => openTitleSearch() },
        LISTINGS_BY_CHANNEL,
      ] },
      guide: { heading: 'Guide Setup', icon: WRENCH, back: 'setup', buttons: guideSettings },
      cableBox: { heading: 'Cable Box Setup', icon: WRENCH, back: 'setup', buttons: [
        { name: 'Aspect Ratio', about: 'Choose the shape of your screen.', choices: aspects.map(aspect => aspect.name),
          get chosen() { return aspects.findIndex(aspect => aspect.key === keptAspect()); }, change: index => changeAspect(aspects[index].key) },
        { name: 'Clock', about: 'Choose 12-hour or 24-hour times.', choices: ['12-Hour', '24-Hour'],
          get chosen() { return isClock24() ? 1 : 0; }, change: index => changeClock24(index === 1) },
        { name: 'Sleep Timer', choices: sleepTimer.choices,
          get about() {
            const left = sleepTimer.minutesLeft();
            return 'Turn off after a set time.' + (left ? ' ' + left + (left === 1 ? ' minute' : ' minutes') + ' left.' : '');
          },
          get chosen() { return sleepTimer.chosenIndex(); }, change: sleepTimer.choose },
        ...screenTimeSettings,
        { name: 'Keybindings', about: 'Change the keys of your cable box.', pressLabel: 'Change', press: () => openKeybindings() },
        ...mouseSettings,
        ...startupSettings,
        ...reminderSettings,
        ...subtitleSettings,
      ] },
      comments: { heading: 'Comments and Reactions', icon: WRENCH, back: 'setup', buttons: commentSettings },
      audio: { heading: 'Audio Setup', icon: WRENCH, back: 'setup', buttons: audioSettings },
      advancedAudio: { heading: 'Advanced Audio', icon: WRENCH, back: 'audio', buttons: advancedAudioSettings },
      colors: { heading: 'Guide Colors Setup', back: 'setup',
        highlight: button => previewPalette(button.key), leave: () => previewPalette(keptPalette()),
        buttons: palettes.map(({ key, name }) => ({ key, name, about: `Change your guide's color palette to ${name}.`, press: () => keepPalette(key) })) },
    };

    const node = (tag, className, text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text != null) element.textContent = text;
      return element;
    };
    function icon(path) {
      const svg = document.createElementNS(SVG, 'svg');
      svg.setAttribute('viewBox', '0 0 24 24');
      svg.setAttribute('aria-hidden', 'true');
      const shape = document.createElementNS(SVG, 'path');
      shape.setAttribute('d', path);
      shape.setAttribute('fill', 'currentColor');
      svg.appendChild(shape);
      return svg;
    }

    let menu = null, parts = null, page = 'main', selected = 0, refreshTimer = 0;
    const backHighlights = [];
    function ensureMenu() {
      if (menu || !document.body) return menu;
      const style = document.createElement('style');
      style.textContent = MENU_CSS;
      root.appendChild(style);
      parts = {
        clock: node('span', 'delve-cablebox-main-clock'),
        heading: node('div', 'delve-cablebox-main-heading'),
        item: node('div', 'delve-cablebox-main-item'),
        about: node('div', 'delve-cablebox-main-text'),
        buttons: node('div', 'delve-cablebox-main-buttons'),
        more: node('div', 'delve-cablebox-main-more'),
        keyLine: node('div', 'delve-cablebox-key-line'),
      };
      const logo = node('img', 'delve-cablebox-main-logo');
      logo.src = LOGO_URL;
      logo.alt = '';
      const bar = node('div', 'delve-cablebox-main-bar');
      bar.append(node('span', 'delve-cablebox-main-name', 'Spelunkr'), parts.clock, logo);
      const about = node('div', 'delve-cablebox-main-about');
      about.append(parts.heading, parts.item, parts.about);
      const panel = node('div', 'delve-cablebox-main-panel');
      panel.append(bar, about);
      menu = node('div', 'delve-cablebox-main');
      menu.hidden = true;
      const lower = node('div', 'delve-cablebox-main-lower');
      lower.append(parts.buttons, parts.more);
      menu.append(panel, lower, parts.keyLine);
      document.body.appendChild(menu);
      return menu;
    }
    const iconAndName = (path, name) => path ? [icon(path), node('span', '', name)] : [node('span', '', name)];
    function showPage(name, highlight = 0) {
      page = name;
      selected = highlight;
      shownSheet = -1;
      parts.heading.replaceChildren(...iconAndName(PAGES[page].icon, PAGES[page].heading));
      highlightChanged();
    }
    function openSubpage(name, highlight = 0) {
      backHighlights.push(selected);
      showPage(name, Math.max(0, highlight));
    }
    const isSettingsPage = () => PAGES[page].buttons.some(button => button.choices);
    const sheetSize = () => (isSettingsPage() && PAGES[page].buttons.length > SETTINGS_ON_ONE_SHEET ? SETTINGS_PER_SHEET : SHEET_SIZE);
    function point(index) {
      if (selected === index) return;
      selected = index;
      highlightChanged();
    }
    // Another sheet, with the highlight in the same place or on its last button.
    function turnPage(direction) {
      const last = PAGES[page].buttons.length - 1, sheet = shownSheet + direction;
      if (sheet >= 0 && sheet <= Math.floor(last / sheetSize())) point(Math.min(last, selected + direction * sheetSize()));
    }
    function settingRow(setting, index) {
      const { name, choices, chosen, pressLabel } = setting;
      const arrow = (symbol, available, step) => cableMouseTarget(node('span', available ? '' : 'delve-cablebox-main-arrow--off', symbol),
        { point: () => point(index), press: () => changeSetting(setting, step) });
      const row = node('div', 'delve-cablebox-main-setting');
      row.append(node('span', '', name + ':'), arrow('◀', !!choices && chosen > 0, -1),
        node('div', 'delve-cablebox-main-button', choices ? choices[chosen] : pressLabel), arrow('▶', !!choices && chosen < choices.length - 1, 1));
      return row;
    }
    // Buttons are drawn a sheet at a time; More Choices points to the other sheets.
    let shownSheet = -1;
    function drawSheet(sheet) {
      const buttons = PAGES[page].buttons;
      const lastSheet = Math.ceil(buttons.length / sheetSize()) - 1;
      shownSheet = sheet;
      parts.buttons.replaceChildren(...buttons.slice(sheet * sheetSize(), (sheet + 1) * sheetSize())
        .map((button, offset) => {
          const index = sheet * sheetSize() + offset;
          const element = isSettingsPage() ? settingRow(button, index) : node('div', 'delve-cablebox-main-button', button.name);
          return cableMouseTarget(element, { point: () => point(index) });
        }));
      parts.more.hidden = lastSheet === 0;
      cableMouseTarget(parts.more, { press: () => (sheet === lastSheet ? point(0) : turnPage(1)) });
      const arrow = node('span', 'delve-cablebox-main-more-arrow');
      arrow.classList.toggle('delve-cablebox-main-more-arrow--up', sheet === lastSheet);
      parts.more.replaceChildren(node('span', '', 'More'), arrow, node('span', '', 'Choices'));
    }
    function drawKeyLine() {
      const { choices, press } = PAGES[page].buttons[selected];
      const hints = !isSettingsPage() ? [['Move', ['up', 'left', 'down', 'right']], ['Select', ['select'], 'left']]
        : [['Move', ['up', 'down']], ...(choices ? [['Change', ['left', 'right'], 'left']] : []), ...(press ? [['Press', ['select'], 'left']] : [])];
      const closes = !PAGES[page].back || !backHighlights.length;
      keyLines.draw(parts.keyLine, { hints, escape: closes ? 'Close' : 'Back', hasPages: hasPages() });
    }
    function highlightChanged() {
      if (PAGES[page].highlight) PAGES[page].highlight(PAGES[page].buttons[selected]);
      render();
    }
    function render() {
      if (!isOpen()) return;
      const button = PAGES[page].buttons[selected];
      parts.clock.textContent = cableTimeNow();
      parts.item.replaceChildren(...iconAndName(button.icon, button.name));
      parts.about.textContent = button.about;
      const sheet = Math.floor(selected / sheetSize());
      if (sheet !== shownSheet || isSettingsPage()) drawSheet(sheet);   // a setting can change by itself
      parts.buttons.querySelectorAll('.delve-cablebox-main-button').forEach((element, index) =>
        element.classList.toggle('delve-cablebox-main-button--on', sheet * sheetSize() + index === selected));
      drawKeyLine();
    }
    function open(options) {
      if (!ensureMenu()) return;
      root.classList.add('delve-cablebox-main-open');
      menu.hidden = false;
      backHighlights.length = 0;
      showPage(options && options.page || 'main', options && options.highlight);
      clearInterval(refreshTimer);
      refreshTimer = setInterval(render, REFRESH_MS);
    }
    function close() {
      if (isOpen() && PAGES[page].leave) PAGES[page].leave();
      clearInterval(refreshTimer);
      root.classList.remove('delve-cablebox-main-open');
      if (menu) menu.hidden = true;
    }
    const isOpen = () => !!menu && !menu.hidden;

    // A key while the menu is open: arrows move through the grid, Up and Down across sheets; Left and Right stay in the row.
    const MOVES = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLUMNS, ArrowDown: COLUMNS };
    function changeSetting(setting, step) {
      const next = setting.chosen + step;
      if (!setting.choices[next]) return;
      setting.change(next);
      render();
    }
    function key(name) {
      const { back, buttons } = PAGES[page];
      if (name === 'Escape') {
        if (!back || !backHighlights.length) close();
        else {
          if (PAGES[page].leave) PAGES[page].leave();
          showPage(back, backHighlights.pop());
        }
      } else if (name === 'PageUp' || name === 'PageDown') {
        turnPage(name === 'PageDown' ? 1 : -1);
      } else if (buttons[selected].choices && (name === 'ArrowLeft' || name === 'ArrowRight')) {
        changeSetting(buttons[selected], MOVES[name]);
      } else if (isSettingsPage() && name in MOVES) {   // one setting to a row
        if (name === 'ArrowLeft' || name === 'ArrowRight') return;
        const next = selected + Math.sign(MOVES[name]);
        if (buttons[next]) { selected = next; highlightChanged(); }
      } else if (name in MOVES) {
        let next = selected + MOVES[name];
        const last = buttons.length - 1;
        if (next > last && Math.floor(last / sheetSize()) > shownSheet) next = last;   // a lone button on the next sheet
        const sameRow = Math.floor(next / COLUMNS) === Math.floor(selected / COLUMNS);
        if (next >= 0 && next < buttons.length && (Math.abs(MOVES[name]) === COLUMNS || sameRow)) { selected = next; highlightChanged(); }
      } else if (name === 'Enter' && buttons[selected].press) buttons[selected].press();
    }
    const hasPages = () => PAGES[page].buttons.length > sheetSize();
    const hasButton = () => PAGES[page].buttons.some(button => button.press);
    const repeats = name => (name === 'ArrowLeft' || name === 'ArrowRight') && !!PAGES[page].buttons[selected].repeats;
    return { open, openSubpage, close, isOpen, isSettingsPage, hasPages, hasButton, turnPage, repeats, key, render };
  }
  // Listing lines with a clock, on a 24-unit square.
  function cableListingsClockPath() {
    const lines = 'M1 4.8H20.1V7H8.3V5.9H7.3V7H1zM1 8.4H7.3V10.6H1zM8.3 8.4H13.4A6.9 6.9 0 0 0 11.2 10.6H8.3z'
      + 'M1 12H7.3V14.2H1zM8.3 12H10.6A6.9 6.9 0 0 0 10.2 14.2H8.3zM1 15.5H7.3V17.7H1zM8.3 15.5H10.3A6.9 6.9 0 0 0 11.1 17.7H8.3z';
    const clock = 'M17.1 8.6a5.6 5.6 0 1 0 0 11.2a5.6 5.6 0 1 0 0-11.2zM16.3 10h1.6v4.4l-2.9 2.9-1.1-1.1 2.4-2.4z';
    return lines + clock;
  }

  // ---------------------------------------------------------------------------
  // Cable box channel number input: typed digits tune a channel, or highlight it in the guide. They show in the channel
  // banner while watching and in a box at the top center over the guide. Keys come from 14-cablebox.js.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableChannelInput({ maxDigits, channelNumbered, watch, banner, guide }) {
    const ENTRY_MS = 2000;
    const MESSAGE_MS = 3000;
    const UNAVAILABLE = 'Channel not available';
    const INPUT_CSS = `
.delve-cablebox-input {
  --u: var(--cb-u);
  position: fixed; top: calc(var(--cb-top) + var(--u) * 4); left: var(--cb-center-x); transform: translateX(-50%); z-index: 2147483646; visibility: visible !important;
  box-sizing: border-box; min-width: calc(var(--u) * 24); padding: calc(var(--u) * 1.6) calc(var(--u) * 3); white-space: nowrap; text-align: center;
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.2 var(--cb-font);
  background: linear-gradient(var(--cb-info-light), var(--cb-info-dark)); border: calc(var(--u) * 0.5) solid var(--cb-line);
}
.delve-cablebox-input[hidden] { display: none; }
.delve-cablebox-input-number { font-size: var(--cb-size-name); line-height: 1; }
`;

    let box = null, numberText, messageText;
    function showBox(number, message) {
      if (!box) {
        const style = document.createElement('style');
        style.textContent = INPUT_CSS;
        root.appendChild(style);
        box = document.createElement('div');
        box.className = 'delve-cablebox-input';
        numberText = document.createElement('div');
        numberText.className = 'delve-cablebox-input-number';
        messageText = document.createElement('div');
        box.append(numberText, messageText);
        document.body.appendChild(box);
      }
      numberText.textContent = number;
      messageText.textContent = message;
      box.hidden = false;
    }

    let digits = '', showing = false, timer = 0;
    function show(number, message) {
      showing = true;
      if (guide.isOpen()) showBox(number, message);
      else banner.showInput(number, message);
    }
    function cancel() {
      if (!showing) return;
      clearTimeout(timer);
      digits = '';
      showing = false;
      if (box) box.hidden = true;
      banner.hide();
    }
    function addDigit(digit) {
      clearTimeout(timer);
      digits += digit;
      show(digits.padEnd(maxDigits, '-'), '');
      if (digits.length === maxDigits) finish();
      else timer = setTimeout(finish, ENTRY_MS);
    }
    function finish() {
      const number = digits, channel = channelNumbered(Number(number));
      cancel();
      if (!channel) {
        show(number, UNAVAILABLE);
        timer = setTimeout(cancel, MESSAGE_MS);
      } else if (guide.isOpen()) guide.highlight(channel);
      else watch(channel);
    }

    // True when the key was used. Any other key drops the number and does its usual job.
    function key(name) {
      if (/^\d$/.test(name)) {
        addDigit(name);
        return true;
      }
      if (name === 'Enter' && digits) {
        finish();
        return true;
      }
      const cancelled = name === 'Escape' && showing;
      cancel();
      return cancelled;
    }
    return { key, cancel };
  }

  // ---------------------------------------------------------------------------
  // Cable box guide rows: the time row and the channel rows by three half-hours, with the highlighted program or
  // channel and the moves between them. The guide (06) and the mini-guide (12) each
  // make their own set.
  // 14-cablebox.js returns before this file runs; the guides call this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function createCableGuideRows({ doubleRowCount, guideSetup, schedule, seriesTitles, visibleChannels, currentChannelId, favorites, hasReminder, onDetails }) {
    const COLUMNS = 3;
    const COLUMN_MS = 30 * 60 * 1000;
    const WINDOW_MS = COLUMNS * COLUMN_MS;
    const CHANNEL_COLUMN = 20.5, END_COLUMN = 7.6;   // % of the guide width
    const END_SHARE = END_COLUMN / (100 - CHANNEL_COLUMN - END_COLUMN);   // the end column, as a share of the listings
    const AHEAD_MS = 24 * 3600 * 1000;
    const ROWS_CSS = `
.delve-cablebox-guide-times, .delve-cablebox-guide-row { display: grid; grid-template-columns: ${CHANNEL_COLUMN}% 1fr ${END_COLUMN}%; }
.delve-cablebox-guide-times { align-items: center; background: var(--cb-bar); border-top: var(--cb-divider-width) solid var(--cb-divider); line-height: 1; min-height: 0; }
.delve-cablebox-guide-day { text-align: center; }
.delve-cablebox-guide-labels { display: grid; grid-template-columns: repeat(${COLUMNS}, 1fr); text-align: center; }
.delve-cablebox-guide-labels > span, .delve-cablebox-guide-arrow {
  position: relative; left: calc((var(--cb-tick-width) + var(--cb-line-width)) / -2);   /* centered on the program lines */
  border-left: var(--cb-tick-width) solid; line-height: calc(var(--u) * 4.2);
}
.delve-cablebox-guide-arrow { height: calc(var(--u) * 4.2); }
.delve-cablebox-guide-arrow::before {
  content: ''; position: absolute; left: calc(var(--u) * 1.1); top: calc(var(--u) * 0.95); width: calc(var(--u) * 1.25); height: calc(var(--u) * 2.3);
  background: currentColor; clip-path: polygon(0 0, 100% 50%, 0 100%);
}
.delve-cablebox-guide-rows {
  display: grid; gap: var(--cb-line-width) 0; padding: var(--cb-line-width) 0; line-height: 1.02; min-height: 0;
  background: linear-gradient(to right, var(--cb-bar) ${CHANNEL_COLUMN}%, var(--cb-line) 0);   /* the lines between rows */
}
.delve-cablebox-guide-row { min-height: 0; }
.delve-cablebox-guide-channel-icon { flex: none; width: calc(var(--u) * 6.4); height: calc(var(--u) * 6.4); }
.delve-cablebox-guide-channel-text { flex: 1; min-width: 0; }
.delve-cablebox-guide-channel-text {
  white-space: nowrap; overflow: hidden; padding: 0.1em 0; text-shadow: 0.015em 0, -0.015em 0, 0 0.015em, 0 -0.015em;   /* between regular and bold; a text stroke leaves gaps in the 5s */
  --8s-ls: 0.015em; letter-spacing: var(--8s-ls);   /* the site's theme sets every element's spacing from --8s-ls */
}
.delve-cablebox-guide-channel-name { display: inline-block; }
.delve-cablebox-guide-channel {
  display: flex; align-items: center; gap: calc(var(--u) * 0.8); text-align: center; line-height: 1.02;
  background: var(--cb-channel); color: var(--cb-channel-text); text-shadow: none;
  padding: 0 calc(var(--cb-edge-width) + var(--u) * 0.8) 0 var(--cb-edge-width); overflow: hidden;
  border-right: var(--cb-edge-width) solid var(--cb-bar); box-shadow: inset calc(var(--cb-edge-width) * -1) 0 var(--cb-channel-edge);
}
.delve-cablebox-guide-channel--on { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
.delve-cablebox-guide-cells { position: relative; background: var(--cb-line); }
.delve-cablebox-guide-cell {
  position: absolute; top: 0; bottom: 0; box-sizing: border-box; display: flex; align-items: center; padding: 0 var(--cb-cell-indent);
  background: var(--cb-program); border-right: var(--cb-line-width) solid var(--cb-line); overflow: hidden;
}
.delve-cablebox-guide-cell > span { display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow: hidden; text-overflow: ellipsis; padding: 0.1em 0; }   /* room for the tails of letters */
.delve-cablebox-guide-cell--past-end { border-right: 0; }
.delve-cablebox-guide-break { position: absolute; top: 0; bottom: 0; background: var(--cb-divider); }
.delve-cablebox-guide-rows--single .delve-cablebox-guide-cell > span { -webkit-line-clamp: 1; padding: 0; }
.delve-cablebox-guide-rows--single .delve-cablebox-guide-channel-icon { width: calc(var(--u) * 3.8); height: calc(var(--u) * 3.8); }
.delve-cablebox-guide-rows--single .delve-cablebox-guide-channel-text { display: flex; gap: 0.4em; padding: 0; text-align: left; }
.delve-cablebox-guide-rows--single .delve-cablebox-guide-channel-name-space { flex: 1; min-width: 0; overflow: hidden; }
.delve-cablebox-guide-cell { container-type: inline-size; }
@container (max-width: 4ch) {
  .delve-cablebox-guide-cell > span { font-size: 0; margin-left: calc(-1 * var(--cb-cell-indent)); overflow: visible; }   /* a dash from the cell line replaces the title */
  .delve-cablebox-guide-cell > span::before {
    content: ''; display: block; width: calc(var(--u) * 2.65); height: var(--cb-line-width);
    background: var(--cb-line); transform: translateY(var(--u));
  }
  .delve-cablebox-guide-cell--on > span::before { background: currentColor; }
}
.delve-cablebox-guide-cell--movie { background: var(--cb-movie); }
.delve-cablebox-guide-cell--marathon { background: var(--cb-marathon); }
/* TV-MA, and a tape whose archive.org server is offline */
.delve-cablebox-guide-cell--mature { background: var(--cb-mature); }
.delve-cablebox-guide-cell--offline { background: var(--cb-offline); color: var(--cb-offline-text); }
.delve-cablebox-guide-cell--on { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
.delve-cablebox-guide-bell { width: 0.8em; height: 0.9em; margin-right: 0.3em; vertical-align: -0.1em; }
.delve-cablebox-guide-heart { width: 0.75em; height: 0.75em; margin-left: 0.3em; }
.delve-cablebox-guide-blank { background: var(--cb-bar); margin-bottom: calc(var(--cb-line-width) * -1); }   /* below the last of fewer channels than rows, over the bottom line */
.delve-cablebox-guide-end { background: var(--cb-program); }
`;

    const clockTime = cableClockTime;
    const halfHourFloor = ms => Math.floor(ms / COLUMN_MS) * COLUMN_MS;
    const node = (tag, className, text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text != null) element.textContent = text;
      return element;
    };

    const parts = {
      day: node('span', 'delve-cablebox-guide-day'),
      labels: node('div', 'delve-cablebox-guide-labels'),
      rows: node('div', 'delve-cablebox-guide-rows'),
    };
    const times = node('div', 'delve-cablebox-guide-times');
    times.append(parts.day, parts.labels, cableMouseTarget(node('span', 'delve-cablebox-guide-arrow'), { press: scrollLater }));
    function addStyle() {
      if (root.querySelector('.delve-cablebox-guide-rows-style')) return;
      const style = document.createElement('style');
      style.className = 'delve-cablebox-guide-rows-style';
      style.textContent = ROWS_CSS;
      root.appendChild(style);
    }

    // channels: the visible channels when the guide opened; top: the first row's index; row: the highlighted one;
    // windowStart: the first column's time; focus: a time inside the highlighted program;
    // onChannel: the channel cell is highlighted instead.
    let channels = [], top = 0, row = 0, windowStart = 0, focus = 0, onChannel = false;
    const rowCount = () => doubleRowCount * (guideSetup.isSingleHeight() ? 2 : 1);
    const firstColumn = () => halfHourFloor(Date.now());
    const lastStart = () => firstColumn() + AHEAD_MS;
    const hasPages = () => channels.length > rowCount();
    const lastTop = () => Math.max(0, channels.length - rowCount());   // the list ends on a full screen
    const selectedChannel = () => channels[top + row] || null;
    function openAt(index) {
      top = Math.min(index, lastTop());
      row = index - top;
    }
    function scrollTo(index) {
      if (index < top) top = index;
      else if (index >= top + rowCount()) top = index - rowCount() + 1;
      row = index - top;
    }
    const listedPrograms = (channel, from, to) => schedule.programs(channel.id, from, to, { groupMarathons: guideSetup.groupsMarathons() });
    function programAt(channel, time) {
      const list = listedPrograms(channel, time, time + 1);
      return list.find(program => program.start <= time) || null;
    }
    const selectedProgram = () => (selectedChannel() && !onChannel ? programAt(selectedChannel(), focus) : null);
    // A program lasts until the next one starts, or with breaks shown until its own end. A break on now is not shown.
    function shownEnd(program) {
      const isOnBreak = program.airEnd <= Date.now() && program.end > Date.now();
      return guideSetup.showsBreaks() && !isOnBreak ? program.airEnd : program.end;
    }
    function programToOpen() {
      const program = selectedProgram();
      return program && { ...program, end: shownEnd(program) };
    }

    const isLoading = () => !channels.length || !schedule.isReady();
    let comparison = guideSetup.channelComparison();   // renewed when the guide opens, so the order holds while it is open
    function startAtCurrentChannel() {
      channels = visibleChannels().slice().sort(comparison);
      openAt(Math.max(0, channels.findIndex(channel => channel.id === currentChannelId())));
    }
    function startNow() {
      comparison = guideSetup.channelComparison();
      startAtCurrentChannel();
      windowStart = firstColumn();
      focus = Date.now();
      onChannel = false;
    }
    // The row's programs. The site's schedule may leave out one that just finished: an untitled block stands in for it.
    function rowPrograms(channel, windowEnd) {
      const programs = listedPrograms(channel, windowStart, windowEnd);
      const first = programs[0];
      if (first && first.start > windowStart && first.start <= Date.now()) programs.unshift({ title: '', start: windowStart, end: first.start, airEnd: first.start });
      return programs;
    }
    // Places a block of the row; true when it runs on into the end column.
    function place(block, from, until) {
      const windowEnd = windowStart + WINDOW_MS;
      const start = Math.max(from, windowStart), pastEnd = !(until <= windowEnd);
      block.style.left = (start - windowStart) / WINDOW_MS * 100 + '%';
      block.style.width = (((pastEnd ? windowEnd : until) - start) / WINDOW_MS + (pastEnd ? END_SHARE : 0)) * 100 + '%';
      return pastEnd;
    }
    let drawnRowCount = 0;
    function fitRowCount() {
      if (drawnRowCount === rowCount()) return;
      drawnRowCount = rowCount();
      parts.rows.style.gridTemplateRows = 'repeat(' + drawnRowCount + ', minmax(0, 1fr))';
      parts.rows.classList.toggle('delve-cablebox-guide-rows--single', guideSetup.isSingleHeight());
      const index = top + row;
      top = Math.min(top, lastTop());
      scrollTo(index);
    }
    function render() {
      if (!channels.length) startAtCurrentChannel();   // opened before the lineup arrived
      fitRowCount();
      const now = new Date();
      if (windowStart < firstColumn()) windowStart = firstColumn();
      if (focus < Date.now()) focus = Date.now();
      const windowEnd = windowStart + WINDOW_MS;
      const startDay = new Date(windowStart).toDateString();
      parts.day.textContent = startDay === now.toDateString() ? 'Today' : 'Tomorrow';
      parts.labels.replaceChildren(...Array.from({ length: COLUMNS }, (_, column) => node('span', '', clockTime(new Date(windowStart + column * COLUMN_MS)))));

      if (isLoading()) { parts.rows.replaceChildren(); return; }

      const program = selectedProgram();
      const rows = [];
      for (let offset = 0; offset < Math.min(drawnRowCount, channels.length); offset++) {
        const rowChannel = channels[top + offset];
        const line = node('div', 'delve-cablebox-guide-row');
        const name = node('div', 'delve-cablebox-guide-channel');
        name.classList.toggle('delve-cablebox-guide-channel--on', offset === row && onChannel);
        cableMouseTarget(name, { point: () => { row = offset; onChannel = true; onDetails(); }, highlightsFirst: true });
        const icon = cableChannelIcon(rowChannel, 'delve-cablebox-guide-channel-icon');
        if (icon) name.appendChild(icon);
        const text = node('div', 'delve-cablebox-guide-channel-text');
        const number = node('div', '', cableChannelNumber(rowChannel));
        if (favorites.has(rowChannel.id)) number.appendChild(cableHeartMark('delve-cablebox-guide-heart'));
        const nameSpace = node('div', 'delve-cablebox-guide-channel-name-space');
        nameSpace.append(node('span', 'delve-cablebox-guide-channel-name', rowChannel.name));
        text.append(number, nameSpace);
        name.appendChild(text);
        const cells = node('div', 'delve-cablebox-guide-cells');
        for (const shown of rowPrograms(rowChannel, windowEnd)) {
          const programEnd = shownEnd(shown);
          if (programEnd < shown.end && programEnd < windowEnd) {
            const gap = node('div', 'delve-cablebox-guide-break');
            place(gap, programEnd, shown.end);
            cells.appendChild(gap);
          }
          if (programEnd <= windowStart) continue;
          const cell = node('div', 'delve-cablebox-guide-cell');
          cell.classList.toggle('delve-cablebox-guide-cell--past-end', place(cell, shown.start, programEnd));   // no line at the edge
          const finished = shown.end <= now;
          if (!finished) {
            cell.classList.toggle('delve-cablebox-guide-cell--movie', schedule.isMovieTitle(rowChannel, shown.title, onDetails));
            cell.classList.toggle('delve-cablebox-guide-cell--marathon', !!shown.shows);
            const notice = shown.shows ? '' : schedule.programNotice(rowChannel, shown.title, onDetails);
            if (notice) cell.classList.add('delve-cablebox-guide-cell--' + notice);
            const title = node('span', '', shown.shows ? shown.title : seriesTitles.shown(rowChannel, shown.title, onDetails).title);
            if (hasReminder(rowChannel, shown)) title.prepend(cableBellMark('delve-cablebox-guide-bell'));
            cell.appendChild(title);
            cableMouseTarget(cell, { point: () => pointAt(offset, shown), highlightsFirst: true });
          }
          if (offset === row && program && shown.start === program.start) cell.classList.add('delve-cablebox-guide-cell--on');
          cells.appendChild(cell);
        }
        line.append(name, cells, node('div', 'delve-cablebox-guide-end'));
        rows.push(line);
      }
      if (rows.length < drawnRowCount) {
        const blank = node('div', 'delve-cablebox-guide-blank');
        blank.style.gridRow = rows.length + 1 + ' / -1';
        rows.push(blank);
      }
      parts.rows.replaceChildren(...rows);
      parts.rows.querySelectorAll('.delve-cablebox-guide-channel-name').forEach(scrollLongCableName);
    }

    function pointAt(offset, program) {
      row = offset;
      onChannel = false;
      focus = Math.max(program.start, windowStart, Date.now());
      onDetails();
    }
    // The arrow after the times: half an hour later.
    function scrollLater() {
      if (isLoading() || windowStart + WINDOW_MS >= lastStart()) return;
      windowStart += COLUMN_MS;
      focus = Math.max(focus, windowStart);
      onDetails();
    }

    // Left / Right: the program before or after the highlighted one, scrolling the half-hours at the edges.
    // Left of the program on now is the channel cell.
    function moveAcross(direction) {
      const channel = selectedChannel();
      if (!channel) return;
      if (onChannel) {
        onChannel = direction < 0;
        return;
      }
      const program = selectedProgram();
      let target;
      if (direction > 0) {
        const next = program && Number.isFinite(program.end) ? programAt(channel, program.end) : null;
        target = next ? next.start : (program && Number.isFinite(program.end) ? program.end : focus + COLUMN_MS);
        if (target >= lastStart()) return;
      } else {
        if ((program ? program.start : focus) <= Date.now()) {
          onChannel = true;
          return;
        }
        const previous = program ? programAt(channel, program.start - 1) : null;
        target = previous ? Math.max(previous.start, Date.now()) : Math.max(focus - COLUMN_MS, Date.now());
        if (program && target >= program.start) return;
      }
      focus = target;
      while (focus >= windowStart + WINDOW_MS) windowStart += COLUMN_MS;
      while (focus < windowStart && windowStart > firstColumn()) windowStart -= COLUMN_MS;
    }
    // Down from the last channel goes to the first, and Up from the first to the last.
    function moveDown(step) {
      if (channels.length) scrollTo((top + row + step + channels.length) % channels.length);
    }
    function turnPage(direction) {
      const end = direction > 0 ? lastTop() : 0;
      if (top === end) top = lastTop() - end;   // the other end
      else top = Math.max(0, Math.min(top + direction * rowCount(), lastTop()));
    }

    // A typed channel number: that channel becomes the top row, or as near it as the end of the list allows, at the same time of day.
    function highlight(channel) {
      const index = channels.findIndex(candidate => candidate.id === channel.id);
      if (index === -1) startAtCurrentChannel();
      else openAt(index);
    }

    // Reads the channels again; when the highlighted one is gone, the next one takes its place, or the last.
    function refreshChannels() {
      const fromHighlighted = channels.slice(top + row);
      channels = visibleChannels().slice().sort(comparison);
      const next = channels.indexOf(fromHighlighted.find(channel => channels.includes(channel)));
      top = Math.min(top, lastTop());
      scrollTo(next === -1 ? Math.max(0, channels.length - 1) : next);
    }

    // After switching to another list: the highlighted channel stays, or the next one in the list takes its place.
    function changeList() {
      const fromHighlighted = [...channels.slice(top + row), ...channels.slice(0, top + row)];
      startAtCurrentChannel();
      const index = channels.indexOf(fromHighlighted.find(channel => channels.includes(channel)));
      if (index !== -1) openAt(index);
    }

    // True when the key moved the highlight.
    function move(name) {
      if (name === 'ArrowUp') moveDown(-1);
      else if (name === 'ArrowDown') moveDown(1);
      else if (name === 'PageUp') turnPage(-1);
      else if (name === 'PageDown') turnPage(1);
      else if (name === 'ArrowLeft') moveAcross(-1);
      else if (name === 'ArrowRight') moveAcross(1);
      else return false;
      return true;
    }
    return { times, list: parts.rows, addStyle, startNow, isLoading, hasPages, render, highlight, refreshChannels, changeList, move, selectedChannel, selectedProgram: programToOpen, isOnChannel: () => onChannel };
  }

  // A name wider than its space slides to its end and back, with the timing of the site's own guide.
  function scrollLongCableName(name) {
    const NAME_SCROLL_MS = 4000;
    const space = name.parentElement;
    let overflow = 0, scrolling = null;
    function fit() {
      const newOverflow = Math.max(0, name.offsetWidth - space.clientWidth);
      if (newOverflow === overflow) return;
      overflow = newOverflow;
      if (scrolling) scrolling.cancel();
      scrolling = null;
      if (!overflow) return;
      const start = 'translateX(0)', end = 'translateX(' + -overflow + 'px)';
      scrolling = name.animate([
        { transform: start, offset: 0 }, { transform: start, offset: 0.2 }, { transform: end, offset: 0.45 },
        { transform: end, offset: 0.55 }, { transform: start, offset: 0.8 }, { transform: start, offset: 1 },
      ], { duration: NAME_SCROLL_MS, iterations: Infinity });
      scrolling.startTime = 0;   // one shared clock, so redrawing the rows doesn't restart it
    }
    fit();
    const sizeObserver = new ResizeObserver(fit);
    sizeObserver.observe(name);
    sizeObserver.observe(space);
  }

  // ---------------------------------------------------------------------------
  // Cable box mini-guide: the guide's time row and two channel rows (four at single height) and a key line along the
  // bottom while the channel keeps playing. It closes after Mini-Guide Time without a key. Keys come from 14-cablebox.js.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableMiniGuide({ schedule, seriesTitles, guideSetup, visibleChannels, currentChannelId, favorites, hasReminder, keyLines, screenTimes, watch, showInfo, isCovered }) {
    const ROWS = 2;
    const TICK_MS = 1000;
    const MINI_CSS = `
.delve-cablebox-mini {
  --u: var(--cb-u);
  position: fixed; left: var(--cb-left); right: var(--cb-right); bottom: var(--cb-bottom); z-index: 2147483646; visibility: visible !important;
  display: grid; grid-template-rows: calc(var(--u) * 5.7) calc(var(--u) * 17.93);
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.2 var(--cb-font); text-align: left;
}
.delve-cablebox-mini > .delve-cablebox-key-line { height: calc(var(--u) * 6.6); }
.delve-cablebox-mini[hidden], html:is(.delve-cablebox-program-open, .delve-cablebox-airtimes-open, .delve-cablebox-list-open) .delve-cablebox-mini { display: none; }
`;

    const rows = createCableGuideRows({ doubleRowCount: ROWS, guideSetup, schedule, seriesTitles, visibleChannels, currentChannelId, favorites, hasReminder, onDetails: render });
    let strip = null, keyLine = null, idleSince = 0, tickTimer = 0;
    function ensureStrip() {
      if (strip || !document.body) return strip;
      const style = document.createElement('style');
      style.textContent = MINI_CSS;
      root.appendChild(style);
      rows.addStyle();
      strip = document.createElement('div');
      strip.className = 'delve-cablebox-mini';
      strip.hidden = true;
      keyLine = document.createElement('div');
      keyLine.className = 'delve-cablebox-key-line';
      strip.append(rows.times, rows.list, keyLine);
      document.body.appendChild(strip);
      return strip;
    }

    const isOpen = () => !!strip && !strip.hidden;
    const keepOpen = () => { idleSince = Date.now(); };
    function render() {
      if (!isOpen()) return;
      rows.render();
      keyLines.drawGuideKeys(keyLine, { hintIfRoom: ['Full Guide', ['guide']], hasPages: rows.hasPages() });
    }
    function tick() {
      if (isCovered()) keepOpen();
      else if (Date.now() - idleSince >= screenTimes.miniGuideMs()) close();
      else render();
    }
    // Does nothing until the channels and listings are in.
    function open() {
      if (!ensureStrip()) return false;
      rows.startNow();
      if (rows.isLoading()) return false;
      strip.hidden = false;
      render();
      keepOpen();
      clearInterval(tickTimer);
      tickTimer = setInterval(tick, TICK_MS);
      schedule.load().then(render);
      return true;
    }
    function close() {
      clearInterval(tickTimer);
      if (strip) strip.hidden = true;
    }
    function highlight(channel) {
      rows.highlight(channel);
      render();
    }

    // True when the mini-guide used the key.
    function key(name) {
      const channel = rows.selectedChannel();
      if (name === 'Escape') close();
      else if (name === 'Enter') { close(); watch(channel); }
      else if (name === 'Info') showInfo(channel, rows.selectedProgram());
      else if (rows.move(name)) render();
      else return false;
      return true;
    }
    schedule.onUpdate(render);
    return { open, close, isOpen, keepOpen, highlight, key, render };
  }

  // ---------------------------------------------------------------------------
  // Cable box volume: + and - change it in 20 steps, M mutes. Shown over everything on every Cable box screen, like an old
  // television set: green text and bars at the bottom center, and a speaker with an X at the top right while muted
  // or while the browser blocks the sound, then with a message beside it.
  // It moves the site's own (hidden) volume slider; keys come from 14-cablebox.js.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableVolume({ keptVolume, keepVolume, keptMuted, keepMuted, turnSoundOn }) {
    const STEPS = 20;
    const SHOW_MS = 3000;
    const VOLUME_CSS = `
.delve-cablebox-volume {
  --u: var(--cb-u);
  position: fixed; left: var(--cb-center-x); transform: translateX(-50%); bottom: calc(var(--cb-bottom) + var(--u) * 10); z-index: 2147483647;
  visibility: visible !important; pointer-events: none; color: #2f3; font: var(--cb-weight) calc(var(--u) * 5) / 1.2 var(--cb-font); text-align: center;
}
.delve-cablebox-volume--muted { inset: calc(var(--cb-top) + var(--u) * 3) calc(var(--cb-left) + var(--u) * 3) auto auto; transform: none; display: flex; align-items: center; gap: calc(var(--u) * 2); }
.delve-cablebox-volume[hidden] { display: none; }
.delve-cablebox-mute-icon { display: none; width: calc(var(--u) * 11.4); height: calc(var(--u) * 9.2); }
.delve-cablebox-volume--muted .delve-cablebox-mute-icon { display: block; }
.delve-cablebox-volume--muted > :is(.delve-cablebox-volume-title, .delve-cablebox-volume-line) { display: none; }
.delve-cablebox-sound-message { display: none; font-size: var(--cb-size-text); }
.delve-cablebox-volume--blocked .delve-cablebox-sound-message { display: block; }
.delve-cablebox-volume-line { display: flex; align-items: center; gap: calc(var(--u) * 1.2); }
.delve-cablebox-volume-bar { width: calc(var(--u) * 1.4); height: calc(var(--u) * 0.7); background: currentColor; }
.delve-cablebox-volume-bar--on { height: calc(var(--u) * 5); }
.delve-cablebox-volume-number { padding-left: calc(var(--u) * 1.2); }
`;
    function muteIcon() {
      const SVG = 'http://www.w3.org/2000/svg';
      const svg = document.createElementNS(SVG, 'svg');
      svg.setAttribute('class', 'delve-cablebox-mute-icon');
      svg.setAttribute('viewBox', '4 7 42 34');
      const draw = (path, attributes) => {
        const shape = document.createElementNS(SVG, 'path');
        shape.setAttribute('d', path);
        Object.keys(attributes).forEach(name => shape.setAttribute(name, attributes[name]));
        svg.appendChild(shape);
      };
      draw('M4 17h9l12-10v34L13 31H4z', { fill: 'currentColor' });
      draw('M31 17l13 14M44 17L31 31', { stroke: 'currentColor', 'stroke-width': 4 });
      return svg;
    }
    const siteSlider = () => document.querySelector('.player-volume-slider');

    let level = Math.round(keptVolume() * STEPS), muted = keptMuted;
    let staysMuted = keptMuted;   // until a volume or mute key, whatever the site does as it starts
    let volumeShowing = false;
    let display = null, line, number, hideTimer = 0, warned = false;
    function ensureDisplay() {
      if (display) return;
      const style = document.createElement('style');
      style.textContent = VOLUME_CSS;
      root.appendChild(style);
      const node = (tag, className) => {
        const element = document.createElement(tag);
        element.className = className;
        return element;
      };
      const title = node('div', 'delve-cablebox-volume-title');
      title.textContent = 'VOLUME';
      line = node('div', 'delve-cablebox-volume-line');
      number = node('span', 'delve-cablebox-volume-number');
      line.append(...Array.from({ length: STEPS }, () => node('span', 'delve-cablebox-volume-bar')), number);
      display = node('div', 'delve-cablebox-volume');
      const message = node('div', 'delve-cablebox-sound-message');
      message.textContent = cableUsedByFinger().matches ? 'TAP FOR SOUND' : 'PRESS ANY KEY FOR SOUND';
      display.append(title, line, message, muteIcon());
      document.body.appendChild(display);
    }
    const soundBlocked = () => !!document.querySelector('.stage-sound-prompt');
    const waitsForSound = () => soundBlocked() && !muted;
    // The volume for a few seconds; the mute icon until the sound is on.
    function refresh() {
      if (!document.body) return;
      const silent = muted || soundBlocked();
      if (!volumeShowing && !silent) {
        if (display) display.hidden = true;
        return;
      }
      ensureDisplay();
      display.classList.toggle('delve-cablebox-volume--muted', !volumeShowing);
      display.classList.toggle('delve-cablebox-volume--blocked', !volumeShowing && waitsForSound());
      display.hidden = false;
    }
    function show() {
      ensureDisplay();
      clearTimeout(hideTimer);
      volumeShowing = !muted;
      number.textContent = level;
      line.querySelectorAll('.delve-cablebox-volume-bar').forEach((bar, index) => bar.classList.toggle('delve-cablebox-volume-bar--on', index < level));
      refresh();
      if (volumeShowing) hideTimer = setTimeout(() => { volumeShowing = false; refresh(); }, SHOW_MS);
    }

    // Moving the site's slider also unmutes.
    function setVolume(volume) {
      const slider = siteSlider(), video = document.querySelector('.stage-video');
      if (video) video.volume = volume;
      if (!slider) {
        if (!warned) console.warn('[delve] .player-volume-slider not found; Cable box volume may not last past this program');
        warned = true;
        if (video) video.muted = volume === 0;
        return;
      }
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(slider, String(volume));
      slider.dispatchEvent(new Event('input', { bubbles: true }));
    }
    function changeMuted(isMuted) {
      staysMuted = false;
      if (muted === isMuted) return;
      muted = isMuted;
      keepMuted(isMuted);
    }
    function change(step) {
      changeMuted(false);
      turnSoundOn();
      level = Math.max(0, Math.min(STEPS, level + step));
      setVolume(level / STEPS);
      if (level) keepVolume(level / STEPS);   // the normal site keeps no silent volume either
      show();
    }
    function toggleMute() {
      const wasBlocked = soundBlocked();
      changeMuted(!muted && !wasBlocked);
      if (wasBlocked) turnSoundOn();
      if (muted) setMuted(true);
      else setVolume(level / STEPS);
      show();
    }

    // The kept volume applies once the video has sound: unmuting it sooner makes the browser pause it.
    let applied = false;
    function videoChanged(event) {
      const video = event.target;
      if (!video.matches || !video.matches('.stage-video') || video.muted) return;
      if (staysMuted) { setMuted(true); return; }
      if (!applied && siteSlider()) {
        applied = true;
        setVolume(keptVolume());
      }
      if (muted) {   // the site turned the sound back on
        changeMuted(false);
        refresh();
      }
    }
    ['playing', 'volumechange'].forEach(type => document.addEventListener(type, videoChanged, true));

    // True when the action was one of these.
    function key(action, once) {
      if (action === 'volumeUp') change(1);
      else if (action === 'volumeDown') change(-1);
      else if (action === 'mute') { if (once) toggleMute(); }
      else return false;
      return true;
    }
    refresh();
    return { key, refresh, waitsForSound, isMuted: () => muted };
  }

  // ---------------------------------------------------------------------------
  // Auto spelunk: an AUTO button beside the site's SPELUNK button; its popup picks an interval, and the site's button is clicked on that timer.
  // ---------------------------------------------------------------------------
  const AUTO_SPELUNK_CSS = `
.stage-dvr-bar:has(.delve-auto-ctl.subtitle-ctl--open) { overflow: visible; }
.delve-auto-timed::after { content: ''; position: absolute; inset: 0; background: currentColor; opacity: 0.25; pointer-events: none; transform: scaleX(var(--delve-auto-progress, 0)); transform-origin: left; transition: transform 1s linear; }
.delve-auto-timed.delve-auto-snap::after { transition: none; }
.delve-auto-panel[hidden],.delve-auto-favorites[hidden] { display: none; }
.delve-auto-favorites { display: contents; }
.delve-auto-ctl .delve-auto-panel { width: 300px; max-width: calc(100vw - 40px); left: auto; right: 0; transform: none; }
@media (max-width: 480px) { :root .delve-auto-ctl .delve-auto-panel { position: fixed; left: 50%; right: auto; top: 50%; bottom: auto; transform: translate(-50%, -50%); } }
.delve-auto-panel .delve-seg { gap: 4px; }
:root .delve-auto-panel .delve-seg button { padding-left: 2px; padding-right: 2px; letter-spacing: 0; font-size: 16px; }
`;
  const SPELUNK_BUTTON_SELECTOR = '.app--watch .player-spelunk-btn';
  let autoSpelunkPanel = null;
  let autoSpelunkSecondsLeft = 0;
  function syncAutoSpelunk() {
    const button = document.getElementById('delve-auto');
    if (button) {
      button.classList.toggle('popup-toggle-btn--on', settings.autoSpelunkSeconds > 0);
    }
    const spelunkButton = document.querySelector(SPELUNK_BUTTON_SELECTOR);
    if (spelunkButton) {
      const total = settings.autoSpelunkSeconds;
      const elapsed = total ? Math.min(1, Math.max(0, 1 - autoSpelunkSecondsLeft / total)) : 0;
      const rewinding = elapsed < Number(spelunkButton.style.getPropertyValue('--delve-auto-progress') || 0);
      spelunkButton.classList.toggle('delve-auto-timed', settings.autoSpelunkOn && total > 0);
      spelunkButton.classList.toggle('delve-auto-snap', rewinding);
      spelunkButton.style.setProperty('--delve-auto-progress', elapsed);
      if (getComputedStyle(spelunkButton).position === 'static') spelunkButton.style.position = 'relative';
    }
    autoSpelunkPanel?.querySelectorAll('[data-auto-choice]').forEach(choice => {
      const on = Number(choice.dataset.autoChoice) === settings.autoSpelunkSeconds;
      choice.setAttribute('aria-pressed', String(on));
      choice.classList.toggle('popup-toggle-btn--on', on);
    });
    const favoritesRow = autoSpelunkPanel?.querySelector('.delve-auto-favorites');
    if (favoritesRow) favoritesRow.hidden = !settings.favoritesOn;
    autoSpelunkPanel?.querySelectorAll('[data-spelunk-favorites]').forEach(choice => {
      const on = (choice.dataset.spelunkFavorites === 'true') === settings.spelunkFavoritesOnly;
      choice.setAttribute('aria-pressed', String(on));
      choice.classList.toggle('popup-toggle-btn--on', on);
    });
  }
  function buildAutoSpelunkPanel() {
    autoSpelunkPanel = document.createElement('div');
    autoSpelunkPanel.className = 'cc-panel delve-auto-panel';
    autoSpelunkPanel.hidden = true;
    const head = document.createElement('div');
    head.className = 'cc-panel-head';
    head.append('Auto spelunk: new channel every');
    const choices = document.createElement('div');
    choices.className = 'delve-seg';
    AUTO_SPELUNK_INTERVALS.forEach(([seconds, name]) => {
      const choice = document.createElement('button');
      choice.type = 'button'; choice.className = 'popup-toggle-btn'; choice.dataset.autoChoice = seconds; choice.textContent = name;
      choice.addEventListener('click', () => { autoSpelunkSecondsLeft = seconds; setSettings({ autoSpelunkSeconds: seconds }); syncAutoSpelunk(); });
      choices.append(choice);
    });
    const channelsHead = document.createElement('div');
    channelsHead.className = 'cc-panel-head';
    channelsHead.append('Spelunk among');
    const channelChoices = document.createElement('div');
    channelChoices.className = 'delve-seg';
    [[false, 'All channels'], [true, '★ Favorites']].forEach(([favoritesOnly, name]) => {
      const choice = document.createElement('button');
      choice.type = 'button'; choice.className = 'popup-toggle-btn'; choice.dataset.spelunkFavorites = favoritesOnly; choice.textContent = name;
      choice.addEventListener('click', () => { setSettings({ spelunkFavoritesOnly: favoritesOnly }); syncAutoSpelunk(); });
      channelChoices.append(choice);
    });
    const favoritesRow = document.createElement('div');
    favoritesRow.className = 'delve-auto-favorites';
    favoritesRow.append(channelsHead, channelChoices);
    autoSpelunkPanel.append(head, choices, favoritesRow);
  }
  function setAutoSpelunkPanelOpen(open) {
    if (!autoSpelunkPanel) return;
    autoSpelunkPanel.hidden = !open;
    autoSpelunkPanel.parentElement?.classList.toggle('subtitle-ctl--open', open);
  }
  document.addEventListener('mousedown', e => {
    if (autoSpelunkPanel && !autoSpelunkPanel.hidden && !e.target.closest('.delve-auto-ctl')) setAutoSpelunkPanelOpen(false);
  }, true);
  const currentChannelId = () => location.pathname.split('/')[1];
  // On the guide the address has no channel; the preview's channel is the highlighted row.
  const playingChannelId = () => currentChannelId() || document.querySelector('.tv-grid > .tv-grid-body > .grid-row.highlighted')?.dataset.channel || '';
  const hiddenChannelIds = () => settings.hideChannelsOn ? settings.hiddenChannels : [];
  function randomSpelunkChannel() {
    const favoritesOnly = settings.autoSpelunkOn && settings.favoritesOn && settings.spelunkFavoritesOnly;
    const hidden = hiddenChannelIds();
    const pool = favoritesOnly ? siteFavorites() : hidden.length ? knownChannelIds : [];
    const others = pool.filter(channel => channel !== playingChannelId() && hidden.indexOf(channel) === -1);
    return others[Math.floor(Math.random() * others.length)];
  }
  const tuneChannel = channel => {
    history.pushState(null, '', '/' + channel);
    window.dispatchEvent(new PopStateEvent('popstate'));   // the site's router follows popstate
  };
  document.addEventListener('click', e => {
    if (!e.target.closest(SPELUNK_BUTTON_SELECTOR)) return;
    autoSpelunkSecondsLeft = settings.autoSpelunkSeconds;   // a manual jump restarts the countdown
    const channel = randomSpelunkChannel();
    if (!channel) return;   // with no other channel to pick, the site's own random jump runs
    e.stopPropagation(); e.preventDefault();
    tuneChannel(channel);
  }, true);
  setInterval(() => {
    const spelunkButton = settings.autoSpelunkOn && settings.autoSpelunkSeconds && document.querySelector(SPELUNK_BUTTON_SELECTOR);
    if (!spelunkButton) return;
    autoSpelunkSecondsLeft--;
    if (autoSpelunkSecondsLeft <= 0) spelunkButton.click();   // the click handler above restarts the countdown
    syncAutoSpelunk();
  }, 1000);
  function ensureAutoSpelunk() {
    const spelunkButton = settings.autoSpelunkOn && document.querySelector(SPELUNK_BUTTON_SELECTOR);
    if (!spelunkButton) {
      if (settings.autoSpelunkOn && document.querySelector('.app--watch')) warnMissing('.player-spelunk-btn', 'Auto spelunk');
      setAutoSpelunkPanelOpen(false);
      document.querySelector('.delve-auto-ctl')?.remove();
      document.querySelector(SPELUNK_BUTTON_SELECTOR)?.classList.remove('delve-auto-timed');
      return;
    }
    let ctl = document.querySelector('.delve-auto-ctl');
    if (!ctl) {
      ctl = document.createElement('span');
      ctl.className = 'subtitle-ctl keys-more-item delve-auto-ctl';
      const button = document.createElement('button');
      button.id = 'delve-auto'; button.type = 'button'; button.className = 'popup-toggle-btn';
      setKeyIcon(button, 'auto', 'Auto spelunk', 'Auto spelunk: tune a random channel on a timer');
      if (!autoSpelunkPanel) buildAutoSpelunkPanel();
      button.addEventListener('click', () => setAutoSpelunkPanelOpen(autoSpelunkPanel.hidden));
      ctl.append(button, autoSpelunkPanel);
    }
    if (ctl.previousElementSibling !== spelunkButton) spelunkButton.after(ctl);
    if (!autoSpelunkSecondsLeft) autoSpelunkSecondsLeft = settings.autoSpelunkSeconds;
    syncAutoSpelunk();
  }
  // ---------------------------------------------------------------------------
  // Watermark: the channel's logo, copied from the player header, drawn over a corner of the visible picture (the video
  // element also covers the black bars, so the box is worked out from the stream's size, Picture's crop, zoom and shift).
  // ---------------------------------------------------------------------------
  const WATERMARK_CSS = `
.delve-wm-picture { position: absolute; display: flex; box-sizing: border-box; padding: calc(var(--delve-wm-size) * .3); pointer-events: none; }
.delve-wm-picture[hidden] { display: none; }
.delve-wm-picture[data-corner^="bottom"] { align-items: flex-end; }
.delve-wm-picture[data-corner$="right"] { justify-content: flex-end; }
.delve-wm-mark { flex: none; width: var(--delve-wm-size); height: var(--delve-wm-size); opacity: var(--delve-wm-opacity); overflow: hidden; transform: translate(var(--delve-wm-dx), var(--delve-wm-dy)); }
.delve-wm-mark svg { display: block; width: 100%; height: 100%; }
.delve-watermark-panel[hidden] { display: none; }
.delve-watermark-ctl .delve-watermark-panel { width: 300px; max-width: calc(100vw - 40px); left: auto; right: 0; transform: none; }
@media (max-width: 480px) { :root .delve-watermark-ctl .delve-watermark-panel { position: fixed; left: 50%; right: auto; top: 50%; bottom: auto; transform: translate(-50%, -50%); } }
.delve-watermark-panel .cc-panel-head { display: flex; justify-content: space-between; text-align: left; }
.delve-watermark-panel .delve-seg { gap: 4px; }
:root .delve-watermark-panel .delve-seg button { padding-left: 2px; padding-right: 2px; letter-spacing: 0; font-size: 16px; }
:root .delve-watermark-panel .delve-slider.player-volume-slider { display: block; flex: none; width: 100%; max-width: none; margin: 0 0 4px; box-sizing: border-box; }
`;
  const WATERMARK_LOGO_SELECTOR = '.stage--watch .player-channel-logo svg';
  const watermarkWatchedVideos = new WeakSet();
  let watermarkLogoMarkup = '';
  let watermarkPanel = null;
  let watermarkImage = null;
  let watermarkImageReady = false;
  function placeWatermark() {
    const box = document.querySelector('.delve-wm-picture');
    const video = box && document.querySelector('.app--watch .stage--watch .stage-video-wrap video');
    if (!video) return;
    const { videoWidth, videoHeight, offsetLeft, offsetTop, clientWidth, clientHeight } = video;
    if (!videoWidth || !videoHeight || !clientWidth || !clientHeight) { box.hidden = true; return; }
    const fit = Math.min(clientWidth / videoWidth, clientHeight / videoHeight);
    let scaleX = 1, scaleY = 1, shiftX = 0, shiftY = 0, crop = NO_CROP;
    if (settings.pictureOn) {
      crop = pictureCropGeometry(video);
      scaleX = settings.pictureZoom * settings.pictureWidth / 10000 * crop.cropScale;
      scaleY = settings.pictureZoom * settings.pictureHeight / 10000 * crop.cropScale;
      shiftX = settings.alignX / 100 * clientWidth;
      shiftY = settings.alignY / 100 * clientHeight;
    }
    // Visible part: the picture overlapping the crop box, mirrored by Picture's scale and shift, kept inside the frame.
    const width = Math.min(videoWidth * fit, clientWidth - 2 * crop.insetX) * scaleX;
    const height = Math.min(videoHeight * fit, clientHeight - 2 * crop.insetY) * scaleY;
    let left = Math.max(clientWidth / 2 + shiftX - width / 2, 0), right = Math.min(clientWidth / 2 + shiftX + width / 2, clientWidth);
    let top = Math.max(clientHeight / 2 + shiftY - height / 2, 0), bottom = Math.min(clientHeight / 2 + shiftY + height / 2, clientHeight);
    const onTube = settings.crtOn && !settings.pictureOn && crt && crt.target;
    // On the tube the logo is drawn into the picture before the curve is applied (crtDrawWatermark); the flat box is only a stand-in while the logo image loads and over a bump.
    if (onTube && !crt.cover && watermarkImageReady) { box.hidden = true; scheduleCrtRender(); return; }
    if (onTube) ({ left, right, top, bottom } = crtVisiblePicture());
    if (right <= left || bottom <= top) { box.hidden = true; return; }
    box.hidden = false;
    if (box.parentElement !== video.parentElement) video.parentElement.append(box);
    Object.assign(box.style, { left: left + offsetLeft + 'px', top: top + offsetTop + 'px', width: right - left + 'px', height: bottom - top + 'px' });
    box.style.setProperty('--delve-wm-size', Math.round((bottom - top) * settings.watermarkSize / 100) + 'px');
    box.style.setProperty('--delve-wm-opacity', settings.watermarkOpacity / 100);
    const inwardX = settings.watermarkCorner.endsWith('right') ? -1 : 1, inwardY = settings.watermarkCorner.startsWith('bottom') ? -1 : 1;
    box.style.setProperty('--delve-wm-dx', inwardX * (right - left) * settings.watermarkAcross / 100 + 'px');
    box.style.setProperty('--delve-wm-dy', inwardY * (bottom - top) * settings.watermarkDown / 100 + 'px');
  }
  // B&W: the logo's second fill is its background and is removed (a blend or filter over the video changes its picture).
  // The other fills become grays, the brightest white and each next one a step darker.
  const BACKGROUND_MIN_RECTS = 8;   // a smaller second fill is an accent (channel 201); its background is the third
  const GRAY_STEP = 30;
  const brightnessOf = part => {
    const hex = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(part.getAttribute('fill'));
    if (!hex) return 0;
    const [red, green, blue] = hex.slice(1).map(channel => parseInt(channel, 16));
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  function blackAndWhite(svg) {
    const fills = Array.from(svg.querySelectorAll(':scope > g[fill]'));
    const background = fills[1] && fills[1].children.length < BACKGROUND_MIN_RECTS ? fills[2] : fills[1];
    background?.remove();
    fills.filter(part => part !== background).sort((a, b) => brightnessOf(b) - brightnessOf(a)).forEach((part, step) => {
      const gray = Math.max(255 - step * GRAY_STEP, 0).toString(16).padStart(2, '0');
      part.setAttribute('fill', '#' + gray + gray + gray);
    });
    return svg;
  }
  // The logo as an image for the tube's canvas (the page's styles do not reach an SVG image, so the markup has to carry its own colors).
  function prepareWatermarkImage(svg) {
    const copy = svg.cloneNode(true);
    copy.setAttribute('width', '256');
    copy.setAttribute('height', '256');
    const image = new Image();
    watermarkImage = image;
    watermarkImageReady = false;
    image.onload = () => { if (watermarkImage === image) { watermarkImageReady = true; placeWatermark(); } };
    image.onerror = () => { if (watermarkImage === image) console.warn('[delve] Watermark logo could not be drawn on the tube; it stays flat'); };
    image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy));
  }
  // Tube: the logo goes onto the flat picture at the corner of the part that shows, so the curve bends it with the picture.
  function crtDrawWatermark(context, W, H) {
    if (!crt || crt.cover || !crt.zoom || !watermarkImageReady || !settings.watermarkOn || !settings.watermarkShow || !document.querySelector('.delve-wm-picture')) return;
    const { scaleX, scaleY, shiftX, shiftY } = crt.zoom, { target } = crt;
    const toFlat = crt.warp || ((x, y) => [x, y]);
    const boxWidth = crt.box.offsetWidth, boxHeight = crt.box.offsetHeight;
    // The tube's edges seen from the zoomed picture, through the curve onto the flat picture (fractions of it, centered on 0).
    const left = Math.max(toFlat(-(0.5 + shiftX / boxWidth) / scaleX, 0)[0], target.x - 0.5);
    const right = Math.min(toFlat((0.5 - shiftX / boxWidth) / scaleX, 0)[0], target.x + target.w - 0.5);
    const top = Math.max(toFlat(0, -(0.5 + shiftY / boxHeight) / scaleY)[1], target.y - 0.5);
    const bottom = Math.min(toFlat(0, (0.5 - shiftY / boxHeight) / scaleY)[1], target.y + target.h - 0.5);
    if (right <= left || bottom <= top) return;
    const leftPx = (left + 0.5) * W, rightPx = (right + 0.5) * W, topPx = (top + 0.5) * H, bottomPx = (bottom + 0.5) * H;
    const size = (bottomPx - topPx) * settings.watermarkSize / 100, pad = size * 0.3;
    const inwardX = (rightPx - leftPx) * settings.watermarkAcross / 100, inwardY = (bottomPx - topPx) * settings.watermarkDown / 100;
    const x = settings.watermarkCorner.endsWith('right') ? rightPx - pad - inwardX - size : leftPx + pad + inwardX;
    const y = settings.watermarkCorner.startsWith('bottom') ? bottomPx - pad - inwardY - size : topPx + pad + inwardY;
    context.globalAlpha = settings.watermarkOpacity / 100;
    context.drawImage(watermarkImage, x, y, size, size);
    context.globalAlpha = 1;
  }
  function ensureWatermarkMark() {
    const wrap = document.querySelector('.app--watch .stage--watch .stage-video-wrap');
    const video = wrap && wrap.querySelector('video');
    const logo = document.querySelector(WATERMARK_LOGO_SELECTOR);
    let box = document.querySelector('.delve-wm-picture');
    if (!settings.watermarkOn || !settings.watermarkShow || !video || !logo) {
      if (settings.watermarkOn && settings.watermarkShow && wrap) warnMissing(WATERMARK_LOGO_SELECTOR, 'Watermark');
      box?.remove();
      watermarkLogoMarkup = '';
      return;
    }
    if (!box) {
      box = document.createElement('div');
      box.className = 'delve-wm-picture';
      box.append(document.createElement('div'));
      box.firstChild.className = 'delve-wm-mark';
      watermarkLogoMarkup = '';
    }
    if (!wrap.contains(box)) wrap.append(box);
    box.dataset.corner = settings.watermarkCorner;
    box.dataset.logo = settings.watermarkLogo;
    const logoKey = settings.watermarkLogo + logo.outerHTML;
    if (logoKey !== watermarkLogoMarkup) {
      watermarkLogoMarkup = logoKey;
      const copy = logo.cloneNode(true);
      box.firstChild.replaceChildren(settings.watermarkLogo === 'contrast' ? blackAndWhite(copy) : copy);
      prepareWatermarkImage(box.firstChild.firstChild);
    }
    if (!watermarkWatchedVideos.has(video)) {
      watermarkWatchedVideos.add(video);
      ['loadedmetadata', 'resize'].forEach(type => video.addEventListener(type, placeWatermark));
      new ResizeObserver(placeWatermark).observe(video);
    }
    placeWatermark();
  }
  function applyWatermark() {
    syncWatermarkPanel();
    ensureWatermarkMark();
    if (crt) scheduleCrtRender();
  }
  function syncWatermarkPanel() {
    if (!watermarkPanel) return;
    const showToggle = watermarkPanel.querySelector('[data-watermark-show]');
    showToggle.textContent = settings.watermarkShow ? 'On' : 'Off';
    showToggle.setAttribute('aria-pressed', String(settings.watermarkShow));
    showToggle.classList.toggle('popup-toggle-btn--on', settings.watermarkShow);
    WATERMARK_SLIDERS.forEach(([key, , range]) => {
      const slider = watermarkPanel.querySelector('input[data-watermark="' + key + '"]');
      slider.value = settings[key];
      slider.style.setProperty('--volume-pct', (settings[key] - range.min) / (range.max - range.min) * 100 + '%');
      watermarkPanel.querySelector('[data-watermark-value="' + key + '"]').textContent = settings[key] + '%';
    });
    watermarkPanel.querySelectorAll('[data-watermark-choice]').forEach(button => {
      const on = settings[button.dataset.watermarkChoice] === button.dataset.watermarkKey;
      button.setAttribute('aria-pressed', String(on));
      button.classList.toggle('popup-toggle-btn--on', on);
    });
  }
  function buildWatermarkPanel() {
    watermarkPanel = document.createElement('div');
    watermarkPanel.className = 'cc-panel delve-watermark-panel';
    watermarkPanel.hidden = true;
    const showHead = document.createElement('div');
    showHead.className = 'cc-panel-head';
    const showToggle = document.createElement('button');
    showToggle.type = 'button'; showToggle.className = 'popup-toggle-btn'; showToggle.dataset.watermarkShow = '';
    showToggle.addEventListener('click', () => setSettings({ watermarkShow: !settings.watermarkShow }));
    showHead.append('Watermark', showToggle);
    watermarkPanel.append(showHead);
    WATERMARK_SLIDERS.forEach(([key, name, range]) => {
      const label = document.createElement('label');
      label.className = 'cc-panel-head';
      const value = document.createElement('span');
      value.dataset.watermarkValue = key;
      const slider = document.createElement('input');
      slider.type = 'range'; slider.className = 'player-volume-slider delve-slider'; slider.dataset.watermark = key;
      slider.min = range.min; slider.max = range.max; slider.step = range.step;
      slider.addEventListener('input', () => setSettings({ [key]: Number(slider.value) }));
      label.append(name, value);
      watermarkPanel.append(label, slider);
    });
    [['watermarkCorner', 'Corner', WATERMARK_CORNERS], ['watermarkLogo', 'Logo', WATERMARK_LOGOS]].forEach(([setting, name, choices]) => {
      const head = document.createElement('div');
      head.className = 'cc-panel-head';
      head.append(name);
      const row = document.createElement('div');
      row.className = 'delve-seg';
      choices.forEach(([key, text, title]) => {
        const button = document.createElement('button');
        button.type = 'button'; button.className = 'popup-toggle-btn'; button.textContent = text;
        button.dataset.watermarkChoice = setting; button.dataset.watermarkKey = key;
        if (title) button.title = title;
        button.addEventListener('click', () => setSettings({ [setting]: key }));
        row.append(button);
      });
      watermarkPanel.append(head, row);
    });
    syncWatermarkPanel();
  }
  function setWatermarkPanelOpen(open) {
    if (!watermarkPanel) return;
    watermarkPanel.hidden = !open;
    if (open) keepPanelInWindow(watermarkPanel);
    watermarkPanel.parentElement.classList.toggle('subtitle-ctl--open', open);
    watermarkPanel.parentElement.querySelector('#delve-watermark').setAttribute('aria-expanded', open);
  }
  document.addEventListener('mousedown', e => {
    if (watermarkPanel && !watermarkPanel.hidden && !e.target.closest('.delve-watermark-ctl')) setWatermarkPanelOpen(false);
  }, true);
  function ensureWatermark() {
    const stage = document.querySelector('.app--watch .stage--watch');
    const bar = stage && stage.querySelector('.stage-volume-bar');
    if (!settings.watermarkOn || !stage || !bar) {
      if (settings.watermarkOn && stage) warnMissing('.stage-volume-bar', 'Watermark');
      setWatermarkPanelOpen(false);
      document.querySelector('.delve-watermark-ctl')?.remove();
      ensureWatermarkMark();
      return;
    }
    let ctl = document.querySelector('.delve-watermark-ctl');
    if (!ctl) {
      ctl = document.createElement('span');
      ctl.className = 'subtitle-ctl keys-more-item delve-watermark-ctl';
      const button = document.createElement('button');
      button.id = 'delve-watermark'; button.type = 'button'; button.className = 'popup-toggle-btn';;
      setKeyIcon(button, 'watermark', 'Watermark', 'Watermark: the channel logo over the picture');
      button.setAttribute('aria-expanded', 'false');
      if (!watermarkPanel) buildWatermarkPanel();
      button.addEventListener('click', () => setWatermarkPanelOpen(watermarkPanel.hidden));
      ctl.append(button, watermarkPanel);
    }
    placePictureKey(bar, ctl);
    ensureWatermarkMark();
  }
  const THEATER_IDLE_MS = 3000;
  let theaterIdleTimer = 0;
  const inTheater = () => root.hasAttribute('data-delve-theater');
  const theaterVideoShowing = () => { const video = document.querySelector('.app--watch .stage--watch video'); return !!video && video.readyState >= 2; };
  function wakeTheater() {
    clearTimeout(theaterIdleTimer);
    root.removeAttribute('data-delve-theater-idle');
    if (!inTheater()) return;
    theaterIdleTimer = setTimeout(() => {
      if (theaterVideoShowing()) root.setAttribute('data-delve-theater-idle', '');
      else wakeTheater();   // keep the key row while no picture is up
    }, THEATER_IDLE_MS);
  }
  ['mousemove', 'mousedown', 'touchstart'].forEach(type => document.addEventListener(type, wakeTheater, true));
  const setTheater = on => { if (on) root.setAttribute('data-delve-theater', ''); else root.removeAttribute('data-delve-theater'); wakeTheater(); ensureTheater(); };
  function ensureTheater() {
    const stage = document.querySelector('.app--watch .stage--watch');
    if (!settings.theater || !stage) {
      if (inTheater()) { root.removeAttribute('data-delve-theater'); wakeTheater(); }
      document.getElementById('delve-theater')?.remove();
      return;
    }
    const bar = stage.querySelector('.stage-volume-bar');
    if (bar) {
      let enter = document.getElementById('delve-theater');
      if (!enter) {
        enter = document.createElement('button');
        enter.id = 'delve-theater'; enter.type = 'button'; enter.className = 'popup-toggle-btn keys-more-item delve-theater-key';
        setKeyIcon(enter, 'theater', 'Theater', 'Theater mode: the video fills the window');
        enter.addEventListener('click', () => setTheater(!inTheater()));
      }
      placePictureKey(bar, enter);
    } else if (!inTheater()) warnMissing('.stage-volume-bar', 'Theater mode');
  }

  // ---------------------------------------------------------------------------
  // Tape stack. A tape is a program saved from its info card: the playlist item the site plays from, as the site lists it. The stack is a mode of the guide panel (a TAPES tab beside GUIDE) and plays as a TAPES channel: the page's fetch is wrapped
  // so the site's lineup holds one more channel, which the site loads, tunes and plays like any other. Stored apart from the
  // settings, so "Reset all settings" keeps the tapes.
  // ---------------------------------------------------------------------------
  const TAPES_KEY = 'tapes';
  const TAPES_CHANNEL_ID = 'delve-tapes';
  const TAPES_START_KEY = 'delve-tapes-start';   // sessionStorage: the tape the next page load starts the channel on
  const TAPES_MODE_KEY = 'delve-tapes-mode';     // sessionStorage: '1' while the TAPES tab is the one showing
  const STACK_KEY = 'tape-stack';
  const MAX_TAPES = 5;
  const TAPE_LOAN_MS = 48 * 60 * 60 * 1000;   // a checked-out tape is returned this long after checkout

  const TAPES_CSS = `
.delve-modebar { position: sticky; top: 0; left: 0; z-index: 9; flex: 0 0 auto; box-sizing: border-box; height: 52px; padding: 8px; display: flex; gap: var(--space-2, 8px); background: inherit; }
.delve-modebar .view-switch-key { flex: 1 1 0; text-transform: uppercase; letter-spacing: 1px; font-weight: 700; cursor: pointer; }
/* The tab bar takes the top 52px; the toolbar and the time header sit below it. */
html[data-delve-modes] :is(.app--guide, .app--watch:not(.app--channel)) .tv-grid .delve-bar { top: 52px; }
html[data-delve-modes] :is(.app--guide, .app--watch:not(.app--channel)) .tv-grid .grid-time-header { top: 52px; }
html[data-delve-modes][data-delve-bar] :is(.app--guide, .app--watch:not(.app--channel)) .tv-grid .grid-time-header { top: 104px; }
html[data-delve-tapes-mode] :is(.app--guide, .app--watch:not(.app--channel)) .tv-grid > :not(.delve-modebar):not(.delve-tapes-view) { display: none !important; }
.delve-tapes-view { position: sticky; left: 0; flex: 1 1 auto; box-sizing: border-box; padding: 0 8px 8px; }
.delve-tapes-empty { margin: 0; padding: 8px; }
.delve-tape-head, .delve-tape-row { display: grid; align-items: center; gap: var(--space-2, 8px); padding: 6px 8px; }
.delve-stack-row { grid-template-columns: 28px 72px minmax(0, 1fr) 84px 84px 72px 80px; }
@media (max-width: 640px) {
  .delve-stack-row { grid-template-columns: 20px 56px minmax(0, 1fr) 64px 56px 72px; }
  .delve-stack-row > .delve-tape-length { display: none; }
  .delve-tape-head { display: none; }
}
.delve-tape-grip { cursor: grab; text-align: center; opacity: .7; }
.delve-drop-before { box-shadow: 0 -2px 0 var(--gold, #ffd740); }
.delve-drop-after { box-shadow: 0 2px 0 var(--gold, #ffd740); }
.delve-tape-action:disabled { opacity: .5; cursor: default; }
.delve-tape-head { color: var(--cyan, #00ccdd); font-size: 12px; letter-spacing: 1px; text-transform: uppercase; border-bottom: 1px solid var(--border-color, rgb(38, 82, 178)); }
.delve-tape-row { border-bottom: 1px solid var(--border-color, rgb(38, 82, 178)); }
.delve-tape-row { cursor: pointer; }
.delve-tape-title { display: flex; align-items: baseline; gap: var(--space-2, 8px); min-width: 0; }
.delve-tape-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.delve-tape-play, .delve-tape-remove, .delve-tape-action { min-height: 30px; padding: 0 8px; text-transform: uppercase; letter-spacing: 1px; font-weight: 700; cursor: pointer; }
.delve-tape-play:disabled { opacity: .4; cursor: default; }
html[data-delve-tapes-empty] .grid-row[data-channel="delve-tapes"] { display: none !important; }
html[data-delve-tapes-channel] :is(.comment-btn-wrap, .comment-input-popover, .react-wrap, .reaction-bar-inline) { display: none !important; }
.guide-actions .delve-tape-save { margin-left: auto; }
.guide-info-upcoming-item .delve-tape-save { flex: 0 0 auto; white-space: nowrap; margin-left: auto; align-self: center; min-height: 24px; padding: 0 8px; text-transform: uppercase; letter-spacing: 1px; font-weight: 700; cursor: pointer; }
.delve-tape-save-row .delve-tape-save { min-height: 24px; padding: 0 8px; text-transform: uppercase; letter-spacing: 1px; font-weight: 700; cursor: pointer; }
`;

  // Many programs share one Archive item and differ by file (episodes of a series): the file is part of what a tape is.
  const tapeKey = item => item.id + '|' + (item.file || item.mp4 || '');   // an Archive id never holds a "|"

  function validTape(tape) {
    const item = tape && tape.item;
    return !!item && typeof item === 'object' && typeof item.id === 'string' && item.id !== '' && typeof item.title === 'string' &&
      Number.isInteger(item.duration) && item.duration > 0;
  }
  function loadTapes() {
    try {
      const raw = GM_getValue(TAPES_KEY, null);
      const list = typeof raw === 'string' ? JSON.parse(raw) : raw;
      if (!Array.isArray(list)) return [];
      const seen = new Set();
      const now = Date.now();
      return list.filter(validTape).filter(t => !seen.has(tapeKey(t.item)) && seen.add(tapeKey(t.item))).map(t => ({
        item: t.item,
        detail: t.detail && typeof t.detail === 'object' && !Array.isArray(t.detail) ? t.detail : null,   // null: not looked up yet
        checkedOutAt: Number.isFinite(t.checkedOutAt) && t.checkedOutAt <= now ? t.checkedOutAt : now,   // tapes saved before checkout limits start their loan on first load
      })).filter(t => now - t.checkedOutAt < TAPE_LOAN_MS);
    } catch (e) { return []; }
  }
  let tapes = loadTapes();
  function saveTapes() {
    try { GM_setValue(TAPES_KEY, tapes); }
    catch (e) { console.warn('[delve] could not save tapes', e); }
  }
  // The site's details for a program (description, director, stars, IMDb id, season, episode) live beside its channel's
  // manifest; a tape keeps its own copy so the TAPES channel can show them.
  async function findTapeDetail(item) {
    const key = tapeKey(item);
    const lineup = await getLineup();
    for (const ch of lineup.channels || []) {
      for (const v of orderedVersions(ch)) {
        const { m, d } = await getVersion(v);
        const index = m.items.findIndex(it => tapeKey(it) === key);
        if (index >= 0) return (d.items || [])[index] || {};
      }
    }
    return {};
  }
  async function fillTapeDetails() {
    for (const tape of tapes.filter(t => !t.detail)) {
      try { tape.detail = await findTapeDetail(tape.item); saveTapes(); }
      catch (e) { console.warn('[delve] could not look up the details of a saved tape', e); return; }
    }
  }
  // The stack: every checked-out tape, in play order. Each entry is a tape key and an on/off switch.
  function loadStack() {
    try {
      const raw = GM_getValue(STACK_KEY, null);
      const list = typeof raw === 'string' ? JSON.parse(raw) : raw;
      const seen = new Set();
      const kept = (Array.isArray(list) ? list : []).filter(e => e && typeof e.key === 'string' && tapes.some(t => tapeKey(t.item) === e.key) && !seen.has(e.key) && seen.add(e.key))
        .map(e => ({ key: e.key, on: e.on !== false }));
      // Tapes checked out but never added to the stack (before the views were merged) join it at the end, Off.
      return kept.concat(tapes.filter(t => !seen.has(tapeKey(t.item))).map(t => ({ key: tapeKey(t.item), on: false })));
    } catch (e) { return tapes.map(t => ({ key: tapeKey(t.item), on: false })); }
  }
  let stack = loadStack();
  function saveStack() {
    tapesChannelDirty = true;
    try { GM_setValue(STACK_KEY, stack); }
    catch (e) { console.warn('[delve] could not save the tape stack', e); }
  }
  const stackedTape = entry => tapes.find(t => tapeKey(t.item) === entry.key);
  function removeTape(tape) {
    tapes = tapes.filter(t => t !== tape);
    stack = stack.filter(e => e.key !== tapeKey(tape.item));
    saveTapes();
    saveStack();
  }
  const isSaved = item => tapes.some(t => tapeKey(t.item) === tapeKey(item));
  const shelfFull = () => tapes.length >= MAX_TAPES;
  function toggleTape(item) {
    if (isSaved(item)) removeTape(tapes.find(t => tapeKey(t.item) === tapeKey(item)));
    else if (shelfFull()) return;
    else { tapes.push({ item: JSON.parse(JSON.stringify(item)), detail: null, checkedOutAt: Date.now() }); stack.push({ key: tapeKey(item), on: true }); saveTapes(); saveStack(); fillTapeDetails(); }
    renderTapes();
  }
  function returnDueTapes() {
    const now = Date.now();
    const due = tapes.filter(t => now - t.checkedOutAt >= TAPE_LOAN_MS);
    if (!due.length) return;
    tapes = tapes.filter(t => !due.includes(t));
    stack = stack.filter(e => tapes.some(t => tapeKey(t.item) === e.key));
    saveTapes();
    saveStack();
    renderTapes();
  }
  function dueText(tape) {
    const left = Math.max(0, tape.checkedOutAt + TAPE_LOAN_MS - Date.now());
    const minutes = Math.floor(left / 60000);
    return minutes >= 60 ? Math.floor(minutes / 60) + 'h ' + (minutes % 60) + 'm' : minutes + 'm ' + Math.floor(left / 1000 % 60) + 's';
  }
  setInterval(() => {
    returnDueTapes();
    if (tapeTable) tapeTable.querySelectorAll('.delve-tape-due').forEach(cell => { cell.textContent = dueText(cell.tape); });
  }, 1000);

  // Runs in the page (see installTapesHelper); self-contained because it is serialized to text. The channel is added to every
  // lineup the site loads, and its manifest and details are answered from the saved items. Everything else is untouched.
  // The site re-reads its lineup every few minutes and when the tab becomes visible; an update from Delve (new items) makes it
  // do so at once. A channel the site already has can't be removed by a lineup, so with no items it is sent as "coming soon".
  function tapesPageHelper(channelId, initial) {
    const realFetch = window.fetch.bind(window);
    const json = body => new Response(JSON.stringify(body), { status: 200, headers: { 'Content-Type': 'application/json' } });
    let state = initial;
    let version = 0;
    let current = null;   // the newest built version: { version, epochMs, startIndex, items, manifest, details }
    const built = {};     // by version: the site asks for each version's files by address
    let templateManifest = null;
    let building = null;   // lineups are read several at once; they share one build
    async function build(lineup, url) {
      if (!templateManifest) {
        const template = lineup.channels.find(c => c && !c.comingSoon && c.versions && c.versions.length);
        if (!template) return;
        templateManifest = await realFetch(url.replace(/lineup\.json.*$/, '') + template.versions[0].manifest).then(r => r.json());
      }
      version = Math.max(Math.floor(Date.now() / 1000), version + 1);   // later versions win on the site
      const epochMs = Date.now();
      current = built[version] = {
        version, epochMs, startIndex: state.startIndex, items: state.items,
        manifest: { engine: templateManifest.engine, channel: channelId, version, items: state.items, bumps: [], audio: [], platform: templateManifest.platform, ads: null, build: templateManifest.build },
        details: { channel: channelId, version, items: state.details, build: templateManifest.build },
      };
    }
    async function addChannel(response, url) {
      const lineup = await response.clone().json();
      if (state.items.length && !current) await (building = building || build(lineup, url).finally(() => { building = null; }));
      if (!current) return response;
      const empty = !state.items.length;
      const logomark = { type: 'pixel', rows: [   // 32x32 like the site's channels: l light gold ring, o orange, r red, p white, k black
        '.....llllllllllllllllllllll.....',
        '...llllllllllllllllllllllllll...',
        '..lllloooooooooooooooooooollll..',
        '.llloooooooooooooooooooooooolll.',
        '.llooooooooooooooooooooooooooll.',
        'llloooooooooooooooooooooooooolll',
        'llooooooooooooooooooooooooooooll',
        'llooooooooooooooooooooooooooooll',
        'llokkkkkkkkkkkkkkkkkkkkkkkkkkoll',
        'llokkkkkkkkkkkkkkkkkkkkkkkkkkoll',
        'llooooooooooooooooooooooooooooll',
        'llokkkkkkkkkkkkkkkkkkkkkkkkkkoll',
        'llokkkkkkkkkkkkkkkkkkkkkkkkkkoll',
        'llokkkppppkrrrrrrrrrrkppppkkkoll',
        'llokkpppkkkppppppppppkpppppkkoll',
        'llokkppkkkkppkkkkkkppkkkpppkkoll',
        'llokppkkkkkppppppppppkkkkpppkoll',
        'llokppkkkpkppkkkkkkppkpkkpppkoll',
        'llokppkkkkkppppppppppkkkkpppkoll',
        'llokkppkkkkppkkkkkkppkkkpppkkoll',
        'llokkpppkkkppppppppppkpppppkkoll',
        'llokkkppppkppppppppppkppppkkkoll',
        'llokkkkkkkkkkkkkkkkkkkkkkkkkkoll',
        'llookkkkkkkkkkkkkkkkkkkkkkkkooll',
        'llooooooooooooooooooooooooooooll',
        'llooooooooooooooooooooooooooooll',
        'llloooooooooooooooooooooooooolll',
        '.llooooooooooooooooooooooooooll.',
        '.llloooooooooooooooooooooooolll.',
        '..lllloooooooooooooooooooollll..',
        '...llllllllllllllllllllllllll...',
        '.....llllllllllllllllllllll.....',
      ] };
      lineup.channels.push({
        id: channelId, name: 'TAPES', emoji: '📼', color: '#ffd740', description: 'Your checked-out tapes, one after another.', family: null, logomark, dial: -1,
        comingSoon: empty || undefined,
        stats: { items: current.items.length, videoSeconds: current.items.reduce((sum, item) => sum + item.duration, 0) },
        versions: [{ v: current.version, manifest: 'manifests/' + channelId + '/v' + current.version + '.json', details: 'details/' + channelId + '/v' + current.version + '.json', epochMs: current.epochMs, effectiveAtMs: current.epochMs, startIndex: current.startIndex }],
      });
      return json(lineup);
    }
    window.fetch = function (input, init) {
      const url = typeof input === 'string' ? input : (input && input.url) || String(input);
      if (/\/lineup\.json(\?|$)/.test(url)) {
        return realFetch(input, init).then(response => (response.ok ? addChannel(response, url).catch(() => response) : response));
      }
      const files = /\/(manifests|details)\/([^/]+)\/v(\d+)\.json/.exec(url);
      if (files && files[2] === channelId && built[files[3]]) return Promise.resolve(json(files[1] === 'manifests' ? built[files[3]].manifest : built[files[3]].details));
      return realFetch(input, init);
    };
    window.addEventListener('delve-tapes-update', event => {
      try { state = JSON.parse(event.detail); } catch (e) { return; }
      if (state.items.length) current = null;   // rebuilt as a new version on the next lineup
      document.dispatchEvent(new Event('visibilitychange'));   // the site re-reads its lineup when the tab becomes visible
    });
  }
  let tapesHelperInstalled = false, tapesChannelDirty = false, tapesChannelWasOn = settings.tapesOn;
  function tapesChannelState(startIndex) {
    const playableTapes = stack.filter(e => e.on).map(stackedTape);
    return { items: playableTapes.map(t => t.item), details: playableTapes.map(t => t.detail || {}), startIndex };
  }
  function installTapesHelper(state) {
    try {
      const s = document.createElement('script');
      s.textContent = '(' + tapesPageHelper.toString() + ')(' + JSON.stringify(TAPES_CHANNEL_ID) + ',' + JSON.stringify(state) + ');';
      (document.head || root).appendChild(s);
      s.remove();
      tapesHelperInstalled = true;
    } catch (e) { console.warn('[delve] could not add the TAPES channel; playing the stack is unavailable'); }
  }
  function addTapesChannel() {
    const state = tapesChannelState(0);
    let startId = '';
    try { startId = sessionStorage.getItem(TAPES_START_KEY) || ''; sessionStorage.removeItem(TAPES_START_KEY); } catch (e) { /* start at the first tape */ }
    state.startIndex = Math.max(0, state.items.findIndex(item => tapeKey(item) === startId));
    root.toggleAttribute('data-delve-tapes-empty', !state.items.length);
    installTapesHelper(state);
  }
  // Stack or feature changes reach the page's channel at once; the site shows or drops the channel on its next lineup read.
  function syncTapesChannel() {
    tapesChannelDirty = false;
    tapesChannelWasOn = settings.tapesOn;
    const state = settings.tapesOn ? tapesChannelState(0) : { items: [], details: [], startIndex: 0 };
    root.toggleAttribute('data-delve-tapes-empty', !state.items.length);
    if (tapesHelperInstalled) { window.dispatchEvent(new CustomEvent('delve-tapes-update', { detail: JSON.stringify(state) })); return; }
    if (!state.items.length) return;
    installTapesHelper(state);
    document.dispatchEvent(new Event('visibilitychange'));
  }
  if (settings.tapesOn) { addTapesChannel(); fillTapeDetails(); }

  // The check-out button for a program.
  const tapeButtons = new Set();
  function makeTapeButton(item, inActionRow) {
    if (!settings.tapesOn || !item || typeof item.id !== 'string' || !item.id || !Number.isInteger(item.duration) || item.duration <= 0) return null;
    const btn = el('button', 'bbtn bbtn-outline delve-tape-save' + (inActionRow ? ' guide-channel-btn' : ''));   // the row's styling hangs on the site's class
    btn.type = 'button';
    const paint = () => {
      const saved = isSaved(item);
      btn.textContent = saved ? 'Checked out' : 'Check out tape';
      btn.setAttribute('aria-pressed', String(saved));
      btn.disabled = !saved && shelfFull();
      btn.title = btn.disabled ? 'You can have ' + MAX_TAPES + ' tapes checked out. Return one, or wait for one to be returned after 48 hours.' : '';
    };
    tapeButtons.add(btn);
    btn.addEventListener('click', () => { toggleTape(item); paint(); });
    btn.repaint = paint;
    paint();
    return btn;
  }
  // In the guide the button lives in the site's action row (WATCH, VIEW CHANNEL), for the program the site's "Now playing"
  // block shows (found by the same lookup that adds its IMDb / Archive links).
  let tapeSaveButton = null;
  function removeSaveButton() {
    if (tapeSaveButton && tapeSaveButton.parentNode && tapeSaveButton.parentNode.matches('.delve-tape-save-row')) tapeSaveButton.parentNode.remove();
    if (tapeSaveButton) tapeSaveButton.remove();
    tapeSaveButton = null;
  }
  function nowPlayingItem(blockIndex) {
    const { block, title } = NOW_BLOCKS[blockIndex];
    const titleElement = document.querySelector(block + ' ' + title);
    const channelId = blockIndex === 0 ? highlightedChannel() : decodeURIComponent(location.pathname.split('/')[1] || '');
    const found = titleElement && channelId && nowCache.get(channelId + '|' + titleElement.textContent.trim());
    return (found && found.item) || null;
  }
  // Where the button goes: the guide's action row, or, in watch mode, the player info under the player.
  function ensureSaveButton() {
    const actions = document.querySelector('.app--guide .stage-info-col > .guide-actions');
    const playerInfo = actions ? null : document.querySelector(NOW_BLOCKS[1].block);
    const host = actions || playerInfo;
    const item = host && (actions ? nowPlayingItem(0) : nowPlayingItem(1));
    if (!host || !item) { removeSaveButton(); return; }
    const buttonKey = tapeKey(item) + (actions ? '|row' : '|info');
    if (!tapeSaveButton || tapeSaveButton.dataset.itemId !== buttonKey) {
      removeSaveButton();
      tapeSaveButton = makeTapeButton(item, !!actions);
      if (tapeSaveButton) tapeSaveButton.dataset.itemId = buttonKey;
    }
    if (!tapeSaveButton) return;
    if (actions) { if (tapeSaveButton.parentNode !== actions) actions.append(tapeSaveButton); return; }
    if (!tapeSaveButton.parentNode || !tapeSaveButton.parentNode.matches('.delve-tape-save-row') || tapeSaveButton.parentNode.parentNode !== playerInfo) {
      const row = el('div', 'guide-info-now-desc delve-tape-save-row');
      row.append(tapeSaveButton);
      playerInfo.insertBefore(row, playerInfo.querySelector('.vcr-progress'));
    }
  }

  // The guide panel gets two tabs, GUIDE and TAPES. TAPES hides the guide and shows the tape stack as a table in its place.
  const readTapesMode = () => { try { return sessionStorage.getItem(TAPES_MODE_KEY) === '1'; } catch (e) { return false; } };   // kept across the reload Play causes
  function setTapesMode(on) {
    tapesMode = on;
    try { sessionStorage.setItem(TAPES_MODE_KEY, on ? '1' : '0'); } catch (e) { /* the mode is not kept */ }
  }
  let modeTabs = null, tapeTable = null, tapesMode = readTapesMode();
  const guidePanel = () => document.querySelector(':is(.app--guide, .app--watch:not(.app--channel)) .tv-grid');
  // Writes only what changed: any write wakes the page observer, which calls this again.
  function paintTabs() {
    if (!modeTabs) return;
    modeTabs.querySelectorAll('button').forEach(b => {
      const on = (b.dataset.view === 'tapes') === tapesMode;
      if (b.classList.contains('view-switch-key--on') !== on) b.classList.toggle('view-switch-key--on', on);
      if (b.getAttribute('aria-selected') !== String(on)) b.setAttribute('aria-selected', String(on));
    });
    const tapesTab = modeTabs.querySelector('[data-view="tapes"]');
    const label = 'Tapes (' + tapes.length + '/' + MAX_TAPES + ')';
    if (tapesTab.textContent !== label) tapesTab.textContent = label;
  }
  // Reload with the TAPES channel tuned: the guide opens on the channel in localStorage "spelunkr-last-channel". In watch the
  // page is reloaded on the channel's own address; the site opens a channel address in watch when history.state has a returnTo.
  function playFrom(entry) {
    try {
      sessionStorage.setItem(TAPES_START_KEY, entry.key);
      localStorage.setItem('spelunkr-last-channel', TAPES_CHANNEL_ID);
    } catch (e) { console.warn('[delve] could not tune the TAPES channel; Play from here is unavailable'); return; }
    if (document.querySelector('.app--watch:not(.app--channel)')) history.replaceState({ ...history.state, returnTo: TAPES_CHANNEL_ID, watch: true }, '', '/' + TAPES_CHANNEL_ID);
    location.reload();
  }
  const tapeTitleCell = tape => {
    const title = el('div', 'delve-tape-title');
    title.append(el('span', 'delve-tape-name', tape.item.title));
    if (tape.item.year) title.append(el('span', 'btag btag-ghost', tape.item.year));
    return title;
  };
  let draggedEntry = null;
  function stackRow(entry) {
    const tape = stackedTape(entry);
    const row = el('div', 'delve-tape-row delve-stack-row');
    row.draggable = true;
    row.addEventListener('dragstart', e => { draggedEntry = entry; e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', entry.key); });
    row.addEventListener('dragend', () => { draggedEntry = null; row.classList.remove('delve-drop-before', 'delve-drop-after'); });
    row.addEventListener('dragover', e => {
      if (!draggedEntry || draggedEntry === entry) return;
      e.preventDefault();
      const after = e.clientY > row.getBoundingClientRect().top + row.offsetHeight / 2;
      row.classList.toggle('delve-drop-after', after);
      row.classList.toggle('delve-drop-before', !after);
    });
    row.addEventListener('dragleave', () => row.classList.remove('delve-drop-before', 'delve-drop-after'));
    row.addEventListener('drop', e => {
      if (!draggedEntry || draggedEntry === entry) return;
      e.preventDefault();
      const after = row.classList.contains('delve-drop-after');
      stack = stack.filter(x => x !== draggedEntry);
      stack.splice(stack.indexOf(entry) + (after ? 1 : 0), 0, draggedEntry);
      draggedEntry = null;
      saveStack();
      renderTapes();
    });
    const grip = el('div', 'delve-tape-grip', '☰');
    grip.title = 'Drag to reorder';
    const play = el('button', 'bbtn bbtn-gold delve-tape-play', 'Play');
    play.type = 'button';
    play.disabled = !entry.on;
    play.setAttribute('aria-label', 'Play from ' + tape.item.title);
    play.addEventListener('click', () => playFrom(entry));
    const onOff = el('button', 'bbtn bbtn-outline delve-tape-action', entry.on ? 'On' : 'Off');
    onOff.type = 'button';
    onOff.setAttribute('aria-pressed', String(entry.on));
    onOff.setAttribute('aria-label', 'Play ' + tape.item.title + ' on the channel');
    onOff.addEventListener('click', () => { entry.on = !entry.on; saveStack(); renderTapes(); });
    const out = el('button', 'bbtn bbtn-outline delve-tape-remove', 'Return');
    out.type = 'button';
    out.title = 'Return this tape';
    out.setAttribute('aria-label', 'Return ' + tape.item.title);
    out.addEventListener('click', () => { removeTape(tape); renderTapes(); });
    const due = el('div', 'delve-tape-due', dueText(tape));
    due.tape = tape;
    row.append(grip, play, tapeTitleCell(tape), el('div', 'delve-tape-length', fmtDur(tape.item.duration)), due, onOff, out);
    return row;
  }
  function renderTapes() {
    paintTabs();
    tapeButtons.forEach(b => { if (b.isConnected) b.repaint(); else tapeButtons.delete(b); });
    if (!tapeTable) return;
    tapeTable.textContent = '';
    if (!stack.length) {
      tapeTable.append(el('p', 'delve-tapes-empty', 'No tapes checked out. Open a program in the guide and press Check out tape.'));
      return;
    }
    const head = el('div', 'delve-tape-head delve-stack-row');
    ['', '', 'Tape', 'Length', 'Due in', 'On', ''].forEach(name => head.append(el('div', null, name)));
    tapeTable.append(head);
    stack.forEach(entry => tapeTable.append(stackRow(entry)));
  }
  // In watch mode the panel is as tall as the whole guide (in the guide view its height is fixed); the tape table is shorter, so the panel is held at the guide's height.
  let heldGuide = null;
  function holdGuideHeight(grid, hold) {
    if (!hold) { grid.style.minHeight = ''; heldGuide = null; return; }
    if (heldGuide === grid) return;
    grid.style.minHeight = '';
    const inTapesMode = root.hasAttribute('data-delve-tapes-mode');
    root.removeAttribute('data-delve-tapes-mode');
    if (tapeTable) tapeTable.style.display = 'none';
    const guideHeight = grid.offsetHeight;
    if (tapeTable) tapeTable.style.display = '';
    if (inTapesMode) root.setAttribute('data-delve-tapes-mode', '1');
    grid.style.minHeight = guideHeight + 'px';
    heldGuide = grid;
  }
  window.addEventListener('resize', () => { heldGuide = null; });
  function removeTapesUi() {
    if (modeTabs) modeTabs.remove();
    if (tapeTable) tapeTable.remove();
    const panel = guidePanel();
    if (panel) holdGuideHeight(panel, false);
    root.removeAttribute('data-delve-modes');
    root.removeAttribute('data-delve-tapes-mode');
  }
  function ensureTapes() {
    if (tapesChannelDirty || settings.tapesOn !== tapesChannelWasOn) syncTapesChannel();
    const onTapesChannel = settings.tapesOn && decodeURIComponent(location.pathname.split('/')[1] || '') === TAPES_CHANNEL_ID;
    if (root.hasAttribute('data-delve-tapes-channel') !== onTapesChannel) root.toggleAttribute('data-delve-tapes-channel', onTapesChannel);
    const grid = settings.tapesOn ? guidePanel() : null;
    if (settings.tapesOn) ensureSaveButton(); else removeSaveButton();
    if (!grid) { removeTapesUi(); return; }
    if (!modeTabs) {
      modeTabs = el('div', 'delve-modebar cv-tabs view-switch');
      modeTabs.setAttribute('role', 'tablist');
      [['guide', 'Guide'], ['tapes', 'Tapes']].forEach(([view, name]) => {
        const b = el('button', 'view-switch-key bbtn bbtn-outline', name);
        b.type = 'button';
        b.setAttribute('role', 'tab');
        b.dataset.view = view;
        b.addEventListener('click', () => { setTapesMode(view === 'tapes'); ensureTapes(); });
        modeTabs.append(b);
      });
    }
    if (grid.firstElementChild !== modeTabs) grid.prepend(modeTabs);
    if (!root.hasAttribute('data-delve-modes')) root.setAttribute('data-delve-modes', '1');
    holdGuideHeight(grid, tapesMode && !!grid.closest('.app--watch'));
    if (root.hasAttribute('data-delve-tapes-mode') !== tapesMode) root.toggleAttribute('data-delve-tapes-mode', tapesMode);
    if (!tapesMode) { if (tapeTable) tapeTable.remove(); paintTabs(); return; }
    if (!tapeTable) tapeTable = el('div', 'delve-tapes-view');
    if (tapeTable.parentNode !== grid) { grid.append(tapeTable); renderTapes(); }
    paintTabs();
  }
  // ---------------------------------------------------------------------------
  // Hidden channels are skipped. A flip or spelunk that lands on one is repeated; any other way of arriving (a click, the
  // address) takes the stream off the video. The site's keys are W, S and R (shown in its button titles).
  // ---------------------------------------------------------------------------
  const FLIP_KEYS = ['w', 's', 'r'];
  const FLIP_BUTTONS = '.player-ch-btn, .guide-ctrl-btn:not(.guide-ctrl-mute), .player-spelunk-btn';
  const FLIP_REPEAT_LIMIT = 50;   // all channels hidden: stop after one lap
  const FLIP_FRESH_MS = 10000;
  let lastFlip = null, flipRepeatsLeft = 0, repeatedOn = '', repeatingFlip = false;
  const startFlip = repeat => { lastFlip = { repeat, at: Date.now() }; flipRepeatsLeft = FLIP_REPEAT_LIMIT; };
  document.addEventListener('click', e => {
    if (repeatingFlip) return;
    const button = e.target.closest && e.target.closest(FLIP_BUTTONS);
    if (button) startFlip(() => { if (button.isConnected) button.click(); });
    else if (e.isTrusted) lastFlip = null;
  }, true);
  document.addEventListener('keydown', e => {
    if (repeatingFlip || !e.isTrusted) return;
    const typing = e.target.closest && e.target.closest('input, textarea, select, [contenteditable]');
    if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (FLIP_KEYS.indexOf(e.key.toLowerCase()) === -1) { lastFlip = null; return; }
    startFlip(() => document.dispatchEvent(new KeyboardEvent('keydown', { key: e.key, code: e.code, bubbles: true })));
  }, true);

  const guardedVideos = new WeakSet();
  let removedStream = null;
  function removeStream(video, channel) {
    const url = video.src.startsWith('blob:') ? audioStreamUrl : video.src;   // Audio tweaks swaps in a blob
    removedStream = url ? { channel, url } : null;
    video.pause();
    video.removeAttribute('src');
    video.load();
  }
  // The site would put it back only at its next retry, up to 40 s later. It seeks to live and plays once the stream loads.
  function returnRemovedStream(video, channel) {
    if (!removedStream || !video) return;
    const { channel: removedFrom, url } = removedStream;
    removedStream = null;
    if (removedFrom === channel && !video.getAttribute('src')) video.src = url;
  }
  function ensureHiddenChannelGuard() {
    const video = document.querySelector('video');
    if (video && !guardedVideos.has(video)) {
      guardedVideos.add(video);
      new MutationObserver(ensureHiddenChannelGuard).observe(video, { attributes: true, attributeFilter: ['src'] });
    }
    const channel = playingChannelId();
    if (!settings.hideChannelsOn || hiddenChannelIds().indexOf(channel) === -1) {
      repeatedOn = '';
      returnRemovedStream(video, channel);
      return;
    }
    if (video && video.getAttribute('src')) removeStream(video, channel);
    if (!lastFlip || flipRepeatsLeft <= 0 || Date.now() - lastFlip.at > FLIP_FRESH_MS || repeatedOn === channel) return;
    repeatedOn = channel;
    flipRepeatsLeft--;
    repeatingFlip = true;
    try { lastFlip.repeat(); } finally { repeatingFlip = false; }
    setTimeout(() => { if (playingChannelId() === channel) lastFlip = null; }, 1500);   // the repeat did not move: stop trying
  }

  // Channel page: a Favorite and a Hide button in their own row above the site's WATCH / GUIDE row.
  function ensureChannelActions() {
    const wanted = settings.favoritesOn || settings.hideChannelsOn;
    const siteKeys = document.querySelector('.app--channel .cv-hero > .cv-keys');
    let actions = document.querySelector('.delve-chan-actions');
    if (!wanted || !siteKeys) {
      if (wanted && document.querySelector('.app--channel')) warnMissing('.cv-hero > .cv-keys', 'Favorites and Hide channels on the channel page');
      if (actions) actions.remove();
      return;
    }
    if (!actions) {
      actions = el('div', 'delve-chan-actions');
      const favorite = el('button', 'bbtn');
      favorite.type = 'button';
      favorite.addEventListener('click', () => toggleFav(currentChannelId()));
      const hide = el('button', 'bbtn bbtn-outline');
      hide.type = 'button';
      hide.addEventListener('click', () => toggleHiddenChannel(currentChannelId()));
      actions.append(favorite, hide);
    }
    if (siteKeys.previousElementSibling !== actions) siteKeys.before(actions);
    const channel = currentChannelId();
    const [favorite, hide] = actions.children;
    favorite.hidden = !settings.favoritesOn;
    hide.hidden = !settings.hideChannelsOn;
    const fav = isFav(channel), hidden = isHiddenChannel(channel);
    favorite.className = fav ? 'bbtn bbtn-gold' : 'bbtn bbtn-outline';
    favorite.setAttribute('aria-pressed', String(fav));
    if (favorite.textContent !== 'FAVORITE') favorite.textContent = 'FAVORITE';
    const hideText = hidden ? 'UNHIDE CHANNEL' : 'HIDE CHANNEL';
    if (hide.textContent !== hideText) hide.textContent = hideText;
  }

  let knownChannelIds = [];
  function ensureGuide() {
    ensureChannelActions();
    const siteChannels = Array.from(document.querySelectorAll('.tv-grid > .tv-grid-body > .grid-row'), row => row.dataset.channel).filter(Boolean);
    if (siteChannels.length) knownChannelIds = siteChannels;
    ensureBar();
    const rows = guideRows();
    if (!rows.length) return;
    ensureStars(rows);
    ensureHideButtons(rows);
    applyFilter(rows);
    applyOrder(rows);
  }

  // The star marks or unmarks the channel; it must never tune it (capture phase, before the site sees the click).
  document.addEventListener('click', e => {
    const star = e.target && e.target.closest && e.target.closest('.delve-star');
    if (!star) return;
    e.stopPropagation(); e.preventDefault();
    const row = star.closest('.grid-row');
    if (row && row.dataset.channel) toggleFav(row.dataset.channel);
  }, true);

  document.addEventListener('click', e => {
    const btn = e.target && e.target.closest && e.target.closest('.delve-hidebtn');
    if (!btn) return;
    e.stopPropagation(); e.preventDefault();
    const row = btn.closest('.grid-row');
    if (row && row.dataset.channel) toggleHiddenChannel(row.dataset.channel);
  }, true);

  // ---------------------------------------------------------------------------
  // Color palettes: Teal, Pink, Dark and Coastal recolor the site's default look (theme-8s). The drawer's Palette drop-down
  // sets data-delve-palette on the page root and every palette rule needs it. Each palette's rules are built when the
  // script loads from PALETTE_TEMPLATE (40b) by shifting the site's blues and purples (and, for Pink and Dark, its orange
  // and red) to the palette's hue; `exact` fixes a source color to a chosen result.
  // ---------------------------------------------------------------------------
  const TEAL_RING = ['#1F8F88', '#1C8780', '#1A7E78', '#187670', '#166D68', '#146560', '#125C58', '#0E4A46'];
  const insetRing = (colors, step) => colors.map((color, i) => `inset 0 0 0 ${(i + 1) * step}px ${color}`).join(', ');
  const outerRing = colors => colors.slice().reverse().map((color, i) => `0 0 0 ${i + 1}px ${color}`).join(', ');
  // Teal's variables are chosen by hand; the other palettes take theirs from the template.
  const TEAL_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #021614; --bg-base: #04201F; --bg-deep: #04201F; --8s-strip: #04201F; --8s-head: #062826; --8s-line: #021210;
  --8s-box: #0B3533; --bg-panel: #0B3533; --border-color: #1F8F88; --border-bold: #1F8F88;
  --8s-blue-1: #8FD8D2; --8s-blue-2: #4FB3AB; --text-dim: #8FC9C4; --text-mid: #C6ECE8; --8s-soft: #E2F7F5; --gold-bg: rgba(79, 179, 171, .16);
  --8s-yellow: #FFB347; --gold: #FFB347; --8s-fill: linear-gradient(180deg, #FFB347, #D98E22);
  --8s-dusk: linear-gradient(180deg, #04201F 0%, #06302E 46%, #0A3F3B 100%);
  --8s-sunset: linear-gradient(180deg, #04201F 0%, #06302E 50%, #0B4A44 100%);
  --8s-rows: repeating-linear-gradient(0deg, #021614 0, #0A3A37 136px, #0A3A37 202px, #021614 338px);
  --8s-blue-btn: linear-gradient(180deg, #0F5A54 0%, #0D524D 60%, #0B4A44 100%);
  --8s-orange: linear-gradient(180deg, #0F5A54 0%, #0D524D 50%, #0B4A44 100%);
  --8s-orange-btn: linear-gradient(180deg, #0F5A54 0%, #0D524D 45%, #0B4A44 100%);
  --8s-ring-btn: inset 0 0 0 1px #7FB5B0, inset 0 0 0 2px #141414;
  --8s-ring: ${insetRing(TEAL_RING, 1)};
  --8s-ring-hero: ${insetRing(TEAL_RING, 2)};
  --8s-ring-out: ${outerRing(TEAL_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 4, 6].map(i => TEAL_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 4, 6].map(i => TEAL_RING[i]))};
}
`;
  // Coastal is light: text the site fixes to white needs the dark text color (body raises the specificity above the site's rules).
  const COASTAL_RULES = `
html.theme-8s@P, html.theme-8s@P body, html.theme-8s@P .about-copy { color: var(--text); }
html.theme-8s@P body :is(.app-box-title, .bbtn-outline, .header-nav-item, .header-signin, .header-user, .prevue-header-clock, .player-channel-num, .view-switch-key, .dvr-rw-btn, .dvr-ff-btn, .vcr-elapsed, .player-upcoming-title, .guide-ctrl-ch, .guide-ctrl-ch-word, .player-live, .player-viewers-num, .guide-info-now-title, .guide-info-upcoming-title, .guide-channel-btn, .grid-program-title, .grid-program.current .grid-program-title, .key-word, .player-spelunk-btn, .guide-watch-btn, .sb-left, .sb-right, .sched-dial-name, .sched-key, .sched-key--lit, .sched-pick-select, .directory-card-desc, .directory-card-now-title, .bbtn-gold) { color: var(--text); }
html.theme-8s@P body .grid-row.highlighted .grid-channel-info :is(.grid-channel-num, .grid-channel-name-text, .grid-channel-viewers) { color: var(--text); }
html.theme-8s@P :is(.bbtn-outline, .bbtn-gold) { color: var(--text); }
html.theme-8s@P .popup-toggle-btn--on { color: var(--text); background: var(--8s-orange-btn); }
html.theme-8s@P .popup-toggle-btn:not(.popup-toggle-btn--on) { color: var(--text-mid); }
html.theme-8s@P body .tvma-tag { color: var(--red); }
`;
  const DARK_GOLD = [217, 154, 43], DARK_GOLD_DEEP = [176, 122, 24];
  const STORMY_MORNING_RING = ['#345779', '#315171', '#2E4C68', '#2B4660', '#274058', '#243A4F', '#213447', '#1D2E3F'];
  // Stormy Morning (dark), generated from hue 210 and accent hue 38.
  const STORMY_MORNING_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #070A0E; --bg-base: #0C131A; --bg-deep: #0C131A; --8s-strip: #0C131A; --8s-head: #0F171F; --8s-line: #040609; --8s-box: #18232D;
  --bg-panel: #18232D; --border-color: #345779; --border-bold: #345779; --8s-blue-1: #94B8DB; --8s-blue-2: #5485B6; --text-dim: #9FB8D1;
  --text-mid: #C9DCED; --8s-soft: #E2EDF8; --cyan: #A0C8EE; --cyan-bg: rgba(160, 200, 238, .1); --green: #A0C8EE; --8s-accent: #A0C8EE;
  --8s-yellow: #FABA4C; --gold: #FABA4C; --8s-dusk: linear-gradient(180deg, #0C131A 0%, #111A22 46%, #15202B 100%);
  --8s-sunset: linear-gradient(180deg, #0C131A 0%, #111A22 50%, #172430 100%);
  --8s-rows: repeating-linear-gradient(0deg, #070A0E 0, #121C26 136px, #121C26 202px, #070A0E 338px);
  --8s-blue-btn: linear-gradient(180deg, #253E56 0%, #1C2E40 60%, #121F2B 100%);
  --8s-orange: linear-gradient(180deg, #345779 0%, #2B4660 50%, #1D2E3F 100%);
  --8s-orange-btn: linear-gradient(180deg, #253E56 0%, #1C2E40 45%, #121F2B 100%); --8s-ring-btn: inset 0 0 0 1px #8FA6BC, inset 0 0 0 2px #141414;
  --gold-bg: rgba(84, 133, 182, .16); --8s-fill: linear-gradient(180deg, #FABA4C, #EDA01C);
  --8s-ring: ${insetRing(STORMY_MORNING_RING, 1)};
  --8s-ring-hero: ${insetRing(STORMY_MORNING_RING, 2)};
  --8s-ring-out: ${outerRing(STORMY_MORNING_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 4, 6].map(i => STORMY_MORNING_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 4, 6].map(i => STORMY_MORNING_RING[i]))};
}
`;
  const STORMY_MORNING_LIGHT_RING = ['#8EA9C2', '#84A1BC', '#7A99B6', '#7091B0', '#6689AA', '#5C81A4', '#57799A', '#51718F'];
  // Stormy Morning (light), generated from hue 210 and accent hue 38.
  const STORMY_MORNING_LIGHT_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #C3D1DF; --bg-base: #DEE6ED; --bg-deep: #DEE6ED; --8s-strip: #C4CCD4; --8s-head: #C4CCD4; --8s-line: #B9C2CB; --8s-box: #F0F4F7;
  --bg-panel: #F0F4F7; --border-color: #8EA9C2; --border-bold: #8EA9C2; --text: #1E2C38; --8s-blue-1: #2E4D6B; --8s-blue-2: #476785;
  --text-dim: #496179; --text-mid: #2C3F52; --8s-soft: #1E2C38; --cyan: #264D73; --cyan-bg: rgba(38, 77, 115, .12); --green: #264D73; --red: #B12525;
  --8s-accent: #264D73; --8s-yellow: #6C4709; --gold: #6C4709; --8s-dusk: linear-gradient(180deg, #DEE6ED 0%, #E8EDF3 46%, #DCE0E5 100%);
  --8s-sunset: linear-gradient(180deg, #DEE6ED 0%, #E4EBF1 50%, #E7E2DA 100%);
  --8s-rows: repeating-linear-gradient(0deg, #D1DBE6 0, #E8EDF3 136px, #E8EDF3 202px, #D1DBE6 338px);
  --8s-blue-btn: linear-gradient(180deg, #E8EDF3 0%, #D4DEE8 60%, #BDCCDB 100%); --8s-ring-btn: inset 0 0 0 1px #F0F4F7, inset 0 0 0 2px #476785;
  --8s-ws-l: none; --8s-ws-m: none; --8s-ws-s: none; --8s-orange: linear-gradient(180deg, #FAB742 0%, #F4A825 50%, #DE9312 100%);
  --8s-orange-btn: linear-gradient(180deg, #FAB742 0%, #F4A825 45%, #DE9312 100%); --gold-bg: rgba(244, 166, 37, .14);
  --8s-fill: linear-gradient(180deg, #F4A625, #DE9212);
  --8s-ring: ${insetRing(STORMY_MORNING_LIGHT_RING, 1)};
  --8s-ring-hero: ${insetRing(STORMY_MORNING_LIGHT_RING, 2)};
  --8s-ring-out: ${outerRing(STORMY_MORNING_LIGHT_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 4, 6].map(i => STORMY_MORNING_LIGHT_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 4, 6].map(i => STORMY_MORNING_LIGHT_RING[i]))};
}
`;
  const STORMY_MORNING_LIGHT_RULES = `
html.theme-8s@P :is(body, .delve-drawer, .delve-changelog-scrim) :is(.hp-stat-label, .hp-tunein-hint, .hp-pitch-line, .hp-directory-link, .hp-about-link, .hp-ad-btn, .grid-channel-rewind, .cv-desc, .keys-more-btn, .gs-title, .gs-guide-key, .tuning-slate-sub, .tuning-dots, .tuning-slate-notice, .prevue-header-logo, .onboarding-body, .onboarding-items li, .comment-popover-text, .popup-bubble-text, .comment-marker-preview) { color: var(--text); }
html.theme-8s@P :is(.delve-drawer, .delve-changelog-scrim) :is(.bbtn-outline, .bbtn-gold, .guide-info-now-title) { color: var(--text); }
html.theme-8s@P body .about-copy :is(i, strong, b) { color: var(--text); }
html.theme-8s@P body .sched-steps li b { color: var(--bg-panel); }
html.theme-8s@P .delve-select option, html.theme-8s@P .delve-group-head .desc-toggle-arrow { color: var(--text); }
html.theme-8s@P .reaction-floater { color: #FAB742; }
html.theme-8s@P .reaction-btn-inline { color: #FAB742; }
html.theme-8s@P .reaction-btn-inline svg { filter: drop-shadow(1px 0 0 var(--text)) drop-shadow(-1px 0 0 var(--text)) drop-shadow(0 1px 0 var(--text)) drop-shadow(0 -1px 0 var(--text)); }
`;
  const TEAL_LIGHT_RING = ['#8EC2BE', '#84BCB8', '#7AB6B1', '#70B0AB', '#66AAA5', '#5CA49E', '#579A94', '#518F8A'];
  // Teal (light), generated from hue 175 and accent hue 35.
  const TEAL_LIGHT_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #B4EFEA; --bg-base: #D5F6F3; --bg-deep: #D5F6F3; --8s-strip: #BCDCDA; --8s-head: #BCDCDA; --8s-line: #AED5D2; --8s-box: #ECFBFA;
  --bg-panel: #ECFBFA; --border-color: #8EC2BE; --border-bold: #8EC2BE; --text: #1A302E; --8s-blue-1: #265955; --8s-blue-2: #478580;
  --text-dim: #3F6965; --text-mid: #305A56; --8s-soft: #1E3836; --cyan: #1D5551; --cyan-bg: rgba(29, 85, 81, .12); --green: #1D5551; --red: #B12525;
  --8s-accent: #1D5551; --8s-yellow: #784C0A; --gold: #784C0A; --8s-dusk: linear-gradient(180deg, #D5F6F3 0%, #E2F9F7 46%, #D7EAE9 100%);
  --8s-sunset: linear-gradient(180deg, #D5F6F3 0%, #DDF8F6 50%, #EEE3D3 100%);
  --8s-rows: repeating-linear-gradient(0deg, #C4F2EE 0, #E2F9F7 136px, #E2F9F7 202px, #C4F2EE 338px);
  --8s-blue-btn: linear-gradient(180deg, #E8F3F2 0%, #D4E8E6 60%, #BDDBD9 100%); --8s-ring-btn: inset 0 0 0 1px #ECFBFA, inset 0 0 0 2px #478580;
  --8s-ws-l: none; --8s-ws-m: none; --8s-ws-s: none; --8s-orange: linear-gradient(180deg, #FAAE42 0%, #F49E25 50%, #DE8A12 100%);
  --8s-orange-btn: linear-gradient(180deg, #FAAE42 0%, #F49E25 45%, #DE8A12 100%); --gold-bg: rgba(244, 161, 37, .14);
  --8s-fill: linear-gradient(180deg, #F4A125, #DE8C12);
  --8s-ring: ${insetRing(TEAL_LIGHT_RING, 1)};
  --8s-ring-hero: ${insetRing(TEAL_LIGHT_RING, 2)};
  --8s-ring-out: ${outerRing(TEAL_LIGHT_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 4, 6].map(i => TEAL_LIGHT_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 4, 6].map(i => TEAL_LIGHT_RING[i]))};
}
`;
  const TEAL_LIGHT_RULES = `
html.theme-8s@P :is(body, .delve-drawer, .delve-changelog-scrim) :is(.hp-stat-label, .hp-tunein-hint, .hp-pitch-line, .hp-directory-link, .hp-about-link, .hp-ad-btn, .grid-channel-rewind, .cv-desc, .keys-more-btn, .gs-title, .gs-guide-key, .tuning-slate-sub, .tuning-dots, .tuning-slate-notice, .prevue-header-logo, .onboarding-body, .onboarding-items li, .comment-popover-text, .popup-bubble-text, .comment-marker-preview) { color: var(--text); }
html.theme-8s@P :is(.delve-drawer, .delve-changelog-scrim) :is(.bbtn-outline, .bbtn-gold, .guide-info-now-title) { color: var(--text); }
html.theme-8s@P body .about-copy :is(i, strong, b) { color: var(--text); }
html.theme-8s@P body .sched-steps li b { color: var(--bg-panel); }
html.theme-8s@P .delve-select option, html.theme-8s@P .delve-group-head .desc-toggle-arrow { color: var(--text); }
html.theme-8s@P .reaction-floater { color: #FAAE42; }
html.theme-8s@P .reaction-btn-inline { color: #FAAE42; }
html.theme-8s@P .reaction-btn-inline svg { filter: drop-shadow(1px 0 0 var(--text)) drop-shadow(-1px 0 0 var(--text)) drop-shadow(0 1px 0 var(--text)) drop-shadow(0 -1px 0 var(--text)); }
`;
  const PINK_LIGHT_RING = ['#F65AAF', '#F54CA7', '#F33EA0', '#F03098', '#EE2290', '#EB1589', '#DD1480', '#CD1478'];
  // Pink (light), generated from hue 328 and accent hue 269.
  const PINK_LIGHT_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #FF5CB4; --bg-base: #FF85C7; --bg-deep: #FF85C7; --8s-strip: #D47DAC; --8s-head: #D47DAC; --8s-line: #E0A3C4; --8s-box: #FFA1D4;
  --bg-panel: #FFA1D4; --border-color: #F65AAF; --border-bold: #F65AAF; --text: #27161F; --8s-blue-1: #2F1423; --8s-blue-2: #854768;
  --text-dim: #4D2E3F; --text-mid: #341C29; --8s-soft: #381E2C; --cyan: #4B1A34; --cyan-bg: rgba(75, 26, 52, .12); --green: #4B1A34; --red: #9B2121;
  --8s-accent: #4B1A34; --8s-yellow: #39096C; --gold: #39096C; --8s-dusk: linear-gradient(180deg, #FF85C7 0%, #FF94CE 46%, #DE9CBF 100%);
  --8s-sunset: linear-gradient(180deg, #FF85C7 0%, #FF8FCB 50%, #BB8EEB 100%);
  --8s-rows: repeating-linear-gradient(0deg, #FF70BD 0, #FF94CE 136px, #FF94CE 202px, #FF70BD 338px);
  --8s-blue-btn: linear-gradient(180deg, #FF94CE 0%, #FF75C0 60%, #FF52AF 100%); --8s-ring-btn: inset 0 0 0 1px #FFA1D4, inset 0 0 0 2px #854768;
  --8s-ws-l: none; --8s-ws-m: none; --8s-ws-s: none; --8s-orange: linear-gradient(180deg, #D2AAFD 0%, #BF8BF9 50%, #AA68F3 100%);
  --8s-orange-btn: linear-gradient(180deg, #D2AAFD 0%, #BF8BF9 45%, #AA68F3 100%); --gold-bg: rgba(137, 37, 244, .14);
  --8s-fill: linear-gradient(180deg, #8925F4, #7512DE);
  --8s-ring: ${insetRing(PINK_LIGHT_RING, 1)};
  --8s-ring-hero: ${insetRing(PINK_LIGHT_RING, 2)};
  --8s-ring-out: ${outerRing(PINK_LIGHT_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 4, 6].map(i => PINK_LIGHT_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 4, 6].map(i => PINK_LIGHT_RING[i]))};
}
`;
  const PINK_LIGHT_RULES = `
html.theme-8s@P :is(body, .delve-drawer, .delve-changelog-scrim) :is(.hp-stat-label, .hp-tunein-hint, .hp-pitch-line, .hp-directory-link, .hp-about-link, .hp-ad-btn, .grid-channel-rewind, .cv-desc, .keys-more-btn, .gs-title, .gs-guide-key, .tuning-slate-sub, .tuning-dots, .tuning-slate-notice, .prevue-header-logo, .onboarding-body, .onboarding-items li, .comment-popover-text, .popup-bubble-text, .comment-marker-preview, .player-last-btn) { color: var(--text); }
html.theme-8s@P :is(.delve-drawer, .delve-changelog-scrim) :is(.bbtn-outline, .bbtn-gold, .guide-info-now-title) { color: var(--text); }
html.theme-8s@P body .about-copy :is(i, strong, b) { color: var(--text); }
html.theme-8s@P body .sched-steps li b { color: var(--bg-panel); }
html.theme-8s@P body .grid-row.active .grid-program.current .grid-program-title { color: var(--text); }
html.theme-8s@P .delve-select option, html.theme-8s@P .delve-group-head .desc-toggle-arrow { color: var(--text); }
html.theme-8s@P .reaction-floater { color: #9A42FA; }
html.theme-8s@P .reaction-btn-inline { color: #9A42FA; }
html.theme-8s@P .reaction-btn-inline svg { filter: drop-shadow(1px 0 0 var(--text)) drop-shadow(-1px 0 0 var(--text)) drop-shadow(0 1px 0 var(--text)) drop-shadow(0 -1px 0 var(--text)); }
`;
  const COASTAL_LIGHT_RING = ['#8EA8C3', '#869FBB', '#7E97B2', '#768EA9', '#6E86A0', '#667D97', '#5E748E', '#4F6479'];
  // Coastal (light): cream #FFEEB3 surfaces, mint #B4D7CD headers, steel #8EA8C3 frames and orange #F47321 accents; text and highlight darkened to pass contrast.
  const COASTAL_LIGHT_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #F2DE94; --bg-base: #FFEEB3; --bg-deep: #FFEEB3; --8s-strip: #B4D7CD; --8s-head: #B4D7CD; --8s-line: #C9B873;
  --8s-box: #FFF6D6; --bg-panel: #FFF6D6; --border-color: #8EA8C3; --border-bold: #8EA8C3;
  --text: #1F2A36; --8s-blue-1: #2F4F70; --8s-blue-2: #5B7391; --text-dim: #44566B; --text-mid: #34445A; --8s-soft: #1F2A36; --gold-bg: rgba(244, 115, 33, .14);
  --cyan: #164A3D; --cyan-bg: rgba(22, 74, 61, .12); --green: #164A3D; --red: #B12525; --8s-accent: #164A3D;
  --8s-yellow: #8F3208; --gold: #8F3208; --8s-fill: linear-gradient(180deg, #F47321, #D95F12);
  --8s-dusk: linear-gradient(180deg, #FFEEB3 0%, #FFF3CC 46%, #DCE9E3 100%);
  --8s-sunset: linear-gradient(180deg, #FFEEB3 0%, #FFF0BD 50%, #FBD7B0 100%);
  --8s-rows: repeating-linear-gradient(0deg, #F5E3A0 0, #FFF3CC 136px, #FFF3CC 202px, #F5E3A0 338px);
  --8s-blue-btn: linear-gradient(180deg, #DCE6F0 0%, #C7D5E3 60%, #B9CADB 100%);
  --8s-orange: linear-gradient(180deg, #FF9A52 0%, #F47321 50%, #EA6A1A 100%);
  --8s-orange-btn: linear-gradient(180deg, #FF9A52 0%, #F47321 45%, #EA6A1A 100%);
  --8s-ring-btn: inset 0 0 0 1px #FFF6D6, inset 0 0 0 2px #44566B;
  --8s-ws-l: none; --8s-ws-m: none; --8s-ws-s: none;
  --8s-ring: ${insetRing(COASTAL_LIGHT_RING, 1)};
  --8s-ring-hero: ${insetRing(COASTAL_LIGHT_RING, 2)};
  --8s-ring-out: ${outerRing(COASTAL_LIGHT_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 4, 6].map(i => COASTAL_LIGHT_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 4, 6].map(i => COASTAL_LIGHT_RING[i]))};
}
`;
  const COASTAL_LIGHT_RULES = `
html.theme-8s@P :is(body, .delve-drawer, .delve-changelog-scrim) :is(.hp-stat-label, .hp-tunein-hint, .hp-pitch-line, .hp-directory-link, .hp-about-link, .hp-ad-btn, .grid-channel-rewind, .cv-desc, .keys-more-btn, .gs-title, .gs-guide-key, .tuning-slate-sub, .tuning-dots, .tuning-slate-notice, .prevue-header-logo, .onboarding-body, .onboarding-items li, .comment-popover-text, .popup-bubble-text, .comment-marker-preview, .player-last-btn) { color: var(--text); }
html.theme-8s@P :is(.delve-drawer, .delve-changelog-scrim) :is(.bbtn-outline, .bbtn-gold, .guide-info-now-title) { color: var(--text); }
html.theme-8s@P body .about-copy :is(i, strong, b) { color: var(--text); }
html.theme-8s@P body .sched-steps li b { color: var(--bg-panel); }
html.theme-8s@P body .grid-row.active .grid-program.current .grid-program-title { color: var(--text); }
html.theme-8s@P .delve-select option, html.theme-8s@P .delve-group-head .desc-toggle-arrow { color: var(--text); }
html.theme-8s@P .reaction-floater { color: #FF9A52; }
html.theme-8s@P .reaction-btn-inline { color: #FF9A52; }
html.theme-8s@P .reaction-btn-inline svg { filter: drop-shadow(1px 0 0 var(--text)) drop-shadow(-1px 0 0 var(--text)) drop-shadow(0 1px 0 var(--text)) drop-shadow(0 -1px 0 var(--text)); }
`;
  const COASTAL_DARK_RING = ['#2B6583', '#295E79', '#265770', '#245067', '#214A5E', '#1E4355', '#1B3C4C', '#193543'];
  // Coastal (dark), generated from hue 200 and accent hue 23.
  const COASTAL_DARK_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #050C0F; --bg-base: #09161D; --bg-deep: #09161D; --8s-strip: #09161D; --8s-head: #0B1B23; --8s-line: #03070A; --8s-box: #142731;
  --bg-panel: #142731; --border-color: #2B6583; --border-bold: #2B6583; --8s-blue-1: #94C3DB; --8s-blue-2: #5495B6; --text-dim: #9FC0D1;
  --text-mid: #C9E1ED; --8s-soft: #E2F1F8; --cyan: #A0D4EE; --cyan-bg: rgba(160, 212, 238, .1); --green: #A0D4EE; --8s-accent: #A0D4EE;
  --8s-yellow: #FF8A3D; --gold: #FF8A3D; --8s-dusk: linear-gradient(180deg, #09161D 0%, #0D1E26 46%, #102530 100%);
  --8s-sunset: linear-gradient(180deg, #09161D 0%, #0D1E26 50%, #122A36 100%);
  --8s-rows: repeating-linear-gradient(0deg, #050C0F 0, #0E212A 136px, #0E212A 202px, #050C0F 338px);
  --8s-blue-btn: linear-gradient(180deg, #183A4A 0%, #14303E 60%, #0D212B 100%);
  --8s-orange: linear-gradient(180deg, #183A4A 0%, #14303E 50%, #0D212B 100%);
  --8s-orange-btn: linear-gradient(180deg, #183A4A 0%, #14303E 45%, #0D212B 100%); --8s-ring-btn: inset 0 0 0 1px #8FADBC, inset 0 0 0 2px #141414;
  --gold-bg: rgba(244, 115, 33, .18); --8s-fill: linear-gradient(180deg, #FF9A52, #F47321);
  --8s-ring: ${insetRing(COASTAL_DARK_RING, 1)};
  --8s-ring-hero: ${insetRing(COASTAL_DARK_RING, 2)};
  --8s-ring-out: ${outerRing(COASTAL_DARK_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 4, 6].map(i => COASTAL_DARK_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 4, 6].map(i => COASTAL_DARK_RING[i]))};
}
`;
  const DARK_LIGHT_RING = ['#C2B18E', '#BCAA84', '#B6A27A', '#B09B70', '#AA9466', '#A48C5C', '#9A8357', '#8F7A51'];
  // Dark (light), generated from hue 40 and accent hue 38.
  const DARK_LIGHT_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #DFD6C3; --bg-base: #EDE8DE; --bg-deep: #EDE8DE; --8s-strip: #D4CFC4; --8s-head: #D4CFC4; --8s-line: #CBC5B9; --8s-box: #F7F5F0;
  --bg-panel: #F7F5F0; --border-color: #C2B18E; --border-bold: #C2B18E; --text: #38301E; --8s-blue-1: #62502A; --8s-blue-2: #857047;
  --text-dim: #716244; --text-mid: #5A4C30; --8s-soft: #38301E; --cyan: #5F4B20; --cyan-bg: rgba(95, 75, 32, .12); --green: #5F4B20; --red: #B12525;
  --8s-accent: #5F4B20; --8s-yellow: #6C4809; --gold: #6C4809; --8s-dusk: linear-gradient(180deg, #EDE8DE 0%, #F3EFE8 46%, #E5E2DC 100%);
  --8s-sunset: linear-gradient(180deg, #EDE8DE 0%, #F1EDE4 50%, #E7E2DA 100%);
  --8s-rows: repeating-linear-gradient(0deg, #E6DFD1 0, #F3EFE8 136px, #F3EFE8 202px, #E6DFD1 338px);
  --8s-blue-btn: linear-gradient(180deg, #F3EFE8 0%, #E8E1D4 60%, #DBD1BD 100%); --8s-ring-btn: inset 0 0 0 1px #F7F5F0, inset 0 0 0 2px #857047;
  --8s-ws-l: none; --8s-ws-m: none; --8s-ws-s: none; --8s-orange: linear-gradient(180deg, #FAB742 0%, #F4A925 50%, #DE9412 100%);
  --8s-orange-btn: linear-gradient(180deg, #FAB742 0%, #F4A925 45%, #DE9412 100%); --gold-bg: rgba(244, 168, 37, .14);
  --8s-fill: linear-gradient(180deg, #F4A825, #DE9412);
  --8s-ring: ${insetRing(DARK_LIGHT_RING, 1)};
  --8s-ring-hero: ${insetRing(DARK_LIGHT_RING, 2)};
  --8s-ring-out: ${outerRing(DARK_LIGHT_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 4, 6].map(i => DARK_LIGHT_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 4, 6].map(i => DARK_LIGHT_RING[i]))};
}
`;
  const DARK_LIGHT_RULES = `
html.theme-8s@P :is(body, .delve-drawer, .delve-changelog-scrim) :is(.hp-stat-label, .hp-tunein-hint, .hp-pitch-line, .hp-directory-link, .hp-about-link, .hp-ad-btn, .grid-channel-rewind, .cv-desc, .keys-more-btn, .gs-title, .gs-guide-key, .tuning-slate-sub, .tuning-dots, .tuning-slate-notice, .prevue-header-logo, .onboarding-body, .onboarding-items li, .comment-popover-text, .popup-bubble-text, .comment-marker-preview, .player-last-btn) { color: var(--text); }
html.theme-8s@P :is(.delve-drawer, .delve-changelog-scrim) :is(.bbtn-outline, .bbtn-gold, .guide-info-now-title) { color: var(--text); }
html.theme-8s@P body .about-copy :is(i, strong, b) { color: var(--text); }
html.theme-8s@P body .sched-steps li b { color: var(--bg-panel); }
html.theme-8s@P body .grid-row.active .grid-program.current .grid-program-title { color: var(--text); }
html.theme-8s@P .delve-select option, html.theme-8s@P .delve-group-head .desc-toggle-arrow { color: var(--text); }
html.theme-8s@P .reaction-floater { color: #FAB742; }
html.theme-8s@P .reaction-btn-inline { color: #FAB742; }
html.theme-8s@P .reaction-btn-inline svg { filter: drop-shadow(1px 0 0 var(--text)) drop-shadow(-1px 0 0 var(--text)) drop-shadow(0 1px 0 var(--text)) drop-shadow(0 -1px 0 var(--text)); }
`;
  const MATINEE_RING = ['#85293B', '#7B2637', '#722433', '#692230', '#601F2C', '#561D28', '#4D1A24', '#441820'];
  // Matinee (dark), generated from hue 348 and accent hue 40.
  const MATINEE_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #100507; --bg-base: #1D090D; --bg-deep: #1D090D; --8s-strip: #1D090D; --8s-head: #230B10; --8s-line: #0A0304; --8s-box: #321319;
  --bg-panel: #321319; --border-color: #85293B; --border-bold: #85293B; --8s-blue-1: #DB94A2; --8s-blue-2: #B65467; --text-dim: #D19FA8;
  --text-mid: #EDC9D0; --8s-soft: #F8E2E7; --cyan: #EEA0AF; --cyan-bg: rgba(238, 160, 175, .1); --green: #EEA0AF; --8s-accent: #EEA0AF;
  --8s-yellow: #FAC04C; --gold: #FAC04C; --8s-dusk: linear-gradient(180deg, #1D090D 0%, #270C11 46%, #310F16 100%);
  --8s-sunset: linear-gradient(180deg, #1D090D 0%, #270C11 50%, #371118 100%);
  --8s-rows: repeating-linear-gradient(0deg, #100507 0, #2B0D13 136px, #2B0D13 202px, #100507 338px);
  --8s-blue-btn: linear-gradient(180deg, #5E1D29 0%, #46151F 60%, #2F0E15 100%);
  --8s-orange: linear-gradient(180deg, #85293B 0%, #692230 50%, #441820 100%);
  --8s-orange-btn: linear-gradient(180deg, #5E1D29 0%, #46151F 45%, #2F0E15 100%); --8s-ring-btn: inset 0 0 0 1px #BC8F98, inset 0 0 0 2px #141414;
  --gold-bg: rgba(182, 84, 103, .16); --8s-fill: linear-gradient(180deg, #FAC04C, #EDA71C);
  --8s-ring: ${insetRing(MATINEE_RING, 1)};
  --8s-ring-hero: ${insetRing(MATINEE_RING, 2)};
  --8s-ring-out: ${outerRing(MATINEE_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 4, 6].map(i => MATINEE_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 4, 6].map(i => MATINEE_RING[i]))};
}
`;
  const MATINEE_LIGHT_RING = ['#C28E98', '#BC848F', '#B67A86', '#B0707D', '#AA6674', '#A45C6B', '#9A5764', '#8F515D'];
  // Matinee (light), generated from hue 348 and accent hue 40.
  const MATINEE_LIGHT_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #EAB9C2; --bg-base: #F3D8DD; --bg-deep: #F3D8DD; --8s-strip: #DABEC4; --8s-head: #DABEC4; --8s-line: #D2B2B8; --8s-box: #FAEDF0;
  --bg-panel: #FAEDF0; --border-color: #C28E98; --border-bold: #C28E98; --text: #381E23; --8s-blue-1: #6B2E3A; --8s-blue-2: #854753;
  --text-dim: #794952; --text-mid: #522C33; --8s-soft: #381E23; --cyan: #732635; --cyan-bg: rgba(115, 38, 53, .12); --green: #732635; --red: #B12525;
  --8s-accent: #732635; --8s-yellow: #604408; --gold: #604408; --8s-dusk: linear-gradient(180deg, #F3D8DD 0%, #F7E4E7 46%, #E9D8DB 100%);
  --8s-sunset: linear-gradient(180deg, #F3D8DD 0%, #F5E0E4 50%, #ECE4D5 100%);
  --8s-rows: repeating-linear-gradient(0deg, #EEC8D0 0, #F7E4E7 136px, #F7E4E7 202px, #EEC8D0 338px);
  --8s-blue-btn: linear-gradient(180deg, #F3E8EA 0%, #E8D4D8 60%, #DBBDC3 100%); --8s-ring-btn: inset 0 0 0 1px #FAEDF0, inset 0 0 0 2px #854753;
  --8s-ws-l: none; --8s-ws-m: none; --8s-ws-s: none; --8s-orange: linear-gradient(180deg, #FABD42 0%, #F4AF25 50%, #DE9A12 100%);
  --8s-orange-btn: linear-gradient(180deg, #FABD42 0%, #F4AF25 45%, #DE9A12 100%); --gold-bg: rgba(244, 178, 37, .14);
  --8s-fill: linear-gradient(180deg, #F4B225, #DE9D12);
  --8s-ring: ${insetRing(MATINEE_LIGHT_RING, 1)};
  --8s-ring-hero: ${insetRing(MATINEE_LIGHT_RING, 2)};
  --8s-ring-out: ${outerRing(MATINEE_LIGHT_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 4, 6].map(i => MATINEE_LIGHT_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 4, 6].map(i => MATINEE_LIGHT_RING[i]))};
}
`;
  const MATINEE_LIGHT_RULES = `
html.theme-8s@P :is(body, .delve-drawer, .delve-changelog-scrim) :is(.hp-stat-label, .hp-tunein-hint, .hp-pitch-line, .hp-directory-link, .hp-about-link, .hp-ad-btn, .grid-channel-rewind, .cv-desc, .keys-more-btn, .gs-title, .gs-guide-key, .tuning-slate-sub, .tuning-dots, .tuning-slate-notice, .prevue-header-logo, .onboarding-body, .onboarding-items li, .comment-popover-text, .popup-bubble-text, .comment-marker-preview, .player-last-btn) { color: var(--text); }
html.theme-8s@P :is(.delve-drawer, .delve-changelog-scrim) :is(.bbtn-outline, .bbtn-gold, .guide-info-now-title) { color: var(--text); }
html.theme-8s@P body .about-copy :is(i, strong, b) { color: var(--text); }
html.theme-8s@P body .sched-steps li b { color: var(--bg-panel); }
html.theme-8s@P body .grid-row.active .grid-program.current .grid-program-title { color: var(--text); }
html.theme-8s@P .delve-select option, html.theme-8s@P .delve-group-head .desc-toggle-arrow { color: var(--text); }
html.theme-8s@P .reaction-floater { color: #FABD42; }
html.theme-8s@P .reaction-btn-inline { color: #FABD42; }
html.theme-8s@P .reaction-btn-inline svg { filter: drop-shadow(1px 0 0 var(--text)) drop-shadow(-1px 0 0 var(--text)) drop-shadow(0 1px 0 var(--text)) drop-shadow(0 -1px 0 var(--text)); }
`;
  const LICHEN_RING = ['#347948', '#317143', '#2E683E', '#2B603A', '#275835', '#244F30', '#21472B', '#1D3F27'];
  // Lichen (dark), generated from hue 137 and accent hue 39.
  const LICHEN_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #070E09; --bg-base: #0C1A10; --bg-deep: #0C1A10; --8s-strip: #0C1A10; --8s-head: #0F1F14; --8s-line: #040905; --8s-box: #182D1E;
  --bg-panel: #182D1E; --border-color: #347948; --border-bold: #347948; --8s-blue-1: #94DBA8; --8s-blue-2: #54B670; --text-dim: #9FD1AD;
  --text-mid: #C9EDD4; --8s-soft: #E2F8E9; --cyan: #A0EEB6; --cyan-bg: rgba(160, 238, 182, .1); --green: #A0EEB6; --8s-accent: #A0EEB6;
  --8s-yellow: #FCE5B8; --gold: #FCE5B8; --8s-dusk: linear-gradient(180deg, #0C1A10 0%, #112216 46%, #152B1B 100%);
  --8s-sunset: linear-gradient(180deg, #0C1A10 0%, #112216 50%, #17301E 100%);
  --8s-rows: repeating-linear-gradient(0deg, #070E09 0, #122618 136px, #122618 202px, #070E09 338px);
  --8s-blue-btn: linear-gradient(180deg, #255633 0%, #1C4026 60%, #122B19 100%);
  --8s-orange: linear-gradient(180deg, #347948 0%, #2B603A 50%, #1D3F27 100%);
  --8s-orange-btn: linear-gradient(180deg, #255633 0%, #1C4026 45%, #122B19 100%); --8s-ring-btn: inset 0 0 0 1px #8FBC9C, inset 0 0 0 2px #141414;
  --gold-bg: rgba(84, 182, 112, .16); --8s-fill: linear-gradient(180deg, #FCE5B8, #F3CD83);
  --8s-ring: ${insetRing(LICHEN_RING, 1)};
  --8s-ring-hero: ${insetRing(LICHEN_RING, 2)};
  --8s-ring-out: ${outerRing(LICHEN_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 4, 6].map(i => LICHEN_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 4, 6].map(i => LICHEN_RING[i]))};
}
`;
  const LICHEN_LIGHT_RING = ['#8EC29D', '#84BC94', '#7AB68B', '#70B083', '#66AA7A', '#5CA471', '#579A6A', '#518F63'];
  // Lichen (light), generated from hue 137 and accent hue 39.
  const LICHEN_LIGHT_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #C3DFCB; --bg-base: #DEEDE2; --bg-deep: #DEEDE2; --8s-strip: #C4D4C9; --8s-head: #C4D4C9; --8s-line: #B9CBBE; --8s-box: #F0F7F2;
  --bg-panel: #F0F7F2; --border-color: #8EC29D; --border-bold: #8EC29D; --text: #1E3826; --8s-blue-1: #265935; --8s-blue-2: #478559;
  --text-dim: #3F694B; --text-mid: #305A3C; --8s-soft: #1E3826; --cyan: #1D552D; --cyan-bg: rgba(29, 85, 45, .12); --green: #1D552D; --red: #B12525;
  --8s-accent: #1D552D; --8s-yellow: #6C4A09; --gold: #6C4A09; --8s-dusk: linear-gradient(180deg, #DEEDE2 0%, #E8F3EB 46%, #DCE5DE 100%);
  --8s-sunset: linear-gradient(180deg, #DEEDE2 0%, #E4F1E8 50%, #E7E2DA 100%);
  --8s-rows: repeating-linear-gradient(0deg, #D1E6D7 0, #E8F3EB 136px, #E8F3EB 202px, #D1E6D7 338px);
  --8s-blue-btn: linear-gradient(180deg, #E8F3EB 0%, #D4E8DA 60%, #BDDBC5 100%); --8s-ring-btn: inset 0 0 0 1px #F0F7F2, inset 0 0 0 2px #478559;
  --8s-ws-l: none; --8s-ws-m: none; --8s-ws-s: none; --8s-orange: linear-gradient(180deg, #FABA42 0%, #F4AC25 50%, #DE9712 100%);
  --8s-orange-btn: linear-gradient(180deg, #FABA42 0%, #F4AC25 45%, #DE9712 100%); --gold-bg: rgba(244, 173, 37, .14);
  --8s-fill: linear-gradient(180deg, #F4AD25, #DE9812);
  --8s-ring: ${insetRing(LICHEN_LIGHT_RING, 1)};
  --8s-ring-hero: ${insetRing(LICHEN_LIGHT_RING, 2)};
  --8s-ring-out: ${outerRing(LICHEN_LIGHT_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 4, 6].map(i => LICHEN_LIGHT_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 4, 6].map(i => LICHEN_LIGHT_RING[i]))};
}
`;
  const LICHEN_LIGHT_RULES = `
html.theme-8s@P :is(body, .delve-drawer, .delve-changelog-scrim) :is(.hp-stat-label, .hp-tunein-hint, .hp-pitch-line, .hp-directory-link, .hp-about-link, .hp-ad-btn, .grid-channel-rewind, .cv-desc, .keys-more-btn, .gs-title, .gs-guide-key, .tuning-slate-sub, .tuning-dots, .tuning-slate-notice, .prevue-header-logo, .onboarding-body, .onboarding-items li, .comment-popover-text, .popup-bubble-text, .comment-marker-preview, .player-last-btn) { color: var(--text); }
html.theme-8s@P :is(.delve-drawer, .delve-changelog-scrim) :is(.bbtn-outline, .bbtn-gold, .guide-info-now-title) { color: var(--text); }
html.theme-8s@P body .about-copy :is(i, strong, b) { color: var(--text); }
html.theme-8s@P body .sched-steps li b { color: var(--bg-panel); }
html.theme-8s@P body .grid-row.active .grid-program.current .grid-program-title { color: var(--text); }
html.theme-8s@P .delve-select option, html.theme-8s@P .delve-group-head .desc-toggle-arrow { color: var(--text); }
html.theme-8s@P .reaction-floater { color: #FABA42; }
html.theme-8s@P .reaction-btn-inline { color: #FABA42; }
html.theme-8s@P .reaction-btn-inline svg { filter: drop-shadow(1px 0 0 var(--text)) drop-shadow(-1px 0 0 var(--text)) drop-shadow(0 1px 0 var(--text)) drop-shadow(0 -1px 0 var(--text)); }
`;
  const DRIFTWOOD_RING = ['#795434', '#714E31', '#68492E', '#60432B', '#583D27', '#4F3824', '#473221', '#3F2C1D'];
  // Driftwood (dark), generated from hue 28 and accent hue 200.
  const DRIFTWOOD_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #0E0A07; --bg-base: #1A130C; --bg-deep: #1A130C; --8s-strip: #1A130C; --8s-head: #1F160F; --8s-line: #090604; --8s-box: #2D2218;
  --bg-panel: #2D2218; --border-color: #795434; --border-bold: #795434; --8s-blue-1: #DBB594; --8s-blue-2: #B68154; --text-dim: #D1B69F;
  --text-mid: #EDDAC9; --8s-soft: #F8ECE2; --cyan: #EEC4A0; --cyan-bg: rgba(238, 196, 160, .1); --green: #EEC4A0; --8s-accent: #EEC4A0;
  --8s-yellow: #94D8FB; --gold: #94D8FB; --8s-dusk: linear-gradient(180deg, #1A130C 0%, #221911 46%, #2B1F15 100%);
  --8s-sunset: linear-gradient(180deg, #1A130C 0%, #221911 50%, #302317 100%);
  --8s-rows: repeating-linear-gradient(0deg, #0E0A07 0, #261B12 136px, #261B12 202px, #0E0A07 338px);
  --8s-blue-btn: linear-gradient(180deg, #563B25 0%, #402C1C 60%, #2B1E12 100%);
  --8s-orange: linear-gradient(180deg, #795434 0%, #60432B 50%, #3F2C1D 100%);
  --8s-orange-btn: linear-gradient(180deg, #563B25 0%, #402C1C 45%, #2B1E12 100%); --8s-ring-btn: inset 0 0 0 1px #BCA48F, inset 0 0 0 2px #141414;
  --gold-bg: rgba(182, 129, 84, .16); --8s-fill: linear-gradient(180deg, #94D8FB, #61C0F1);
  --8s-ring: ${insetRing(DRIFTWOOD_RING, 1)};
  --8s-ring-hero: ${insetRing(DRIFTWOOD_RING, 2)};
  --8s-ring-out: ${outerRing(DRIFTWOOD_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 4, 6].map(i => DRIFTWOOD_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 4, 6].map(i => DRIFTWOOD_RING[i]))};
}
`;
  const DRIFTWOOD_LIGHT_RING = ['#C2A68E', '#BC9E84', '#B6967A', '#B08E70', '#AA8566', '#A47D5C', '#9A7557', '#8F6E51'];
  // Driftwood (light), generated from hue 28 and accent hue 200.
  const DRIFTWOOD_LIGHT_VARIABLES = `
html.theme-8s@P {
  --8s-deep: #DFD0C3; --bg-base: #EDE5DE; --bg-deep: #EDE5DE; --8s-strip: #D4CBC4; --8s-head: #D4CBC4; --8s-line: #CBC1B9; --8s-box: #F7F3F0;
  --bg-panel: #F7F3F0; --border-color: #C2A68E; --border-bold: #C2A68E; --text: #281E16; --8s-blue-1: #6B4A2E; --8s-blue-2: #856347;
  --text-dim: #715944; --text-mid: #523D2C; --8s-soft: #382A1E; --cyan: #694323; --cyan-bg: rgba(105, 67, 35, .12); --green: #694323; --red: #B12525;
  --8s-accent: #694323; --8s-yellow: #0A5478; --gold: #0A5478; --8s-dusk: linear-gradient(180deg, #EDE5DE 0%, #F3EDE8 46%, #E5E0DC 100%);
  --8s-sunset: linear-gradient(180deg, #EDE5DE 0%, #F1EAE4 50%, #DAE3E7 100%);
  --8s-rows: repeating-linear-gradient(0deg, #E6DAD1 0, #F3EDE8 136px, #F3EDE8 202px, #E6DAD1 338px);
  --8s-blue-btn: linear-gradient(180deg, #F3EDE8 0%, #E8DDD4 60%, #DBCBBD 100%); --8s-ring-btn: inset 0 0 0 1px #F7F3F0, inset 0 0 0 2px #856347;
  --8s-ws-l: none; --8s-ws-m: none; --8s-ws-s: none; --8s-orange: linear-gradient(180deg, #42BDFA 0%, #25AFF4 50%, #129ADE 100%);
  --8s-orange-btn: linear-gradient(180deg, #42BDFA 0%, #25AFF4 45%, #129ADE 100%); --gold-bg: rgba(37, 176, 244, .14);
  --8s-fill: linear-gradient(180deg, #25B0F4, #129BDE);
  --8s-ring: ${insetRing(DRIFTWOOD_LIGHT_RING, 1)};
  --8s-ring-hero: ${insetRing(DRIFTWOOD_LIGHT_RING, 2)};
  --8s-ring-out: ${outerRing(DRIFTWOOD_LIGHT_RING)};
  --8s-ring-thin: ${insetRing([0, 2, 4, 6].map(i => DRIFTWOOD_LIGHT_RING[i]), 1)};
  --8s-ring-thin-out: ${outerRing([0, 2, 4, 6].map(i => DRIFTWOOD_LIGHT_RING[i]))};
}
`;
  const DRIFTWOOD_LIGHT_RULES = `
html.theme-8s@P :is(body, .delve-drawer, .delve-search-scrim, .delve-changelog-scrim) :is(.hp-stat-label, .hp-tunein-hint, .hp-pitch-line, .hp-directory-link, .hp-about-link, .hp-ad-btn, .grid-channel-rewind, .cv-desc, .keys-more-btn, .gs-title, .gs-guide-key, .tuning-slate-sub, .tuning-dots, .tuning-slate-notice, .prevue-header-logo, .onboarding-body, .onboarding-items li, .comment-popover-text, .popup-bubble-text, .comment-marker-preview, .player-last-btn) { color: var(--text); }
html.theme-8s@P :is(.delve-drawer, .delve-search-scrim, .delve-changelog-scrim) :is(.bbtn-outline, .bbtn-gold, .guide-info-now-title) { color: var(--text); }
html.theme-8s@P body .about-copy :is(i, strong, b) { color: var(--text); }
html.theme-8s@P body .sched-steps li b { color: var(--bg-panel); }
html.theme-8s@P body .grid-row.active .grid-program.current .grid-program-title { color: var(--text); }
html.theme-8s@P .delve-select option, html.theme-8s@P .delve-group-head .desc-toggle-arrow { color: var(--text); }
html.theme-8s@P .reaction-floater { color: #42BDFA; }
html.theme-8s@P .reaction-btn-inline { color: #42BDFA; }
html.theme-8s@P .reaction-btn-inline svg { filter: drop-shadow(1px 0 0 var(--text)) drop-shadow(-1px 0 0 var(--text)) drop-shadow(0 1px 0 var(--text)) drop-shadow(0 -1px 0 var(--text)); }
`;
  const PALETTE_CONFIGS = {
    teal: {
      hue: 175, satScale: 1, satMin: 0.45, lightScale: 1, purpleTo: 300, warm: false,
      exact: {
        '38,82,178': [31, 143, 136], '38,76,167': [28, 135, 128], '37,70,155': [26, 126, 120], '37,64,143': [24, 118, 112],
        '36,58,131': [22, 109, 104], '36,52,120': [20, 101, 96], '35,48,110': [18, 92, 88], '35,44,100': [14, 74, 70],
        '226,133,58': [95, 208, 200], '128,128,255': [79, 179, 171], '255,255,0': [255, 179, 71], '217,180,0': [217, 142, 34], '90,80,112': [26, 76, 72],
      },
      variables: TEAL_VARIABLES, paper: '#F0F7F7', paperText: '#0B2E2C', photoFilter: 'hue-rotate(-35deg)',
    },
    pink: {
      hue: 328, satScale: 1, satMin: 0.9, lightScale: 1.15, keepLight: true, purpleTo: 340, warm: true, exact: {},
      variables: '', paper: '#FBF0F6', paperText: '#2A0F1C', photoFilter: 'hue-rotate(110deg)',
    },
    dark: {
      hue: 220, satScale: 0.1, satMin: 0.02, lightScale: 0.85, purpleTo: 340, warm: true,
      exact: {   // the yellow and gold become one muted gold; the site's reds (live dot, TV-MA tag) stay red
        '255,255,0': DARK_GOLD, '255,230,0': DARK_GOLD, '232,184,58': DARK_GOLD, '212,168,67': DARK_GOLD, '217,180,0': DARK_GOLD_DEEP, '201,148,24': DARK_GOLD_DEEP,
        '255,48,48': [255, 48, 48], '255,40,80': [255, 40, 80], '255,140,140': [255, 140, 140],
      },
      variables: '', paper: '#EEEEEF', paperText: '#1E1F21', photoFilter: 'grayscale(1)',
    },
    'stormy-morning': {
      hue: 210, satScale: 1, satMin: 0.45, lightScale: 1, purpleTo: 300, warm: false,
      exact: {
        '226,133,58': [92, 154, 214], '128,128,255': [84, 133, 182], '38,82,178': [52, 87, 121], '38,76,167': [49, 81, 113],
        '37,70,155': [46, 76, 104], '37,64,143': [43, 70, 96], '36,58,131': [39, 64, 88], '36,52,120': [36, 58, 79],
        '35,48,110': [33, 52, 71], '35,44,100': [29, 46, 63], '255,255,0': [250, 186, 76], '217,180,0': [248, 163, 16],
        '26,16,64': [10, 26, 41], '42,32,64': [18, 36, 54], '58,48,80': [31, 51, 71], '90,80,112': [43, 67, 90],
      },
      variables: STORMY_MORNING_VARIABLES, paper: '#F2F5F8', paperText: '#0A1A29', photoFilter: 'hue-rotate(0deg)',
    },
    'stormy-morning-light': {
      hue: 210, satScale: 0.5, satMin: 0.25, lightScale: 1, invertLightness: true, purpleTo: 300, warm: false,
      exact: {
        '226,133,58': [244, 168, 37], '128,128,255': [142, 169, 194], '38,82,178': [142, 169, 194], '38,76,167': [132, 161, 188],
        '37,70,155': [122, 153, 182], '37,64,143': [112, 145, 176], '36,58,131': [102, 137, 170], '36,52,120': [92, 129, 164],
        '35,48,110': [87, 121, 154], '35,44,100': [81, 113, 143], '255,255,0': [108, 71, 9], '217,180,0': [94, 62, 8],
        '26,16,64': [30, 44, 56], '42,32,64': [30, 44, 56], '58,48,80': [30, 44, 56], '90,80,112': [30, 44, 56],
      },
      variables: STORMY_MORNING_LIGHT_VARIABLES + COASTAL_RULES + STORMY_MORNING_LIGHT_RULES, paper: '#EFF5FA', paperText: '#1E2C38', photoFilter: 'none',
    },
    'teal-light': {
      hue: 175, satScale: 0.5, satMin: 0.25, lightScale: 1, invertLightness: true, purpleTo: 300, warm: false,
      exact: {
        '226,133,58': [244, 158, 37], '128,128,255': [142, 194, 190], '38,82,178': [142, 194, 190], '38,76,167': [132, 188, 184],
        '37,70,155': [122, 182, 177], '37,64,143': [112, 176, 171], '36,58,131': [102, 170, 165], '36,52,120': [92, 164, 158],
        '35,48,110': [87, 154, 148], '35,44,100': [81, 143, 138], '255,255,0': [120, 76, 10], '217,180,0': [94, 60, 8],
        '26,16,64': [26, 48, 46], '42,32,64': [26, 48, 46], '58,48,80': [26, 48, 46], '90,80,112': [26, 48, 46],
      },
      variables: TEAL_LIGHT_VARIABLES + COASTAL_RULES + TEAL_LIGHT_RULES, paper: '#EFFAF9', paperText: '#1A302E', photoFilter: 'none',
    },
    'pink-light': {
      hue: 328, satScale: 0.5, satMin: 0.25, lightScale: 1, invertLightness: true, purpleTo: 300, warm: false,
      exact: {
        '226,133,58': [136, 37, 244], '128,128,255': [246, 90, 175], '38,82,178': [246, 90, 175], '38,76,167': [245, 76, 167],
        '37,70,155': [243, 62, 160], '37,64,143': [240, 48, 152], '36,58,131': [238, 34, 144], '36,52,120': [235, 21, 137],
        '35,48,110': [221, 20, 128], '35,44,100': [205, 20, 120], '255,255,0': [57, 9, 108], '217,180,0': [50, 8, 94],
        '26,16,64': [39, 22, 31], '42,32,64': [39, 22, 31], '58,48,80': [39, 22, 31], '90,80,112': [39, 22, 31],
      },
      variables: PINK_LIGHT_VARIABLES + COASTAL_RULES + PINK_LIGHT_RULES, paper: '#FAEFF5', paperText: '#27161F', photoFilter: 'none',
    },
    'coastal': {
      hue: 47, satScale: 0.5, satMin: 0.25, lightScale: 1, invertLightness: true, purpleTo: 300, warm: false,
      exact: {
        '226,133,58': [244, 115, 33], '128,128,255': [142, 168, 195], '38,82,178': [142, 168, 195], '38,76,167': [134, 159, 187],
        '37,70,155': [126, 151, 178], '37,64,143': [118, 142, 169], '36,58,131': [110, 134, 160], '36,52,120': [102, 125, 151],
        '35,48,110': [94, 116, 142], '35,44,100': [79, 100, 121], '255,255,0': [143, 50, 8], '217,180,0': [112, 38, 6],
        '26,16,64': [31, 42, 54], '42,32,64': [31, 42, 54], '58,48,80': [31, 42, 54], '90,80,112': [31, 42, 54],
      },
      variables: COASTAL_LIGHT_VARIABLES + COASTAL_RULES + COASTAL_LIGHT_RULES, paper: '#FFF8E1', paperText: '#1F2A36', photoFilter: 'none',
    },
    'coastal-dark': {
      hue: 200, satScale: 1, satMin: 0.45, lightScale: 1, purpleTo: 300, warm: false,
      exact: {
        '226,133,58': [176, 70, 14], '128,128,255': [84, 149, 182], '38,82,178': [43, 101, 131], '38,76,167': [41, 94, 121],
        '37,70,155': [38, 87, 112], '37,64,143': [36, 80, 103], '36,58,131': [33, 74, 94], '36,52,120': [30, 67, 85],
        '35,48,110': [27, 60, 76], '35,44,100': [25, 53, 67], '255,255,0': [255, 138, 61], '217,180,0': [244, 115, 33],
        '26,16,64': [10, 31, 41], '42,32,64': [18, 42, 54], '58,48,80': [31, 58, 71], '90,80,112': [43, 74, 90],
      },
      variables: COASTAL_DARK_VARIABLES, paper: '#F2F6F8', paperText: '#0A1F29', photoFilter: 'hue-rotate(-10deg)',
    },
    'dark-light': {
      hue: 40, satScale: 0.5, satMin: 0.25, lightScale: 1, invertLightness: true, purpleTo: 300, warm: false,
      exact: {
        '226,133,58': [244, 169, 37], '128,128,255': [194, 177, 142], '38,82,178': [194, 177, 142], '38,76,167': [188, 170, 132],
        '37,70,155': [182, 162, 122], '37,64,143': [176, 155, 112], '36,58,131': [170, 148, 102], '36,52,120': [164, 140, 92],
        '35,48,110': [154, 131, 87], '35,44,100': [143, 122, 81], '255,255,0': [108, 72, 9], '217,180,0': [94, 63, 8],
        '26,16,64': [56, 48, 30], '42,32,64': [56, 48, 30], '58,48,80': [56, 48, 30], '90,80,112': [56, 48, 30],
      },
      variables: DARK_LIGHT_VARIABLES + COASTAL_RULES + DARK_LIGHT_RULES, paper: '#FAF7EF', paperText: '#38301E', photoFilter: 'none',
    },
    'matinee': {
      hue: 348, satScale: 1, satMin: 0.45, lightScale: 1, purpleTo: 300, warm: false,
      exact: {
        '226,133,58': [214, 92, 116], '128,128,255': [182, 84, 103], '38,82,178': [133, 41, 59], '38,76,167': [123, 38, 55],
        '37,70,155': [114, 36, 51], '37,64,143': [105, 34, 48], '36,58,131': [96, 31, 44], '36,52,120': [86, 29, 40],
        '35,48,110': [77, 26, 36], '35,44,100': [68, 24, 32], '255,255,0': [250, 192, 76], '217,180,0': [248, 171, 16],
        '26,16,64': [41, 10, 16], '42,32,64': [54, 18, 25], '58,48,80': [71, 31, 39], '90,80,112': [90, 43, 52],
      },
      variables: MATINEE_VARIABLES, paper: '#F8F2F3', paperText: '#290A10', photoFilter: 'hue-rotate(138deg)',
    },
    'matinee-light': {
      hue: 348, satScale: 0.5, satMin: 0.25, lightScale: 1, invertLightness: true, purpleTo: 300, warm: false,
      exact: {
        '226,133,58': [244, 175, 37], '128,128,255': [194, 142, 152], '38,82,178': [194, 142, 152], '38,76,167': [188, 132, 143],
        '37,70,155': [182, 122, 134], '37,64,143': [176, 112, 125], '36,58,131': [170, 102, 116], '36,52,120': [164, 92, 107],
        '35,48,110': [154, 87, 100], '35,44,100': [143, 81, 93], '255,255,0': [96, 68, 8], '217,180,0': [94, 67, 8],
        '26,16,64': [56, 30, 35], '42,32,64': [56, 30, 35], '58,48,80': [56, 30, 35], '90,80,112': [56, 30, 35],
      },
      variables: MATINEE_LIGHT_VARIABLES + COASTAL_RULES + MATINEE_LIGHT_RULES, paper: '#FAEFF1', paperText: '#381E23', photoFilter: 'none',
    },
    'lichen': {
      hue: 137, satScale: 1, satMin: 0.45, lightScale: 1, purpleTo: 300, warm: false,
      exact: {
        '226,133,58': [92, 214, 127], '128,128,255': [84, 182, 112], '38,82,178': [52, 121, 72], '38,76,167': [49, 113, 67],
        '37,70,155': [46, 104, 62], '37,64,143': [43, 96, 58], '36,58,131': [39, 88, 53], '36,52,120': [36, 79, 48],
        '35,48,110': [33, 71, 43], '35,44,100': [29, 63, 39], '255,255,0': [252, 229, 184], '217,180,0': [250, 207, 125],
        '26,16,64': [10, 41, 19], '42,32,64': [18, 54, 28], '58,48,80': [31, 71, 42], '90,80,112': [43, 90, 56],
      },
      variables: LICHEN_VARIABLES, paper: '#F2F8F3', paperText: '#0A2913', photoFilter: 'hue-rotate(-73deg)',
    },
    'lichen-light': {
      hue: 137, satScale: 0.5, satMin: 0.25, lightScale: 1, invertLightness: true, purpleTo: 300, warm: false,
      exact: {
        '226,133,58': [244, 172, 37], '128,128,255': [142, 194, 157], '38,82,178': [142, 194, 157], '38,76,167': [132, 188, 148],
        '37,70,155': [122, 182, 139], '37,64,143': [112, 176, 131], '36,58,131': [102, 170, 122], '36,52,120': [92, 164, 113],
        '35,48,110': [87, 154, 106], '35,44,100': [81, 143, 99], '255,255,0': [108, 74, 9], '217,180,0': [94, 65, 8],
        '26,16,64': [30, 56, 38], '42,32,64': [30, 56, 38], '58,48,80': [30, 56, 38], '90,80,112': [30, 56, 38],
      },
      variables: LICHEN_LIGHT_VARIABLES + COASTAL_RULES + LICHEN_LIGHT_RULES, paper: '#EFFAF2', paperText: '#1E3826', photoFilter: 'none',
    },
    'driftwood': {
      hue: 28, satScale: 1, satMin: 0.45, lightScale: 1, purpleTo: 300, warm: false,
      exact: {
        '226,133,58': [214, 148, 92], '128,128,255': [182, 129, 84], '38,82,178': [121, 84, 52], '38,76,167': [113, 78, 49],
        '37,70,155': [104, 73, 46], '37,64,143': [96, 67, 43], '36,58,131': [88, 61, 39], '36,52,120': [79, 56, 36],
        '35,48,110': [71, 50, 33], '35,44,100': [63, 44, 29], '255,255,0': [148, 216, 251], '217,180,0': [89, 194, 249],
        '26,16,64': [41, 24, 10], '42,32,64': [54, 34, 18], '58,48,80': [71, 49, 31], '90,80,112': [90, 64, 43],
      },
      variables: DRIFTWOOD_VARIABLES, paper: '#F8F5F2', paperText: '#29180A', photoFilter: 'hue-rotate(-182deg)',
    },
    'driftwood-light': {
      hue: 28, satScale: 0.5, satMin: 0.25, lightScale: 1, invertLightness: true, purpleTo: 300, warm: false,
      exact: {
        '226,133,58': [37, 175, 244], '128,128,255': [194, 166, 142], '38,82,178': [194, 166, 142], '38,76,167': [188, 158, 132],
        '37,70,155': [182, 150, 122], '37,64,143': [176, 142, 112], '36,58,131': [170, 133, 102], '36,52,120': [164, 125, 92],
        '35,48,110': [154, 117, 87], '35,44,100': [143, 110, 81], '255,255,0': [10, 84, 120], '217,180,0': [8, 66, 94],
        '26,16,64': [40, 30, 22], '42,32,64': [40, 30, 22], '58,48,80': [40, 30, 22], '90,80,112': [40, 30, 22],
      },
      variables: DRIFTWOOD_LIGHT_VARIABLES + COASTAL_RULES + DRIFTWOOD_LIGHT_RULES, paper: '#FAF4EF', paperText: '#281E16', photoFilter: 'none',
    },
  };
  const PALETTE_NAMES = ['teal', 'pink', 'dark', 'stormy-morning', 'stormy-morning-light', 'teal-light', 'pink-light', 'coastal', 'coastal-dark', 'dark-light', 'matinee', 'matinee-light', 'lichen', 'lichen-light', 'driftwood', 'driftwood-light'];

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b), delta = max - min, lightness = (max + min) / 2;
    if (delta === 0) return [0, 0, lightness];
    const saturation = delta / (1 - Math.abs(2 * lightness - 1));
    const hue = (max === r ? ((g - b) / delta) % 6 : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4) * 60;
    return [hue < 0 ? hue + 360 : hue, saturation, lightness];
  }
  function hslToRgb(hue, saturation, lightness) {
    const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation, x = chroma * (1 - Math.abs(((hue / 60) % 2) - 1)), m = lightness - chroma / 2;
    const [r, g, b] = hue < 60 ? [chroma, x, 0] : hue < 120 ? [x, chroma, 0] : hue < 180 ? [0, chroma, x] : hue < 240 ? [0, x, chroma] : hue < 300 ? [x, 0, chroma] : [chroma, 0, x];
    return [r, g, b].map(v => Math.round((v + m) * 255));
  }
  const paletteLightness = l => (l < 0.3 ? 0.55 : l < 0.5 ? 0.8 : l < 0.7 ? 0.8 + ((l - 0.5) / 0.2) * 0.2 : 1);
  // The palette's color for a source color, or null when the palette leaves it alone.
  function recolorSource([r, g, b], config) {
    const exact = config.exact[r + ',' + g + ',' + b];
    if (exact) return exact;
    const [hue, saturation, lightness] = rgbToHsl(r, g, b);
    if (saturation * (1 - Math.abs(2 * lightness - 1)) < 0.08) return null;
    let newHue;
    if (hue >= 205 && hue < config.purpleTo) newHue = config.hue + Math.max(-25, Math.min(70, hue - 230)) * 0.15;
    else if (config.warm && (hue >= 340 || hue <= 45)) newHue = config.hue + ((hue >= 340 ? hue - 360 : hue) - 20) * 0.15;
    else return null;
    const newLightness = config.invertLightness ? 1.02 - lightness * 0.85 : lightness * (config.keepLight ? 1 : paletteLightness(lightness)) * config.lightScale;
    return hslToRgb(newHue, Math.min(1, Math.max(saturation * config.satScale, config.satMin)), Math.min(1, Math.max(0, newLightness)));
  }

  const PALETTE_TOKEN = /@(\d+)(?:\/([\d.]+%?))?/g;
  const paletteHex = rgb => '#' + rgb.map(v => v.toString(16).padStart(2, '0')).join('');
  function buildPaletteCss(name) {
    const config = PALETTE_CONFIGS[name];
    const mapped = PALETTE_SOURCE_COLORS.map(source => recolorSource(source, config));
    const gate = `[data-delve-palette="${name}"]`;
    const mappedColor = key => mapped[PALETTE_SOURCE_COLORS.findIndex(source => source.join(',') === key)];
    const lines = PALETTE_TEMPLATE.trim().split('\n').filter(line => !line.includes('@P') || Array.from(line.matchAll(/@(\d+)/g)).some(match => mapped[match[1]]));
    const rules = lines.join('\n').replace(PALETTE_TOKEN, (_, index, alpha) => {
      const rgb = mapped[index] || PALETTE_SOURCE_COLORS[index];
      return alpha === undefined ? paletteHex(rgb) : `rgba(${rgb.join(',')},${alpha})`;
    });
    // Hand rules: the offer panel's paper, text and photo, the marathon cell, and Delve's own yellow touches.
    const current = mappedColor('128,128,255'), accent = mappedColor('255,255,0');
    let extra = `
html.theme-8s@P .hp-newspaper-ad::before { background: ${config.paper} !important; }
html.theme-8s@P .hp-ad-header, html.theme-8s@P .hp-ad-nb, html.theme-8s@P .hp-ad-line { color: ${config.paperText} !important; }
html.theme-8s@P .hp-ad-image { filter: ${config.photoFilter}; }
`;
    if (current) extra += `html.theme-8s@P .grid-program.marathon.marathon--block.current { background-color: rgba(${current.join(', ')}, .16) !important; }\n`;
    if (accent) {
      const accentRgb = accent.join(', ');
      extra += `@keyframes delve-update-glow-${name} {
  0%, 100% { box-shadow: 0 0 3px 0 var(--gold), 0 0 6px 1px rgba(${accentRgb}, .35); }
  50% { box-shadow: 0 0 8px 2px var(--gold), 0 0 16px 4px rgba(${accentRgb}, .55); }
}
html.theme-8s@P[data-delve-update] [data-delve-btn] { animation-name: delve-update-glow-${name}; }
`;
    }
    return (rules + '\n' + config.variables + extra).replaceAll('@P', gate);
  }
  const allPaletteCss = () => PALETTE_NAMES.map(buildPaletteCss).join('\n');

  function applyPalette() {
    const look = paletteLook(settings.palette, settings.mode);
    if (look === 'site') root.removeAttribute('data-delve-palette');
    else root.setAttribute('data-delve-palette', look);
  }

  // ---------------------------------------------------------------------------
  // Color palettes: the site's own rules that write a blue, purple or orange straight into their CSS (the site's color
  // variables cannot reach these), as one template. @N is the Nth color of PALETTE_SOURCE_COLORS, @N/A the same with
  // opacity A, @P the palette's switch on the page root. Generated from the site's stylesheets (index, App, Directory,
  // Schedule, SubmitBump, Updates, about): regenerate when a site update brings a blue back.
  // ---------------------------------------------------------------------------
  const PALETTE_SOURCE_COLORS = ('33,40,90 0,10,48 38,82,178 255,255,0 10,22,96 16,32,128 226,133,58 10,22,40 26,16,64 42,32,64 58,48,80 42,32,80 90,80,112 6,11,30 136,153,204 11,47,196 255,40,80 205,217,255 223,230,255 4,10,46 212,168,67 11,15,38 10,4,40 28,10,87 214,220,255 168,168,255 128,128,255 255,48,48 32,0,87 0,16,64 230,232,255 47,18,80 75,33,65 104,47,49 132,61,34 161,76,19 190,90,3 58,24,73 122,54,40 188,89,4 163,77,17 139,66,29 114,54,41 78,36,60 151,71,23 90,85,200 42,38,200 2,2,200 217,180,0 38,76,167 37,70,155 37,64,143 36,58,131 36,52,120 35,48,110 35,44,100 133,123,190 35,50,112 163,163,188 92,92,118 70,70,95 52,52,77 122,122,147 232,184,58 201,148,24 0,8,48 255,140,140 10,14,42 124,128,184 124,134,174 26,46,160 10,10,58 0,10,64')
    .split(' ').map(color => color.split(',').map(Number));
  const PALETTE_TEMPLATE = `
html.theme-8s@P.tv .sign-off-card{background:@0/0.97}
html.theme-8s@P .scard-notice{background:@1/0.55;box-shadow:inset 0 0 0 1px @2}
html.theme-8s:where(@P) .grid-axis-tick:before{border-left:1px solid @3/.35}
html.theme-8s@P .tv-grid--tiles .grid-row .grid-programs{background:@4}
html.theme-8s@P .tv-grid--tiles .grid-row:nth-child(2n) .grid-programs{background:@5}
html.theme-8s@P .tv-grid--tiles.tv-grid--tiles .grid-program{background-color:@2/0.32;box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .tv-grid--tiles.tv-grid--tiles .grid-program.current{background-color:@2/0.50}
html.theme-8s@P .cv-chat{background:@0}
html.theme-8s@P .stage-sound-prompt{box-shadow:inset 0 2px @6,0 0 0 2px #141414}
html.theme-8s:where(@P) .hp-tv-still-play{color:@7;border:2px solid @7}
html.theme-8s:where(@P) .hp-ad-header{color:@8}
html.theme-8s:where(@P) .hp-ad-body{color:@9}
html.theme-8s:where(@P) .hp-ad-benefits{color:@10}
html.theme-8s:where(@P) .hp-ad-benefits li:before{color:@8}
html.theme-8s:where(@P) .hp-ad-btn{background:@8;border:2px solid @8}
html.theme-8s:where(@P) .hp-ad-btn:hover{background:@11}
html.theme-8s:where(@P) .hp-ad-fine{color:@12}
html.theme-8s:where(@P) .hp-ad-checkbox{color:@10}
html.theme-8s:where(@P) .boot-slate{background:@13}
html.theme-8s:where(@P) .boot-slate-note{color:@14}
html.theme-8s:where(@P) .route-blank{background:@13}
html.theme-8s:where(@P) .tuning-slate{background:@15}
html.theme-8s:where(@P) .tuning-slate-title{text-shadow:-2px 0 @16/.75,2px 0 rgba(0,210,255,.75)}
html.theme-8s:where(@P) .tuning-slate-sub{color:@17}
html.theme-8s:where(@P) .tuning-slate-notice{color:@18}
html.theme-8s:where(@P) .tuning-slate-still~.tuning-slate-inner:before{background:radial-gradient(ellipse closest-side,@19/0.80,@19/0.66 55%,@19/0.00)}
html.theme-8s:where(@P) .channel-overlay{background:@13/0.85}
html.theme-8s:where(@P) .grid-row.active .grid-channel-rewind{border-color:@13/0.30;background:@13/0.10}
html.theme-8s:where(@P) .grid-row.active .grid-program{border-left-color:@13/0.15}
html.theme-8s:where(@P) .grid-row.active .grid-channel-viewers{border-color:@13/0.45}
html.theme-8s:where(@P) .grid-row.active .grid-program-year{border-color:@13/0.30}
html.theme-8s:where(@P) .bump-attribution{color:@20/0.50}
html.theme-8s:where(@P) .up-next-card--scene{background:@21}
html.theme-8s:where(@P) .still-watching{background:@22/0.86}
html.theme-8s:where(@P) .onboarding-backdrop{background:@13/0.78}
html.theme-8s:where(@P) .release-backdrop{background:@13/0.78}
html.theme-8s:where(@P) .auth-modal-backdrop{background:@13/0.85}
html.theme-8s:where(@P) .clip-mode-overlay{background:@13/0.88}
html.theme-8s@P{--bg-deep:@23;--bg-base:@23;--bg-panel:@0;--border-color:@2;--border-bold:@2;--text-mid:@24;--text-dim:@25;--gold:@3;--gold-bg:@26/.16;--red:@27;--8s-strip:@23;--8s-box:@0;--8s-head:@28;--8s-line:@1;--8s-deep:@29;--8s-yellow:@3;--8s-soft:@30;--8s-blue-1:@25;--8s-blue-2:@26;--8s-sunset:linear-gradient(180deg, @31 0%, @32 18%, @33 40%, @34 62%, @35 82%, @36 100%);--8s-dusk:linear-gradient(180deg, @31 0%, @37 46%, @32 68%, @33 88%, @38 100%);--8s-orange:linear-gradient(180deg, @39 0%, @40 25%, @41 50%, @42 75%, @43 100%);--8s-orange-btn:linear-gradient(180deg, @39 0%, @44 45%, @43 100%);--8s-blue-btn:linear-gradient(180deg, @45 0%, @46 60%, @47 100%);--8s-rows:repeating-linear-gradient(0deg, @29 0px, @5 136px, @5 202px, @29 338px);--8s-fill:linear-gradient(180deg, @3, @48);--8s-ring:inset 0 0 0 1px @2, inset 0 0 0 2px @49, inset 0 0 0 3px @50, inset 0 0 0 4px @51, inset 0 0 0 5px @52, inset 0 0 0 6px @53, inset 0 0 0 7px @54, inset 0 0 0 8px @55;--8s-ring-hero:inset 0 0 0 2px @2, inset 0 0 0 4px @49, inset 0 0 0 6px @50, inset 0 0 0 8px @51, inset 0 0 0 10px @52, inset 0 0 0 12px @53, inset 0 0 0 14px @54, inset 0 0 0 16px @55;--8s-ring-out:0 0 0 1px @55, 0 0 0 2px @54, 0 0 0 3px @53, 0 0 0 4px @52, 0 0 0 5px @51, 0 0 0 6px @50, 0 0 0 7px @49, 0 0 0 8px @2;--8s-ring-thin:inset 0 0 0 1px @2, inset 0 0 0 2px @50, inset 0 0 0 3px @52, inset 0 0 0 4px @54;--8s-ring-thin-out:0 0 0 1px @54, 0 0 0 2px @52, 0 0 0 3px @50, 0 0 0 4px @2;--8s-ring-btn:inset 0 0 0 1px @56, inset 0 0 0 2px #141414}
html.theme-8s@P .bbtn-gold,html.theme-8s@P .bbtn-gold:hover{box-shadow:inset 0 2px @6}
html.theme-8s@P .si-divider{border-top:1px solid @2}
html.theme-8s@P .header-nav-item,html.theme-8s@P .header-nav-item.bbtn{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .header-nav-item.active,html.theme-8s@P .header-nav-item.active:hover{box-shadow:inset 0 2px @6}
html.theme-8s@P .statusbar,html.theme-8s@P .app-footer{background:@57}
html.theme-8s@P .skin-switch-opt,html.theme-8s@P .skin-switch-opt:hover{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .skin-switch-opt--on,html.theme-8s@P .skin-switch-opt--on:hover{box-shadow:inset 0 2px @6}
html.theme-8s@P .menu-skin{border-top:1px solid @2}
html.theme-8s@P .popup-toggle-btn:not(.popup-toggle-btn--on){color:@58;background:linear-gradient(180deg,@59,@60 60%,@61);box-shadow:inset 0 0 0 1px @62,inset 0 0 0 2px #141414}
html.theme-8s@P .stage-volume-bar--social-hidden .comment-btn,html.theme-8s@P .stage-volume-bar--social-hidden .react-toggle,html.theme-8s@P .stage-volume-bar--social-hidden .reaction-btn-inline{color:@58;background:linear-gradient(180deg,@59,@60 60%,@61);box-shadow:inset 0 0 0 1px @62,inset 0 0 0 2px #141414}
html.theme-8s@P .guide-info-now{border-top:1px solid @2}
html.theme-8s@P .vcr-bar{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .vcr-bar-live-marker{background:@27}
html.theme-8s@P .vcr-hover-time{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .player-live-dot{background:@27}
html.theme-8s@P .player-volume-slider{background:linear-gradient(to right,@3 0%,@48 var(--volume-pct, 50%),@29 var(--volume-pct, 50%),@29 100%);box-shadow:0 0 0 1px @2}
html.theme-8s@P .reaction-bar-inline--cooling .reaction-btn-inline:after{background:@39}
html.theme-8s@P .dvr-pause-btn.bbtn,html.theme-8s@P .dvr-pause-btn.bbtn:hover{box-shadow:inset 0 2px @6}
html.theme-8s@P .view-switch .view-switch-key--on.bbtn,html.theme-8s@P .view-switch .view-switch-key--on.bbtn:hover{background:linear-gradient(180deg,#f6d980,@63 60%,@64)}
html.theme-8s@P .stage--watch .stage-player-info{border-top:1px solid @2}
html.theme-8s@P .player-upcoming{border-top:1px solid @2}
html.theme-8s@P .player-upcoming-item+.player-upcoming-item{border-left:1px solid @2}
html.theme-8s@P .audio-overlay-now-playing{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .audio-overlay-np-link{border:1px solid @2}
html.theme-8s@P .tuning-slate{background:linear-gradient(180deg,@5,@29)}
html.theme-8s@P .tuning-slate-still~.tuning-slate-inner:before{background:radial-gradient(ellipse closest-side,@65/0.80,@65/0.62 55%,@65/0.00)}
html.theme-8s@P .tuning-slate-retune{box-shadow:inset 0 2px @6}
html.theme-8s@P .channel-overlay{background:@0/0.94}
html.theme-8s@P .tv-grid::-webkit-scrollbar-thumb{box-shadow:inset 0 0 0 1px @56}
html.theme-8s@P .grid-row.active .grid-program.current{background:@26/0.16}
html.theme-8s@P .grid-program.current{background:@26/0.16}
html.theme-8s@P .tvma-tag{color:@66}
html.theme-8s@P .bump-renderer{background:@67;box-shadow:inset 0 0 0 2px @2,inset 0 0 0 4px @50,inset 0 0 0 6px @52,inset 0 0 0 8px @55}
html.theme-8s@P .bump-text{color:@3}
html.theme-8s@P .bump-channel-tag{box-shadow:inset 0 0 0 2px @26}
html.theme-8s@P .up-next-card{background:@67;box-shadow:inset 0 0 0 2px @2,inset 0 0 0 4px @50,inset 0 0 0 6px @52,inset 0 0 0 8px @55}
html.theme-8s@P .up-next-card--scene{background:@21}
html.theme-8s@P .up-next-header,html.theme-8s@P .up-next-when{color:var(--ch-color, @3)}
html.theme-8s@P .up-next-title{color:@3}
html.theme-8s@P .comment-popover-item{border-bottom:1px solid @2}
html.theme-8s@P .popup-bubble-blip{background:@27}
html.theme-8s@P .comment-input-field{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .comment-input-field::placeholder{color:@68}
html.theme-8s@P .comment-input-submit{box-shadow:inset 0 2px @6}
html.theme-8s@P .onboarding-backdrop,html.theme-8s@P .auth-modal-backdrop{background:@22/0.78}
html.theme-8s@P .onboarding-dot{background:@2}
html.theme-8s@P .release-backdrop{background:@22/0.78}
html.theme-8s@P .release-banner-frame{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .auth-modal-header{border-bottom:1px solid @2}
html.theme-8s@P .hp-about-link,html.theme-8s@P .hp-directory-link{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .hp-live-dot{background:@27}
html.theme-8s@P .hp-tunein-btn.bbtn{box-shadow:inset 0 2px @6,0 0 0 2px #141414}
html.theme-8s@P .hp-ad-btn.bbtn,html.theme-8s@P .hp-ad-btn.bbtn:hover{box-shadow:inset 0 2px @6}
html.theme-8s@P .about-list li{border-left:3px solid @2}
html.theme-8s@P .about-copy .about-last{border-top:1px solid @2}
html.theme-8s@P .updates-entry{border-top:1px solid @2}
html.theme-8s@P .updates-picture{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .updates-pages{border-top:1px solid @2}
html.theme-8s@P .gs-scroll::-webkit-scrollbar-thumb{box-shadow:inset 0 0 0 1px @56}
html.theme-8s@P .gs-row--now .gs-cell{background:@26/0.16}
html.theme-8s@P .gs-progress{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .page-menu--open .page-menu-key.header-nav-item{box-shadow:inset 0 2px @6}
html.theme-8s@P .page-menu-item,html.theme-8s@P a.page-menu-item{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .page-menu-item.page-menu-item--here,html.theme-8s@P .page-menu-item.page-menu-item--here:hover{box-shadow:inset 0 2px @6}
html.theme-8s@P.tv .leave-card{background:@0/0.97;box-shadow:var(--8s-ring-thin),0 0 0 calc(var(--u) * 540) @13/0.60}
html.theme-8s@P.tv .still-watching-card{background:@0/0.97}
html.theme-8s@P.tv .stage--watch .stage-video-col:before{background:@0/0.94}
html.theme-8s@P.tv .tv-live-dot{background:@69}
html.theme-8s@P.tv .dvr-return-live--lit .tv-live-dot{background:@27}
html.theme-8s@P.tv .stage--watch .audio-overlay-now-playing{background:@0/0.94}
html.theme-8s@P.tv.crt .grid-time-header{background:@70}
html.theme-8s@P .cast-remote-backdrop{background:@22/0.78}
html.theme-8s@P .cast-remote-foot{border-top:1px solid @2}
html.theme-8s@P .cast-remote-now{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .cast-remote-channels{background:@71;box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .cast-remote-ch{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .cast-remote-ch--on,html.theme-8s@P .cast-remote-ch--on:hover{box-shadow:inset 0 2px @6}
html.theme-8s@P .cast-remote-sheet{border-top:1px solid @2;background:@71}
html.theme-8s@P .app-box{border-left:3px solid @2}
html.theme-8s:where(@P) .sgrid-tick:before{border-left:1px solid @3/.35}
html.theme-8s@P .sgrid-row:nth-child(2n) .sgrid-cells{background:@5}
html.theme-8s@P .sgrid-row:nth-child(odd):not(.sgrid-row--head) .sgrid-cells{background:@4}
html.theme-8s@P .sgrid-cell{background:@2/0.32;box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .sgrid-cell--sel{background:@3/0.12}
html.theme-8s@P .sgrid-past{background:@1/0.62}
html.theme-8s@P .ssearch-input{box-shadow:inset 0 0 0 2px @2}
html.theme-8s@P .ssearch-res:nth-child(odd){background:@5}
html.theme-8s@P .ssearch-res:nth-child(2n){background:@4}
html.theme-8s@P .sched-clock{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .sched-soon{background:@72}
html.theme-8s@P .sched-box-body{background:@26/0.16}
html.theme-8s@P .sched-bar{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .sched-row:nth-child(odd) td{background:@5}
html.theme-8s@P .sched-pick-select{box-shadow:inset 0 0 0 1px @2}
@media(max-width:480px){
html.theme-8s@P .stage-video-col{box-shadow:inset 0 -1px @2}
html.theme-8s@P .stage-info-col{box-shadow:inset 0 -1px @2}
html.theme-8s@P .react-toggle--open{box-shadow:inset 0 2px @6}
html.theme-8s@P .about-page .header-nav-item.header-nav-schedule{box-shadow:inset 0 2px @6}
html.theme-8s@P .about-page .header-nav-item.active,html.theme-8s@P .about-page .header-nav-item.active:hover{box-shadow:inset 0 0 0 1px @2}
html.theme-8s@P .keys-more-btn--open{box-shadow:inset 0 2px @6}
}
@media(min-width:481px)and (hover:hover)and (pointer:fine),(min-width:481px)and (max-height:500px)and (orientation:landscape){
html.theme-8s@P .stage-volume-bar:not(.stage-volume-bar--social-hidden) .react-toggle--open{box-shadow:inset 0 2px @6}
}
`;
  // ---------------------------------------------------------------------------
  // Skins: the drawer's Skin drop-down sets data-delve-skin on the page root. Minimalist keeps every element of the site's
  // default look (theme-8s) and restyles it: a plain sans-serif at lighter weight, flat fills, one hairline frame instead of
  // the stepped rings, no text shadows, and the guide's channel logos hidden. It takes its colors from the Palette.
  // The site draws with font, ring and gradient variables, so most of it is a variable block; it must come after the
  // palettes' CSS (same weight, later wins), because they set some of the same variables and gradients.
  // ---------------------------------------------------------------------------
  const MINIMAL_SANS = '"Segoe UI", "Helvetica Neue", Helvetica, Arial, system-ui, sans-serif';
  const FLAT = color => `linear-gradient(${color}, ${color})`;
  const MINIMAL_CSS = `
@S {
  --8s-big-f: ${MINIMAL_SANS}; --8s-label-f: ${MINIMAL_SANS}; --8s-name-f: ${MINIMAL_SANS}; --8s-nav-f: ${MINIMAL_SANS}; --8s-num-f: ${MINIMAL_SANS};
  --8s-small-f: ${MINIMAL_SANS}; --8s-text-f: ${MINIMAL_SANS}; --8s-title-f: ${MINIMAL_SANS}; --font-mono: ${MINIMAL_SANS}; --font-sans: ${MINIMAL_SANS};
  --8s-text-s: 13px; --8s-name-s: 13px; --8s-title-s: 16px; --8s-big-s: 18px; --8s-nav-s: 13px; --8s-small-s: 10.5px; --8s-label-s: 10px; --8s-num-s: 17px; --8s-rownum-s: 17px;
  --8s-nav-tt: none; --8s-nav-ls: 0; --8s-big-ls: 0; --8s-num-ls: 0; --8s-rownum-ls: 0; --8s-small-ls: 0; --8s-text-ls: 0; --8s-title-ls: 0; --8s-label-ls: .08em;
  --8s-ring: inset 0 0 0 1px var(--border-color); --8s-ring-hero: inset 0 0 0 1px var(--border-color); --8s-ring-thin: inset 0 0 0 1px var(--border-color);
  --8s-ring-out: 0 0 0 1px var(--border-color); --8s-ring-thin-out: 0 0 0 1px var(--border-color); --8s-ring-btn: inset 0 0 0 1px var(--border-color);
  --8s-blue-btn: ${FLAT('var(--bg-panel)')}; --8s-orange-btn: ${FLAT('var(--bg-panel)')}; --8s-orange: ${FLAT('var(--bg-panel)')}; --8s-fill: ${FLAT('var(--8s-yellow)')};
  --8s-dusk: ${FLAT('var(--bg-deep)')}; --8s-sunset: ${FLAT('var(--bg-deep)')}; --8s-rows: ${FLAT('var(--bg-deep)')};
  --8s-ws-l: none; --8s-ws-m: none; --8s-ws-s: none;
}
@S * { text-shadow: none !important; font-weight: 400 !important; }
@S .prevue-header-logo { font-weight: 600 !important; }
/* Every control the site marks with a 2px colored top line gets a 1px frame in the accent color instead. */
@S .bbtn-gold,
@S .bbtn-gold:hover,
@S .view-switch .view-switch-key--on.bbtn,
@S .header-nav-item.active,
@S .header-nav-item.active:hover,
@S .skin-switch-opt--on,
@S .dvr-pause-btn.bbtn,
@S .tuning-slate-retune,
@S .comment-input-submit,
@S .hp-tunein-btn.bbtn,
@S .hp-ad-btn.bbtn,
@S .page-menu--open .page-menu-key.header-nav-item,
@S .page-menu-item.page-menu-item--here,
@S .cast-remote-ch--on,
@S .react-toggle--open,
@S .keys-more-btn--open,
@S .stage-sound-prompt,
@S .about-page .header-nav-item.header-nav-schedule { background: var(--bg-panel); box-shadow: inset 0 0 0 1px var(--8s-yellow) !important; }
@S .view-switch .view-switch-key--on.bbtn, @S .view-switch .view-switch-key--on.bbtn:hover { color: var(--8s-yellow); }   /* the site's dark text expects its gold fill */
@S .popup-toggle-btn:not(.popup-toggle-btn--on), @S .stage-volume-bar--social-hidden .comment-btn, @S .stage-volume-bar--social-hidden .react-toggle, @S .stage-volume-bar--social-hidden .reaction-btn-inline { background: var(--bg-panel); box-shadow: inset 0 0 0 1px var(--border-color); }
@S .grid-channel-logomark { display: none !important; }   /* !important: the site sets display inline */
@S *, @S *::before, @S *::after { border-width: 1px !important; }
/* Cards touch: no gaps, and neighbours overlap by one pixel so two hairlines read as one. Side and top edges line up: the
   guide draws its frame 1px outside its box, so its margins are 1px wider than the stage's padding. */
@S .stage { gap: 0; }
@S .stage-video-col { padding: 0; }
@S .stage--guide .stage-info-col { margin-left: -1px; }
@S .app--channel .stage-video-col { margin-right: -1px; }
@S .app--watch:not(.app--channel) .stage--watch .stage-video-col { flex-basis: 100%; }   /* the site's ring-width basis (1372px) leaves the video narrower than the guide */
@S .tv-grid { margin: 0 calc(var(--8s-gutter) + 1px) 1px; }
/* Wide and Split keep an 8px margin to the window edge (9px for the guide, 1px for its frame) and no gap between cards. */
@W .app--guide, @W .app--watch:not(.app--channel) { gap: 0; }
@W .app--guide .stage--guide { margin: 8px 8px 0; }
@W .app--watch:not(.app--channel) .stage--watch { margin: 8px 8px 0; height: calc(var(--delve-h) - 56px); }
@W .stage--guide .stage-video-col, @W .app--watch:not(.app--channel) .stage--watch .stage-video-col { padding: 0; }
@W .app--guide .tv-grid, @W .app--watch:not(.app--channel) .tv-grid { margin: 0 9px 1px; }
@media (max-width: 768px) {   /* the site's single column: cards stack, so they overlap vertically */
  @S .stage--guide .stage-info-col { margin: -1px 0 0; }
  @S .app--channel .stage-video-col { margin-right: 0; }
  @S .app--channel .cv-panel { margin: -1px 0 0; }
}
@R .stage--guide .stage-info-col { margin: 0 -1px 0 0; }   /* the row is reversed: the overlap is on the side toward the video */
@SP .app--guide, @SP .app--watch:not(.app--channel) { gap: 0; }
@SP .app--guide .stage--guide { gap: 0; margin: 8px 0 8px 8px; }
@SP .stage--guide .stage-video-col, @SP .app--watch:not(.app--channel) .stage--watch .stage-video-col { padding: 0; }
@SP .app--guide .stage--guide .stage-info-col { margin: -1px 0 0; }
@SP .app--guide > .tv-grid, @SP .app--watch:not(.app--channel) > .tv-grid { margin: 9px 9px 9px 0; }
@SP .app--watch:not(.app--channel) > .screen-row { padding: 8px 0 8px 8px; }
@SPR .app--guide .stage--guide { margin: 8px 8px 8px 0; }
@SPR .app--guide > .tv-grid, @SPR .app--watch:not(.app--channel) > .tv-grid { margin: 9px 0 9px 9px; }
@SPR .app--watch:not(.app--channel) > .screen-row { padding: 8px 8px 8px 0; }
`.replaceAll('@R', 'html.theme-8s[data-delve-skin="minimal"][data-delve-side="right"]:not([data-delve-layout="split"])')
  .replaceAll('@SPR', 'html.theme-8s[data-delve-skin="minimal"][data-delve-layout="split"][data-delve-side="right"]')
  .replaceAll('@SP', 'html.theme-8s[data-delve-skin="minimal"][data-delve-layout="split"]')
  .replaceAll('@W', 'html.theme-8s[data-delve-skin="minimal"][data-delve-layout="wide"]')
  .replaceAll('@S', 'html.theme-8s[data-delve-skin="minimal"]');

  function applySkin() {
    if (settings.skin === 'classic') root.removeAttribute('data-delve-skin');
    else root.setAttribute('data-delve-skin', settings.skin);
  }

  // ---------------------------------------------------------------------------
  // Mode: Auto, Light or Dark. Each palette lists the looks it has per mode in PALETTE_LOOKS (a look is a key of
  // PALETTE_CONFIGS, or 'site' for the site's own colors). A palette without the wanted mode keeps its other look, so
  // adding a variant is one entry here plus its config in 40a.
  // ---------------------------------------------------------------------------
  const PALETTE_LOOKS = {
    site: { dark: 'site' },
    teal: { dark: 'teal', light: 'teal-light' },
    pink: { dark: 'pink', light: 'pink-light' },
    dark: { dark: 'dark', light: 'dark-light' },
    coastal: { dark: 'coastal-dark', light: 'coastal' },
    'stormy-morning': { dark: 'stormy-morning', light: 'stormy-morning-light' },
    matinee: { dark: 'matinee', light: 'matinee-light' },
    lichen: { dark: 'lichen', light: 'lichen-light' },
    driftwood: { dark: 'driftwood', light: 'driftwood-light' },
  };
  const darkScheme = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  const systemMode = () => (darkScheme && !darkScheme.matches ? 'light' : 'dark');   // no preference known: the site's own look is dark

  // The look to show for a palette and mode.
  function paletteLook(palette, mode) {
    const looks = PALETTE_LOOKS[palette] || {};
    const wanted = mode === 'auto' ? systemMode() : mode;
    return looks[wanted] || looks[wanted === 'dark' ? 'light' : 'dark'] || palette;
  }

  if (darkScheme) darkScheme.addEventListener('change', () => { if (settings.mode === 'auto') applyPalette(); });
  // ---------------------------------------------------------------------------
  // Start
  // ---------------------------------------------------------------------------
  // The drawer closes on page change. The site navigates without reloading, so watch the address: each change redraws and
  // wakes the observer below, and back/forward fire popstate.
  let lastHref = location.href;
  function checkRoute() {
    if (location.href === lastHref) return;
    lastHref = location.href;
    closeDrawer();
  }

  // Split: going to or from the guide view the page switches between a two-column grid and a single column in one step, so
  // the stage jumped width in one frame while only its height eased. The stage's box is remembered (ResizeObserver) and on a
  // view change animated from the old box to the new (Web Animations: width, height, sideways shift; works with the video on
  // either side), above the guide while it moves. Skipped with reduced motion.
  let stageBox = null, stageEl = null, stageRO = null, flipAnim = null;
  const readBox = s => { const b = s.getBoundingClientRect(); return { l: b.left, w: b.width, h: b.height }; };
  // Checked as soon as the app's class changes (a microtask, before the frame is drawn); waiting for the next frame would
  // show one frame of the new layout without the animation.
  let appEl = null, appObs = null;
  function trackApp() {
    const a = document.querySelector('.app');
    if (a === appEl) return;
    if (appObs) appObs.disconnect();
    appEl = a;
    if (a) { appObs = new MutationObserver(() => { trackStage(); checkMode(); }); appObs.observe(a, { attributes: true, attributeFilter: ['class'] }); }
  }
  function trackStage() {
    const s = document.querySelector('.app .stage');
    if (s === stageEl) return;
    if (stageRO) stageRO.disconnect();
    stageEl = s; stageBox = s ? readBox(s) : null;
    if (!s || typeof ResizeObserver === 'undefined') return;
    stageRO = new ResizeObserver(() => { if (stageEl && !flipAnim) stageBox = readBox(stageEl); });
    stageRO.observe(s);
  }
  function flipStage() {
    const s = stageEl;
    if (!s || !stageBox || !s.isConnected || !s.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const F = stageBox, L = readBox(s);
    // Into the guide view the site holds the stage at its old height until its own move ends; its grid row is the final height.
    const rows = (getComputedStyle(appEl).gridTemplateRows || '').split(' ').map(parseFloat);
    const inGrid = appEl.classList.contains('app--guide') || (appEl.classList.contains('app--watch') && !appEl.classList.contains('app--channel'));
    if (inGrid) { if (rows.length === 3 && rows[1] > 0) L.h = rows[1]; }
    else L.h = window.innerHeight - 100;   // the height the Channel rule above gives the stage
    // Into channel mode the chat panel is still at zero width (it grows with the site's animation), so the stage measures
    // full width: subtract the panel's final width.
    if (appEl.classList.contains('app--channel')) {
      const crow = document.querySelector('.screen-row--channel');
      let pw = Math.min(480, Math.max(320, window.innerWidth * 0.34)) + 8;   // fallback: the site's --cv-w clamp(320px, 34vw, 480px) plus its 8px gap
      if (crow) {
        const p = document.createElement('div');
        p.style.cssText = 'position:absolute;visibility:hidden;width:calc(var(--cv-w) + var(--cv-gap))';
        crow.append(p); pw = p.getBoundingClientRect().width || pw; p.remove();
      }
      L.w = Math.max(0, L.w - pw);
    }
    if (Math.abs(F.w - L.w) < 2 && Math.abs(F.l - L.l) < 2) return;
    if (flipAnim) flipAnim.cancel();
    s.style.position = 'relative'; s.style.zIndex = '5';
    const done = () => { s.style.position = ''; s.style.zIndex = ''; flipAnim = null; stageBox = s.isConnected ? readBox(s) : null; };
    const k0 = { transform: 'translateX(' + (F.l - L.l) + 'px)', width: F.w + 'px', height: F.h + 'px' }, k1 = { transform: 'none', width: L.w + 'px', height: L.h + 'px' };
    if (appEl.classList.contains('app--channel')) {   // the stage is a flex item in a row there and would grow to fill it: pin its size to the animated width
      Object.assign(k0, { flexGrow: 0, flexShrink: 0, flexBasis: F.w + 'px' }); Object.assign(k1, { flexGrow: 0, flexShrink: 0, flexBasis: L.w + 'px' });
    }
    flipAnim = s.animate([k0, k1], { duration: 500, easing: 'cubic-bezier(.4, 0, .2, 1)' });
    flipAnim.onfinish = done; flipAnim.oncancel = done;
  }

  let lastMode = '';
  function checkMode() {
    const app = document.querySelector('.app');
    const mode = !app ? '' : app.classList.contains('app--channel') ? 'channel' : app.classList.contains('app--watch') ? 'watch' : app.classList.contains('app--guide') ? 'guide' : 'other';
    if (mode === lastMode) return;
    if (lastMode && root.getAttribute('data-delve-layout') === 'split' && (lastMode === 'guide') !== (mode === 'guide')) flipStage();
    lastMode = mode;
  }

  // 24-hour clock: the site's 12-hour times are rewritten in place. The original is kept on the element so switching off restores it.
  const TIME_12H = /\b(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AP]M)\b/gi;
  const to24h = text => text.replace(TIME_12H, (_, h, min, sec, ampm) => String(h % 12 + (/p/i.test(ampm) ? 12 : 0)).padStart(2, '0') + ':' + min + (sec ? ':' + sec : ''));
  const TIME_TEXT = '.prevue-header-clock, .grid-time-label, .grid-axis-tick, .guide-info-upcoming-time, .player-upcoming-time';
  const TIME_TIP = '.grid-program[title]';
  const timeOf = e => e.matches(TIME_TIP) ? e.title : e.textContent;
  // Edit the existing text node: replacing it (textContent) leaves the site updating a detached node, so the clock freezes.
  const setTimeOf = (e, value) => {
    if (e.matches(TIME_TIP)) e.title = value;
    else if (e.childNodes.length === 1 && e.firstChild.nodeType === Node.TEXT_NODE) e.firstChild.data = value;
    else e.textContent = value;
  };
  // The header clock changes every second; convert it as soon as the site writes it, not on the next timer tick.
  const clockWatcher = new MutationObserver(() => ensureClock24());
  function watchHeaderClock() {
    const clock = document.querySelector('.prevue-header-clock');
    if (!clock || clock.dataset.delveWatched) return;
    clock.dataset.delveWatched = '';
    clockWatcher.observe(clock, { characterData: true, childList: true, subtree: true });
  }
  // The site splits the header clock: "10:39", <span class="clock-sec">:51</span>, " AM". Only the two text nodes change,
  // and the site rewrites each one only when its own value changes, so the AM/PM it last wrote is kept on the clock.
  function headerClockParts() {
    const clock = document.querySelector('.prevue-header-clock');
    if (!clock || clock.childNodes.length !== 3) return null;
    const [hourText, seconds, ampmText] = clock.childNodes;
    if (hourText.nodeType !== Node.TEXT_NODE || ampmText.nodeType !== Node.TEXT_NODE || !seconds.matches || !seconds.matches('.clock-sec')) return null;
    return { clock, hourText, ampmText };
  }
  function ensureHeaderClock24() {
    const parts = headerClockParts();
    if (!parts) return;
    const { clock, hourText, ampmText } = parts;
    if (settings.clock24) {
      if (/^\s*[AP]M\s*$/i.test(ampmText.data)) clock.dataset.delveAmpm = ampmText.data;
      const ampm = clock.dataset.delveAmpm;
      if (!ampm || !/^\d{1,2}:\d{2}$/.test(hourText.data)) return;
      if (hourText.data !== clock.dataset.delveHour) {
        clock.dataset.delveSiteHour = hourText.data;
        clock.dataset.delveHour = to24h(hourText.data + ampm).trim();
        hourText.data = clock.dataset.delveHour;
      }
      if (ampmText.data) ampmText.data = '';
      return;
    }
    if (!('delveAmpm' in clock.dataset)) return;
    if (hourText.data === clock.dataset.delveHour) hourText.data = clock.dataset.delveSiteHour;
    if (!ampmText.data) ampmText.data = clock.dataset.delveAmpm;
    delete clock.dataset.delveAmpm; delete clock.dataset.delveHour; delete clock.dataset.delveSiteHour;
  }
  function ensureClock24() {
    ensureHeaderClock24();
    if (settings.clock24) {
      watchHeaderClock();
      document.querySelectorAll(TIME_TEXT + ', ' + TIME_TIP).forEach(e => {
        if (e.matches(TIME_TEXT) && e.children.length) return;
        const was = timeOf(e), shown = to24h(was);
        if (shown === was) return;
        e.dataset.delveWas = was; e.dataset.delveShown = shown;
        setTimeOf(e, shown);
      });
      return;
    }
    document.querySelectorAll('[data-delve-shown]').forEach(e => {
      if (timeOf(e) === e.dataset.delveShown) setTimeOf(e, e.dataset.delveWas);   // the site may have rewritten it since
      delete e.dataset.delveWas; delete e.dataset.delveShown;
    });
  }

  // Watcher count. The number is copied from the site's own (hidden) header badge; the home page never loads it, so the
  // last copy is kept until reload.
  let siteWatchers = null;
  function ensureWatchers() {
    const siteBadge = document.querySelector('.header-viewers');
    const siteNumber = siteBadge && siteBadge.querySelector('.header-viewers-num');
    if (siteNumber && siteNumber.textContent) siteWatchers = { number: siteNumber.textContent, icon: (siteBadge.querySelector('svg') || { outerHTML: '' }).outerHTML };
    const clock = document.querySelector('.prevue-header-clock');
    const homeStats = document.querySelector('.hp-stats');
    let badge = document.getElementById('delve-watchers');
    let card = document.getElementById('delve-watchers-card');
    if (!settings.watchers || !siteWatchers) {
      if (badge) badge.remove();
      if (card) card.remove();
      return;
    }
    if (clock) {
      if (!badge) {
        badge = document.createElement('span');
        badge.id = 'delve-watchers'; badge.className = 'header-viewers';
        badge.title = 'Watching Spelunkr right now, on every channel';
      }
      const html = siteWatchers.icon + '<span class="header-viewers-num">' + siteWatchers.number + '</span>';
      if (badge.innerHTML !== html) badge.innerHTML = html;
      if (clock.nextElementSibling !== badge) clock.after(badge);
    } else if (badge) badge.remove();
    if (homeStats) {
      if (!card) {
        card = document.createElement('div');
        card.id = 'delve-watchers-card'; card.className = 'hp-stat';
        card.innerHTML = '<div class="hp-stat-val"></div><div class="hp-stat-label">Watching</div><div class="hp-stat-sub">Right Now</div>';
      }
      const valueEl = card.querySelector('.hp-stat-val');
      if (valueEl.textContent !== siteWatchers.number) valueEl.textContent = siteWatchers.number;
      if (card.parentElement !== homeStats) homeStats.append(card);
    } else if (card) card.remove();
  }

  let pending = false;
  const observer = new MutationObserver(() => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false; checkRoute(); trackApp(); trackStage(); checkMode(); ensureButtons();
      ensureNowLinks();
      ensureCardLinks();
      ensureMute();
      ensureTheater();
      ensurePicture();
      ensureAudio();
      ensureAutoSpelunk();
      ensureWatermark();
      ensureCrt();
      ensureClock24();
      ensureWatchers();
      ensureTapes();
      ensureGuide();
      ensureHiddenChannelGuard();
    });
  });

  applyLayout();
  applyPicture();
  applyPalette();
  applySkin();
  if (document.head) applyStyle();
  else new MutationObserver((_, obs) => { if (document.head) { obs.disconnect(); applyStyle(); } }).observe(root, { childList: true });
  // The site updates viewer counts in place (text node and title), which childList alone misses.
  observer.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['title'] });
  window.addEventListener('resize', () => {
    applyLayout(); ensureButtons(); placeWatermark();
  });
  window.addEventListener('popstate', checkRoute);
  window.addEventListener('hashchange', checkRoute);
  // Every second: the 24-hour clock.
  setInterval(ensureClock24, 1000);
  ensureButtons();
  updateCheck.start();
  // ---------------------------------------------------------------------------
  // Cable box favorites: the site's own list, which Delve's stars also use. The program screen's heart button changes it, the
  // guides mark its channels, and the quick menu opens the guide on them alone.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function createCableFavorites() {
    // The site's own.
    const STORAGE_KEY = 'spelunkr-favourites';
    const SITE_CHANGE_EVENT = 'spelunkr:this-tv';

    function ids() {
      try {
        const list = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
        return Array.isArray(list) ? list.filter(id => typeof id === 'string') : [];
      } catch (e) { return []; }
    }
    const has = id => ids().includes(id);
    function toggle(id) {
      const list = has(id) ? ids().filter(other => other !== id) : ids().concat(id);
      try {
        if (list.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
        else localStorage.removeItem(STORAGE_KEY);
      } catch (e) { console.warn('[delve] could not save favorites', e); return; }
      window.dispatchEvent(new CustomEvent(SITE_CHANGE_EVENT));   // the site re-reads the list and syncs a signed-in account
    }
    return { has, toggle };
  }
  // The heart, on a 24-unit square.
  function cableHeartPath() {
    return 'M12 20s-8-4.6-8-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 8 2.4C20 15.4 12 20 12 20z';
  }
  function cableHeartMark(className) {
    const SVG = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('class', className);
    svg.setAttribute('viewBox', '3 4.5 18 16.5');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Favorite');
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', cableHeartPath());
    path.setAttribute('fill', 'currentColor');
    svg.appendChild(path);
    return svg;
  }

  // ---------------------------------------------------------------------------
  // Cable box Title Search (from the Search Menu): letters type while the text box is selected; below it, letters or special
  // characters to pick with the menu keys, and on the right the matching program titles of the next 24 hours. Select on a title opens its program screen.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableTitleSearch({ keyLines, schedule, seriesTitles, visibleChannels, showInfo }) {
    const REFRESH_MS = 15000;
    const AHEAD_MS = 24 * 3600 * 1000;
    const RESULT_ROWS = 7;
    const MAX_LENGTH = 40;
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const BACKSPACE = 'Backspace', SPACE = ' ', SWITCH_PAGE = 'SwitchPage';
    const LETTER_ROWS = ['ABCDEF', 'GHIJKL', 'MNOPQR', 'STUVWX', 'YZ1234', '567890'];
    const SYMBOL_ROWS = ['!"#$%&', '\'()*+,', '-./:;<', '=>?@[\\', ']^_`{|', '}~'];
    const COLUMNS = 6, WIDE_KEY_COLUMNS = 2;
    const WIDE_KEYS = [BACKSPACE, BACKSPACE, SPACE, SPACE, SWITCH_PAGE, SWITCH_PAGE];
    const LETTER_PAGE = [WIDE_KEYS, ...LETTER_ROWS.map(letters => [...letters])];
    const SYMBOL_PAGE = [WIDE_KEYS, ...SYMBOL_ROWS.map(symbols => [...symbols])];
        const SEARCH_CSS = `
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
.delve-cablebox-search-keys { display: grid; grid-template-columns: repeat(3, 1fr); gap: calc(var(--u) * 0.5); background: var(--cb-line); border-bottom: calc(var(--u) * 0.7) solid var(--cb-line); }
.delve-cablebox-search-keys > .delve-cablebox-search-key { background: var(--cb-program); }
.delve-cablebox-search-letters { display: grid; grid-template-columns: repeat(${COLUMNS}, 1fr); grid-auto-rows: minmax(0, 1fr); min-height: 0; padding: calc(var(--u) * 0.9) calc(var(--u) * 0.6); }
.delve-cablebox-search-letters[hidden] { display: none; }
.delve-cablebox-search-key { display: grid; place-items: center; line-height: 1; min-height: 0; }
.delve-cablebox-search-key > svg { width: calc(var(--u) * 2.6); height: calc(var(--u) * 2.6); }
.delve-cablebox-search-key--on { box-shadow: inset 0 0 0 calc(var(--u) * 0.7) var(--cb-highlight); }
/* Around a letter the box is larger than the letter's cell. */
.delve-cablebox-search-letters > .delve-cablebox-search-key--on { position: relative; box-shadow: none; }
.delve-cablebox-search-letters > .delve-cablebox-search-key--on::before {
  content: ""; position: absolute; inset: calc(var(--u) * -0.85) calc(var(--u) * -0.6); border: calc(var(--u) * 0.85) solid var(--cb-highlight);
}
.delve-cablebox-search-results { display: grid; grid-template-rows: repeat(${RESULT_ROWS}, minmax(0, 1fr)); min-height: 0; min-width: 0; }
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

    const node = (tag, className, text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text != null) element.textContent = text;
      return element;
    };

    let screen = null, parts = null, refreshTimer = 0;
    function ensureScreen() {
      if (screen || !document.body) return screen;
      const style = document.createElement('style');
      style.textContent = SEARCH_CSS;
      root.appendChild(style);
      parts = {
        clock: node('span', 'delve-cablebox-search-clock'),
        title: node('div', 'delve-cablebox-search-info-title'),
        channel: node('div', 'delve-cablebox-search-info-channel'),
        slot: node('div', 'delve-cablebox-search-info-slot'),
        icons: createCableProgramIcons('delve-cablebox-search-icons'),
        desc: node('div', 'delve-cablebox-search-info-desc'),
        text: node('div', 'delve-cablebox-search-text'),
        results: node('div', 'delve-cablebox-search-results'),
        more: node('div', 'delve-cablebox-search-more'),
        keyLine: node('div', 'delve-cablebox-key-line'),
      };
      const logo = node('img', 'delve-cablebox-search-logo');
      logo.src = LOGO_URL;
      logo.alt = '';
      const heading = node('span', 'delve-cablebox-search-heading');
      heading.append(cablePathIcon(cableMagnifierPath()), 'Title Search');
      const bar = node('div', 'delve-cablebox-search-bar');
      bar.append(node('span', 'delve-cablebox-search-name', 'Spelunkr'), heading, parts.clock, logo);
      const info = node('div', 'delve-cablebox-search-info');
      info.append(parts.title, parts.channel, parts.slot, parts.icons.element, parts.desc);
      const heads = node('div', 'delve-cablebox-search-heads');
      heads.append(node('div'), node('span', '', 'Title'), node('span', '', 'Results'));

      const keyElement = name => {
        const element = node('div', 'delve-cablebox-search-key', name === SPACE ? 'Sp' : name);
        if (name === BACKSPACE) element.replaceChildren(cablePathIcon('M18 0v24L6 12z'));
        element.dataset.key = name;
        return cableMouseTarget(element, { point: () => pointAtKey(name) });
      };
      cableMouseTarget(parts.text, { press: () => { focus = 'text'; render(); } });
      const wideKeys = node('div', 'delve-cablebox-search-keys');
      parts.switchPage = keyElement(SWITCH_PAGE);
      wideKeys.append(keyElement(BACKSPACE), keyElement(SPACE), parts.switchPage);
      const keyGrid = rows => {
        const grid = node('div', 'delve-cablebox-search-letters');
        grid.append(...rows.flatMap(row => [...row]).map(keyElement));
        return grid;
      };
      parts.letters = keyGrid(LETTER_ROWS);
      parts.symbols = keyGrid(SYMBOL_ROWS);
      const entry = node('div', 'delve-cablebox-search-entry');
      entry.append(parts.text, wideKeys, parts.letters, parts.symbols);
      const body = node('div', 'delve-cablebox-search-body');
      body.append(entry, parts.results);

      screen = node('div', 'delve-cablebox-search');
      screen.hidden = true;
      screen.append(bar, info, heads, body, parts.more);
      document.body.appendChild(screen);
      return screen;
    }

    const withoutAccents = title => title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const plainWords = title => withoutAccents(title).replace(/['\u2019]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ');
    // Punctuation kept, with curly quotes and long dashes as the keyboard types them.
    const exactWords = title => withoutAccents(title).replace(/[\u2018\u2019]/g, "'").replace(/[\u201c\u201d]/g, '"')
      .replace(/[\u2010-\u2015]/g, '-').replace(/\s+/g, ' ');
    // Every title once, with its current or next showing: [{ title, words, sortKey, channel, program }], A to Z.
    function readTitles() {
      const now = Date.now(), byTitle = new Map();
      for (const channel of visibleChannels()) {
        for (const program of schedule.programs(channel.id, now, now + AHEAD_MS)) {
          const known = byTitle.get(program.title);
          if (!known || program.start < known.program.start) byTitle.set(program.title, { title: program.title, channel, program });
        }
      }
      return [...byTitle.values()].map(entry => {
        const words = plainWords(entry.title).trim() + ' ';
        return { ...entry, words, exact: exactWords(entry.title).trim() + ' ', sortKey: words.replace(/^(the|an|a) (?=.)/, '') };
      }).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
    }

    let text = '', titles = [], results = [];
    let focus = 'text';   // or 'letters' or 'results'
    let resultIndex = 0, firstShown = 0, keyPage = LETTER_PAGE, keyRow = 1, keyColumn = 0;
    function findResults() {
      const hasSymbol = /[^\p{L}\p{N} ]/u.test(text);
      const wanted = (hasSymbol ? exactWords : plainWords)(text).trimStart();
      results = wanted ? titles.filter(entry => (hasSymbol ? entry.exact : entry.words).includes(wanted)) : [];
    }
    function setText(changed) {
      text = changed.slice(0, MAX_LENGTH);
      if (focus === 'results') focus = 'letters';
      resultIndex = firstShown = 0;
      findResults();
    }
    // New listings, or time passing: the highlighted title stays highlighted while it is listed.
    function refresh() {
      if (!isOpen()) return;
      const highlighted = results[resultIndex];
      titles = readTitles();
      findResults();
      const index = highlighted ? results.findIndex(entry => entry.title === highlighted.title) : 0;
      highlightResult(index === -1 ? resultIndex : index);
      if (!results.length && focus === 'results') focus = 'letters';
      render();
    }
    function highlightResult(index) {
      resultIndex = Math.max(0, Math.min(results.length - 1, index));
      firstShown = Math.max(resultIndex - RESULT_ROWS + 1, Math.min(firstShown, resultIndex));
    }

    function renderInfo() {
      const entry = focus === 'results' ? results[resultIndex] : null;
      const details = entry && schedule.programDetails(entry.channel, entry.title, render);
      parts.icons.show(details);
      if (!entry) {
        parts.title.textContent = 'Title: ' + text;
        parts.channel.textContent = '';
        parts.slot.textContent = results.length ? 'Select any listing to see program information.' : focus === 'text' ? 'Type a title.' : 'Select a letter.';
        parts.desc.textContent = results.length ? 'You may change your title entry at any time.' : '';
        return;
      }
      const { start, end } = entry.program;
      const series = seriesTitles.shown(entry.channel, entry.title, render);
      parts.title.textContent = series.title;
      parts.channel.textContent = cableChannelNumber(entry.channel) + ' ' + entry.channel.name;
      parts.slot.textContent = cableTimeSlot(start, end);
      parts.desc.textContent = details ? cableYearAndDescription(series.lead, details.year, details.description) : '';
    }
    function renderResults() {
      const shown = results.slice(firstShown, firstShown + RESULT_ROWS).map((entry, offset) => {
        const row = node('div', 'delve-cablebox-search-result');
        row.classList.toggle('delve-cablebox-search-result--movie', schedule.isMovieTitle(entry.channel, entry.title, render));
        row.classList.toggle('delve-cablebox-search-result--on', focus === 'results' && firstShown + offset === resultIndex);
        row.appendChild(node('span', '', seriesTitles.shown(entry.channel, entry.title, render).title));
        return cableMouseTarget(row, { point: () => { focus = 'results'; highlightResult(firstShown + offset); render(); }, highlightsFirst: true });
      });
      if (!results.length && text.trim() && schedule.isReady()) shown.push(node('div', 'delve-cablebox-search-none', 'No titles found'));
      parts.results.replaceChildren(...shown);
      parts.more.replaceChildren(...(firstShown + RESULT_ROWS < results.length ? [moreArrow()] : []), parts.keyLine);
    }
    // In the text box the letter keys type.
    function drawKeyLine() {
      const hints = focus === 'text' ? (results.length ? [['Results', [{ always: 'Enter' }]]] : [])
        : [['Move', ['up', 'left', 'down', 'right']], ['Select', ['select'], 'left']];
      keyLines.draw(parts.keyLine, { hints, escape: focus === 'text' ? 'Letters' : 'Back', hasPages: results.length > RESULT_ROWS, showsAllKeys: focus !== 'text' });
    }
    const moreArrow = () => cableMouseTarget(cableMoreIcon('M0 0h22.7L11.35 10.7z'), { press: () => turnPage(1) });
    function render() {
      if (!isOpen()) return;
      parts.clock.textContent = cableTimeNow();
      const typing = focus === 'text';
      parts.text.classList.toggle('delve-cablebox-search-text--on', typing);
      parts.text.replaceChildren(node('span', '', text), ...(typing ? [node('span', 'delve-cablebox-search-cursor', '_')] : []));
      parts.text.scrollLeft = parts.text.scrollWidth;   // a long entry shows its end
      parts.letters.hidden = keyPage !== LETTER_PAGE;
      parts.symbols.hidden = keyPage !== SYMBOL_PAGE;
      parts.switchPage.textContent = keyPage === LETTER_PAGE ? '?!&' : 'ABC';
      const highlightedKey = focus === 'letters' ? keyPage[keyRow][keyColumn] : null;
      screen.querySelectorAll('.delve-cablebox-search-key').forEach(element =>
        element.classList.toggle('delve-cablebox-search-key--on', element.dataset.key === highlightedKey));
      renderInfo();
      renderResults();
      drawKeyLine();
    }

    function open() {
      if (!ensureScreen()) return;
      root.classList.add('delve-cablebox-search-open');
      screen.hidden = false;
      keyPage = LETTER_PAGE;
      keyRow = 1;
      keyColumn = 0;
      focus = 'text';
      titles = readTitles();
      setText('');
      render();
      clearInterval(refreshTimer);
      refreshTimer = setInterval(refresh, REFRESH_MS);
      schedule.load().then(refresh);
    }
    function close() {
      clearInterval(refreshTimer);
      root.classList.remove('delve-cablebox-search-open');
      if (screen) screen.hidden = true;
    }
    const isOpen = () => !!screen && !screen.hidden;
    const isTyping = () => focus === 'text';

    const otherPage = () => (keyPage === LETTER_PAGE ? SYMBOL_PAGE : LETTER_PAGE);
    function press(name) {
      if (name === SWITCH_PAGE) keyPage = otherPage();
      else setText(name === BACKSPACE ? text.slice(0, -1) : text + name);
    }
    const isOnPage = (page, name) => page.some(row => row.includes(name));
    function type(character) {
      const plain = character.normalize('NFD')[0].toUpperCase();
      if (isOnPage(LETTER_PAGE, plain) || isOnPage(SYMBOL_PAGE, plain)) setText(text + plain);
    }
    function goToResults() {
      if (results.length) focus = 'results';
    }
    function pointAtKey(name) {
      focus = 'letters';
      keyRow = keyPage.findIndex(row => row.includes(name));
      keyColumn = keyPage[keyRow].indexOf(name);
      render();
    }
    // Another page of results, with the highlight on the same row; typing goes on.
    function turnPage(direction) {
      const row = resultIndex - firstShown;
      firstShown = Math.max(0, Math.min(firstShown + direction * RESULT_ROWS, results.length - RESULT_ROWS));
      highlightResult(firstShown + row);
      render();
    }
    function moveOnLetters(name) {
      const step = keyRow === 0 ? WIDE_KEY_COLUMNS : 1;
      if (name === 'ArrowUp' && keyRow === 0) focus = 'text';
      else if (name === 'ArrowUp') keyRow--;
      else if (name === 'ArrowDown') keyRow = Math.min(keyPage.length - 1, keyRow + 1);
      else if (name === 'ArrowLeft') keyColumn = Math.max(0, keyColumn - step);
      else if (name === 'ArrowRight' && keyColumn + step < keyPage[keyRow].length) keyColumn += step;
      else if (name === 'ArrowRight') goToResults();
      keyColumn = Math.min(keyColumn, keyPage[keyRow].length - 1);   // the last row of symbols is short
    }
    const RESULT_MOVES = { ArrowUp: -1, ArrowDown: 1, PageUp: -RESULT_ROWS, PageDown: RESULT_ROWS };

    // In the text box the keyboard types, so Enter and Down keep their own meaning there whatever the menu keys are.
    function keyInText(name, pressedKey) {
      if (pressedKey.length === 1) type(pressedKey);
      else if (pressedKey === 'Enter') goToResults();
      else if (pressedKey === 'ArrowDown' || name === 'ArrowDown' || name === 'Escape') focus = 'letters';
    }
    // A key while the search is open: its menu name and the key itself.
    function key(name, pressedKey) {
      if (pressedKey === 'Backspace') setText(text.slice(0, -1));
      else if (focus === 'text') keyInText(name, pressedKey);
      else if (name === 'Escape') { close(); return; }
      else if ((name === 'Enter' || name === 'Info') && focus === 'results') showInfo(results[resultIndex].channel, results[resultIndex].program);
      else if (name === 'Enter') press(keyPage[keyRow][keyColumn]);
      else if (focus === 'results' && name === 'ArrowLeft') focus = 'letters';
      else if (focus === 'results' && name in RESULT_MOVES) highlightResult(resultIndex + RESULT_MOVES[name]);
      else if (focus === 'letters' && name.startsWith('Arrow')) moveOnLetters(name);
      render();
    }
    schedule.onUpdate(refresh);
    return { open, close, isOpen, isTyping, hasPages: () => results.length > RESULT_ROWS, turnPage, key };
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

  // ---------------------------------------------------------------------------
  // Cable box List by Channel (TV Listings By Channel on the Main Menu): one channel's programs for the next 24 hours, a row
  // each, under the guide's program panel and picture. It opens over the Main Menu, or from a
  // channel's own screen.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableChannelList({ keyLines, schedule, seriesTitles, visibleChannels, currentChannelId, showInfo }) {
    const REFRESH_MS = 15000;
    const AHEAD_MS = 24 * 3600 * 1000;
    const ROWS = 6;
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const LIST_CSS = `
.delve-cablebox-list {
  --u: var(--cb-u);
  position: fixed; inset: var(--cb-top) var(--cb-right) var(--cb-bottom) var(--cb-left); z-index: 2147483645; visibility: visible !important;
  display: grid; grid-template-rows: var(--cb-header-height) 6.5% minmax(0, 1fr) 11.5%; background: var(--cb-bar);
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.2 var(--cb-font); text-align: left;
}
.delve-cablebox-list[hidden], html.delve-cablebox-program-open .delve-cablebox-list { display: none; }
.delve-cablebox-list-panel { display: grid; grid-template-rows: var(--cb-header-rows); min-height: 0; min-width: 0; }
.delve-cablebox-list-bar {
  display: flex; align-items: last baseline; gap: var(--cb-bar-gap); padding: var(--cb-bar-padding);
  background: var(--cb-bar); border-bottom: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-list-name { flex: 1; font-size: var(--cb-size-name); font-weight: bold; line-height: 1; }
.delve-cablebox-list-logo { height: calc(var(--u) * 8); image-rendering: pixelated; }
.delve-cablebox-list-info {
  display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-rows: auto auto 1fr; gap: var(--cb-info-gap); line-height: var(--cb-info-line-height);
  padding: var(--cb-info-padding); background: linear-gradient(var(--cb-info-dark), var(--cb-info-light));
  color: var(--cb-info-text); min-height: 0; overflow: hidden;
}
.delve-cablebox-list-info-title { color: var(--cb-highlight); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-list-info-channel { text-align: right; white-space: nowrap; }
.delve-cablebox-list-info-slot { grid-area: 2 / 1 / auto / -1; white-space: nowrap; }   /* the whole line, so a long channel name can't wrap it */
.delve-cablebox-list-icons { grid-area: 2 / 2; justify-self: end; }
.delve-cablebox-list-info-desc {
  grid-column: 1 / 3; align-self: start; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; min-height: 0;
}
.delve-cablebox-list-head {
  display: grid; grid-template-columns: 57% 1fr; align-items: center; background: var(--cb-bar);
  border-top: var(--cb-divider-width) solid var(--cb-divider); line-height: calc(var(--u) * 4); white-space: nowrap;
}
.delve-cablebox-list-heading { padding-left: var(--cb-text-left); }
.delve-cablebox-list-heading > svg { width: var(--cb-list-icon-size); height: var(--cb-list-icon-size); margin-right: var(--cb-list-icon-gap); vertical-align: -0.3em; }
.delve-cablebox-list-channel {
  position: relative; align-self: stretch; margin-right: calc(var(--cb-width) * 0.092); min-width: 0;
  background: var(--cb-channel); color: var(--cb-channel-text); text-shadow: none;
}
.delve-cablebox-list-channel-label {
  display: flex; align-items: center; justify-content: center; gap: calc(var(--u) * 1); height: 100%; padding: 0 calc(var(--u) * 1); box-sizing: border-box;
}
.delve-cablebox-list-channel-icon { flex: none; width: calc(var(--u) * 5); height: calc(var(--u) * 5); }
.delve-cablebox-list-channel-space { min-width: 0; overflow: hidden; }
.delve-cablebox-list-channel-name { display: inline-block; }
/* Larger than the arrow drawn in it, for the mouse. */
.delve-cablebox-list-arrow { box-sizing: content-box; position: absolute; top: 0; bottom: 0; display: grid; align-items: center; width: calc(var(--u) * 1.3); padding: 0 calc(var(--u) * 2) 0 calc(var(--u) * 0.8); }
.delve-cablebox-list-arrow::before { content: ''; height: calc(var(--u) * 2.8); background: var(--cb-text); clip-path: polygon(0 0, 100% 50%, 0 100%); }
.delve-cablebox-list-arrow--left { right: 100%; transform: scaleX(-1); }
.delve-cablebox-list-arrow--right { left: 100%; }
.delve-cablebox-list-rows { display: grid; grid-template-rows: repeat(${ROWS}, minmax(0, 1fr)); min-height: 0; }
${cableListRowCss()}.delve-cablebox-list-foot {
  position: relative; display: flex; align-items: flex-end; border-top: var(--cb-divider-width) solid var(--cb-divider); background: linear-gradient(var(--cb-hints-top), var(--cb-hints-bottom));
}
.delve-cablebox-list-foot > .delve-cablebox-more-icon { position: absolute; top: calc(var(--u) * 0.7); left: 50%; transform: translateX(-50%); }
.delve-cablebox-list-foot > .delve-cablebox-key-line { width: 100%; padding-bottom: calc(var(--u) * 1); background: none; }
`;

    const node = (tag, className, text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text != null) element.textContent = text;
      return element;
    };

    let screen = null, parts = null, refreshTimer = 0;
    function ensureScreen() {
      if (screen || !document.body) return screen;
      const style = document.createElement('style');
      style.textContent = LIST_CSS;
      root.appendChild(style);
      parts = {
        clock: node('span', 'delve-cablebox-list-clock'),
        title: node('div', 'delve-cablebox-list-info-title'),
        infoChannel: node('div', 'delve-cablebox-list-info-channel'),
        slot: node('div', 'delve-cablebox-list-info-slot'),
        icons: createCableProgramIcons('delve-cablebox-list-icons'),
        desc: node('div', 'delve-cablebox-list-info-desc'),
        channel: node('div', 'delve-cablebox-list-channel-label'),
        rows: node('div', 'delve-cablebox-list-rows'),
        foot: node('div', 'delve-cablebox-list-foot'),
        keyLine: node('div', 'delve-cablebox-key-line'),
      };
      const logo = node('img', 'delve-cablebox-list-logo');
      logo.src = LOGO_URL;
      logo.alt = '';
      const bar = node('div', 'delve-cablebox-list-bar');
      bar.append(node('span', 'delve-cablebox-list-name', 'Spelunkr'), parts.clock, logo);
      const info = node('div', 'delve-cablebox-list-info');
      info.append(parts.title, parts.infoChannel, parts.slot, parts.icons.element, parts.desc);
      const panel = node('div', 'delve-cablebox-list-panel');
      panel.append(bar, info);
      const heading = node('span', 'delve-cablebox-list-heading');
      heading.append(cablePathIcon(cableListByChannelPath()), 'List by Channel');
      const channel = node('div', 'delve-cablebox-list-channel');
      channel.append(cableMouseTarget(node('span', 'delve-cablebox-list-arrow delve-cablebox-list-arrow--left'), { press: 'ArrowLeft' }), parts.channel,
        cableMouseTarget(node('span', 'delve-cablebox-list-arrow delve-cablebox-list-arrow--right'), { press: 'ArrowRight' }));
      const head = node('div', 'delve-cablebox-list-head');
      head.append(heading, channel);
      screen = node('div', 'delve-cablebox-list');
      screen.hidden = true;
      screen.append(panel, head, parts.rows, parts.foot);
      document.body.appendChild(screen);
      return screen;
    }

    // channel: the listed one; programs: from the one on now; selected and firstShown are indexes in programs.
    let channel = null, programs = [], selected = 0, firstShown = 0, goBack = null;
    function select(index) {
      selected = Math.max(0, Math.min(programs.length - 1, index));
      firstShown = Math.max(selected - ROWS + 1, Math.min(firstShown, selected));
    }
    // Another page, with the highlight on the same row.
    function turnPage(direction) {
      const row = selected - firstShown;
      firstShown = Math.max(0, Math.min(firstShown + direction * ROWS, programs.length - ROWS));
      select(firstShown + row);
      render();
    }
    function readPrograms() {
      programs = channel ? schedule.programs(channel.id, Date.now(), Date.now() + AHEAD_MS) : [];
    }
    function showChannel(shown) {
      channel = shown;
      readPrograms();
      select(0);
      render();
    }
    function showCurrentChannel() {
      const channels = visibleChannels();
      showChannel(channels.find(candidate => candidate.id === currentChannelId()) || channels[0] || null);
    }
    // New listings, or time passing: the highlighted program stays highlighted until it ends.
    function refresh() {
      if (!isOpen()) return;
      if (!channel) { showCurrentChannel(); return; }   // opened before the lineup arrived
      const highlighted = programs[selected];
      readPrograms();
      select(highlighted ? programs.findIndex(program => program.start === highlighted.start) : 0);
      render();
    }
    function changeChannel(direction) {
      const channels = visibleChannels();
      if (!channel || !channels.length) return;
      const index = channels.findIndex(candidate => candidate.id === channel.id);
      showChannel(channels[(index + direction + channels.length) % channels.length]);
    }

    function render() {
      if (!isOpen()) return;
      const program = programs[selected];
      const details = program && schedule.programDetails(channel, program.title, render);
      parts.clock.textContent = cableTimeNow();
      const series = program ? seriesTitles.shown(channel, program.title, render) : { title: '', lead: '' };
      parts.title.textContent = series.title;
      parts.infoChannel.textContent = channel ? cableChannelNumber(channel) + ' ' + channel.name : '';
      renderChannel();
      parts.slot.textContent = program ? cableTimeSlot(program.start, program.end) : '';
      parts.icons.show(details);
      parts.desc.textContent = details ? cableYearAndDescription(series.lead, details.year, details.description) : '';
      parts.rows.replaceChildren(...programs.slice(firstShown, firstShown + ROWS).map((listed, offset) => {
        const row = cableListRow(listed.start, seriesTitles.shown(channel, listed.title, render).title);
        row.classList.toggle('delve-cablebox-list-row--movie', schedule.isMovieTitle(channel, listed.title, render));
        row.classList.toggle('delve-cablebox-list-row--on', firstShown + offset === selected);
        return cableMouseTarget(row, { point: () => { select(firstShown + offset); render(); }, highlightsFirst: true });
      }));
      parts.foot.replaceChildren(...(firstShown + ROWS < programs.length ? [cableMouseTarget(cableMoreIcon(), { press: () => turnPage(1) })] : []), parts.keyLine);
      keyLines.draw(parts.keyLine, { hints: [['Move', ['up', 'down']], ['Channel', ['left', 'right'], 'left'], ['Open', ['select'], 'left']], hasPages: programs.length > ROWS });
    }

    // The name scrolls when it is too long; the icon and number stay put.
    function renderChannel() {
      if (!channel) { parts.channel.replaceChildren(); return; }
      const name = node('span', 'delve-cablebox-list-channel-name', channel.name);
      const space = node('div', 'delve-cablebox-list-channel-space');
      space.append(name);
      const icon = cableChannelIcon(channel, 'delve-cablebox-list-channel-icon');
      parts.channel.replaceChildren(...[icon, node('span', '', cableChannelNumber(channel)), space].filter(Boolean));
      scrollLongCableName(name);
    }

    // goBack: opens the screen this one replaced; without it, the screen underneath shows again.
    function open({ channel: listed = null, goBack: previous = null } = {}) {
      if (!ensureScreen()) return;
      goBack = previous;
      document.body.appendChild(screen);   // over the screens already open
      root.classList.add('delve-cablebox-list-open');
      screen.hidden = false;
      if (listed) showChannel(listed);
      else showCurrentChannel();
      clearInterval(refreshTimer);
      refreshTimer = setInterval(refresh, REFRESH_MS);
      schedule.load().then(refresh);
    }
    function close() {
      clearInterval(refreshTimer);
      root.classList.remove('delve-cablebox-list-open');
      if (screen) screen.hidden = true;
    }
    function leave() {
      close();
      if (goBack) goBack();
    }
    const isOpen = () => !!screen && !screen.hidden;

    // A key while the list is open.
    const ROW_MOVES = { ArrowUp: -1, ArrowDown: 1, PageUp: -ROWS, PageDown: ROWS };
    function key(name) {
      if (name === 'Escape') leave();
      else if (name === 'ArrowLeft' || name === 'ArrowRight') changeChannel(name === 'ArrowRight' ? 1 : -1);
      else if (name in ROW_MOVES) {
        select(selected + ROW_MOVES[name]);
        render();
      } else if ((name === 'Enter' || name === 'Info') && programs[selected]) showInfo(channel, programs[selected]);
    }
    schedule.onUpdate(refresh);
    return { open, close, isOpen, highlight: showChannel, hasPages: () => programs.length > ROWS, turnPage, key };
  }
  // A start time and a title: a row here and in a marathon's line-up.
  function cableListRowCss() {
    return `.delve-cablebox-list-row { display: grid; grid-template-columns: 20% minmax(0, 1fr); min-width: 0; }
.delve-cablebox-list-row > span {
  display: flex; align-items: center; min-width: 0; border-bottom: var(--cb-line-width) solid var(--cb-line);
}
.delve-cablebox-list-row > .delve-cablebox-list-time {
  justify-content: flex-end; padding-right: calc(var(--u) * 2.7); background: var(--cb-channel); color: var(--cb-channel-text); text-shadow: none;
  border-bottom-color: var(--cb-bar); border-right: var(--cb-edge-width) solid var(--cb-bar);
  box-shadow: inset calc(var(--cb-edge-width) * -1) 0 var(--cb-channel-edge);
}
.delve-cablebox-list-title { padding: 0 var(--cb-list-indent); background: var(--cb-program); }
.delve-cablebox-list-title > span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-list-row--movie > .delve-cablebox-list-title { background: var(--cb-movie); }
.delve-cablebox-list-row--on > .delve-cablebox-list-title { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
`;
  }
  function cableListRow(start, title) {
    const cell = (className, content) => {
      const element = document.createElement('span');
      element.className = className;
      element.append(content);
      return element;
    };
    const row = document.createElement('div');
    row.className = 'delve-cablebox-list-row';
    row.append(cell('delve-cablebox-list-time', cableClockTime(new Date(start))), cell('delve-cablebox-list-title', cell('', title)));
    return row;
  }
  // Listing lines with a 2, on a 24-unit square.
  function cableListByChannelPath() {
    return 'M2 4h20v2.6H2zM2 8.5h9v2.6H2zM2 13h9v2.6H2zM2 17.5h9v2.6H2z'
      + 'M13 10H21V16.4H15.6V18H21V20.6H13V13.9H18.4V12.6H13z';
  }

  // ---------------------------------------------------------------------------
  // Cable box Sleep Timer (Cable Box Setup): the site's own sleep timer, set by pressing the buttons in its settings panel.
  // When it runs out, the site's fade and GOODNIGHT screen cover the Cable box, and any key or click wakes it.
  // The same goes for the site's STILL WATCHING? screen, which comes up after four hours without a key.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableSleepTimer({ onChange }) {
    const CHOICES = [0, 15, 30, 45, 60];   // the site's minutes; 0 is off
    const RETRY_MS = 1000;
    const TRIES_BEFORE_WARNING = 10;
    const SLEEP_CSS = `
/* the site's fade, drawn last so that it covers every Cable box screen */
html.delve-cablebox.sleep-fading body::after {
  content: ''; position: fixed; inset: 0; z-index: 2147483647; visibility: visible; background: #000; opacity: 0;
  animation: sleep-fade-in 6s linear forwards;
}
html.delve-cablebox :is(.sign-off, .still-watching) { visibility: visible !important; z-index: 2147483647 !important; }
html.delve-cablebox:has(.sign-off, .still-watching) body > [class*="delve-cablebox-"] { display: none !important; }
/* both in the look of the channel number box, with the menus' highlighted button */
html.delve-cablebox :is(.sign-off, .still-watching) { background: #000; }
html.delve-cablebox :is(.sign-off-card, .still-watching-card) {
  --u: var(--cb-u);
  box-sizing: border-box; width: min(calc(var(--u) * 80), 100%); gap: calc(var(--u) * 2); padding: calc(var(--u) * 3);
  background: linear-gradient(var(--cb-info-light), var(--cb-info-dark)) !important; border: calc(var(--u) * 0.5) solid var(--cb-line) !important;
  border-radius: 0 !important; box-shadow: none !important;
}
html.delve-cablebox :is(.sign-off-card, .still-watching-card) > :is(span, button) {
  color: var(--cb-info-text); font: var(--cb-weight) var(--cb-size-text) / 1.25 var(--cb-font); letter-spacing: normal; text-shadow: var(--cb-text-shadow); text-wrap: balance;
}
html.delve-cablebox :is(.sign-off-card, .still-watching-card) > :is(.sign-off-glyph, .sign-off-title, .still-watching-title) { color: var(--cb-highlight); }
html.delve-cablebox .sign-off-glyph { width: calc(var(--u) * 10); height: calc(var(--u) * 7.5); filter: none; }
html.delve-cablebox :is(.sign-off-card, .still-watching-card) > :is(.sign-off-key, .still-watching-key) {
  min-width: 0; min-height: 0; height: auto; font-size: var(--cb-size-text); padding: calc(var(--u) * 0.8) calc(var(--u) * 4);
  background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; border: calc(var(--u) * 0.5) solid var(--cb-line); border-radius: 999px; box-shadow: none; outline: none;
}
`;
    const style = document.createElement('style');
    style.textContent = SLEEP_CSS;
    root.appendChild(style);

    const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

    // Settings, then SLEEP, then the minutes, which closes the panel.
    async function pressSiteButtons(minutes) {
      const settingsButton = document.querySelector('#stage-key-cog');
      if (!settingsButton) return false;
      if (!document.querySelector('#stage-key-cog-panel')) settingsButton.click();
      const sleepRow = await cableElementAppears('#stage-key-sleep');
      if (!sleepRow) return false;
      if (!document.querySelector('#stage-key-sleep-panel')) sleepRow.click();
      const choice = await cableElementAppears(`#stage-key-sleep-panel [data-minutes="${minutes}"]`);
      if (!choice) return false;
      choice.click();
      return true;
    }

    let chosen = 0, running = 0, endsAt = 0, pressing = false;
    async function setSiteTimer() {
      if (pressing) return;
      pressing = true;
      for (let tries = 1; running !== chosen; tries++) {
        const minutes = chosen;
        if (await pressSiteButtons(minutes)) {
          running = minutes;
          endsAt = Date.now() + minutes * 60000;
          onChange();
          continue;
        }
        if (tries === TRIES_BEFORE_WARNING) console.warn('[delve] #stage-key-cog sleep buttons not found; Cable box Sleep Timer unavailable');
        await wait(RETRY_MS);   // the site takes its buttons away at times
      }
      pressing = false;
    }

    const isFading = () => root.classList.contains('sleep-fading');
    let wasFading = false;
    new MutationObserver(() => {
      if (wasFading && !isFading()) {   // run out or woken: the site's timer is off
        chosen = running = 0;
        onChange();
      }
      wasFading = isFading();
    }).observe(root, { attributes: true, attributeFilter: ['class'] });

    // The site wakes on the next key or click, so those go to it, along with the release of the waking key.
    let wakingKeyIsDown = false;
    const isAsleep = () => isFading() || !!document.querySelector('.sign-off, .still-watching');
    function takesInput(event) {
      if (isAsleep()) {
        if (event.type === 'keydown') wakingKeyIsDown = true;
        return true;
      }
      if (event.type !== 'keyup' || !wakingKeyIsDown) return false;
      wakingKeyIsDown = false;
      return true;
    }

    // The Cable box keeps input from the site, so its four-hour wait is restarted with a wheel event, which does nothing else there.
    function countAsActivity(event) {
      if (['keydown', 'pointerdown', 'wheel'].includes(event.type)) window.dispatchEvent(new Event('wheel'));
    }

    return {
      choices: CHOICES.map(minutes => (minutes ? minutes + ' Minutes' : 'Off')),
      chosenIndex: () => CHOICES.indexOf(chosen),
      choose: index => { chosen = CHOICES[index]; setSiteTimer(); },
      minutesLeft: () => (running && running === chosen ? Math.max(1, Math.ceil((endsAt - Date.now()) / 60000)) : 0),
      isAsleep,
      takesInput,
      countAsActivity,
    };
  }
  // An element of the site's settings panel, once it is drawn; null after a second.
  async function cableElementAppears(selector) {
    for (const start = Date.now(); Date.now() - start < 1000; await new Promise(resolve => setTimeout(resolve, 20))) {
      const element = document.querySelector(selector);
      if (element) return element;
    }
    return null;
  }
  // ---------------------------------------------------------------------------
  // Cable box clock: every time on its screens, 12-hour or 24-hour (Clock in Cable Box Setup, shared with Delve's 24-hour clock).
  // 14-cablebox.js returns before this file runs; its screens call this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function cableClockIs24Hour() { return root.classList.contains('delve-cablebox-clock24'); }
  function cableHalfOfDay(date) { return date.getHours() < 12 ? 'a' : 'p'; }
  function cableHoursAndMinutes(date) {
    const hours = date.getHours(), minutes = String(date.getMinutes()).padStart(2, '0');
    return (cableClockIs24Hour() ? String(hours).padStart(2, '0') : hours % 12 || 12) + ':' + minutes;
  }
  // Exactly 12:00 is "m" at midnight and "n" at noon, as on the real box.
  function cableTimeSuffix(date) {
    if (cableClockIs24Hour()) return '';
    if (date.getMinutes() === 0 && date.getHours() % 12 === 0) return date.getHours() === 0 ? 'm' : 'n';
    return cableHalfOfDay(date);
  }
  function cableClockTime(date) {
    return cableHoursAndMinutes(date) + cableTimeSuffix(date);
  }
  // The time now, with am and pm in full.
  function cableTimeNow() {
    const now = new Date();
    return cableHoursAndMinutes(now) + (cableClockIs24Hour() ? '' : cableHalfOfDay(now) + 'm');
  }
  // "7-7:30p": no minutes on the hour, and only the end says which half of the day.
  function cableTimeSlot(start, end) {
    if (!Number.isFinite(+end)) return cableClockTime(new Date(start));
    const from = new Date(start), to = new Date(end);
    if (cableClockIs24Hour()) return cableClockTime(from) + ' - ' + cableClockTime(to);
    const withoutZeroMinutes = date => cableHoursAndMinutes(date).replace(':00', '');
    return withoutZeroMinutes(from) + '-' + withoutZeroMinutes(to) + cableTimeSuffix(to);
  }

  // "30:52" or "1:02:03" -> seconds
  function cableClockSeconds(text) {
    return /^\d+(:\d{1,2}){1,2}$/.test(text) ? text.split(':').reduce((total, part) => total * 60 + Number(part), 0) : null;
  }
  // Seconds -> "30:52" or "1:02:03"
  function cableDuration(seconds) {
    const whole = Math.floor(seconds), hours = Math.floor(whole / 3600), minutes = Math.floor(whole / 60) % 60;
    const twoDigits = number => String(number).padStart(2, '0');
    return (hours ? hours + ':' + twoDigits(minutes) : minutes) + ':' + twoDigits(whole % 60);
  }
  // ---------------------------------------------------------------------------
  // Cable box Other Airtimes (the clock button on the program view): every showing of exactly the same title in the next
  // 24 hours, on any channel, six at a time. It opens from the program view (07) and uses its styles.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableAirtimes({ keyLines, schedule, seriesTitles, visibleChannels, showInfo }) {
    const REFRESH_MS = 15000;
    const AHEAD_MS = 24 * 3600 * 1000;
    const ROWS = cableScrollingRowCount();
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const AIRTIMES_CSS = `
.delve-cablebox-airtimes {
  --u: var(--cb-u);
  position: fixed; inset: var(--cb-top) var(--cb-right) var(--cb-bottom) var(--cb-left); z-index: 2147483645; visibility: visible !important;
  display: grid; grid-template-rows: var(--cb-header-height) 6.5% minmax(0, 1fr) 6.6%; background: var(--cb-bar);
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.2 var(--cb-font); text-align: left;
}
.delve-cablebox-airtimes[hidden] { display: none; }
.delve-cablebox-airtimes-desc {
  grid-column: 1 / 3; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden;
}
.delve-cablebox-airtimes-head {
  display: flex; align-items: center; justify-content: space-between; gap: calc(var(--u) * 2); padding: 0 calc(var(--cb-width) * 0.075) 0 var(--cb-text-left);
  border-top: var(--cb-divider-width) solid var(--cb-divider); line-height: calc(var(--u) * 4); white-space: nowrap;
}
.delve-cablebox-airtimes-head svg { width: var(--cb-list-icon-size); height: var(--cb-list-icon-size); margin-right: var(--cb-list-icon-gap); vertical-align: -0.3em; }
.delve-cablebox-airtimes-rows { display: grid; grid-template-rows: repeat(${ROWS}, minmax(0, 1fr)); min-height: 0; }
.delve-cablebox-airtimes-row { display: grid; grid-template-columns: 28% minmax(0, 1fr); min-width: 0; min-height: 0; }
.delve-cablebox-airtimes-channel, .delve-cablebox-airtimes-time {
  display: flex; align-items: center; min-width: 0; border-bottom: var(--cb-line-width) solid var(--cb-line);
}
.delve-cablebox-airtimes-channel {
  gap: calc(var(--u) * 1); padding: 0 calc(var(--u) * 1.8) 0 calc(var(--u) * 2.4); background: var(--cb-channel); color: var(--cb-channel-text); text-shadow: none;
  border-bottom-color: var(--cb-bar); border-right: var(--cb-edge-width) solid var(--cb-bar);
  box-shadow: inset calc(var(--cb-edge-width) * -1) 0 var(--cb-channel-edge);
}
.delve-cablebox-airtimes-channel-icon { flex: none; width: calc(var(--u) * 5); height: calc(var(--u) * 5); }
.delve-cablebox-airtimes-channel-number { flex: none; min-width: 3ch; text-align: right; }
.delve-cablebox-airtimes-channel-space { flex: 1; min-width: 0; overflow: hidden; text-align: center; }
.delve-cablebox-airtimes-channel-name { display: inline-block; white-space: nowrap; }
.delve-cablebox-airtimes-time { padding: 0 var(--cb-list-indent); background: var(--cb-program); border-bottom-color: var(--cb-bar); }
.delve-cablebox-airtimes-row--on > .delve-cablebox-airtimes-time { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
`;

    const node = (tag, className, text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text != null) element.textContent = text;
      return element;
    };

    let screen = null, parts = null, refreshTimer = 0;
    function ensureScreen() {
      if (screen || !document.body) return screen;
      const style = document.createElement('style');
      style.textContent = AIRTIMES_CSS;
      root.appendChild(style);
      parts = {
        clock: node('span', 'delve-cablebox-airtimes-clock'),
        title: node('div', 'delve-cablebox-program-title'),
        slot: node('div', 'delve-cablebox-program-slot'),
        icons: createCableProgramIcons('delve-cablebox-program-icons'),
        desc: node('div', 'delve-cablebox-airtimes-desc'),
        rows: node('div', 'delve-cablebox-airtimes-rows'),
        keyLine: node('div', 'delve-cablebox-key-line'),
      };
      const logo = node('img', 'delve-cablebox-program-logo');
      logo.src = LOGO_URL;
      logo.alt = '';
      const bar = node('div', 'delve-cablebox-program-bar');
      bar.append(node('span', 'delve-cablebox-program-name', 'Spelunkr'), parts.clock, logo);
      const info = node('div', 'delve-cablebox-program-info');
      info.append(parts.title, parts.slot, parts.icons.element, parts.desc);
      const panel = node('div', 'delve-cablebox-program-panel');
      panel.append(bar, info);
      const heading = node('span', 'delve-cablebox-airtimes-heading');
      heading.append(cablePathIcon(cableClockPath()), 'Other Airtimes');
      const head = node('div', 'delve-cablebox-airtimes-head');
      head.append(heading, node('span', 'delve-cablebox-airtimes-hint', 'Select to view information'));
      screen = node('div', 'delve-cablebox-airtimes');
      screen.hidden = true;
      screen.append(panel, head, parts.rows, parts.keyLine);
      return screen;
    }

    // opened: the showing the screen was opened from; airings: [{ channel, program }], soonest first.
    let opened = null, airings = [], rows = null, goBack = null;
    function readAirings() {
      const now = Date.now();
      airings = visibleChannels().flatMap(channel => schedule.programs(channel.id, now, now + AHEAD_MS, { groupMarathons: !!opened.program.shows })
        .filter(program => program.title === opened.program.title).map(program => ({ channel, program })))
        .sort((a, b) => a.program.start - b.program.start || a.channel.dial - b.channel.dial);
      if (!airings.length) airings = [opened];
    }
    const indexOfAiring = ({ channel, program }) =>
      airings.findIndex(airing => airing.channel.id === channel.id && airing.program.start === program.start);
    // New listings, or time passing: the highlighted showing stays highlighted until it ends.
    function refresh() {
      if (!isOpen()) return;
      const highlighted = airings[rows.selected()];
      readAirings();
      rows.select(indexOfAiring(highlighted));
      render();
    }

    const slotText = ({ start, end }) => cableTimeSlot(start, end);
    function channelCell(channel) {
      const name = node('span', 'delve-cablebox-airtimes-channel-name', channel.name);
      const space = node('div', 'delve-cablebox-airtimes-channel-space');
      space.append(name);
      const cell = node('div', 'delve-cablebox-airtimes-channel');
      cell.append(...[cableChannelIcon(channel, 'delve-cablebox-airtimes-channel-icon'), node('span', 'delve-cablebox-airtimes-channel-number', cableChannelNumber(channel)), space].filter(Boolean));
      return cell;
    }
    function render() {
      if (!isOpen()) return;
      const { channel, program } = airings[rows.selected()];
      const details = schedule.programDetails(channel, program.title, render);
      parts.clock.textContent = cableTimeNow();
      const series = seriesTitles.shown(channel, program.title, render);
      parts.title.textContent = series.title;
      parts.slot.textContent = slotText(program);
      parts.icons.show(details);
      parts.desc.textContent = details ? cableYearAndDescription(series.lead, details.year, details.description) : '';
      const start = rows.firstShown();
      parts.rows.replaceChildren(...airings.slice(start, start + ROWS).map((airing, offset) => {
        const row = node('div', 'delve-cablebox-airtimes-row');
        row.classList.toggle('delve-cablebox-airtimes-row--on', start + offset === rows.selected());
        row.append(channelCell(airing.channel), node('div', 'delve-cablebox-airtimes-time', slotText(airing.program)));
        return cableMouseTarget(row, { point: () => { rows.select(start + offset); render(); }, highlightsFirst: true });
      }));
      parts.rows.querySelectorAll('.delve-cablebox-airtimes-channel-name').forEach(scrollLongCableName);
      keyLines.draw(parts.keyLine, { hints: [['Move', ['up', 'down']], ['Open', ['select'], 'left']],
        hasPages: rows.hasPages(), hasMore: rows.hasMore(), turnPage: () => turnPage(1) });
    }

    function open(from, previous, highlighted = from, firstShown = 0) {
      if (!ensureScreen()) return;
      opened = from;
      goBack = previous;
      document.body.appendChild(screen);   // over the screens already open
      root.classList.add('delve-cablebox-airtimes-open');
      screen.hidden = false;
      readAirings();
      rows = createCableScrollingRows({ count: () => airings.length, selected: indexOfAiring(highlighted), firstShown });
      render();
      clearInterval(refreshTimer);
      refreshTimer = setInterval(refresh, REFRESH_MS);
      schedule.load().then(refresh);
    }
    function close() {
      clearInterval(refreshTimer);
      root.classList.remove('delve-cablebox-airtimes-open');
      if (screen) screen.hidden = true;
    }
    const isOpen = () => !!screen && !screen.hidden;

    function leave() {
      close();
      goBack();
    }
    // Its program screen, which opens this one again in the same place.
    function showAiring() {
      const from = opened, previous = goBack, highlighted = airings[rows.selected()], firstShown = rows.firstShown();
      close();
      showInfo(highlighted.channel, highlighted.program, () => open(from, previous, highlighted, firstShown));
    }
    function turnPage(direction) {
      rows.turnPage(direction);
      render();
    }

    // A key while the screen is open.
    function key(name) {
      if (name === 'Escape') leave();
      else if (name in rows.moves) rows.moves[name]();
      else if (name === 'Enter' || name === 'Info') showAiring();
      render();
    }
    schedule.onUpdate(refresh);
    return { open, close, isOpen, hasPages: () => rows.hasPages(), turnPage, key };
  }
  // Under a list: more rows follow.
  function cableMoreIcon(shape = 'M0 2h24L12 22z') {
    const icon = cablePathIcon(shape);
    icon.setAttribute('class', 'delve-cablebox-more-icon');
    return cableMouseTarget(icon, { press: 'PageDown' });
  }
  // A filled clock with its hands cut out, and a table with a narrow first column, on a 24-unit square.
  function cableClockPath() {
    return 'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20zM11 5h2.6v8l-4.7 4.7-1.8-1.8 3.9-3.9z';
  }
  function cableSeriesInfoPath() {
    return [3.5, 8.3, 13.1, 17.9].map(y => `M2 ${y}h6.5v3H2zM10 ${y}h12v3H10z`).join('');
  }

  // ---------------------------------------------------------------------------
  // Cable box channel facts, beside the channel's number: how many are watching (top of the guide), from the site's own
  // (hidden) guide, and the line-up version on the air (the channel's own screen), from the lineup.
  // 14-cablebox.js returns before this file runs; its screens call these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function cableWatcherCounter(channel) {
    const row = [...document.querySelectorAll('.grid-row[data-channel]')].find(siteRow => siteRow.dataset.channel === channel.id);
    return row && row.querySelector('.grid-channel-viewers');
  }
  // NaN when the site shows no count for the channel.
  function cableWatcherNumber(channel) {
    const counter = cableWatcherCounter(channel);
    return counter ? parseInt((counter.title || counter.textContent).replace(/\D/g, ''), 10) : NaN;
  }
  function createCableWatcherCount() {
    let warned = false;
    // The site's eye icon and "67" ("67 watching" without the icon), or '' when the site shows no count for the channel.
    return channel => {
      const counter = cableWatcherCounter(channel);
      if (!counter) {
        if (!warned && !document.querySelector('.grid-channel-viewers')) {
          warned = true;
          console.warn('[delve] .grid-channel-viewers not found; Cable box watcher counts unavailable');
        }
        return '';
      }
      const count = cableWatcherNumber(channel);
      if (!Number.isFinite(count)) return '';
      const label = count.toLocaleString('en-US') + ' watching';
      const eye = counter.querySelector('svg');
      if (!eye) return label;
      const eyeAndCount = document.createElement('span');
      eyeAndCount.title = label;
      eyeAndCount.append(eye.cloneNode(true), count.toLocaleString('en-US'));
      return eyeAndCount;
    };
  }
  // "v7 (12-14)": the newest version already in effect and the day it began, with the year if not this one; '' without one.
  function cableLineupVersion(channel) {
    const now = new Date();
    const [version] = channel.versions
      .filter(candidate => candidate && Number.isInteger(candidate.v) && !(candidate.effectiveAtMs > now))
      .sort((a, b) => b.v - a.v);
    if (!version) return '';
    if (!(version.effectiveAtMs > 0)) return 'v' + version.v;
    const began = new Date(version.effectiveAtMs);
    const parts = [began.getMonth() + 1, began.getDate()].map(part => String(part).padStart(2, '0'));
    if (began.getFullYear() !== now.getFullYear()) parts.push(began.getFullYear());
    return 'v' + version.v + ' (' + parts.join('-') + ')';
  }
  // ---------------------------------------------------------------------------
  // Cable box Guide Setup (a page of the Setup menu): cell height, grouped marathons, breaks, channel order and series titles, for the guide and mini-guide.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function cableCellHeights() {
    return [{ key: 'double', name: 'Double' }, { key: 'single', name: 'Single' }];
  }
  function createCableGuideSetup({ keptKey, keepSetting, comparisonBy }) {
    const heights = cableCellHeights();
    const offOrOn = [{ key: false, name: 'Off' }, { key: true, name: 'On' }];
    const kept = {
      cableBoxCellHeight: keptKey('cableBoxCellHeight', heights),
      cableBoxGroupMarathons: keptKey('cableBoxGroupMarathons', offOrOn, true),
      cableBoxShowBreaks: keptKey('cableBoxShowBreaks', offOrOn),
      cableBoxChannelSort: keptKey('cableBoxChannelSort', cableChannelSorts()),
      cableBoxSeriesTitles: keptKey('cableBoxSeriesTitles', offOrOn),
    };
    const setting = (name, about, savedAs, values) => ({
      name, about, choices: values.map(value => value.name),
      get chosen() { return values.findIndex(value => value.key === kept[savedAs]); },
      change: index => {
        kept[savedAs] = values[index].key;
        keepSetting(savedAs, kept[savedAs]);
      },
    });
    return {
      isSingleHeight: () => kept.cableBoxCellHeight === 'single',
      groupsMarathons: () => kept.cableBoxGroupMarathons,
      showsBreaks: () => kept.cableBoxShowBreaks,
      usesSeriesTitles: () => kept.cableBoxSeriesTitles,
      channelComparison: () => comparisonBy(kept.cableBoxChannelSort),
      settings: [
        setting('Cell Height', 'Single height shows twice as many channels.', 'cableBoxCellHeight', heights),
        setting('Group Marathons', 'Show a marathon as one listing instead of its programs.', 'cableBoxGroupMarathons', offOrOn),
        setting('Show Breaks', 'Show the breaks between programs as gaps.', 'cableBoxShowBreaks', offOrOn),
        setting('Sort Channels', 'Choose the order of the channels in the guide.', 'cableBoxChannelSort', cableChannelSorts()),
        setting('Series Titles', 'Show the series as the title and the episode in the description.', 'cableBoxSeriesTitles', offOrOn),
      ],
    };
  }
  // ---------------------------------------------------------------------------
  // Cable box marathon line-up: the programs of a grouped marathon, on its program screen (07) and at the top of the guide (06).
  // 14-cablebox.js returns before this file runs; its screens call these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  // "What to Do on a Date, Date Etiquette, ..."
  function cableMarathonTitles(marathon) {
    return marathon.shows.map(show => show.title).join(', ');
  }
  // "6 shows, 1h 08m", as the site writes it.
  function cableMarathonLength({ shows, start, airEnd }) {
    const count = shows.length + (shows.length === 1 ? ' show' : ' shows');
    if (!Number.isFinite(airEnd)) return count;
    const minutes = Math.round((airEnd - start) / 60000), hours = Math.floor(minutes / 60);
    return count + ', ' + (hours ? hours + 'h ' + String(minutes % 60).padStart(2, '0') : minutes) + 'm';
  }
  // Its program screen: the marathon's name and length over its programs, in List by Channel's rows, and the
  // highlighted program in the panel, laid out as in the guide.
  function cableMarathonRowCount() { return 4; }
  function cableMarathonCss() {
    return `
.delve-cablebox-marathon { display: grid; grid-template-rows: 19% repeat(${cableMarathonRowCount()}, minmax(0, 1fr)); padding: 0; }
.delve-cablebox-marathon-head {
  display: flex; align-items: center; justify-content: space-between; gap: calc(var(--u) * 2); padding: 0 calc(var(--cb-width) * 0.075) 0 var(--cb-text-left); white-space: nowrap;
}
.delve-cablebox-marathon-name { overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-program-info--marathon { grid-template-columns: minmax(0, 1fr) auto; }
.delve-cablebox-program .delve-cablebox-program-info--marathon > .delve-cablebox-program-title { grid-area: 1 / 1; display: block; white-space: nowrap; }
.delve-cablebox-program-info--marathon > .delve-cablebox-program-channel { grid-area: 1 / 2; white-space: nowrap; }
.delve-cablebox-program-info--marathon > .delve-cablebox-program-slot { grid-area: 2 / 1 / auto / -1; }
.delve-cablebox-program-info--marathon > .delve-cablebox-program-icons { grid-area: 2 / 2; justify-self: end; }
.delve-cablebox-program-about { grid-column: 1 / 3; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 3; overflow: hidden; }
${cableListRowCss()}`;
  }
  // The list and its highlight, starting on the program on now; the highlight is in the rows or on the buttons under them.
  function createCableMarathonLineup(marathon) {
    const ROWS = cableMarathonRowCount();
    const programs = marathon.shows.map(({ title, start }, index) => {
      const next = marathon.shows[index + 1];
      return { title, start, end: next ? next.start : marathon.end, shows: null };
    });
    const onNow = programs.findIndex(program => program.start <= Date.now() && program.end > Date.now());
    const rows = createCablePagedRows({ rowsPerPage: ROWS, count: () => programs.length, selected: Math.max(0, onNow) });
    function draw(onPoint, shownTitle) {
      const cell = (className, text) => {
        const element = document.createElement('span');
        element.className = className;
        element.textContent = text;
        return element;
      };
      const head = document.createElement('div');
      head.className = 'delve-cablebox-marathon-head';
      head.append(cell('delve-cablebox-marathon-name', marathon.title), cell('delve-cablebox-marathon-length', cableMarathonLength(marathon)));
      return [head, ...programs.slice(rows.pageStart(), rows.pageStart() + ROWS).map((program, offset) => {
        const row = cableListRow(program.start, shownTitle(program.title));
        row.classList.toggle('delve-cablebox-list-row--on', rows.isInRows() && rows.pageStart() + offset === rows.selected());
        return cableMouseTarget(row, { point: () => { rows.select(rows.pageStart() + offset); onPoint(); }, highlightsFirst: true });
      })];
    }
    return { ...rows, draw, selectedProgram: () => programs[rows.selected()] };
  }
  // ---------------------------------------------------------------------------
  // Cable box Favorite Lists Setup (a button on the Setup page): every channel, six at a time; Enter adds the highlighted one
  // to the favorites or removes it, and Left and Right change the order. It opens over the Main Menu.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableFavoritesSetup({ keyLines, visibleChannels, favorites, comparisonBy }) {
    const REFRESH_MS = 15000;
    const ROWS = cableScrollingRowCount();
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const FAVORITES_CSS = `
.delve-cablebox-favorites {
  --u: var(--cb-u);
  position: fixed; inset: var(--cb-top) var(--cb-right) var(--cb-bottom) var(--cb-left); z-index: 2147483645; visibility: visible !important;
  display: grid; grid-template-rows: var(--cb-header-height) 6.5% minmax(0, 1fr) 6.6%; background: var(--cb-bar);
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.2 var(--cb-font); text-align: left;
}
.delve-cablebox-favorites[hidden] { display: none; }
.delve-cablebox-favorites-panel { display: grid; grid-template-rows: var(--cb-header-rows); min-height: 0; min-width: 0; }
.delve-cablebox-favorites-bar {
  display: flex; align-items: last baseline; gap: var(--cb-bar-gap); padding: var(--cb-bar-padding);
  background: var(--cb-bar); border-bottom: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-favorites-name { flex: 1; font-size: var(--cb-size-name); font-weight: bold; line-height: 1; }
.delve-cablebox-favorites-logo { height: calc(var(--u) * 8); image-rendering: pixelated; }
.delve-cablebox-favorites-corner { display: flex; flex-direction: column; align-items: flex-end; line-height: 1.15; white-space: nowrap; }
.delve-cablebox-favorites-corner svg { height: 0.85em; width: 0.93em; margin-right: 0.4em; vertical-align: -0.08em; }
.delve-cablebox-favorites-info {
  padding: var(--cb-info-padding); background: linear-gradient(var(--cb-info-dark), var(--cb-info-light));
  color: var(--cb-info-text); line-height: var(--cb-info-line-height); min-height: 0; overflow: hidden;
}
.delve-cablebox-favorites-channel { color: var(--cb-highlight); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-favorites-head {
  display: flex; align-items: center; justify-content: space-between; padding: 0 calc(var(--cb-width) * 0.075) 0 var(--cb-text-left);
  border-top: var(--cb-divider-width) solid var(--cb-divider); line-height: calc(var(--u) * 4); white-space: nowrap;
}
.delve-cablebox-favorites-heading > svg { width: var(--cb-list-icon-size); height: var(--cb-list-icon-size); margin-right: var(--cb-list-icon-gap); vertical-align: -0.3em; }
.delve-cablebox-favorites-sort {
  display: flex; align-items: center; justify-content: space-between; gap: calc(var(--u) * 1.2); align-self: stretch; box-sizing: border-box; width: calc(var(--u) * 48);
  padding: 0 calc(var(--u) * 2.5); background: var(--cb-program); border: solid var(--cb-text); border-width: 0 var(--cb-edge-width);
}
/* Larger than the arrow drawn in it, for the mouse. */
.delve-cablebox-favorites-arrow { box-sizing: content-box; display: grid; align-items: center; align-self: stretch; width: calc(var(--u) * 1.3); padding: 0 calc(var(--u) * 2); margin: 0 calc(var(--u) * -2); }
.delve-cablebox-favorites-arrow::before { content: ''; height: calc(var(--u) * 2.8); background: var(--cb-text); clip-path: polygon(0 0, 100% 50%, 0 100%); }
.delve-cablebox-favorites-arrow--left { transform: scaleX(-1); }
.delve-cablebox-favorites-rows { display: grid; grid-template-rows: repeat(${ROWS}, minmax(0, 1fr)); min-height: 0; }
${cableListRowCss()}
.delve-cablebox-favorites-rows .delve-cablebox-list-time { gap: calc(var(--u) * 2); }
.delve-cablebox-favorites-icon { flex: none; width: calc(var(--u) * 5); height: calc(var(--u) * 5); }
.delve-cablebox-favorites-number { min-width: 3ch; text-align: right; }
.delve-cablebox-favorites-rows .delve-cablebox-list-title > span { flex: 1; }
.delve-cablebox-favorites-mark { flex: none; width: calc(var(--u) * 3.8); height: calc(var(--u) * 3.8); margin-left: calc(var(--u) * 2); }
`;
    const SORTS = cableChannelSorts();

    const node = (tag, className, ...content) => {
      const element = document.createElement(tag);
      element.className = className;
      element.append(...content);
      return element;
    };

    const sortArrow = (side, direction) => cableMouseTarget(node('span', 'delve-cablebox-favorites-arrow' + side), { press: () => { changeSort(direction); render(); } });
    let screen = null, parts = null, refreshTimer = 0;
    function ensureScreen() {
      if (screen || !document.body) return screen;
      const style = document.createElement('style');
      style.textContent = FAVORITES_CSS;
      root.appendChild(style);
      parts = {
        clock: node('div', 'delve-cablebox-favorites-clock'),
        channel: node('div', 'delve-cablebox-favorites-channel'),
        sort: node('span', 'delve-cablebox-favorites-sort-name'),
        rows: node('div', 'delve-cablebox-favorites-rows'),
        keyLine: node('div', 'delve-cablebox-key-line'),
      };
      const logo = node('img', 'delve-cablebox-favorites-logo');
      logo.src = LOGO_URL;
      logo.alt = '';
      const corner = node('div', 'delve-cablebox-favorites-corner',
        node('span', '', cableHeartMark('delve-cablebox-favorites-corner-icon'), 'Favorites'), parts.clock);
      const bar = node('div', 'delve-cablebox-favorites-bar', node('span', 'delve-cablebox-favorites-name', 'Spelunkr'), corner, logo);
      const info = node('div', 'delve-cablebox-favorites-info', parts.channel,
        node('div', 'delve-cablebox-favorites-text', 'Select a channel to add or remove it.'));
      const head = node('div', 'delve-cablebox-favorites-head',
        node('span', 'delve-cablebox-favorites-heading', cablePathIcon(cableHeartPath()), 'Channel Selector'),
        node('div', 'delve-cablebox-favorites-sort', sortArrow(' delve-cablebox-favorites-arrow--left', -1), parts.sort, sortArrow('', 1)));
      screen = node('div', 'delve-cablebox-favorites', node('div', 'delve-cablebox-favorites-panel', bar, info), head, parts.rows, parts.keyLine);
      screen.hidden = true;
      return screen;
    }

    let channels = [], sort = SORTS[0], rows = null;
    // The order holds until it is chosen again, so a channel stays put when its heart changes.
    function sortBy(chosen) {
      sort = chosen;
      channels = visibleChannels().slice().sort(comparisonBy(sort.key));
      rows = createCableScrollingRows({ count: () => channels.length });
    }
    const changeSort = direction => sortBy(SORTS[(SORTS.indexOf(sort) + direction + SORTS.length) % SORTS.length]);

    function channelRow(channel, isHighlighted) {
      const name = node('span', 'delve-cablebox-list-title', node('span', '', channel.name));
      if (favorites.has(channel.id)) name.append(cableHeartMark('delve-cablebox-favorites-mark'));
      const icon = cableChannelIcon(channel, 'delve-cablebox-favorites-icon');
      const number = node('span', 'delve-cablebox-list-time', ...(icon ? [icon] : []), node('span', 'delve-cablebox-favorites-number', cableChannelNumber(channel)));
      return node('div', 'delve-cablebox-list-row' + (isHighlighted ? ' delve-cablebox-list-row--on' : ''), number, name);
    }
    function render() {
      if (!isOpen()) return;
      if (!channels.length) sortBy(sort);   // opened before the lineup arrived
      const highlighted = channels[rows.selected()];
      parts.clock.textContent = cableTimeNow();
      parts.channel.textContent = highlighted ? cableChannelNumber(highlighted) + ' ' + highlighted.name : '';
      parts.sort.textContent = 'Sort by ' + sort.name;
      const start = rows.firstShown();
      parts.rows.replaceChildren(...channels.slice(start, start + ROWS)
        .map((channel, offset) => cableMouseTarget(channelRow(channel, start + offset === rows.selected()),
          { point: () => { rows.select(start + offset); render(); }, highlightsFirst: true })));
      keyLines.draw(parts.keyLine, { hints: [['Move', ['up', 'down']], ['Sort', ['left', 'right'], 'left'], ['Add/Remove', ['select'], 'left']],
        hasPages: rows.hasPages(), hasMore: rows.hasMore(), turnPage: () => turnPage(1) });
    }

    function open() {
      if (!ensureScreen()) return;
      document.body.appendChild(screen);   // over the Main Menu
      screen.hidden = false;
      sortBy(SORTS[0]);
      render();
      clearInterval(refreshTimer);
      refreshTimer = setInterval(render, REFRESH_MS);
    }
    function close() {
      clearInterval(refreshTimer);
      if (screen) screen.hidden = true;
    }
    const isOpen = () => !!screen && !screen.hidden;
    function highlight(channel) {
      rows.select(channels.findIndex(listed => listed.id === channel.id));
      render();
    }

    function turnPage(direction) {
      rows.turnPage(direction);
      render();
    }

    // A key while the page is open.
    function key(name) {
      if (name === 'Escape') close();
      else if (name in rows.moves) rows.moves[name]();
      else if (name === 'ArrowLeft' || name === 'ArrowRight') changeSort(name === 'ArrowRight' ? 1 : -1);
      else if (name === 'Enter' && channels.length) favorites.toggle(channels[rows.selected()].id);
      render();
    }
    return { open, close, isOpen, highlight, hasPages: () => rows.hasPages(), turnPage, key };
  }
  // ---------------------------------------------------------------------------
  // Cable box paged rows: the highlight in a list shown a page at a time, with a strip of buttons under it (a marathon's
  // line-up and Keybindings).
  // 14-cablebox.js returns before this file runs; its screens call this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function createCablePagedRows({ rowsPerPage, count, selected = 0 }) {
    let inRows = true;
    const pageStart = () => Math.floor(selected / rowsPerPage) * rowsPerPage;
    const lastOnPage = () => Math.max(0, Math.min(pageStart() + rowsPerPage, count()) - 1);
    function turnPage(direction) {
      const start = pageStart() + direction * rowsPerPage;
      if (start >= 0 && start < count()) selected = start;
    }
    function select(index) {
      inRows = true;
      selected = Math.max(0, Math.min(count() - 1, index));
    }
    // Down from the page's last row goes to the buttons, and Up from them back to that row.
    const moves = {
      ArrowUp: () => select(inRows ? Math.max(pageStart(), selected - 1) : lastOnPage()),
      ArrowDown: () => {
        if (inRows && selected < lastOnPage()) selected++;
        else inRows = false;
      },
      PageUp: () => { inRows = true; turnPage(-1); },
      PageDown: () => { inRows = true; turnPage(1); },
    };
    return {
      moves, turnPage, select, pageStart,
      leaveRows: () => { inRows = false; },
      selected: () => selected,
      isInRows: () => inRows,
      hasPages: () => count() > rowsPerPage,
      hasMore: () => pageStart() + rowsPerPage < count(),
    };
  }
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
    // A comparison for sort(), by a cableChannelSorts() key.
    return key => {
      if (key === 'name') return (a, b) => a.name.localeCompare(b.name) || byNumber(a, b);
      if (key === 'favorites') return highestFirst(channel => Number(favorites.has(channel.id)));
      if (key !== 'watchers') return byNumber;
      if (!warned && !document.querySelector('.grid-channel-viewers')) {
        warned = true;
        console.warn('[delve] .grid-channel-viewers not found; Cable box sorting by watchers unavailable');
      }
      return highestFirst(channel => cableWatcherNumber(channel) || 0);
    };
  }
  // ---------------------------------------------------------------------------
  // Cable box program icons: NEW (not in the channel's previous line-up), CC (the site has subtitles), the picture's definition,
  // a tape (recorded off real TV, the site's REWIND) and TV-MA.
  // 14-cablebox.js returns before this file runs; its screens call these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function createCableProgramMarks(getJSON, dataBase, subtitlesPath) {
    const files = new Map(), warned = new Set();
    // The file, or null with one warning.
    function optionalFile(path, name, icon) {
      if (!files.has(path)) {
        files.set(path, (path ? getJSON(dataBase + path) : Promise.reject(new Error('no path'))).catch(() => {
          files.delete(path);
          if (!warned.has(icon)) console.warn('[delve] data.spelunkr.tv ' + name + ' not loaded; Cable box ' + icon + ' icon unavailable');
          warned.add(icon);
          return null;
        }));
      }
      return files.get(path);
    }

    const videoOf = item => item.id + '/' + (item.file || item.mp4 || '');
    async function newTest(version) {
      if (version.v <= 1) return () => false;
      const path = version.manifest.replace(/v\d+\.json$/, 'v' + (version.v - 1) + '.json');
      const previous = await optionalFile(path === version.manifest ? '' : path, 'previous line-up', 'NEW');
      if (!previous || !Array.isArray(previous.items)) return () => false;
      const titles = new Set(previous.items.map(item => item.title)), videos = new Set(previous.items.map(videoOf));
      return item => !titles.has(item.title) && !(item.id && videos.has(videoOf(item)));
    }

    async function subtitlesTest() {
      const list = await optionalFile(subtitlesPath(), 'subtitle list', 'CC');
      const videos = (list && list.tapes) || {};
      return item => !!item.id && Object.hasOwn(videos, cableTapeKey(item));
    }

    // For one line-up version: item -> { isNew, subtitled }.
    return async version => {
      const [isNew, isSubtitled] = await Promise.all([newTest(version), subtitlesTest()]);
      return item => ({ isNew: isNew(item), subtitled: isSubtitled(item) });
    };
  }

  // The site's own key for a video, in its subtitle list and its list of offline tapes.
  function cableTapeKey({ id, file }) {
    const dashed = name => name.replace(/\.[^.]+$/, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    if (!file) return id;
    const longest = Math.max(1, Math.min(120, 199 - id.length));
    const whole = dashed(file), name = file.includes('/') ? dashed(file.slice(file.lastIndexOf('/') + 1)) : '';
    if (!name || whole.length <= longest || whole.lastIndexOf(name) < longest) return id + '/' + whole.slice(0, longest);
    const folder = whole.slice(0, Math.max(0, longest - name.length - 1)).replace(/-+$/, '');
    return id + '/' + (folder ? folder + '-' + name : name).slice(0, longest);
  }

  // By the video's lines, highest first; width is the icon's.
  function cableDefinitions() {
    return [
      { name: '8K', fromLines: 4320, width: 380 }, { name: 'UHD', fromLines: 2160, width: 620 },
      { name: 'QHD', fromLines: 1440, width: 640 }, { name: 'FHD', fromLines: 1080, width: 600 },
      { name: 'HD', fromLines: 720, width: 432 }, { name: 'ED', fromLines: 480, width: 400 },
      { name: 'SD', fromLines: 360, width: 400 }, { name: 'LD', fromLines: 0, width: 380 },
    ];
  }

  // Letters in a box like the TV-MA badge's, or on their own.
  function cableBadge(text, { width, fontSize, boxed = false }) {
    const SVG = 'http://www.w3.org/2000/svg';
    const shape = (tag, attributes) => {
      const element = document.createElementNS(SVG, tag);
      for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
      return element;
    };
    const svg = shape('svg', { class: 'delve-cablebox-badge', viewBox: '0 0 ' + width + ' 277', role: 'img', 'aria-label': text });
    const letters = shape('text', {
      x: boxed ? 29 : 0, y: 138.5 + fontSize * 0.36, textLength: boxed ? width - 58 : width, lengthAdjust: 'spacingAndGlyphs',
      'font-family': 'Helvetica, Arial, sans-serif', 'font-weight': 'bold', 'font-size': fontSize, fill: boxed ? '#0b0d14' : 'currentColor',
    });
    letters.textContent = text;
    if (boxed) svg.append(shape('rect', { width, height: 277, rx: 48, fill: 'currentColor' }));
    svg.append(letters);
    return svg;
  }

  // The site's own tape, from its REWIND tag.
  function cableTapeIcon() {
    const SVG = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(SVG, 'svg');
    for (const [name, value] of Object.entries({ class: 'delve-cablebox-badge', viewBox: '1 3 22 18', role: 'img', 'aria-label': 'Recorded off TV' })) svg.setAttribute(name, value);
    const shape = document.createElementNS(SVG, 'path');
    shape.setAttribute('d', 'M1 3v18h22V3zm17 4H6L4.5 5h15zm-8 6.5a2.5 2.5 0 1 1-5 0a2.5 2.5 0 0 1 5 0m9 0a2.5 2.5 0 1 1-5 0a2.5 2.5 0 0 1 5 0');
    shape.setAttribute('fill', 'currentColor');
    svg.append(shape);
    return svg;
  }

  // A program's icons in one box; show() takes schedule.programDetails()'s answer, or null.
  function createCableProgramIcons(className) {
    const element = document.createElement('span');
    element.className = 'delve-cablebox-icons ' + className;
    element.hidden = true;
    const isNew = cableBadge('NEW', { width: 454, fontSize: 208 }), subtitled = cableBadge('CC', { width: 348, fontSize: 268, boxed: true });
    const definitions = cableDefinitions().map(({ name, width }) => ({ name, icon: cableBadge(name, { width, fontSize: 254 }) }));
    const offTv = cableTapeIcon(), mature = cableMatureIcon();
    element.append(isNew, subtitled, ...definitions.map(({ icon }) => icon), offTv, mature);
    function show(details) {
      const shown = details || {};
      isNew.toggleAttribute('hidden', !shown.isNew);   // an svg has no .hidden property
      subtitled.toggleAttribute('hidden', !shown.subtitled);
      definitions.forEach(({ name, icon }) => icon.toggleAttribute('hidden', shown.definition !== name));
      offTv.toggleAttribute('hidden', !shown.offTv);
      mature.toggleAttribute('hidden', !shown.mature);
      element.hidden = !(shown.isNew || shown.subtitled || shown.definition || shown.offTv || shown.mature);
    }
    show(null);
    return { element, show };
  }
  // ---------------------------------------------------------------------------
  // Cable box tape heights: how many lines a program's video file has, from archive.org. Every answer is saved, so a tape is asked about once.
  // 14-cablebox.js returns before this file runs; its schedule calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function createCableTapeHeights(getJSON) {
    const SAVED_AS = 'cableBoxTapeHeights';   // { 'archive id/file name': lines, 0 when archive.org has none }
    const asking = new Map();
    let warned = false;

    function savedHeights() {
      try {
        const saved = GM_getValue(SAVED_AS, null);
        if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return {};
        return Object.fromEntries(Object.entries(saved).filter(([, height]) => Number.isInteger(height) && height >= 0));
      } catch (e) { return {}; }
    }
    let heights = savedHeights();
    function save(tape, height) {
      heights = { ...savedHeights(), ...heights, [tape]: height };   // another tab may have saved some meanwhile
      try { GM_setValue(SAVED_AS, heights); }
      catch (e) { console.warn('[delve] could not save tape heights', e); }
    }

    async function ask(id, file, tape) {
      try {
        const path = file.split('/').map(encodeURIComponent).join('/');
        const { result } = await getJSON('https://archive.org/metadata/' + encodeURIComponent(id) + '/files/' + path);
        if (!result || result.name !== file) throw new Error('no such file');
        const height = Number(result.height);
        save(tape, Number.isInteger(height) && height > 0 ? height : 0);
        return heights[tape];
      } catch (e) {
        if (!warned) console.warn('[delve] archive.org file details not loaded; Cable box picture definition icons unavailable for some programs');
        warned = true;
        return 0;
      }
    }
    // The saved height at once, else a promise of it.
    return item => {
      const file = item.file || item.mp4;
      if (!item.id || !file) return 0;
      const tape = item.id + '/' + file;
      if (Object.hasOwn(heights, tape)) return heights[tape];
      if (!asking.has(tape)) asking.set(tape, ask(item.id, file, tape));
      return asking.get(tape);
    };
  }
  // ---------------------------------------------------------------------------
  // Cable box video controls while watching: pause, skip 15 seconds back or forward (and keep skipping while the key is
  // held), go to the program's start, go to live. A scrub bar shows the program, what has aired (green), what is
  // loaded (lighter) and the play head, with a tab centered under it. It presses the site's own (hidden) controls.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableVideoControls({ hideBanner }) {
    const SHOW_MS = 3000, REFRESH_MS = 250, ICON_MS = 1000;
    const HOLD_DELAY_MS = 500, HOLD_SKIP_MS = 250;
    const EDGE_SECONDS = 1;       // this close to the start counts as there
    const TEXT_LAG_MS = 2000;     // the site's own times trail a skip by about a second
    const SCRUB_CSS = `
.delve-cablebox-scrub {
  --u: var(--cb-u); --row: calc(var(--u) * 6.1); --round: calc(var(--u) * 0.8); --cell: color-mix(in srgb, var(--cb-bar), #000 25%);
  position: fixed; left: calc(var(--cb-left) + var(--cb-text-left)); right: calc(var(--cb-right) + var(--cb-text-left)); bottom: calc(var(--cb-bottom) + var(--u) * 13.7);
  z-index: 2147483646; visibility: visible !important; pointer-events: none;
  color: var(--cb-info-text); font: var(--cb-weight) var(--cb-size-text) / 1 var(--cb-font); white-space: nowrap;
}
/* Any other Cable box screen covers it. */
.delve-cablebox-scrub[hidden], body:has(> [class^="delve-cablebox-"]:not(.delve-cablebox-volume, .delve-cablebox-status, .delve-cablebox-scrub, .delve-cablebox-touch-bar, [hidden])) > .delve-cablebox-scrub { display: none; }
.delve-cablebox-scrub-top { display: flex; align-items: center; justify-content: space-between; gap: calc(var(--u) * 3); height: var(--row); padding: 0 calc(var(--u) * 1.4) 0 calc(var(--u) * 1); background: var(--cell); border-radius: var(--round) var(--round) 0 0; }
.delve-cablebox-scrub-title { min-width: 0; line-height: 1.3; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-scrub-live { flex: none; display: flex; align-items: center; gap: 0.45em; }
.delve-cablebox-scrub-live[hidden] { display: none; }
.delve-cablebox-scrub-light { width: 0.32em; height: 0.32em; background: #ff3030; animation: delve-cablebox-blink 1s steps(1) infinite; }
@keyframes delve-cablebox-blink { 50% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .delve-cablebox-scrub-light { animation: none; } }
.delve-cablebox-scrub-line { display: flex; align-items: center; height: var(--row); background: linear-gradient(var(--cb-info-light), var(--cb-bar)); border-radius: 0 0 var(--round) var(--round); }
.delve-cablebox-scrub-line > span { flex: none; min-width: calc(var(--u) * 16); box-sizing: border-box; padding: 0 calc(var(--u) * 1.5); text-align: center; }
.delve-cablebox-scrub-track { position: relative; flex: 1; height: calc(var(--u) * 4.4); background: color-mix(in srgb, var(--cb-bar), #000 50%); }
.delve-cablebox-scrub-aired { position: absolute; inset: 0 auto 0 0; background: #04602f; }
.delve-cablebox-scrub-loaded { position: absolute; inset: 0 auto; background: rgb(255 255 255 / 0.34); }
.delve-cablebox-scrub-head { position: absolute; top: calc((100% - var(--row)) / 2); height: var(--row); width: 0; }
.delve-cablebox-scrub-head::before { content: ''; position: absolute; inset: 0 auto 0 calc(var(--u) * -0.35); width: calc(var(--u) * 0.7); background: #fff; }
.delve-cablebox-scrub-tab {
  position: absolute; top: 100%; left: 0; transform: translateX(-50%); display: flex; align-items: center; box-sizing: border-box;
  min-width: calc(var(--u) * 26); height: calc(var(--u) * 6.5); padding: 0 calc(var(--u) * 0.9) calc(var(--u) * 0.8) 0;
  background: linear-gradient(var(--cb-bar), var(--cb-info-light)); border-radius: 0 0 var(--round) var(--round);
}
.delve-cablebox-scrub-time { flex: 1; padding: 0 calc(var(--u) * 1.5); text-align: center; }
.delve-cablebox-scrub-state { display: grid; place-items: center; flex: none; width: calc(var(--u) * 10); height: 100%; background: var(--cell); border-radius: 0 0 var(--round) var(--round); }
.delve-cablebox-scrub-state svg { height: calc(var(--u) * 3); fill: #fff; }
`;
    const ICONS = {
      play: 'M6 0l8 5-8 5z', pause: 'M5 0h3.5v10H5zM11.5 0H15v10h-3.5z',
      rewind: 'M10 0v10L2 5zM18 0v10l-8-5z', forward: 'M2 0l8 5-8 5zM10 0l8 5-8 5z',
    };
    const controlButton = className => document.querySelector('.stage-dvr-bar .' + className);
    const siteVideo = () => document.querySelector('.stage-video');
    const siteStatus = name => !!document.querySelector('.stage-player-header .player-live--' + name);
    const siteText = selector => {
      const element = document.querySelector('.stage-player-info ' + selector);
      return element ? element.textContent.trim() : '';
    };
    const isPlayingProgram = () => {
      const info = document.querySelector('.stage-player-info'), video = siteVideo();
      return !!info && !info.classList.contains('stage-player-info--break') && !!video && video.duration > 0;
    };
    const warned = new Set();
    function warnMissing(selector) {
      if (!warned.has(selector)) console.warn('[delve] ' + selector + ' not found; Cable box video controls unavailable');
      warned.add(selector);
    }

    // What the bar shows. A program can start and end partway through its tape, so its place comes from the site's times.
    let program = null;   // { key, start, length }: seconds in the tape
    let live = null;      // { seconds, at }: where live was in the program, and when
    let lastPress = 0;
    const position = () => Math.max(0, Math.min(program.length, siteVideo().currentTime - program.start));
    const livePosition = () => Math.max(position(), Math.min(program.length, live ? live.seconds + (Date.now() - live.at) / 1000 : 0));
    // The loaded stretches of the program, in its own seconds.
    function loadedStretches() {
      const { buffered } = siteVideo(), stretches = [];
      const inProgram = seconds => Math.max(0, Math.min(program.length, seconds - program.start));
      for (let i = 0; i < buffered.length; i++) {
        const from = inProgram(buffered.start(i)), to = inProgram(buffered.end(i));
        if (to > from) stretches.push({ from, to });
      }
      return stretches;
    }
    // False when the site isn't playing a program.
    function readProgram() {
      if (!isPlayingProgram()) return false;
      const video = siteVideo(), key = location.pathname + '|' + video.getAttribute('src') + '|' + siteText('.player-info-title');
      const isNew = !program || program.key !== key;
      const siteTimesSettled = Date.now() - lastPress > TEXT_LAG_MS;
      const elapsed = cableClockSeconds(siteText('.vcr-elapsed')), remaining = cableClockSeconds(siteText('.vcr-remaining'));
      const known = elapsed !== null && remaining !== null;   // the site shows none while paused at the start
      if (isNew || (siteTimesSettled && known)) {
        const start = known ? video.currentTime - elapsed : 0;
        const measured = { key, start: start > 3 ? start : 0, length: known ? elapsed + remaining : video.duration };
        const isSame = !isNew && Math.abs(measured.start - program.start) < 3 && Math.abs(measured.length - program.length) < 3;
        if (!isSame) program = measured;   // the site's whole seconds would make it jitter
      }
      if (isNew) live = null;
      const behind = document.querySelector('.stage-player-header .player-live--behind');
      if (siteStatus('live')) live = { seconds: position(), at: Date.now() };
      else if (behind && siteTimesSettled) {
        const behindSeconds = cableClockSeconds((behind.textContent.match(/\d+(:\d+)+/) || [''])[0]);
        if (behindSeconds !== null) live = { seconds: position() + behindSeconds, at: Date.now() };
      }
      return true;
    }

    let bar = null, parts, hideTimer = 0, refreshTimer = 0, shownPath = '';
    let skipIcon = '', skipIconTimer = 0;
    function ensureBar() {
      if (bar) return;
      const style = document.createElement('style');
      style.textContent = SCRUB_CSS;
      root.appendChild(style);
      const node = (tag, name, ...children) => {
        const element = document.createElement(tag);
        if (name) element.className = 'delve-cablebox-scrub-' + name;
        element.append(...children);
        return element;
      };
      const SVG = 'http://www.w3.org/2000/svg';
      const icon = document.createElementNS(SVG, 'svg');
      icon.setAttribute('viewBox', '0 0 20 10');
      const shape = icon.appendChild(document.createElementNS(SVG, 'path'));
      parts = { title: node('span', 'title'), live: node('span', 'live', node('span', 'light'), 'Live'), length: node('span'), aired: node('div', 'aired'), loaded: node('div'), time: node('span', 'time'), shape };
      parts.head = node('div', 'head', node('div', 'tab', parts.time, node('span', 'state', icon)));
      bar = node('div', '', node('div', 'top', parts.title, parts.live),
        node('div', 'line', node('span', '', '0:00'), node('div', 'track', parts.aired, parts.loaded, parts.head), parts.length));
      bar.className = 'delve-cablebox-scrub';
      bar.hidden = true;
      document.body.appendChild(bar);
    }
    function render() {
      if (location.pathname !== shownPath || !readProgram()) { hide(); return; }
      const percent = seconds => (program.length ? seconds / program.length * 100 : 0) + '%';
      parts.title.textContent = siteText('.player-info-title');
      parts.live.hidden = !siteStatus('live');
      parts.length.textContent = cableDuration(program.length);
      parts.aired.style.width = percent(livePosition());
      parts.loaded.replaceChildren(...loadedStretches().map(({ from, to }) => {
        const band = document.createElement('div');
        band.className = 'delve-cablebox-scrub-loaded';
        band.style.left = percent(from);
        band.style.width = percent(to - from);
        return band;
      }));
      parts.head.style.left = percent(position());
      parts.time.textContent = cableDuration(position());
      parts.shape.setAttribute('d', ICONS[skipIcon || (siteVideo().paused ? 'pause' : 'play')]);
    }
    function hide() {
      release();
      clearTimeout(hideTimer);
      clearInterval(refreshTimer);
      if (bar) bar.hidden = true;
    }
    function hideUnlessPaused() {
      if (siteVideo() && siteVideo().paused) hideTimer = setTimeout(hideUnlessPaused, SHOW_MS);
      else hide();
    }
    function show() {
      ensureBar();
      hideBanner();
      shownPath = location.pathname;
      bar.hidden = false;
      clearTimeout(hideTimer);
      clearInterval(refreshTimer);
      hideTimer = setTimeout(hideUnlessPaused, SHOW_MS);
      refreshTimer = setInterval(render, REFRESH_MS);
      render();
    }
    function showSkipIcon(name) {
      skipIcon = name;
      clearTimeout(skipIconTimer);
      skipIconTimer = setTimeout(() => { skipIcon = ''; if (!bar.hidden) render(); }, ICON_MS);
    }

    function press(className) {
      const button = controlButton(className);
      if (!button) return warnMissing('.' + className);
      lastPress = Date.now();
      button.click();
    }
    const canSkip = { rewind: () => position() > EDGE_SECONDS, forward: () => !siteStatus('live') };
    // False once there is nowhere further to go.
    function skip(direction) {
      const possible = canSkip[direction]();
      if (possible) {
        press(direction === 'rewind' ? 'dvr-rw-btn' : 'dvr-ff-btn');
        showSkipIcon(direction);
      }
      show();
      return possible;
    }
    // The site has no button for the start; its scrub bar goes where it is pressed.
    function goToStart() {
      const siteBar = document.querySelector('.stage-player-info .vcr-bar--scrubable');
      if (!siteBar) return warnMissing('.vcr-bar--scrubable');
      const { left, top, height } = siteBar.getBoundingClientRect();
      lastPress = Date.now();
      ['mousedown', 'mouseup'].forEach(type => siteBar.dispatchEvent(new MouseEvent(type, { bubbles: true, clientX: left, clientY: top + height / 2 })));
      showSkipIcon('rewind');
    }
    function goLive() {
      if (siteStatus('live')) return;
      press('dvr-return-live');
      showSkipIcon('forward');
    }

    let held = null;   // { key, timer, programKey }
    function release() {
      if (held) clearTimeout(held.timer);
      held = null;
    }
    function hold(key, direction) {
      const programKey = program.key;
      const skipAgain = () => {
        if (!readProgram() || program.key !== programKey || !skip(direction)) release();
        else if (held) held.timer = setTimeout(skipAgain, HOLD_SKIP_MS);
      };
      held = { key, timer: setTimeout(skipAgain, HOLD_DELAY_MS) };
    }
    // Letting go, any other key, or leaving the window ends the skipping.
    function watchHeldKey(event) {
      if (held && (event.type === 'keyup' || event.key.toLowerCase() !== held.key)) release();
    }
    window.addEventListener('blur', release);
    document.addEventListener('visibilitychange', release);

    const SKIPS = ['rewind', 'forward'];
    const OTHER_ACTIONS = { pause: () => press('dvr-pause-btn'), start: goToStart, live: goLive };
    // True when the action is one of these.
    function key(action, pressedKey, once) {
      if (!SKIPS.includes(action) && !OTHER_ACTIONS[action]) return false;
      if (!once || !readProgram()) return true;
      if (SKIPS.includes(action)) {
        if (skip(action)) hold(pressedKey.toLowerCase(), action);
      } else {
        OTHER_ACTIONS[action]();
        show();
      }
      return true;
    }
    return { key, watchHeldKey };
  }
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
  // ---------------------------------------------------------------------------
  // Cable box Keybindings (from Cable Box Setup): every action with its primary and secondary key, four at a time. Select waits
  // for the new key, Delete clears one, and a key already in use is refused. It opens over the Main Menu.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableKeybindings({ keys }) {
    const REFRESH_MS = 15000;
    const ROWS = 4;
    const SLOTS = ['Primary', 'Secondary'];
    const MODIFIERS = ['Shift', 'Control', 'Alt', 'AltGraph', 'Meta', 'CapsLock', 'NumLock', 'ScrollLock', 'Dead', 'Process', 'Unidentified'];
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const KEYBINDINGS_CSS = `
.delve-cablebox-keybindings {
  --u: var(--cb-u); --columns: minmax(0, 1fr) 27% 27%;
  position: fixed; inset: var(--cb-top) var(--cb-right) var(--cb-bottom) var(--cb-left); z-index: 2147483645; visibility: visible !important;
  display: grid; grid-template-rows: var(--cb-header-height) 6.5% minmax(0, 1fr) var(--cb-actions-height); background: var(--cb-bar);
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.2 var(--cb-font); text-align: left;
}
.delve-cablebox-keybindings[hidden] { display: none; }
.delve-cablebox-keybindings-panel { display: grid; grid-template-rows: var(--cb-header-rows); min-height: 0; min-width: 0; }
.delve-cablebox-keybindings-bar {
  display: flex; align-items: last baseline; gap: var(--cb-bar-gap); padding: var(--cb-bar-padding);
  background: var(--cb-bar); border-bottom: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-keybindings-name { flex: 1; font-size: var(--cb-size-name); font-weight: bold; line-height: 1; }
.delve-cablebox-keybindings-logo { height: calc(var(--u) * 8); image-rendering: pixelated; }
.delve-cablebox-keybindings-info {
  padding: var(--cb-info-padding); background: linear-gradient(var(--cb-info-dark), var(--cb-info-light));
  color: var(--cb-info-text); line-height: var(--cb-info-line-height); min-height: 0; overflow: hidden;
}
.delve-cablebox-keybindings-action { color: var(--cb-highlight); }
.delve-cablebox-keybindings-head, .delve-cablebox-keybindings-row { display: grid; grid-template-columns: var(--columns); min-width: 0; }
.delve-cablebox-keybindings-head { align-items: center; border-top: var(--cb-divider-width) solid var(--cb-divider); line-height: calc(var(--u) * 4); white-space: nowrap; }
.delve-cablebox-keybindings-head > :first-child, .delve-cablebox-keybindings-row > :first-child { padding-left: var(--cb-text-left); }
.delve-cablebox-keybindings-head > :not(:first-child) { text-align: center; border-left: var(--cb-tick-width) solid; }
.delve-cablebox-keybindings-rows { display: grid; grid-template-rows: repeat(${ROWS}, minmax(0, 1fr)); min-height: 0; }
.delve-cablebox-keybindings-row > span {
  display: flex; align-items: center; min-width: 0; white-space: nowrap; overflow: hidden;
  background: var(--cb-program); border-bottom: var(--cb-line-width) solid var(--cb-line);
}
.delve-cablebox-keybindings-row > .delve-cablebox-keybindings-key { justify-content: center; border-left: var(--cb-line-width) solid var(--cb-line); }
.delve-cablebox-keybindings-row > .delve-cablebox-keybindings-key--on { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
${cableButtonStripCss()}
`;
    const RESET_PATH = 'M12 3.5a8.5 8.5 0 1 1-8.3 10.4l2.9-.7A5.5 5.5 0 1 0 8 8.2l2.6 2.6H2.5V2.7l3.4 3.4A8.5 8.5 0 0 1 12 3.5z';
    const BUTTONS = {
      back: { icon: cableBackPath(), label: 'Go back to the previous screen', press: () => close() },
      nextPage: { icon: 'M2 7.5h20L12 17.5z', label: 'Next page', press: () => rows.turnPage(1) },
      previousPage: { icon: 'M2 16.5h20L12 6.5z', label: 'Previous page', press: () => rows.turnPage(-1) },
      reset: { icon: RESET_PATH, label: 'Reset every key', press: () => { keys.reset(); message = 'Every key is back to its default.'; } },
    };
    const buttonNames = Object.keys(BUTTONS);

    const node = (tag, className, ...content) => {
      const element = document.createElement(tag);
      element.className = className;
      element.append(...content);
      return element;
    };

    let screen = null, parts = null, refreshTimer = 0;
    function ensureScreen() {
      if (screen || !document.body) return screen;
      const style = document.createElement('style');
      style.textContent = KEYBINDINGS_CSS;
      root.appendChild(style);
      parts = {
        clock: node('span', 'delve-cablebox-keybindings-clock'),
        action: node('div', 'delve-cablebox-keybindings-action'),
        text: node('div', 'delve-cablebox-keybindings-text'),
        group: node('span', 'delve-cablebox-keybindings-group'),
        rows: node('div', 'delve-cablebox-keybindings-rows'),
        buttons: node('div', 'delve-cablebox-program-buttons'),
        label: node('div', 'delve-cablebox-program-label'),
        more: node('div', 'delve-cablebox-program-more'),
      };
      const logo = node('img', 'delve-cablebox-keybindings-logo');
      logo.src = LOGO_URL;
      logo.alt = '';
      const bar = node('div', 'delve-cablebox-keybindings-bar', node('span', 'delve-cablebox-keybindings-name', 'Spelunkr'), parts.clock, logo);
      const info = node('div', 'delve-cablebox-keybindings-info', parts.action, parts.text);
      const head = node('div', 'delve-cablebox-keybindings-head', parts.group, ...SLOTS.map(slot => node('span', '', slot)));
      screen = node('div', 'delve-cablebox-keybindings', node('div', 'delve-cablebox-keybindings-panel', bar, info), head, parts.rows,
        node('div', 'delve-cablebox-program-actions', parts.buttons, parts.label, parts.more));
      screen.hidden = true;
      return screen;
    }

    let rows = null, slot = 0, button = 'back', capturing = false, message = '';
    const selectedAction = () => keys.actions[rows.selected()];

    function point(index, slotIndex) {
      rows.select(index);
      slot = slotIndex;
      message = '';
      render();
    }
    function actionRow(action, rowIndex, isHighlighted) {
      const cells = keys.keysOf(action.id).map((key, index) => {
        const isOn = isHighlighted && index === slot;
        const cell = node('span', 'delve-cablebox-keybindings-key' + (isOn ? ' delve-cablebox-keybindings-key--on' : ''),
          isOn && capturing ? 'Press a key' : key ? cableKeyLabel(key) : 'None');
        return cableMouseTarget(cell, { point: () => point(rowIndex, index), highlightsFirst: true });
      });
      return node('div', 'delve-cablebox-keybindings-row', node('span', '', action.name), ...cells);
    }
    function helpText() {
      if (capturing) return [message, message ? 'Press another key, or Esc to cancel.' : 'Press the new key, or Esc to cancel.'].filter(Boolean).join(' ');
      if (message) return message;
      return rows.isInRows() ? 'Press ' + keys.label('select') + ' to change this key, or Delete to clear it.' : '';
    }
    function render() {
      if (!isOpen()) return;
      const inRows = rows.isInRows(), start = rows.pageStart();
      parts.clock.textContent = cableTimeNow();
      parts.action.textContent = inRows ? selectedAction().name + ': ' + SLOTS[slot] : 'Keybindings';
      parts.text.textContent = helpText();
      parts.group.textContent = selectedAction().group;
      parts.rows.replaceChildren(...keys.actions.slice(start, start + ROWS)
        .map((action, offset) => actionRow(action, start + offset, inRows && start + offset === rows.selected())));
      parts.buttons.replaceChildren(...buttonNames.map(name => cableMouseTarget(node('div',
        'delve-cablebox-program-button' + (!inRows && name === button ? ' delve-cablebox-program-button--on' : ''), cablePathIcon(BUTTONS[name].icon)),
        { point: () => { rows.leaveRows(); button = name; render(); } })));
      parts.label.textContent = inRows ? '' : BUTTONS[button].label;
      parts.more.replaceChildren(...(rows.hasMore() ? [cableMoreIcon()] : []));
    }

    function open() {
      if (!ensureScreen()) return;
      document.body.appendChild(screen);   // over the Main Menu
      screen.hidden = false;
      rows = createCablePagedRows({ rowsPerPage: ROWS, count: () => keys.actions.length });
      slot = 0;
      message = '';
      render();
      clearInterval(refreshTimer);
      refreshTimer = setInterval(render, REFRESH_MS);
    }
    function close() {
      clearInterval(refreshTimer);
      capturing = false;
      if (screen) screen.hidden = true;
    }
    const isOpen = () => !!screen && !screen.hidden;
    const isCapturing = () => capturing;

    // The key pressed as the new one.
    function capture(event) {
      if (MODIFIERS.includes(event.key)) return;
      message = '';
      if (event.key === 'Escape') capturing = false;
      else {
        message = keys.assign(selectedAction().id, slot, cablePressedKey(event));
        capturing = !!message;
      }
      render();
    }
    // A key while the page is open.
    function key(name) {
      const isAcross = name === 'ArrowLeft' || name === 'ArrowRight', direction = name === 'ArrowRight' ? 1 : -1;
      if (name === 'Escape') { close(); return; }
      message = '';
      if (name in rows.moves) {
        const wasInRows = rows.isInRows();
        rows.moves[name]();
        if (wasInRows && !rows.isInRows()) button = 'nextPage';
      } else if (isAcross && rows.isInRows()) slot = name === 'ArrowRight' ? 1 : 0;
      else if (isAcross) button = buttonNames[buttonNames.indexOf(button) + direction] || button;
      else if (name === 'Enter' && !rows.isInRows()) BUTTONS[button].press();
      else if (name === 'Enter') capturing = true;
      else if (name === 'Delete' && rows.isInRows()) message = keys.clear(selectedAction().id, slot);
      render();
    }
    return { open, close, isOpen, isCapturing, hasPages: () => rows.hasPages(), capture, key };
  }
  // ---------------------------------------------------------------------------
  // Cable box key list: a box over any screen that lists the keys that work there, as they are set now.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  // Each screen's lines: what a key does, then a key action's id (78) or, for a key that never changes, { always: its label },
  // then the mouse button that does the same (97).
  function cableScreenKeys(menuHasPages) {
    const ESC = { always: 'Esc' }, DIGITS = { always: '0 to 9' };
    const VOLUME = [['Volume up', 'volumeUp'], ['Volume down', 'volumeDown'], ['Mute', 'mute']];
    const QUICK_MENU = ['Quick menu', 'quickMenu'], CLOSE = ['Close', ESC, 'right'];
    const PAGES = [['Previous page', 'previousPage', 'wheel'], ['Next page', 'nextPage', 'wheel']];
    const MENU_PAGES = menuHasPages ? PAGES : [];
    const BUTTONS = [['Previous button', 'left'], ['Next button', 'right'], ['Press the button', 'select', 'left']];
    const GO_BACK = [['Go back', ESC, 'right'], QUICK_MENU, ...VOLUME];
    const guideKeys = [['Previous channel', 'up'], ['Next channel', 'down'], ['Earlier / channel', 'left'], ['Later', 'right'], ...PAGES,
      ['Jump to a channel', DIGITS], ['Watch', 'select', 'left'], ['Information', 'info', 'middle']];
    return {
      watching: { name: 'Watching', lines: [['Channel up', 'channelUp', 'wheel'], ['Channel down', 'channelDown', 'wheel'], ['Type a channel', DIGITS], ['Mini-guide', 'miniGuide'],
        ['Guide', 'guide'], ['Banner', 'banner', 'middle'], ['Close the banner', ESC, 'right'], ['Next favorite', 'nextFavorite'], ['Last channel', 'lastChannel'], ['Pause / play', 'pause'], ['Back 15 seconds', 'rewind'],
        ['Forward 15 seconds', 'forward'], ['Go to start', 'start'], ['Go to live', 'live'], ['Hold level', 'holdLevel'], ['Subtitles', 'subtitles'], ['Send reactions', 'react'], ['Quick menu', 'quickMenu', 'left'], ...VOLUME] },
      guide: { name: 'Guide', lines: [...guideKeys, ['Favorites / all', 'favorites'], CLOSE, QUICK_MENU, ...VOLUME] },
      miniGuide: { name: 'Mini-Guide', lines: [...guideKeys, ['Full guide', 'guide'], CLOSE, QUICK_MENU, ...VOLUME] },
      reactions: { name: 'Reactions', lines: [['Previous reaction', 'left'], ['Next reaction', 'right'], ['Send', 'select', 'left'], CLOSE, QUICK_MENU, ...VOLUME] },
      quickMenu: { name: 'Quick Menu', lines: [...BUTTONS, CLOSE, ...VOLUME] },
      menu: { name: 'Menu', lines: [['Button above', 'up'], ['Button below', 'down'], ...BUTTONS, ...MENU_PAGES, ...GO_BACK] },
      settings: { name: 'Setup', lines: [['Previous setting', 'up'], ['Next setting', 'down'], ['Previous value', 'left', 'left'], ['Next value', 'right', 'left'], ...MENU_PAGES, ...GO_BACK] },
      settingsWithButton: { name: 'Setup', lines: [['Previous setting', 'up'], ['Next setting', 'down'], ['Previous value', 'left', 'left'], ['Next value', 'right', 'left'],
        ['Press the button', 'select', 'left'], ...MENU_PAGES, ...GO_BACK] },
      program: { name: 'Information', lines: [...BUTTONS, ...GO_BACK] },
      marathon: { name: 'Marathon', lines: [['Previous program', 'up'], ['Next program', 'down'], ...BUTTONS.slice(0, 2), ...PAGES, ['Open / press', 'select', 'left'], ['Information', 'info'], ...GO_BACK] },
      series: { name: 'Series Information', lines: [['Previous episode', 'up'], ['Next episode', 'down'], ...PAGES, ['Open the episode', 'select', 'left'], ['Information', 'info'], ...GO_BACK] },
      airtimes: { name: 'Other Airtimes', lines: [['Previous showing', 'up'], ['Next showing', 'down'], ...PAGES, ['Open the showing', 'select', 'left'], ['Information', 'info'], ...GO_BACK] },
      channelList: { name: 'TV Listings By Channel', lines: [['Previous program', 'up'], ['Next program', 'down'], ['Previous channel', 'left', 'left'], ['Next channel', 'right', 'left'],
        ...PAGES, ['Jump to a channel', DIGITS], ['Open the program', 'select', 'left'], ['Information', 'info'], ...GO_BACK] },
      favoritesSetup: { name: 'Favorite Lists Setup', lines: [['Previous channel', 'up'], ['Next channel', 'down'], ['Previous sort', 'left', 'left'], ['Next sort', 'right', 'left'],
        ...PAGES, ['Jump to a channel', DIGITS], ['Add or remove', 'select', 'left'], ...GO_BACK] },
      keybindings: { name: 'Keybindings Page', lines: [['Previous action', 'up'], ['Next action', 'down'], ['Primary / previous', 'left'], ['Secondary / next', 'right'],
        ...PAGES, ['Change / press', 'select', 'left'], ['Clear the key', { always: 'Delete' }], ...GO_BACK] },
      titleSearch: { name: 'Title Search', lines: [['Up / text box', 'up'], ['Down', 'down'], ['Left', 'left'], ['Right / results', 'right'], ...PAGES,
        ['Press / open', 'select', 'left'], ['Information', 'info'], ['Delete a character', { always: 'Backspace' }], ['Go back', ESC, 'right'], QUICK_MENU] },
    };
  }
  function startCableKeyList({ keys, mouseInput, currentScreen, menuHasPages }) {
    const KEY_LIST_CSS = `
.delve-cablebox-key-list {
  --u: var(--cb-u);
  position: fixed; top: var(--cb-center-y); left: var(--cb-center-x); transform: translate(-50%, -50%); z-index: 2147483647; visibility: visible !important;
  box-sizing: border-box; width: min(var(--cb-width) - var(--u) * 6, var(--u) * 126); padding: calc(var(--u) * 2.4) calc(var(--u) * 3);
  color: var(--cb-text); font: var(--cb-weight) calc(var(--u) * 3.2) / 1.2 var(--cb-font); text-align: left;
  background: linear-gradient(var(--cb-info-light), var(--cb-info-dark)); border: calc(var(--u) * 0.5) solid var(--cb-line);
}
.delve-cablebox-key-list[hidden] { display: none; }
.delve-cablebox-key-list-name { font-size: var(--cb-size-text); color: var(--cb-highlight); text-align: center; }
.delve-cablebox-key-list-lines { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); column-gap: calc(var(--u) * 4); margin: calc(var(--u) * 1.6) 0; }
.delve-cablebox-key-list-line {
  display: flex; justify-content: space-between; gap: calc(var(--u) * 1); padding: calc(var(--u) * 0.6) 0; white-space: nowrap;
  border-bottom: calc(var(--u) * 0.15) solid color-mix(in srgb, var(--cb-line), transparent 60%);
}
.delve-cablebox-key-list-keys { display: inline-flex; align-items: center; gap: calc(var(--u) * 0.5); }
.delve-cablebox-key-list-close { font-size: var(--cb-size-hint); text-align: center; }
`;
    const node = (className, ...content) => {
      const element = document.createElement('div');
      element.className = className;
      element.append(...content);
      return element;
    };
    let box = null;
    const isOpen = () => !!box && !box.hidden;
    const labels = key => (key.always ? key.always : keys.keysOf(key).filter(Boolean).map(cableKeyLabel).join(' or '));

    function open() {
      if (!box) {
        const style = document.createElement('style');
        style.textContent = KEY_LIST_CSS;
        root.appendChild(style);
        box = node('delve-cablebox-key-list');
        document.body.appendChild(box);
      }
      const { name, lines } = cableScreenKeys(menuHasPages())[currentScreen()];
      const mouseIcons = button => (button && mouseInput.isOn() ? [cableMouseIcon(button)] : []);
      const shown = lines.filter(([, key, mouseButton]) => labels(key) || mouseIcons(mouseButton).length);
      const list = node('delve-cablebox-key-list-lines', ...shown.map(([does, key, mouseButton]) =>
        node('delve-cablebox-key-list-line', node('', does), node('delve-cablebox-key-list-keys', labels(key), ...mouseIcons(mouseButton)))));
      list.style.gridTemplateRows = 'repeat(' + Math.ceil(shown.length / 2) + ', auto)';
      box.replaceChildren(node('delve-cablebox-key-list-name', name + ' Keys'), list, node('delve-cablebox-key-list-close', node('delve-cablebox-key-list-keys', keys.label('showKeys') + ' or Esc', ...mouseIcons('right')), ' - Close'));
      box.hidden = false;
    }
    function close() {
      if (box) box.hidden = true;
    }
    return { open, close, isOpen };
  }
  // ---------------------------------------------------------------------------
  // Cable box mouse: pointing highlights, a click selects, a right-click goes back, a middle-click opens
  // information (the banner while watching), and the wheel turns pages or changes the channel. The screens mark what can be clicked with cableMouseTarget.
  // With Mouse Input off (the default) none of that happens and the browser's own mouse works: links, selecting text, its right-click menu.
  // Fingers are taken by 98's touch input, whether Mouse Input is on or not.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  // point highlights the element (left out when it has no highlight); press is a menu key or a function.
  // highlightsFirst: a finger's first tap only highlights it.
  function cableMouseTarget(element, { point = null, press = 'Enter', highlightsFirst = false }) {
    element.delveMouse = { point, press, highlightsFirst };
    return element;
  }
  function startCableMouseInput({ keptKey, keepSetting, hideMouseChanged }) {
    const offOrOn = [{ key: false }, { key: true }];
    let isOn = keptKey('cableBoxMouse', offOrOn), hidesMouse = keptKey('cableBoxHideMouse', offOrOn, true);
    return {
      isOn: () => isOn,
      hidesMouse: () => hidesMouse,
      settings: [{
        name: 'Mouse Input', about: 'Control your cable box with the mouse.', choices: ['Off', 'On'],
        get chosen() { return isOn ? 1 : 0; },
        change: index => { isOn = index === 1; keepSetting('cableBoxMouse', isOn); },
      }, {
        name: 'Hide Mouse', about: 'Hide the mouse pointer after 3 seconds without movement.', choices: ['Off', 'On'],
        get chosen() { return hidesMouse ? 1 : 0; },
        change: index => { hidesMouse = index === 1; keepSetting('cableBoxHideMouse', hidesMouse); hideMouseChanged(); },
      }],
    };
  }
  function startCableMouse({ touchBar, mouseInput, sleepTimer, turnSoundOn, waitsForSound, currentScreen, pressKey, openQuickMenu, showBanner, hideBanner, changeChannel, cancelChannelInput, miniGuide, keybindings, titleSearch, turnPage }) {
    // Screens that leave others in view around them: a click outside closes them, except a reminder's notice.
    const BOXES = { keyList: '.delve-cablebox-key-list', quickMenu: '.delve-cablebox-quick', reactions: '.delve-cablebox-react', miniGuide: '.delve-cablebox-mini',
      reminderChoice: '.delve-cablebox-reminder', reminderNotice: '.delve-cablebox-reminder' };
    const HIGHLIGHTED = '[class*="--on"]';
    const NOTCH = 50, NOTCH_GAP_MS = 300, CHANNEL_WAIT_MS = 300;
    const PIXELS_PER_UNIT = [1, 33, 500];   // the wheel counts in pixels, lines or pages

    function targetAt(pressed) {
      const box = BOXES[currentScreen()];
      let element = pressed;
      while (element && !element.delveMouse) element = element.parentElement;
      return element && (!box || element.closest(box)) ? element : null;
    }
    const isHighlighted = element => element.matches(HIGHLIGHTED) || !!element.querySelector(HIGHLIGHTED);

    // Browsers also send mousemove when the page changes under a still mouse.
    let lastX = null, lastY = null;
    function pointAt(event) {
      if (event.clientX === lastX && event.clientY === lastY) return;
      lastX = event.clientX;
      lastY = event.clientY;
      if (miniGuide.isOpen()) miniGuide.keepOpen();
      const isTypingTitle = currentScreen() === 'titleSearch' && titleSearch.isTyping();
      if (isTypingTitle || keybindings.isCapturing()) return;
      const element = targetAt(event.target);
      if (element && element.delveMouse.point && !isHighlighted(element)) element.delveMouse.point();
    }

    function press(pressed, { isTouch = false } = {}) {
      if (!isTouch && waitsForSound()) { turnSoundOn(); return; }
      if (keybindings.isCapturing()) { if (isTouch) goBack(); return; }
      if (isTouch && touchBar.press(pressed)) return;
      cancelChannelInput();
      const screen = currentScreen(), element = targetAt(pressed);
      if (screen === 'watching') { if (!isTouch) openQuickMenu(); }
      else if (element) {
        const { point, press: action, highlightsFirst } = element.delveMouse;
        const onlyHighlights = isTouch && highlightsFirst && !isHighlighted(element);
        if (point) point();
        if (onlyHighlights) return;
        if (typeof action === 'function') action();
        else pressKey(action);
      } else if (BOXES[screen] && screen !== 'reminderNotice' && !pressed.closest(BOXES[screen])) pressKey('Escape');
    }
    // Middle-click: the banner while watching, or the information of a program or channel in the guides.
    function openInfo(event) {
      const screen = currentScreen(), element = targetAt(event.target);
      if (screen === 'watching') { cancelChannelInput(); showBanner(); return; }
      if ((screen !== 'guide' && screen !== 'miniGuide') || !element || !element.delveMouse.point) return;
      cancelChannelInput();
      element.delveMouse.point();
      pressKey('Info');
    }
    function goBack() {
      if (keybindings.isCapturing()) keybindings.capture({ key: 'Escape' });
      else if (currentScreen() !== 'watching') pressKey('Escape');
      else { cancelChannelInput(); hideBanner(); }
    }

    let turned = 0, turnedAt = 0, wasSideways = false, channelChangedAt = 0;
    function turnWheel(event) {
      if (event.ctrlKey || event.altKey || event.metaKey || keybindings.isCapturing()) return;
      const now = Date.now(), isSideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      const distance = (isSideways ? event.deltaX : event.deltaY) * (PIXELS_PER_UNIT[event.deltaMode] || 1);
      if (now - turnedAt > NOTCH_GAP_MS || isSideways !== wasSideways || distance * turned < 0) turned = 0;
      turned += distance;
      turnedAt = now;
      wasSideways = isSideways;
      if (Math.abs(turned) < NOTCH) return;
      const direction = Math.sign(turned);
      turned = 0;
      moveBy(direction, isSideways);
    }
    function moveBy(direction, isSideways) {
      const screen = currentScreen();
      const isGuide = screen === 'guide' || screen === 'miniGuide';
      if (['keyList', 'quickMenu', 'reactions', 'reminderChoice', 'reminderNotice'].includes(screen) || (isSideways && !isGuide)) return;
      if (miniGuide.isOpen()) miniGuide.keepOpen();
      if (screen === 'watching') {
        if (Date.now() - channelChangedAt < CHANNEL_WAIT_MS) return;
        channelChangedAt = Date.now();
        cancelChannelInput();
        changeChannel(-direction);
        return;
      }
      cancelChannelInput();
      if (isSideways) pressKey(direction > 0 ? 'ArrowRight' : 'ArrowLeft');
      else turnPage(direction);
    }

    const touchInput = createCableTouchInput({
      tap: pressed => {
        touchBar.keepShown();
        press(pressed, { isTouch: true });
        turnSoundOn();
        touchBar.refresh();
      },
      swipeSideways: direction => moveBy(direction, true),
    });

    let isWakingClick = false;   // the rest of a click that woke the box is not a press
    function takeEvent(event) {
      if (!event.isTrusted) return;
      const wakes = sleepTimer.takesInput(event);
      if (event.type === 'pointerdown') isWakingClick = wakes;
      if (wakes) return;
      if (touchBar.isOn() && touchInput.take(event, isWakingClick)) {
        event.stopImmediatePropagation();
        return;
      }
      if (event.type === 'mousemove') { if (mouseInput.isOn()) pointAt(event); return; }
      event.stopImmediatePropagation();
      sleepTimer.countAsActivity(event);
      if (!mouseInput.isOn()) { if (event.type === 'click' && !isWakingClick) turnSoundOn(); return; }
      if (event.type === 'contextmenu') event.preventDefault();
      if (event.type === 'mousedown' && event.button <= 2) event.preventDefault();   // no text selection or autoscroll
      if (event.type === 'wheel') turnWheel(event);
      if (isWakingClick) return;
      if (event.type === 'click') turnSoundOn();
      // Not on click: a redraw between press and release would lose it.
      if (event.type === 'mousedown' && event.button === 0) press(event.target);
      if (event.type === 'mousedown' && event.button === 1) openInfo(event);
      if (event.type === 'contextmenu') goBack();
    }
    ['click', 'dblclick', 'auxclick', 'contextmenu', 'mousedown', 'mouseup', 'mousemove', 'pointerdown', 'pointerup', 'touchstart', 'touchend', 'wheel']
      .forEach(type => window.addEventListener(type, takeEvent, true));
    return { goBack };
  }
  // ---------------------------------------------------------------------------
  // Cable box reminders: set from a program's screen, each one either shows a notice or also changes the channel when the
  // program starts. They run only while the Cable box is open. Also Cable Box Setup's Reminder Time and Push Notifications.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  // How many minutes before a program its notice shows.
  function cableReminderTimes() {
    return [0, 1, 5, 10, 15].map(minutes => ({ key: minutes, name: minutes ? minutes + (minutes === 1 ? ' Minute' : ' Minutes') + ' Before' : 'At Start' }));
  }
  function cableDefaultReminderTime() { return 1; }
  function cableValidReminders(saved) {
    if (!Array.isArray(saved)) return [];
    return saved.filter(reminder => reminder && typeof reminder.channel === 'string' && typeof reminder.title === 'string'
      && typeof reminder.autoTune === 'boolean' && [reminder.start, reminder.end, reminder.setAt].every(Number.isFinite))
      .map(({ channel, title, start, end, autoTune, setAt }) => ({ channel, title, start, end, autoTune, setAt }));
  }

  function startCableReminders({ schedule, savedReminders, keptKey, keepSetting, visibleChannels, currentChannelId, isAsleep, beforeNotice, closeScreens, watch, changed }) {
    const TICK_MS = 1000;
    const MINUTE = 60 * 1000;
    const UNKNOWN_LENGTH_MS = 30 * MINUTE;
    const REMINDER_CSS = `
.delve-cablebox-reminder {
  --u: var(--cb-u);
  position: fixed; top: var(--cb-center-y); left: var(--cb-center-x); transform: translate(-50%, -50%); z-index: 2147483647; visibility: visible !important;
  box-sizing: border-box; width: min(var(--cb-width) - var(--u) * 6, var(--u) * 84); padding: calc(var(--u) * 3);
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.25 var(--cb-font); text-align: center; text-wrap: balance;
  background: linear-gradient(var(--cb-info-light), var(--cb-info-dark)); border: calc(var(--u) * 0.5) solid var(--cb-line);
}
.delve-cablebox-reminder[hidden] { display: none; }
.delve-cablebox-reminder-title { color: var(--cb-highlight); }
.delve-cablebox-reminder-buttons { display: grid; grid-template-columns: 1fr 1fr; gap: calc(var(--u) * 2); margin-top: calc(var(--u) * 2.4); }
.delve-cablebox-reminder-button {
  padding: calc(var(--u) * 0.28) 0; background: var(--cb-button); border: calc(var(--u) * 0.5) solid var(--cb-line); border-radius: 999px;
}
.delve-cablebox-reminder-button--on { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
`;
    const minuteOf = ms => Math.floor(ms / MINUTE);
    const isFor = (channelId, title, start) => reminder =>
      reminder.channel === channelId && reminder.title === title && minuteOf(reminder.start) === minuteOf(start);
    const channelOf = reminder => visibleChannels().find(channel => channel.id === reminder.channel);
    const channelText = reminder => cableChannelNumber(channelOf(reminder)) + ' ' + channelOf(reminder).name;

    let reminders = [];   // in the order they were set
    function keepReminders(list) {
      reminders = list;
      keepSetting('cableBoxReminders', reminders);
      changed();
    }
    const find = (channel, program) => reminders.find(isFor(channel.id, program.title, program.start));
    const remove = reminder => keepReminders(reminders.filter(other => other !== reminder));
    function add(channel, program, autoTune) {
      const end = Number.isFinite(program.end) ? program.end : program.start + UNKNOWN_LENGTH_MS;
      const others = reminders.filter(reminder => reminder !== find(channel, program));
      keepReminders([...others, { channel: channel.id, title: program.title, start: program.start, end, autoTune, setAt: Date.now() }]);
    }

    // The box: the choice when a reminder is set, or the notice of a due one.
    let box = null, lineText = null, buttons = [], selected = 0, shownNotice = null;
    const isOpen = () => !!box && !box.hidden;
    const isNotice = () => isOpen() && !!shownNotice;
    const node = (className, ...content) => {
      const element = document.createElement('div');
      element.className = className;
      element.append(...content);
      return element;
    };
    function markSelected() {
      box.querySelectorAll('.delve-cablebox-reminder-button').forEach((button, index) =>
        button.classList.toggle('delve-cablebox-reminder-button--on', index === selected));
    }
    function showBox({ above = '', title, below = '', choices }) {
      if (!box) {
        const style = document.createElement('style');
        style.textContent = REMINDER_CSS;
        root.appendChild(style);
        box = node('delve-cablebox-reminder');
      }
      buttons = choices;
      selected = 0;
      lineText = node('delve-cablebox-reminder-line', below);
      box.replaceChildren(node('', above), node('delve-cablebox-reminder-title', title), lineText,
        node('delve-cablebox-reminder-buttons', ...choices.map(({ label }, index) =>
          cableMouseTarget(node('delve-cablebox-reminder-button', label), { point: () => { selected = index; markSelected(); } }))));
      markSelected();
      box.hidden = false;
      document.body.appendChild(box);   // over the screens already open
    }
    function closeBox() {
      if (box) box.hidden = true;
      shownNotice = null;
    }
    // The program screen's Reminder button: asks which kind, or removes the one already set.
    function toggle(channel, program) {
      const known = find(channel, program);
      if (known) { remove(known); return; }
      shownNotice = null;
      showBox({ above: 'Set a reminder for', title: program.title, choices: [
        { label: 'Remind Me', press: () => add(channel, program, false) },
        { label: 'Auto Tune', press: () => add(channel, program, true) },
      ] });
    }
    function key(name) {
      if (name === 'ArrowLeft' || name === 'ArrowRight') {
        selected = name === 'ArrowRight' ? 1 : 0;
        markSelected();
      } else if (name === 'Enter' || name === 'Escape') {
        const notice = shownNotice, { press } = buttons[selected];
        closeBox();
        if (name === 'Enter') press();
        else if (notice) remove(notice);
        tick();
      }
    }

    const times = cableReminderTimes();
    let minutesBefore = keptKey('cableBoxReminderTime', times, cableDefaultReminderTime());
    // A reminder set later than its notice was due gets the next shorter time.
    function noticeTime({ start, setAt }) {
      const minutes = times.map(time => time.key).filter(before => before <= minutesBefore && start - before * MINUTE > setAt);
      return start - Math.max(0, ...minutes) * MINUTE;
    }
    // Auto Tune goes first; of two for the same minute, the one set last.
    const dueReminders = now => reminders
      .filter(reminder => noticeTime(reminder) <= now && reminder.channel !== currentChannelId() && channelOf(reminder))
      .sort((a, b) => b.autoTune - a.autoTune || minuteOf(a.start) - minuteOf(b.start) || reminders.indexOf(b) - reminders.indexOf(a));
    function startsText(reminder) {
      const minutes = Math.ceil((reminder.start - Date.now()) / MINUTE);
      const when = minutes > 0 ? 'starts in ' + minutes + (minutes === 1 ? ' minute' : ' minutes') : 'is on now';
      return when + ' on ' + channelText(reminder);
    }
    function noticeText(reminder) {
      if (!reminder.autoTune) return startsText(reminder);
      const seconds = Math.max(0, Math.ceil((reminder.start - Date.now()) / 1000));
      return 'Changing to ' + channelText(reminder) + ' in ' + Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
    }
    function goTo(reminder, dropped = [reminder]) {
      const channel = channelOf(reminder);
      keepReminders(reminders.filter(other => !dropped.includes(other)));
      closeBox();
      closeScreens();
      watch(channel);
    }
    function showNotice(reminder) {
      beforeNotice();
      showBox({ title: reminder.title, below: noticeText(reminder), choices: [
        { label: reminder.autoTune ? 'Watch Now' : 'Watch', press: () => goTo(reminder) },
        { label: reminder.autoTune ? 'Cancel' : 'Dismiss', press: () => remove(reminder) },
      ] });
      shownNotice = reminder;
    }
    function tick() {
      if (!reminders.length) return;
      const now = Date.now(), asleep = isAsleep();
      const isWaiting = ({ start, end, channel }) => start > now || (!asleep && end > now && channel !== currentChannelId());
      if (!reminders.every(isWaiting)) keepReminders(reminders.filter(isWaiting));
      if (asleep) return;
      const due = dueReminders(now), next = due[0];
      due.forEach(sendPush);
      if (isNotice() && shownNotice !== next) closeBox();
      if (!next) return;
      if (next.autoTune && next.start <= now) {
        goTo(next, reminders.filter(other => other.autoTune && minuteOf(other.start) === minuteOf(next.start)));
      } else if (isNotice()) lineText.textContent = noticeText(next);
      else if (!isOpen()) showNotice(next);
    }

    // Listings can change: a reminder follows its program to a new time, and goes when the program does.
    function followListings() {
      const now = Date.now();
      const followed = [];
      for (const reminder of reminders) {
        const airing = reminder.start > now ? schedule.upcomingAiring(reminder.channel, reminder.title, reminder.start) : undefined;
        if (airing === null) continue;
        if (airing) {
          if (minuteOf(airing.start) !== minuteOf(reminder.start)) pushed.delete(reminder);
          reminder.start = airing.start;
          if (Number.isFinite(airing.end)) reminder.end = airing.end;
        }
        if (!followed.some(isFor(reminder.channel, reminder.title, reminder.start))) followed.push(reminder);
      }
      if (reminders.length) keepReminders(followed);
      tick();
    }

    // Push notifications need the browser's permission, asked for when the setting is turned on.
    const pushed = new WeakSet();
    const canPush = () => typeof Notification === 'function' && Notification.permission === 'granted';
    let wantsPush = keptKey('cableBoxReminderPush', [{ key: false }, { key: true }]), pushRefused = false;
    function changePush(on) {
      wantsPush = on;
      pushRefused = false;
      keepSetting('cableBoxReminderPush', on);
      if (!on || canPush()) return;
      const asked = typeof Notification === 'function' ? Notification.requestPermission() : Promise.reject(new Error('no notifications'));
      asked.catch(() => {}).then(() => {
        pushRefused = !canPush();
        changed();
      });
    }
    function sendPush(reminder) {
      if (!wantsPush || !canPush() || pushed.has(reminder)) return;
      pushed.add(reminder);
      try {
        const notification = new Notification(reminder.title, { body: startsText(reminder) });
        notification.onclick = () => { window.focus(); notification.close(); };
      } catch (e) { console.warn('[delve] browser notification not shown; Cable box push notifications unavailable', e); }
    }

    const settings = [
      { name: 'Reminder Time', about: 'Choose how long before a program its reminder shows.', choices: times.map(time => time.name),
        get chosen() { return times.findIndex(time => time.key === minutesBefore); },
        change: index => { minutesBefore = times[index].key; keepSetting('cableBoxReminderTime', minutesBefore); } },
      { name: 'Push Notifications', choices: ['Off', 'On'],
        get about() { return pushRefused ? 'Your browser blocks notifications from this site.' : 'Also send reminders as browser notifications.'; },
        get chosen() { return wantsPush && canPush() ? 1 : 0; }, change: index => changePush(index === 1) },
    ];

    const saved = cableValidReminders(savedReminders());
    reminders = saved.filter(reminder => reminder.start > Date.now());   // the box was closed when the others began
    if (reminders.length !== saved.length) keepSetting('cableBoxReminders', reminders);
    schedule.onUpdate(followListings);
    setInterval(tick, TICK_MS);
    return { find, toggle, key, isOpen, isNotice, settings };
  }

  // A bell, on a 24-unit square.
  function cableBellPath() {
    return 'M12 2.2a1.7 1.7 0 0 0-1.7 1.9C7.4 4.9 5.7 7.2 5.7 10v4.9L3.6 17.6V19H20.4V17.6L18.3 14.9V10c0-2.8-1.7-5.1-4.6-5.9A1.7 1.7 0 0 0 12 2.2zM9.3 20.2a2.7 2.7 0 0 0 5.4 0z';
  }
  // The bell on a program with a reminder in the guides.
  function cableBellMark(className) {
    const SVG = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('class', className);
    svg.setAttribute('viewBox', '3 2 18 21');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Reminder set');
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', cableBellPath());
    path.setAttribute('fill', 'currentColor');
    svg.appendChild(path);
    return svg;
  }
  // ---------------------------------------------------------------------------
  // Cable box Last Channel: a key that goes back to the channel on before this one; pressed again, it returns.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function createCableLastChannel({ visibleChannels, currentChannelId }) {
    const LAST_CHANNEL_KEY = 'delve-cablebox-last-channel';   // sessionStorage: kept through a reload, for this tab only
    let lastId = '';
    try { lastId = sessionStorage.getItem(LAST_CHANNEL_KEY) || ''; } catch (e) { /* storage blocked: known until a reload */ }

    // Called just before a channel change.
    function remember() {
      lastId = currentChannelId();
      try { sessionStorage.setItem(LAST_CHANNEL_KEY, lastId); } catch (e) { /* storage blocked */ }
    }
    const channel = () => visibleChannels().find(({ id }) => id === lastId && id !== currentChannelId()) || null;
    return { remember, channel };
  }
  // ---------------------------------------------------------------------------
  // Cable box Comments and Reactions (a page of the Setup menu): the site's own comment pop-ups, drawn as Cable box panels, and its
  // floating reactions in the palette's reaction color, over the full picture. They sit above the banner, mini-guide, scrub bar, quick menu or Send Reactions box; comments stack, newest at the bottom.
  // Turning one on also shows it on the site, if it was hidden there.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableCommentsAndReactions({ keptKey, keepSetting }) {
    const REFRESH_MS = 250;
    const HIDDEN_PARTS_KEY = 'spelunkr-hide-parts', POPUPS_KEY = 'spelunkr-popup-comments';   // the site's
    const PARTS_CSS = `
html.delve-cablebox-comments:not(.delve-cablebox-guide-open, .delve-cablebox-main-open, .delve-cablebox-program-open, .delve-cablebox-airtimes-open, .delve-cablebox-list-open) :is(.stage-video-wrap, .stage-pic) > .popup-comments,
html.delve-cablebox-reactions:not(.delve-cablebox-guide-open, .delve-cablebox-main-open, .delve-cablebox-program-open, .delve-cablebox-airtimes-open, .delve-cablebox-list-open) :is(.stage-video-wrap, .stage-pic) > .reaction-animator {
  visibility: visible !important;
}
html.delve-cablebox .reaction-animator { bottom: var(--cb-bars-height, 0px); }
html.delve-cablebox .reaction-floater { color: var(--cb-reaction); filter: none; }
html.delve-cablebox .popup-comments {
  --u: var(--cb-u);
  display: flex; flex-direction: column; justify-content: flex-end; gap: calc(var(--u) * 1.5);
  box-sizing: border-box; padding: 0 var(--cb-text-left) calc(var(--cb-bars-height, 0px) + var(--u) * 5);
}
html.delve-cablebox .popup-bubble {
  position: static; flex-shrink: 0; box-sizing: border-box; max-width: 42.5%; padding: calc(var(--u) * 1.2) calc(var(--u) * 2.2) calc(var(--u) * 1.4);
  background: linear-gradient(var(--cb-info-light), var(--cb-info-dark)); border: calc(var(--u) * 0.5) solid var(--cb-line); border-radius: 0; box-shadow: none;
  text-align: left; text-shadow: var(--cb-text-shadow); animation: none;
}
html.delve-cablebox .popup-bubble--left { align-self: flex-start; }
html.delve-cablebox .popup-bubble--right { align-self: flex-end; }
html.delve-cablebox .popup-bubble-header { margin: 0; }
html.delve-cablebox :is(.popup-bubble-blip, .popup-bubble-time, .popup-bubble-foot) { display: none; }
html.delve-cablebox :is(.popup-bubble-user, .popup-bubble-text) { color: var(--cb-info-text); font: var(--cb-weight) var(--cb-size-text) / 1.25 var(--cb-font); letter-spacing: normal; }
html.delve-cablebox .popup-bubble-user { color: var(--cb-highlight); }
`;
    const style = document.createElement('style');
    style.textContent = PARTS_CSS;
    root.appendChild(style);

    // The site keeps "comments", "reactions", both or "none", and "off" in the second key when both are hidden.
    function hiddenOnSite() {
      try {
        if (localStorage.getItem(POPUPS_KEY) === 'off') return ['reactions', 'comments'];
        return (localStorage.getItem(HIDDEN_PARTS_KEY) || '').split(',').filter(part => part === 'reactions' || part === 'comments');
      } catch (e) { return []; }
    }
    // The site reads its choice once, when it starts.
    function showFromSiteStart(part) {
      const hidden = hiddenOnSite();
      if (!hidden.includes(part)) return;
      localStorage.setItem(HIDDEN_PARTS_KEY, hidden.filter(other => other !== part).join(',') || 'none');
      localStorage.setItem(POPUPS_KEY, 'on');
    }
    // While it runs: Settings, then the COMMENTS or REACTIONS tick.
    async function pressSiteTick(part) {
      const settingsButton = document.querySelector('#stage-key-cog');
      if (settingsButton && !document.querySelector('#stage-key-cog-panel')) settingsButton.click();
      const tick = settingsButton && await cableElementAppears('#stage-hide-' + part);
      if (tick && tick.getAttribute('aria-checked') === 'false') tick.click();
      if (document.querySelector('#stage-key-cog-panel')) settingsButton.click();
      if (tick) return;
      console.warn('[delve] #stage-hide-' + part + ' not found; Cable box ' + part + ' show after a reload');
      showFromSiteStart(part);
    }
    let lastPress = Promise.resolve();   // one at a time: they share the site's panel

    function liftAboveBars() {
      const wrap = document.querySelector('.popup-comments, .reaction-animator') && document.querySelector('.stage-video-wrap');
      if (!wrap) return;
      root.style.setProperty('--cb-bars-height', cableCoveredHeight(wrap, '.delve-cablebox-banner, .delve-cablebox-mini, .delve-cablebox-scrub, .delve-cablebox-quick, .delve-cablebox-react') + 'px');
    }

    const offOrOn = [{ key: false }, { key: true }];
    const isOn = { comments: keptKey('cableBoxComments', offOrOn), reactions: keptKey('cableBoxReactions', offOrOn) };
    let liftTimer = 0;
    function apply() {
      for (const part in isOn) root.classList.toggle('delve-cablebox-' + part, isOn[part]);
      clearInterval(liftTimer);
      if (isOn.comments || isOn.reactions) liftTimer = setInterval(liftAboveBars, REFRESH_MS);
    }
    apply();
    for (const part in isOn) if (isOn[part]) showFromSiteStart(part);

    const setting = (name, about, part, savedAs) => ({
      name, about, choices: ['Off', 'On'],
      get chosen() { return isOn[part] ? 1 : 0; },
      change: index => {
        isOn[part] = index === 1;
        keepSetting(savedAs, isOn[part]);
        apply();
        if (isOn[part] && hiddenOnSite().includes(part)) lastPress = lastPress.then(() => pressSiteTick(part));
      },
    });
    return {
      settings: [
        setting('Comments', 'Show viewers\' comments over the picture.', 'comments', 'cableBoxComments'),
        setting('Reactions', 'Show viewers\' reactions over the picture.', 'reactions', 'cableBoxReactions'),
      ],
    };
  }
  // The height of whichever of these covers the bottom of the picture.
  function cableCoveredHeight(wrap, bars) {
    const pictureBottom = wrap.getBoundingClientRect().bottom;
    const heights = [...document.querySelectorAll('body > :is(' + bars + ')')]
      .map(bar => bar.getBoundingClientRect()).filter(box => box.height > 0).map(box => pictureBottom - box.top);
    return Math.max(0, ...heights);
  }
  // ---------------------------------------------------------------------------
  // Cable box Audio Setup (a page of the Setup menu): the Audio tweaks switch and its basic settings, shared with the normal site's
  // AUDIO panel. The Hold Level key (H) also shows its status at the top left, like the volume. The sound itself is the work of the audio files, 04 to 13.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableAudioSetup({ keepSetting, onChange, openAdvanced }) {
    const SHOW_MS = 3000;
    const STATUS_CSS = `
.delve-cablebox-status {
  --u: var(--cb-u);
  position: fixed; left: calc(var(--cb-left) + var(--u) * 3); top: calc(var(--cb-top) + var(--u) * 3); z-index: 2147483647;
  visibility: visible !important; pointer-events: none; color: #2f3; font: var(--cb-weight) calc(var(--u) * 5) / 1.2 var(--cb-font); text-align: left;
}
.delve-cablebox-status[hidden], html:is(.delve-cablebox-guide-open, .delve-cablebox-main-open, .delve-cablebox-program-open) .delve-cablebox-status { display: none; }
.delve-cablebox-status-detail { font-size: var(--cb-size-text); }
`;
    const BOOSTS = Array.from({ length: 15 }, (_, step) => 50 + step * 25);   // percent
    cableAudioChanged = onChange;
    changeAudioSettings = change;

    function change(patch) {
      settings = { ...settings, ...patch };
      for (const name in patch) keepSetting(name, patch[name]);
      rememberCustomBands();
      applyAudio();
      refresh();
    }
    const aboutWith = about => about + (settings.audioOn ? '' : ' Needs Audio Tweaks on.');
    const offOrOn = (name, about, savedAs) => ({
      name, choices: ['Off', 'On'],
      get about() { return savedAs === 'audioOn' ? about : aboutWith(about); },
      get chosen() { return settings[savedAs] ? 1 : 0; },
      change: index => change({ [savedAs]: index === 1 }),
    });

    const canHold = () => settings.audioOn && !!audioGraph && audioGraph.leveling && !!audioStreamUrl;
    const holdLevel = {
      name: 'Hold Level', choices: ['Off', 'On'],
      get about() {
        if (levelHold) return 'Held at ' + formatGainDb(levelers.tape.gainDb) + ' until the next program.';
        return 'Keep this program at the level it has now.' + (canHold() ? '' : ' Needs Volume Leveling running.');
      },
      get chosen() { return levelHold ? 1 : 0; },
      change: () => toggleLevelHold(),
    };

    let statusDisplay = null, statusTitle, statusDetail, hideTimer = 0;
    function ensureStatus() {
      if (statusDisplay) return;
      const style = document.createElement('style');
      style.textContent = STATUS_CSS;
      root.appendChild(style);
      const part = className => { const element = document.createElement('div'); element.className = className; return element; };
      statusDisplay = part('delve-cablebox-status');
      statusTitle = part('delve-cablebox-status-title');
      statusDetail = part('delve-cablebox-status-detail');
      statusDisplay.append(statusTitle, statusDetail);
      document.body.appendChild(statusDisplay);
    }
    function pressHoldKey() {
      const possible = !!levelHold || canHold();
      toggleLevelHold();
      showStatus(possible ? 'LEVEL HOLD ' + (levelHold ? 'ON' : 'OFF') : 'LEVEL HOLD',
        !possible ? 'NEEDS VOLUME LEVELING RUNNING' : levelHold ? formatGainDb(levelers.tape.gainDb) : '');
    }
    // Also used by the subtitles.
    function showStatus(title, detail = '') {
      ensureStatus();
      statusTitle.textContent = title;
      statusDetail.textContent = detail;
      statusDisplay.hidden = false;
      clearTimeout(hideTimer);
      hideTimer = setTimeout(() => { statusDisplay.hidden = true; }, SHOW_MS);
    }

    // A boost set in finer steps on the normal site keeps its place in the list.
    const boosts = () => [...new Set([...BOOSTS, settings.boost])].sort((a, b) => a - b);
    const volumeBoost = {
      name: 'Volume Boost',
      get about() { return aboutWith('Make every channel louder or quieter.'); },
      get choices() { return boosts().map(percent => percent + '%'); },
      get chosen() { return boosts().indexOf(settings.boost); },
      change: index => change({ boost: boosts()[index] }),
    };

    // The last bands set by hand stay a choice, Custom, until the page reloads.
    let customBands = null;
    function rememberCustomBands() {
      if (!activePresetName()) customBands = Object.fromEntries(EQ_BANDS.map(([key]) => [key, settings[key]]));
    }
    rememberCustomBands();
    const equalizer = {
      name: 'Equalizer',
      get about() { return aboutWith('Choose the tone of the sound.'); },
      get choices() { return [...EQ_PRESETS.map(([name]) => name), ...(customBands ? ['Custom'] : [])]; },
      get chosen() {
        const preset = EQ_PRESETS.findIndex(([name]) => name === activePresetName());
        return preset === -1 ? EQ_PRESETS.length : preset;
      },
      change: index => change(EQ_PRESETS[index] ? presetValues(EQ_PRESETS[index][1]) : customBands),
    };

    // Swaps the stream once Audio Tweaks is on; called on every change to the page.
    let warned = false;
    function refresh() {
      if (!settings.audioOn || typeof MP4Box !== 'undefined') { ensureAudioStream(); return; }
      if (!warned) console.warn('[delve] MP4Box not found; Cable box Audio Tweaks unavailable');
      warned = true;
    }

    // Browsers hold back sound until a key or click, and the Cable box keeps those from the page.
    function resumeSound() {
      if (audioGraph && audioGraph.context.state === 'suspended') audioGraph.context.resume();
    }
    return {
      refresh,
      resumeSound,
      pressHoldKey,
      showStatus,
      advancedSettings: cableAdvancedAudioSettings({ change, aboutWith }),
      settings: [
        offOrOn('Audio Tweaks', 'Turn the audio settings on this page on or off.', 'audioOn'),
        offOrOn('Volume Leveling', 'Bring quiet and loud channels to the same volume.', 'level'),
        holdLevel,
        offOrOn('Night Mode', 'Soften loud moments, so you can keep the volume low.', 'night'),
        volumeBoost,
        equalizer,
        { name: 'Advanced', about: 'Fine-tune the sound: loudness, tone, stereo and sync.', pressLabel: 'Open', press: openAdvanced },
      ],
    };
  }
  // ---------------------------------------------------------------------------
  // Cable box Advanced Audio (a page opened from Audio Setup): the rest of the Audio tweaks, shared with the normal site.
  // 14-cablebox.js returns before this file runs; 85-cablebox-audio-setup.js calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function cableAdvancedAudioSettings({ change, aboutWith }) {
    // options are [key, name] pairs.
    const choice = (name, about, options, chosenKey, choose) => ({
      name, choices: options.map(([, label]) => label),
      get about() { return aboutWith(about); },
      get chosen() { return options.findIndex(([key]) => key === chosenKey()); },
      change: index => choose(options[index][0]),
    });
    const offOrOn = (name, about, savedAs) =>
      choice(name, about, [[false, 'Off'], [true, 'On']], () => settings[savedAs], isOn => change({ [savedAs]: isOn }));
    const number = (name, about, savedAs, { min, max, step }, label, changed = () => {}) => {
      const values = Array.from({ length: (max - min) / step + 1 }, (_, index) => min + index * step);
      return {
        name, choices: values.map(label), repeats: true,
        get about() { return aboutWith(about); },
        get chosen() { return Math.round((settings[savedAs] - min) / step); },
        change: index => { change({ [savedAs]: values[index] }); changed(); },
      };
    };
    const signed = unit => value => (value > 0 ? '+' : '') + value + unit;

    // Auto shows while it listens, then what it picked.
    const hum = choice('Hum Filter', 'Cut a low, steady buzz. Auto listens for one first.', HUM_CHOICES,
      () => (humDetection ? 'auto' : settings.hum ? String(settings.hum) : 'off'), key => {
        if (key === 'auto') { startHumDetection(); return; }
        humDetection = null;
        change({ hum: key === 'off' ? 0 : Number(key) });
      });
    const mono = choice('Mono', 'Play one side, or both mixed, in both speakers. Auto listens first.', [['off', 'Off'], ['auto', 'Auto'], ...MONO_SOURCES],
      () => (monoDetection ? 'auto' : settings.mono ? settings.monoSource : 'off'), key => {
        if (key === 'auto') { startMonoDetection(); return; }
        monoDetection = null;
        change(key === 'off' ? { mono: false } : { mono: true, monoSource: key });
      });
    return [
      number('Target Loudness', 'Set how loud Volume Leveling makes every channel.', 'levelTarget', LEVEL_RANGE, value => value + ' LUFS'),
      offOrOn('Bumps Match Tape', 'Play bumps as loud as the program.', 'bumpMatch'),
      choice('Hiss Reduction', 'Soften tape hiss, cut it off, or learn and remove it.', HISS_CHOICES, () => settings.hiss, key => change({ hiss: key })),
      hum,
      mono,
      ...EQ_BANDS.map(([key, name]) => number(name.replace('mids', 'Mids'), 'Turn this part of the equalizer up or down.', key, EQ_RANGE, signed(' dB'))),
      number('Stereo Width', 'Spread the sound between the speakers. 100% is as recorded.', 'stereoWidth', STEREO_WIDTH_RANGE, value => value + '%'),
      offOrOn('Pseudo-Stereo', 'Spread a mono tape across both speakers.', 'pseudoStereo'),
      number('Audio Sync', 'Move the sound earlier (-) or later (+) to match the picture.', 'syncMs', SYNC_RANGE, signed(' ms'), () => resyncAudioStream(SYNC_IDLE_MS)),
    ];
  }
  // ---------------------------------------------------------------------------
  // Cable box subtitles: the site's own, drawn like closed captions (white typewriter text on black) over the full picture,
  // above the banner, mini-guide, scrub bar or volume. The Subtitles key (C) and Cable Box Setup turn them on and off.
  // On or off and the size are the site's own settings.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableSubtitles({ showStatus }) {
    const REFRESH_MS = 250;
    const ON_KEY = 'spelunkr-subtitles', SIZE_KEY = 'spelunkr-caption-size';   // the site's
    const SITE_BUTTON = '#stage-key-cc', SITE_PANEL = '#stage-key-cc-panel';
    const SIZES = [['s', 'Small'], ['m', 'Medium'], ['l', 'Large'], ['xl', 'Extra Large']];
    const SUBTITLES_CSS = `
html.delve-cablebox-subtitles:not(.delve-cablebox-guide-open, .delve-cablebox-main-open, .delve-cablebox-program-open, .delve-cablebox-airtimes-open, .delve-cablebox-list-open) :is(.stage-video-wrap, .stage-pic) > .subtitles {
  visibility: visible !important;
}
html.delve-cablebox :is(.stage-video-wrap, .stage-pic) > .subtitles { left: 6%; right: 6%; bottom: calc(var(--cb-subtitles-lift, 0px) + var(--cb-u) * 6) !important; }
html.delve-cablebox :is(.stage-video-wrap, .stage-pic) > .subtitles > .subtitle-line {
  display: inline; padding: 0.08em 0.5em; background: #000; text-shadow: none;
  font: bold calc(var(--cb-u) * var(--cb-subtitles-size)) / 1.3 "Courier New", Courier, monospace !important; letter-spacing: normal;
}
html.delve-cablebox-subtitles .stage-video-wrap[data-subtitles] .popup-bubble { bottom: calc(var(--cb-bars-height, 0px) + var(--cb-u) * 26) !important; }   /* clear of the subtitles */
html[data-delve-subtitles="s"] { --cb-subtitles-size: 3.6; }
html[data-delve-subtitles="m"] { --cb-subtitles-size: 4.6; }
html[data-delve-subtitles="l"] { --cb-subtitles-size: 5.8; }
html[data-delve-subtitles="xl"] { --cb-subtitles-size: 7.2; }
`;
    const style = document.createElement('style');
    style.textContent = SUBTITLES_CSS;
    root.appendChild(style);

    function siteSetting(name) {
      try { return localStorage.getItem(name); } catch (e) { return null; }
    }
    function keepOnSite(name, value) {
      try { localStorage.setItem(name, value); } catch (e) { /* storage blocked: until the reload */ }
    }
    let isOn = siteSetting(ON_KEY) !== 'off';
    let size = SIZES.some(([key]) => key === siteSetting(SIZE_KEY)) ? siteSetting(SIZE_KEY) : 'm';

    // The site reads its setting once, when it starts. If that was off, its CC button, there only for a subtitled program, has to be pressed.
    let offOnSite = !isOn, isPressing = false;
    async function pressSiteButton() {
      const button = document.querySelector(SITE_BUTTON);
      if (!button) return;
      isPressing = true;
      if (!document.querySelector(SITE_PANEL)) button.click();
      const sizeButton = await cableElementAppears(SITE_PANEL + ' [data-size="' + size + '"]');
      if (sizeButton) sizeButton.click();
      else console.warn('[delve] ' + SITE_PANEL + ' not found; Cable box subtitles show after a reload');
      if (document.querySelector(SITE_PANEL)) button.click();
      offOnSite = false;
      isPressing = false;
      if (!isOn) keepOnSite(ON_KEY, 'off');   // turned off meanwhile
    }
    function refresh() {
      if (isOn && offOnSite && !isPressing) pressSiteButton();
    }

    function liftAboveBars() {
      const wrap = document.querySelector('.stage-video-wrap');
      if (wrap && wrap.querySelector('.subtitles')) root.style.setProperty('--cb-subtitles-lift',
        cableCoveredHeight(wrap, '.delve-cablebox-banner, .delve-cablebox-mini, .delve-cablebox-scrub, .delve-cablebox-volume:not(.delve-cablebox-volume--muted)') + 'px');
    }
    let liftTimer = 0;
    function apply() {
      root.classList.toggle('delve-cablebox-subtitles', isOn);
      root.dataset.delveSubtitles = size;
      clearInterval(liftTimer);
      if (isOn) liftTimer = setInterval(liftAboveBars, REFRESH_MS);
      refresh();
    }
    apply();

    function turn(on) {
      isOn = on;
      keepOnSite(ON_KEY, isOn ? 'on' : 'off');
      apply();
    }
    return {
      refresh,
      pressKey: () => {
        turn(!isOn);
        showStatus(isOn ? 'CC ON' : 'CC OFF');
      },
      settings: [{
        name: 'Subtitles', about: 'Show subtitles for programs that have them, and choose their size.',
        choices: ['Off', ...SIZES.map(([, name]) => name)],
        get chosen() { return isOn ? SIZES.findIndex(([key]) => key === size) + 1 : 0; },
        change: index => {
          if (index > 0) {
            size = SIZES[index - 1][0];
            keepOnSite(SIZE_KEY, size);
          }
          turn(index > 0);
        },
      }],
    };
  }
  // ---------------------------------------------------------------------------
  // Cable box archive issues: which tapes' Internet Archive servers are offline, from the site's own list in live.json.
  // It names a tape by the first 8 letters of the SHA-256 of its key.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function createCableArchiveIssues(getJSON, dataBase, changed) {
    const REFRESH_MS = 5 * 60 * 1000;
    const CODE_BYTES = 4;
    let offlineCodes = new Set(), askedAt = 0, warned = false;
    const codeByKey = new Map();   // null while it is worked out

    function warnOnce(reason) {
      if (!warned) console.warn('[delve] ' + reason + '; Cable box archive issues unavailable');
      warned = true;
    }
    function refresh() {
      if (askedAt && Date.now() - askedAt < REFRESH_MS) return;
      askedAt = Date.now();
      getJSON(dataBase + 'live.json').then(live => {
        if (!live || !Array.isArray(live.troubled)) throw new Error('no list');
        offlineCodes = new Set(live.troubled);
        changed();
      }).catch(() => warnOnce('data.spelunkr.tv live.json list of offline tapes not loaded'));
    }
    async function findCode(key) {
      codeByKey.set(key, null);
      try {
        const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(key)));
        codeByKey.set(key, [...hash.slice(0, CODE_BYTES)].map(byte => byte.toString(16).padStart(2, '0')).join(''));
        if (offlineCodes.has(codeByKey.get(key))) changed();
      } catch (e) { warnOnce('SHA-256 not available'); }
    }

    // item is a line-up's program: { id, file }.
    return function isOffline(item) {
      refresh();
      if (!item.id || !offlineCodes.size) return false;
      const key = cableTapeKey(item);
      if (!codeByKey.has(key)) findCode(key);
      return offlineCodes.has(codeByKey.get(key));
    };
  }
  // ---------------------------------------------------------------------------
  // Cable box Startup Channel (a line in Cable Box Setup): the channel /?cablebox opens on, the site's last one unless chosen.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function createCableStartupChannel({ savedSetting, keepSetting, hiddenChannelIds, visibleChannels }) {
    const LAST_CHANNEL = '';
    const saved = savedSetting('cableBoxStartupChannel');
    let chosenId = typeof saved === 'string' ? saved : LAST_CHANNEL;
    return {
      // '' for the last channel, also when the chosen one is hidden.
      id: () => (hiddenChannelIds().includes(chosenId) ? LAST_CHANNEL : chosenId),
      settings: [{
        name: 'Startup Channel', about: 'Choose the channel your cable box opens on.', repeats: true,
        get choices() { return ['Last Channel', ...visibleChannels().map(channel => cableChannelNumber(channel) + ' ' + channel.name)]; },
        get chosen() { return visibleChannels().findIndex(channel => channel.id === chosenId) + 1; },
        change: index => {
          chosenId = index ? visibleChannels()[index - 1].id : LAST_CHANNEL;
          keepSetting('cableBoxStartupChannel', chosenId);
        },
      }],
    };
  }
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
  // ---------------------------------------------------------------------------
  // Cable box Series Titles (a line in Guide Setup, off unless turned on): every screen with programs shows a program's series as its
  // title, and puts the episode's name, season and number before its description: "Yass Queen," S7/Ep20, ...
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  // A title's possible splits, by the ways the site writes them: "Series: Episode", "Series — Episode", "Series - Episode".
  function cableTitleSplits(title) {
    const splitsAt = mark => [...title.matchAll(mark)].map(({ index, 0: { length } }) => ({ series: title.slice(0, index), episode: title.slice(index + length) }));
    const [atDash] = splitsAt(/ \u2014 /g);
    return (atDash ? [atDash] : [...splitsAt(/: /g), ...splitsAt(/ - /g).map(split => ({ ...split, onlyIfShared: true }))]).filter(({ series, episode }) => series && episode);
  }
  // "Episode (Series)" and "Episode (Series, Edition)"; not a year, a part, a print or a cut.
  function cableSeriesInBrackets(title) {
    const [, episode, series, edition] = /^(.+) \(([^(),]+)(?:, ([^()]+))?\)$/.exec(title) || [];
    if (!series || /\d|^Part\b|\b(Print|Cut)$/.test(series)) return null;
    return { series, episode: episode + (edition ? ' (' + edition + ')' : ''), isDated: /\d/.test(edition) };
  }
  // Channels that air a single show whose name their titles leave out.
  function cableChannelSeries(channelId) {
    return { 'happy-trees': 'The Joy of Painting', 'computer-chronicles': 'Computer Chronicles' }[channelId] || '';
  }
  // One line-up's titles -> { title, series, episode, number, episodes }; series is '' for a title that stays whole, episodes are its series' entries.
  function cableSeriesByTitle(items, details, { isRewind, isMovie, channelSeries }) {
    const titles = new Set(items.map(item => item.title).filter(title => typeof title === 'string'));
    const countBySeries = foundSeries => foundSeries.reduce((counts, series) => counts.set(series, (counts.get(series) || 0) + 1), new Map());
    const timesInFront = countBySeries([...titles].flatMap(title => cableTitleSplits(title).map(({ series }) => series)));
    const timesInBrackets = countBySeries([...titles].filter(title => !cableTitleSplits(title).length).map(cableSeriesInBrackets)
      .filter(found => found && !found.isDated).map(({ series }) => series));
    function splitOf(title, siteSeries, looksLikeMovie) {
      if (channelSeries) return { series: channelSeries, episode: title };
      if (siteSeries && title.startsWith(siteSeries + ': ')) return { series: siteSeries, episode: title.slice(siteSeries.length + 2) };
      const splits = cableTitleSplits(title);
      const shared = splits.filter(({ series, episode }) => timesInFront.get(series) > 1 && !/^Part \w+$/.test(episode));
      if (shared.length) return shared[shared.length - 1];   // "Star Trek: Voyager", not "Star Trek"
      const inBrackets = cableSeriesInBrackets(title);
      if (inBrackets && timesInBrackets.get(inBrackets.series) > 1) return inBrackets;
      return (!looksLikeMovie && splits.find(({ onlyIfShared }) => !onlyIfShared)) || { series: '', episode: '' };
    }
    const byTitle = new Map(), bySeries = new Map(), rewindTitles = new Set(items.filter(isRewind).map(item => item.title));
    items.forEach((item, index) => {
      if (!titles.has(item.title)) return;
      const detail = details[index] || {}, known = byTitle.get(item.title);
      if (rewindTitles.has(item.title)) byTitle.set(item.title, { title: item.title, series: '', episode: '', number: '', episodes: [] });
      else if (!known) {
        const { series, episode } = splitOf(item.title, typeof item.show === 'string' ? item.show : '', isMovie(item, detail));
        const episodes = series ? bySeries.get(series) || [] : [];
        const entry = { title: item.title, series, episode, number: cableEpisodeNumber(item, detail, !!series), episodes };
        byTitle.set(item.title, entry);
        if (series) bySeries.set(series, episodes);
        if (series) episodes.push(entry);
      } else if (known.number !== cableEpisodeNumber(item, detail, !!known.series)) known.number = '';   // several episodes share the title
    });
    return byTitle;
  }
  // "S7/Ep20" from the site's details. Some of those are wrong; '' for an air date, a number the tape's file name contradicts, or a dated tape's or film's place in its set.
  function cableEpisodeNumber(item, { season, episode }, hasSeries) {
    const hasSeason = Number.isInteger(season), hasEpisode = Number.isInteger(episode);
    if (hasSeason && season >= 1900) return '';
    const [, fileSeason, fileEpisode] = /(?:^|[^a-z])s(\d+) ?e(\d+)/i.exec(item.file || item.mp4 || '') || [];
    if (fileSeason && ((hasSeason && season !== Number(fileSeason)) || (hasEpisode && episode !== Number(fileEpisode)))) return '';
    const minutes = ((item.outS || item.duration) - (item.inS || 0)) / 60;
    if (!hasSeason && (/\d\)$/.test(item.title) || (!hasSeries && minutes >= 60))) return '';
    return [hasSeason && 'S' + season, hasEpisode && 'Ep' + episode].filter(Boolean).join('/');
  }
  function createCableSeriesTitles({ schedule, isOn }) {
    const quoted = name => (/^["\u201c]/.test(name) ? name + ',' : /[.!?]$/.test(name) ? '"' + name + '"' : '"' + name + ',"');
    // { title, lead }: what to show as the title, and what goes before the description ('' for nothing); `always` also with the setting off.
    function shown(channel, title, onFound, always = false) {
      const found = (always || isOn()) && schedule.programSeries(channel, title, onFound);
      if (!found) return { title, lead: '' };
      return { title: found.series || title, lead: [found.episode && quoted(found.episode), found.number && found.number + ','].filter(Boolean).join(' ') };
    }
    return { shown };
  }
  function cableLeadAndDescription(lead, description) {
    return [lead, description].filter(Boolean).join(' ').replace(/,("?)$/, '$1');
  }
  function cableYearAndDescription(lead, year, description) {
    return cableLeadAndDescription(lead, [year && '(' + year + ')' + (lead ? ',' : ''), description].filter(Boolean).join(' '));
  }
  // ---------------------------------------------------------------------------
  // Cable box Series Information (the table button on the program screen): every episode of a program's series in the channel's
  // line-up, with its number and next airing. The program screen (47) shows it in place of a description.
  // 14-cablebox.js returns before this file runs; its screens call these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function cableSeriesButtonLabel() { return 'View every episode of this series'; }
  function cableSeriesInformationCss() {
    return `
.delve-cablebox-program.delve-cablebox-program--series { grid-template-rows: var(--cb-header-height) minmax(0, 1fr) 6.6%; }
.delve-cablebox-program--series > .delve-cablebox-marathon { grid-template-rows: 13% repeat(${cableScrollingRowCount()}, minmax(0, 1fr)); }
.delve-cablebox-marathon-name > svg { width: var(--cb-list-icon-size); height: var(--cb-list-icon-size); margin-right: var(--cb-list-icon-gap); vertical-align: -0.3em; }
.delve-cablebox-list-row.delve-cablebox-series-row { grid-template-columns: 20% minmax(0, 1fr) auto; }
.delve-cablebox-list-row.delve-cablebox-series-row--plain { grid-template-columns: minmax(0, 1fr) auto; }
.delve-cablebox-series-row--plain > .delve-cablebox-list-title:first-child { padding-left: var(--cb-text-left); }
.delve-cablebox-series-row > .delve-cablebox-series-next { margin-left: calc(var(--u) * -0.5); padding-right: calc(var(--cb-width) * 0.075); white-space: nowrap; }   /* over the seam between the cells */
`;
  }
  // By season and episode; episodes without a number follow in the line-up's order.
  function cableSortedEpisodes(episodes) {
    const position = ({ number }) => {
      const [, season, episode] = /^(?:S(\d+))?\/?(?:Ep(\d+))?$/.exec(number);
      return number ? (Number(season) || 0) * 1e5 + (Number(episode) || 0) : Infinity;
    };
    return episodes.map(entry => ({ entry, at: position(entry) })).sort((a, b) => (a.at === b.at ? 0 : a.at - b.at)).map(({ entry }) => entry);
  }
  function createCableSeriesLineup({ schedule, channel, title, episodes }) {
    const AHEAD_MS = 24 * 3600 * 1000;
    const ROWS = cableScrollingRowCount();
    const listed = cableSortedEpisodes(episodes), hasNumbers = listed.some(({ number }) => number);
    const rows = createCableScrollingRows({ count: () => listed.length, selected: Math.max(0, listed.findIndex(episode => episode.title === title)) });
    function nextAirings() {
      const now = Date.now(), byTitle = new Map();
      for (const program of schedule.programs(channel.id, now, now + AHEAD_MS)) if (!byTitle.has(program.title)) byTitle.set(program.title, program);
      return byTitle;
    }
    // The highlighted episode's next airing, or its title alone when there is none.
    function selectedProgram() {
      const { title: selectedTitle } = listed[rows.selected()];
      return nextAirings().get(selectedTitle) || { title: selectedTitle };
    }
    function draw(onPoint) {
      const cell = (className, text) => {
        const outer = document.createElement('span'), inner = document.createElement('span');
        outer.className = className;
        inner.textContent = text;
        outer.append(inner);
        return outer;
      };
      const airings = nextAirings();
      const head = document.createElement('div');
      head.className = 'delve-cablebox-marathon-head';
      const name = cell('delve-cablebox-marathon-name', 'Series Information');
      name.prepend(cablePathIcon(cableSeriesInfoPath()));
      head.append(name, cell('delve-cablebox-marathon-length', listed.length + (listed.length === 1 ? ' episode' : ' episodes')));
      return [head, ...listed.slice(rows.firstShown(), rows.firstShown() + ROWS).map(({ title: rowTitle, episode, number }, offset) => {
        const airing = airings.get(rowTitle);
        const row = document.createElement('div');
        row.className = 'delve-cablebox-list-row delve-cablebox-series-row' + (hasNumbers ? '' : ' delve-cablebox-series-row--plain');
        row.append(...(hasNumbers ? [cell('delve-cablebox-list-time', number)] : []), cell('delve-cablebox-list-title', episode),
          cell('delve-cablebox-list-title delve-cablebox-series-next', airing ? cableClockTime(new Date(airing.start)) : ''));
        row.classList.toggle('delve-cablebox-list-row--on', rows.firstShown() + offset === rows.selected());
        return cableMouseTarget(row, { point: () => { rows.select(rows.firstShown() + offset); onPoint(); }, highlightsFirst: true });
      })];
    }
    return { ...rows, isSeries: true, isInRows: () => true, draw, selectedProgram };
  }
  // ---------------------------------------------------------------------------
  // Cable box Send Reactions (R while watching): a small box in the lower right with the site's reactions. Select presses the
  // site's own button, so no sign-in is needed. The site has no buttons in its ad breaks: the box doesn't open, or closes.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableSendReactions() {
    const IDLE_MS = 10000, REFRESH_MS = 250;
    const SITE_GAP_MS = 250;   // the site ignores a reaction sooner after the last
    const BARS = '.delve-cablebox-banner, .delve-cablebox-scrub';
    const BOX_CSS = `
.delve-cablebox-react {
  --u: var(--cb-u);
  position: fixed; right: calc(var(--cb-right) + var(--u) * 5); bottom: calc(var(--cb-bottom) + var(--cb-react-lift, 0px) + var(--u) * 5); z-index: 2147483646; visibility: visible !important;
  display: flex; gap: calc(var(--u) * 1.2); padding: calc(var(--u) * 1.8) calc(var(--u) * 2.2);
  background: linear-gradient(var(--cb-info-light), var(--cb-info-dark)); border: calc(var(--u) * 0.5) solid var(--cb-line);
}
.delve-cablebox-react[hidden] { display: none; }
.delve-cablebox-react-button {
  display: flex; align-items: center; justify-content: center; width: calc(var(--u) * 7.2); height: calc(var(--u) * 6.4);
  background: var(--cb-bar); color: var(--cb-text); border-radius: calc(var(--u) * 1);
}
.delve-cablebox-react-button > svg { width: calc(var(--u) * 4.6); height: calc(var(--u) * 4.6); }
.delve-cablebox-react-button--on { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
.delve-cablebox-react--waiting svg { opacity: 0.4; }
`;
    const siteButtons = () => [...document.querySelectorAll('.reaction-btn-inline')];
    const nameOf = button => (button.getAttribute('aria-label') || '').replace(/^React: /, '');
    const mustWait = button => button.getAttribute('aria-disabled') === 'true';
    const node = (className, ...content) => {
      const element = document.createElement('div');
      element.className = className;
      element.append(...content);
      return element;
    };

    let box = null, selectedName = '', idleSince = 0, sentAt = 0, refreshTimer = 0;
    const isOpen = () => !!box && !box.hidden;
    const keepOpen = () => { idleSince = Date.now(); };

    function ensureBox() {
      if (box) return;
      const style = document.createElement('style');
      style.textContent = BOX_CSS;
      root.appendChild(style);
      box = node('delve-cablebox-react');
      document.body.appendChild(box);
    }
    function render() {
      const reactions = siteButtons();
      const selected = reactions.find(button => nameOf(button) === selectedName) || reactions[0];
      selectedName = nameOf(selected);
      box.classList.toggle('delve-cablebox-react--waiting', mustWait(selected));
      box.replaceChildren(...reactions.map(button => {
        const name = nameOf(button);
        const element = node('delve-cablebox-react-button' + (name === selectedName ? ' delve-cablebox-react-button--on' : ''), ...[...button.children].map(icon => icon.cloneNode(true)));
        return cableMouseTarget(element, { point: () => { selectedName = name; keepOpen(); refresh(); } });
      }));
      const picture = document.querySelector('.stage-video-wrap');
      if (picture) root.style.setProperty('--cb-react-lift', cableCoveredHeight(picture, BARS) + 'px');
    }
    function refresh() {
      if (!siteButtons().length || Date.now() - idleSince >= IDLE_MS) close();
      else render();
    }
    function open() {
      if (!siteButtons().length) {
        if (!document.querySelector('.stage-dvr-bar--break')) console.warn('[delve] .reaction-btn-inline not found; Cable box sending reactions unavailable');
        return;
      }
      ensureBox();
      box.hidden = false;
      keepOpen();
      render();
      clearInterval(refreshTimer);
      refreshTimer = setInterval(refresh, REFRESH_MS);
    }
    function close() {
      clearInterval(refreshTimer);
      if (box) box.hidden = true;
    }
    function move(direction) {
      const names = siteButtons().map(nameOf);
      selectedName = names[names.indexOf(selectedName) + direction] || selectedName;
    }
    function send() {
      const button = siteButtons().find(siteButton => nameOf(siteButton) === selectedName);
      if (!button || mustWait(button) || Date.now() - sentAt < SITE_GAP_MS) return;
      button.click();
      sentAt = Date.now();
    }

    // A key while the box is open; true when it was for the box.
    function key(name, once = true) {
      const uses = { Escape: close, ArrowLeft: () => move(-1), ArrowRight: () => move(1), Enter: send };
      keepOpen();
      if (!uses[name]) return false;
      if (once) uses[name]();
      if (isOpen()) refresh();
      return true;
    }
    return { open, close, isOpen, key, toggle: () => (isOpen() ? close() : open()) };
  }
  // ---------------------------------------------------------------------------
  // Cable box site listings: every channel's programs from the site's own scheduling functions, the ones its /schedule grid
  // is drawn with. A helper in the page's world imports the site's script and answers with JSON; 45-cablebox-schedule.js
  // reads the grid itself when this fails. 99-audio-index-preload.js asks the same helper for the tapes to read ahead.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function createCableSiteListings() {
    const HIDE_TVMA_KEY = 'spelunkr-hide-tvma';   // the site's Hide TV-MA Tapes setting
    const ANSWER_WAIT_MS = 15000;

    function addHelper() {
      const script = document.createElement('script');
      script.textContent = '(' + cableSiteListingsHelper.toString() + ')();';
      (document.head || root).appendChild(script);
      script.remove();
    }
    function hidesMatureTapes() {
      try { return localStorage.getItem(HIDE_TVMA_KEY) === '1'; } catch (e) { return false; }   // storage blocked
    }

    // channelId -> [{ title, start, end, shows }] of the programs overlapping [from, to); shows is a marathon's programs
    // [{ title, start }], empty for a single program. Rejects when the site's functions can't be used.
    const read = (from, to) => ask({ from, to }).then(answer => answer.channels);
    // [{ id, file }]: what is on now (or next, during a break) on the channels before and after `channel`, then on the favorites.
    const readNearbyTapes = ({ channel, favorites, hidden }) => ask({ nearChannel: channel, favorites, hidden }).then(answer => answer.tapes);

    function ask(question) {
      return new Promise((resolve, reject) => {
        const id = Math.random();
        const timer = setTimeout(() => finish(() => reject(new Error('no answer'))), ANSWER_WAIT_MS);
        function finish(settle) {
          clearTimeout(timer);
          document.removeEventListener('delve-listings-answer', onAnswer);
          settle();
        }
        function onAnswer(event) {
          const answer = JSON.parse(event.detail);
          if (answer.id !== id) return;
          finish(() => (answer.error ? reject(new Error(answer.error)) : resolve(answer)));
        }
        document.addEventListener('delve-listings-answer', onAnswer);
        const detail = JSON.stringify({ ...question, id, hideTvma: hidesMatureTapes() });
        const isTaken = () => !document.dispatchEvent(new CustomEvent('delve-listings-request', { cancelable: true, detail }));   // the helper cancels each request it takes
        if (isTaken()) return;
        addHelper();
        if (!isTaken()) finish(() => reject(new Error('page script blocked')));
      });
    }
    return { read, readNearbyTapes };
  }

  // Runs in the page as text, so it may use nothing from outside itself.
  function cableSiteListingsHelper() {
    // The site's build shortens the names of its functions, so they are known by what their code says.
    async function findSiteParts() {
      const script = document.querySelector('script[type="module"][src]');
      if (!script) throw new Error('site script not found');
      const exported = Object.values(await import(script.src));
      const findFunction = (...marks) => exported.find(value => typeof value === 'function' && !/class:/.test(value) && marks.every(mark => String(value).includes(mark)));
      const parts = {
        channels: exported.find(value => Array.isArray(value) && value[0] && typeof value[0] === 'object' && 'id' in value[0] && 'playlist' in value[0]),
        loadChannel: findFunction('.playlist?Promise.resolve('),
        gridCells: findFunction('isPast:', '"marathon"', '.versions'),
        cellTitle: findFunction(' Marathon`', '"tape"'),
      };
      const missing = Object.keys(parts).filter(name => !parts[name]);
      if (missing.length) throw new Error('site functions not found: ' + missing.join(', '));
      return parts;
    }

    async function readChannels({ from, to, hideTvma }) {
      const { channels, loadChannel, gridCells, cellTitle } = await findSiteParts();
      const onAir = channels.filter(channel => !channel.comingSoon);
      await Promise.allSettled(onAir.map(channel => loadChannel(channel)));
      const listings = {};
      for (const channel of onAir) {
        if (!channel.playlist) continue;
        const cells = gridCells(channel.playlist, { startMs: from, endMs: to }, Date.now(), { hideTvma });
        listings[channel.id] = cells.map(cell => ({
          title: cellTitle(cell, channel.name), start: cell.startMs, end: cell.endMs,
          shows: cell.kind !== 'marathon' ? [] : cell.entries.map(({ item, startTime }) => ({ title: cellTitle({ kind: 'tape', item }), start: startTime.getTime() })),
        })).filter(({ title, start, end }) => title && start < end);
      }
      if (!Object.values(listings).some(programs => programs.length)) throw new Error('no programs');
      return listings;
    }

    async function readNearbyTapes({ nearChannel, favorites, hidden, hideTvma }) {
      const { channels, loadChannel, gridCells } = await findSiteParts();
      const HOUR_MS = 3600e3, now = Date.now();
      const onAir = channels.filter(({ id, comingSoon }) => !comingSoon && (id === nearChannel || !hidden.includes(id)));
      const place = onAir.findIndex(channel => channel.id === nearChannel);
      const neighbors = place === -1 ? [] : [onAir[(place + 1) % onAir.length], onAir[(place - 1 + onAir.length) % onAir.length]];
      const wanted = [...new Set([...neighbors, ...onAir.filter(channel => favorites.includes(channel.id))])].filter(channel => channel.id !== nearChannel);
      await Promise.allSettled(wanted.map(channel => loadChannel(channel)));
      return wanted.filter(channel => channel.playlist).map(channel => {
        const cells = gridCells(channel.playlist, { startMs: now, endMs: now + HOUR_MS }, now, { hideTvma });
        const program = cells.flatMap(cell => cell.entries).find(({ endTime }) => endTime.getTime() > now);
        return program ? { id: program.item.id, file: program.item.file || program.item.mp4 } : {};
      }).filter(({ id, file }) => id && file);
    }

    document.addEventListener('delve-listings-request', async event => {
      event.preventDefault();
      const request = JSON.parse(event.detail);
      const answer = { id: request.id };
      try {
        if ('nearChannel' in request) answer.tapes = await readNearbyTapes(request);
        else answer.channels = await readChannels(request);
      }
      catch (err) { answer.error = String((err && err.message) || err); }
      document.dispatchEvent(new CustomEvent('delve-listings-answer', { detail: JSON.stringify(answer) }));
    });
  }
  // ---------------------------------------------------------------------------
  // Audio: hiss reduction, between the equalizer and the stereo stage. Light turns the highs down, Strong cuts them off, and
  // Removed learns the steady noise under the sound and subtracts it, in an AudioWorklet that plays about 43 ms late.
  // 02-tv-mode.js and 14-cablebox.js return before this file runs, so nothing here may sit outside a function.
  // ---------------------------------------------------------------------------
  function createHissStage(context) {
    const input = context.createBiquadFilter(), output = context.createGain();
    input.type = 'highshelf'; input.frequency.value = HISS_SHELF_HZ;   // 0 dB (transparent) unless Light is on
    const steepCut = HISS_CUTOFF_Q_DB.map(q => {
      const lowpass = context.createBiquadFilter();
      lowpass.type = 'lowpass'; lowpass.frequency.value = HISS_CUTOFF_HZ; lowpass.Q.value = q;
      return lowpass;
    });
    for (let i = 1; i < steepCut.length; i++) steepCut[i - 1].connect(steepCut[i]);
    steepCut[steepCut.length - 1].connect(output);
    input.connect(output);
    return { input, output, steepCut, remover: null, removerModule: null, removerLevel: 0, choice: 'off' };
  }

  function applyHiss() {
    const { context, hiss } = audioGraph;
    const choice = settings.audioOn ? settings.hiss : 'off';
    if (choice === hiss.choice) return;
    hiss.choice = choice;
    hiss.input.gain.setTargetAtTime(choice === 'light' ? HISS_CUT_DB : 0, context.currentTime, 0.01);
    hiss.input.disconnect();
    if (hiss.remover) {
      hiss.remover.port.postMessage({ stop: true });
      hiss.remover.disconnect();
      hiss.remover = null;
    }
    hiss.input.connect(choice === 'strong' ? hiss.steepCut[0] : hiss.output);
    if (choice === 'removed') connectHissRemover();
  }

  // Until the worklet has loaded, the sound passes unchanged.
  async function connectHissRemover() {
    const { context, hiss } = audioGraph;
    try {
      hiss.removerModule ||= loadHissRemover(context);
      await hiss.removerModule;
      if (hiss.choice !== 'removed' || hiss.remover) return;
      hiss.remover = new AudioWorkletNode(context, 'delve-hiss-remover', { channelCount: 2, channelCountMode: 'explicit', outputChannelCount: [2] });
    } catch (error) {
      hiss.removerModule = null;
      console.warn('[delve] AudioWorklet could not start (' + error.message + '); Hiss reduction: Removed unavailable');
      return;
    }
    hiss.removerLevel = 0;
    hissTick();
    hiss.input.disconnect();
    hiss.input.connect(hiss.remover);
    hiss.remover.connect(hiss.output);
  }

  async function loadHissRemover(context) {
    const url = URL.createObjectURL(new Blob(['(' + hissRemoverWorklet + ')()'], { type: 'text/javascript' }));
    try { await context.audioWorklet.addModule(url); } finally { URL.revokeObjectURL(url); }
  }

  // The noise rises and falls with the player's volume and the boost, so the remover is told both. Bumps teach it nothing.
  function hissTick() {
    const remover = audioGraph && audioGraph.hiss.remover;
    if (!remover) return;
    const level = playingBumpAudio() ? 0 : audioGraph.video.volume * settings.boost / 100;
    if (level === audioGraph.hiss.removerLevel) return;
    audioGraph.hiss.removerLevel = level;
    remover.port.postMessage({ level });
  }

  function forgetLearnedHiss() {
    if (audioGraph && audioGraph.hiss.remover) audioGraph.hiss.remover.port.postMessage({ forget: true });
  }

  // Runs inside the AudioWorklet, from its source text: it can't use anything defined outside it.
  function hissRemoverWorklet() {
    const FFT_SIZE = 2048, HOP = 512, BINS = FFT_SIZE / 2 + 1;
    const POWER_SMOOTHING = 0.9;
    const HOPS_PER_SECOND = sampleRate / HOP;
    const LEARN_HOPS = Math.round(1.5 * HOPS_PER_SECOND);        // heard before anything is subtracted
    const BLOCK_HOPS = Math.round(1.25 * HOPS_PER_SECOND), BLOCKS = 8;   // the noise is each bin's quietest moment in the last 10 s
    const SETTLE_HOPS = Math.round(0.25 * HOPS_PER_SECOND);      // not learning just after a volume change or silence
    const OVERSUBTRACTION = 2.5, LOWEST_GAIN = 0.06;
    const SILENCE_POWER = 1e-9;                                  // mean square below this is no signal, not a quiet tape

    const window = Float64Array.from({ length: FFT_SIZE }, (_, i) => Math.sin(Math.PI * i / FFT_SIZE));   // squared, four overlaps add up to 2
    const cosines = Float64Array.from({ length: FFT_SIZE / 2 }, (_, i) => Math.cos(2 * Math.PI * i / FFT_SIZE));
    const sines = Float64Array.from({ length: FFT_SIZE / 2 }, (_, i) => Math.sin(2 * Math.PI * i / FFT_SIZE));

    function transform(real, imaginary) {
      for (let i = 1, j = 0; i < FFT_SIZE; i++) {
        let bit = FFT_SIZE >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) {
          const swapReal = real[i], swapImaginary = imaginary[i];
          real[i] = real[j]; imaginary[i] = imaginary[j];
          real[j] = swapReal; imaginary[j] = swapImaginary;
        }
      }
      for (let size = 2; size <= FFT_SIZE; size *= 2) {
        const half = size / 2, step = FFT_SIZE / size;
        for (let start = 0; start < FFT_SIZE; start += size) {
          for (let k = 0; k < half; k++) {
            const cosine = cosines[k * step], sine = sines[k * step], low = start + k, high = low + half;
            const oddReal = real[high] * cosine + imaginary[high] * sine, oddImaginary = imaginary[high] * cosine - real[high] * sine;
            real[high] = real[low] - oddReal; imaginary[high] = imaginary[low] - oddImaginary;
            real[low] += oddReal; imaginary[low] += oddImaginary;
          }
        }
      }
    }

    registerProcessor('delve-hiss-remover', class extends AudioWorkletProcessor {
      constructor() {
        super();
        this.recent = [new Float64Array(FFT_SIZE), new Float64Array(FFT_SIZE)];   // rings: the last FFT_SIZE samples in, left and right
        this.pending = [new Float64Array(FFT_SIZE), new Float64Array(FFT_SIZE)];  // rings: overlapping output still being added up
        this.position = 0;
        this.real = new Float64Array(FFT_SIZE); this.imaginary = new Float64Array(FFT_SIZE);
        this.gains = new Float64Array(BINS).fill(1); this.wantedGains = new Float64Array(BINS); this.power = new Float64Array(BINS);
        this.level = 0; this.settling = 0; this.stopped = false;
        this.forget();
        this.port.onmessage = ({ data }) => {
          if (data.stop) this.stopped = true;
          if (data.forget) this.forget();
          if ('level' in data) this.changeLevel(data.level);
        };
      }

      forget() {
        this.smoothed = new Float64Array(BINS);
        this.noise = new Float64Array(BINS);
        this.blocks = [new Float64Array(BINS).fill(Infinity)];
        this.learnedHops = 0; this.hopsInBlock = 0; this.smoothedHops = 0;
      }

      changeLevel(level) {
        if (level) this.level = level;
        this.learning = level > 0;
        this.settling = SETTLE_HOPS;
        this.smoothedHops = 0;
        this.blocks[this.blocks.length - 1].fill(Infinity);   // may hold sound from before the message came
      }

      learn(meanSquare) {
        if (!this.learning || meanSquare < SILENCE_POWER * this.level * this.level) { this.smoothedHops = 0; return; }
        if (this.settling > 0) { this.settling--; return; }
        const { smoothed, power, blocks } = this, block = blocks[blocks.length - 1], scale = 1 / (this.level * this.level);
        const kept = this.smoothedHops ? POWER_SMOOTHING : 0;
        for (let k = 0; k < BINS; k++) smoothed[k] = kept * smoothed[k] + (1 - kept) * power[k] * scale;
        if (++this.smoothedHops < SETTLE_HOPS) return;   // the average is still rough
        this.learnedHops++;
        for (let k = 0; k < BINS; k++) if (smoothed[k] < block[k]) block[k] = smoothed[k];
        if (this.learnedHops >= LEARN_HOPS) {
          for (let k = 0; k < BINS; k++) {
            let quietest = Infinity;
            for (let i = 0; i < blocks.length; i++) if (blocks[i][k] < quietest) quietest = blocks[i][k];
            if (quietest < Infinity) this.noise[k] = quietest;
          }
        }
        if (++this.hopsInBlock < BLOCK_HOPS) return;
        this.hopsInBlock = 0;
        blocks.push(blocks.length < BLOCKS ? new Float64Array(BINS).fill(Infinity) : blocks.shift().fill(Infinity));
      }

      // Left and right travel as the real and imaginary halves of one transform, and share one gain per bin.
      processFrame() {
        const { real, imaginary, recent, pending, position, power, gains, wantedGains, noise } = this;
        let sum = 0;
        for (let i = 0; i < FFT_SIZE; i++) {
          const at = (position + i) % FFT_SIZE, left = recent[0][at], right = recent[1][at];
          sum += left * left + right * right;
          real[i] = left * window[i]; imaginary[i] = right * window[i];
        }
        transform(real, imaginary);
        for (let k = 0; k < BINS; k++) {
          const mirror = (FFT_SIZE - k) % FFT_SIZE;
          power[k] = (real[k] ** 2 + imaginary[k] ** 2 + real[mirror] ** 2 + imaginary[mirror] ** 2) / 2;
        }
        this.learn(sum / FFT_SIZE);
        const noiseScale = OVERSUBTRACTION * this.level * this.level;
        for (let k = 0; k < BINS; k++) wantedGains[k] = Math.max(LOWEST_GAIN, Math.sqrt(Math.max(0, 1 - noiseScale * noise[k] / (power[k] + 1e-20))));
        for (let k = 0; k < BINS; k++) {
          const wanted = (wantedGains[Math.max(0, k - 1)] + wantedGains[k] + wantedGains[Math.min(BINS - 1, k + 1)]) / 3;
          gains[k] += (wanted - gains[k]) * (wanted > gains[k] ? 0.6 : 0.2);   // open fast, close slowly
          real[k] *= gains[k]; imaginary[k] *= -gains[k];   // conjugated, so the same transform goes back to sound
          if (k > 0 && k < BINS - 1) { real[FFT_SIZE - k] *= gains[k]; imaginary[FFT_SIZE - k] *= -gains[k]; }
        }
        transform(real, imaginary);
        for (let i = 0; i < FFT_SIZE; i++) {
          const at = (position + i) % FFT_SIZE, share = window[i] / (2 * FFT_SIZE);
          pending[0][at] += real[i] * share;
          pending[1][at] -= imaginary[i] * share;
        }
      }

      process([input], [output]) {
        const length = output[0].length;
        for (let i = 0; i < length; i++) {
          for (let channel = 0; channel < 2; channel++) {
            output[channel][i] = this.pending[channel][this.position];
            this.pending[channel][this.position] = 0;
            this.recent[channel][this.position] = input[channel] ? input[channel][i] : 0;
          }
          this.position = (this.position + 1) % FFT_SIZE;
          if (this.position % HOP === 0) this.processFrame();
        }
        return !this.stopped;
      }
    });
  }
  // ---------------------------------------------------------------------------
  // Cable box scrolling rows: the highlight in a list with no buttons under it (Series Information, Favorite Lists Setup and
  // Other Airtimes).
  // 14-cablebox.js returns before this file runs; its screens call these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function cableScrollingRowCount() { return 6; }
  function createCableScrollingRows({ count, selected = 0, firstShown = 0 }) {
    const ROWS = cableScrollingRowCount();
    // Scrolls no further than the highlight needs.
    function select(index) {
      selected = Math.max(0, Math.min(count() - 1, index));
      firstShown = Math.max(selected - ROWS + 1, Math.min(firstShown, selected));
    }
    // Another page, with the highlight on the same row.
    function turnPage(direction) {
      const row = selected - firstShown;
      firstShown = Math.max(0, Math.min(firstShown + direction * ROWS, count() - ROWS));
      select(firstShown + row);
    }
    select(selected);
    return {
      moves: {
        ArrowUp: () => select(selected - 1),
        ArrowDown: () => select(selected + 1),
        PageUp: () => select(selected - ROWS),
        PageDown: () => select(selected + ROWS),
      },
      select, turnPage,
      selected: () => selected,
      firstShown: () => firstShown,
      hasMore: () => firstShown + ROWS < count(),
      hasPages: () => count() > ROWS,
    };
  }
  // ---------------------------------------------------------------------------
  // Cable box key line: the few most useful keys at the bottom of a screen, drawn as keycaps. With Mouse Input on, a mouse symbol
  // after a key shows the button that does the same.
  // 14-cablebox.js returns before this file runs; its screens call these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function cableKeyLineCss() {
    return `.delve-cablebox-key-line {
  --u: var(--cb-u);
  display: flex; align-items: center; gap: calc(var(--u) * 2.6); box-sizing: border-box; min-width: 0;
  padding: 0 calc(var(--cb-width) * 0.04) 0 var(--cb-text-left);
  background: linear-gradient(var(--cb-hints-top), var(--cb-hints-bottom)); font-size: var(--cb-size-hint); line-height: 1.2; white-space: nowrap;
}
.delve-cablebox-key-line[hidden] { display: none; }
.delve-cablebox-key-line > .delve-cablebox-more-icon { flex: none; }
.delve-cablebox-key-hint { flex: none; display: inline-flex; align-items: center; gap: calc(var(--cb-u) * 0.4); }
.delve-cablebox-key-hint--all-keys { margin-left: auto; }
.delve-cablebox-keycap {
  box-sizing: border-box; min-width: calc(var(--cb-u) * 3.6); padding: calc(var(--cb-u) * 0.1) calc(var(--cb-u) * 0.7); text-align: center;
  background: var(--cb-info-dark); border: calc(var(--cb-u) * 0.25) solid var(--cb-line); border-radius: calc(var(--cb-u) * 0.6);
}
.delve-cablebox-key-does { margin-left: calc(var(--cb-u) * 0.3); }
.delve-cablebox-mouse-icon { flex: none; width: calc(var(--cb-u) * 2.8); height: calc(var(--cb-u) * 3.6); }
.delve-cablebox-mouse-icon > .delve-cablebox-mouse-body { fill: var(--cb-info-dark); stroke: var(--cb-line); }
.delve-cablebox-mouse-icon > .delve-cablebox-mouse-lit { fill: var(--cb-highlight); }
`;
  }
  // button: 'left', 'middle', 'right' or 'wheel'.
  function cableMouseIcon(button) {
    const SVG = 'http://www.w3.org/2000/svg';
    const LABELS = { left: 'Left-click', middle: 'Middle-click', right: 'Right-click', wheel: 'Mouse wheel' };
    const LIT = {
      left: 'M6.5 1.5V7.5H1.5V7A5.5 5.5 0 0 1 6.5 1.5z',
      middle: 'M5 2.5H9V8.5H5z',
      right: 'M7.5 1.5V7.5H12.5V7A5.5 5.5 0 0 0 7.5 1.5z',
      wheel: 'M7 2L10.2 6H3.8zM7 12L3.8 8H10.2z',
    };
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('class', 'delve-cablebox-mouse-icon');
    svg.setAttribute('viewBox', '0 0 14 18');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', LABELS[button]);
    const path = (className, shape) => {
      const element = document.createElementNS(SVG, 'path');
      element.setAttribute('class', className);
      element.setAttribute('d', shape);
      return element;
    };
    svg.append(path('delve-cablebox-mouse-body', 'M7 1A6 6 0 0 1 13 7V11A6 6 0 0 1 1 11V7A6 6 0 0 1 7 1z'), path('delve-cablebox-mouse-lit', LIT[button]));
    return svg;
  }
  function createCableKeyLines({ keys, mouseInput, openKeyList }) {
    const style = document.createElement('style');
    style.textContent = cableKeyLineCss();
    document.documentElement.appendChild(style);

    const node = (className, ...content) => {
      const element = document.createElement('span');
      element.className = className;
      element.append(...content);
      return element;
    };
    // hint: [what it does, its keys, the mouse button that does the same]. A key is an action's id or, when it never changes, { always: its label }.
    function drawHint([does, hintKeys, mouseButton]) {
      const labels = hintKeys.map(key => key.always || keys.label(key));
      const mouseIcons = mouseButton && mouseInput.isOn() ? [cableMouseIcon(mouseButton)] : [];
      const hasKeys = labels.length > 0 && labels.every(Boolean);
      if (!hasKeys && !mouseIcons.length) return [];
      return [node('delve-cablebox-key-hint', ...(hasKeys ? labels.map(label => node('delve-cablebox-keycap', label)) : []), ...mouseIcons, node('delve-cablebox-key-does', does))];
    }
    // escape: what Esc does; turnPage: goes to the next page, for the arrow shown when there are more rows.
    function draw(line, { hints, escape = 'Back', hasPages = false, hasMore = false, turnPage, showsAllKeys = true }) {
      const shown = [...hints, ...(hasPages ? [['Page', [], 'wheel']] : []), [escape, [{ always: 'Esc' }], 'right']].flatMap(drawHint);
      const allKeys = showsAllKeys ? drawHint(['All Keys', ['showKeys']]) : [];
      allKeys.forEach(hint => {
        hint.classList.add('delve-cablebox-key-hint--all-keys');
        cableMouseTarget(hint, { press: openKeyList });
      });
      line.replaceChildren(...shown, ...allKeys, ...(hasMore ? [cableMouseTarget(cableMoreIcon(), { press: turnPage })] : []));
    }
    // The guides' keys. hintIfRoom is left out where the line is too narrow for it.
    function drawGuideKeys(line, { hintIfRoom, hasPages }) {
      const hints = [['Move', ['up', 'left', 'down', 'right']], ['Watch', ['select'], 'left'], ['Information', ['info'], 'middle']];
      const drawHints = shown => draw(line, { hints: shown, escape: 'Close', hasPages });
      drawHints([...hints, hintIfRoom]);
      const rightOf = element => element.getBoundingClientRect().right;
      const roomRight = rightOf(line) - parseFloat(getComputedStyle(line).paddingRight);
      const isTooWide = rightOf(line.lastElementChild) > roomRight + 1;
      if (isTooWide) drawHints(hints);
    }
    return { draw, drawGuideKeys, drawHint };
  }
  // ---------------------------------------------------------------------------
  // Cable box touch: on a device used by finger, a bar of five buttons that change with the screen, in place of the key line;
  // taps, where the first on a program only highlights it; and a sideways swipe in the guide. In portrait the bar is a row at
  // the bottom; in landscape a column at the right, which goes away while watching until the picture is tapped.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function cableTouchCss() {
    const TOUCH = 'html.delve-cablebox.delve-cablebox-touch';
    return `
.delve-cablebox-touch-bar { display: none; z-index: 2147483646; }
${TOUCH} { --cb-window-height: 100dvh; -webkit-text-size-adjust: 100%; }
${TOUCH}, ${TOUCH} * { touch-action: pinch-zoom; -webkit-touch-callout: none; -webkit-user-select: none; user-select: none; }
${TOUCH} .delve-cablebox-touch-bar {
  position: fixed; right: 0; bottom: 0; visibility: visible !important; box-sizing: border-box; display: grid; gap: 6px; padding: 6px;
  background: linear-gradient(var(--cb-hints-top), var(--cb-hints-bottom)); color: var(--cb-text); font: var(--cb-weight) 13px / 1.1 var(--cb-font); text-align: center;
}
.delve-cablebox-touch-button {
  display: flex; align-items: center; justify-content: center; min-width: 0; background: var(--cb-button);
  border: 1px solid var(--cb-line); border-radius: 10px;
}
.delve-cablebox-touch-button--none { visibility: hidden; }
@media (orientation: portrait) {
  ${TOUCH} { --cb-touch-bar-size: calc(60px + env(safe-area-inset-bottom, 0px)); --cb-room-height: calc(var(--cb-window-height) - var(--cb-touch-bar-size)); }
  ${TOUCH} .delve-cablebox-touch-bar { left: 0; height: var(--cb-touch-bar-size); padding-bottom: calc(6px + env(safe-area-inset-bottom, 0px)); grid-template-columns: repeat(5, minmax(0, 1fr)); }
}
@media (orientation: landscape) {
  ${TOUCH} { --cb-touch-bar-size: calc(72px + env(safe-area-inset-right, 0px)); }
  ${TOUCH}:not(.delve-cablebox-touch-over-picture) { --cb-room-width: calc(100vw - var(--cb-touch-bar-size)); }
  ${TOUCH} .delve-cablebox-touch-bar { top: 0; width: var(--cb-touch-bar-size); padding-right: calc(6px + env(safe-area-inset-right, 0px)); grid-template-rows: repeat(5, minmax(0, 1fr)); }
  ${TOUCH}.delve-cablebox-touch-away .delve-cablebox-touch-bar { display: none; }
  ${TOUCH}.delve-cablebox-touch-over-picture:not(.delve-cablebox-touch-away) :is(.delve-cablebox-banner, .delve-cablebox-quick) { right: max(var(--cb-right), var(--cb-touch-bar-size)); }
  ${TOUCH}.delve-cablebox-touch-over-picture:not(.delve-cablebox-touch-away) .delve-cablebox-volume--muted { right: calc(max(var(--cb-right), var(--cb-touch-bar-size)) + var(--cb-u) * 3); }
}
/* The bar stands in for the key line, and its page buttons for the arrow under a list. */
${TOUCH} :is(.delve-cablebox-key-line, .delve-cablebox-search-more, .delve-cablebox-list-foot, .delve-cablebox-banner-keys) { display: none; }
${TOUCH} .delve-cablebox-banner-body { padding-bottom: calc(var(--cb-u) * 2); }
${TOUCH} .delve-cablebox-guide-box { grid-template-rows: var(--cb-header-height) 5.7% 1fr; }
${TOUCH} .delve-cablebox-main { grid-template-rows: var(--cb-header-height) 1fr; }
${TOUCH} .delve-cablebox-search { grid-template-rows: 19.35% 17.65% 6.5% minmax(0, 1fr); }
${TOUCH} :is(.delve-cablebox-list, .delve-cablebox-favorites, .delve-cablebox-airtimes) { grid-template-rows: var(--cb-header-height) 6.5% minmax(0, 1fr); }
${TOUCH} .delve-cablebox-program.delve-cablebox-program--series { grid-template-rows: var(--cb-header-height) minmax(0, 1fr); }
/* Room for a finger; in portrait there is height to spare. */
${TOUCH} .delve-cablebox-main-setting > span:not(:first-child) { padding: 0 calc(var(--cb-u) * 2.5); }
@media (orientation: portrait) {
  ${TOUCH} .delve-cablebox-main-button { padding-block: calc(var(--cb-u) * 3.4); }
  ${TOUCH} .delve-cablebox-main-more { padding-block: calc(var(--cb-u) * 3); }
  ${TOUCH} :is(.delve-cablebox-program-button, .delve-cablebox-quick-button) { width: calc(var(--cb-u) * 15); height: calc(var(--cb-u) * 14.5); }
  ${TOUCH} .delve-cablebox-quick { grid-template-rows: calc(var(--cb-u) * 6.9) calc(var(--cb-u) * 31.5); }
  ${TOUCH} .delve-cablebox-search { --search-columns: 3% 52% 1fr; }
}
`;
  }
  function cableUsedByFinger() {
    return window.matchMedia('(hover: none) and (pointer: coarse)');
  }
  function startCableTouchBar({ currentScreen, isOverPicture, hasPages, actions }) {
    const REFRESH_MS = 250, SHOWN_MS = 5000;
    const LABELS = { back: 'Back', menu: 'Menu', guide: 'Guide', info: 'Info', channelDown: 'Ch \u2212', channelUp: 'Ch +', previousPage: 'Page \u25b2', nextPage: 'Page \u25bc' };
    const PAGES = ['previousPage', 'nextPage'];
    const LIST = ['back', 'menu', 'info', ...PAGES], MENU = ['back', 'menu', 'guide', ...PAGES];
    const SCREENS = {
      watching: ['menu', 'guide', 'info', 'channelDown', 'channelUp'],
      guide: LIST, channelList: LIST, titleSearch: LIST, airtimes: LIST, series: LIST, marathon: LIST,
      menu: MENU, settings: MENU, settingsWithButton: MENU, favoritesSetup: MENU, keybindings: MENU, program: MENU,
    };
    const PLACES = 5;
    const usedByFinger = cableUsedByFinger();
    let bar = null, drawn = '', shownUntil = Date.now() + SHOWN_MS;

    const isOn = () => usedByFinger.matches;
    const keepShown = () => { shownUntil = Date.now() + SHOWN_MS; };
    function buttonNames() {
      const names = SCREENS[currentScreen()] || ['back'];
      const shown = hasPages() ? names : names.filter(name => !PAGES.includes(name));
      return Array.from({ length: PLACES }, (_, place) => shown[place] || '');
    }
    function ensureBar() {
      if (bar || !document.body) return bar;
      const style = document.createElement('style');
      style.textContent = cableTouchCss();
      root.appendChild(style);
      bar = document.createElement('div');
      bar.className = 'delve-cablebox-touch-bar';
      document.body.appendChild(bar);
      return bar;
    }
    function drawButton(name) {
      const button = document.createElement('div');
      button.className = 'delve-cablebox-touch-button' + (name ? '' : ' delve-cablebox-touch-button--none');
      button.textContent = LABELS[name] || '';
      button.dataset.action = name;
      return button;
    }
    function refresh() {
      if (!ensureBar()) return;
      root.classList.toggle('delve-cablebox-touch', isOn());
      root.classList.toggle('delve-cablebox-touch-over-picture', isOverPicture());
      root.classList.toggle('delve-cablebox-touch-away', currentScreen() === 'watching' && Date.now() > shownUntil);
      const names = buttonNames();
      if (names.join() === drawn) return;
      drawn = names.join();
      bar.replaceChildren(...names.map(drawButton));
    }
    // True when the tap was on the bar.
    function press(pressed) {
      if (!bar || !bar.contains(pressed)) return false;
      const button = pressed.closest('.delve-cablebox-touch-button');
      const action = button && actions[button.dataset.action];
      if (action) action();
      return true;
    }
    refresh();
    setInterval(refresh, REFRESH_MS);
    return { isOn, keepShown, refresh, press };
  }
  // Taps come from touchend: iPhones send no mouse events for elements without a click listener of their own.
  function createCableTouchInput({ tap, swipeSideways }) {
    const TAP_PX = 12, SWIPE_PX = 50;
    let start = null;
    // True when the event is used up. A tap that woke the box does nothing more.
    function take(event, isWaking) {
      if (event.type === 'contextmenu') {   // a long press
        event.preventDefault();
        return true;
      }
      if (event.type === 'touchstart') {
        start = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
        return true;
      }
      if (event.type !== 'touchend') return false;
      event.preventDefault();   // no mouse events after it
      if (!start || isWaking) return true;
      const { clientX, clientY } = event.changedTouches[0];
      const across = clientX - start.x, down = clientY - start.y;
      start = null;
      if (Math.hypot(across, down) <= TAP_PX) tap(document.elementFromPoint(clientX, clientY) || event.target);   // the touched element may have been redrawn
      else if (Math.abs(across) >= SWIPE_PX && Math.abs(across) > Math.abs(down) * 1.5) swipeSideways(across < 0 ? 1 : -1);
      return true;
    }
    return { take };
  }
  // ---------------------------------------------------------------------------
  // Audio: reading ahead. While a tape plays with enough loaded, the indexes of the tapes on the channels before and after it
  // and on the favorite channels are read, one at a time, so a change to one of them starts sooner.
  // 02-tv-mode.js and 14-cablebox.js return before this file runs, so nothing here may sit outside a function.
  // ---------------------------------------------------------------------------
  function startIndexPreload() {
    const CHECK_MS = 2000;
    if (!indexPreload.timer) indexPreload.timer = setInterval(preloadNextIndex, CHECK_MS);
  }
  function stopIndexPreload() {
    const request = indexPreload.request;
    indexPreload.request = null;
    if (request && request.abort) request.abort();
  }

  function preloadNextIndex() {
    const RETRY_MS = 60 * 1000;
    if (!audioStreamUrl) return;
    updateTapesToPreload();
    if (isAudioStreamBusy() || indexPreload.request) return;
    const failedLately = url => Date.now() - (indexPreload.failedAt.get(url) || 0) < RETRY_MS;
    const isRead = url => !!(tapeIndexes.get(archiveFileKey(url)) || {}).isComplete;
    const next = indexPreload.urls.find(url => !isRead(url) && !failedLately(url));
    if (next) preloadIndex(next);
  }

  // Asked again when the channel or the favorites change, and every minute, as programs end.
  function updateTapesToPreload() {
    const ASK_AGAIN_MS = 60 * 1000;
    let channel = location.pathname.split('/')[1];
    try { channel = channel || localStorage.getItem('spelunkr-last-channel') || ''; } catch (e) { /* storage blocked: favorites only */ }
    const wanted = { channel, favorites: siteFavorites(), hidden: settings.hideChannelsOn ? settings.hiddenChannels : [] };
    const askedFor = JSON.stringify(wanted), isNew = askedFor !== indexPreload.askedFor;
    if (!isNew && Date.now() - indexPreload.askedAt < ASK_AGAIN_MS) return;
    Object.assign(indexPreload, { askedFor, askedAt: Date.now() }, isNew ? { urls: [] } : {});
    createCableSiteListings().readNearbyTapes(wanted).then(tapes => {
      if (askedFor !== indexPreload.askedFor) return;
      indexPreload.urls = tapes.map(({ id, file }) => 'https://archive.org/download/' + id + '/' + encodeURIComponent(file));
    }).catch(err => {
      if (askedFor === indexPreload.askedFor) indexPreload.urls = [];
      if (!indexPreload.warned) console.warn('[delve] site schedule functions not usable (' + err.message + '); Audio tweaks can\'t load nearby and favorite channels ahead');
      indexPreload.warned = true;
    }).finally(dropUnwantedIndexes);
  }
  function dropUnwantedIndexes() {
    const keptKeys = [audioStreamUrl, ...indexPreload.urls].map(archiveFileKey);
    [...tapeIndexes.keys()].filter(key => !keptKeys.includes(key)).forEach(key => tapeIndexes.delete(key));
  }

  function preloadIndex(url) {
    const FIRST_PIECE_BYTES = 64 * 1024, TIMEOUT_MS = 5 * 60 * 1000;
    const key = archiveFileKey(url), index = tapeIndexes.get(key) || newTapeIndex();
    tapeIndexes.set(key, index);
    const { start, end } = nextIndexRange(index, FIRST_PIECE_BYTES);
    const giveUp = () => {
      if (indexPreload.request !== request) return;
      indexPreload.request = null;
      indexPreload.failedAt.set(url, Date.now());
      tapeIndexes.delete(key);
    };
    const request = GM_xmlhttpRequest({
      method: 'GET', url, headers: { Range: 'bytes=' + start + '-' + end }, responseType: 'arraybuffer', timeout: TIMEOUT_MS,
      onload: response => {
        if (indexPreload.request !== request) return;
        const fileSize = sizeOfRangedFile(response), data = response.response;
        if (!fileSize || !data || !data.byteLength) { giveUp(); return; }
        data.fileStart = start;
        addIndexPiece(index, data, fileSize);
        const isLost = !index.end && index.nextOffset === start + data.byteLength;   // the piece doesn't say where the index is
        if (isLost) { giveUp(); return; }
        indexPreload.request = null;
        if (!index.isComplete) preloadIndex(url);
      },
      onerror: giveUp, ontimeout: giveUp,
    });
    indexPreload.request = request;
  }

  // ---------------------------------------------------------------------------
  // Cable box Banner Time and Mini-Guide Time (Cable Box Setup): how long the channel banner and the mini-guide stay up.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function cableScreenTimes(secondsChoices) {
    return [...secondsChoices.map(seconds => ({ key: seconds, name: seconds + ' Seconds' })), { key: 'untilClosed', name: 'Until Closed' }];
  }
  function cableBannerTimes() { return cableScreenTimes([3, 5, 10, 15]); }
  function cableDefaultBannerTime() { return 5; }
  function cableMiniGuideTimes() { return cableScreenTimes([5, 10, 15, 30]); }
  function cableDefaultMiniGuideTime() { return 10; }

  function createCableScreenTimes({ keptKey, keepSetting }) {
    const bannerTimes = cableBannerTimes(), miniGuideTimes = cableMiniGuideTimes();
    let bannerTime = keptKey('cableBoxBannerTime', bannerTimes, cableDefaultBannerTime());
    let miniGuideTime = keptKey('cableBoxMiniGuideTime', miniGuideTimes, cableDefaultMiniGuideTime());
    const inMs = time => (time === 'untilClosed' ? Infinity : time * 1000);
    return {
      bannerMs: () => inMs(bannerTime),
      miniGuideMs: () => inMs(miniGuideTime),
      settings: [
        { name: 'Banner Time', about: 'Choose how long the channel banner stays up.', choices: bannerTimes.map(time => time.name),
          get chosen() { return bannerTimes.findIndex(time => time.key === bannerTime); },
          change: index => { bannerTime = bannerTimes[index].key; keepSetting('cableBoxBannerTime', bannerTime); } },
        { name: 'Mini-Guide Time', about: 'Choose how long the mini-guide stays open.', choices: miniGuideTimes.map(time => time.name),
          get chosen() { return miniGuideTimes.findIndex(time => time.key === miniGuideTime); },
          change: index => { miniGuideTime = miniGuideTimes[index].key; keepSetting('cableBoxMiniGuideTime', miniGuideTime); } },
      ],
    };
  }
})();
