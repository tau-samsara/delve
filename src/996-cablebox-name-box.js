  // ---------------------------------------------------------------------------
  // Cable box name box: the on-screen keyboard that names a favorite list. The keyboard types while the text is selected; below it are
  // a backspace, a space and a Save key over letters and digits to pick with the menu keys. Each word gets one capital.
  // 14-cablebox.js returns before this file runs; 995 calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function createCableNameBox({ save }) {
    const BACKSPACE = 'Backspace', SPACE = ' ', SAVE = 'Save';
    const COLUMNS = 6, WIDE_KEY_COLUMNS = 2;
    const KEYS = [[BACKSPACE, BACKSPACE, SPACE, SPACE, SAVE, SAVE], ...['ABCDEF', 'GHIJKL', 'MNOPQR', 'STUVWX', 'YZ1234', '567890'].map(row => [...row])];
    const NAME_CSS = `
.delve-cablebox-name {
  position: absolute; left: 38%; bottom: var(--cb-actions-height); box-sizing: border-box; width: calc(var(--u) * 40); height: calc(var(--u) * 52);
  display: grid; grid-template-rows: calc(var(--u) * 7) calc(var(--u) * 6) minmax(0, 1fr); background: #000; color: var(--cb-text);
  border: calc(var(--u) * 0.5) solid var(--cb-line);
}
html.delve-cablebox-touch .delve-cablebox-name {   /* keys a finger can hit */
  left: 5%; bottom: 0; width: 90%; height: calc(100% - var(--cb-header-height)); grid-template-rows: 1fr 1fr 6fr; font-size: calc(var(--cb-size-text) * 1.4);
}
.delve-cablebox-name[hidden] { display: none; }
.delve-cablebox-name-text { display: flex; align-items: center; padding: 0 calc(var(--u) * 1.4); white-space: pre; overflow: hidden; }
.delve-cablebox-name-text--on { box-shadow: inset 0 0 0 calc(var(--u) * 0.6) var(--cb-highlight); }
.delve-cablebox-name-text > span { flex: none; }
.delve-cablebox-name-cursor { animation: delve-cablebox-name-blink 1s steps(1) infinite; }
@keyframes delve-cablebox-name-blink { 50% { opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .delve-cablebox-name-cursor { animation: none; } }
.delve-cablebox-name-wide-keys {
  display: grid; grid-template-columns: repeat(3, 1fr); gap: calc(var(--u) * 0.5); background: var(--cb-line);
  border: solid var(--cb-line); border-width: calc(var(--u) * 0.5) 0;
}
.delve-cablebox-name-wide-keys > .delve-cablebox-name-key { background: var(--cb-program); }
.delve-cablebox-name-letters { display: grid; grid-template-columns: repeat(${COLUMNS}, 1fr); grid-auto-rows: minmax(0, 1fr); min-height: 0; padding: calc(var(--u) * 0.6); }
.delve-cablebox-name-key { display: grid; place-items: center; line-height: 1; min-height: 0; }
.delve-cablebox-name-key > svg { width: calc(var(--u) * 2.6); height: calc(var(--u) * 2.6); }
.delve-cablebox-name-key--on { box-shadow: inset 0 0 0 calc(var(--u) * 0.6) var(--cb-highlight); }
`;
    const node = (className, ...content) => {
      const element = document.createElement('div');
      element.className = className;
      element.append(...content);
      return element;
    };
    const style = document.createElement('style');
    style.textContent = NAME_CSS;
    root.appendChild(style);

    let text = '', isTyping = true, keyRow = 1, keyColumn = 0;
    const keyElement = name => {
      const element = node('delve-cablebox-name-key', name === BACKSPACE ? cablePathIcon('M18 0v24L6 12z') : name === SPACE ? 'Sp' : name);
      element.dataset.key = name;
      return cableMouseTarget(element, { point: () => {
        isTyping = false;
        keyRow = KEYS.findIndex(row => row.includes(name));
        keyColumn = KEYS[keyRow].indexOf(name);
        render();
      } });
    };
    const textBox = cableMouseTarget(node('delve-cablebox-name-text'), { press: () => { isTyping = true; render(); } });
    const element = node('delve-cablebox-name', textBox, node('delve-cablebox-name-wide-keys', ...[BACKSPACE, SPACE, SAVE].map(keyElement)),
      node('delve-cablebox-name-letters', ...KEYS.slice(1).flat().map(keyElement)));
    element.hidden = true;

    function render() {
      const cursor = document.createElement('span'), typed = document.createElement('span');
      typed.textContent = text;
      cursor.className = 'delve-cablebox-name-cursor';
      cursor.textContent = '_';
      textBox.replaceChildren(typed, cursor);
      textBox.scrollLeft = textBox.scrollWidth;   // a long name shows its end
      textBox.classList.toggle('delve-cablebox-name-text--on', isTyping);
      const highlighted = isTyping ? null : KEYS[keyRow][keyColumn];
      element.querySelectorAll('.delve-cablebox-name-key').forEach(each => each.classList.toggle('delve-cablebox-name-key--on', each.dataset.key === highlighted));
    }
    function open() {
      text = '';
      isTyping = true;
      keyRow = 1;
      keyColumn = 0;
      element.hidden = false;
      render();
    }
    const close = () => { element.hidden = true; };
    const isOpen = () => !element.hidden;

    const withCapitals = typed => typed.toLowerCase().replace(/(^| )[a-z]/g, start => start.toUpperCase());
    function type(character) {
      const plain = character.normalize('NFD')[0].toUpperCase();
      if (KEYS.some(row => row.includes(plain))) text = withCapitals(text + plain).slice(0, cableFavoriteListNameLength());
    }
    const erase = () => { text = text.slice(0, -1); };
    // Without a name the list keeps the one it has.
    function finish() {
      close();
      if (text.trim()) save(text.trim());
    }
    function move(name) {
      const step = keyRow === 0 ? WIDE_KEY_COLUMNS : 1;
      if (name === 'ArrowUp' && keyRow === 0) isTyping = true;
      else if (name === 'ArrowUp') keyRow--;
      else if (name === 'ArrowDown') keyRow = Math.min(KEYS.length - 1, keyRow + 1);
      else if (name === 'ArrowLeft') keyColumn = Math.max(0, keyColumn - step);
      else if (keyColumn + step < COLUMNS) keyColumn += step;
    }
    // While typing, Enter and Down keep their own meaning whatever the menu keys are.
    function keyInText(name, pressedKey) {
      if (pressedKey.length === 1) type(pressedKey);
      else if (pressedKey === 'Enter') finish();
      else if (pressedKey === 'ArrowDown' || name === 'ArrowDown' || name === 'Escape') isTyping = false;
    }
    function key(name, pressedKey) {
      const highlighted = KEYS[keyRow][keyColumn];
      if (pressedKey === 'Backspace') erase();
      else if (isTyping) keyInText(name, pressedKey);
      else if (name === 'Escape') close();
      else if (name === 'Enter' && highlighted === SAVE) finish();
      else if (name === 'Enter' && highlighted === BACKSPACE) erase();
      else if (name === 'Enter') type(highlighted);
      else if (name.startsWith('Arrow')) move(name);
      render();
    }
    return { element, open, close, isOpen, isTyping: () => isTyping, key };
  }
