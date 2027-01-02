  // ---------------------------------------------------------------------------
  // Cable box screen saver (Screen Saver Setup): a logo bouncing about on black, over a guide or menu screen left alone
  // for the Activation Time. Any key or mouse movement wakes it and does nothing else.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function cableScreenSaverTimes() {
    return Array.from({ length: 15 }, (_, index) => ({ key: index + 1, name: index ? index + 1 + ' Minutes' : '1 Minute' }));
  }
  function startCableScreenSaver({ keptKey, keepSetting, canCover }) {
    const CHECK_MS = 1000, AFTER_WAKING_MS = 500, DEFAULT_MINUTES = 3;
    const LOGO_SPEED = 0.226;   // screen heights a second
    const SAVER_CSS = `
.delve-cablebox-saver { position: fixed; inset: 0; z-index: 2147483647; visibility: visible !important; background: #000; }
.delve-cablebox-saver[hidden] { display: none; }
.delve-cablebox-saver-logo { position: absolute; left: 0; top: 0; display: block; width: 27%; }
.delve-cablebox-saver-confetti { position: absolute; inset: 0; width: 100%; height: 100%; }
`;
    const offOrOn = [{ key: false, name: 'Off' }, { key: true, name: 'On' }], times = cableScreenSaverTimes();
    let isOn = keptKey('cableBoxScreenSaver', offOrOn, true), minutes = keptKey('cableBoxScreenSaverTime', times, DEFAULT_MINUTES);

    let saver = null, logo = null, confetti = null;
    let trip = 0, bounces = null, color = 0, drawnAt = 0, frame = 0;   // the logo is in a corner at every whole trip
    const isShowing = () => !!saver && !saver.hidden;
    function ensureSaver() {
      if (saver) return;
      const style = document.createElement('style');
      style.textContent = SAVER_CSS;
      root.appendChild(style);
      logo = createCableSaverLogo();
      saver = document.createElement('div');
      saver.className = 'delve-cablebox-saver';
      confetti = createCableConfetti(saver);
      saver.append(logo, confetti.canvas);
    }
    function showColor(index) {
      color = index;
      logo.style.color = cableSaverColors()[color];
    }
    // The logo's room to move and its path, kept until the window changes size; null while there is no room.
    let path = null;
    function planPath() {
      const screen = saver.getBoundingClientRect(), { width, height } = logo.getBoundingClientRect();
      const roomX = screen.width - width, roomY = screen.height - height;
      if (roomX <= 0 || roomY <= 0) return null;
      return { roomX, roomY, screenHeight: screen.height, ...planCableSaverCrossings(roomX, roomY) };
    }
    window.addEventListener('resize', () => { path = null; });
    function moveLogo(seconds) {
      path = path || planPath();
      if (!path) return;
      const next = trip + seconds * LOGO_SPEED * path.screenHeight / cableSaverPathLength(path);
      const hitsCorner = Math.floor(next) > Math.floor(trip);
      trip = hitsCorner ? Math.floor(next) % 2 : next;   // no frame skips the corner
      const place = cableSaverPlace(trip, path);
      if (bounces !== null && place.bounces !== bounces) showColor((color + 1) % cableSaverColors().length);
      bounces = place.bounces;
      logo.style.transform = 'translate(' + place.x + 'px, ' + place.y + 'px)';
      if (hitsCorner) confetti.pop();
    }
    function draw(now) {
      const seconds = Math.min(Math.max(now - drawnAt, 0), 100) / 1000;
      drawnAt = now;
      moveLogo(seconds);
      confetti.draw(seconds);
      frame = requestAnimationFrame(draw);
    }
    function show() {
      ensureSaver();
      saver.hidden = false;
      document.body.appendChild(saver);   // over every screen
      trip = Math.random() * 2;
      bounces = path = null;
      showColor(0);
      confetti.clear();
      drawnAt = performance.now();
      frame = requestAnimationFrame(draw);
    }

    let aloneSince = Date.now(), wokeAt = 0, wakingKeyIsDown = false;
    function wake() {
      aloneSince = Date.now();
      if (!isShowing()) return;
      saver.hidden = true;
      cancelAnimationFrame(frame);
    }
    function check() {
      if (!canCover()) wake();
      else if (!isShowing() && Date.now() - aloneSince >= minutes * 60000) show();
    }
    let checkTimer = 0;
    function checkWhileOn() {
      wake();
      clearInterval(checkTimer);
      checkTimer = isOn ? setInterval(check, CHECK_MS) : 0;
    }
    checkWhileOn();

    // Browsers also send mousemove when the page changes under a still mouse.
    let mouseX = null, mouseY = null;
    function isStill({ type, clientX, clientY }) {
      if (type !== 'mousemove') return false;
      const hasMoved = mouseX !== null && (clientX !== mouseX || clientY !== mouseY);
      mouseX = clientX;
      mouseY = clientY;
      return !hasMoved;
    }
    // True when the event woke the screen, or belongs to the key press or wheel turn that did.
    function takesInput(event) {
      if (isStill(event)) return false;
      const wakes = isShowing() && event.type !== 'keyup';
      wake();
      if (wakes) {
        wokeAt = Date.now();
        wakingKeyIsDown = event.type === 'keydown';
        return true;
      }
      if (event.type === 'keydown' && !event.repeat) wakingKeyIsDown = false;
      return (event.type === 'keydown' && wakingKeyIsDown) || (event.type === 'wheel' && Date.now() - wokeAt < AFTER_WAKING_MS);
    }

    return {
      takesInput, wake,
      settings: [{
        name: 'Screen Saver', about: 'Turn the screen saver on or off.', choices: offOrOn.map(({ name }) => name),
        get chosen() { return isOn ? 1 : 0; },
        change: index => { isOn = offOrOn[index].key; keepSetting('cableBoxScreenSaver', isOn); checkWhileOn(); },
      }, {
        name: 'Activation Time', about: 'Choose how long a screen stays up before the screen saver starts.', choices: times.map(({ name }) => name),
        get chosen() { return times.findIndex(({ key }) => key === minutes); },
        change: index => { minutes = times[index].key; keepSetting('cableBoxScreenSaverTime', minutes); },
      }],
    };
  }
  function cableSaverColors() {
    return ['#ffffff', '#ffe600', '#00d9ff', '#ff4fd8', '#4dff5c', '#ff8a1f', '#ff4b4b', '#8f8cff'];
  }

  // Whole crossings of each side between two corners, as near to a 45-degree path as they allow.
  // They share no factor, so a logo that leaves one corner always reaches another.
  function planCableSaverCrossings(roomX, roomY) {
    const MIN_CROSSINGS = 7, MAX_CROSSINGS = 13;   // of the shorter side
    const shareFactor = (a, b) => b ? shareFactor(b, a % b) : a > 1;
    const long = Math.max(roomX, roomY), short = Math.min(roomX, roomY);
    let best = null;
    for (let ofShort = MIN_CROSSINGS; ofShort <= MAX_CROSSINGS; ofShort++) {
      for (let ofLong = 1; ofLong <= ofShort; ofLong++) {
        const slant = Math.abs(Math.log(ofLong * long / (ofShort * short)));
        if (!shareFactor(ofShort, ofLong) && (!best || slant < best.slant)) best = { ofShort, ofLong, slant };
      }
    }
    return roomX >= roomY ? { across: best.ofLong, down: best.ofShort } : { across: best.ofShort, down: best.ofLong };
  }
  function cableSaverPathLength({ roomX, roomY, across, down }) {
    return Math.hypot(across * roomX, down * roomY);
  }
  function cableSaverPlace(trip, { roomX, roomY, across, down }) {
    const backAndForth = crossings => 1 - Math.abs(crossings % 2 - 1);   // 0 to 1 and back again
    return {
      x: backAndForth(trip * across) * roomX, y: backAndForth(trip * down) * roomY,
      bounces: Math.floor(trip * across) + Math.floor(trip * down),
    };
  }

  // SPELUNKR over a disc with TV GUIDE cut out of it. Each letter is its left edge and its strokes.
  function createCableSaverLogo() {
    const NAME = [
      [0, 'M39 6.5H15a9 9.25 0 0 0 0 18.5H27a9 9.25 0 0 1 0 18.5H2'], [48, 'M6.5 50V6.5H27a9 10.5 0 0 1 0 21H6.5'],
      [93, 'M40 6.5H6.5V43.5H40M6.5 25H36'], [141, 'M6.5 0V43.5H38'], [180, 'M6.5 0V33q0 10.5 10.5 10.5h8q10.5 0 10.5-10.5V0'],
      [231, 'M6.5 0V50M35.5 0V50M9 4L33 46'], [282, 'M6.5 0V50M42 -6L10 28M17 18L40 56'], [330, 'M6.5 50V6.5H27a9 10.5 0 0 1 0 21H6.5M20 26L38 56'],
    ];
    const DISC = [
      [0, 'M0 3H20M10 3V20'], [22, 'M1 -1L11 17L21 -1'], [60, 'M20 3H9a6 7 0 0 0 0 14H17V10H11'], [88, 'M3 0V11q0 6 6 6h3q6 0 6 -6V0'],
      [116, 'M3 0V20'], [129, 'M3 3H10a7 7 0 0 1 0 14H3Z'], [156, 'M18 3H3V17H18M3 10H16'],
    ];
    function shape(tag, attributes, ...children) {
      const element = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
      element.append(...children);
      return element;
    }
    const letters = list => list.map(([left, strokes]) => shape('path', { d: strokes, transform: 'translate(' + left + ' 0)' }));
    const nameClip = 'delve-cablebox-saver-name', discClip = 'delve-cablebox-saver-disc', discCut = 'delve-cablebox-saver-cut';
    return shape('svg', { class: 'delve-cablebox-saver-logo', viewBox: '1.4 0 385.6 101', 'aria-hidden': 'true' },
      shape('defs', {},
        shape('clipPath', { id: nameClip }, shape('rect', { x: -20, y: 0, width: 420, height: 50 })),
        shape('clipPath', { id: discClip }, shape('rect', { x: -5, y: 0, width: 200, height: 20 })),
        shape('mask', { id: discCut },
          shape('rect', { x: -10, y: 50, width: 420, height: 60, fill: '#fff' }),
          shape('g', { 'clip-path': 'url(#' + discClip + ')', transform: 'translate(108 70)', fill: 'none', stroke: '#000', 'stroke-width': 6 }, ...letters(DISC)))),
      shape('g', { 'clip-path': 'url(#' + nameClip + ')' },
        shape('g', { transform: 'translate(10 0) skewX(-12)', fill: 'none', stroke: 'currentColor', 'stroke-width': 13 }, ...letters(NAME))),
      shape('ellipse', { cx: 195, cy: 80, rx: 192, ry: 21, fill: 'currentColor', mask: 'url(#' + discCut + ')' }));
  }

  // All from one arc above the screen, like the crust of a pie slice: a light burst that slows to falling speed,
  // and a heavy fall let go with it that thins out over DROP_SECONDS. Lengths are in screen heights.
  function createCableConfetti(screen) {
    const POPPED = 90, FALLING = 320, DROP_SECONDS = 2.5, ARC_WIDTH = 0.9, ARC_ANGLE = 0.7, BIG_SHARE = 0.35, ROUND_SHARE = 0.35;
    const colors = cableSaverColors(), canvas = document.createElement('canvas'), paint = canvas.getContext('2d');
    canvas.className = 'delve-cablebox-saver-confetti';
    let pieces = [];
    const between = (low, high) => low + Math.random() * (high - low);
    const makePieces = (count, motion) => Array.from({ length: count }, () => ({
      size: Math.random() < BIG_SHARE ? between(0.015, 0.0225) : between(0.0045, 0.009), isRound: Math.random() < ROUND_SHARE,
      turn: between(0, 6), turnSpeed: between(-9, 9), color: colors[Math.floor(Math.random() * colors.length)], ...motion(),
    }));
    function pop() {
      const wide = screen.clientWidth / screen.clientHeight, radius = wide * ARC_WIDTH / 2 / Math.sin(ARC_ANGLE);
      const placeOnArc = angle => ({ x: wide / 2 + Math.sin(angle) * radius, y: -0.05 - (1 - Math.cos(angle)) * radius });   // 0 is straight down
      const popped = () => {
        const angle = between(-ARC_ANGLE, ARC_ANGLE), speed = between(0.8, 2.2);
        return {
          ...placeOnArc(angle), delay: -0.06 * Math.log(between(0.03, 1)),
          speedX: Math.sin(angle / 2) * speed, speedY: Math.cos(angle / 2) * speed, drag: 4, fallSpeed: between(0.5, 0.75),
        };
      };
      const falling = () => ({
        ...placeOnArc(between(-ARC_ANGLE, ARC_ANGLE)), delay: DROP_SECONDS * Math.random() ** 1.6,
        speedX: between(-0.15, 0.15), speedY: between(0, 0.3), drag: between(0.9, 1.6), fallSpeed: between(0.55, 0.95),
      });
      pieces = [...makePieces(FALLING, falling), ...makePieces(POPPED, popped)];
    }
    function move(piece, seconds) {
      const kept = Math.exp(-piece.drag * seconds);
      piece.speedX *= kept;
      piece.speedY = piece.fallSpeed + (piece.speedY - piece.fallSpeed) * kept;
      piece.x += piece.speedX * seconds;
      piece.y += piece.speedY * seconds;
      piece.turn += piece.turnSpeed * seconds;
    }
    function drawPiece(piece) {
      const flutter = Math.cos(piece.turn * 1.7), size = piece.size * canvas.height;
      paint.setTransform(1, 0, 0, 1, piece.x * canvas.height, piece.y * canvas.height);
      paint.rotate(piece.turn);
      paint.fillStyle = piece.color;
      paint.beginPath();
      if (piece.isRound) paint.ellipse(0, 0, size * 0.4, size * 0.4 * Math.abs(flutter), 0, 0, Math.PI * 2);
      else paint.rect(-size / 2, -size * 0.3 * flutter, size, size * 0.6 * flutter);
      paint.fill();
    }
    function draw(seconds) {
      if (!pieces.length) return;
      canvas.width = Math.round(screen.clientWidth * devicePixelRatio);   // also wipes the last frame
      canvas.height = Math.round(screen.clientHeight * devicePixelRatio);
      pieces = pieces.filter(piece => piece.y < 1.05);
      for (const piece of pieces) {
        piece.delay -= seconds;
        if (piece.delay > 0) continue;
        move(piece, seconds);
        drawPiece(piece);
      }
    }
    function clear() {
      pieces = [];
      canvas.width = 0;
    }
    return { canvas, pop, draw, clear };
  }
