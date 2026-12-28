  // ---------------------------------------------------------------------------
  // Cable box clock: every time on its screens, 12-hour or 24-hour (Clock in Cable Box Setup, shared with Delve's 24-hour clock).
  // 14-cablebox.js returns before this file runs; its screens call this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function cableClockIs24Hour() { return root.classList.contains('delve-cablebox-clock24'); }
  function cableHalfOfDay(date) { return date.getHours() < 12 ? 'a' : 'p'; }
  function cableHoursAndMinutes(date) {
    const hours = date.getHours(), minutes = String(date.getMinutes()).padStart(2, '0');
    return (cableClockIs24Hour() ? String(hours).padStart(2, '0') : hours % 12 || 12) + ':' + minutes;
  }
  // Exactly 12:00 is "m" at midnight and "n" at noon, as on the real box.
  function cableTimeSuffix(date) {
    if (cableClockIs24Hour()) return '';
    if (date.getMinutes() === 0 && date.getHours() % 12 === 0) return date.getHours() === 0 ? 'm' : 'n';
    return cableHalfOfDay(date);
  }
  function cableClockTime(date) {
    return cableHoursAndMinutes(date) + cableTimeSuffix(date);
  }
  // The time now, with am and pm in full.
  function cableTimeNow() {
    const now = new Date();
    return cableHoursAndMinutes(now) + (cableClockIs24Hour() ? '' : cableHalfOfDay(now) + 'm');
  }
  function cableSameTimeOtherDay(time, days) {
    const date = new Date(time);
    return date.setDate(date.getDate() + days);
  }
  // "4/12"
  function cableMonthAndDay(date) { return (date.getMonth() + 1) + '/' + date.getDate(); }
  // "Today", "Tomorrow", then "Thu 4/12".
  function cableDayName(date) {
    const today = new Date(), tomorrow = new Date();
    tomorrow.setDate(today.getDate() + 1);
    if (date.toDateString() === today.toDateString()) return 'Today';
    if (date.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
    return ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()] + ' ' + cableMonthAndDay(date);
  }
  // " 4/12" for a start after today, else nothing.
  function cableDateAfterTime(start) {
    const isAfterToday = start > Date.now() && new Date(start).toDateString() !== new Date().toDateString();
    return isAfterToday ? ' ' + cableMonthAndDay(new Date(start)) : '';
  }
  // "7-7:30p", or "7-7:30p 4/12" on a later day.
  function cableTimeSlot(start, end) { return cableTimeRange(start, end) + cableDateAfterTime(+start); }
  // No minutes on the hour, and only the end says which half of the day.
  function cableTimeRange(start, end) {
    if (!Number.isFinite(+end)) return cableClockTime(new Date(start));
    const from = new Date(start), to = new Date(end);
    if (cableClockIs24Hour()) return cableClockTime(from) + ' - ' + cableClockTime(to);
    const withoutZeroMinutes = date => cableHoursAndMinutes(date).replace(':00', '');
    return withoutZeroMinutes(from) + '-' + withoutZeroMinutes(to) + cableTimeSuffix(to);
  }

  // "30:52" or "1:02:03" -> seconds
  function cableClockSeconds(text) {
    return /^\d+(:\d{1,2}){1,2}$/.test(text) ? text.split(':').reduce((total, part) => total * 60 + Number(part), 0) : null;
  }
  // Seconds -> "30:52" or "1:02:03"
  function cableDuration(seconds) {
    const whole = Math.floor(seconds), hours = Math.floor(whole / 3600), minutes = Math.floor(whole / 60) % 60;
    const twoDigits = number => String(number).padStart(2, '0');
    return (hours ? hours + ':' + twoDigits(minutes) : minutes) + ':' + twoDigits(whole % 60);
  }
