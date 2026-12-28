  // ---------------------------------------------------------------------------
  // Cable box program view (I in the guide): the guide's top bar and picture, the highlighted program's title, time
  // slot, channel and rating, its whole description, and a strip of action buttons (Back, Reminder before it starts, Other Airtimes, Series Information, Watch, Favorite, and its links).
  // Opened without a program it is the channel's own screen, with the channel's whole description,
  // its line-up version and buttons to its listings and its new programs. A marathon's screen has its programs to pick from instead of a description.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableProgramView({ keyLines, schedule, seriesTitles, favorites, marksOf, visibleChannels, reminders, watch, openAirtimes, openListings, openWhatsNew, closed }) {
    const REFRESH_MS = 15000;
    const LOGO_URL = '/brand/pixel/weatherstar/spelunkr.svg';
    const VIEW_CSS = `
.delve-cablebox-program {
  --u: var(--cb-u);
  position: fixed; inset: var(--cb-top) var(--cb-right) var(--cb-bottom) var(--cb-left); z-index: 2147483645; visibility: visible !important; display: grid; grid-template-rows: var(--cb-header-height) 1fr var(--cb-actions-height);
  background: var(--cb-bar); color: var(--cb-text); font: var(--cb-weight) var(--cb-size-text) / 1.25 var(--cb-font);
  text-align: left;
}
:is(.delve-cablebox-program, .delve-cablebox-program-actions)[hidden] { display: none; }
.delve-cablebox-program .delve-cablebox-program-title { white-space: normal; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
@media (max-aspect-ratio: 1) { html:not(.delve-cablebox-aspect) .delve-cablebox-program .delve-cablebox-program-title { -webkit-line-clamp: none; } }
.delve-cablebox-program .delve-cablebox-program-info > div:empty { display: none; }   /* a channel has no title or slot: no gaps for them */
.delve-cablebox-program .delve-cablebox-program-slot { white-space: normal; }
.delve-cablebox-program-channel { grid-column: 1 / 3; display: flex; align-items: center; gap: calc(var(--u) * 1.2); }
.delve-cablebox-program-channel-icon { flex: none; width: calc(var(--u) * 7.2); height: calc(var(--u) * 7.2); }
.delve-cablebox-program-channel-text { flex: 1; min-width: 0; }
.delve-cablebox-program-channel-text > .delve-cablebox-program-channel-number { display: flex; justify-content: space-between; }
.delve-cablebox-program-desc {
  padding: calc(var(--u) * 0.5) calc(var(--cb-width) * 0.09) calc(var(--u) * 0.5) var(--cb-text-left); border-top: var(--cb-divider-width) solid var(--cb-divider);
  line-height: 1.2; min-height: 0; overflow: hidden;
}
${cableMarathonCss()}
${cableSeriesInformationCss()}
${cableButtonStripCss()}`;
    let links = {}, hasSeries = false;   // the shown program's
    const ACTIONS = {
      back: { label: 'Go back to the previous screen', press: () => leave() },
      nextPage: { label: 'Next page', press: () => { shown.lineup.turnPage(1); render(); } },
      previousPage: { label: 'Previous page', press: () => { shown.lineup.turnPage(-1); render(); } },
      airtimes: {
        label: 'View upcoming times for this title',
        press: () => { const { channel, program } = shown; openAirtimes({ channel, program }, closeForNow()); },
      },
      seriesInfo: {
        label: cableSeriesButtonLabel(),
        press: () => { const { channel, program } = shown; openSeries(channel, program, closeForNow()); },
      },
      listings: {
        label: 'View listings for this channel',
        press: () => { const { channel } = shown; openListings(channel, closeForNow()); },
      },
      whatsNew: {
        label: 'View new programs',
        press: () => { const { channel } = shown; openWhatsNew(channel, closeForNow()); },
      },
      watch: { label: 'Watch this channel', press: () => { const channel = shown.channel; close(); watch(channel); } },
      reminder: {
        get label() {
          const reminder = reminders.find(shown.channel, shown.program);
          return reminder ? (reminder.autoTune ? 'Auto Tune' : 'Reminder') + ' is on. Select to remove it' : 'Set a reminder for this program';
        },
        press: () => reminders.toggle(shown.channel, shown.program),
      },
      favorite: {
        get label() { return cableFavoriteLabel(favorites, shown.channel); },
        press: () => { favorites.toggle(shown.channel.id); render(); },
      },
      ...cableLinkActions(() => links),
    };

    const node = (tag, className, text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text != null) element.textContent = text;
      return element;
    };

    let view = null, parts = null, shown = null, selected = 'back', refreshTimer = 0;
    function ensureView() {
      if (view || !document.body) return view;
      addCableProgramHeaderStyle();
      const style = document.createElement('style');
      style.textContent = VIEW_CSS;
      root.appendChild(style);
      parts = {
        clock: node('span', 'delve-cablebox-program-clock'),
        title: node('div', 'delve-cablebox-program-title'),
        slot: node('div', 'delve-cablebox-program-slot'),
        icons: createCableProgramIcons('delve-cablebox-program-icons'),
        channel: node('div', 'delve-cablebox-program-channel'),
        about: node('div', 'delve-cablebox-program-about'),
        info: node('div', 'delve-cablebox-program-info'),
        desc: node('div', 'delve-cablebox-program-desc'),
        buttons: node('div', 'delve-cablebox-program-buttons'),
        label: node('div', 'delve-cablebox-program-label'),
        more: node('div', 'delve-cablebox-program-more'),
        actions: node('div', 'delve-cablebox-program-actions'),
        keyLine: node('div', 'delve-cablebox-key-line'),
      };
      const logo = node('img', 'delve-cablebox-program-logo');
      logo.src = LOGO_URL;
      logo.alt = '';
      const bar = node('div', 'delve-cablebox-program-bar');
      bar.append(node('span', 'delve-cablebox-program-name', 'Spelunkr'), parts.clock, logo);
      parts.info.append(parts.title, parts.slot, parts.icons.element, parts.channel, parts.about);
      const panel = node('div', 'delve-cablebox-program-panel');
      panel.append(bar, parts.info);
      parts.actions.append(parts.buttons, parts.label, parts.more);
      view = node('div', 'delve-cablebox-program');
      view.hidden = true;
      view.append(panel, parts.desc, parts.actions, parts.keyLine);
      document.body.appendChild(view);
      return view;
    }
    const isLater = program => !!program && program.start > Date.now();
    const isLocked = program => !!program && program.title === cableLockedTitle();
    const buttonNames = () => ['back', ...(shown.lineup && shown.lineup.hasPages() ? ['nextPage', 'previousPage'] : []), ...(shown.program ? [isLater(shown.program) && !isLocked(shown.program) && 'reminder', shown.program.start && !isLocked(shown.program) && 'airtimes', hasSeries && 'seriesInfo', 'watch'] : ['watch', 'listings', 'whatsNew']), 'favorite', ...Object.keys(links)].filter(Boolean);
    function render() {
      if (!shown || !isOpen()) return;
      const { program, lineup } = shown;
      if (showsSeries()) lineup.readEpisodes(render);
      const { channel, program: described } = highlighted();
      const details = (described && schedule.programDetails(channel, described, render)) || {};
      links = program && !lineup ? cableProgramLinks(details) : {};
      const found = program && !lineup ? schedule.programSeries(channel, program.title, render) : null;
      hasSeries = !!found && !!found.series;
      parts.clock.textContent = cableTimeNow();
      const series = described && !described.shows ? seriesTitles.shown(channel, described.title, render, !!lineup && lineup.isSeries) : { title: described ? described.title : '', lead: '' };
      parts.title.textContent = series.title;
      const isNextEpisode = showsSeries() && isLater(described);
      parts.slot.textContent = !described ? '' : described.start ? (isNextEpisode ? 'Next: ' : '') + cableTimeSlot(described.start, described.end) : 'Not on in the next 14 days';
      if (!described || (lineup && !described.start)) parts.icons.show(null);   // no room beside that line
      else parts.icons.show(details, marksOf(channel, described));
      const channelText = node('div', 'delve-cablebox-program-channel-text');
      const number = node('div', 'delve-cablebox-program-channel-number');
      number.append(node('span', '', cableChannelNumber(channel)), program ? '' : cableLineupVersion(channel));
      channelText.append(number, node('div', '', channel.name));
      if (lineup) parts.channel.textContent = cableChannelNumber(channel) + ' ' + channel.name;
      else parts.channel.replaceChildren(...[cableChannelIcon(channel, 'delve-cablebox-program-channel-icon'), channelText].filter(Boolean));
      parts.about.textContent = lineup ? cableDescription(series.lead, details) : '';
      parts.info.classList.toggle('delve-cablebox-program-info--marathon', !!lineup);
      parts.desc.classList.toggle('delve-cablebox-marathon', !!lineup);
      view.classList.toggle('delve-cablebox-program--series', showsSeries());
      parts.actions.hidden = showsSeries();
      parts.keyLine.hidden = !showsSeries();
      parts.more.replaceChildren(...(lineup && lineup.hasMore() ? [cableMoreIcon()] : []));
      if (lineup) parts.desc.replaceChildren(...lineup.draw(render, title => seriesTitles.shown(channel, title, render).title));
      else parts.desc.textContent = program ? cableDescription(series.lead, details, { allStars: true }) : channel.description;
      if (showsSeries()) {
        keyLines.draw(parts.keyLine, { hints: [['Move', ['up', 'down']], ['Open', ['select'], 'left']],
          hasPages: lineup.hasPages(), hasMore: lineup.hasMore(), turnPage: () => turnPage(1) });
        return;
      }
      const names = buttonNames();
      if (!names.includes(selected)) selected = 'back';   // Reminder goes when the program starts
      const onButtons = !lineup || !lineup.isInRows();
      parts.buttons.replaceChildren(...names.map(name => {
        const button = node('div', 'delve-cablebox-program-button' + (onButtons && name === selected ? ' delve-cablebox-program-button--on' : ''));
        button.appendChild(cableButtonIcon(name));
        return cableMouseTarget(button, { point: () => {
          if (lineup) lineup.leaveRows();
          selected = name;
          render();
        } });
      }));
      parts.label.textContent = onButtons ? ACTIONS[selected].label : '';
    }
    // The program with its channel: the screen's own, or the highlighted one of a marathon or series.
    function highlighted() {
      const { channel, program, lineup } = shown;
      if (showsSeries()) return lineup.selectedAiring();
      return { channel, program: lineup ? lineup.selectedProgram() : program };
    }
    function openSeries(channel, program, goBack) {
      const { series, episodes } = seriesTitles.find(channel, program.title, render);
      const otherChannels = visibleChannels().filter(({ id }) => id !== channel.id);
      open(channel, program, { goBack, lineup: createCableSeriesLineup({ schedule, channel, title: program.title, series, episodes, otherChannels }) });
    }
    // goBack: opens the screen this one replaced; without it, the screen underneath shows again.
    function open(channel, program, { goBack = null, button = 'back', lineup = program && program.shows ? createCableMarathonLineup(program) : null } = {}) {
      if (!ensureView()) return;
      shown = { channel, program, goBack, lineup };
      selected = button;
      document.body.appendChild(view);   // over the screens already open
      root.classList.add('delve-cablebox-program-open');
      view.hidden = false;
      render();
      clearInterval(refreshTimer);
      refreshTimer = setInterval(render, REFRESH_MS);
    }
    function close() {
      if (!isOpen()) return;
      clearInterval(refreshTimer);
      shown = null;
      root.classList.remove('delve-cablebox-program-open');
      view.hidden = true;
      closed();
    }
    // Closes, and returns what opens it again on the same button or row.
    function closeForNow() {
      const { channel, program, goBack, lineup } = shown, button = selected;
      close();
      return () => open(channel, program, { goBack, button, lineup });
    }
    function leave() {
      const { goBack } = shown;
      close();
      if (goBack) goBack();
    }
    const isOpen = () => !!view && !view.hidden;
    const showsSeries = () => !!shown && !!shown.lineup && !!shown.lineup.isSeries;
    const showsMarathon = () => !!shown && !!shown.lineup && !showsSeries();

    // The wheel over a series' episodes.
    function turnPage(direction) {
      shown.lineup.turnPage(direction);
      render();
    }
    // A key while a marathon's line-up or a series' episodes are open; true when it was for the rows.
    function lineupKey(name) {
      const { lineup } = shown;
      if (name in lineup.moves) {
        const wasInRows = lineup.isInRows();
        lineup.moves[name]();
        if (wasInRows && !lineup.isInRows()) selected = lineup.hasPages() ? 'nextPage' : 'back';
        render();
        return true;
      }
      if (!lineup.isInRows()) return false;
      if (name === 'Enter' || name === 'Info') {
        const { channel, program } = highlighted();
        open(channel, program, { goBack: closeForNow() });
      }
      return name !== 'Escape';
    }
    // A key while the view is open.
    function key(name) {
      if (shown.lineup && lineupKey(name)) return;
      if (name === 'Escape') leave();
      else if (name === 'ArrowLeft' || name === 'ArrowRight') {
        const names = buttonNames();
        selected = names[names.indexOf(selected) + (name === 'ArrowRight' ? 1 : -1)] || selected;
        render();
      } else if (name === 'Enter') ACTIONS[selected].press();
    }
    return { open, openSeries, close, isOpen, showsMarathon, showsSeries, hasPages: () => !!shown && !!shown.lineup && shown.lineup.hasPages(), turnPage, key, render };
  }

  // A keyboard, its keys cut out, on a 24-unit square.
  function cableKeyboardPath() {
    const outline = 'M3.2 5.2H20.8L23 7.4V16.8L20.8 19H3.2L1 16.8V7.4z', spaceBar = 'M4 15.6H20V17.5H4z';
    const row = (y, centers) => centers.map(x => `M${x - 1.1} ${y}h2.2v2.1h-2.2z`).join('');
    return outline + row(6.7, [4.2, 8.1, 12, 15.9, 19.8]) + row(9.6, [6.15, 10.05, 13.95, 17.85]) + row(12.5, [4.2, 8.1, 12, 15.9, 19.8]) + spaceBar;
  }
  // An action button's icon, here, on a list's page (995), in the information panel (993) and in the reminder boxes (82).
  function cableButtonIcon(name) {
    const SVG = 'http://www.w3.org/2000/svg';
    const ICONS = {   // [tag, attributes] on a 24-unit square
      back: [['path', { d: cableBackPath(), fill: 'currentColor', stroke: 'none' }]],
      nextPage: [['path', { d: 'M2 7.5h20L12 17.5z', fill: 'currentColor', stroke: 'none' }]],
      previousPage: [['path', { d: 'M2 16.5h20L12 6.5z', fill: 'currentColor', stroke: 'none' }]],
      airtimes: [['path', { d: cableClockPath(), fill: 'currentColor', stroke: 'none' }]],
      seriesInfo: [['path', { d: cableListPath(), fill: 'currentColor', stroke: 'none' }]],
      listings: [['path', { d: cableListByChannelPath(), fill: 'currentColor', stroke: 'none' }]],
      whatsNew: [['path', { d: cableWhatsNewPath(), fill: 'currentColor', stroke: 'none' }]],
      watch: [['path', { d: 'M1 12C4.8 7.9 8.3 6.2 12 6.2S19.2 7.9 23 12c-3.8 4.1-7.3 5.8-11 5.8S4.8 16.1 1 12zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm0 2.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z', fill: 'currentColor', 'fill-rule': 'evenodd', stroke: 'none' }]],
      reminder: [['path', { d: cableBellPath(), fill: 'currentColor', stroke: 'none' }]],
      reminderOptions: [['path', { d: cableWrenchPath(), fill: 'currentColor', stroke: 'none' }]],
      cancel: [['circle', { cx: 12, cy: 12, r: 9 }], ['path', { d: 'M5.6 5.6 18.4 18.4' }]],
      favorite: [['path', { d: cableHeartPath(), fill: 'currentColor', stroke: 'none' }]],
      renameList: [['path', { d: cableKeyboardPath(), fill: 'currentColor', 'fill-rule': 'evenodd', stroke: 'none' }]],
      deleteList: [['path', { d: 'M5.5 5.5 18.5 18.5M18.5 5.5 5.5 18.5', 'stroke-width': 3.4, 'stroke-linecap': 'butt' }]],
      ...cableLinkIcons(),
    };
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2.6');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    for (const [tag, attributes] of ICONS[name]) {
      const shape = document.createElementNS(SVG, tag);
      for (const attribute in attributes) shape.setAttribute(attribute, attributes[attribute]);
      svg.appendChild(shape);
    }
    return svg;
  }
  // The top bar and program details that the program view and Other Airtimes share, whichever opens first.
  function addCableProgramHeaderStyle() {
    const ID = 'delve-cablebox-program-header-style';
    if (document.getElementById(ID)) return;
    const style = document.createElement('style');
    style.id = ID;
    style.textContent = `.delve-cablebox-program-panel { display: grid; grid-template-rows: var(--cb-header-rows); min-height: 0; }
.delve-cablebox-program-bar {
  display: flex; align-items: last baseline; gap: var(--cb-bar-gap); padding: var(--cb-bar-padding);
  background: var(--cb-bar); border-bottom: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-program-name { flex: 1; font-size: var(--cb-size-name); font-weight: bold; line-height: 1; }
.delve-cablebox-program-logo { height: calc(var(--u) * 8); image-rendering: pixelated; }
.delve-cablebox-program-info {
  display: grid; grid-template-columns: 1fr auto; align-content: start; gap: var(--cb-info-gap);
  padding: var(--cb-info-padding); background: linear-gradient(var(--cb-info-dark), var(--cb-info-light));
  color: var(--cb-info-text); line-height: var(--cb-info-line-height); min-height: 0; overflow: hidden;
}
.delve-cablebox-program-title, .delve-cablebox-program-slot, .delve-cablebox-program-channel-text > div { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.delve-cablebox-program-title { grid-column: 1 / 3; color: var(--cb-highlight); }
`;
    document.documentElement.appendChild(style);
  }
  // The strip of action buttons under a program or a list, with the arrow for more rows.
  function cableButtonStripCss() {
    return `.delve-cablebox-program-more { position: absolute; left: max(50%, var(--u) * 80); top: calc(var(--u) * 6.15); transform: translate(-50%, -50%); }
.delve-cablebox-program-actions {
  position: relative; min-width: 0; display: flex; flex-direction: column; gap: calc(var(--u) * 0.5); padding: calc(var(--u) * 1.9) calc(var(--u) * 2.4) 0 var(--cb-text-left);
  background: linear-gradient(var(--cb-hints-top), var(--cb-hints-bottom)); border-top: var(--cb-divider-width) solid var(--cb-divider);
}
.delve-cablebox-program-buttons { display: flex; gap: calc(var(--u) * 1.5); }
.delve-cablebox-program-button {
  display: flex; align-items: center; justify-content: center; box-sizing: border-box; min-width: 0; width: calc(var(--u) * 9.5); height: calc(var(--u) * 8.5);
  background: var(--cb-bar); border-radius: calc(var(--u) * 1); box-shadow: var(--cb-large-shadow);
}
.delve-cablebox-program-button > svg { width: 80%; height: 80%; }
.delve-cablebox-program-button--on { background: var(--cb-highlight); color: var(--cb-highlight-text); text-shadow: none; }
`;
  }
  // The Back button's arrow, on a 24-unit square.
  function cableBackPath() {
    return 'M10.2 2.8 2.6 8.8l7.6 6v-3.6c5.6-.2 8.3 2.3 5.6 9.5C22.4 14.6 20.8 6.6 10.2 6.4z';
  }
  // The TV-MA rating badge: near-black letters on a rounded box in the text color.
  function cableMatureIcon() {
    const SVG = 'http://www.w3.org/2000/svg';
    const letters = 'M40 29H150V50H111V109H79V50H40Z'
      + 'M172 29H208L239 78L270 29H305L255 109H223Z'
      + 'M34 244V139H70L104 192L138 139H174V244H143V186L115 230H93L65 186V244Z'
      + 'M180 244L229 139H269L318 244H283L274 222H224L215 244ZM233 202H265L249 164Z';
    const shape = (tag, attributes) => {
      const element = document.createElementNS(SVG, tag);
      for (const [name, value] of Object.entries(attributes)) element.setAttribute(name, value);
      return element;
    };
    const svg = shape('svg', { class: 'delve-cablebox-badge', viewBox: '0 0 348 277', role: 'img', 'aria-label': 'TV-MA' });
    svg.append(shape('rect', { width: 348, height: 277, rx: 48, fill: 'currentColor' }),
      shape('path', { d: letters, fill: '#0b0d14', 'fill-rule': 'evenodd' }));
    return svg;
  }
  // At least two digits, as on the site: "01".
  function cableChannelNumber(channel) { return String(channel.dial).padStart(2, '0'); }

  // A channel's pixel icon from the lineup, drawn as the site draws it; null when the channel has none.
  function cableChannelIcon(channel, className) {
    const rows = channel.logomark && channel.logomark.type === 'pixel' && Array.isArray(channel.logomark.rows) ? channel.logomark.rows : null;
    if (!rows || !rows.length || rows.some(line => typeof line !== 'string' || line.length !== rows.length)) return null;
    const colors = cableIconColors(channel.color);
    const SVG = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 ' + rows.length + ' ' + rows.length);
    svg.setAttribute('shape-rendering', 'crispEdges');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('class', className);
    rows.forEach((line, y) => {
      for (let x = 0; x < line.length;) {
        let end = x + 1;
        while (end < line.length && line[end] === line[x]) end++;
        if (line[x] !== '.') {
          const run = document.createElementNS(SVG, 'rect');
          run.setAttribute('x', x); run.setAttribute('y', y); run.setAttribute('width', end - x); run.setAttribute('height', 1);
          run.setAttribute('fill', colors[line[x]] || colors.p);
          svg.appendChild(run);
        }
        x = end;
      }
    });
    return svg;
  }
  // The site's icon colors by letter: fixed ones, plus the channel color (c), a shade (d) and a light (l) of it.
  function cableIconColors(color) {
    const base = /^#[0-9a-f]{6}$/i.test(color || '') ? color.toLowerCase() : '#666666';
    const [red, green, blue] = [1, 3, 5].map(at => parseInt(base.slice(at, at + 2), 16) / 255);
    const max = Math.max(red, green, blue), spread = max - Math.min(red, green, blue);
    let sixth = 0;
    if (spread) sixth = max === red ? (green - blue) / spread + (green < blue ? 6 : 0) : max === green ? (blue - red) / spread + 2 : (red - green) / spread + 4;
    const hue = sixth * 60, saturation = max ? spread / max : 0;
    const hex = (h, s, v) => '#' + [5, 3, 1].map(shift => {
      const k = (shift + h / 60) % 6;
      return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))).toString(16).padStart(2, '0');
    }).join('');
    const hueToward = (toward, step) => {
      const turn = (toward - hue + 540) % 360 - 180;
      return (hue + Math.sign(turn) * Math.min(step, Math.abs(turn)) + 360) % 360;
    };
    return {
      k: '#0b0f26', n: '#2a3580', s: '#8899cc', p: '#e8eaf0', g: '#ffd740', o: '#d2500c', r: '#c8143c', h: '#1b7a3a', c: base,
      d: hex(hueToward(255, 14), Math.min(1, saturation * 1.1), max * 0.6),
      l: hex(hueToward(50, 10), saturation * 0.6, max + (1 - max) * 0.6),
    };
  }
