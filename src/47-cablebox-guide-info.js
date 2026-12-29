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

