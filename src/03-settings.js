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
    scrollDownVideoSize: 'default',   // the watch page's small video while scrolled down, a scrollDownVideoSizes() key
    palette: 'site',     // color palette, PALETTES
    skin: 'classic',     // look of the elements, SKINS
    mode: 'auto',        // light or dark variant of the palette, MODES
    favOnly: false,      // show only favorite channels
    hiddenChannels: [],  // channel ids hidden from the guide
    showHidden: false,   // the Hidden button: hidden channels are shown, dimmed
    sort: 'dial',        // 'dial' | 'name' | 'viewers' | 'favorites'
    volume: 0.5,         // remembered between page loads
    muted: true,         // remembered between page loads
    cableBoxBannerPosition: 'bottom',   // a cableBannerPositions() key
    cableBoxBannerTime: 3,   // seconds, a cableBannerTimes() key
    cableBoxChannelEntry: 'autoTune',   // a cableChannelEntries() key
    cableBoxMiniGuideTime: 10,   // seconds, a cableMiniGuideTimes() key
    cableBoxPalette: 'topaz-blue',   // the Cable box's guide colors, a cableBoxPalettes() key
    cableBoxAspect: 'auto',   // the Cable box's screen shape, a cableBoxAspects() key
    cableBoxGridCellHeight: 'double',   // the Cable box guide's rows, a cableCellHeights() key
    cableBoxMiniGuideCellHeight: 'double',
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
    cableBoxGamepad: false,   // so does a gamepad
    cableBoxMuted: false,
    cableBoxHideMouse: true,   // the Cable box hides a still mouse pointer
    tvModeShowMouse: false,   // the site's TV mode shows a moving mouse pointer
    cableBoxStartupChannel: '',   // the channel id the Cable box opens on, '' for the last one
    cableBoxFavoriteLists: [],   // the Cable box's own favorite lists, see cableValidFavoriteLists()
    cableBoxActiveFavoriteList: '',   // one's id, '' for the site's list
    cableBoxSavedSearches: [],   // the Cable box's saved searches, newest first, see cableValidSavedSearches()
    cableBoxScreenSaver: true,
    cableBoxScreenSaverTime: 3,   // minutes, a cableScreenSaverTimes() key
    cableBoxMessageIndicator: true,   // an envelope for a new Cable box message
    cableBoxReadMessage: '',   // the Delve version whose message was read last
    cableBoxChannelSort: 'number',   // the Cable box guide's order, a cableChannelSorts() key
    // Feature switches in the Delve menu; all off by default but showAired
    programInfo: false,   // click-for-info card and IMDb / Archive links
    favoritesOn: false,   // stars and Favorites button
    hideChannelsOn: false,   // hide button on every channel and the Hidden button
    sortOn: false,        // Sort drop-down
    theater: false,       // THEATER button on the player
    clock24: false,       // times shown as 13:00 instead of 1:00 PM
    watcherTotal: false,  // the guide's total watcher count, in full, in the nav bar
    showBreaks: false,    // the breaks between programs in the guide
    showAired: true,      // a program that already ended keeps its cell's text in the guide
    showPlayHead: false,  // a line at the current time in the guide
    guideTitlesOnly: false,   // the guide's programs without tags, year and length
    seriesTitles: false,  // programs shown by their series, with the episode before the description
    groupMarathons: 'on', // how the guide draws a marathon, a groupMarathonsChoices() key
    guideTimeWindow: '3:00',   // hours the guide shows at once, a guideTimeWindowChoices() key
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
    levelAutoHold: false, // leveling keeps its gain during scenes quiet for the tape
    bumpMatch: false,     // leveling brings bumps to the tape's loudness instead of the page's 10.5 dB gap
    stereoWidth: 100,     // percent, STEREO_WIDTH_RANGE: 0 mono, 100 as recorded
    pseudoStereo: false,  // a mono tape spread across both speakers
    musicOverlay: true,   // the site's music over silent films; off plays the tape's own sound
    projectorHum: true,   // the site's projector sound on silent film channels
    preloadFavorites: false,   // the favorite channels' tape indexes are read ahead for the stream swap
    hum: 0,               // Hz of the mains hum cut (HUM_FREQUENCIES), 0 off, or 'auto'
    bassBoost: 0,         // percent, BASS_BOOST_RANGE: 0 off
    digitalCompression: 'off',   // DIGITAL_COMPRESSIONS
    soundEffect: 'off',   // SOUND_EFFECTS
    reverb: 'off',        // REVERB_CHOICES
    reverbAmount: 50,     // percent, REVERB_AMOUNT_RANGE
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
    playbackLocked: false,   // pause, rewind, fast forward and scrubbing do nothing, also in the Cable box
    stayInWatch: false,      // refreshing in Watch opens Watch again, not Chat
    searchOn: false,         // the Search button on the bar over the guide
    programList: false,      // a list button on every channel in the guide
    maxReactions: 'normal',   // how many reactions float at once, a maxReactionsChoices() key, also in the Cable box
    tapesOn: false,       // tape stack: Check out tape on program cards, a TAPES tab, and a TAPES channel
  };
  const MENU_PAGES = [['layout', 'Layout'], ['theme', 'Theme'], ['guide', 'Guide'], ['player', 'Player'], ['about', 'About']];
  const FEATURES = [   // key, name, menu page, what it does
    ['programInfo', 'Program information', 'guide', 'IMDb and Internet Archive links on program cards.'],
    ['favoritesOn', 'Favorites', 'guide', 'Star channels, and show only the starred ones.'],
    ['hideChannelsOn', 'Hide channels', 'guide', 'Take channels out of the guide and skip them when flipping.'],
    ['sortOn', 'Sort', 'guide', 'Choose the order of the channels.'],
    ['searchOn', 'Search', 'guide', 'Find channels, and series, people, programs and movies of the next 14 days.'],
    ['clock24', '24-hour clock', 'guide', 'Show 19:00 instead of 7:00 PM.'],
    ['watcherTotal', 'Watcher count', 'guide', 'Move the total to the top bar and show it in full.'],
    ['showBreaks', 'Show breaks', 'guide', 'Mark the breaks between programs.'],
    ['showAired', 'Show previously aired program', 'guide', 'Off leaves its cell empty.'],
    ['showPlayHead', 'Show play head', 'guide', 'Mark the current time with a red line.'],
    ['guideTitlesOnly', 'Titles only', 'guide', 'Hide the tags, year and length of programs in the guide.'],
    ['seriesTitles', 'Series titles', 'guide', 'Show a program by its series, with the episode before the description.'],
    ['tapesOn', 'Tape stack', 'guide', 'Check out programs and play them as your own channel.'],
    ['programList', 'Program list', 'guide', "See every program in a channel's line-up."],
    ['theater', 'Theater mode', 'player', 'Fill the window with the video, on black.'],
    ['pictureOn', 'Picture tweaks', 'player', 'Adjust brightness, color, zoom and crop.'],
    ['audioOn', 'Audio tweaks', 'player', 'Boost and level the volume, and clean up the sound.'],
    ['preloadFavorites', 'Preload favorites', 'player', 'Favorite channels start faster. Needs Audio tweaks on.'],
    ['watermarkOn', 'Watermark', 'player', "Put the channel's logo in a corner of the picture."],
    ['crtOn', 'Tube', 'player', 'Make the video look like an old CRT TV.'],
    ['volumePopup', 'Volume slider', 'player', 'Hover the mute button in the guide for a slider.'],
    ['autoSpelunkOn', 'Auto spelunk', 'player', 'Jump to a random channel on a timer.'],
    ['playbackLocked', 'Lock playback controls', 'player', 'Block pause, rewind and fast forward.'],
    ['stayInWatch', 'Stay in Watch on refresh', 'player', 'Refreshing the page in Watch no longer opens Chat.'],
  ];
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
  const MONO_SOURCES = [['auto', 'Auto'], ['left', 'Left'], ['mix', 'Mix'], ['right', 'Right']];
  const HISS_CHOICES = [['off', 'Off'], ['light', 'Light'], ['strong', 'Strong'], ['removed', 'Removed']];
  const HUM_FREQUENCIES = [50, 60];
  const DIGITAL_COMPRESSIONS = [['off', 'Off'], ['mp3', 'MP3'], ['web', 'Web video'], ['dialup', 'Dial-up']];
  const SOUND_EFFECTS = [['off', 'Off'], ['fm', 'FM'], ['am', 'AM'], ['small', 'Small speaker']];
  const REVERB_CHOICES = [['off', 'Off'], ['room', 'Room'], ['theater', 'Theater'], ['hall', 'Hall']];
  const REVERB_AMOUNT_RANGE = { min: 0, max: 100, step: 5 };
  const BASS_BOOST_RANGE = { min: 0, max: 100, step: 5 };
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
        if (scrollDownVideoSizes().some(({ key }) => key === parsed.scrollDownVideoSize)) out.scrollDownVideoSize = parsed.scrollDownVideoSize;
        if (parsed.palette === 'gruvbox') parsed.palette = 'driftwood';   // Driftwood was first called Gruvbox
        if (PALETTES.some(([key]) => key === parsed.palette)) out.palette = parsed.palette;
        else if (parsed.tealOn === true) out.palette = 'teal';   // 'tealOn' was the first form of the Teal palette
        if (SKINS.some(([key]) => key === parsed.skin)) out.skin = parsed.skin;
        if (MODES.some(([key]) => key === parsed.mode)) out.mode = parsed.mode;
        if (Array.isArray(parsed.favorites)) {   // Delve's own list, before favorites moved to the site's list
          addSiteFavorites(parsed.favorites.filter(x => typeof x === 'string'));
          resave = true;
        }
        if (typeof parsed.favOnly === 'boolean') out.favOnly = parsed.favOnly;
        if (cableBoxPalettes().some(palette => palette.key === parsed.cableBoxPalette)) out.cableBoxPalette = parsed.cableBoxPalette;
        if (cableBoxAspects().some(aspect => aspect.key === parsed.cableBoxAspect)) out.cableBoxAspect = parsed.cableBoxAspect;
        for (const name of ['cableBoxGridCellHeight', 'cableBoxMiniGuideCellHeight']) {
          const height = name in parsed ? parsed[name] : parsed.cableBoxCellHeight;   // one setting for both until 1.0.26
          if (cableCellHeights().some(({ key }) => key === height)) out[name] = height;
        }
        if ('cableBoxCellHeight' in parsed) resave = true;
        if (typeof parsed.cableBoxGroupMarathons === 'boolean') out.cableBoxGroupMarathons = parsed.cableBoxGroupMarathons;
        if (typeof parsed.cableBoxShowBreaks === 'boolean') out.cableBoxShowBreaks = parsed.cableBoxShowBreaks;
        if (typeof parsed.cableBoxSeriesTitles === 'boolean') out.cableBoxSeriesTitles = parsed.cableBoxSeriesTitles;
        if (cableChannelSorts().some(sort => sort.key === parsed.cableBoxChannelSort)) out.cableBoxChannelSort = parsed.cableBoxChannelSort;
        out.cableBoxReminders = cableValidReminders(parsed.cableBoxReminders);
        if (cableReminderTimes().some(time => time.key === parsed.cableBoxReminderTime)) out.cableBoxReminderTime = parsed.cableBoxReminderTime;
        if (cableBannerPositions().some(({ key }) => key === parsed.cableBoxBannerPosition)) out.cableBoxBannerPosition = parsed.cableBoxBannerPosition;
        if (cableChannelEntries().some(({ key }) => key === parsed.cableBoxChannelEntry)) out.cableBoxChannelEntry = parsed.cableBoxChannelEntry;
        if (cableBannerTimes().some(time => time.key === parsed.cableBoxBannerTime)) out.cableBoxBannerTime = parsed.cableBoxBannerTime;
        if (cableMiniGuideTimes().some(time => time.key === parsed.cableBoxMiniGuideTime)) out.cableBoxMiniGuideTime = parsed.cableBoxMiniGuideTime;
        if (typeof parsed.cableBoxReminderPush === 'boolean') out.cableBoxReminderPush = parsed.cableBoxReminderPush;
        if (typeof parsed.cableBoxComments === 'boolean') out.cableBoxComments = parsed.cableBoxComments;
        if (typeof parsed.cableBoxReactions === 'boolean') out.cableBoxReactions = parsed.cableBoxReactions;
        if (typeof parsed.cableBoxMouse === 'boolean') out.cableBoxMouse = parsed.cableBoxMouse;
        if (typeof parsed.cableBoxGamepad === 'boolean') out.cableBoxGamepad = parsed.cableBoxGamepad;
        if (typeof parsed.cableBoxMuted === 'boolean') out.cableBoxMuted = parsed.cableBoxMuted;
        if (typeof parsed.cableBoxHideMouse === 'boolean') out.cableBoxHideMouse = parsed.cableBoxHideMouse;
        if (typeof parsed.tvModeShowMouse === 'boolean') out.tvModeShowMouse = parsed.tvModeShowMouse;
        if (typeof parsed.cableBoxStartupChannel === 'string') out.cableBoxStartupChannel = parsed.cableBoxStartupChannel;
        out.cableBoxFavoriteLists = cableValidFavoriteLists(parsed.cableBoxFavoriteLists);
        if (out.cableBoxFavoriteLists.some(list => list.id === parsed.cableBoxActiveFavoriteList)) out.cableBoxActiveFavoriteList = parsed.cableBoxActiveFavoriteList;
        out.cableBoxSavedSearches = cableValidSavedSearches(parsed.cableBoxSavedSearches);
        if (typeof parsed.cableBoxScreenSaver === 'boolean') out.cableBoxScreenSaver = parsed.cableBoxScreenSaver;
        if (cableScreenSaverTimes().some(({ key }) => key === parsed.cableBoxScreenSaverTime)) out.cableBoxScreenSaverTime = parsed.cableBoxScreenSaverTime;
        if (typeof parsed.cableBoxMessageIndicator === 'boolean') out.cableBoxMessageIndicator = parsed.cableBoxMessageIndicator;
        if (cableIsVersion(parsed.cableBoxReadMessage)) out.cableBoxReadMessage = parsed.cableBoxReadMessage;
        out.cableBoxKeys = cableChangedKeys(parsed.cableBoxKeys);
        if (Array.isArray(parsed.hiddenChannels)) out.hiddenChannels = parsed.hiddenChannels.filter(x => typeof x === 'string');
        if (groupMarathonsChoices().some(({ key }) => key === parsed.groupMarathons)) out.groupMarathons = parsed.groupMarathons;
        if (guideTimeWindowChoices().some(({ key }) => key === parsed.guideTimeWindow)) out.guideTimeWindow = parsed.guideTimeWindow;
        if (maxReactionsChoices().some(({ key }) => key === parsed.maxReactions)) out.maxReactions = parsed.maxReactions;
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
        if (typeof parsed.levelAutoHold === 'boolean') out.levelAutoHold = parsed.levelAutoHold;
        if (typeof parsed.bumpMatch === 'boolean') out.bumpMatch = parsed.bumpMatch;
        if (parsed.hum === 'auto' || HUM_FREQUENCIES.includes(parsed.hum)) out.hum = parsed.hum;
        if (DIGITAL_COMPRESSIONS.some(([key]) => key === parsed.digitalCompression)) out.digitalCompression = parsed.digitalCompression;
        if (SOUND_EFFECTS.some(([key]) => key === parsed.soundEffect)) out.soundEffect = parsed.soundEffect;
        if (REVERB_CHOICES.some(([key]) => key === parsed.reverb)) out.reverb = parsed.reverb;
        if (Number.isInteger(parsed.reverbAmount) && parsed.reverbAmount >= REVERB_AMOUNT_RANGE.min && parsed.reverbAmount <= REVERB_AMOUNT_RANGE.max) out.reverbAmount = parsed.reverbAmount;
        if (Number.isInteger(parsed.bassBoost) && parsed.bassBoost >= BASS_BOOST_RANGE.min && parsed.bassBoost <= BASS_BOOST_RANGE.max) out.bassBoost = parsed.bassBoost;
        if (Number.isInteger(parsed.stereoWidth) && parsed.stereoWidth >= STEREO_WIDTH_RANGE.min && parsed.stereoWidth <= STEREO_WIDTH_RANGE.max) out.stereoWidth = parsed.stereoWidth;
        if (typeof parsed.pseudoStereo === 'boolean') out.pseudoStereo = parsed.pseudoStereo;
        if (typeof parsed.musicOverlay === 'boolean') out.musicOverlay = parsed.musicOverlay;
        if (typeof parsed.projectorHum === 'boolean') out.projectorHum = parsed.projectorHum;
        if (typeof parsed.preloadFavorites === 'boolean') out.preloadFavorites = parsed.preloadFavorites;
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
    try { GM_setValue(STORAGE_KEY, Object.assign({}, s, choicesKeptInTvMode)); }
    catch (e) { console.warn('[delve] could not save settings', e); }
  }

  const choicesKeptInTvMode = {};   // filled by turnOffForTvMode()
  let settings = load();
  let applyPlaybackLock = () => {};   // set by startPlaybackLock()
  let applyMaxReactions = () => {};   // set in 62-start.js
  let applyScrollDownVideo = () => {};   // set in 62-start.js
  // The first change is saved at once; changes close together (a slider being moved) are saved once they stop.
  const SAVE_GAP_MS = 300;
  let saveTimer = 0, savedAt = -Infinity;
  function saveNow() {
    clearTimeout(saveTimer);
    saveTimer = 0;
    savedAt = performance.now();
    save(settings);
  }
  function saveSoon() {
    if (!saveTimer && performance.now() - savedAt >= SAVE_GAP_MS) { saveNow(); return; }
    clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, SAVE_GAP_MS);
  }
  window.addEventListener('pagehide', () => { if (saveTimer) saveNow(); });

  const PICTURE_KEYS = ['pictureOn', 'pictureCrop', 'pictureCropFit', ...PICTURE_SLIDERS.map(([key]) => key)];
  const AUDIO_KEYS = ['audioOn', 'boost', 'syncMs', 'night', 'hiss', 'level', 'levelTarget', 'levelAutoHold', 'bumpMatch', 'hum', 'bassBoost', 'digitalCompression', 'soundEffect', 'reverb', 'reverbAmount', 'stereoWidth', 'pseudoStereo', 'mono', 'monoSource', 'musicOverlay', 'projectorHum', 'preloadFavorites', ...EQ_BANDS.map(([key]) => key)];
  const WATERMARK_KEYS = ['watermarkOn', 'watermarkShow', 'watermarkCorner', 'watermarkLogo', ...WATERMARK_SLIDERS.map(([key]) => key)];
  // What is drawn anew when one of these settings changes, in this order. The watermark also follows the picture's place.
  const APPLIED_SETTINGS = [
    [['layout', 'splitSide'], () => applyLayout()],
    [PICTURE_KEYS, () => applyPicture()],
    [AUDIO_KEYS, () => applyAudio()],
    [[...WATERMARK_KEYS, ...PICTURE_KEYS, 'crtOn'], () => applyWatermark()],
    [Object.keys(DEFAULTS).filter(key => key.startsWith('crt')), () => applyCrt()],
    [['palette', 'mode'], () => applyPalette()],
    [['skin'], () => applySkin()],
    [['clock24'], () => ensureClock24()],
    [['playbackLocked'], () => applyPlaybackLock()],
    [['maxReactions'], () => applyMaxReactions()],
    [['splitSide', 'scrollDownVideoSize'], () => applyScrollDownVideo()],
  ];
  function setSettings(patch) {
    // Picture tweaks and Tube cannot both be on: the one switched on turns the other off
    if (patch.crtOn) patch = Object.assign({}, patch, { pictureOn: false });
    else if (patch.pictureOn) patch = Object.assign({}, patch, { crtOn: false });
    const before = settings;
    settings = Object.assign({}, settings, turnOffForTvMode(patch));
    saveSoon();
    APPLIED_SETTINGS.forEach(([keys, apply]) => { if (keys.some(key => settings[key] !== before[key])) apply(); });
    if (isOpen()) syncMenu();
  }
