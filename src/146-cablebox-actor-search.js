  // ---------------------------------------------------------------------------
  // Cable box Actor/Director Search (from the Search Menu): the people in the programs of the next 14 days whose last name starts
  // with the typed letters, last name first; Select on one lists their programs, each title once. Its pages are in 145.
  // 14-cablebox.js returns before this file runs; it calls these hoisted functions, so nothing here may sit outside them.
  // ---------------------------------------------------------------------------
  function startCableActorSearch(shared) {
    const { schedule, visibleChannels } = shared;
    const NAME_LENGTH = 25, FACTS_WAIT_MS = 15000, ROWS = cableSearchRowCount();
    let people = new Map();   // key -> { key, name, words, showings: [{ channel, program }] }
    let chosen = null, isLoading = false;

    const factsByChannel = new Map();   // channel ID -> schedule.programFacts()
    const load = async () => {
      await Promise.all(visibleChannels().map(async channel => {
        const known = factsByChannel.get(channel.id) || new Map();
        const unread = cableUnlockedPrograms(schedule, channel).filter(program => !known.has(cableProgramKey(program)));
        const facts = unread.length ? await cableWithinTime(schedule.programFacts(channel, unread), FACTS_WAIT_MS).catch(() => null) : null;
        if (facts) factsByChannel.set(channel.id, new Map([...known, ...facts]));
      }));
      readPeople();
    };
    function readPeople() {
      people = new Map();
      for (const channel of visibleChannels()) {
        const facts = factsByChannel.get(channel.id);
        if (!facts) continue;
        for (const program of cableUnlockedPrograms(schedule, channel)) {
          const { names } = facts.get(cableProgramKey(program)) || { names: [] };
          names.forEach(name => addShowing(name, { channel, program }));
        }
      }
    }
    function addShowing(fullName, showing) {
      const name = cableLastNameFirst(fullName), key = cablePlainWords(name).trim();
      if (!key) return;
      if (!people.has(key)) people.set(key, { key, name, words: key + ' ', showings: [] });
      people.get(key).showings.push(showing);
    }
    const find = () => (people.has(chosen.key) ? people.get(chosen.key).showings : []);

    // The matching names.
    function createSide({ text, render, showResults, focus }) {
      const element = document.createElement('div');
      element.className = 'delve-cablebox-search-results';
      let names = [], selected = 0, firstShown = 0;
      function highlight(index) {
        selected = Math.max(0, Math.min(names.length - 1, index));
        firstShown = Math.max(selected - ROWS + 1, Math.min(firstShown, selected));
      }
      function findNames() {
        const wanted = cablePlainWords(text()).trimStart();
        names = wanted ? [...people.values()].filter(({ words }) => words.startsWith(wanted)).sort((a, b) => a.words.localeCompare(b.words)) : [];
      }
      function textChanged() {
        findNames();
        selected = firstShown = 0;
      }
      // New listings, or time passing: the highlighted name stays highlighted while it is listed.
      async function refresh() {
        await load();
        isLoading = false;
        const highlighted = names[selected];
        findNames();
        const index = highlighted ? names.findIndex(({ key }) => key === highlighted.key) : 0;
        highlight(index === -1 ? selected : index);
        render();
      }
      function open() {
        isLoading = true;
        textChanged();
        schedule.load().then(refresh);
      }
      function showPrograms() {
        if (!names[selected]) return;
        chosen = names[selected];
        showResults();
      }
      function row({ name }, index, isOn) {
        const line = document.createElement('div'), label = document.createElement('span');
        line.className = 'delve-cablebox-search-result' + (isOn ? ' delve-cablebox-search-result--on' : '');
        label.textContent = name;
        line.append(label);
        return cableMouseTarget(line, { point: () => { highlight(index); focus(); render(); }, highlightsFirst: true });
      }
      function draw(isOn) {
        const rows = names.slice(firstShown, firstShown + ROWS).map((person, offset) => row(person, firstShown + offset, isOn && firstShown + offset === selected));
        if (!rows.length && text().trim()) {
          const none = document.createElement('div');
          none.className = 'delve-cablebox-search-none';
          none.textContent = isLoading ? 'Searching...' : 'No names found';
          rows.push(none);
        }
        element.replaceChildren(...rows);
      }
      const MOVES = { ArrowUp: -1, ArrowDown: 1, PageUp: -ROWS, PageDown: ROWS };
      return {
        element, draw, textChanged, refresh, open, canFocus: () => names.length > 0, focusAfterResults: 'side',
        key(name) {
          if (name in MOVES) highlight(selected + MOVES[name]);
          else if (name === 'Enter') showPrograms();
        },
        enterFromText: () => { if (names.length) focus(); },
        textHint: () => (names.length ? [['Names', [{ always: 'Enter' }]]] : []),
        info: isTyping => (names.length ? { slot: 'Select an actor/director to see a list of', desc: 'upcoming programs.' } : { slot: isTyping ? 'Type a last name.' : 'Select a letter.', desc: '' }),
        hasPages: () => names.length > ROWS, hasMore: () => firstShown + ROWS < names.length,
        // Another page of names, with the highlight on the same row.
        turnPage(direction) {
          const offset = selected - firstShown;
          firstShown = Math.max(0, Math.min(firstShown + direction * ROWS, names.length - ROWS));
          highlight(firstShown + offset);
        },
      };
    }
    return createCableSearchPages(shared, {
      className: 'delve-cablebox-actor', heading: 'Search by Actor/Director', label: 'Search by Actor/Director', savedKind: 'person', textLength: NAME_LENGTH,
      createSide, resultsFor: () => chosen.name, load, find,
    });
  }
  // "Lon Chaney Jr." -> "Chaney, Lon Jr."; "Dick Van Dyke" -> "Van Dyke, Dick". A single name or a group stays as it is.
  function cableLastNameFirst(fullName) {
    const [, name, suffix = ''] = /^(.+?)(?:,? ((?:Jr|Sr)\.?|I{2,3}|IV|['"(][^'"()]*['")]))?$/.exec(fullName.trim().replace(/\s+/g, ' ')) || [];
    if (!name || !name.includes(' ') || /^The | and /.test(name)) return fullName.trim();
    const [, first, last] = /^(.+?) ((?:(?:von|van|der|den|de|del|della|di|da|du|la|le|st\.) )*\S+)$/i.exec(name);
    return last + ', ' + first + (suffix && ' ' + suffix);
  }
  // The people in a program's details, a list of directors taken apart.
  function cableCreditedNames({ stars, director }) {
    const directors = typeof director === 'string' ? director.split(/,(?!\s*(?:Jr|Sr)\b)\s*/) : [];
    return [...new Set([...(Array.isArray(stars) ? stars : []), ...directors].filter(name => typeof name === 'string' && name.trim()).map(name => name.replace(/&apos;/g, "'")))];   // the site's data has a few &apos;
  }
