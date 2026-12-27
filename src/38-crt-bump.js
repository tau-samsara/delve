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
