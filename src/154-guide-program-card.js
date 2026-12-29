  // ---------------------------------------------------------------------------
  // Program card: the card of one program of a marathon that Group marathons (153) splits. The site only has a card for the
  // whole marathon, so this one is built with the site's classes. Hoisted functions only; started by 153.
  // ---------------------------------------------------------------------------
  function guideLengthText(ms) {
    const minutes = Math.max(1, Math.round(ms / 60000)), hours = Math.floor(minutes / 60), rest = minutes % 60;
    return [hours && hours + ' HR', (rest || !hours) && rest + ' MIN'].filter(Boolean).join(' ');
  }

  // programAt: the program drawn as an element.
  function startGuideProgramCard(programAt) {
    const DRAG_PX = 6;   // the site's own limit between a click and dragging the guide
    let opened = null;   // { channelId, program, card, stage }
    let pressedAtX = 0;

    // The site makes a new row when it opens or closes its own card there.
    const rowOf = channelId => document.querySelector('.tv-grid .grid-row[data-channel="' + channelId + '"]');
    const stageOf = ({ start, end }) => (Date.now() < start ? 'later' : Date.now() < end ? 'now' : 'aired');
    const timeText = time => new Date(time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    const dayText = time => new Date(time).toLocaleDateString('en-US', { weekday: 'short' }).toUpperCase();

    function cardButton(cls, text, onClick) {
      return menuButton('bbtn ' + cls, text, onClick);
    }
    function buildCard(row, program, stage) {
      const card = el('div', 'guide-card'), section = el('section', 'scard' + (stage === 'now' ? ' scard--now' : ''));
      card.setAttribute('data-delve-card', '');
      section.setAttribute('aria-label', program.title);
      section.dataset.channel = row.dataset.channel;
      section.dataset.start = program.start;

      const number = el('span', 'scard-num', row.querySelector('.grid-channel-num').textContent);
      number.style.background = row.style.getPropertyValue('--ch-color');
      const meta = el('div', 'scard-meta');
      meta.append(number, el('span', 'scard-ch', row.querySelector('.grid-channel-name').textContent),
        el('span', '', dayText(program.start) + ' ' + timeText(program.start) + ' - ' + timeText(program.end)),
        el('span', '', [program.year, guideLengthText(program.end - program.start)].filter(Boolean).join(' · ')));
      if (stage === 'now') meta.append(el('span', 'scard-chip', 'On now'));
      const left = el('div', 'scard-left');
      left.append(meta, el('h3', 'scard-title', program.title));

      const tune = () => { close(); rowOf(row.dataset.channel).querySelector('.grid-channel-info').click(); };
      const buttons = el('div', 'scard-acts');
      if (stage === 'now') buttons.append(cardButton('bbtn-gold scard-tune', 'Tune in', tune));
      if (stage === 'aired') buttons.append(el('span', 'scard-aired', 'Already aired'));
      if (stage === 'later') buttons.append(cardButton('bbtn-outline scard-watch', 'Watch channel', tune));
      buttons.append(cardButton('bbtn-outline scard-close', 'Close', close));
      section.append(left, buttons);
      card.append(section);
      card.addEventListener('click', e => e.stopPropagation());   // a click in the row's area tunes the channel
      return card;
    }
    function addDescription(card, row, program) {
      findProgram(row.dataset.channel, program.title, (program.end - program.start) / 1000)
        .then(({ detail }) => {
          if (detail && detail.description) card.querySelector('.scard-title').after(el('p', 'scard-desc', detail.description));
        })
        .catch(() => {});   // the card stays without a description
    }

    function close() {
      if (opened) opened.card.remove();
      opened = null;
    }
    function open(row, program) {
      close();
      const siteClose = document.querySelector('.tv-grid .guide-card .scard-close');
      if (siteClose) siteClose.click();
      const stage = stageOf(program), card = buildCard(row, program, stage);
      row.after(card);
      opened = { channelId: row.dataset.channel, program, card, stage };
      addDescription(card, row, program);
    }
    function ensure() {
      if (!opened) return;
      const { channelId, program, card, stage } = opened, row = rowOf(channelId);
      if (settings.groupMarathons === 'on' || !row || !card.isConnected) close();
      else if (stage !== stageOf(program)) open(row, program);
      else if (row.nextElementSibling !== card) row.after(card);
    }

    document.addEventListener('pointerdown', e => { pressedAtX = e.clientX; }, true);
    document.addEventListener('click', e => {
      if (e.defaultPrevented || !e.target.closest) return;   // a hidden channel's dimmed row
      const element = e.target.closest('.tv-grid .delve-marathon-program');
      if (!element) {
        if (e.target.closest('.tv-grid [data-cell]')) close();   // the site may open its own card
        return;
      }
      const program = programAt(element);
      if (!program || (stageOf(program) !== 'later' && !settings.programInfo)) return;   // tunes, as everywhere in the guide
      e.stopPropagation();
      e.preventDefault();
      if (e.detail && Math.abs(e.clientX - pressedAtX) >= DRAG_PX) return;
      if (opened && opened.program.start === program.start && opened.channelId === element.closest('.grid-row').dataset.channel) { close(); return; }
      open(element.closest('.grid-row'), program);
      opened.card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }, true);
    return { ensure, close };
  }
