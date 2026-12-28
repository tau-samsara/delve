  // ---------------------------------------------------------------------------
  // Cable box reminders: set from a program's screen, each one either shows a notice or also changes the channel when the
  // program starts. They run only while the Cable box is open. Reminder Options gives one its own Start Time. Also Cable Box
  // Setup's Reminder Time and Push Notifications.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  // How many minutes before a program its notice shows.
  function cableReminderTimes() {
    return Array.from({ length: 16 }, (_, minutes) => ({ key: minutes, name: minutes ? minutes + (minutes === 1 ? ' Minute' : ' Minutes') + ' Before' : 'At Start' }));
  }
  function cableDefaultReminderTime() { return 1; }
  function cableValidReminders(saved) {
    if (!Array.isArray(saved)) return [];
    return saved.filter(reminder => reminder && typeof reminder.channel === 'string' && typeof reminder.title === 'string'
      && typeof reminder.autoTune === 'boolean' && [reminder.start, reminder.end, reminder.setAt].every(Number.isFinite))
      .map(({ channel, title, start, end, autoTune, setAt, minutesBefore }) => ({
        channel, title, start, end, autoTune, setAt,
        ...(cableReminderTimes().some(time => time.key === minutesBefore) && { minutesBefore }),   // without one, Reminder Time applies
      }));
  }
  // The box of the reminders, which also asks before a favorite list is deleted (995) and before a factory reset (1491).
  function cableReminderBoxCss() {
    return `
.delve-cablebox-reminder {
  --u: var(--cb-u);
  position: fixed; top: var(--cb-center-y); left: var(--cb-center-x); transform: translate(-50%, -50%); z-index: 2147483647; visibility: visible !important;
  box-sizing: border-box; width: min(var(--cb-width) - var(--u) * 6, var(--u) * 84); padding: calc(var(--u) * 3);
  color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.25 var(--cb-font); text-align: center; text-wrap: balance;
  background: linear-gradient(var(--cb-info-light), var(--cb-info-dark)); border: calc(var(--u) * 0.5) solid var(--cb-line);
}
.delve-cablebox-reminder[hidden] { display: none; }
.delve-cablebox-reminder-heading { color: var(--cb-highlight); }
.delve-cablebox-reminder-choices { display: grid; gap: calc(var(--u) * 0.6); width: max-content; max-width: 100%; margin: calc(var(--u) * 2.4) auto 0; text-align: left; }
.delve-cablebox-reminder-button { display: flex; align-items: center; gap: calc(var(--u) * 1.6); padding: calc(var(--u) * 0.5) calc(var(--u) * 1.6); border-radius: calc(var(--u) * 1); }
.delve-cablebox-reminder-button > svg { flex: none; width: 1.3em; height: 1.3em; }
.delve-cablebox-reminder-setting { display: flex; align-items: center; justify-content: center; gap: calc(var(--u) * 1); padding-bottom: calc(var(--u) * 1); white-space: nowrap; }
.delve-cablebox-reminder-value {
  min-width: 10.5em; padding: calc(var(--u) * 0.28) calc(var(--u) * 1.6); text-align: center; background: var(--cb-button); border: calc(var(--u) * 0.5) solid var(--cb-line); border-radius: 999px;
}
.delve-cablebox-reminder-arrow--off { visibility: hidden; }
.delve-cablebox-reminder-row--on { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
`;
  }

  function startCableReminders({ schedule, savedReminders, keptKey, keepSetting, visibleChannels, currentChannelId, isAsleep, beforeNotice, closeScreens, watch, changed }) {
    const TICK_MS = 1000;
    const MINUTE = 60 * 1000;
    const FAR_AHEAD_MS = 24 * 60 * MINUTE;
    const FAR_AHEAD_TEXT = 'This program is more than 24 hours away. The guide is less accurate this far ahead, because channel line-ups may be updated.';
    const UNKNOWN_LENGTH_MS = 30 * MINUTE;
    const minuteOf = ms => Math.floor(ms / MINUTE);
    const isFor = (channelId, title, start) => reminder =>
      reminder.channel === channelId && reminder.title === title && minuteOf(reminder.start) === minuteOf(start);
    const channelOf = reminder => visibleChannels().find(channel => channel.id === reminder.channel);
    const titleText = reminder => (schedule.isLockedAt(reminder.channel, reminder.start) ? cableLockedTitle() : reminder.title);
    const channelText = reminder => cableChannelNumber(channelOf(reminder)) + ' ' + channelOf(reminder).name;

    let reminders = [];   // in the order they were set
    function keepReminders(list) {
      reminders = list;
      keepSetting('cableBoxReminders', reminders);
      changed();
    }
    const find = (channel, program) => reminders.find(isFor(channel.id, program.title, program.start));
    const remove = reminder => keepReminders(reminders.filter(other => other !== reminder));
    function add(channel, program, autoTune, ownTime = {}) {
      const end = Number.isFinite(program.end) ? program.end : program.start + UNKNOWN_LENGTH_MS;
      const others = reminders.filter(reminder => reminder !== find(channel, program));
      keepReminders([...others, { channel: channel.id, title: program.title, start: program.start, end, autoTune, setAt: Date.now(), ...ownTime }]);
    }

    // The box: the choices when a reminder is set, its options, or the notice of a due one.
    let box = null, lineText = null, rows = [], selected = 0, goBack = null, shownNotice = null;
    const isOpen = () => !!box && !box.hidden;
    const isNotice = () => isOpen() && !!shownNotice;
    const node = (className, ...content) => {
      const element = document.createElement('div');
      element.className = className;
      element.append(...content);
      return element;
    };
    function select(index) {
      selected = Math.max(0, Math.min(rows.length - 1, index));
      rows.forEach(({ highlighted }, row) => highlighted.classList.toggle('delve-cablebox-reminder-row--on', row === selected));
    }
    const choice = (icon, label, press) => {
      const element = node('delve-cablebox-reminder-button', cableButtonIcon(icon), node('', label));
      return { element, highlighted: element, press };
    };
    function startTimeRow(chosen, change) {
      const arrow = (symbol, step) => {
        const element = node('delve-cablebox-reminder-arrow', symbol), index = chosen + step;
        element.classList.toggle('delve-cablebox-reminder-arrow--off', !times[index]);
        return times[index] ? cableMouseTarget(element, { press: () => change(index) }) : element;
      };
      const value = node('delve-cablebox-reminder-value', times[chosen].name);
      const step = direction => { if (times[chosen + direction]) change(chosen + direction); };
      return { element: node('delve-cablebox-reminder-setting', node('', 'Start Time:'), arrow('\u25c0', -1), value, arrow('\u25b6', 1)), highlighted: value, step };
    }
    // previous: what Esc opens again.
    function showBox({ heading, title, below = '', content, start = 0, previous = null }) {
      if (!box) {
        const style = document.createElement('style');
        style.textContent = cableReminderBoxCss();
        root.appendChild(style);
        box = node('delve-cablebox-reminder');
      }
      rows = content;
      goBack = previous;
      lineText = node('delve-cablebox-reminder-line', below);
      box.replaceChildren(node('delve-cablebox-reminder-heading', heading), node('delve-cablebox-reminder-title', title), lineText,
        node('delve-cablebox-reminder-choices', ...rows.map(({ element }, index) => cableMouseTarget(element, { point: () => select(index) }))));
      select(start);
      box.hidden = false;
      document.body.appendChild(box);   // over the screens already open
    }
    function closeBox() {
      if (box) box.hidden = true;
      shownNotice = null;
    }
    // The program screen's Reminder button: asks which kind, or removes the one already set.
    function toggle(channel, program) {
      const known = find(channel, program);
      if (known) remove(known);
      else showChoices(channel, program);
    }
    function showChoices(channel, program, start = 0) {
      const isFarAhead = program.start - Date.now() > FAR_AHEAD_MS;
      showBox({ heading: 'SET A REMINDER', title: program.title, below: isFarAhead ? FAR_AHEAD_TEXT : '', start, content: [
        choice('reminder', 'Remind', () => add(channel, program, false)),
        choice('reminderOptions', 'Reminder Options', () => showOptions(channel, program)),
        choice('watch', 'Auto Tune', () => add(channel, program, true)),
        choice('cancel', "Don't Set A Reminder", () => {}),
      ] });
    }
    function showOptions(channel, program, chosen = times.findIndex(time => time.key === minutesBefore)) {
      const REMINDER_OPTIONS_ROW = 1;
      const ownTime = { minutesBefore: times[chosen].key };
      showBox({ heading: 'REMINDER OPTIONS', title: program.title, previous: () => showChoices(channel, program, REMINDER_OPTIONS_ROW), content: [
        startTimeRow(chosen, index => showOptions(channel, program, index)),
        choice('reminder', 'Remind with these Options', () => add(channel, program, false, ownTime)),
        choice('watch', 'Auto Tune with these Options', () => add(channel, program, true, ownTime)),
        choice('cancel', "Don't set up or change anything", () => {}),
      ] });
    }
    function key(name) {
      const { press, step } = rows[selected];
      if (name === 'ArrowUp' || name === 'ArrowDown') select(selected + (name === 'ArrowDown' ? 1 : -1));
      else if (step && (name === 'ArrowLeft' || name === 'ArrowRight')) step(name === 'ArrowRight' ? 1 : -1);
      else if (name === 'Enter' && press) {
        closeBox();
        press();
        tick();
      } else if (name === 'Escape') {
        const notice = shownNotice, previous = goBack;
        closeBox();
        if (notice) remove(notice);
        else if (previous) previous();
        tick();
      }
    }

    const times = cableReminderTimes();
    let minutesBefore = keptKey('cableBoxReminderTime', times, cableDefaultReminderTime());
    // Programs start partway through a minute; the minutes before count from the time the guides show.
    const shownStart = start => minuteOf(start) * MINUTE;
    // A reminder set later than its notice was due gets the next shorter time.
    function noticeTime({ start, setAt, minutesBefore: ownTime = minutesBefore }) {
      const timeBefore = minutes => (minutes ? shownStart(start) - minutes * MINUTE : start);
      const minutes = times.map(time => time.key).filter(before => before <= ownTime && timeBefore(before) > setAt);
      return timeBefore(Math.max(0, ...minutes));
    }
    // Auto Tune goes first; of two for the same minute, the one set last.
    const dueReminders = now => reminders
      .filter(reminder => noticeTime(reminder) <= now && reminder.channel !== currentChannelId() && channelOf(reminder))
      .sort((a, b) => b.autoTune - a.autoTune || minuteOf(a.start) - minuteOf(b.start) || reminders.indexOf(b) - reminders.indexOf(a));
    function startsText(reminder) {
      const now = Date.now(), minutes = Math.max(1, Math.ceil((shownStart(reminder.start) - now) / MINUTE));
      const when = reminder.start > now ? 'starts in ' + minutes + (minutes === 1 ? ' minute' : ' minutes') : 'is on now';
      return when + ' on ' + channelText(reminder);
    }
    function noticeText(reminder) {
      if (!reminder.autoTune) return startsText(reminder);
      const seconds = Math.max(0, Math.ceil((reminder.start - Date.now()) / 1000));
      return 'Changing to ' + channelText(reminder) + ' in ' + Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
    }
    function goTo(reminder, dropped = [reminder]) {
      const channel = channelOf(reminder);
      keepReminders(reminders.filter(other => !dropped.includes(other)));
      closeBox();
      closeScreens();
      watch(channel);
    }
    function showNotice(reminder) {
      beforeNotice();
      showBox({ heading: reminder.autoTune ? 'AUTO TUNE' : 'REMINDER', title: titleText(reminder), below: noticeText(reminder), content: [
        choice('watch', reminder.autoTune ? 'Watch Now' : 'Watch', () => goTo(reminder)),
        choice('cancel', reminder.autoTune ? 'Cancel' : 'Dismiss', () => remove(reminder)),
      ] });
      shownNotice = reminder;
    }
    function tick() {
      if (!reminders.length) return;
      const now = Date.now(), asleep = isAsleep();
      const isWaiting = ({ start, end, channel }) => start > now || (!asleep && end > now && channel !== currentChannelId());
      if (!reminders.every(isWaiting)) keepReminders(reminders.filter(isWaiting));
      if (asleep) return;
      const due = dueReminders(now), next = due[0];
      due.forEach(sendPush);
      if (isNotice() && shownNotice !== next) closeBox();
      if (!next) return;
      if (next.autoTune && next.start <= now) {
        goTo(next, reminders.filter(other => other.autoTune && minuteOf(other.start) === minuteOf(next.start)));
      } else if (isNotice()) lineText.textContent = noticeText(next);
      else if (!isOpen()) showNotice(next);
    }

    // Listings can change: a reminder follows its program to a new time, and goes when the program does.
    function followListings() {
      const now = Date.now();
      const followed = [];
      for (const reminder of reminders) {
        const airing = reminder.start > now ? schedule.upcomingAiring(reminder.channel, reminder.title, reminder.start) : undefined;
        if (airing === null) continue;
        if (airing) {
          if (minuteOf(airing.start) !== minuteOf(reminder.start)) pushed.delete(reminder);
          reminder.start = airing.start;
          if (Number.isFinite(airing.end)) reminder.end = airing.end;
        }
        if (!followed.some(isFor(reminder.channel, reminder.title, reminder.start))) followed.push(reminder);
      }
      if (reminders.length) keepReminders(followed);
      tick();
    }

    // Push notifications need the browser's permission, asked for when the setting is turned on.
    const pushed = new WeakSet();
    const canPush = () => typeof Notification === 'function' && Notification.permission === 'granted';
    let wantsPush = keptKey('cableBoxReminderPush', [{ key: false }, { key: true }]), pushRefused = false;
    function changePush(on) {
      wantsPush = on;
      pushRefused = false;
      keepSetting('cableBoxReminderPush', on);
      if (!on || canPush()) return;
      const asked = typeof Notification === 'function' ? Notification.requestPermission() : Promise.reject(new Error('no notifications'));
      asked.catch(() => {}).then(() => {
        pushRefused = !canPush();
        changed();
      });
    }
    function sendPush(reminder) {
      if (!wantsPush || !canPush() || pushed.has(reminder)) return;
      pushed.add(reminder);
      try {
        const notification = new Notification(titleText(reminder), { body: startsText(reminder) });
        notification.onclick = () => { window.focus(); notification.close(); };
      } catch (e) { console.warn('[delve] browser notification not shown; Cable box push notifications unavailable', e); }
    }

    const settings = [
      { name: 'Reminder Time', about: 'Choose how long before a program its reminder shows.', choices: times.map(time => time.name),
        get chosen() { return times.findIndex(time => time.key === minutesBefore); },
        change: index => { minutesBefore = times[index].key; keepSetting('cableBoxReminderTime', minutesBefore); } },
      { name: 'Push Notifications', choices: ['Off', 'On'],
        get about() { return pushRefused ? 'Your browser blocks notifications from this site.' : 'Also send reminders as browser notifications.'; },
        get chosen() { return wantsPush && canPush() ? 1 : 0; }, change: index => changePush(index === 1) },
    ];

    const saved = cableValidReminders(savedReminders());
    reminders = saved.filter(reminder => reminder.start > Date.now());   // the box was closed when the others began
    if (reminders.length !== saved.length) keepSetting('cableBoxReminders', reminders);
    schedule.onUpdate(followListings);
    setInterval(tick, TICK_MS);
    return { find, toggle, key, isOpen, isNotice, settings };
  }

  // A bell, on a 24-unit square.
  function cableBellPath() {
    return 'M12 2.2a1.7 1.7 0 0 0-1.7 1.9C7.4 4.9 5.7 7.2 5.7 10v4.9L3.6 17.6V19H20.4V17.6L18.3 14.9V10c0-2.8-1.7-5.1-4.6-5.9A1.7 1.7 0 0 0 12 2.2zM9.3 20.2a2.7 2.7 0 0 0 5.4 0z';
  }
  // The bell in the icon line of a program with a reminder.
  function cableBellMark(className) {
    const SVG = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('class', className);
    svg.setAttribute('viewBox', '3 2 18 21');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Reminder set');
    const path = document.createElementNS(SVG, 'path');
    path.setAttribute('d', cableBellPath());
    path.setAttribute('fill', 'currentColor');
    svg.appendChild(path);
    return svg;
  }
