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
