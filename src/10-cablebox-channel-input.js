  // ---------------------------------------------------------------------------
  // Cable box channel number input: typed digits tune a channel, or highlight it in the guide. They show in the channel
  // banner while watching and in a box at the top center over the guide. Keys come from 03-cablebox.js.
  // 03-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableChannelInput({ maxDigits, channelNumbered, watch, banner, guide }) {
    const ENTRY_MS = 2000;
    const MESSAGE_MS = 3000;
    const UNAVAILABLE = 'Channel not available';
    const INPUT_CSS = `
.delve-cablebox-input {
  --u: var(--cb-u);
  position: fixed; top: calc(var(--cb-top) + var(--u) * 4); left: 50%; transform: translateX(-50%); z-index: 2147483647; visibility: visible !important;
  box-sizing: border-box; min-width: calc(var(--u) * 24); padding: calc(var(--u) * 1.6) calc(var(--u) * 3); white-space: nowrap; text-align: center;
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-body) / 1.2 var(--cb-font);
  text-shadow: calc(var(--u) * 0.25) calc(var(--u) * 0.25) 0 var(--cb-shadow);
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

