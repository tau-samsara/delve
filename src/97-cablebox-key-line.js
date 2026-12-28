  // ---------------------------------------------------------------------------
  // Cable box key line: the few most useful keys at the bottom of a screen, drawn as keycaps. With Mouse Input on, a mouse symbol
  // after a key shows the button that does the same. After a gamepad press the line names the gamepad's buttons instead.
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
  function createCableKeyLines({ keys, mouseInput, gamepad, openKeyList }) {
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
      const labels = gamepad.isInUse() ? cableGamepadHintLabels(hintKeys) : hintKeys.map(key => key.always || keys.label(key));
      const mouseIcons = mouseButton && mouseInput.isOn() && !gamepad.isInUse() ? [cableMouseIcon(mouseButton)] : [];
      const hasKeys = labels.length > 0 && labels.every(Boolean);
      if (!hasKeys && !mouseIcons.length) return [];
      return [node('delve-cablebox-key-hint', ...(hasKeys ? labels.map(label => node('delve-cablebox-keycap', label)) : []), ...mouseIcons, node('delve-cablebox-key-does', does))];
    }
    const redraws = new Map();   // each line's last drawing
    // escape: what Esc does; turnPage: goes to the next page, for the arrow shown when there are more rows.
    function draw(line, options) {
      const { hints, escape = 'Back', hasPages = false, hasMore = false, turnPage, showsAllKeys = true } = options;
      redraws.set(line, () => draw(line, options));
      const shown = [...hints, ...(hasPages ? [['Page', [], 'wheel']] : []), [escape, [{ always: 'Esc' }], 'right']].flatMap(drawHint);
      const allKeys = showsAllKeys ? drawHint(['All Keys', ['showKeys']]) : [];
      allKeys.forEach(hint => {
        hint.classList.add('delve-cablebox-key-hint--all-keys');
        cableMouseTarget(hint, { press: openKeyList });
      });
      line.replaceChildren(...shown, ...allKeys, ...(hasMore ? [cableMouseTarget(cableMoreIcon(), { press: turnPage })] : []));
    }
    // The guides' keys. hintsIfRoom are left out, last first, where the line is too narrow for them.
    function drawGuideKeys(line, options) {
      const { hints, hintsIfRoom, hasPages } = options;
      const drawWith = count => draw(line, { hints: [['Move', ['up', 'left', 'down', 'right']], ...hints, ...hintsIfRoom.slice(0, count)], escape: 'Close', hasPages });
      const rightOf = element => element.getBoundingClientRect().right;
      function isTooWide() {
        const roomRight = rightOf(line) - parseFloat(getComputedStyle(line).paddingRight);
        return rightOf(line.lastElementChild) > roomRight + 1;
      }
      let count = hintsIfRoom.length;
      drawWith(count);
      while (count > 0 && isTooWide()) drawWith(--count);
      redraws.set(line, () => drawGuideKeys(line, options));
    }
    // After a change between the keyboard and the gamepad.
    function redraw() {
      for (const [line, drawAgain] of [...redraws]) {
        if (line.isConnected) drawAgain();
        else redraws.delete(line);
      }
    }
    return { draw, drawGuideKeys, drawHint, redraw };
  }
