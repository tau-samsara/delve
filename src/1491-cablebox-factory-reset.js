  // ---------------------------------------------------------------------------
  // Cable box Factory Reset (the last line of Cable Box Setup): a box that asks first, then erases what the Cable box saved in
  // Delve's settings and reloads. Settings shared with the normal site stay, and so do the looked-up facts about programs.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableFactoryReset() {
    const node = (className, ...content) => {
      const element = document.createElement('div');
      element.className = className;
      element.append(...content);
      return element;
    };
    const style = document.createElement('style');
    style.textContent = cableReminderBoxCss();
    root.appendChild(style);
    function reset() {
      try {
        const raw = GM_getValue('settings', null);
        const saved = (typeof raw === 'string' ? JSON.parse(raw) : raw) || {};
        GM_setValue('settings', Object.fromEntries(Object.entries(saved).filter(([name]) => !name.startsWith('cableBox'))));
      } catch (e) {
        console.warn('[delve] could not reset the Cable box', e);
        return;
      }
      location.reload();
    }

    // In the look of the reminder boxes.
    let box = null, choices = [], choiceIndex = 0;
    const isOpen = () => !!box;
    function chooseAt(index) {
      choiceIndex = Math.max(0, Math.min(choices.length - 1, index));
      choices.forEach(({ element }, each) => element.classList.toggle('delve-cablebox-reminder-row--on', each === choiceIndex));
    }
    function open() {
      const choice = (icon, label, press) => ({ element: node('delve-cablebox-reminder-button', cableButtonIcon(icon), node('', label)), press });
      choices = [choice('deleteList', 'Reset', reset), choice('cancel', "Don't Reset", () => {})];
      box = node('delve-cablebox-reminder',
        node('delve-cablebox-reminder-heading', 'RESET YOUR CABLE BOX?'),
        node('delve-cablebox-reminder-title', 'Your settings, keys, favorite lists, reminders and saved searches will be erased.'),
        node('delve-cablebox-reminder-choices', ...choices.map(({ element }, index) => cableMouseTarget(element, { point: () => chooseAt(index) }))));
      document.body.appendChild(box);
      chooseAt(choices.length - 1);
    }
    function close() {
      if (box) box.remove();
      box = null;
    }
    function key(name) {
      if (name === 'ArrowUp' || name === 'ArrowDown') chooseAt(choiceIndex + (name === 'ArrowDown' ? 1 : -1));
      else if (name === 'Escape') close();
      else if (name === 'Enter') {
        close();
        choices[choiceIndex].press();
      }
    }
    const setting = { name: 'Factory Reset', about: 'Erase your cable box settings and lists.', pressLabel: 'Reset', press: open };
    return { open, close, isOpen, key, settings: [setting] };
  }
