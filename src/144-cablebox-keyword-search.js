  // ---------------------------------------------------------------------------
  // Cable box Keyword Search (from the Search Menu): the programs of the next 14 days whose title or description has words starting
  // with the typed ones, each title once, after Search Now. Its pages are in 145.
  // 14-cablebox.js returns before this file runs; it calls this hoisted function, so nothing here may sit outside it.
  // ---------------------------------------------------------------------------
  function startCableKeywordSearch(shared) {
    const { schedule, visibleChannels } = shared;
    const FACTS_WAIT_MS = 15000;
    const TIPS = ['Enter a partial word (ex.: AMER) for more results.', 'Enter a complete word (ex.: AMERICAN) or multiple words for fewer results.'];
    const KEYWORD_CSS = `
.delve-cablebox-keyword-now { padding: calc(var(--u) * 1.6) var(--search-right) 0 calc(var(--u) * 3.2); min-width: 0; }
.delve-cablebox-keyword-button--off { color: color-mix(in srgb, currentColor, transparent 60%); text-shadow: none; }
.delve-cablebox-keyword-tips { margin-top: calc(var(--u) * 1.6); }
.delve-cablebox-keyword-tips > div:first-child { text-align: center; }
.delve-cablebox-keyword-tips > div:not(:first-child) { padding-left: 0.8em; text-indent: -0.8em; }
`;
    const node = (tag, className, ...content) => {
      const element = document.createElement(tag);
      element.className = className;
      element.append(...content);
      return element;
    };

    const typedWords = text => cablePlainWords(text).trim().split(' ').filter(Boolean);
    const searchableWords = (title, description) => ' ' + cablePlainWords(title + ' ' + description);
    const wordsByProgram = new Map();   // programKey() -> words
    const programKey = (channel, program) => channel.id + '\n' + cableProgramKey(program);
    // Titles and descriptions of the programs not read yet.
    const load = () => Promise.all(visibleChannels().map(async channel => {
      const unread = cableUnlockedPrograms(schedule, channel).filter(program => !wordsByProgram.has(programKey(channel, program)));
      const facts = unread.length ? await cableWithinTime(schedule.programFacts(channel, unread), FACTS_WAIT_MS).catch(() => null) : null;
      if (facts) unread.forEach(program => wordsByProgram.set(programKey(channel, program), searchableWords(program.title, facts.get(cableProgramKey(program)).description)));
    }));
    function find(text) {
      const wanted = typedWords(text).map(word => ' ' + word);
      return visibleChannels().flatMap(channel => {
        const seen = new Set();
        return cableUnlockedPrograms(schedule, channel).flatMap(program => {
          const key = programKey(channel, program);
          if (seen.has(key)) return [];
          seen.add(key);
          const words = wordsByProgram.get(key) || searchableWords(program.title, '');
          return wanted.every(word => words.includes(word)) ? [{ channel, program }] : [];
        });
      });
    }

    // Search Now and the Search Tips.
    function createSide({ text, render, showResults, focus }) {
      const style = document.createElement('style');
      style.textContent = KEYWORD_CSS;
      root.appendChild(style);
      const searchNow = () => { if (typedWords(text()).length) showResults(); };
      const button = cableMouseTarget(node('div', 'delve-cablebox-keyword-button', cablePathIcon(cableMagnifierPath()), 'Search Now'), { point: () => { focus(); render(); } });
      return {
        element: node('div', 'delve-cablebox-keyword-now', button,
          node('div', 'delve-cablebox-keyword-tips', node('div', '', 'Search Tips:'), ...TIPS.map(tip => node('div', '', '\u2022 ' + tip)))),
        canFocus: () => true, focusAfterResults: 'text',
        draw(isOn) {
          button.classList.toggle('delve-cablebox-keyword-button--on', isOn);
          button.classList.toggle('delve-cablebox-keyword-button--off', !typedWords(text()).length);
        },
        key: name => { if (name === 'Enter') searchNow(); },
        enterFromText: searchNow, textHint: () => [['Search Now', [{ always: 'Enter' }]]],
        info: () => ({ slot: 'Enter a word, then select Search Now.', desc: '' }),
        textChanged() {}, open() {}, refresh() {}, turnPage() {}, hasPages: () => false, hasMore: () => false,
      };
    }
    return createCableSearchPages(shared, {
      className: 'delve-cablebox-keyword', heading: 'Keyword Search', label: 'Keyword', savedKind: 'keyword', textLength: cableSearchLength(),
      createSide, resultsFor: text => text, load, find,
    });
  }
  // The channel's programs of the next 14 days, without those Parental Control locks.
  function cableUnlockedPrograms(schedule, channel) {
    const now = Date.now();
    return schedule.programs(channel.id, now, now + cableListingsAheadMs()).filter(({ title }) => title !== cableLockedTitle());
  }
