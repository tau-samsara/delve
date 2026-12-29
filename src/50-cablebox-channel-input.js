  // ---------------------------------------------------------------------------
  // Cable box channel number input: typed digits tune a channel, or highlight it in the guide. They show in the channel
  // banner while watching and in a small box over the guide, with the name of the channel they make. Keys come from 140-cablebox-key-presses.js.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  // Channel Entry (Guide Setup): whether a number of one or two digits tunes by itself.
  function cableChannelEntries() {
    return [{ key: 'autoTune', name: 'Auto-Tune' }, { key: 'waitForSelect', name: 'Wait for Select' }];
  }
  function createCableChannelEntry({ keptKey, keepSetting }) {
    const entries = cableChannelEntries();
    let entry = keptKey('cableBoxChannelEntry', entries);
    return {
      waitsForSelect: () => entry === 'waitForSelect',
      setting: { name: 'Channel Entry', about: 'Tune a short channel number after 2 seconds, or wait for Select.', choices: entries.map(({ name }) => name),
        get chosen() { return entries.findIndex(({ key }) => key === entry); },
        change: index => { entry = entries[index].key; keepSetting('cableBoxChannelEntry', entry); } },
    };
  }
  function startCableChannelInput({ waitsForSelect, maxDigits, channelNumbered, watch, banner, guide }) {
    const ENTRY_MS = 2000;
    const MESSAGE_MS = 3000;
    const UNAVAILABLE = 'Channel not available';
    const INPUT_CSS = `
.delve-cablebox-input {
  --u: var(--cb-u);
  position: fixed; top: calc(var(--cb-top) + var(--u) * 13); left: var(--cb-center-x); transform: translateX(-50%); z-index: 2147483646; visibility: visible !important;
  box-sizing: border-box; min-width: calc(var(--u) * 20); padding: calc(var(--u) * 0.8) calc(var(--u) * 1.5);
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.35 var(--cb-font); text-align: center; white-space: nowrap;
  background: var(--cb-divider); border: calc(var(--u) * 0.35) solid var(--cb-text); border-radius: calc(var(--u) * 0.6);
}
.delve-cablebox-input[hidden] { display: none; }
.delve-cablebox-input-message { min-height: 1.35em; font-size: var(--cb-size-hint); }   /* the site's long names on one line */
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
        messageText.className = 'delve-cablebox-input-message';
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
      const channel = channelNumbered(Number(digits));
      if (guide.isOpen()) show(digits, channel ? channel.name : '');
      else show(digits.padEnd(maxDigits, '-'), '');
      if (digits.length === maxDigits) finish();
      else if (!waitsForSelect()) timer = setTimeout(finish, ENTRY_MS);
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

