  // ---------------------------------------------------------------------------
  // Tube bumps: a bump or the up-next card is page markup, so while one shows it is redrawn into the tube's picture from its
  // computed styles (backgrounds, inset rings, text, video) and bends, scans and glows like the show. The page's copy is made
  // transparent (it stays in place, so its link stays clickable).
  // ---------------------------------------------------------------------------
  const CRT_BUMP_SKIP = '.bump-attribution, .tuning-slate-scan';   // the credit is a caption (crtReadCredit); the scan is the site's own static
  const CRT_BUMP_COLOUR = /rgba?\([^)]*\)/g;
  const CRT_BUMP_SHADOW = /(rgba?\([^)]*\))\s+(-?[\d.]+)px\s+(-?[\d.]+)px\s+([\d.]+)px(?:\s+([\d.]+)px)?(\s+inset)?/g;
  const CRT_BUMP_MEASURE_MS = 500;   // for what no event tells of, such as a font that loads late

  function crtDrawBump(context, target) {
    const root = crt.wrap.querySelector(CRT_COVER_ELEMENTS);
    context.fillStyle = '#000';
    context.fillRect(0, 0, target.width, target.height);
    const bump = root && crtMeasuredBump(root);
    if (!bump) return;
    context.setTransform(target.width / bump.width, 0, 0, target.height / bump.height, 0, 0);
    bump.parts.forEach(part => (part.lines ? crtDrawBumpText : crtDrawBumpBox)(context, part));
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalAlpha = 1;
  }
  // The bump's boxes and lines of text, measured again when it changes, changes size or is animated, not on every frame. Null without a size.
  function crtMeasuredBump(root) {
    const now = performance.now(), size = root.getBoundingClientRect(), kept = crt.bump;
    const isMoving = root.getAnimations({ subtree: true }).some(({ playState }) => playState === 'running');
    if (kept && kept.root === root && !kept.isMoving && !isMoving && kept.shownWidth === size.width && kept.shownHeight === size.height && now - kept.measuredAt < CRT_BUMP_MEASURE_MS) return kept;
    crtMeasurePageScale();
    const rect = crtUnscaledRect(size);
    if (!rect.width || !rect.height) return null;
    if (!kept || kept.root !== root) watchCrtBump(root);
    const parts = [];
    crtMeasureBumpElement(parts, root, rect, 1, true);
    crt.bump = { root, parts, isMoving, width: rect.width, height: rect.height, shownWidth: size.width, shownHeight: size.height, measuredAt: now };
    return crt.bump;
  }
  function watchCrtBump(root) {
    const tube = crt;
    if (tube.bumpObserver) tube.bumpObserver.disconnect();
    tube.bumpObserver = new MutationObserver(() => { tube.bump = null; });
    tube.bumpObserver.observe(root, { attributes: true, childList: true, subtree: true, characterData: true });
  }
  function crtMeasureBumpElement(parts, element, origin, parentAlpha, isRoot) {
    const style = getComputedStyle(element);
    if (style.display === 'none' || element.matches(CRT_BUMP_SKIP)) return;
    const alpha = parentAlpha * (isRoot ? 1 : Number(style.opacity));
    if (!(alpha > 0)) return;
    const rect = crtUnscaledRect(element.getBoundingClientRect());
    const box = [rect.left - origin.left, rect.top - origin.top, rect.width, rect.height];
    if (style.visibility !== 'hidden') parts.push(crtMeasureBumpBox(element, style, box, alpha));
    for (const child of element.childNodes) {
      if (child.nodeType === 1) crtMeasureBumpElement(parts, child, origin, alpha, false);
      else if (child.nodeType === 3 && style.visibility !== 'hidden' && child.textContent.trim()) parts.push(crtMeasureBumpText(child, style, origin, alpha));
    }
  }
  function crtMeasureBumpBox(element, style, box, alpha) {
    return {
      element, box, alpha, background: style.backgroundColor, objectFit: style.objectFit,
      colours: style.backgroundImage.startsWith('linear-gradient') ? style.backgroundImage.match(CRT_BUMP_COLOUR) : null,
      horizontal: /to (left|right)|\b(90|270)deg/.test(style.backgroundImage),
      rings: [...style.boxShadow.matchAll(CRT_BUMP_SHADOW)].filter(match => match[6] && !Number(match[4])).reverse(),
    };
  }
  function crtDrawBumpBox(context, { element, box: [x, y, width, height], alpha, background, objectFit, colours, horizontal, rings }) {
    context.globalAlpha = alpha;
    context.fillStyle = background;
    if (background !== 'rgba(0, 0, 0, 0)') context.fillRect(x, y, width, height);
    if (colours && colours.length > 1) {
      const gradient = horizontal ? context.createLinearGradient(x, 0, x + width, 0) : context.createLinearGradient(0, y, 0, y + height);
      colours.forEach((colour, index) => gradient.addColorStop(index / (colours.length - 1), colour));
      context.fillStyle = gradient;
      context.fillRect(x, y, width, height);
    }
    for (const [, colour, , , , spread] of rings) {
      const inset = Number(spread) || 0;
      context.fillStyle = colour;
      context.beginPath();
      context.rect(x, y, width, height);
      context.rect(x + inset, y + inset, width - 2 * inset, height - 2 * inset);
      context.fill('evenodd');
    }
    if (element.tagName === 'VIDEO' && element.readyState >= 2 && element.videoWidth) {
      const cover = objectFit === 'cover';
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
  // Each line of the text node as the browser wrapped it, with the element's font, colour and text shadows.
  function crtMeasureBumpText(node, style, origin, alpha) {
    const text = node.textContent;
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
    return {
      alpha, colour: style.color,
      font: [style.fontStyle, style.fontWeight, style.fontSize, style.fontFamily].join(' '),
      letterSpacing: style.letterSpacing === 'normal' ? '0px' : style.letterSpacing,
      shadows: [...style.textShadow.matchAll(CRT_BUMP_SHADOW)].reverse(),   // the first shadow is on top
      lines: lines.map(line => ({ shown: transform(line.text.replace(/\s+$/, '')), x: line.left - origin.left, y: line.top - origin.top + line.height / 2 })),
    };
  }
  function crtDrawBumpText(context, { lines, alpha, colour: textColour, font, letterSpacing, shadows }) {
    context.globalAlpha = alpha;
    context.font = font;
    context.letterSpacing = letterSpacing;
    context.textBaseline = 'middle';
    context.textAlign = 'left';
    for (const { shown, x, y } of lines) {
      for (const [, colour, offsetX, offsetY] of shadows) {
        context.fillStyle = colour;
        context.fillText(shown, x + Number(offsetX), y + Number(offsetY));
      }
      context.fillStyle = textColour;
      context.fillText(shown, x, y);
    }
  }
