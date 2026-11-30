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

    if (overlays.centre.length) {
      const blocks = [];
      overlays.centre.forEach((text, index) => {
        const scale = index === 0 && text.length <= fit(2) ? 2 : 1;
        const withDots = index === 1 && overlays.dots;
        const parts = text ? wrapText(text, fit(scale)) : [''];
        parts.forEach((part, partIndex) => {
          blocks.push([withDots && partIndex === parts.length - 1 ? ' '.repeat(4) + part + '.'.repeat(dots) + ' '.repeat(4 - dots) : part, scale]);
        });
      });
      const total = blocks.reduce((sum, [, scale]) => sum + rowLines(scale), 0);
      let line = Math.round((lines - total) / 2);
      for (const [text, scale] of blocks) { write(text, line, scale, CRT_OSD_WHITE, 'centre'); line += rowLines(scale); }
    }
    const top = Math.round(lines * 0.09), right = width * 0.9;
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
  // While a bump covers the player the tube's picture is not drawn, so the OSD text and the credit go on their own canvas between the bump and the scanlines.
  function crtRefreshCoverText(lines) {
    const { canvas, credit, wrap } = crt;
    const shown = crt.cover && crt.ready && (lines.length > 0 || !!crt.textImage);
    wrap.toggleAttribute('data-delve-tube-credit', shown && lines.length > 0);
    const key = shown ? [crt.textKey, lines.join('/'), canvas.width + 'x' + canvas.height, document.fonts.check('16px "Star4000"')].join('|') : '';
    if (key === crt.creditKey) return;
    crt.creditKey = key;
    credit.width = canvas.width;
    credit.height = canvas.height;
    if (!shown) return;
    const context = credit.getContext('2d');
    if (crt.textImage) context.drawImage(crt.textImage, 0, 0, canvas.width, canvas.height);
    if (lines.length) context.drawImage(crtBuildCaptions(lines, canvas.width, canvas.height), 0, 0);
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
    const captions = ready && !overlays.snow && !crt.cover ? crtCaptionLines() : [];
    crt.snow = overlays.snow;
    crt.snowRolling = overlays.rolling;
    crt.text = hasText;
    wrap.toggleAttribute('data-delve-tube-snow', overlays.snow);
    wrap.toggleAttribute('data-delve-tube-text', overlays.present);
    wrap.toggleAttribute('data-delve-tube-subs', captions.length > 0);
    if (!crt.ready) { crtRefreshCoverText([]); return false; }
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
    crtRefreshCoverText(crt.cover ? crtReadCredit(wrap) : []);
    return changed;
  }
